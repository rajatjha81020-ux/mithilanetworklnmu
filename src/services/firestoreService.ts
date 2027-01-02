import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type FieldValue,
} from 'firebase/firestore';
import {
  db,
  emailToAdminId,
  handleFirestoreError,
  OperationType,
  OWNER_EMAIL,
} from '../lib/firebase';
import { isSafePortalUrl, isValidFirestoreId, SCHEMA_LIMITS } from '../lib/validation';
import { INITIAL_SOCIAL_LINKS, INITIAL_UPDATES } from '../data/initialData';
import type {
  AdminMember,
  CollegeLinks,
  CollegeNotice,
  CollegeNoticeType,
  NetworkUpdate,
  SocialLinkItem,
} from '../types';

const UPDATE_CATEGORIES = ['university', 'result', 'notice', 'video'] as const;
const COLLEGE_NOTICE_TYPES: readonly CollegeNoticeType[] = [
  'admission',
  'internal',
  'practical',
  'examination',
  'holiday',
] as const;
const SOCIAL_PLATFORMS = [
  'youtube',
  'telegram',
  'whatsapp',
  'instagram',
  'facebook',
  'x',
  'email',
] as const;
const ADMIN_ROLES = ['owner', 'admin'] as const;

export async function fetchPublicUpdates(): Promise<NetworkUpdate[]> {
  const path = 'updates';
  try {
    const q = query(
      collection(db, path),
      where('category', 'in', [...UPDATE_CATEGORIES]),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title ?? ''),
          summary: String(data.summary ?? ''),
          details: String(data.details ?? ''),
          category: data.category,
          source: String(data.source ?? 'Mithila Network'),
          date: String(data.date ?? ''),
          link: typeof data.link === 'string' ? data.link : undefined,
          linkLabel: typeof data.linkLabel === 'string' ? data.linkLabel : undefined,
          pinned: Boolean(data.pinned),
          order: typeof data.order === 'number' ? data.order : 0,
          thumbnail: typeof data.thumbnail === 'string' ? data.thumbnail : undefined,
          authorUid: typeof data.authorUid === 'string' ? data.authorUid : undefined,
        } as NetworkUpdate;
      })
      .sort((a, b) => {
        if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
        const orderDiff = (a.order ?? 0) - (b.order ?? 0);
        if (orderDiff !== 0) return orderDiff;
        return b.date.localeCompare(a.date);
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPublicSocialLinks(): Promise<SocialLinkItem[]> {
  const path = 'socialLinks';
  try {
    const q = query(
      collection(db, path),
      where('platform', 'in', [...SOCIAL_PLATFORMS]),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          platform: data.platform,
          name: String(data.name ?? ''),
          handle: String(data.handle ?? ''),
          description: String(data.description ?? ''),
          url: String(data.url ?? ''),
          actionLabel: String(data.actionLabel ?? 'खोलें'),
          order: typeof data.order === 'number' ? data.order : 0,
        } as SocialLinkItem;
      })
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function checkIsAdminUser(email: string | null | undefined, emailVerified: boolean): Promise<boolean> {
  if (!email || !emailVerified) return false;
  const normalized = email.trim().toLowerCase();
  if (normalized === OWNER_EMAIL) return true;
  const docId = emailToAdminId(normalized);
  if (!isValidFirestoreId(docId)) return false;
  const path = `admins/${docId}`;
  try {
    const snap = await getDoc(doc(db, 'admins', docId));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function fetchAdminRoster(): Promise<AdminMember[]> {
  const path = 'admins';
  try {
    const q = query(collection(db, path), where('role', 'in', [...ADMIN_ROLES]), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          email: String(data.email ?? ''),
          displayName: String(data.displayName ?? ''),
          role: data.role === 'owner' ? 'owner' : 'admin',
          addedByUid: String(data.addedByUid ?? ''),
        } as AdminMember;
      })
      .sort((a, b) => {
        if (a.role !== b.role) return a.role === 'owner' ? -1 : 1;
        return a.email.localeCompare(b.email);
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function ensureOwnerAdminDoc(uid: string, email: string, displayName: string): Promise<void> {
  const normalized = email.trim().toLowerCase();
  if (normalized !== OWNER_EMAIL) return;
  const adminId = emailToAdminId(normalized);
  const path = `admins/${adminId}`;
  try {
    const ref = doc(db, 'admins', adminId);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        email: normalized,
        displayName: (displayName.trim() || 'Mithila Network Owner').slice(0, SCHEMA_LIMITS.admin.displayNameMax),
        role: 'owner',
        addedByUid: uid,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function addAdminMember(
  actorUid: string,
  email: string,
  displayName: string
): Promise<AdminMember> {
  const normalized = email.trim().toLowerCase();
  if (!SCHEMA_LIMITS.admin.emailPattern.test(normalized) || normalized.length > SCHEMA_LIMITS.admin.emailMax) {
    throw new Error('INVALID_EMAIL');
  }
  const adminId = emailToAdminId(normalized);
  if (!isValidFirestoreId(adminId)) {
    throw new Error('INVALID_ADMIN_ID');
  }
  const cleanName = (displayName.trim() || normalized.split('@')[0]).slice(0, SCHEMA_LIMITS.admin.displayNameMax);
  const path = `admins/${adminId}`;
  try {
    await setDoc(doc(db, 'admins', adminId), {
      email: normalized,
      displayName: cleanName,
      role: 'admin',
      addedByUid: actorUid,
      createdAt: serverTimestamp(),
    });
    return {
      id: adminId,
      email: normalized,
      displayName: cleanName,
      role: 'admin',
      addedByUid: actorUid,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeAdminMember(adminId: string): Promise<void> {
  if (!isValidFirestoreId(adminId)) return;
  const path = `admins/${adminId}`;
  try {
    await deleteDoc(doc(db, 'admins', adminId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveUpdateDoc(
  actorUid: string,
  item: NetworkUpdate,
  isNew: boolean
): Promise<void> {
  const id = isValidFirestoreId(item.id) ? item.id : `upd-${Date.now()}`;
  const path = `updates/${id}`;
  const ref = doc(db, 'updates', id);

  const title = item.title.trim().slice(0, SCHEMA_LIMITS.update.titleMax);
  const summary = item.summary.trim().slice(0, SCHEMA_LIMITS.update.summaryMax);
  const details = (item.details.trim() || summary).slice(0, SCHEMA_LIMITS.update.detailsMax);
  const source = (item.source.trim() || 'Mithila Network').slice(0, SCHEMA_LIMITS.update.sourceMax);
  const date = SCHEMA_LIMITS.update.datePattern.test(item.date)
    ? item.date
    : new Date().toISOString().slice(0, 10);
  const order = Number.isFinite(item.order) ? Number(item.order) : 0;

  const cleanLink = item.link?.trim();
  const hasValidLink = Boolean(cleanLink && isSafePortalUrl(cleanLink));
  const cleanLinkLabel = item.linkLabel?.trim().slice(0, SCHEMA_LIMITS.update.linkLabelMax);
  const cleanThumb = item.thumbnail?.trim();
  const hasValidThumb = Boolean(cleanThumb && isSafePortalUrl(cleanThumb));

  try {
    if (isNew) {
      const payload: Record<string, unknown> = {
        title,
        summary,
        details,
        category: item.category,
        source,
        date,
        pinned: Boolean(item.pinned),
        order,
        authorUid: actorUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (hasValidLink && cleanLink) payload.link = cleanLink;
      if (cleanLinkLabel) payload.linkLabel = cleanLinkLabel;
      if (hasValidThumb && cleanThumb) payload.thumbnail = cleanThumb;
      await setDoc(ref, payload);
    } else {
      const payload: Record<string, unknown | FieldValue> = {
        title,
        summary,
        details,
        category: item.category,
        source,
        date,
        pinned: Boolean(item.pinned),
        order,
        link: hasValidLink && cleanLink ? cleanLink : deleteField(),
        linkLabel: cleanLinkLabel ? cleanLinkLabel : deleteField(),
        thumbnail: hasValidThumb && cleanThumb ? cleanThumb : deleteField(),
        updatedAt: serverTimestamp(),
      };
      await updateDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteUpdateDoc(id: string): Promise<void> {
  if (!isValidFirestoreId(id)) return;
  const path = `updates/${id}`;
  try {
    await deleteDoc(doc(db, 'updates', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function batchReorderUpdates(orderedItems: NetworkUpdate[]): Promise<void> {
  const path = 'updates';
  try {
    const batch = writeBatch(db);
    orderedItems.forEach((item, index) => {
      if (!isValidFirestoreId(item.id)) return;
      batch.update(doc(db, 'updates', item.id), {
        order: index,
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveSocialLinkDoc(item: SocialLinkItem, isNew: boolean): Promise<void> {
  const id = isValidFirestoreId(item.id) ? item.id : `soc-${Date.now()}`;
  const path = `socialLinks/${id}`;
  const ref = doc(db, 'socialLinks', id);

  const payloadBase = {
    platform: item.platform,
    name: item.name.trim().slice(0, SCHEMA_LIMITS.social.nameMax),
    handle: (item.handle.trim() || item.name.trim()).slice(0, SCHEMA_LIMITS.social.handleMax),
    description: (item.description.trim() || 'Mithila Network से जुड़ें।').slice(
      0,
      SCHEMA_LIMITS.social.descriptionMax
    ),
    url: item.url.trim().slice(0, SCHEMA_LIMITS.social.urlMax),
    actionLabel: (item.actionLabel.trim() || 'खोलें').slice(0, SCHEMA_LIMITS.social.actionLabelMax),
    order: Number.isFinite(item.order) ? Number(item.order) : 0,
    updatedAt: serverTimestamp(),
  };

  if (!isSafePortalUrl(payloadBase.url)) {
    throw new Error('INVALID_URL');
  }

  try {
    if (isNew) {
      await setDoc(ref, {
        ...payloadBase,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, payloadBase);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteSocialLinkDoc(id: string): Promise<void> {
  if (!isValidFirestoreId(id)) return;
  const path = `socialLinks/${id}`;
  try {
    await deleteDoc(doc(db, 'socialLinks', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function batchReorderSocialLinks(orderedItems: SocialLinkItem[]): Promise<void> {
  const path = 'socialLinks';
  try {
    const batch = writeBatch(db);
    orderedItems.forEach((item, index) => {
      if (!isValidFirestoreId(item.id)) return;
      batch.update(doc(db, 'socialLinks', item.id), {
        order: index,
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function seedInitialContentToFirestore(actorUid: string): Promise<void> {
  const path = 'updates + socialLinks';
  try {
    const batch = writeBatch(db);
    INITIAL_UPDATES.forEach((upd, idx) => {
      const payload: Record<string, unknown> = {
        title: upd.title,
        summary: upd.summary,
        details: upd.details,
        category: upd.category,
        source: upd.source,
        date: upd.date,
        pinned: Boolean(upd.pinned),
        order: idx,
        authorUid: actorUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (upd.link) payload.link = upd.link;
      if (upd.linkLabel) payload.linkLabel = upd.linkLabel;
      if (upd.thumbnail) payload.thumbnail = upd.thumbnail;
      batch.set(doc(db, 'updates', upd.id), payload);
    });

    INITIAL_SOCIAL_LINKS.forEach((soc, idx) => {
      batch.set(doc(db, 'socialLinks', soc.id), {
        platform: soc.platform,
        name: soc.name,
        handle: soc.handle,
        description: soc.description,
        url: soc.url,
        actionLabel: soc.actionLabel,
        order: idx,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchCollegeNotices(): Promise<CollegeNotice[]> {
  const path = 'collegeNotices';
  try {
    const q = query(
      collection(db, path),
      where('noticeType', 'in', [...COLLEGE_NOTICE_TYPES]),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          collegeId: String(data.collegeId ?? ''),
          collegeName: String(data.collegeName ?? ''),
          district: data.district,
          collegeType: data.collegeType,
          noticeType: data.noticeType,
          title: String(data.title ?? ''),
          summary: String(data.summary ?? ''),
          details: String(data.details ?? ''),
          date: String(data.date ?? ''),
          link: typeof data.link === 'string' ? data.link : undefined,
          linkLabel: typeof data.linkLabel === 'string' ? data.linkLabel : undefined,
          pinned: Boolean(data.pinned),
          authorUid: typeof data.authorUid === 'string' ? data.authorUid : undefined,
        } as CollegeNotice;
      })
      .sort((a, b) => {
        if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
        return b.date.localeCompare(a.date);
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCollegeNoticeDoc(
  actorUid: string,
  item: CollegeNotice,
  isNew: boolean
): Promise<void> {
  const id = isValidFirestoreId(item.id) ? item.id : `cn-${Date.now()}`;
  const path = `collegeNotices/${id}`;
  const ref = doc(db, 'collegeNotices', id);

  if (!isValidFirestoreId(item.collegeId)) {
    throw new Error('INVALID_COLLEGE_ID');
  }

  const collegeName = item.collegeName.trim().slice(0, SCHEMA_LIMITS.collegeNotice.collegeNameMax);
  const title = item.title.trim().slice(0, SCHEMA_LIMITS.collegeNotice.titleMax);
  const summary = item.summary.trim().slice(0, SCHEMA_LIMITS.collegeNotice.summaryMax);
  const details = (item.details.trim() || summary).slice(0, SCHEMA_LIMITS.collegeNotice.detailsMax);
  const date = SCHEMA_LIMITS.collegeNotice.datePattern.test(item.date)
    ? item.date
    : new Date().toISOString().slice(0, 10);

  const cleanLink = item.link?.trim();
  const hasValidLink = Boolean(cleanLink && isSafePortalUrl(cleanLink));
  const cleanLinkLabel = item.linkLabel?.trim().slice(0, SCHEMA_LIMITS.collegeNotice.linkLabelMax);

  try {
    if (isNew) {
      const payload: Record<string, unknown> = {
        collegeId: item.collegeId,
        collegeName,
        district: item.district,
        collegeType: item.collegeType,
        noticeType: item.noticeType,
        title,
        summary,
        details,
        date,
        pinned: Boolean(item.pinned),
        authorUid: actorUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (hasValidLink && cleanLink) payload.link = cleanLink;
      if (cleanLinkLabel) payload.linkLabel = cleanLinkLabel;
      await setDoc(ref, payload);
    } else {
      const payload: Record<string, unknown | FieldValue> = {
        collegeId: item.collegeId,
        collegeName,
        district: item.district,
        collegeType: item.collegeType,
        noticeType: item.noticeType,
        title,
        summary,
        details,
        date,
        pinned: Boolean(item.pinned),
        link: hasValidLink && cleanLink ? cleanLink : deleteField(),
        linkLabel: cleanLinkLabel ? cleanLinkLabel : deleteField(),
        updatedAt: serverTimestamp(),
      };
      await updateDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteCollegeNoticeDoc(id: string): Promise<void> {
  if (!isValidFirestoreId(id)) return;
  const path = `collegeNotices/${id}`;
  try {
    await deleteDoc(doc(db, 'collegeNotices', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchCollegeLinks(): Promise<Record<string, CollegeLinks>> {
  const path = 'collegeLinks';
  try {
    const q = query(
      collection(db, path),
      where('collegeId', '!=', ''),
      limit(200)
    );
    const snap = await getDocs(q);
    const map: Record<string, CollegeLinks> = {};
    snap.docs.forEach((d) => {
      const data = d.data();
      map[d.id] = {
        collegeId: String(data.collegeId ?? d.id),
        whatsappUrl: typeof data.whatsappUrl === 'string' ? data.whatsappUrl : undefined,
        joinUrl: typeof data.joinUrl === 'string' ? data.joinUrl : undefined,
        joinLabel: typeof data.joinLabel === 'string' ? data.joinLabel : undefined,
      };
    });
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCollegeLinksDoc(
  actorUid: string,
  links: CollegeLinks
): Promise<void> {
  if (!isValidFirestoreId(links.collegeId)) {
    throw new Error('INVALID_COLLEGE_ID');
  }
  const path = `collegeLinks/${links.collegeId}`;
  const ref = doc(db, 'collegeLinks', links.collegeId);

  const cleanWa = links.whatsappUrl?.trim();
  const cleanJoin = links.joinUrl?.trim();
  const cleanLabel = links.joinLabel?.trim().slice(0, SCHEMA_LIMITS.collegeLinks.joinLabelMax);

  if (cleanWa && !isSafePortalUrl(cleanWa)) {
    throw new Error('INVALID_WHATSAPP_URL');
  }
  if (cleanJoin && !isSafePortalUrl(cleanJoin)) {
    throw new Error('INVALID_JOIN_URL');
  }

  try {
    if (!cleanWa && !cleanJoin && !cleanLabel) {
      await deleteDoc(ref);
      return;
    }

    const existing = await getDoc(ref);
    if (!existing.exists()) {
      const payload: Record<string, unknown> = {
        collegeId: links.collegeId,
        updatedByUid: actorUid,
        updatedAt: serverTimestamp(),
      };
      if (cleanWa) payload.whatsappUrl = cleanWa.slice(0, SCHEMA_LIMITS.collegeLinks.urlMax);
      if (cleanJoin) payload.joinUrl = cleanJoin.slice(0, SCHEMA_LIMITS.collegeLinks.urlMax);
      if (cleanLabel) payload.joinLabel = cleanLabel;
      await setDoc(ref, payload);
    } else {
      const payload: Record<string, unknown | FieldValue> = {
        whatsappUrl: cleanWa ? cleanWa.slice(0, SCHEMA_LIMITS.collegeLinks.urlMax) : deleteField(),
        joinUrl: cleanJoin ? cleanJoin.slice(0, SCHEMA_LIMITS.collegeLinks.urlMax) : deleteField(),
        joinLabel: cleanLabel ? cleanLabel : deleteField(),
        updatedByUid: actorUid,
        updatedAt: serverTimestamp(),
      };
      await updateDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCollegeLinksDoc(collegeId: string): Promise<void> {
  if (!isValidFirestoreId(collegeId)) return;
  const path = `collegeLinks/${collegeId}`;
  try {
    await deleteDoc(doc(db, 'collegeLinks', collegeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}


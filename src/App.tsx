import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import {
  ArrowRight,
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  GripVertical,
  Menu,
  Pencil,
  Plus,
  Search,
  Shield,
  X,
} from 'lucide-react';
import {
  INITIAL_SOCIAL_LINKS,
  INITIAL_UPDATES,
  STORAGE_KEYS,
} from './data/initialData';
import {
  auth,
  googleProvider,
  OWNER_EMAIL,
  testConnection,
} from './lib/firebase';
import {
  addAdminMember,
  batchReorderSocialLinks,
  batchReorderUpdates,
  checkIsAdminUser,
  deleteCollegeLinksDoc,
  deleteCollegeNoticeDoc,
  deleteSocialLinkDoc,
  deleteUpdateDoc,
  ensureOwnerAdminDoc,
  fetchAdminRoster,
  fetchCollegeLinks,
  fetchCollegeNotices,
  fetchPublicSocialLinks,
  fetchPublicUpdates,
  removeAdminMember,
  saveCollegeLinksDoc,
  saveCollegeNoticeDoc,
  saveSocialLinkDoc,
  saveUpdateDoc,
  seedInitialContentToFirestore,
} from './services/firestoreService';
import { LNMU_COLLEGES } from './data/collegesData';
import {
  UPDATE_CATEGORY_LABELS,
  type AdminMember,
  type CollegeInfo,
  type CollegeLinks,
  type CollegeNotice,
  type NetworkUpdate,
  type SocialLinkItem,
  type UpdateCategory,
} from './types';
import { SocialIcon } from './components/SocialIcon';
import { UpdateModal } from './components/UpdateModal';
import { UpdateEditorModal } from './components/UpdateEditorModal';
import { SocialEditorModal } from './components/SocialEditorModal';
import { AdminModal } from './components/AdminModal';
import { CollegeNoticePage } from './components/CollegeNoticePage';
import { CollegeNoticeEditorModal } from './components/CollegeNoticeEditorModal';
import { CollegeLinksEditorModal } from './components/CollegeLinksEditorModal';
import { formatDateHindi, safeExternalHref } from './utils/format';

type PageView = 'home' | 'college-notices';
type FilterTab = 'all' | UpdateCategory | 'saved';

function loadStoredBookmarks(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.bookmarks);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function reorderList<T>(list: T[], fromIndex: number, toIndex: number): T[] {
  if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || toIndex >= list.length) {
    return list;
  }
  const next = [...list];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export default function App() {
  const [pageView, setPageView] = useState<PageView>(() =>
    typeof window !== 'undefined' && window.location.hash === '#college-notices'
      ? 'college-notices'
      : 'home'
  );
  const [updates, setUpdates] = useState<NetworkUpdate[]>(INITIAL_UPDATES);
  const [socialLinks, setSocialLinks] = useState<SocialLinkItem[]>(INITIAL_SOCIAL_LINKS);
  const [collegeNotices, setCollegeNotices] = useState<CollegeNotice[]>([]);
  const [loadingCollegeNotices, setLoadingCollegeNotices] = useState(true);
  const [hasRemoteUpdates, setHasRemoteUpdates] = useState(false);
  const [hasRemoteSocial, setHasRemoteSocial] = useState(false);
  const [loadingContent, setLoadingContent] = useState(true);

  const [bookmarks, setBookmarks] = useState<string[]>(loadStoredBookmarks);

  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authErrorCode, setAuthErrorCode] = useState<string | null>(null);
  const [admins, setAdmins] = useState<AdminMember[]>([]);
  const [adminsLoading, setAdminsLoading] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [selectedUpdate, setSelectedUpdate] = useState<NetworkUpdate | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingUpdate, setEditingUpdate] = useState<NetworkUpdate | null>(null);
  const [socialEditorOpen, setSocialEditorOpen] = useState(false);
  const [editingSocial, setEditingSocial] = useState<SocialLinkItem | null>(null);
  const [collegeEditorOpen, setCollegeEditorOpen] = useState(false);
  const [editingCollegeNotice, setEditingCollegeNotice] = useState<CollegeNotice | null>(null);
  const [presetCollegeId, setPresetCollegeId] = useState<string | undefined>(undefined);
  const [collegeLinksMap, setCollegeLinksMap] = useState<Record<string, CollegeLinks>>({});
  const [editingLinksCollege, setEditingLinksCollege] = useState<CollegeInfo | null>(null);

  const [updatesOrderDirty, setUpdatesOrderDirty] = useState(false);
  const [socialOrderDirty, setSocialOrderDirty] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [dragUpdateIdx, setDragUpdateIdx] = useState<number | null>(null);
  const [dropUpdateIdx, setDropUpdateIdx] = useState<number | null>(null);
  const [dragSocialIdx, setDragSocialIdx] = useState<number | null>(null);
  const [dropSocialIdx, setDropSocialIdx] = useState<number | null>(null);

  const hasRemoteData = hasRemoteUpdates || hasRemoteSocial;

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify(bookmarks));
    } catch {
      // ignore storage errors
    }
  }, [bookmarks]);

  useEffect(() => {
    const syncHash = () => {
      if (window.location.hash === '#college-notices') {
        setPageView('college-notices');
      } else {
        setPageView('home');
      }
    };
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  const navigateToCollegeNotices = useCallback(() => {
    setPageView('college-notices');
    setMobileMenuOpen(false);
    if (window.location.hash !== '#college-notices') {
      window.location.hash = 'college-notices';
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const navigateToHome = useCallback((sectionId?: string) => {
    setPageView('home');
    setMobileMenuOpen(false);
    const targetHash = sectionId ? `#${sectionId}` : '#home';
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    window.setTimeout(() => {
      if (sectionId && sectionId !== 'home') {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }, 30);
  }, []);

  const loadCollegeNoticesList = useCallback(async () => {
    setLoadingCollegeNotices(true);
    try {
      const [list, linksMap] = await Promise.all([
        fetchCollegeNotices(),
        fetchCollegeLinks().catch(() => ({} as Record<string, CollegeLinks>)),
      ]);
      setCollegeNotices(list);
      setCollegeLinksMap(linksMap);
    } catch {
      // keep existing state if fetch fails
    } finally {
      setLoadingCollegeNotices(false);
    }
  }, []);

  const loadPublicContent = useCallback(async () => {
    setLoadingContent(true);
    try {
      const [remoteUpdates, remoteSocial] = await Promise.all([
        fetchPublicUpdates(),
        fetchPublicSocialLinks(),
      ]);
      if (remoteUpdates.length > 0) {
        setUpdates(remoteUpdates.filter((u) => u.id !== 'upd-pg-physics-sem1'));
        setHasRemoteUpdates(true);
      } else {
        setUpdates(INITIAL_UPDATES.map((item, i) => ({ ...item, order: i })));
        setHasRemoteUpdates(false);
      }
      if (remoteSocial.length > 0) {
        setSocialLinks(remoteSocial);
        setHasRemoteSocial(true);
      } else {
        setSocialLinks(INITIAL_SOCIAL_LINKS.map((item, i) => ({ ...item, order: i })));
        setHasRemoteSocial(false);
      }
      setUpdatesOrderDirty(false);
      setSocialOrderDirty(false);
    } catch {
      setUpdates(INITIAL_UPDATES.map((item, i) => ({ ...item, order: i })));
      setSocialLinks(INITIAL_SOCIAL_LINKS.map((item, i) => ({ ...item, order: i })));
    } finally {
      setLoadingContent(false);
    }
  }, []);

  useEffect(() => {
    void testConnection();
    void loadPublicContent();
    void loadCollegeNoticesList();
  }, [loadPublicContent, loadCollegeNoticesList]);

  const loadAdmins = useCallback(async () => {
    setAdminsLoading(true);
    try {
      const list = await fetchAdminRoster();
      setAdmins(list);
    } catch {
      // keep UI usable
    } finally {
      setAdminsLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        const verifiedAdmin = await checkIsAdminUser(user.email, user.emailVerified);
        setIsAdmin(verifiedAdmin);
        if (verifiedAdmin) {
          if (user.email?.trim().toLowerCase() === OWNER_EMAIL && user.emailVerified) {
            try {
              await ensureOwnerAdminDoc(
                user.uid,
                user.email,
                user.displayName || 'Mithila Network Owner'
              );
            } catch {
              // ignore if already exists
            }
          }
          await loadAdmins();
        } else {
          setAdmins([]);
        }
      } else {
        setIsAdmin(false);
        setAdmins([]);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, [loadAdmins]);

  const mapAuthError = (error: unknown): { code: string | null; message: string } => {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code ?? '')
        : '';
    if (code === 'auth/unauthorized-domain') {
      const host = typeof window !== 'undefined' ? window.location.hostname : '';
      return {
        code,
        message: `यह डोमेन (${host}) Firebase Authorized domains में जुड़ा नहीं है। Firebase Console → Authentication → Settings → Authorized domains में नीचे दिया गया डोमेन जोड़ें।`,
      };
    }
    if (code === 'auth/popup-blocked') {
      return {
        code,
        message: 'ब्राउज़र ने लॉगिन पॉपअप ब्लॉक कर दिया है। पॉपअप की अनुमति दें या नीचे “Redirect से लॉगिन करें” चुनें।',
      };
    }
    if (code === 'auth/popup-closed-by-user') {
      return {
        code,
        message: 'लॉगिन विंडो बंद कर दी गई थी। कृपया दोबारा कोशिश करें।',
      };
    }
    if (code === 'auth/operation-not-allowed') {
      return {
        code,
        message: 'Firebase Console में Google Sign-In चालू नहीं है। कृपया Authentication → Sign-in method में Google चालू करें।',
      };
    }
    if (code === 'auth/network-request-failed') {
      return {
        code,
        message: 'इंटरनेट कनेक्शन की समस्या से लॉगिन नहीं हो सका। कृपया पुनः प्रयास करें।',
      };
    }
    return {
      code: code || null,
      message: `लॉगिन पूरा नहीं हो सका${code ? ` (${code})` : ''}। कृपया पुनः प्रयास करें।`,
    };
  };

  useEffect(() => {
    void getRedirectResult(auth).catch((error) => {
      const mapped = mapAuthError(error);
      setAuthErrorCode(mapped.code);
      setAuthError(mapped.message);
    });
  }, []);

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    setAuthErrorCode(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const mapped = mapAuthError(error);
      setAuthErrorCode(mapped.code);
      setAuthError(mapped.message);
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignInRedirect = async () => {
    setSigningIn(true);
    setAuthError(null);
    setAuthErrorCode(null);
    try {
      await signInWithRedirect(auth, googleProvider);
    } catch (error) {
      const mapped = mapAuthError(error);
      setAuthErrorCode(mapped.code);
      setAuthError(mapped.message);
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      showToast('लॉगआउट हो गया');
      setAdminModalOpen(false);
    } catch {
      showToast('लॉगआउट में समस्या आई');
    }
  };

  const handleSeedDefaults = async () => {
    if (!currentUser || !isAdmin) return;
    setSeeding(true);
    try {
      await seedInitialContentToFirestore(currentUser.uid);
      await loadPublicContent();
      showToast('डिफ़ॉल्ट अपडेट और सोशल लिंक डेटाबेस में सेव हो गए');
    } catch {
      showToast('डेटाबेस में सेव करने में समस्या आई');
    } finally {
      setSeeding(false);
    }
  };

  const handleCopy = async (text: string, label: string, id?: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const input = document.createElement('textarea');
        input.value = text;
        input.style.position = 'fixed';
        input.style.opacity = '0';
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      if (id) {
        setCopiedId(id);
        window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
      }
      showToast(label);
    } catch {
      showToast('कृपया टेक्स्ट चुनकर कॉपी करें');
    }
  };

  const toggleBookmark = (id: string) => {
    setBookmarks((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((item) => item !== id) : [...prev, id];
      showToast(exists ? 'बुकमार्क हटाया गया' : 'अपडेट सहेजा गया');
      return next;
    });
  };

  const handleSaveUpdate = async (item: NetworkUpdate) => {
    if (!currentUser || !isAdmin) return;
    try {
      if (!hasRemoteData) {
        await seedInitialContentToFirestore(currentUser.uid);
      }
      const isNew = !editingUpdate;
      await saveUpdateDoc(
        currentUser.uid,
        {
          ...item,
          order: isNew ? updates.length : (item.order ?? 0),
        },
        isNew
      );
      await loadPublicContent();
      showToast(isNew ? 'नया अपडेट प्रकाशित हो गया' : 'अपडेट बदल दिया गया');
      setEditingUpdate(null);
    } catch {
      showToast('अपडेट सेव करने में समस्या आई');
    }
  };

  const handleDeleteUpdate = async (id: string) => {
    if (!isAdmin) return;
    try {
      if (hasRemoteUpdates) {
        await deleteUpdateDoc(id);
        await loadPublicContent();
      } else {
        setUpdates((prev) => prev.filter((u) => u.id !== id));
      }
      setBookmarks((prev) => prev.filter((b) => b !== id));
      showToast('अपडेट हटा दिया गया');
    } catch {
      showToast('अपडेट हटाने में समस्या आई');
    }
  };

  const handleReorderUpdates = (next: NetworkUpdate[]) => {
    setUpdates(next.map((item, idx) => ({ ...item, order: idx })));
    setUpdatesOrderDirty(true);
  };

  const handleSaveUpdatesOrder = async () => {
    if (!currentUser || !isAdmin) return;
    setSavingOrder(true);
    try {
      if (!hasRemoteUpdates) {
        await seedInitialContentToFirestore(currentUser.uid);
      }
      await batchReorderUpdates(updates);
      setUpdatesOrderDirty(false);
      await loadPublicContent();
      showToast('अपडेट का नया क्रम सेव हो गया');
    } catch {
      showToast('क्रम सेव करने में समस्या आई');
    } finally {
      setSavingOrder(false);
    }
  };

  const handleSaveSocial = async (item: SocialLinkItem) => {
    if (!currentUser || !isAdmin) return;
    try {
      if (!hasRemoteData) {
        await seedInitialContentToFirestore(currentUser.uid);
      }
      const isNew = !editingSocial;
      await saveSocialLinkDoc(
        {
          ...item,
          order: isNew ? socialLinks.length : (item.order ?? 0),
        },
        isNew
      );
      await loadPublicContent();
      showToast(isNew ? 'नया सोशल लिंक जुड़ गया' : 'सोशल लिंक अपडेट हुआ');
      setEditingSocial(null);
    } catch {
      showToast('सोशल लिंक सेव करने में समस्या आई');
    }
  };

  const handleDeleteSocial = async (id: string) => {
    if (!isAdmin) return;
    try {
      if (hasRemoteSocial) {
        await deleteSocialLinkDoc(id);
        await loadPublicContent();
      } else {
        setSocialLinks((prev) => prev.filter((s) => s.id !== id));
      }
      showToast('सोशल लिंक हटाया गया');
    } catch {
      showToast('सोशल लिंक हटाने में समस्या आई');
    }
  };

  const handleReorderSocial = (next: SocialLinkItem[]) => {
    setSocialLinks(next.map((item, idx) => ({ ...item, order: idx })));
    setSocialOrderDirty(true);
  };

  const handleSaveSocialOrder = async () => {
    if (!currentUser || !isAdmin) return;
    setSavingOrder(true);
    try {
      if (!hasRemoteSocial) {
        await seedInitialContentToFirestore(currentUser.uid);
      }
      await batchReorderSocialLinks(socialLinks);
      setSocialOrderDirty(false);
      await loadPublicContent();
      showToast('सोशल मीडिया का नया क्रम सेव हो गया');
    } catch {
      showToast('क्रम सेव करने में समस्या आई');
    } finally {
      setSavingOrder(false);
    }
  };

  const handleAddAdmin = async (email: string, displayName: string) => {
    if (!currentUser || !isAdmin) return;
    await addAdminMember(currentUser.uid, email, displayName);
    await loadAdmins();
    showToast(`${email} को Admin सूची में जोड़ दिया गया`);
  };

  const handleRemoveAdmin = async (adminId: string) => {
    if (!isAdmin) return;
    try {
      await removeAdminMember(adminId);
      await loadAdmins();
      showToast('एडमिन को हटा दिया गया');
    } catch {
      showToast('एडमिन हटाने में समस्या आई');
    }
  };

  const handleSaveCollegeNotice = async (item: CollegeNotice) => {
    if (!currentUser || !isAdmin) return;
    try {
      const isNew = !editingCollegeNotice;
      await saveCollegeNoticeDoc(currentUser.uid, item, isNew);
      await loadCollegeNoticesList();
      showToast(isNew ? 'नया कॉलेज नोटिस प्रकाशित हो गया' : 'कॉलेज नोटिस अपडेट हो गया');
      setEditingCollegeNotice(null);
      setPresetCollegeId(undefined);
    } catch {
      showToast('कॉलेज नोटिस सेव करने में समस्या आई');
    }
  };

  const handleDeleteCollegeNotice = async (id: string) => {
    if (!isAdmin) return;
    try {
      await deleteCollegeNoticeDoc(id);
      await loadCollegeNoticesList();
      showToast('कॉलेज नोटिस हटा दिया गया');
    } catch {
      showToast('कॉलेज नोटिस हटाने में समस्या आई');
    }
  };

  const handleSaveCollegeLinks = async (links: CollegeLinks) => {
    if (!currentUser || !isAdmin) return;
    try {
      await saveCollegeLinksDoc(currentUser.uid, links);
      const updated = await fetchCollegeLinks();
      setCollegeLinksMap(updated);
      showToast('कॉलेज WhatsApp व जॉइन लिंक सहेजे गए');
    } catch {
      showToast('कॉलेज लिंक सेव करने में समस्या आई');
    }
  };

  const handleResetCollegeLinks = async (collegeId: string) => {
    if (!isAdmin) return;
    try {
      await deleteCollegeLinksDoc(collegeId);
      const updated = await fetchCollegeLinks();
      setCollegeLinksMap(updated);
      showToast('डिफ़ॉल्ट लिंक वापस सेट हो गया');
    } catch {
      showToast('लिंक रीसेट करने में समस्या आई');
    }
  };

  const filteredUpdates = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return updates.filter((item) => {
      const matchesTab =
        activeTab === 'all'
          ? true
          : activeTab === 'saved'
            ? bookmarks.includes(item.id)
            : item.category === activeTab;
      if (!matchesTab) return false;
      if (!query) return true;
      const haystack = `${item.title} ${item.summary} ${item.source} ${UPDATE_CATEGORY_LABELS[item.category]}`.toLowerCase();
      return haystack.includes(query);
    });
  }, [updates, activeTab, bookmarks, searchQuery]);

  const canDragUpdatesInline = isAdmin && activeTab === 'all' && !searchQuery.trim();

  const handleHeroSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    document.getElementById('updates')?.scrollIntoView({ behavior: 'smooth' });
  };

  const filterTabs: Array<{ id: FilterTab; label: string }> = [
    { id: 'all', label: 'सभी' },
    { id: 'university', label: 'यूनिवर्सिटी' },
    { id: 'result', label: 'रिजल्ट व परीक्षा' },
    { id: 'notice', label: 'सूचना' },
    { id: 'video', label: 'वीडियो' },
    ...(bookmarks.length > 0 ? [{ id: 'saved' as const, label: `सहेजे गए (${bookmarks.length})` }] : []),
  ];

  return (
    <div id="home" className="min-h-screen flex flex-col bg-[#071A14] text-[#F5F0E1]">
      {/* Gold & Emerald Border Band */}
      <div className="mithila-band" aria-hidden="true" />

      {/* Top Strip */}
      <div className="bg-[#04110D] text-[#E6D39D] text-xs border-b border-[#18382C]">
        <div className="w-[min(1220px,calc(100%-28px))] mx-auto py-1.5 flex items-center justify-between gap-3">
          <span className="truncate">मिथिला नेटवर्क · स्वतंत्र छात्र सहायता मंच (गैर-आधिकारिक)</span>
          <span className="hidden sm:inline whitespace-nowrap">Student Support · कोई आधिकारिक वेबसाइट नहीं</span>
        </div>
      </div>

      {/* 3-Zone Sticky Header */}
      <header className="bg-[#0A221A]/95 backdrop-blur-sm sticky top-0 z-40 border-b border-[#214A3B]">
        <div className="w-[min(1220px,calc(100%-28px))] mx-auto h-[68px] flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => navigateToHome('home')}
            className="flex items-center gap-3 shrink-0 whitespace-nowrap cursor-pointer"
          >
            <span className="w-10 h-10 rounded-[12px] mithila-logo grid place-items-center text-sm font-extrabold">
              MN
            </span>
            <span className="text-[17px] font-extrabold tracking-tight text-[#F5F0E1]">
              Mithila Network
            </span>
          </button>

          {/* Zone 2: Clean single-line navigation */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-[#C6D5CD]">
            <button
              type="button"
              onClick={() => navigateToHome('home')}
              className={`hover:text-[#D4A843] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                pageView === 'home' ? 'text-[#F5F0E1]' : ''
              }`}
            >
              होम
            </button>
            <button
              type="button"
              onClick={() => navigateToHome('updates')}
              className="hover:text-[#D4A843] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              अपडेट
            </button>
            <button
              type="button"
              onClick={navigateToCollegeNotices}
              className={`hover:text-[#D4A843] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                pageView === 'college-notices' ? 'text-[#D4A843]' : ''
              }`}
            >
              कॉलेज नोटिस
            </button>
            <button
              type="button"
              onClick={() => navigateToHome('social')}
              className="hover:text-[#D4A843] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              सोशल लिंक
            </button>
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setAdminModalOpen(true)}
              className={`hidden md:inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isAdmin
                  ? 'bg-[#1D6E52] hover:bg-[#258665] text-[#F5F0E1]'
                  : 'bg-[#D4A843] hover:bg-[#E5BE62] text-[#04110D]'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              {isAdmin ? 'Admin पैनल' : 'Admin'}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              aria-label="मेनू खोलें"
              aria-expanded={mobileMenuOpen}
              className="md:hidden w-10 h-10 rounded-[10px] bg-[#14382B] text-[#F0DC9B] border border-[#214A3B] grid place-items-center cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Nav */}
        {mobileMenuOpen && (
          <nav className="md:hidden border-t border-[#214A3B] bg-[#0A221A] px-4 py-3 space-y-1">
            <button
              type="button"
              onClick={() => navigateToHome('home')}
              className="w-full text-left block px-3 py-2.5 rounded-[10px] text-sm font-semibold text-[#F5F0E1] hover:bg-[#14382B] transition-colors cursor-pointer"
            >
              होम
            </button>
            <button
              type="button"
              onClick={() => navigateToHome('updates')}
              className="w-full text-left block px-3 py-2.5 rounded-[10px] text-sm font-semibold text-[#F5F0E1] hover:bg-[#14382B] transition-colors cursor-pointer"
            >
              ताज़ा अपडेट
            </button>
            <button
              type="button"
              onClick={navigateToCollegeNotices}
              className={`w-full text-left block px-3 py-2.5 rounded-[10px] text-sm font-semibold hover:bg-[#14382B] transition-colors cursor-pointer ${
                pageView === 'college-notices' ? 'text-[#D4A843]' : 'text-[#F5F0E1]'
              }`}
            >
              कॉलेज नोटिस ({LNMU_COLLEGES.length} कॉलेज)
            </button>
            <button
              type="button"
              onClick={() => navigateToHome('social')}
              className="w-full text-left block px-3 py-2.5 rounded-[10px] text-sm font-semibold text-[#F5F0E1] hover:bg-[#14382B] transition-colors cursor-pointer"
            >
              सोशल मीडिया लिंक
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setAdminModalOpen(true);
              }}
              className="w-full text-left px-3 py-2.5 rounded-[10px] text-sm font-bold text-[#D4A843] hover:bg-[#14382B] transition-colors cursor-pointer"
            >
              {isAdmin ? 'Admin पैनल खोलें' : 'Admin लॉगिन'}
            </button>
          </nav>
        )}
      </header>

      <main className="flex-1">
        {pageView === 'college-notices' ? (
          <CollegeNoticePage
            notices={collegeNotices}
            collegeLinks={collegeLinksMap}
            loading={loadingCollegeNotices}
            isAdmin={isAdmin}
            copiedId={copiedId}
            onBackHome={() => navigateToHome('home')}
            onCopy={(text, label, id) => void handleCopy(text, label, id)}
            onNewNotice={(collegeId) => {
              setEditingCollegeNotice(null);
              setPresetCollegeId(collegeId);
              setCollegeEditorOpen(true);
            }}
            onEditNotice={(notice) => {
              setEditingCollegeNotice(notice);
              setPresetCollegeId(undefined);
              setCollegeEditorOpen(true);
            }}
            onDeleteNotice={(id) => void handleDeleteCollegeNotice(id)}
            onEditCollegeLinks={(college) => setEditingLinksCollege(college)}
          />
        ) : (
        <>
        {/* Hero Section */}
        <section className="mithila-hero border-b border-[#214A3B] py-10 md:py-13">
          <div className="w-[min(1220px,calc(100%-28px))] mx-auto grid grid-cols-1 lg:grid-cols-[1.18fr_0.82fr] gap-7 items-stretch">
            <div className="flex flex-col justify-center">
              <p className="text-xs font-bold text-[#D4A843] tracking-wide mb-2.5">
                Mithila Network · छात्र सहायता (Student Support) — गैर-आधिकारिक
              </p>
              <h1 className="text-[clamp(29px,4vw,46px)] leading-[1.16] font-extrabold text-[#F5F0E1] max-w-2xl">
                मिथिला नेटवर्क के सभी अपडेट और लिंक{' '}
                <span className="text-[#D4A843]">होम पेज पर</span>
              </h1>
              <p className="text-[#A9BDB2] text-sm md:text-[15px] mt-3 max-w-[60ch] leading-relaxed">
                LNMU से जुड़े छात्र अपडेट, परीक्षा व रिजल्ट जानकारी, नोट्स और हमारे YouTube, Telegram व WhatsApp लिंक एक जगह।
              </p>
              <p className="text-xs text-[#E6D39D] mt-2.5 max-w-[62ch] leading-relaxed">
                अस्वीकरण: यह केवल छात्र सहायता (Student Support) के लिए बनाया गया स्वतंत्र मंच है — यह LNMU या किसी भी विश्वविद्यालय/सरकार की आधिकारिक वेबसाइट नहीं है।
              </p>

              <form
                onSubmit={handleHeroSearchSubmit}
                className="mt-5 flex flex-col sm:flex-row gap-2 bg-[#0E2B21] border border-[#255442] p-1.5 rounded-[14px] mithila-shadow max-w-xl"
              >
                <div className="flex items-center gap-2.5 flex-1 px-3 min-w-0">
                  <Search className="w-4 h-4 text-[#D4A843] shrink-0" aria-hidden="true" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="अपडेट खोजें — LNMU, रिजल्ट, सूचना..."
                    aria-label="अपडेट खोजें"
                    className="w-full py-2 text-sm text-[#F5F0E1] placeholder:text-[#7E988B] bg-transparent outline-none min-w-0"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-[10px] bg-[#D4A843] hover:bg-[#E5BE62] text-[#04110D] text-sm font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  अपडेट देखें
                </button>
              </form>
            </div>

            {/* Deep Emerald & Gold Overview Panel */}
            <aside className="bg-[#0B231B] border border-[#2A5945] text-[#F5F0E1] rounded-[22px] p-6 mithila-hero-panel-shadow flex flex-col justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#F0DC9B]">सीधे जुड़ें</h2>
                <p className="text-xs text-[#A9BDB2] mt-1">
                  मिथिला नेटवर्क के छात्र सहायता चैनल नीचे होम पेज पर हैं।
                </p>

                <div className="grid grid-cols-3 gap-2.5 mt-4">
                  <a
                    href="#updates"
                    className="rounded-[14px] bg-[#133629] hover:bg-[#194534] border border-[#285643] p-3 transition-colors block"
                  >
                    <strong className="text-xl font-extrabold text-[#D4A843] block tabular-nums">
                      {updates.length}
                    </strong>
                    <span className="text-[11px] text-[#C6D5CD]">ताज़ा अपडेट</span>
                  </a>
                  <button
                    type="button"
                    onClick={navigateToCollegeNotices}
                    className="rounded-[14px] bg-[#133629] hover:bg-[#194534] border border-[#285643] p-3 transition-colors block text-left cursor-pointer"
                  >
                    <strong className="text-xl font-extrabold text-[#D4A843] block tabular-nums">
                      {LNMU_COLLEGES.length}
                    </strong>
                    <span className="text-[11px] text-[#C6D5CD]">कॉलेज नोटिस</span>
                  </button>
                  <a
                    href="#social"
                    className="rounded-[14px] bg-[#133629] hover:bg-[#194534] border border-[#285643] p-3 transition-colors block"
                  >
                    <strong className="text-xl font-extrabold text-[#D4A843] block tabular-nums">
                      {socialLinks.length}
                    </strong>
                    <span className="text-[11px] text-[#C6D5CD]">सोशल चैनल</span>
                  </a>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-[#1F4938] flex flex-wrap items-center gap-x-4 gap-y-2">
                {socialLinks.slice(0, 3).map((soc) => (
                  <a
                    key={soc.id}
                    href={safeExternalHref(soc.url) ?? '#social'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#F0DC9B] hover:text-[#D4A843] transition-colors"
                  >
                    {soc.name.replace(' Channel', '')}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ))}
              </div>
            </aside>
          </div>
        </section>

        {/* Active Admin Bar on Home when signed in as Admin */}
        {isAdmin && (
          <div className="bg-[#0B2219] text-[#F5F0E1] border-b border-[#D4A843]/35">
            <div className="w-[min(1220px,calc(100%-28px))] mx-auto py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                <span className="font-extrabold text-[#D4A843]">Admin मोड सक्रिय</span>
                <span className="text-[#4B7564]" aria-hidden="true">·</span>
                <span className="text-[#C6D5CD]">
                  आप नीचे कार्ड को सीधे Drag & Drop करके क्रम बदल सकते हैं।
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!hasRemoteData && (
                  <button
                    type="button"
                    onClick={handleSeedDefaults}
                    disabled={seeding}
                    className="px-3 py-1.5 rounded-[8px] bg-[#D4A843] text-[#04110D] text-xs font-extrabold cursor-pointer disabled:opacity-60"
                  >
                    {seeding ? 'सेव हो रहा...' : 'डेटाबेस में सेव करें'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setEditingUpdate(null);
                    setEditorOpen(true);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[8px] bg-[#1D6E52] hover:bg-[#258665] text-white text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  अपडेट जोड़ें
                </button>
                <button
                  type="button"
                  onClick={() => setAdminModalOpen(true)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[8px] bg-[#14382B] hover:bg-[#1C4D3B] border border-[#285643] text-[#F0DC9B] text-xs font-bold cursor-pointer"
                >
                  <Shield className="w-3.5 h-3.5" />
                  एडमिन व Drag-Drop
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Home Main Dual Section: Updates + Social Media Links */}
        <section id="updates" className="py-10 md:py-12 scroll-mt-20">
          <div className="w-[min(1220px,calc(100%-28px))] mx-auto grid grid-cols-1 xl:grid-cols-[1.35fr_0.65fr] gap-8 items-start">
            {/* LEFT: Updates right on Home */}
            <div>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-4">
                <div>
                  <h2 className="text-2xl font-extrabold text-[#F5F0E1]">ताज़ा अपडेट</h2>
                  <p className="text-sm text-[#A9BDB2] mt-1">
                    {canDragUpdatesInline
                      ? 'खींचकर (Drag & Drop) क्रम बदलें और “क्रम सहेजें” दबाएँ।'
                      : 'नई सूचनाएँ, परीक्षा अपडेट और महत्वपूर्ण घोषणाएँ।'}
                  </p>
                </div>

                {isAdmin && (
                  <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                    {updatesOrderDirty && (
                      <button
                        type="button"
                        onClick={handleSaveUpdatesOrder}
                        disabled={savingOrder}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-[#1D6E52] hover:bg-[#258665] text-white text-xs font-bold cursor-pointer disabled:opacity-60 whitespace-nowrap"
                      >
                        <Check className="w-3.5 h-3.5" />
                        {savingOrder ? 'सहेज रहे...' : 'क्रम सहेजें'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setEditingUpdate(null);
                        setEditorOpen(true);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-[#0E2B21] hover:bg-[#14382B] text-[#F0DC9B] border border-[#214A3B] text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Plus className="w-4 h-4 text-[#D4A843]" />
                      नया अपडेट
                    </button>
                  </div>
                )}
              </div>

              {/* Filter Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div
                  className="flex items-center gap-1 p-1 rounded-[12px] bg-[#0B231B] border border-[#214A3B] overflow-x-auto max-w-full"
                  role="tablist"
                  aria-label="अपडेट श्रेणी चुनें"
                >
                  {filterTabs.map((tab) => {
                    const isActive = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setActiveTab(tab.id)}
                        className={`px-3 py-1.5 rounded-[9px] text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isActive
                            ? 'bg-[#D4A843] text-[#04110D]'
                            : 'text-[#A9BDB2] hover:bg-[#14382B] hover:text-[#F5F0E1]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                {searchQuery.trim() && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D4A843] hover:underline cursor-pointer"
                  >
                    खोज साफ करें
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Editorial List Card */}
              <div className="bg-[#0E2B21] border border-[#214A3B] rounded-[18px] mithila-shadow overflow-hidden">
                {loadingContent ? (
                  <div className="px-6 py-12 text-center text-sm text-[#A9BDB2]">
                    अपडेट लोड हो रहे हैं...
                  </div>
                ) : filteredUpdates.length === 0 ? (
                  <div className="px-6 py-12 text-center">
                    <p className="text-sm font-semibold text-[#F5F0E1]">
                      इस फ़िल्टर में कोई अपडेट नहीं मिला।
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setActiveTab('all');
                      }}
                      className="mt-4 px-4 py-2 rounded-[10px] bg-[#14382B] text-[#F0DC9B] border border-[#214A3B] text-xs font-bold hover:bg-[#1C4D3B] transition-colors cursor-pointer"
                    >
                      सभी अपडेट दिखाएँ
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-[#18382C]">
                    {filteredUpdates.map((item, idx) => {
                      const isSaved = bookmarks.includes(item.id);
                      const href = safeExternalHref(item.link);
                      const isAnchor = href?.startsWith('#');

                      return (
                        <article
                          key={item.id}
                          draggable={canDragUpdatesInline}
                          onDragStart={() => canDragUpdatesInline && setDragUpdateIdx(idx)}
                          onDragOver={(e) => {
                            if (!canDragUpdatesInline) return;
                            e.preventDefault();
                            if (dropUpdateIdx !== idx) setDropUpdateIdx(idx);
                          }}
                          onDragLeave={() => {
                            if (dropUpdateIdx === idx) setDropUpdateIdx(null);
                          }}
                          onDrop={() => {
                            if (canDragUpdatesInline && dragUpdateIdx !== null && dragUpdateIdx !== idx) {
                              handleReorderUpdates(reorderList(updates, dragUpdateIdx, idx));
                            }
                            setDragUpdateIdx(null);
                            setDropUpdateIdx(null);
                          }}
                          onDragEnd={() => {
                            setDragUpdateIdx(null);
                            setDropUpdateIdx(null);
                          }}
                          className={`px-5 py-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 transition-colors ${
                            dropUpdateIdx === idx && dragUpdateIdx !== idx
                              ? 'bg-[#174030] ring-1 ring-inset ring-[#D4A843]'
                              : 'hover:bg-[#123327]'
                          } ${dragUpdateIdx === idx ? 'opacity-55' : ''}`}
                        >
                          <div className="flex items-start gap-2.5 min-w-0 flex-1">
                            {canDragUpdatesInline && (
                              <span
                                className="mt-1 text-[#7D998C] hover:text-[#D4A843] cursor-grab active:cursor-grabbing shrink-0"
                                title="खींचकर क्रम बदलें"
                              >
                                <GripVertical className="w-4 h-4" />
                              </span>
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold text-[#A9BDB2] mb-1.5">
                                <span
                                  className={
                                    item.category === 'video'
                                      ? 'text-[#F07167]'
                                      : item.category === 'result'
                                        ? 'text-[#6EE7B7]'
                                        : 'text-[#D4A843]'
                                  }
                                >
                                  {UPDATE_CATEGORY_LABELS[item.category]}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{item.source}</span>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">{formatDateHindi(item.date)}</span>
                                {item.pinned && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="text-[#F0DC9B]">पिन किया गया</span>
                                  </>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={() => setSelectedUpdate(item)}
                                className="text-left group cursor-pointer"
                              >
                                <h3 className="text-[15px] font-bold text-[#F5F0E1] group-hover:text-[#D4A843] transition-colors leading-snug">
                                  {item.title}
                                </h3>
                              </button>

                              <p className="text-xs md:text-[13px] text-[#A9BDB2] mt-1.5 leading-relaxed">
                                {item.summary}
                              </p>

                              <div className="mt-3 flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setSelectedUpdate(item)}
                                  className="inline-flex items-center gap-1 text-xs font-bold text-[#D4A843] hover:text-[#F0DC9B] cursor-pointer whitespace-nowrap"
                                >
                                  पूरा पढ़ें
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                                {href && !isAnchor && (
                                  <a
                                    href={href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] bg-[#14382B] hover:bg-[#1C4D3B] border border-[#255442] text-[#F0DC9B] text-xs font-bold transition-colors whitespace-nowrap"
                                  >
                                    {item.linkLabel || 'लिंक'}
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingUpdate(item);
                                  setEditorOpen(true);
                                }}
                                aria-label="अपडेट संपादित करें"
                                className="w-8 h-8 rounded-[9px] grid place-items-center bg-[#071A14] text-[#F0DC9B] border border-[#214A3B] hover:bg-[#14382B] transition-colors cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => toggleBookmark(item.id)}
                              aria-label={isSaved ? 'बुकमार्क हटाएँ' : 'अपडेट सहेजें'}
                              className={`w-8 h-8 rounded-[9px] grid place-items-center border transition-colors cursor-pointer ${
                                isSaved
                                  ? 'bg-[#D4A843] text-[#04110D] border-[#D4A843]'
                                  : 'bg-[#071A14] text-[#A9BDB2] border-[#214A3B] hover:bg-[#14382B] hover:text-[#F0DC9B]'
                              }`}
                            >
                              <Bookmark
                                className="w-3.5 h-3.5"
                                fill={isSaved ? 'currentColor' : 'none'}
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopy(
                                  `${item.title}\n${item.summary}${href && !isAnchor ? `\n${href}` : ''}`,
                                  'अपडेट कॉपी हो गया',
                                  item.id
                                )
                              }
                              aria-label="अपडेट कॉपी करें"
                              className="w-8 h-8 rounded-[9px] grid place-items-center bg-[#071A14] text-[#A9BDB2] border border-[#214A3B] hover:bg-[#14382B] hover:text-[#F0DC9B] transition-colors cursor-pointer"
                            >
                              {copiedId === item.id ? (
                                <Check className="w-3.5 h-3.5 text-[#6EE7B7]" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT: Social Media Links right on Home */}
            <aside id="social" className="scroll-mt-20">
              <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-2xl font-extrabold text-[#F5F0E1]">सोशल मीडिया</h2>
                  <p className="text-sm text-[#A9BDB2] mt-1">
                    {isAdmin
                      ? 'कार्ड खींचकर क्रम बदलें।'
                      : 'छात्र सहायता चैनलों से जुड़ें।'}
                  </p>
                </div>

                {isAdmin && (
                  <div className="flex items-center gap-1.5">
                    {socialOrderDirty && (
                      <button
                        type="button"
                        onClick={handleSaveSocialOrder}
                        disabled={savingOrder}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[9px] bg-[#1D6E52] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                      >
                        <Check className="w-3.5 h-3.5" />
                        सहेजें
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSocial(null);
                        setSocialEditorOpen(true);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[9px] bg-[#0E2B21] border border-[#214A3B] text-[#F0DC9B] hover:bg-[#14382B] text-xs font-bold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#D4A843]" />
                      लिंक
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-3.5">
                {socialLinks.map((social, idx) => {
                  const href = safeExternalHref(social.url) ?? '#social';
                  const isCopied = copiedId === social.id;

                  return (
                    <div
                      key={social.id}
                      draggable={isAdmin}
                      onDragStart={() => isAdmin && setDragSocialIdx(idx)}
                      onDragOver={(e) => {
                        if (!isAdmin) return;
                        e.preventDefault();
                        if (dropSocialIdx !== idx) setDropSocialIdx(idx);
                      }}
                      onDragLeave={() => {
                        if (dropSocialIdx === idx) setDropSocialIdx(null);
                      }}
                      onDrop={() => {
                        if (isAdmin && dragSocialIdx !== null && dragSocialIdx !== idx) {
                          handleReorderSocial(reorderList(socialLinks, dragSocialIdx, idx));
                        }
                        setDragSocialIdx(null);
                        setDropSocialIdx(null);
                      }}
                      onDragEnd={() => {
                        setDragSocialIdx(null);
                        setDropSocialIdx(null);
                      }}
                      className={`bg-[#0E2B21] border rounded-[16px] p-4 mithila-shadow transition-colors ${
                        dropSocialIdx === idx && dragSocialIdx !== idx
                          ? 'border-[#D4A843] bg-[#163F30]'
                          : 'border-[#214A3B] hover:border-[#346954]'
                      } ${dragSocialIdx === idx ? 'opacity-55' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {isAdmin && (
                            <span
                              className="text-[#7D998C] hover:text-[#D4A843] cursor-grab active:cursor-grabbing shrink-0"
                              title="खींचकर क्रम बदलें"
                            >
                              <GripVertical className="w-4 h-4" />
                            </span>
                          )}
                          <SocialIcon platform={social.platform} />
                          <div className="min-w-0">
                            <h3 className="text-[14px] font-bold text-[#F5F0E1] truncate">
                              {social.name}
                            </h3>
                            <p className="text-[11px] text-[#A9BDB2] truncate">{social.handle}</p>
                          </div>
                        </div>

                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSocial(social);
                              setSocialEditorOpen(true);
                            }}
                            aria-label={`${social.name} संपादित करें`}
                            className="w-7 h-7 rounded-[7px] bg-[#14382B] text-[#F0DC9B] hover:bg-[#1C4D3B] border border-[#214A3B] grid place-items-center shrink-0 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      <p className="text-xs text-[#A9BDB2] mt-2.5 leading-relaxed">
                        {social.description}
                      </p>

                      <div className="flex items-center gap-2 mt-3 pt-2.5 border-t border-[#18382C]">
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-[9px] bg-[#D4A843] hover:bg-[#E5BE62] text-[#04110D] text-xs font-extrabold transition-colors whitespace-nowrap"
                        >
                          {social.actionLabel}
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(social.url, `${social.name} लिंक कॉपी हो गया`, social.id)
                          }
                          aria-label={`${social.name} लिंक कॉपी करें`}
                          title="लिंक कॉपी करें"
                          className="w-9 h-9 rounded-[9px] bg-[#071A14] hover:bg-[#14382B] border border-[#214A3B] text-[#F0DC9B] grid place-items-center shrink-0 transition-colors cursor-pointer"
                        >
                          {isCopied ? (
                            <Check className="w-4 h-4 text-[#6EE7B7]" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </aside>
          </div>
        </section>
        </>
        )}
      </main>

      {/* Footer Band & Footer */}
      <div className="mithila-band mt-6" aria-hidden="true" />
      <footer className="bg-[#04110D] text-[#E6D39D] border-t border-[#18382C]">
        <div className="w-[min(1220px,calc(100%-28px))] mx-auto py-9">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr] gap-8">
            <div>
              <div className="flex items-center gap-2.5 mb-2.5">
                <span className="w-8 h-8 rounded-[9px] mithila-logo grid place-items-center text-xs font-extrabold">
                  MN
                </span>
                <span className="text-base font-extrabold text-[#F5F0E1]">Mithila Network</span>
              </div>
              <p className="text-xs text-[#A9BDB2] max-w-sm leading-relaxed">
                मिथिला और बिहार के छात्रों के लिए बनाया गया एक स्वतंत्र छात्र सहायता (Student Support) पोर्टल — अपडेट और सोशल मीडिया लिंक एक सरल जगह।
              </p>
            </div>

            <div>
              <h3 className="text-sm font-bold text-[#F0DC9B] mb-2.5">सेक्शन</h3>
              <ul className="space-y-1.5 text-xs text-[#A9BDB2]">
                <li>
                  <button
                    type="button"
                    onClick={() => navigateToHome('home')}
                    className="hover:text-[#D4A843] transition-colors cursor-pointer"
                  >
                    होम
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigateToHome('updates')}
                    className="hover:text-[#D4A843] transition-colors cursor-pointer"
                  >
                    ताज़ा अपडेट
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={navigateToCollegeNotices}
                    className="hover:text-[#D4A843] transition-colors cursor-pointer"
                  >
                    कॉलेज नोटिस ({LNMU_COLLEGES.length})
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigateToHome('social')}
                    className="hover:text-[#D4A843] transition-colors cursor-pointer"
                  >
                    सोशल मीडिया लिंक
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setAdminModalOpen(true)}
                    className="hover:text-[#D4A843] transition-colors cursor-pointer"
                  >
                    Admin पैनल
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-bold text-[#F0DC9B] mb-2.5">महत्वपूर्ण सूचना (Disclaimer)</h3>
              <p className="text-xs text-[#A9BDB2] leading-relaxed">
                यह केवल छात्र सहायता (Student Support) के लिए बनाया गया गैर-आधिकारिक मंच है; यह LNMU या किसी भी सरकारी/विश्वविद्यालय संस्थान की आधिकारिक वेबसाइट नहीं है। कृपया अंतिम तिथि, फॉर्म व नियम हमेशा संबंधित विश्वविद्यालय की आधिकारिक वेबसाइट से सत्यापित करें।
              </p>
            </div>
          </div>

          <div className="border-t border-[#18382C] mt-7 pt-4 text-[11px] text-[#7E988B] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
            <span>© 2026 Mithila Network</span>
            <span>स्वतंत्र Student Support पोर्टल · गैर-आधिकारिक</span>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <UpdateModal
        update={selectedUpdate}
        isBookmarked={selectedUpdate ? bookmarks.includes(selectedUpdate.id) : false}
        isAdmin={isAdmin}
        onClose={() => setSelectedUpdate(null)}
        onToggleBookmark={toggleBookmark}
        onEdit={(upd) => {
          setEditingUpdate(upd);
          setEditorOpen(true);
        }}
        onDelete={handleDeleteUpdate}
        onCopy={(text, label) => handleCopy(text, label)}
      />

      <UpdateEditorModal
        open={editorOpen}
        editingUpdate={editingUpdate}
        onClose={() => {
          setEditorOpen(false);
          setEditingUpdate(null);
        }}
        onSave={(item) => void handleSaveUpdate(item)}
      />

      <SocialEditorModal
        open={socialEditorOpen}
        editingLink={editingSocial}
        onClose={() => {
          setSocialEditorOpen(false);
          setEditingSocial(null);
        }}
        onSave={(item) => void handleSaveSocial(item)}
        onDelete={(id) => void handleDeleteSocial(id)}
      />

      <CollegeNoticeEditorModal
        open={collegeEditorOpen}
        editingNotice={editingCollegeNotice}
        defaultCollegeId={presetCollegeId}
        onClose={() => {
          setCollegeEditorOpen(false);
          setEditingCollegeNotice(null);
          setPresetCollegeId(undefined);
        }}
        onSave={(item) => void handleSaveCollegeNotice(item)}
      />

      <CollegeLinksEditorModal
        open={Boolean(editingLinksCollege)}
        college={editingLinksCollege}
        existingLinks={editingLinksCollege ? collegeLinksMap[editingLinksCollege.id] : undefined}
        onClose={() => setEditingLinksCollege(null)}
        onSave={(links) => void handleSaveCollegeLinks(links)}
        onReset={(collegeId) => void handleResetCollegeLinks(collegeId)}
      />

      <AdminModal
        open={adminModalOpen}
        onClose={() => setAdminModalOpen(false)}
        authReady={authReady}
        userEmail={currentUser?.email ?? null}
        userDisplayName={currentUser?.displayName ?? null}
        isAdmin={isAdmin}
        signingIn={signingIn}
        authError={authError}
        authErrorCode={authErrorCode}
        onSignIn={() => void handleSignIn()}
        onSignInRedirect={() => void handleSignInRedirect()}
        onCopyText={(text, label) => void handleCopy(text, label)}
        onSignOut={() => void handleSignOut()}
        hasRemoteData={hasRemoteData}
        seeding={seeding}
        onSeedDefaults={() => void handleSeedDefaults()}
        updates={updates}
        socialLinks={socialLinks}
        admins={admins}
        adminsLoading={adminsLoading}
        updatesOrderDirty={updatesOrderDirty}
        socialOrderDirty={socialOrderDirty}
        savingOrder={savingOrder}
        onReorderUpdates={handleReorderUpdates}
        onSaveUpdatesOrder={() => void handleSaveUpdatesOrder()}
        onEditUpdate={(item) => {
          setEditingUpdate(item);
          setEditorOpen(true);
        }}
        onNewUpdate={() => {
          setEditingUpdate(null);
          setEditorOpen(true);
        }}
        onDeleteUpdate={(id) => void handleDeleteUpdate(id)}
        onReorderSocial={handleReorderSocial}
        onSaveSocialOrder={() => void handleSaveSocialOrder()}
        onEditSocial={(item) => {
          setEditingSocial(item);
          setSocialEditorOpen(true);
        }}
        onNewSocial={() => {
          setEditingSocial(null);
          setSocialEditorOpen(true);
        }}
        onDeleteSocial={(id) => void handleDeleteSocial(id)}
        onAddAdmin={handleAddAdmin}
        onRemoveAdmin={handleRemoveAdmin}
      />

      {/* Non-blocking Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-[12px] bg-[#04110D] text-[#F0DC9B] border border-[#D4A843]/50 text-xs font-bold shadow-lg whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export type UpdateCategory = 'university' | 'result' | 'notice' | 'video';

export interface NetworkUpdate {
  id: string;
  title: string;
  summary: string;
  details: string;
  category: UpdateCategory;
  source: string;
  date: string;
  link?: string;
  linkLabel?: string;
  pinned?: boolean;
  order?: number;
  thumbnail?: string;
  authorUid?: string;
}

export type SocialPlatformId =
  | 'youtube'
  | 'telegram'
  | 'whatsapp'
  | 'instagram'
  | 'facebook'
  | 'x'
  | 'email';

export interface SocialLinkItem {
  id: string;
  platform: SocialPlatformId;
  name: string;
  handle: string;
  description: string;
  url: string;
  actionLabel: string;
  order?: number;
}

export type AdminRole = 'owner' | 'admin';

export interface AdminMember {
  id: string;
  email: string;
  displayName: string;
  role: AdminRole;
  addedByUid: string;
}

export const UPDATE_CATEGORY_LABELS: Record<UpdateCategory, string> = {
  university: 'यूनिवर्सिटी',
  result: 'रिजल्ट व परीक्षा',
  notice: 'महत्वपूर्ण सूचना',
  video: 'यूट्यूब वीडियो',
};

export type CollegeDistrict = 'Darbhanga' | 'Madhubani' | 'Samastipur' | 'Begusarai';

export type CollegeType = 'Constituent' | 'Affiliated' | 'B.Ed.';

export interface CollegeInfo {
  id: string;
  name: string;
  district: CollegeDistrict;
  type: CollegeType;
  website?: string;
  email?: string;
  phone?: string;
}

export type CollegeNoticeType =
  | 'admission'
  | 'internal'
  | 'practical'
  | 'examination'
  | 'holiday';

export type CollegeNoticeDistrict = CollegeDistrict | 'All';

export type CollegeNoticeTargetType = CollegeType | 'All';

export interface CollegeNotice {
  id: string;
  collegeId: string;
  collegeName: string;
  district: CollegeNoticeDistrict;
  collegeType: CollegeNoticeTargetType;
  noticeType: CollegeNoticeType;
  title: string;
  summary: string;
  details: string;
  date: string;
  link?: string;
  linkLabel?: string;
  pinned?: boolean;
  authorUid?: string;
}

export interface CollegeLinks {
  collegeId: string;
  whatsappUrl?: string;
  joinUrl?: string;
  joinLabel?: string;
}

export const COLLEGE_DISTRICT_LABELS: Record<CollegeDistrict, string> = {
  Darbhanga: 'दरभंगा (Darbhanga)',
  Madhubani: 'मधुबनी (Madhubani)',
  Samastipur: 'समस्तीपुर (Samastipur)',
  Begusarai: 'बेगूसराय (Begusarai)',
};

export const COLLEGE_TYPE_LABELS: Record<CollegeType, string> = {
  Constituent: 'अंगीभूत (Constituent)',
  Affiliated: 'संबद्ध (Affiliated)',
  'B.Ed.': 'बी.एड. (B.Ed.)',
};

export const COLLEGE_NOTICE_TYPE_LABELS: Record<CollegeNoticeType, string> = {
  admission: 'एडमिशन',
  internal: 'इंटरनल',
  practical: 'प्रैक्टिकल',
  examination: 'परीक्षा',
  holiday: 'छुट्टी',
};


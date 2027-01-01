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

export const SCHEMA_LIMITS = {
  update: {
    titleMax: 200,
    summaryMax: 500,
    detailsMax: 4000,
    sourceMax: 120,
    linkMax: 500,
    linkLabelMax: 60,
    thumbnailMax: 500,
    datePattern: /^\d{4}-\d{2}-\d{2}$/,
  },
  social: {
    nameMax: 80,
    handleMax: 100,
    descriptionMax: 300,
    urlMax: 500,
    actionLabelMax: 40,
  },
  admin: {
    emailMax: 160,
    displayNameMax: 100,
    emailPattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  },
  collegeNotice: {
    collegeNameMax: 180,
    titleMax: 200,
    summaryMax: 500,
    detailsMax: 4000,
    linkMax: 500,
    linkLabelMax: 60,
    datePattern: /^\d{4}-\d{2}-\d{2}$/,
  },
  collegeLinks: {
    urlMax: 500,
    joinLabelMax: 40,
  },
} as const;

export function isValidFirestoreId(id: string): boolean {
  return id.length >= 1 && id.length <= 128 && /^[a-zA-Z0-9_-]+$/.test(id);
}

export function isSafePortalUrl(raw: string): boolean {
  const val = raw.trim();
  if (!val || val.length > 500) return false;
  if (/^#[a-zA-Z0-9_-]+$/.test(val)) return true;
  if (val.startsWith('/assets/')) return true;
  if (val.startsWith('mailto:')) return true;
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

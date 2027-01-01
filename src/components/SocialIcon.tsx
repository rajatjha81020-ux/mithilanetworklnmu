import type { SocialPlatformId } from '../types';

interface SocialIconProps {
  platform: SocialPlatformId;
  className?: string;
}

const PLATFORM_STYLES: Record<SocialPlatformId, { bg: string; color: string }> = {
  youtube: { bg: '#331A18', color: '#F07167' },
  telegram: { bg: '#112D3C', color: '#5EC2F2' },
  whatsapp: { bg: '#133627', color: '#4ADE80' },
  instagram: { bg: '#341B29', color: '#F472B6' },
  facebook: { bg: '#182842', color: '#7AA8FF' },
  x: { bg: '#1C2E27', color: '#F5F0E1' },
  email: { bg: '#332A14', color: '#E8C975' },
};

export function SocialIcon({ platform, className = 'w-5 h-5' }: SocialIconProps) {
  const style = PLATFORM_STYLES[platform] ?? PLATFORM_STYLES.email;

  return (
    <div
      className="w-11 h-11 rounded-[13px] grid place-items-center shrink-0 border border-white/10"
      style={{ backgroundColor: style.bg, color: style.color }}
      aria-hidden="true"
    >
      {platform === 'youtube' && (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M23.5 6.2a3.02 3.02 0 0 0-2.12-2.14C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.51A3.02 3.02 0 0 0 .5 6.2 31.3 31.3 0 0 0 0 12a31.3 31.3 0 0 0 .5 5.8 3.02 3.02 0 0 0 2.12 2.14c1.88.51 9.38.51 9.38.51s7.5 0 9.38-.51a3.02 3.02 0 0 0 2.12-2.14A31.3 31.3 0 0 0 24 12a31.3 31.3 0 0 0-.5-5.8ZM9.6 15.6V8.4L15.8 12l-6.2 3.6Z" />
        </svg>
      )}
      {platform === 'telegram' && (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M21.9 4.6 18.7 19.6c-.24 1.08-.88 1.35-1.78.84l-4.9-3.61-2.36 2.27c-.26.26-.48.48-.99.48l.35-5 9.1-8.22c.4-.35-.09-.55-.61-.2L6.26 13.2 1.4 11.69c-1.06-.33-1.08-1.06.22-1.57l18.96-7.3c.88-.32 1.65.2 1.32 1.78Z" />
        </svg>
      )}
      {platform === 'whatsapp' && (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M12.04 2a9.9 9.9 0 0 0-8.46 15.08L2.2 22l5.05-1.32A9.92 9.92 0 1 0 12.04 2Zm5.8 14.08c-.24.68-1.4 1.3-1.94 1.38-.5.07-1.13.1-1.82-.12-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.93-4.38-.15-.19-1.18-1.57-1.18-3 0-1.42.74-2.12 1-2.41.27-.29.59-.36.78-.36h.56c.18 0 .42-.07.66.5.24.59.82 2.02.9 2.16.07.15.12.32.02.51-.1.2-.15.32-.29.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.3.76 1.25 1.63 2.03 1.12 1 2.07 1.31 2.36 1.46.3.14.47.12.64-.08.17-.2.74-.86.93-1.15.2-.3.4-.25.67-.15.27.1 1.72.81 2.02.96.29.15.49.22.56.34.07.12.07.7-.17 1.38Z" />
        </svg>
      )}
      {platform === 'instagram' && (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
          <path d="M16 11.37a4 4 0 1 1-7.87 1.17 4 4 0 0 1 7.87-1.17Z" />
          <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
        </svg>
      )}
      {platform === 'facebook' && (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M13.5 22v-8.2h2.76l.41-3.2H13.5V8.56c0-.93.26-1.56 1.59-1.56h1.7V4.14A22.7 22.7 0 0 0 14.3 4c-2.46 0-4.14 1.5-4.14 4.25v2.35H7.4v3.2h2.76V22h3.34Z" />
        </svg>
      )}
      {platform === 'x' && (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.65l-5.21-6.82-5.97 6.82H1.68l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.45-6.23Zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64Z" />
        </svg>
      )}
      {platform === 'email' && (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <rect x="2" y="4" width="20" height="16" rx="2" />
          <path d="m22 7-10 6L2 7" />
        </svg>
      )}
    </div>
  );
}

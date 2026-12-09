import React, { useId, useState } from 'react';
import { User } from 'lucide-react';
import { AVATAR_PRESETS } from '../../utils/phoneThemes';

interface AvatarBadgeProps {
  avatarUrl?: string;
  name?: string;
  sizeClass?: string;
  textClass?: string;
  className?: string;
}

export const AvatarBadge: React.FC<AvatarBadgeProps> = ({
  avatarUrl,
  name = '',
  sizeClass = 'w-10 h-10',
  textClass = 'text-xs',
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const uid = useId().replace(/:/g, '');

  const preset = avatarUrl ? AVATAR_PRESETS.find((p) => p.id === avatarUrl) : undefined;
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? '')
    .join('')
    .toUpperCase();

  if (avatarUrl && !preset && !imgFailed) {
    return (
      <div
        className={`${sizeClass} rounded-full overflow-hidden border border-white/20 ring-1 ring-black/40 bg-slate-900 shadow-md shrink-0 ${className}`}
      >
        <img
          src={avatarUrl}
          alt={name || 'صورة الملف الشخصي'}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  if (preset) {
    const gradId = `av_${uid}`;
    const glossId = `av_gloss_${uid}`;
    return (
      <div
        className={`${sizeClass} relative rounded-full overflow-hidden border border-white/25 ring-1 ${preset.ringColor} shadow-lg flex items-center justify-center font-extrabold shrink-0 select-none ${textClass} ${className}`}
      >
        <svg viewBox="0 0 64 64" className="absolute inset-0 w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={preset.accentHex[0]} />
              <stop offset="100%" stopColor={preset.accentHex[1]} />
            </linearGradient>
            <radialGradient id={glossId} cx="32%" cy="22%" r="60%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.42" />
              <stop offset="60%" stopColor="#ffffff" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0.24" />
            </radialGradient>
          </defs>
          <rect width="64" height="64" fill={`url(#${gradId})`} />
          <circle cx="32" cy="32" r="26" fill="none" stroke="#ffffff" strokeOpacity="0.16" strokeWidth="1.4" />
          {/* Subtle Stylized Crest Silhouette */}
          {preset.glyph === 'crown' && (
            <path d="M16 42 L19 24 L27 31 L32 21 L37 31 L45 24 L48 42 Z" fill="#ffffff" fillOpacity="0.22" />
          )}
          {preset.glyph === 'shield' && (
            <path d="M32 14 L46 20 V33 C46 42 39 48 32 51 C25 48 18 42 18 33 V20 Z" fill="#ffffff" fillOpacity="0.2" />
          )}
          {preset.glyph === 'flame' && (
            <path d="M34 15 C38 24 44 28 44 37 C44 44 38 49 32 49 C25 49 20 44 20 37 C20 30 25 26 27 21 C29 25 31 27 34 15 Z" fill="#ffffff" fillOpacity="0.22" />
          )}
          {preset.glyph === 'gem' && (
            <polygon points="24,19 40,19 47,29 32,48 17,29" fill="#ffffff" fillOpacity="0.2" />
          )}
          {preset.glyph === 'bolt' && (
            <polygon points="35,14 21,34 31,34 28,50 43,29 33,29" fill="#ffffff" fillOpacity="0.24" />
          )}
          {preset.glyph === 'star' && (
            <polygon points="32,15 36.5,26 48,27 39,35 41.5,47 32,41 22.5,47 25,35 16,27 27.5,26" fill="#ffffff" fillOpacity="0.22" />
          )}
          {preset.glyph === 'compass' && (
            <>
              <circle cx="32" cy="32" r="15" fill="none" stroke="#ffffff" strokeOpacity="0.22" strokeWidth="2" />
              <polygon points="32,18 36,32 32,46 28,32" fill="#ffffff" fillOpacity="0.22" />
            </>
          )}
          {preset.glyph === 'feather' && (
            <path d="M44 17 C33 17 22 28 20 45 L33 34 C38 30 43 24 44 17 Z" fill="#ffffff" fillOpacity="0.22" />
          )}
          <rect width="64" height="64" fill={`url(#${glossId})`} />
        </svg>
        <span className="relative z-10 text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]">
          {initials || <User className="w-1/2 h-1/2" />}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} relative rounded-full overflow-hidden bg-gradient-to-br from-slate-600 via-slate-800 to-slate-950 border border-white/15 ring-1 ring-black/40 text-slate-100 flex items-center justify-center font-bold shadow-md shrink-0 select-none ${textClass} ${className}`}
    >
      <span
        className="absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,rgba(255,255,255,0.2),transparent_60%)] pointer-events-none"
        aria-hidden="true"
      />
      <span className="relative z-10 drop-shadow-sm">
        {initials || <User className="w-1/2 h-1/2" />}
      </span>
    </div>
  );
};

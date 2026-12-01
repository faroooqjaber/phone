import React, { useState } from 'react';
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
        className={`${sizeClass} rounded-full overflow-hidden border border-slate-700/80 bg-slate-900 shrink-0 ${className}`}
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
    return (
      <div
        className={`${sizeClass} ${preset.bgClass} ${preset.textClass} rounded-full border border-white/15 flex items-center justify-center font-bold shrink-0 select-none ${textClass} ${className}`}
      >
        {initials || <User className="w-1/2 h-1/2" />}
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-full bg-gradient-to-br from-slate-700 to-slate-900 border border-slate-700/80 text-slate-200 flex items-center justify-center font-bold shrink-0 select-none ${textClass} ${className}`}
    >
      {initials || <User className="w-1/2 h-1/2" />}
    </div>
  );
};

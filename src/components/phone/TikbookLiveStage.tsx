import React, { useEffect, useRef, useState } from 'react';
import { Coins, Eye, Heart, Radio, Sparkles } from 'lucide-react';
import {
  TikbookLiveBackdropId,
  TikbookLiveCharacterId,
  TikbookLiveGiftId,
  TikbookLiveMessage,
  TikbookLiveStream,
} from '../../types/mdt';
import { formatCurrency } from '../../utils/mdtHelpers';
import { AvatarBadge } from './AvatarBadge';

export interface LiveCharacterDef {
  id: TikbookLiveCharacterId;
  name: string;
  subtitle: string;
  accentClass: string;
}

export interface LiveBackdropDef {
  id: TikbookLiveBackdropId;
  name: string;
  subtitle: string;
}

export interface LiveGiftDef {
  id: TikbookLiveGiftId;
  name: string;
  price: number;
  emoji: string;
  badgeClass: string;
}

export const TIKBOOK_LIVE_CHARACTERS: LiveCharacterDef[] = [
  {
    id: 'classic_prisoner',
    name: 'السجين الكلاسيكي',
    subtitle: 'بدلة برتقالية مألوفة',
    accentClass: 'from-orange-500/25 to-amber-600/10 border-orange-500/40',
  },
  {
    id: 'masked',
    name: 'المقنّع',
    subtitle: 'قناع تكتيكي داكن',
    accentClass: 'from-slate-600/30 to-slate-900/40 border-slate-500/40',
  },
  {
    id: 'security',
    name: 'رجل الأمن',
    subtitle: 'زي أمني مع شارة ذهبية',
    accentClass: 'from-blue-600/25 to-indigo-900/30 border-blue-500/40',
  },
  {
    id: 'suit',
    name: 'صاحب البدلة',
    subtitle: 'بدلة رسمية وربطة عنق',
    accentClass: 'from-rose-600/20 to-slate-900/40 border-rose-500/35',
  },
  {
    id: 'broadcaster',
    name: 'المذيع',
    subtitle: 'سترة أنيقة ومايك بث',
    accentClass: 'from-violet-600/25 to-fuchsia-900/25 border-violet-500/40',
  },
  {
    id: 'fighter',
    name: 'المقاتل',
    subtitle: 'عصابة رأس وضمادات يد',
    accentClass: 'from-red-600/25 to-amber-900/20 border-red-500/40',
  },
  {
    id: 'medic',
    name: 'المسعف',
    subtitle: 'زي طوارئ وصليب طبي',
    accentClass: 'from-emerald-600/25 to-teal-900/25 border-emerald-500/40',
  },
  {
    id: 'judge',
    name: 'القاضي',
    subtitle: 'رداء قضائي ومطرقة',
    accentClass: 'from-amber-600/25 to-stone-900/30 border-amber-500/40',
  },
  {
    id: 'gang_boss',
    name: 'زعيم العصابة',
    subtitle: 'معطف فاخر وسلسلة ذهبية',
    accentClass: 'from-purple-600/30 to-black/50 border-purple-500/45',
  },
  {
    id: 'pilot',
    name: 'الطيار',
    subtitle: 'سترة طيران ونظارات',
    accentClass: 'from-sky-600/25 to-slate-900/30 border-sky-500/40',
  },
];

export const TIKBOOK_LIVE_BACKDROPS: LiveBackdropDef[] = [
  { id: 'studio', name: 'غرفة استوديو', subtitle: 'إضاءة دائرية ومايك' },
  { id: 'courtroom', name: 'قاعة العدالة', subtitle: 'منصة خشبية وميزان' },
  { id: 'city_night', name: 'أفق المدينة ليلاً', subtitle: 'أبراج مضاءة وسماء داكنة' },
  { id: 'emergency', name: 'أضواء طوارئ', subtitle: 'شارع ليلي وإشارات' },
  { id: 'facility', name: 'ممر منشأة', subtitle: 'جدران معدنية وقضبان' },
  { id: 'vip_lounge', name: 'صالة VIP', subtitle: 'إضاءة ذهبية فاخرة' },
  { id: 'rooftop', name: 'سطح ناطحة سحاب', subtitle: 'إطلالة بانورامية ليلية' },
  { id: 'police_hq', name: 'غرفة العمليات', subtitle: 'شاشات رادار ومراقبة' },
  { id: 'arena', name: 'حلبة النزال', subtitle: 'أضواء كاشفة وحماس' },
];

export const TIKBOOK_LIVE_GIFTS: LiveGiftDef[] = [
  {
    id: 'rose',
    name: 'وردة',
    price: 100,
    emoji: '🌹',
    badgeClass: 'border-rose-500/40 bg-rose-500/15 text-rose-200',
  },
  {
    id: 'diamond',
    name: 'ألماسة',
    price: 500,
    emoji: '💎',
    badgeClass: 'border-sky-500/40 bg-sky-500/15 text-sky-200',
  },
  {
    id: 'crown',
    name: 'تاج',
    price: 1500,
    emoji: '👑',
    badgeClass: 'border-amber-500/45 bg-amber-500/15 text-amber-200',
  },
  {
    id: 'lion',
    name: 'أسد',
    price: 5000,
    emoji: '🦁',
    badgeClass: 'border-orange-500/45 bg-orange-500/15 text-orange-200',
  },
  {
    id: 'whale',
    name: 'حوت',
    price: 10000,
    emoji: '🐋',
    badgeClass: 'border-cyan-500/45 bg-cyan-500/15 text-cyan-200',
  },
  {
    id: 'castle',
    name: 'قلعة',
    price: 15000,
    emoji: '🏰',
    badgeClass: 'border-violet-500/50 bg-violet-500/20 text-violet-100',
  },
];

export const Backdrop2DSvg: React.FC<{ backdropId: TikbookLiveBackdropId }> = ({ backdropId }) => {
  switch (backdropId) {
    case 'courtroom':
      return (
        <svg viewBox="0 0 360 240" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="courtWall" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2a1810" />
              <stop offset="100%" stopColor="#140c08" />
            </linearGradient>
          </defs>
          <rect width="360" height="240" fill="url(#courtWall)" />
          <rect x="20" y="20" width="90" height="130" rx="4" fill="#3a2115" stroke="#5c3522" strokeWidth="2" />
          <rect x="135" y="20" width="90" height="130" rx="4" fill="#3a2115" stroke="#5c3522" strokeWidth="2" />
          <rect x="250" y="20" width="90" height="130" rx="4" fill="#3a2115" stroke="#5c3522" strokeWidth="2" />
          <circle cx="180" cy="64" r="22" fill="#422006" stroke="#eab308" strokeWidth="2" />
          <line x1="180" y1="49" x2="180" y2="79" stroke="#facc15" strokeWidth="2" />
          <line x1="166" y1="57" x2="194" y2="57" stroke="#facc15" strokeWidth="2" />
          <path d="M166 57 L161 68 L171 68 Z" fill="#facc15" />
          <path d="M194 57 L189 68 L199 68 Z" fill="#facc15" />
          <rect x="0" y="168" width="360" height="72" fill="#1c110b" />
          <rect x="65" y="146" width="230" height="36" rx="4" fill="#4b2a19" stroke="#7c472c" strokeWidth="2" />
        </svg>
      );

    case 'city_night':
      return (
        <svg viewBox="0 0 360 240" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="nightSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#090d24" />
              <stop offset="70%" stopColor="#161f45" />
              <stop offset="100%" stopColor="#1e293b" />
            </linearGradient>
          </defs>
          <rect width="360" height="240" fill="url(#nightSky)" />
          <circle cx="295" cy="44" r="18" fill="#fef3c7" opacity="0.88" />
          <circle cx="38" cy="34" r="1.4" fill="#e2e8f0" />
          <circle cx="95" cy="24" r="1.2" fill="#e2e8f0" />
          <circle cx="152" cy="40" r="1.5" fill="#e2e8f0" />
          <circle cx="220" cy="26" r="1.2" fill="#e2e8f0" />
          <rect x="12" y="92" width="44" height="96" fill="#0f172a" />
          <rect x="62" y="64" width="52" height="124" fill="#111c36" />
          <rect x="120" y="102" width="40" height="86" fill="#0b1326" />
          <rect x="168" y="54" width="56" height="134" fill="#131f3b" />
          <rect x="230" y="84" width="48" height="104" fill="#0f172a" />
          <rect x="284" y="98" width="60" height="90" fill="#111c36" />
          <rect x="74" y="76" width="8" height="10" fill="#fde047" opacity="0.8" />
          <rect x="92" y="76" width="8" height="10" fill="#38bdf8" opacity="0.7" />
          <rect x="74" y="96" width="8" height="10" fill="#fde047" opacity="0.7" />
          <rect x="180" y="68" width="9" height="11" fill="#fde047" opacity="0.85" />
          <rect x="200" y="88" width="9" height="11" fill="#f472b6" opacity="0.65" />
          <rect x="242" y="98" width="8" height="9" fill="#38bdf8" opacity="0.75" />
          <rect x="0" y="182" width="360" height="58" fill="#090d16" />
          <line x1="0" y1="182" x2="360" y2="182" stroke="#334155" strokeWidth="3" />
        </svg>
      );

    case 'emergency':
      return (
        <svg viewBox="0 0 360 240" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice">
          <defs>
            <radialGradient id="redGlow" cx="25%" cy="35%" r="48%">
              <stop offset="0%" stopColor="#ef4444" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#0b0f19" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="blueGlow" cx="75%" cy="35%" r="48%">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#0b0f19" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="360" height="240" fill="#080c16" />
          <rect width="360" height="240" fill="url(#redGlow)" />
          <rect width="360" height="240" fill="url(#blueGlow)" />
          <rect x="132" y="138" width="96" height="10" rx="3" fill="#1e293b" />
          <rect x="136" y="139" width="42" height="8" rx="2" fill="#ef4444" />
          <rect x="182" y="139" width="42" height="8" rx="2" fill="#3b82f6" />
          <rect x="0" y="176" width="360" height="64" fill="#111827" />
          <line x1="20" y1="205" x2="90" y2="205" stroke="#eab308" strokeWidth="3" strokeDasharray="18 14" />
          <line x1="140" y1="205" x2="340" y2="205" stroke="#eab308" strokeWidth="3" strokeDasharray="18 14" />
        </svg>
      );

    case 'facility':
      return (
        <svg viewBox="0 0 360 240" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice">
          <rect width="360" height="240" fill="#1b2430" />
          <line x1="0" y1="55" x2="360" y2="55" stroke="#283546" strokeWidth="2" />
          <line x1="0" y1="110" x2="360" y2="110" stroke="#283546" strokeWidth="2" />
          <line x1="90" y1="0" x2="90" y2="176" stroke="#283546" strokeWidth="2" />
          <line x1="180" y1="0" x2="180" y2="176" stroke="#283546" strokeWidth="2" />
          <line x1="270" y1="0" x2="270" y2="176" stroke="#283546" strokeWidth="2" />
          <rect x="26" y="18" width="76" height="158" fill="#0f151d" stroke="#475569" strokeWidth="3" />
          {[38, 52, 66, 80, 94].map((x) => (
            <line key={x} x1={x} y1="18" x2={x} y2="176" stroke="#64748b" strokeWidth="3" />
          ))}
          <rect x="135" y="12" width="90" height="8" rx="3" fill="#bae6fd" />
          <polygon points="135,20 225,20 265,176 95,176" fill="#bae6fd" opacity="0.06" />
          <rect x="0" y="176" width="360" height="64" fill="#27323f" />
          <line x1="0" y1="176" x2="360" y2="176" stroke="#475569" strokeWidth="3" />
        </svg>
      );

    case 'vip_lounge':
      return (
        <svg viewBox="0 0 360 240" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice">
          <defs>
            <radialGradient id="vipGold" cx="50%" cy="22%" r="60%">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#120b18" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="360" height="240" fill="#170f21" />
          <rect width="360" height="240" fill="url(#vipGold)" />
          <rect x="16" y="0" width="34" height="182" fill="#3b0764" stroke="#d97706" strokeWidth="1.5" />
          <rect x="310" y="0" width="34" height="182" fill="#3b0764" stroke="#d97706" strokeWidth="1.5" />
          <path d="M85 182 L85 74 Q180 14 275 74 L275 182" fill="none" stroke="#f59e0b" strokeWidth="2.5" opacity="0.7" />
          <rect x="155" y="14" width="50" height="10" rx="5" fill="#fbbf24" />
          <rect x="0" y="180" width="360" height="60" fill="#0f0915" />
          <line x1="0" y1="180" x2="360" y2="180" stroke="#f59e0b" strokeWidth="2" opacity="0.6" />
        </svg>
      );

    case 'rooftop':
      return (
        <svg viewBox="0 0 360 240" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="roofSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0f172a" />
              <stop offset="60%" stopColor="#312e81" />
              <stop offset="100%" stopColor="#1e1b4b" />
            </linearGradient>
          </defs>
          <rect width="360" height="240" fill="url(#roofSky)" />
          <circle cx="70" cy="44" r="24" fill="#a855f7" opacity="0.16" />
          <rect x="30" y="110" width="40" height="72" fill="#090d16" opacity="0.7" />
          <rect x="290" y="96" width="46" height="86" fill="#090d16" opacity="0.7" />
          <rect x="0" y="178" width="360" height="62" fill="#0f172a" />
          <line x1="0" y1="164" x2="360" y2="164" stroke="#38bdf8" strokeWidth="2" opacity="0.6" />
          {[30, 90, 150, 210, 270, 330].map((x) => (
            <line key={x} x1={x} y1="164" x2={x} y2="180" stroke="#38bdf8" strokeWidth="2" opacity="0.5" />
          ))}
        </svg>
      );

    case 'police_hq':
      return (
        <svg viewBox="0 0 360 240" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice">
          <rect width="360" height="240" fill="#081226" />
          <rect x="22" y="24" width="110" height="72" rx="6" fill="#0f172a" stroke="#1d4ed8" strokeWidth="2" />
          <circle cx="77" cy="60" r="22" fill="none" stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="4 3" />
          <circle cx="77" cy="60" r="10" fill="none" stroke="#38bdf8" strokeWidth="1.5" />
          <rect x="228" y="24" width="110" height="72" rx="6" fill="#0f172a" stroke="#1d4ed8" strokeWidth="2" />
          <line x1="242" y1="45" x2="322" y2="45" stroke="#22c55e" strokeWidth="3" />
          <line x1="242" y1="62" x2="305" y2="62" stroke="#38bdf8" strokeWidth="3" />
          <line x1="242" y1="78" x2="290" y2="78" stroke="#f59e0b" strokeWidth="3" />
          <rect x="0" y="176" width="360" height="64" fill="#060c1a" />
          <rect x="85" y="156" width="190" height="26" rx="5" fill="#1e293b" stroke="#3b82f6" strokeWidth="1.5" />
        </svg>
      );

    case 'arena':
      return (
        <svg viewBox="0 0 360 240" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice">
          <rect width="360" height="240" fill="#110913" />
          <polygon points="40,0 130,0 185,180 65,180" fill="#f43f5e" opacity="0.14" />
          <polygon points="230,0 320,0 295,180 175,180" fill="#fbbf24" opacity="0.14" />
          <line x1="0" y1="128" x2="360" y2="128" stroke="#dc2626" strokeWidth="3" />
          <line x1="0" y1="146" x2="360" y2="146" stroke="#f8fafc" strokeWidth="3" />
          <line x1="0" y1="164" x2="360" y2="164" stroke="#2563eb" strokeWidth="3" />
          <rect x="0" y="180" width="360" height="60" fill="#1f1726" />
        </svg>
      );

    case 'studio':
    default:
      return (
        <svg viewBox="0 0 360 240" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice">
          <defs>
            <radialGradient id="studioSpot" cx="50%" cy="46%" r="55%">
              <stop offset="0%" stopColor="#ec4899" stopOpacity="0.28" />
              <stop offset="55%" stopColor="#6366f1" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#090d16" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="360" height="240" fill="#0d1323" />
          <rect width="360" height="240" fill="url(#studioSpot)" />
          <rect x="28" y="34" width="64" height="84" rx="6" fill="#172036" stroke="#334155" strokeWidth="1.5" />
          <rect x="268" y="34" width="64" height="84" rx="6" fill="#172036" stroke="#334155" strokeWidth="1.5" />
          <circle cx="180" cy="112" r="56" fill="none" stroke="#f472b6" strokeWidth="5" opacity="0.35" />
          <circle cx="180" cy="112" r="56" fill="none" stroke="#e2e8f0" strokeWidth="1.5" opacity="0.75" />
          <rect x="0" y="178" width="360" height="62" fill="#0a0f1c" />
          <rect x="75" y="164" width="210" height="22" rx="6" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        </svg>
      );
  }
};

export const Character2DSvg: React.FC<{
  characterId: TikbookLiveCharacterId;
  size?: number;
}> = ({ characterId, size = 108 }) => {
  const palette = (() => {
    switch (characterId) {
      case 'classic_prisoner':
        return { skin: '#f3c6a5', torso: '#ea580c', torsoAccent: '#c2410c', pants: '#9a3412', hair: '#3f2a1d' };
      case 'masked':
        return { skin: '#1e293b', torso: '#1f2937', torsoAccent: '#0f172a', pants: '#111827', hair: '#0f172a' };
      case 'security':
        return { skin: '#f1c29e', torso: '#1d4ed8', torsoAccent: '#1e3a8a', pants: '#0f172a', hair: '#1e293b' };
      case 'suit':
        return { skin: '#f5cbb0', torso: '#18181b', torsoAccent: '#27272a', pants: '#09090b', hair: '#292524' };
      case 'broadcaster':
        return { skin: '#f4c7a8', torso: '#6d28d9', torsoAccent: '#4c1d95', pants: '#1e1b4b', hair: '#312e81' };
      case 'fighter':
        return { skin: '#e7b18a', torso: '#b91c1c', torsoAccent: '#7f1d1d', pants: '#1f2937', hair: '#1c1917' };
      case 'medic':
        return { skin: '#f3c6a5', torso: '#059669', torsoAccent: '#047857', pants: '#064e3b', hair: '#27272a' };
      case 'judge':
        return { skin: '#f1c29e', torso: '#1c1917', torsoAccent: '#292524', pants: '#0c0a09', hair: '#d4d4d8' };
      case 'gang_boss':
        return { skin: '#e7b18a', torso: '#581c87', torsoAccent: '#3b0764', pants: '#18181b', hair: '#09090b' };
      case 'pilot':
        return { skin: '#f3c6a5', torso: '#0369a1', torsoAccent: '#075985', pants: '#0f172a', hair: '#3f2a1d' };
    }
  })();

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      className="select-none drop-shadow-[0_6px_10px_rgba(0,0,0,0.65)]"
      aria-hidden="true"
    >
      <ellipse cx="60" cy="111" rx="28" ry="6" fill="#000000" opacity="0.45" />
      <rect x="42" y="99" width="13" height="9" rx="4" fill="#0f172a" stroke="#090d16" strokeWidth="3" />
      <rect x="65" y="99" width="13" height="9" rx="4" fill="#0f172a" stroke="#090d16" strokeWidth="3" />
      <rect x="42" y="84" width="14" height="17" rx="4" fill={palette.pants} stroke="#090d16" strokeWidth="3.5" />
      <rect x="64" y="84" width="14" height="17" rx="4" fill={palette.pants} stroke="#090d16" strokeWidth="3.5" />

      <rect
        x="22"
        y="56"
        width="13"
        height="26"
        rx="6"
        fill={characterId === 'fighter' ? palette.skin : palette.torsoAccent}
        stroke="#090d16"
        strokeWidth="3.5"
      />
      <rect
        x="85"
        y="56"
        width="13"
        height="26"
        rx="6"
        fill={characterId === 'fighter' ? palette.skin : palette.torsoAccent}
        stroke="#090d16"
        strokeWidth="3.5"
      />
      <circle
        cx="28.5"
        cy="82"
        r="6"
        fill={characterId === 'fighter' ? '#f8fafc' : characterId === 'masked' ? '#0f172a' : palette.skin}
        stroke="#090d16"
        strokeWidth="3"
      />
      <circle
        cx="91.5"
        cy="82"
        r="6"
        fill={characterId === 'fighter' ? '#f8fafc' : characterId === 'masked' ? '#0f172a' : palette.skin}
        stroke="#090d16"
        strokeWidth="3"
      />

      <rect x="33" y="52" width="54" height="36" rx="11" fill={palette.torso} stroke="#090d16" strokeWidth="4" />

      {characterId === 'classic_prisoner' && (
        <>
          <path d="M51 52 L60 62 L69 52" fill="#f8fafc" stroke="#090d16" strokeWidth="2.5" />
          <rect x="65" y="65" width="14" height="7" rx="2" fill="#fef3c7" stroke="#090d16" strokeWidth="1.5" />
        </>
      )}
      {characterId === 'masked' && (
        <>
          <rect x="35" y="76" width="50" height="7" fill="#334155" stroke="#090d16" strokeWidth="2" />
          <rect x="54" y="75" width="12" height="9" rx="2" fill="#94a3b8" stroke="#090d16" strokeWidth="2" />
        </>
      )}
      {characterId === 'security' && (
        <>
          <polygon points="44,62 51,62 49,71 46,71" fill="#fbbf24" stroke="#090d16" strokeWidth="1.8" />
          <rect x="66" y="61" width="12" height="6" rx="1.5" fill="#93c5fd" stroke="#090d16" strokeWidth="1.6" />
          <rect x="36" y="78" width="48" height="6" fill="#0f172a" />
        </>
      )}
      {characterId === 'suit' && (
        <>
          <polygon points="52,52 68,52 60,72" fill="#f8fafc" stroke="#090d16" strokeWidth="2" />
          <polygon points="58,55 62,55 63,76 60,80 57,76" fill="#e11d48" />
        </>
      )}
      {characterId === 'broadcaster' && (
        <>
          <polygon points="51,52 69,52 60,67" fill="#e0e7ff" stroke="#090d16" strokeWidth="2" />
          <rect x="66" y="64" width="13" height="8" rx="2" fill="#ec4899" stroke="#090d16" strokeWidth="1.5" />
        </>
      )}
      {characterId === 'fighter' && (
        <>
          <path d="M51 52 Q60 61 69 52" fill={palette.skin} stroke="#090d16" strokeWidth="2.5" />
          <rect x="35" y="78" width="50" height="7" fill="#fbbf24" stroke="#090d16" strokeWidth="2" />
        </>
      )}
      {characterId === 'medic' && (
        <>
          <rect x="56" y="59" width="8" height="18" rx="2" fill="#ffffff" />
          <rect x="51" y="64" width="18" height="8" rx="2" fill="#ffffff" />
          <rect x="35" y="79" width="50" height="5" fill="#a7f3d0" />
        </>
      )}
      {characterId === 'judge' && (
        <>
          <polygon points="51,52 69,52 60,70" fill="#fef3c7" stroke="#090d16" strokeWidth="2" />
          <rect x="35" y="52" width="10" height="35" rx="3" fill="#b45309" />
          <rect x="75" y="52" width="10" height="35" rx="3" fill="#b45309" />
        </>
      )}
      {characterId === 'gang_boss' && (
        <>
          <path d="M46 53 Q60 72 74 53" fill="none" stroke="#fbbf24" strokeWidth="3.5" />
          <rect x="55" y="65" width="10" height="8" rx="2" fill="#fbbf24" stroke="#090d16" strokeWidth="1.5" />
        </>
      )}
      {characterId === 'pilot' && (
        <>
          <path d="M50 52 L60 64 L70 52" fill="#e0f2fe" stroke="#090d16" strokeWidth="2" />
          <rect x="64" y="63" width="16" height="5" rx="2" fill="#fbbf24" stroke="#090d16" strokeWidth="1.4" />
        </>
      )}

      <circle cx="60" cy="33" r="22" fill={palette.skin} stroke="#090d16" strokeWidth="4" />

      {characterId === 'security' && (
        <>
          <path d="M38 24 Q60 11 82 24 Z" fill="#1e3a8a" stroke="#090d16" strokeWidth="3.5" />
          <rect x="42" y="21" width="36" height="6" rx="2" fill="#0f172a" stroke="#090d16" strokeWidth="2" />
          <circle cx="60" cy="17" r="3.5" fill="#fbbf24" stroke="#090d16" strokeWidth="1.5" />
        </>
      )}
      {characterId === 'fighter' && (
        <>
          <path d="M40 23 Q60 12 80 23" fill="none" stroke="#ef4444" strokeWidth="7" strokeLinecap="round" />
          <path d="M40 23 Q60 12 80 23" fill="none" stroke="#090d16" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {characterId === 'medic' && (
        <>
          <path d="M40 24 Q60 11 80 24 Z" fill="#ffffff" stroke="#090d16" strokeWidth="3" />
          <rect x="58" y="13" width="4" height="10" fill="#ef4444" />
          <rect x="55" y="16" width="10" height="4" fill="#ef4444" />
        </>
      )}
      {characterId === 'pilot' && (
        <>
          <path d="M38 23 Q60 10 82 23 Z" fill="#0f172a" stroke="#090d16" strokeWidth="3" />
          <rect x="44" y="27" width="13" height="8" rx="3" fill="#020617" stroke="#fbbf24" strokeWidth="1.6" />
          <rect x="63" y="27" width="13" height="8" rx="3" fill="#020617" stroke="#fbbf24" strokeWidth="1.6" />
        </>
      )}
      {(characterId === 'classic_prisoner' ||
        characterId === 'suit' ||
        characterId === 'broadcaster' ||
        characterId === 'judge' ||
        characterId === 'gang_boss') && (
        <path
          d="M40 25 Q46 11 60 11 Q74 11 80 25 Q70 18 60 20 Q50 18 40 25 Z"
          fill={palette.hair}
          stroke="#090d16"
          strokeWidth="3"
        />
      )}

      {characterId === 'masked' ? (
        <>
          <rect x="44" y="27" width="32" height="10" rx="5" fill="#f3c6a5" stroke="#090d16" strokeWidth="2.5" />
          <circle cx="52" cy="32" r="2.6" fill="#090d16" />
          <circle cx="68" cy="32" r="2.6" fill="#090d16" />
        </>
      ) : characterId === 'pilot' ? (
        <path d="M55 41 Q60 44 65 41" fill="none" stroke="#090d16" strokeWidth="2.4" strokeLinecap="round" />
      ) : (
        <>
          <circle cx="52" cy="33" r="2.8" fill="#090d16" />
          <circle cx="68" cy="33" r="2.8" fill="#090d16" />
          <path d="M55 41 Q60 44 65 41" fill="none" stroke="#090d16" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}

      {characterId === 'gang_boss' && (
        <>
          <rect x="44" y="28" width="12" height="7" rx="2" fill="#09090b" stroke="#fbbf24" strokeWidth="1.5" />
          <rect x="64" y="28" width="12" height="7" rx="2" fill="#09090b" stroke="#fbbf24" strokeWidth="1.5" />
        </>
      )}

      {characterId === 'broadcaster' && (
        <>
          <circle cx="37" cy="33" r="5" fill="#ec4899" stroke="#090d16" strokeWidth="2.5" />
          <path d="M37 36 Q43 44 54 44" fill="none" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="55" cy="44" r="2.5" fill="#38bdf8" stroke="#090d16" strokeWidth="1.5" />
        </>
      )}
    </svg>
  );
};

interface TikbookLiveStageProps {
  stream: TikbookLiveStream;
  broadcasterAvatarUrl?: string;
  displayLikesCount?: number;
  viewersCount?: number;
  latestGiftMessage?: TikbookLiveMessage | null;
  compact?: boolean;
  fullScreenVertical?: boolean;
}

export const TikbookLiveStage: React.FC<TikbookLiveStageProps> = ({
  stream,
  broadcasterAvatarUrl = '',
  displayLikesCount,
  viewersCount = 0,
  latestGiftMessage,
  compact = false,
  fullScreenVertical = false,
}) => {
  const likesTotal = displayLikesCount ?? stream.likesCount;
  const prevLikesRef = useRef(likesTotal);
  const [floatingHearts, setFloatingHearts] = useState<{ id: number; rightPct: number; color: string }[]>([]);

  useEffect(() => {
    if (compact) return;
    if (likesTotal > prevLikesRef.current) {
      const diff = Math.min(5, likesTotal - prevLikesRef.current);
      const colors = ['text-rose-400', 'text-pink-400', 'text-red-400', 'text-amber-300'];
      const spawned = Array.from({ length: diff }, (_, i) => ({
        id: Date.now() + Math.random() + i,
        rightPct: 6 + Math.floor(Math.random() * 16),
        color: colors[Math.floor(Math.random() * colors.length)],
      }));
      setFloatingHearts((prev) => [...prev.slice(-18), ...spawned]);
    }
    prevLikesRef.current = likesTotal;
  }, [compact, likesTotal]);

  const giftEmoji =
    latestGiftMessage?.giftId
      ? TIKBOOK_LIVE_GIFTS.find((g) => g.id === latestGiftMessage.giftId)?.emoji ?? '🎁'
      : '🎁';

  if (fullScreenVertical) {
    return (
      <div className="relative w-full h-full overflow-hidden select-none bg-[#070a12]">
        {/* Full-bleed 2D Backdrop */}
        <div className="absolute inset-0">
          <Backdrop2DSvg backdropId={stream.backdropId} />
          <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-transparent to-black/80" />
        </div>

        {/* Floating Hearts on Right Edge */}
        {floatingHearts.map((fh) => (
          <div
            key={fh.id}
            style={{ right: `${fh.rightPct}%` }}
            className={`absolute bottom-16 z-20 pointer-events-none animate-float-heart ${fh.color}`}
          >
            <Heart className="w-6 h-6 fill-current drop-shadow" />
          </div>
        ))}

        {/* Centered Vertical Stage Character & Speech Bubble */}
        <div className="relative z-10 h-full flex flex-col items-center justify-center pb-14 px-4">
          {stream.currentSpeech ? (
            <div className="relative max-w-[82%] mb-2 px-3.5 py-2 rounded-2xl bg-white/95 text-slate-900 shadow-2xl border-2 border-slate-900 text-center text-xs font-bold leading-snug">
              <span>{stream.currentSpeech}</span>
              <span
                className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-3 h-3 bg-white border-r-2 border-b-2 border-slate-900 rotate-45"
                aria-hidden="true"
              />
            </div>
          ) : (
            <div className="mb-2 px-3 py-1 rounded-full bg-black/45 backdrop-blur-md border border-white/10 text-[10px] text-white/80">
              في انتظار حديث المذيع...
            </div>
          )}

          <div className="transition-transform duration-300">
            <Character2DSvg characterId={stream.characterId} size={136} />
          </div>
        </div>

        {/* Animated Celebratory Gift Toast */}
        {latestGiftMessage && (
          <div
            key={latestGiftMessage.id}
            className="absolute top-20 inset-x-3 z-20 mx-auto max-w-[300px] px-3.5 py-2 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white shadow-2xl border border-amber-200/80 flex items-center justify-center gap-2 text-[11px] font-extrabold animate-gift-burst"
          >
            <span className="text-lg leading-none drop-shadow">{giftEmoji}</span>
            <Sparkles className="w-3.5 h-3.5 text-yellow-200 shrink-0" />
            <span className="truncate">
              {latestGiftMessage.senderName} أرسل {latestGiftMessage.giftName} (
              {formatCurrency(latestGiftMessage.giftAmount ?? 0)})
            </span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative w-full overflow-hidden select-none bg-[#090d16] ${
        compact ? 'h-40 rounded-2xl border border-slate-800' : 'h-60 sm:h-64 rounded-2xl border border-slate-700/80 shadow-xl'
      }`}
    >
      <div className="absolute inset-0">
        <Backdrop2DSvg backdropId={stream.backdropId} />
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/45" />
      </div>

      {/* Top Overlay Header */}
      <div className="relative z-10 px-2.5 pt-2 flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 bg-black/45 backdrop-blur-md border border-white/10 rounded-full pl-3 pr-1 py-1 max-w-[62%]">
          <AvatarBadge
            avatarUrl={broadcasterAvatarUrl}
            name={stream.broadcasterName}
            sizeClass="w-6 h-6"
            textClass="text-[9px]"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <span className="text-[11px] font-bold text-white truncate">
                {stream.broadcasterName}
              </span>
            </div>
            {!compact && (
              <p className="text-[9px] text-slate-300 truncate">{stream.title}</p>
            )}
          </div>
        </div>

        <div className="flex flex-col items-end gap-1 shrink-0">
          <div className="flex items-center gap-1">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/60 border border-white/15 text-white text-[10px] font-mono-tabular font-bold">
              <Eye className="w-2.5 h-2.5 text-sky-300" />
              <span>{viewersCount}</span>
            </span>
            <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-600/90 text-white text-[10px] font-extrabold shadow">
              <Radio className="w-2.5 h-2.5 animate-pulse" />
              <span>{stream.status === 'live' ? 'مباشر' : 'منتهي'}</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] font-mono-tabular font-bold">
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-black/50 border border-white/10 text-rose-300">
              <Heart className="w-2.5 h-2.5 fill-rose-400 text-rose-400" />
              <span>{likesTotal.toLocaleString('en-US')}</span>
            </span>
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-black/50 border border-amber-400/25 text-amber-300">
              <Coins className="w-2.5 h-2.5 text-amber-400" />
              <span>{formatCurrency(stream.totalGiftsValue)}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Floating Hearts Layer */}
      {!compact &&
        floatingHearts.map((fh) => (
          <div
            key={fh.id}
            style={{ right: `${fh.rightPct}%` }}
            className={`absolute bottom-3 z-20 pointer-events-none animate-float-heart ${fh.color}`}
          >
            <Heart className="w-5 h-5 fill-current drop-shadow" />
          </div>
        ))}

      {/* Speech Bubble + 2D Character Centered on Stage */}
      <div
        className={`relative z-10 flex flex-col items-center justify-end h-[calc(100%-3.1rem)] ${
          compact ? 'pb-1' : 'pb-2'
        }`}
      >
        {stream.currentSpeech ? (
          <div
            className={`relative max-w-[85%] mb-1 px-3 py-1.5 rounded-2xl bg-white text-slate-900 shadow-xl border-2 border-slate-900 text-center ${
              compact ? 'text-[10px] line-clamp-1' : 'text-[11px] font-bold leading-snug'
            }`}
          >
            <span>{stream.currentSpeech}</span>
            <span
              className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-3 h-3 bg-white border-r-2 border-b-2 border-slate-900 rotate-45"
              aria-hidden="true"
            />
          </div>
        ) : (
          !compact && (
            <div className="mb-1.5 px-2.5 py-1 rounded-full bg-black/45 border border-white/10 text-[10px] text-slate-300">
              في انتظار حديث المذيع...
            </div>
          )
        )}

        <div className="transition-transform duration-300">
          <Character2DSvg
            characterId={stream.characterId}
            size={compact ? 74 : 108}
          />
        </div>
      </div>

      {/* Animated Celebratory Gift Toast */}
      {!compact && latestGiftMessage && (
        <div
          key={latestGiftMessage.id}
          className="absolute bottom-2.5 right-2.5 z-20 max-w-[88%] px-3 py-1.5 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white shadow-2xl border border-amber-200/80 flex items-center gap-2 text-[11px] font-extrabold animate-gift-burst"
        >
          <span className="text-lg leading-none drop-shadow">{giftEmoji}</span>
          <Sparkles className="w-3.5 h-3.5 text-yellow-200 shrink-0" />
          <span className="truncate">
            {latestGiftMessage.senderName} أرسل {latestGiftMessage.giftName} (
            {formatCurrency(latestGiftMessage.giftAmount ?? 0)})
          </span>
        </div>
      )}
    </div>
  );
};

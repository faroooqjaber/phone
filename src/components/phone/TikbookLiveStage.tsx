import React, { useEffect, useId, useRef, useState } from 'react';
import { Coins, Crown, Eye, Flame, Heart, Radio, Sparkles, Swords, Timer, Trophy, Zap } from 'lucide-react';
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
    id: 'citizen',
    name: 'المواطن',
    subtitle: 'سترة يومية وهوية مدنية',
    accentClass: 'from-cyan-500/25 to-teal-900/25 border-cyan-400/45',
  },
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
    name: 'ضابط الشرطة',
    subtitle: 'زي أمني رسمي وشارة ذهبية',
    accentClass: 'from-blue-600/30 to-indigo-950/40 border-blue-400/50',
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
  {
    id: 'mechanic',
    name: 'الميكانيكي',
    subtitle: 'بدلة ورشة ومفتاح ربط',
    accentClass: 'from-amber-500/25 to-slate-900/35 border-amber-400/45',
  },
  {
    id: 'journalist',
    name: 'الصحفي',
    subtitle: 'سترة صحافة ومايك ميداني',
    accentClass: 'from-emerald-500/20 to-slate-900/35 border-emerald-400/40',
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

// Full 9:16 Vertical Portrait Backdrops (viewBox="0 0 360 640")
export const Backdrop2DSvg: React.FC<{ backdropId: TikbookLiveBackdropId }> = ({ backdropId }) => {
  switch (backdropId) {
    case 'courtroom':
      return (
        <svg viewBox="0 0 360 640" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="courtWallV" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1b0f09" />
              <stop offset="55%" stopColor="#2e1a10" />
              <stop offset="100%" stopColor="#120905" />
            </linearGradient>
            <radialGradient id="courtSpotV" cx="50%" cy="22%" r="55%">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#1b0f09" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="360" height="640" fill="url(#courtWallV)" />
          <rect width="360" height="640" fill="url(#courtSpotV)" />
          {/* Tall Vertical Wood Columns */}
          <rect x="16" y="40" width="96" height="360" rx="6" fill="#3a2013" stroke="#623823" strokeWidth="2.5" />
          <rect x="132" y="40" width="96" height="360" rx="6" fill="#3a2013" stroke="#623823" strokeWidth="2.5" />
          <rect x="248" y="40" width="96" height="360" rx="6" fill="#3a2013" stroke="#623823" strokeWidth="2.5" />
          {/* Golden Scales Crest */}
          <circle cx="180" cy="148" r="34" fill="#422006" stroke="#eab308" strokeWidth="2.5" />
          <line x1="180" y1="125" x2="180" y2="171" stroke="#facc15" strokeWidth="2.5" />
          <line x1="158" y1="138" x2="202" y2="138" stroke="#facc15" strokeWidth="2.5" />
          <path d="M158 138 L150 155 L166 155 Z" fill="#facc15" />
          <path d="M202 138 L194 155 L210 155 Z" fill="#facc15" />
          {/* Judge Bench & Wood Floor */}
          <rect x="0" y="430" width="360" height="210" fill="#170d08" />
          <rect x="35" y="385" width="290" height="58" rx="6" fill="#522e1b" stroke="#854d2f" strokeWidth="2.5" />
          <line x1="0" y1="443" x2="360" y2="443" stroke="#92400e" strokeWidth="2" opacity="0.5" />
        </svg>
      );

    case 'city_night':
      return (
        <svg viewBox="0 0 360 640" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="nightSkyV" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#040714" />
              <stop offset="48%" stopColor="#0f172a" />
              <stop offset="78%" stopColor="#1e293b" />
              <stop offset="100%" stopColor="#070b14" />
            </linearGradient>
          </defs>
          <rect width="360" height="640" fill="url(#nightSkyV)" />
          {/* Moon & Stars */}
          <circle cx="292" cy="96" r="26" fill="#fef3c7" opacity="0.88" />
          <circle cx="292" cy="96" r="44" fill="#fef3c7" opacity="0.08" />
          <circle cx="44" cy="70" r="1.6" fill="#e2e8f0" />
          <circle cx="112" cy="48" r="1.4" fill="#e2e8f0" />
          <circle cx="164" cy="92" r="1.7" fill="#e2e8f0" />
          <circle cx="228" cy="58" r="1.3" fill="#e2e8f0" />
          <circle cx="72" cy="144" r="1.5" fill="#93c5fd" />
          {/* Tall Vertical Skyscrapers */}
          <rect x="8" y="210" width="52" height="250" fill="#0b1224" />
          <rect x="64" y="150" width="60" height="310" fill="#101b36" />
          <rect x="130" y="220" width="48" height="240" fill="#091022" />
          <rect x="184" y="128" width="64" height="332" fill="#132040" />
          <rect x="254" y="185" width="52" height="275" fill="#0f172a" />
          <rect x="310" y="235" width="46" height="225" fill="#111c38" />
          {/* Illuminated Windows */}
          <rect x="78" y="170" width="10" height="12" fill="#fde047" opacity="0.85" />
          <rect x="98" y="170" width="10" height="12" fill="#38bdf8" opacity="0.7" />
          <rect x="78" y="202" width="10" height="12" fill="#fde047" opacity="0.65" />
          <rect x="198" y="154" width="11" height="13" fill="#fde047" opacity="0.85" />
          <rect x="220" y="186" width="11" height="13" fill="#f472b6" opacity="0.7" />
          <rect x="198" y="220" width="11" height="13" fill="#38bdf8" opacity="0.75" />
          <rect x="268" y="206" width="9" height="11" fill="#fde047" opacity="0.75" />
          {/* Waterfront Balcony & Floor */}
          <rect x="0" y="458" width="360" height="182" fill="#070a13" />
          <line x1="0" y1="458" x2="360" y2="458" stroke="#38bdf8" strokeWidth="2.5" opacity="0.5" />
          <rect x="40" y="476" width="280" height="3" fill="#fde047" opacity="0.16" />
        </svg>
      );

    case 'emergency':
      return (
        <svg viewBox="0 0 360 640" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice">
          <defs>
            <radialGradient id="redGlowV" cx="22%" cy="32%" r="55%">
              <stop offset="0%" stopColor="#ef4444" stopOpacity="0.48" />
              <stop offset="100%" stopColor="#070b14" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="blueGlowV" cx="78%" cy="32%" r="55%">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.48" />
              <stop offset="100%" stopColor="#070b14" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="360" height="640" fill="#060a14" />
          <rect width="360" height="640" fill="url(#redGlowV)" />
          <rect width="360" height="640" fill="url(#blueGlowV)" />
          {/* Night Street Silhouette */}
          <rect x="18" y="180" width="76" height="260" fill="#0c1322" opacity="0.85" />
          <rect x="266" y="160" width="78" height="280" fill="#0c1322" opacity="0.85" />
          {/* Lightbar */}
          <rect x="115" y="346" width="130" height="14" rx="4" fill="#1e293b" stroke="#334155" strokeWidth="1.5" />
          <rect x="120" y="348" width="56" height="10" rx="3" fill="#ef4444" />
          <rect x="184" y="348" width="56" height="10" rx="3" fill="#3b82f6" />
          {/* Wet Asphalt */}
          <rect x="0" y="440" width="360" height="200" fill="#090e19" />
          <line x1="24" y1="510" x2="110" y2="510" stroke="#eab308" strokeWidth="4" strokeDasharray="20 14" />
          <line x1="150" y1="510" x2="336" y2="510" stroke="#eab308" strokeWidth="4" strokeDasharray="20 14" />
        </svg>
      );

    case 'facility':
      return (
        <svg viewBox="0 0 360 640" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice">
          <rect width="360" height="640" fill="#151d28" />
          <line x1="0" y1="120" x2="360" y2="120" stroke="#243040" strokeWidth="2" />
          <line x1="0" y1="240" x2="360" y2="240" stroke="#243040" strokeWidth="2" />
          <line x1="0" y1="360" x2="360" y2="360" stroke="#243040" strokeWidth="2" />
          <line x1="90" y1="0" x2="90" y2="450" stroke="#243040" strokeWidth="2" />
          <line x1="180" y1="0" x2="180" y2="450" stroke="#243040" strokeWidth="2" />
          <line x1="270" y1="0" x2="270" y2="450" stroke="#243040" strokeWidth="2" />
          {/* Cell Door Bars */}
          <rect x="22" y="130" width="84" height="320" fill="#0b1017" stroke="#475569" strokeWidth="3.5" />
          {[36, 52, 68, 84, 98].map((x) => (
            <line key={x} x1={x} y1="130" x2={x} y2="450" stroke="#64748b" strokeWidth="3.5" />
          ))}
          {/* Overhead Fluorescent Beam */}
          <rect x="120" y="34" width="120" height="10" rx="5" fill="#bae6fd" />
          <polygon points="120,44 240,44 310,450 50,450" fill="#bae6fd" opacity="0.06" />
          <rect x="0" y="450" width="360" height="190" fill="#1f2937" />
          <line x1="0" y1="450" x2="360" y2="450" stroke="#475569" strokeWidth="3" />
        </svg>
      );

    case 'vip_lounge':
      return (
        <svg viewBox="0 0 360 640" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice">
          <defs>
            <radialGradient id="vipGoldV" cx="50%" cy="28%" r="62%">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#100818" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="360" height="640" fill="#150b1f" />
          <rect width="360" height="640" fill="url(#vipGoldV)" />
          <rect x="14" y="0" width="38" height="462" fill="#3b0764" stroke="#d97706" strokeWidth="2" />
          <rect x="308" y="0" width="38" height="462" fill="#3b0764" stroke="#d97706" strokeWidth="2" />
          <path d="M74 462 L74 170 Q180 72 286 170 L286 462" fill="none" stroke="#f59e0b" strokeWidth="3" opacity="0.72" />
          {/* Chandelier */}
          <line x1="180" y1="0" x2="180" y2="60" stroke="#fbbf24" strokeWidth="2.5" />
          <rect x="142" y="58" width="76" height="14" rx="7" fill="#fbbf24" />
          <rect x="0" y="460" width="360" height="180" fill="#0d0713" />
          <line x1="0" y1="460" x2="360" y2="460" stroke="#f59e0b" strokeWidth="2.5" opacity="0.65" />
        </svg>
      );

    case 'rooftop':
      return (
        <svg viewBox="0 0 360 640" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="roofSkyV" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#070d1f" />
              <stop offset="55%" stopColor="#312e81" />
              <stop offset="100%" stopColor="#11102a" />
            </linearGradient>
          </defs>
          <rect width="360" height="640" fill="url(#roofSkyV)" />
          <circle cx="84" cy="110" r="34" fill="#a855f7" opacity="0.18" />
          <circle cx="280" cy="86" r="2" fill="#e2e8f0" />
          <circle cx="210" cy="60" r="1.5" fill="#e2e8f0" />
          <rect x="24" y="250" width="50" height="200" fill="#070a14" opacity="0.78" />
          <rect x="286" y="220" width="54" height="230" fill="#070a14" opacity="0.78" />
          <rect x="0" y="452" width="360" height="188" fill="#0b1120" />
          <line x1="0" y1="424" x2="360" y2="424" stroke="#38bdf8" strokeWidth="2.5" opacity="0.7" />
          {[28, 88, 148, 208, 268, 328].map((x) => (
            <line key={x} x1={x} y1="424" x2={x} y2="454" stroke="#38bdf8" strokeWidth="2.5" opacity="0.55" />
          ))}
        </svg>
      );

    case 'police_hq':
      return (
        <svg viewBox="0 0 360 640" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice">
          <rect width="360" height="640" fill="#061024" />
          {/* Command Center Displays */}
          <rect x="18" y="96" width="150" height="118" rx="8" fill="#0d182d" stroke="#1d4ed8" strokeWidth="2.5" />
          <circle cx="93" cy="155" r="34" fill="none" stroke="#38bdf8" strokeWidth="2" strokeDasharray="5 4" />
          <circle cx="93" cy="155" r="16" fill="none" stroke="#38bdf8" strokeWidth="2" />
          <line x1="93" y1="155" x2="117" y2="132" stroke="#22c55e" strokeWidth="2.5" />
          <rect x="192" y="96" width="150" height="118" rx="8" fill="#0d182d" stroke="#1d4ed8" strokeWidth="2.5" />
          <line x1="210" y1="128" x2="320" y2="128" stroke="#22c55e" strokeWidth="4" />
          <line x1="210" y1="154" x2="296" y2="154" stroke="#38bdf8" strokeWidth="4" />
          <line x1="210" y1="180" x2="275" y2="180" stroke="#f59e0b" strokeWidth="4" />
          {/* Briefing Desk & Floor */}
          <rect x="0" y="446" width="360" height="194" fill="#040915" />
          <rect x="60" y="405" width="240" height="46" rx="8" fill="#17253e" stroke="#3b82f6" strokeWidth="2" />
        </svg>
      );

    case 'arena':
      return (
        <svg viewBox="0 0 360 640" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice">
          <rect width="360" height="640" fill="#0f0712" />
          {/* Arena Overhead Beams */}
          <polygon points="10,0 130,0 190,460 55,460" fill="#f43f5e" opacity="0.16" />
          <polygon points="230,0 350,0 305,460 170,460" fill="#0ea5e9" opacity="0.16" />
          <circle cx="180" cy="210" r="85" fill="#f59e0b" opacity="0.06" />
          {/* Ring Ropes */}
          <line x1="0" y1="340" x2="360" y2="340" stroke="#dc2626" strokeWidth="3.5" />
          <line x1="0" y1="376" x2="360" y2="376" stroke="#f8fafc" strokeWidth="3.5" />
          <line x1="0" y1="412" x2="360" y2="412" stroke="#2563eb" strokeWidth="3.5" />
          <rect x="0" y="452" width="360" height="188" fill="#1b1224" />
          <line x1="0" y1="452" x2="360" y2="452" stroke="#475569" strokeWidth="2" />
        </svg>
      );

    case 'studio':
    default:
      return (
        <svg viewBox="0 0 360 640" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice">
          <defs>
            <radialGradient id="studioSpotV" cx="50%" cy="42%" r="60%">
              <stop offset="0%" stopColor="#ec4899" stopOpacity="0.32" />
              <stop offset="50%" stopColor="#6366f1" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#080c15" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="360" height="640" fill="#0b101e" />
          <rect width="360" height="640" fill="url(#studioSpotV)" />
          {/* Acoustic Vertical Wall Panels */}
          <rect x="18" y="90" width="66" height="230" rx="8" fill="#141d33" stroke="#334155" strokeWidth="2" />
          <rect x="276" y="90" width="66" height="230" rx="8" fill="#141d33" stroke="#334155" strokeWidth="2" />
          {/* Giant Creator Ring Light */}
          <circle cx="180" cy="260" r="88" fill="none" stroke="#f472b6" strokeWidth="7" opacity="0.34" />
          <circle cx="180" cy="260" r="88" fill="none" stroke="#f8fafc" strokeWidth="2" opacity="0.72" />
          {/* Studio Desk & Floor */}
          <rect x="0" y="446" width="360" height="194" fill="#070b15" />
          <rect x="65" y="418" width="230" height="34" rx="8" fill="#1e293b" stroke="#475569" strokeWidth="2" />
        </svg>
      );
  }
};

export const Character2DSvg: React.FC<{
  characterId: TikbookLiveCharacterId;
  size?: number;
}> = ({ characterId, size = 108 }) => {
  const uid = useId().replace(/:/g, '');
  const gSkin = `skin_${uid}`;
  const gTorso = `torso_${uid}`;
  const gPants = `pants_${uid}`;
  const gHair = `hair_${uid}`;
  const gGold = `gold_${uid}`;
  const gShadow = `shadow_${uid}`;

  const palette = (() => {
    switch (characterId) {
      case 'classic_prisoner':
        return {
          skinLight: '#f8d2b8',
          skinDark: '#d99a74',
          torsoLight: '#fb923c',
          torsoDark: '#c2410c',
          sleeve: '#ea580c',
          pantsLight: '#c2410c',
          pantsDark: '#7c2d12',
          hairLight: '#4b3325',
          hairDark: '#26170e',
          eye: '#451a03',
          rimGlow: '#fb923c',
        };
      case 'masked':
        return {
          skinLight: '#f4ccb0',
          skinDark: '#cf8e67',
          torsoLight: '#334155',
          torsoDark: '#0f172a',
          sleeve: '#1e293b',
          pantsLight: '#1e293b',
          pantsDark: '#090d16',
          hairLight: '#1e293b',
          hairDark: '#020617',
          eye: '#38bdf8',
          rimGlow: '#38bdf8',
        };
      case 'security':
        return {
          skinLight: '#f5cbb0',
          skinDark: '#d4956e',
          torsoLight: '#2563eb',
          torsoDark: '#172554',
          sleeve: '#1e3a8a',
          pantsLight: '#1e293b',
          pantsDark: '#090d16',
          hairLight: '#334155',
          hairDark: '#0f172a',
          eye: '#1e3a8a',
          rimGlow: '#60a5fa',
        };
      case 'suit':
        return {
          skinLight: '#fae0cb',
          skinDark: '#dfb18e',
          torsoLight: '#3f3f46',
          torsoDark: '#18181b',
          sleeve: '#27272a',
          pantsLight: '#27272a',
          pantsDark: '#09090b',
          hairLight: '#44403c',
          hairDark: '#1c1917',
          eye: '#3f3f46',
          rimGlow: '#f43f5e',
        };
      case 'broadcaster':
        return {
          skinLight: '#f8d2b8',
          skinDark: '#da9c76',
          torsoLight: '#8b5cf6',
          torsoDark: '#4c1d95',
          sleeve: '#6d28d9',
          pantsLight: '#312e81',
          pantsDark: '#1e1b4b',
          hairLight: '#4338ca',
          hairDark: '#1e1b4b',
          eye: '#7c3aed',
          rimGlow: '#ec4899',
        };
      case 'fighter':
        return {
          skinLight: '#efb78f',
          skinDark: '#c77f54',
          torsoLight: '#dc2626',
          torsoDark: '#7f1d1d',
          sleeve: '#efb78f',
          pantsLight: '#374151',
          pantsDark: '#111827',
          hairLight: '#292524',
          hairDark: '#0c0a09',
          eye: '#991b1b',
          rimGlow: '#ef4444',
        };
      case 'medic':
        return {
          skinLight: '#f7d2b6',
          skinDark: '#d89b74',
          torsoLight: '#10b981',
          torsoDark: '#065f46',
          sleeve: '#059669',
          pantsLight: '#047857',
          pantsDark: '#022c22',
          hairLight: '#3f3f46',
          hairDark: '#18181b',
          eye: '#065f46',
          rimGlow: '#34d399',
        };
      case 'judge':
        return {
          skinLight: '#f4ccb0',
          skinDark: '#cf916a',
          torsoLight: '#292524',
          torsoDark: '#0c0a09',
          sleeve: '#1c1917',
          pantsLight: '#1c1917',
          pantsDark: '#09090b',
          hairLight: '#f4f4f5',
          hairDark: '#94a3b8',
          eye: '#44403c',
          rimGlow: '#fbbf24',
        };
      case 'gang_boss':
        return {
          skinLight: '#efb78f',
          skinDark: '#c67d53',
          torsoLight: '#7e22ce',
          torsoDark: '#3b0764',
          sleeve: '#581c87',
          pantsLight: '#27272a',
          pantsDark: '#09090b',
          hairLight: '#27272a',
          hairDark: '#09090b',
          eye: '#f59e0b',
          rimGlow: '#a855f7',
        };
      case 'citizen':
        return {
          skinLight: '#f6d1b6',
          skinDark: '#d69771',
          torsoLight: '#0ea5e9',
          torsoDark: '#0f766e',
          sleeve: '#0284c7',
          pantsLight: '#334155',
          pantsDark: '#0f172a',
          hairLight: '#3b281c',
          hairDark: '#1a110b',
          eye: '#0f766e',
          rimGlow: '#2dd4bf',
        };
      case 'pilot':
        return {
          skinLight: '#f7d2b6',
          skinDark: '#d69770',
          torsoLight: '#0284c7',
          torsoDark: '#0c4a6e',
          sleeve: '#0369a1',
          pantsLight: '#1e293b',
          pantsDark: '#0f172a',
          hairLight: '#573b26',
          hairDark: '#291a0f',
          eye: '#0369a1',
          rimGlow: '#38bdf8',
        };
      case 'mechanic':
        return {
          skinLight: '#f3c7a7',
          skinDark: '#cc8c64',
          torsoLight: '#334155',
          torsoDark: '#1e293b',
          sleeve: '#475569',
          pantsLight: '#1e293b',
          pantsDark: '#090d16',
          hairLight: '#292524',
          hairDark: '#0c0a09',
          eye: '#334155',
          rimGlow: '#f59e0b',
        };
      case 'journalist':
        return {
          skinLight: '#f8d3b9',
          skinDark: '#d99873',
          torsoLight: '#0f766e',
          torsoDark: '#134e4a',
          sleeve: '#115e59',
          pantsLight: '#292524',
          pantsDark: '#0c0a09',
          hairLight: '#44403c',
          hairDark: '#1c1917',
          eye: '#0f766e',
          rimGlow: '#34d399',
        };
    }
  })();

  const isBareArms = characterId === 'fighter';
  const handFill =
    characterId === 'fighter'
      ? '#f8fafc'
      : characterId === 'masked' || characterId === 'security'
        ? '#111827'
        : palette.skinLight;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 140 156"
      className="select-none drop-shadow-[0_10px_18px_rgba(0,0,0,0.78)]"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={gShadow} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={palette.rimGlow} stopOpacity="0.28" />
          <stop offset="65%" stopColor="#000000" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={gSkin} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={palette.skinLight} />
          <stop offset="100%" stopColor={palette.skinDark} />
        </linearGradient>
        <linearGradient id={gTorso} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={palette.torsoLight} />
          <stop offset="100%" stopColor={palette.torsoDark} />
        </linearGradient>
        <linearGradient id={gPants} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={palette.pantsLight} />
          <stop offset="100%" stopColor={palette.pantsDark} />
        </linearGradient>
        <linearGradient id={gHair} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={palette.hairLight} />
          <stop offset="100%" stopColor={palette.hairDark} />
        </linearGradient>
        <linearGradient id={gGold} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
      </defs>

      {/* Ambient Aura & Floor Shadow */}
      <ellipse cx="70" cy="145" rx="40" ry="8.5" fill={`url(#${gShadow})`} />

      {/* Combat / Officer Boots */}
      <path d="M46 131 L63 131 L63 141 C63 143 60 144 45 144 C42 144 41 140 46 131 Z" fill="#090d16" stroke="#020617" strokeWidth="2.6" />
      <path d="M77 131 L94 131 C99 140 98 144 95 144 C80 144 77 143 77 141 Z" fill="#090d16" stroke="#020617" strokeWidth="2.6" />
      <line x1="44" y1="141.5" x2="62" y2="141.5" stroke="#334155" strokeWidth="1.2" />
      <line x1="78" y1="141.5" x2="96" y2="141.5" stroke="#334155" strokeWidth="1.2" />

      {/* Tailored Pants / Legs */}
      <rect x="46" y="109" width="18" height="24" rx="5" fill={`url(#${gPants})`} stroke="#090d16" strokeWidth="3" />
      <rect x="76" y="109" width="18" height="24" rx="5" fill={`url(#${gPants})`} stroke="#090d16" strokeWidth="3" />
      <line x1="55" y1="114" x2="55" y2="130" stroke="#000000" strokeOpacity="0.22" strokeWidth="1.5" />
      <line x1="85" y1="114" x2="85" y2="130" stroke="#000000" strokeOpacity="0.22" strokeWidth="1.5" />

      {/* Arms (Shaded Anatomical Sleeves or Muscular Bare Arms) */}
      <path
        d="M27 72 C24 72 22 76 22 84 L23 102 C23 107 26 109 30 109 L34 109 C37 109 39 106 39 101 L39 74 Z"
        fill={isBareArms ? `url(#${gSkin})` : palette.sleeve}
        stroke="#090d16"
        strokeWidth="3"
      />
      <path
        d="M113 72 C116 72 118 76 118 84 L117 102 C117 107 114 109 110 109 L106 109 C103 109 101 106 101 101 L101 74 Z"
        fill={isBareArms ? `url(#${gSkin})` : palette.sleeve}
        stroke="#090d16"
        strokeWidth="3"
      />

      {/* Sleeve Details per Character */}
      {characterId === 'security' && (
        <>
          <polygon points="24,80 30,78 30,86 24,88" fill={`url(#${gGold})`} stroke="#090d16" strokeWidth="1.1" />
          <polygon points="116,80 110,78 110,86 116,88" fill={`url(#${gGold})`} stroke="#090d16" strokeWidth="1.1" />
        </>
      )}
      {characterId === 'pilot' && (
        <>
          <rect x="24" y="81" width="7" height="8" rx="2" fill="#f59e0b" stroke="#090d16" strokeWidth="1.2" />
          <rect x="109" y="81" width="7" height="8" rx="2" fill="#38bdf8" stroke="#090d16" strokeWidth="1.2" />
        </>
      )}
      {characterId === 'fighter' && (
        <>
          <rect x="23" y="96" width="15" height="6" rx="2" fill="#f8fafc" stroke="#090d16" strokeWidth="1.2" />
          <rect x="102" y="96" width="15" height="6" rx="2" fill="#f8fafc" stroke="#090d16" strokeWidth="1.2" />
        </>
      )}
      {characterId === 'gang_boss' && (
        <rect x="103" y="99" width="13" height="4.5" rx="1.5" fill={`url(#${gGold})`} stroke="#090d16" strokeWidth="1.1" />
      )}

      {/* Hands & Props */}
      <circle cx="30" cy="110" r="6.8" fill={handFill} stroke="#090d16" strokeWidth="2.8" />
      <circle cx="110" cy="110" r="6.8" fill={handFill} stroke="#090d16" strokeWidth="2.8" />
      {characterId === 'fighter' && (
        <>
          <circle cx="30" cy="110" r="7.5" fill="#dc2626" stroke="#090d16" strokeWidth="2.4" />
          <circle cx="110" cy="110" r="7.5" fill="#dc2626" stroke="#090d16" strokeWidth="2.4" />
        </>
      )}
      {characterId === 'judge' && (
        <g transform="translate(103, 94) rotate(-25)">
          <rect x="5" y="4" width="4" height="19" rx="1.5" fill="#78350f" stroke="#090d16" strokeWidth="1.3" />
          <rect x="0" y="0" width="14" height="7" rx="2" fill="#92400e" stroke="#fbbf24" strokeWidth="1.4" />
        </g>
      )}
      {characterId === 'mechanic' && (
        <g transform="translate(104, 88) rotate(-20)">
          <rect x="4" y="5" width="4.5" height="22" rx="1.8" fill="#cbd5e1" stroke="#090d16" strokeWidth="1.4" />
          <path d="M1 2 C1 -1 11 -1 11 2 L9 7 L3 7 Z" fill="#94a3b8" stroke="#090d16" strokeWidth="1.4" />
        </g>
      )}
      {characterId === 'journalist' && (
        <g transform="translate(103, 91) rotate(-18)">
          <rect x="4.5" y="7" width="4" height="18" rx="1.5" fill="#0f172a" stroke="#020617" strokeWidth="1.2" />
          <circle cx="6.5" cy="5" r="5" fill="#334155" stroke="#34d399" strokeWidth="1.4" />
        </g>
      )}

      {/* Torso (Sculpted Jacket / Uniform) */}
      <path
        d="M38 71 C38 66 44 63 54 63 L86 63 C96 63 102 66 102 71 L100 107 C100 112 95 115 88 115 L52 115 C45 115 40 112 40 107 Z"
        fill={`url(#${gTorso})`}
        stroke="#090d16"
        strokeWidth="3.5"
      />
      {/* Subtle Chest & Shoulder Highlight */}
      <path
        d="M44 69 Q70 76 96 69"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.16"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Character-Specific Torso Apparel */}
      {characterId === 'classic_prisoner' && (
        <>
          <polygon points="57,63 83,63 70,79" fill="#f8fafc" stroke="#090d16" strokeWidth="2.2" />
          <line x1="70" y1="79" x2="70" y2="105" stroke="#9a3412" strokeWidth="2" />
          <rect x="75" y="80" width="19" height="9" rx="2" fill="#fef3c7" stroke="#090d16" strokeWidth="1.6" />
          <line x1="78" y1="84.5" x2="91" y2="84.5" stroke="#92400e" strokeWidth="2" strokeLinecap="round" />
          <rect x="41" y="102" width="58" height="6" fill="#7c2d12" stroke="#090d16" strokeWidth="1.8" />
        </>
      )}

      {characterId === 'masked' && (
        <>
          {/* Tactical Armored Vest & Chest Straps */}
          <path d="M46 65 L94 65 L91 102 L49 102 Z" fill="#1e293b" stroke="#090d16" strokeWidth="2.2" />
          <rect x="49" y="75" width="42" height="2" fill="#38bdf8" fillOpacity="0.4" />
          <rect x="49" y="84" width="18" height="12" rx="2" fill="#0f172a" stroke="#475569" strokeWidth="1.5" />
          <rect x="73" y="84" width="18" height="12" rx="2" fill="#0f172a" stroke="#475569" strokeWidth="1.5" />
          <rect x="41" y="103" width="58" height="7" rx="1.5" fill="#020617" stroke="#334155" strokeWidth="1.6" />
          <rect x="64" y="102.5" width="12" height="8" rx="1.5" fill="#94a3b8" stroke="#090d16" strokeWidth="1.6" />
        </>
      )}

      {characterId === 'security' && (
        <>
          <polygon points="57,63 83,63 70,79" fill="#dbeafe" stroke="#090d16" strokeWidth="2" />
          <polygon points="67.5,67 72.5,67 74,94 70,99 66,94" fill="#0f172a" />
          <rect x="40" y="63" width="16" height="5.5" rx="2" fill="#1d4ed8" stroke="#fbbf24" strokeWidth="1.4" />
          <rect x="84" y="63" width="16" height="5.5" rx="2" fill="#1d4ed8" stroke="#fbbf24" strokeWidth="1.4" />
          <rect x="43" y="72" width="7" height="11" rx="2" fill="#020617" stroke="#38bdf8" strokeWidth="1.2" />
          <circle cx="46.5" cy="75" r="1.4" fill="#22c55e" />
          <polygon points="51,77 59,77 60.5,85 55,90 49.5,85" fill={`url(#${gGold})`} stroke="#090d16" strokeWidth="1.5" />
          <circle cx="55" cy="82.5" r="1.7" fill="#78350f" />
          <rect x="76" y="77" width="18" height="6.5" rx="1.5" fill="#e2e8f0" stroke="#090d16" strokeWidth="1.4" />
          <rect x="40" y="101" width="60" height="8" rx="1.5" fill="#090d16" stroke="#020617" strokeWidth="1.4" />
          <rect x="64" y="100" width="12" height="10" rx="2" fill="#cbd5e1" stroke="#090d16" strokeWidth="1.5" />
          <rect x="44" y="102.5" width="9" height="6" rx="1" fill="#1e293b" />
          <rect x="87" y="102.5" width="9" height="6" rx="1" fill="#1e293b" />
        </>
      )}

      {characterId === 'suit' && (
        <>
          <polygon points="57,63 83,63 70,94" fill="#f8fafc" stroke="#090d16" strokeWidth="2.2" />
          <polygon points="54,63 63,82 52,85" fill="#27272a" stroke="#090d16" strokeWidth="1.5" />
          <polygon points="86,63 77,82 88,85" fill="#27272a" stroke="#090d16" strokeWidth="1.5" />
          <polygon points="67,67 73,67 74.5,90 70,96 65.5,90" fill="#e11d48" stroke="#090d16" strokeWidth="1.3" />
          <rect x="78" y="83" width="12" height="3.5" rx="1" fill="#f43f5e" />
          <circle cx="55" cy="76" r="2" fill={`url(#${gGold})`} />
        </>
      )}

      {characterId === 'broadcaster' && (
        <>
          <polygon points="57,63 83,63 70,79" fill="#eef2ff" stroke="#090d16" strokeWidth="2" />
          <path d="M55 64 L55 114 M85 64 L85 114" stroke="#22d3ee" strokeWidth="2.2" strokeOpacity="0.85" />
          <rect x="74" y="81" width="17" height="10" rx="2.5" fill="#ec4899" stroke="#090d16" strokeWidth="1.6" />
          <circle cx="79" cy="86" r="2" fill="#ffffff" />
        </>
      )}

      {characterId === 'fighter' && (
        <>
          <path d="M56 63 Q70 80 84 63" fill={`url(#${gSkin})`} stroke="#090d16" strokeWidth="2.4" />
          <path d="M51 64 L61 90 M89 64 L79 90" stroke={`url(#${gGold})`} strokeWidth="3.5" strokeLinecap="round" />
          <rect x="40" y="100" width="60" height="9" rx="2" fill={`url(#${gGold})`} stroke="#090d16" strokeWidth="2" />
          <circle cx="70" cy="104.5" r="5" fill="#ef4444" stroke="#090d16" strokeWidth="1.6" />
        </>
      )}

      {characterId === 'medic' && (
        <>
          <polygon points="59,63 81,63 70,74" fill="#ffffff" stroke="#090d16" strokeWidth="1.8" />
          {/* Reflective High-Vis Stripes & Medical Cross */}
          <rect x="41" y="99" width="58" height="6" fill="#e2e8f0" stroke="#090d16" strokeWidth="1.3" />
          <rect x="66.5" y="75" width="7" height="19" rx="1.8" fill="#ffffff" stroke="#090d16" strokeWidth="1.4" />
          <rect x="60.5" y="81" width="19" height="7" rx="1.8" fill="#ffffff" stroke="#090d16" strokeWidth="1.4" />
          {/* Draped Stethoscope */}
          <path d="M56 64 C52 78 54 90 60 92" fill="none" stroke="#0f172a" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M84 64 C88 78 86 90 80 92" fill="none" stroke="#0f172a" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="59" cy="93" r="3.5" fill="#cbd5e1" stroke="#090d16" strokeWidth="1.5" />
        </>
      )}

      {characterId === 'judge' && (
        <>
          {/* Ceremonial Judicial Jabot & Gold-Trimmed Crimson Stole */}
          <polygon points="58,63 82,63 70,84" fill="#fef3c7" stroke="#090d16" strokeWidth="2" />
          <line x1="70" y1="66" x2="70" y2="82" stroke="#d97706" strokeWidth="1.6" />
          <rect x="44" y="63" width="11" height="49" rx="2.5" fill="#991b1b" stroke={`url(#${gGold})`} strokeWidth="1.6" />
          <rect x="85" y="63" width="11" height="49" rx="2.5" fill="#991b1b" stroke={`url(#${gGold})`} strokeWidth="1.6" />
        </>
      )}

      {characterId === 'gang_boss' && (
        <>
          <polygon points="56,63 84,63 70,85" fill="#18181b" stroke="#090d16" strokeWidth="2" />
          {/* Plush Collar & Heavy Gold Chain */}
          <path d="M46 63 Q70 76 94 63" fill="none" stroke="#a855f7" strokeWidth="5" strokeLinecap="round" />
          <path d="M53 64 Q70 86 87 64" fill="none" stroke={`url(#${gGold})`} strokeWidth="4.2" strokeLinecap="round" />
          <polygon points="70,81 76,87 70,94 64,87" fill={`url(#${gGold})`} stroke="#090d16" strokeWidth="1.6" />
          <rect x="41" y="102" width="58" height="6" fill="#090d16" />
          <rect x="64" y="101" width="12" height="8" rx="1.5" fill={`url(#${gGold})`} stroke="#090d16" strokeWidth="1.4" />
        </>
      )}

      {characterId === 'pilot' && (
        <>
          {/* Shearling Flight Collar + Aviator Wings */}
          <path d="M52 62 Q70 77 88 62 L85 73 Q70 79 55 73 Z" fill="#fef3c7" stroke="#090d16" strokeWidth="2" />
          <polygon points="62,74 78,74 70,96" fill="#0f172a" stroke="#090d16" strokeWidth="1.5" />
          <path d="M74 82 L94 82 L90 86 L78 86 Z" fill={`url(#${gGold})`} stroke="#090d16" strokeWidth="1.3" />
          <circle cx="84" cy="84" r="2.6" fill="#f59e0b" stroke="#090d16" strokeWidth="1.2" />
          <rect x="41" y="102" width="58" height="7" rx="1.5" fill="#1e293b" stroke="#090d16" strokeWidth="1.5" />
          <rect x="64" y="101" width="12" height="9" rx="1.5" fill={`url(#${gGold})`} stroke="#090d16" strokeWidth="1.3" />
        </>
      )}

      {characterId === 'citizen' && (
        <>
          {/* Casual Open Hoodie + White Tee + Citizen Lanyard */}
          <polygon points="57,63 83,63 70,88" fill="#f8fafc" stroke="#090d16" strokeWidth="2" />
          <line x1="65" y1="67" x2="65" y2="82" stroke="#f8fafc" strokeWidth="2" strokeLinecap="round" />
          <line x1="75" y1="67" x2="75" y2="82" stroke="#f8fafc" strokeWidth="2" strokeLinecap="round" />
          <rect x="46" y="88" width="16" height="9" rx="3" fill="#0f766e" stroke="#090d16" strokeWidth="1.4" />
          <rect x="75" y="79" width="16" height="10" rx="2" fill="#e0f2fe" stroke="#090d16" strokeWidth="1.4" />
          <circle cx="80" cy="84" r="2" fill="#0284c7" />
          <rect x="41" y="102" width="58" height="5" fill="#0f172a" fillOpacity="0.65" />
        </>
      )}

      {characterId === 'mechanic' && (
        <>
          {/* Workshop Coveralls + High-Vis Amber Pocket & Belt */}
          <polygon points="58,63 82,63 70,79" fill="#f59e0b" stroke="#090d16" strokeWidth="1.8" />
          <rect x="42" y="78" width="56" height="5" fill="#f59e0b" stroke="#090d16" strokeWidth="1.3" />
          <rect x="48" y="86" width="16" height="12" rx="2" fill="#1e293b" stroke="#f59e0b" strokeWidth="1.4" />
          <rect x="76" y="86" width="16" height="12" rx="2" fill="#1e293b" stroke="#f59e0b" strokeWidth="1.4" />
          <rect x="41" y="102" width="58" height="7" rx="1.5" fill="#090d16" />
          <rect x="64" y="101.5" width="12" height="8" rx="1.5" fill="#f59e0b" stroke="#090d16" strokeWidth="1.3" />
        </>
      )}

      {characterId === 'journalist' && (
        <>
          {/* Press Jacket + Lanyard + PRESS Badge */}
          <polygon points="57,63 83,63 70,84" fill="#f8fafc" stroke="#090d16" strokeWidth="2" />
          <line x1="70" y1="64" x2="70" y2="113" stroke="#090d16" strokeWidth="2" />
          <rect x="74" y="79" width="21" height="10" rx="2" fill="#10b981" stroke="#090d16" strokeWidth="1.5" />
          <line x1="77" y1="84" x2="92" y2="84" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="47" y="82" width="16" height="13" rx="2" fill="#064e3b" stroke="#090d16" strokeWidth="1.4" />
        </>
      )}

      {/* Neck & Chin Shadow */}
      <rect x="62" y="55" width="16" height="11" rx="4" fill={palette.skinDark} stroke="#090d16" strokeWidth="2.4" />

      {/* Ears */}
      <circle cx="44" cy="40" r="4.8" fill={palette.skinDark} stroke="#090d16" strokeWidth="2.4" />
      <circle cx="96" cy="40" r="4.8" fill={palette.skinDark} stroke="#090d16" strokeWidth="2.4" />

      {/* Head Base (Slightly Sculpted Portrait Oval) */}
      <path
        d="M45 36 C45 19 55 12 70 12 C85 12 95 19 95 36 C95 51 84 61 70 61 C56 61 45 51 45 36 Z"
        fill={characterId === 'masked' ? '#0f172a' : `url(#${gSkin})`}
        stroke="#090d16"
        strokeWidth="3.6"
      />

      {/* Subtle Cheek Glow (for unmasked faces) */}
      {characterId !== 'masked' && (
        <>
          <ellipse cx="53.5" cy="44" rx="4" ry="2.2" fill="#f43f5e" fillOpacity="0.16" />
          <ellipse cx="86.5" cy="44" rx="4" ry="2.2" fill="#f43f5e" fillOpacity="0.16" />
        </>
      )}

      {/* Headgear / Hair per Character */}
      {characterId === 'security' && (
        <>
          <path d="M40 26 Q70 4 100 26 L95 31 L45 31 Z" fill="#1e3a8a" stroke="#090d16" strokeWidth="3.2" />
          <rect x="47" y="25" width="46" height="5" rx="1.5" fill={`url(#${gGold})`} stroke="#090d16" strokeWidth="1.5" />
          <path d="M45 29.5 Q70 37 95 29.5 Z" fill="#090d16" />
          <polygon points="70,11 74,16 72.2,22.5 67.8,22.5 66,16" fill={`url(#${gGold})`} stroke="#090d16" strokeWidth="1.3" />
        </>
      )}

      {characterId === 'fighter' && (
        <>
          <path d="M46 29 C50 13 62 9 70 11 C79 9 91 13 94 29 C84 21 56 21 46 29 Z" fill={`url(#${gHair})`} stroke="#090d16" strokeWidth="2.8" />
          <path d="M45 26 Q70 18 95 26" fill="none" stroke="#ef4444" strokeWidth="8" strokeLinecap="round" />
          <path d="M45 26 Q70 18 95 26" fill="none" stroke="#090d16" strokeWidth="2.2" strokeLinecap="round" />
          {/* Flowing Headband Ribbon Tails */}
          <path d="M95 26 L106 32 L101 38 Z" fill="#dc2626" stroke="#090d16" strokeWidth="1.8" />
        </>
      )}

      {characterId === 'medic' && (
        <>
          <path d="M44 28 Q70 10 96 28 Z" fill="#f8fafc" stroke="#090d16" strokeWidth="3" />
          <rect x="46" y="25.5" width="48" height="4" fill="#10b981" stroke="#090d16" strokeWidth="1.2" />
          <rect x="68" y="14" width="4" height="11" rx="1" fill="#ef4444" />
          <rect x="64.5" y="17.5" width="11" height="4" rx="1" fill="#ef4444" />
        </>
      )}

      {characterId === 'pilot' && (
        <>
          <path d="M43 27 Q70 9 97 27 Z" fill="#0f172a" stroke="#090d16" strokeWidth="3" />
          {/* Aviator Goggles on Forehead */}
          <rect x="49" y="16" width="18" height="10" rx="4" fill="#38bdf8" stroke="#f59e0b" strokeWidth="1.8" />
          <rect x="73" y="16" width="18" height="10" rx="4" fill="#38bdf8" stroke="#f59e0b" strokeWidth="1.8" />
          <line x1="67" y1="21" x2="73" y2="21" stroke="#f59e0b" strokeWidth="2" />
        </>
      )}

      {characterId === 'classic_prisoner' && (
        <path
          d="M46 28 C48 15 58 10 70 10 C82 10 92 15 94 28 C86 21 78 21 70 22 C62 21 54 21 46 28 Z"
          fill={`url(#${gHair})`}
          stroke="#090d16"
          strokeWidth="2.8"
        />
      )}

      {characterId === 'mechanic' && (
        <>
          <path d="M43 27 Q70 7 97 27 Z" fill="#1e293b" stroke="#090d16" strokeWidth="3" />
          <rect x="43" y="25" width="54" height="4.5" rx="2" fill="#f59e0b" stroke="#090d16" strokeWidth="1.4" />
          <circle cx="70" cy="18" r="3.5" fill="#f59e0b" stroke="#090d16" strokeWidth="1.3" />
        </>
      )}

      {(characterId === 'citizen' ||
        characterId === 'suit' ||
        characterId === 'broadcaster' ||
        characterId === 'judge' ||
        characterId === 'gang_boss' ||
        characterId === 'journalist') && (
        <path
          d="M44 30 C44 14 55 8 70 9 C85 8 96 14 96 30 C89 20 80 18 70 21 C60 18 51 20 44 30 Z"
          fill={`url(#${gHair})`}
          stroke="#090d16"
          strokeWidth="2.8"
        />
      )}

      {/* Expressive Face / Eyes / Eyebrows / Mouth */}
      {characterId === 'masked' ? (
        <>
          <rect x="49" y="31" width="42" height="12.5" rx="6" fill={`url(#${gSkin})`} stroke="#090d16" strokeWidth="2.4" />
          {/* Glowing Tactical Eyes & Fierce Brows */}
          <line x1="54" y1="33" x2="64" y2="35.5" stroke="#090d16" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="86" y1="33" x2="76" y2="35.5" stroke="#090d16" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="59" cy="38" r="3" fill="#090d16" />
          <circle cx="81" cy="38" r="3" fill="#090d16" />
          <circle cx="59" cy="38" r="1.4" fill="#38bdf8" />
          <circle cx="81" cy="38" r="1.4" fill="#38bdf8" />
          {/* Tactical Mesh Respirator */}
          <rect x="57" y="47" width="26" height="9" rx="4" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
          <line x1="62" y1="49" x2="62" y2="54" stroke="#64748b" strokeWidth="1.5" />
          <line x1="70" y1="49" x2="70" y2="54" stroke="#64748b" strokeWidth="1.5" />
          <line x1="78" y1="49" x2="78" y2="54" stroke="#64748b" strokeWidth="1.5" />
        </>
      ) : (
        <>
          {/* Eyebrows */}
          <path d="M52 32.5 Q58 30 64 32.5" fill="none" stroke="#090d16" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M76 32.5 Q82 30 88 32.5" fill="none" stroke="#090d16" strokeWidth="2.2" strokeLinecap="round" />

          {/* Detailed Layered Eyes with Catchlights */}
          <ellipse cx="58.5" cy="38.5" rx="4.2" ry="4.4" fill="#ffffff" stroke="#090d16" strokeWidth="1.6" />
          <ellipse cx="81.5" cy="38.5" rx="4.2" ry="4.4" fill="#ffffff" stroke="#090d16" strokeWidth="1.6" />
          <circle cx="59" cy="38.5" r="2.6" fill={palette.eye} />
          <circle cx="81" cy="38.5" r="2.6" fill={palette.eye} />
          <circle cx="59" cy="38.5" r="1.4" fill="#020617" />
          <circle cx="81" cy="38.5" r="1.4" fill="#020617" />
          <circle cx="60.1" cy="37.2" r="0.9" fill="#ffffff" />
          <circle cx="82.1" cy="37.2" r="0.9" fill="#ffffff" />

          {/* Subtle Nose & Expressive Smile */}
          <path d="M69.5 42.5 L68.5 46 L71 46.5" fill="none" stroke="#9a5c3d" strokeOpacity="0.65" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M63 50.5 Q70 54.5 77 50.5" fill="none" stroke="#090d16" strokeWidth="2.3" strokeLinecap="round" />
        </>
      )}

      {/* Judge & Journalist Glasses */}
      {(characterId === 'judge' || characterId === 'journalist') && (
        <>
          <circle
            cx="58.5"
            cy="39"
            r="6"
            fill="none"
            stroke={characterId === 'journalist' ? '#34d399' : '#fbbf24'}
            strokeWidth="1.6"
          />
          <circle
            cx="81.5"
            cy="39"
            r="6"
            fill="none"
            stroke={characterId === 'journalist' ? '#34d399' : '#fbbf24'}
            strokeWidth="1.6"
          />
          <line
            x1="64.5"
            y1="39"
            x2="75.5"
            y2="39"
            stroke={characterId === 'journalist' ? '#34d399' : '#fbbf24'}
            strokeWidth="1.5"
          />
        </>
      )}

      {/* Gang Boss Gold-Rimmed Aviator Sunglasses & Goatee */}
      {characterId === 'gang_boss' && (
        <>
          <path d="M49 34 L66 34 L64 43 C64 45 51 45 50 42 Z" fill="#09090b" fillOpacity="0.92" stroke="#fbbf24" strokeWidth="1.7" />
          <path d="M74 34 L91 34 L90 42 C89 45 76 45 76 43 Z" fill="#09090b" fillOpacity="0.92" stroke="#fbbf24" strokeWidth="1.7" />
          <line x1="66" y1="36" x2="74" y2="36" stroke="#fbbf24" strokeWidth="1.8" />
          <path d="M64 55 Q70 59 76 55" fill="none" stroke="#090d16" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}

      {/* Pilot Aviator Shades */}
      {characterId === 'pilot' && (
        <>
          <rect x="50" y="34" width="16" height="9" rx="3.5" fill="#020617" stroke="#38bdf8" strokeWidth="1.6" />
          <rect x="74" y="34" width="16" height="9" rx="3.5" fill="#020617" stroke="#38bdf8" strokeWidth="1.6" />
          <line x1="66" y1="37.5" x2="74" y2="37.5" stroke="#38bdf8" strokeWidth="1.6" />
        </>
      )}

      {/* Broadcaster Studio Headset & Boom Mic */}
      {characterId === 'broadcaster' && (
        <>
          <rect x="39" y="31" width="7.5" height="16" rx="3.5" fill="#ec4899" stroke="#090d16" strokeWidth="2.2" />
          <rect x="93.5" y="31" width="7.5" height="16" rx="3.5" fill="#ec4899" stroke="#090d16" strokeWidth="2.2" />
          <path d="M42 44 Q49 54 63 53" fill="none" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="64" cy="53" r="3" fill="#22d3ee" stroke="#090d16" strokeWidth="1.6" />
        </>
      )}
    </svg>
  );
};

function formatCountdownMMSS(endsAtIso?: string, nowMs = Date.now()): string {
  if (!endsAtIso) return '00:00';
  const target = Date.parse(endsAtIso);
  if (Number.isNaN(target)) return '00:00';
  const remSec = Math.max(0, Math.ceil((target - nowMs) / 1000));
  const m = Math.floor(remSec / 60);
  const s = remSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface TikbookLiveStageProps {
  stream: TikbookLiveStream;
  broadcasterAvatarUrl?: string;
  displayLikesCount?: number;
  viewersCount?: number;
  latestGiftMessage?: TikbookLiveMessage | null;
  compact?: boolean;
  fullScreenVertical?: boolean;
  pkPendingHostBonus?: number;
  pkPendingOpponentBonus?: number;
}

export const TikbookLiveStage: React.FC<TikbookLiveStageProps> = ({
  stream,
  broadcasterAvatarUrl = '',
  displayLikesCount,
  viewersCount = 0,
  latestGiftMessage,
  compact = false,
  fullScreenVertical = false,
  pkPendingHostBonus = 0,
  pkPendingOpponentBonus = 0,
}) => {
  const likesTotal = displayLikesCount ?? stream.likesCount;
  const prevLikesRef = useRef(likesTotal);
  const [floatingHearts, setFloatingHearts] = useState<{ id: number; rightPct: number; color: string }[]>([]);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const showPkMode =
    Boolean(stream.pkOpponentName) &&
    (Boolean(stream.pkActive) || Boolean(stream.pkWinner));

  useEffect(() => {
    if (!stream.pkActive || !stream.pkEndsAt) return;
    setNowMs(Date.now());
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [stream.pkActive, stream.pkEndsAt]);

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

  const hostScore = (stream.pkHostScore ?? 0) + pkPendingHostBonus;
  const oppScore = (stream.pkOpponentScore ?? 0) + pkPendingOpponentBonus;
  const scoreTotal = hostScore + oppScore;
  const hostPct =
    scoreTotal <= 0
      ? 50
      : Math.max(12, Math.min(88, Math.round((hostScore / scoreTotal) * 100)));
  const oppPct = 100 - hostPct;
  const mult = stream.pkMultiplier && stream.pkMultiplier > 1 ? stream.pkMultiplier : 1;
  const countdownText = formatCountdownMMSS(stream.pkEndsAt, nowMs);
  const pkHostDisplay = stream.pkHostName || stream.broadcasterName;
  const pkHostChar = stream.pkHostCharacterId || stream.characterId;
  const pkOppDisplay = stream.pkOpponentName || 'الخصم';
  const pkOppChar = stream.pkOpponentCharacterId || 'fighter';
  const pkHostBackdrop = stream.backdropId;
  const pkOppBackdrop = stream.pkOpponentBackdropId || stream.backdropId;

  if (fullScreenVertical) {
    return (
      <div className="relative w-full h-full overflow-hidden select-none bg-[#070a12]">
        {/* Full-bleed 9:16 2D Backdrop (Locked Split 50/50 Arena during PK: Left = Host, Right = Opponent) */}
        <div className="absolute inset-0">
          {showPkMode ? (
            <div dir="ltr" className="relative w-full h-full grid grid-cols-2">
              <div className="relative h-full overflow-hidden">
                <Backdrop2DSvg backdropId={pkHostBackdrop} />
              </div>
              <div className="relative h-full overflow-hidden border-l border-white/25">
                <Backdrop2DSvg backdropId={pkOppBackdrop} />
              </div>
            </div>
          ) : (
            <Backdrop2DSvg backdropId={pkHostBackdrop} />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-transparent to-black/85" />
        </div>

        {/* PK Top Tug-of-War Score Bar & Timer (Left = Host, Right = Opponent) */}
        {showPkMode && (
          <div dir="ltr" className="absolute top-[62px] inset-x-2.5 z-20 space-y-1.5 pointer-events-none">
            <div className="flex items-center justify-between gap-1.5 px-0.5">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-600/90 text-white text-[10px] font-black shadow">
                <span className="truncate max-w-[82px]">{pkHostDisplay}</span>
                <span className="font-mono-tabular">{hostScore.toLocaleString('en-US')}</span>
              </span>

              <div className="flex items-center gap-1 shrink-0">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-black/80 border border-white/20 text-white text-[11px] font-mono-tabular font-black shadow-lg">
                  <Timer className="w-3 h-3 text-amber-400" />
                  <span>{stream.pkActive ? countdownText : '00:00'}</span>
                </span>
                {mult > 1 && stream.pkActive && (
                  <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 text-[10px] font-black shadow">
                    <Zap className="w-3 h-3 fill-current" />
                    <span>x{mult}</span>
                  </span>
                )}
              </div>

              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-600/90 text-white text-[10px] font-black shadow">
                <span className="font-mono-tabular">{oppScore.toLocaleString('en-US')}</span>
                <span className="truncate max-w-[82px]">{pkOppDisplay}</span>
              </span>
            </div>

            {/* Dual Tug-of-War Meter */}
            <div className="relative h-3 w-full rounded-full bg-black/75 border border-white/20 overflow-hidden flex shadow-lg">
              <div
                className="h-full bg-gradient-to-r from-rose-600 via-pink-500 to-rose-400 transition-all duration-300"
                style={{ width: `${hostPct}%` }}
              />
              <div
                className="h-full bg-gradient-to-l from-blue-600 via-sky-500 to-cyan-400 transition-all duration-300"
                style={{ width: `${oppPct}%` }}
              />
              <div
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-amber-400 border-2 border-white shadow flex items-center justify-center transition-all duration-300"
                style={{ left: `${hostPct}%` }}
              >
                <Flame className="w-2.5 h-2.5 text-slate-950 fill-current" />
              </div>
            </div>
          </div>
        )}

        {/* Floating Hearts on Right Edge */}
        {floatingHearts.map((fh) => (
          <div
            key={fh.id}
            style={{ right: `${fh.rightPct}%` }}
            className={`absolute bottom-28 z-20 pointer-events-none animate-float-heart ${fh.color}`}
          >
            <Heart className="w-6 h-6 fill-current drop-shadow" />
          </div>
        ))}

        {/* Stage Characters (Solo OR Dual PK Arena locked Left=Host / Right=Opponent) */}
        {showPkMode ? (
          <div className="relative z-10 h-full flex flex-col items-center justify-center pb-28 pt-24 px-2">
            <div dir="ltr" className="w-full grid grid-cols-[1fr_auto_1fr] items-end gap-1 px-0.5">
              {/* Left Column: Host Fighter + Host Speech Bubble */}
              <div className="flex flex-col items-center justify-end min-w-0">
                <div className="min-h-[42px] flex items-end justify-center w-full mb-1.5 px-1">
                  {stream.currentSpeech ? (
                    <div
                      dir="auto"
                      className="relative max-w-full px-2.5 py-1.5 rounded-2xl bg-white/95 text-slate-900 shadow-2xl border-2 border-rose-500 text-center text-[10.5px] font-bold leading-snug break-words"
                    >
                      <span>{stream.currentSpeech}</span>
                      <span
                        className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 bg-white border-r-2 border-b-2 border-rose-500 rotate-45"
                        aria-hidden="true"
                      />
                    </div>
                  ) : null}
                </div>
                <div
                  className={`w-full flex flex-col items-center justify-center p-2 rounded-2xl border transition-all ${
                    hostScore >= oppScore
                      ? 'bg-rose-500/15 border-rose-400/50 shadow-[0_0_24px_rgba(244,63,94,0.22)]'
                      : 'bg-black/30 border-white/10'
                  }`}
                >
                  <Character2DSvg characterId={pkHostChar} size={96} />
                  <span className="mt-1 px-2 py-0.5 rounded-full bg-rose-600/90 text-white text-[9.5px] font-extrabold truncate max-w-[104px]">
                    {pkHostDisplay}
                  </span>
                </div>
              </div>

              {/* Center Glowing VS Crest */}
              <div className="flex flex-col items-center justify-center gap-1 pb-10">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-amber-400 via-orange-500 to-rose-600 border-2 border-white/85 shadow-xl flex items-center justify-center text-slate-950 font-black text-[11px]">
                  VS
                </div>
                {mult > 1 && stream.pkActive && (
                  <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[9px] font-black">
                    x{mult}
                  </span>
                )}
              </div>

              {/* Right Column: Opponent Fighter + Opponent Speech Bubble */}
              <div className="flex flex-col items-center justify-end min-w-0">
                <div className="min-h-[42px] flex items-end justify-center w-full mb-1.5 px-1">
                  {stream.pkOpponentSpeech ? (
                    <div
                      dir="auto"
                      className="relative max-w-full px-2.5 py-1.5 rounded-2xl bg-white/95 text-slate-900 shadow-2xl border-2 border-sky-500 text-center text-[10.5px] font-bold leading-snug break-words"
                    >
                      <span>{stream.pkOpponentSpeech}</span>
                      <span
                        className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 bg-white border-r-2 border-b-2 border-sky-500 rotate-45"
                        aria-hidden="true"
                      />
                    </div>
                  ) : null}
                </div>
                <div
                  className={`w-full flex flex-col items-center justify-center p-2 rounded-2xl border transition-all ${
                    oppScore > hostScore
                      ? 'bg-sky-500/15 border-sky-400/50 shadow-[0_0_24px_rgba(14,165,233,0.22)]'
                      : 'bg-black/30 border-white/10'
                  }`}
                >
                  <Character2DSvg characterId={pkOppChar} size={96} />
                  <span className="mt-1 px-2 py-0.5 rounded-full bg-sky-600/90 text-white text-[9.5px] font-extrabold truncate max-w-[104px]">
                    {pkOppDisplay}
                  </span>
                </div>
              </div>
            </div>

            {/* Celebratory Result Banner on PK End */}
            {!stream.pkActive && stream.pkWinner && (
              <div className="mt-2.5 px-3.5 py-2 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-600 border-2 border-amber-200/90 text-white shadow-2xl flex items-center gap-2 max-w-[92%]">
                <Trophy className="w-5 h-5 text-yellow-200 shrink-0 drop-shadow" />
                <div className="min-w-0">
                  <p className="text-xs font-black truncate">
                    {stream.pkWinner === 'host'
                      ? `فاز ${pkHostDisplay} بالجولة!`
                      : stream.pkWinner === 'opponent'
                        ? `فاز ${pkOppDisplay} بالجولة!`
                        : 'انتهت الجولة بالتعادل!'}
                  </p>
                  <p className="text-[10px] font-mono-tabular text-yellow-100">
                    {hostScore.toLocaleString('en-US')} — {oppScore.toLocaleString('en-US')}
                  </p>
                </div>
                <Crown className="w-4 h-4 text-yellow-200 shrink-0" />
              </div>
            )}
          </div>
        ) : (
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
              <Character2DSvg characterId={stream.characterId} size={142} />
            </div>
          </div>
        )}

        {/* Animated Celebratory Gift Toast */}
        {latestGiftMessage && (
          <div
            key={latestGiftMessage.id}
            className="absolute top-32 inset-x-3 z-20 mx-auto max-w-[300px] px-3.5 py-2 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white shadow-2xl border border-amber-200/80 flex items-center justify-center gap-2 text-[11px] font-extrabold animate-gift-burst"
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
        {showPkMode ? (
          <div dir="ltr" className="relative w-full h-full grid grid-cols-2">
            <div className="relative h-full overflow-hidden">
              <Backdrop2DSvg backdropId={pkHostBackdrop} />
            </div>
            <div className="relative h-full overflow-hidden border-l border-white/25">
              <Backdrop2DSvg backdropId={pkOppBackdrop} />
            </div>
          </div>
        ) : (
          <Backdrop2DSvg backdropId={pkHostBackdrop} />
        )}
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
            {stream.pkActive && (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[9px] font-black shadow">
                <Swords className="w-2.5 h-2.5" />
                <span>جولة</span>
              </span>
            )}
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

        <div dir="ltr" className="flex items-center gap-2 transition-transform duration-300">
          <Character2DSvg
            characterId={showPkMode ? pkHostChar : stream.characterId}
            size={compact ? 74 : 108}
          />
          {showPkMode && (
            <>
              <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[9px] font-black shadow">
                VS
              </span>
              <Character2DSvg
                characterId={pkOppChar}
                size={compact ? 74 : 108}
              />
            </>
          )}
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

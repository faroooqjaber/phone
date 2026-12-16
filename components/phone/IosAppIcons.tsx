import React from 'react';
import { PhoneAppId } from '../../types/mdt';

interface IosAppIconProps {
  appId: PhoneAppId | 'mdt' | 'gang_supervisor';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: 'w-11 h-11 rounded-[12px]',
  md: 'w-14 h-14 rounded-[15px]',
  lg: 'w-16 h-16 rounded-[18px]',
};

export const IosAppIcon: React.FC<IosAppIconProps> = ({ appId, size = 'md', className = '' }) => {
  const frameClass = `${SIZE_MAP[size]} relative overflow-hidden shadow-[0_6px_14px_rgba(0,0,0,0.32),inset_0_1px_0_rgba(255,255,255,0.3)] select-none shrink-0 ${className}`;

  switch (appId) {
    case 'messages':
      return (
        <div
          className={`${frameClass} bg-gradient-to-b from-[#67F67C] via-[#34D859] to-[#1EB843] flex items-center justify-center`}
        >
          <svg viewBox="0 0 64 64" className="w-[66%] h-[66%] drop-shadow-[0_2px_3px_rgba(0,0,0,0.18)]">
            <path
              d="M32 10C18.2 10 7 19.6 7 31.4c0 6.2 3.1 11.8 8.2 15.7-.4 3.4-1.8 6.8-4 9.1 4.4-.5 8.8-2 11.9-4.1 2.8.8 5.8 1.2 8.9 1.2 13.8 0 25-9.6 25-21.9C57 19.6 45.8 10 32 10z"
              fill="#FFFFFF"
            />
            <circle cx="23" cy="31.5" r="2.7" fill="#25C94C" />
            <circle cx="32" cy="31.5" r="2.7" fill="#25C94C" />
            <circle cx="41" cy="31.5" r="2.7" fill="#25C94C" />
          </svg>
        </div>
      );

    case 'bank':
      return (
        <div
          className={`${frameClass} bg-gradient-to-b from-[#1A2A4A] via-[#0F172A] to-[#080D1A] flex items-center justify-center`}
        >
          <svg viewBox="0 0 64 64" className="w-[70%] h-[70%]">
            <defs>
              <linearGradient id="iosBankGold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FDE68A" />
                <stop offset="55%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#B45309" />
              </linearGradient>
            </defs>
            <path d="M32 10L10 21h44L32 10z" fill="url(#iosBankGold)" />
            <rect x="13" y="23" width="38" height="3.5" rx="1.5" fill="#FCD34D" />
            <rect x="16" y="29" width="5.5" height="17" rx="1.5" fill="#E2E8F0" />
            <rect x="29.2" y="29" width="5.5" height="17" rx="1.5" fill="#E2E8F0" />
            <rect x="42.5" y="29" width="5.5" height="17" rx="1.5" fill="#E2E8F0" />
            <rect x="11" y="48" width="42" height="5" rx="2" fill="url(#iosBankGold)" />
          </svg>
        </div>
      );

    case 'reports':
      return (
        <div
          className={`${frameClass} bg-gradient-to-b from-[#FF5E57] via-[#FF3B30] to-[#C81E1E] flex items-center justify-center`}
        >
          <svg viewBox="0 0 64 64" className="w-[72%] h-[72%]">
            <path
              d="M32 12c-9 0-16 7-16 16v12h32V28c0-9-7-16-16-16z"
              fill="#FFFFFF"
              fillOpacity="0.96"
            />
            <rect x="12" y="42" width="40" height="7" rx="3.5" fill="#FEE2E2" />
            <path d="M29 22h6v12h-6z" fill="#EF4444" rx="1.5" />
            <path d="M26 25h12v6H26z" fill="#EF4444" rx="1.5" />
            <circle cx="32" cy="8" r="2.2" fill="#FEF08A" />
            <path d="M18 11l3 3M46 11l-3 3" stroke="#FEF08A" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        </div>
      );

    case 'maps':
      return (
        <div className={`${frameClass} bg-[#F3F4F6] flex items-center justify-center`}>
          <svg viewBox="0 0 64 64" className="w-full h-full">
            <rect width="64" height="64" fill="#EAECEF" />
            <path d="M0 44 L64 16 L64 30 L0 58 Z" fill="#FBBF24" />
            <path d="M22 0 L38 64 L26 64 L10 0 Z" fill="#FFFFFF" />
            <path d="M0 18 Q30 14 64 46 L64 64 L0 64 Z" fill="#86EFAC" fillOpacity="0.82" />
            <path d="M40 0 L64 0 L64 24 Q48 22 40 0 Z" fill="#60A5FA" fillOpacity="0.88" />
            <path d="M0 38 L64 10" stroke="#F59E0B" strokeWidth="6" />
            <circle cx="32" cy="30" r="11" fill="#2563EB" stroke="#FFFFFF" strokeWidth="3" />
            <path d="M32 23l5.5 11.5L32 32l-5.5 2.5L32 23z" fill="#FFFFFF" />
          </svg>
        </div>
      );

    case 'store':
      return (
        <div
          className={`${frameClass} bg-gradient-to-b from-[#2BB5FF] via-[#0B84FE] to-[#0055D4] flex items-center justify-center`}
        >
          <svg viewBox="0 0 64 64" className="w-[68%] h-[68%]">
            <path
              d="M32 13L18 44M32 13l14 31M14 37h36"
              stroke="#FFFFFF"
              strokeWidth="5.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </svg>
        </div>
      );

    case 'identity':
      return (
        <div
          className={`${frameClass} bg-gradient-to-b from-[#1E293B] via-[#0F172A] to-[#020617] flex items-center justify-center`}
        >
          <svg viewBox="0 0 64 64" className="w-[74%] h-[74%]">
            <rect
              x="7"
              y="14"
              width="50"
              height="36"
              rx="6"
              fill="#1E293B"
              stroke="#38BDF8"
              strokeWidth="2.5"
            />
            <rect x="12" y="21" width="13" height="16" rx="3" fill="#38BDF8" fillOpacity="0.25" />
            <circle cx="18.5" cy="26.5" r="3.2" fill="#BAE6FD" />
            <path d="M13.5 35c0-2.8 2.2-4.5 5-4.5s5 1.7 5 4.5" fill="#BAE6FD" />
            <rect x="29" y="22" width="21" height="3.2" rx="1.5" fill="#F8FAFC" />
            <rect x="29" y="29" width="16" height="2.8" rx="1.4" fill="#94A3B8" />
            <rect x="29" y="35" width="12" height="2.8" rx="1.4" fill="#FBBF24" />
          </svg>
        </div>
      );

    case 'settings':
      return (
        <div
          className={`${frameClass} bg-gradient-to-b from-[#A1A1AA] via-[#71717A] to-[#3F3F46] flex items-center justify-center`}
        >
          <svg viewBox="0 0 64 64" className="w-[74%] h-[74%]">
            <circle cx="32" cy="32" r="20" fill="#27272A" stroke="#E4E4E7" strokeWidth="2.5" strokeDasharray="5 3.6" />
            <circle cx="32" cy="32" r="13.5" fill="#D4D4D8" />
            <circle cx="32" cy="32" r="7.5" fill="#3F3F46" />
            <circle cx="32" cy="32" r="3.2" fill="#F4F4F5" />
          </svg>
        </div>
      );

    case 'taghreeda':
      return (
        <div
          className={`${frameClass} bg-gradient-to-b from-[#38BDF8] via-[#0EA5E9] to-[#0284C7] flex items-center justify-center`}
        >
          <svg viewBox="0 0 64 64" className="w-[66%] h-[66%] drop-shadow-sm">
            <path
              d="M52 20.5c-1.5.7-3.1 1.1-4.8 1.3 1.7-1 3-2.7 3.7-4.6-1.6 1-3.4 1.7-5.3 2-1.5-1.6-3.7-2.7-6.1-2.7-4.6 0-8.4 3.8-8.4 8.4 0 .7.1 1.3.2 1.9-7-.3-13.2-3.7-17.3-8.8-.7 1.2-1.1 2.7-1.1 4.2 0 2.9 1.5 5.5 3.7 7-1.4 0-2.7-.4-3.8-1v.1c0 4.1 2.9 7.5 6.7 8.3-.7.2-1.4.3-2.2.3-.5 0-1.1-.1-1.6-.2 1.1 3.3 4.2 5.8 7.8 5.9-2.9 2.2-6.5 3.6-10.4 3.6-.7 0-1.3 0-2-.1 3.7 2.4 8.1 3.8 12.9 3.8 15.4 0 23.9-12.8 23.9-23.9v-1.1c1.6-1.2 3.1-2.6 4.2-4.3z"
              fill="#FFFFFF"
            />
          </svg>
        </div>
      );

    case 'tikbook':
      return (
        <div
          className={`${frameClass} bg-gradient-to-b from-[#18181B] via-[#09090B] to-[#000000] flex items-center justify-center`}
        >
          <svg viewBox="0 0 64 64" className="w-[66%] h-[66%]">
            <path
              d="M39 14v24.5a9.5 9.5 0 1 1-9.5-9.5c.9 0 1.8.1 2.6.4v6.2a3.7 3.7 0 1 0 2.2 3.4V14h4.7c.7 4.9 4.5 8.8 9.4 9.5v5.8c-3.7-.3-7-1.7-9.4-3.9z"
              fill="#22D3EE"
              transform="translate(-1.5,-1)"
            />
            <path
              d="M39 14v24.5a9.5 9.5 0 1 1-9.5-9.5c.9 0 1.8.1 2.6.4v6.2a3.7 3.7 0 1 0 2.2 3.4V14h4.7c.7 4.9 4.5 8.8 9.4 9.5v5.8c-3.7-.3-7-1.7-9.4-3.9z"
              fill="#F43F5E"
              transform="translate(1.5,1)"
            />
            <path
              d="M39 14v24.5a9.5 9.5 0 1 1-9.5-9.5c.9 0 1.8.1 2.6.4v6.2a3.7 3.7 0 1 0 2.2 3.4V14h4.7c.7 4.9 4.5 8.8 9.4 9.5v5.8c-3.7-.3-7-1.7-9.4-3.9z"
              fill="#FFFFFF"
            />
          </svg>
        </div>
      );

    case 'mdt':
      return (
        <div
          className={`${frameClass} bg-gradient-to-b from-[#1D4ED8] via-[#1E3A8A] to-[#0F172A] flex items-center justify-center`}
        >
          <svg viewBox="0 0 64 64" className="w-[70%] h-[70%]">
            <path
              d="M32 9L14 16v14c0 12.2 7.7 21.8 18 25 10.3-3.2 18-12.8 18-25V16L32 9z"
              fill="#0F172A"
              stroke="#FBBF24"
              strokeWidth="2.8"
            />
            <path
              d="M32 19l3.2 6.6 7.3 1-5.3 5.1 1.3 7.2-6.5-3.4-6.5 3.4 1.3-7.2-5.3-5.1 7.3-1L32 19z"
              fill="#FBBF24"
            />
          </svg>
        </div>
      );

    case 'gang_tablet':
      return (
        <div
          className={`${frameClass} bg-gradient-to-b from-[#2E1065] via-[#18181B] to-[#09090B] flex items-center justify-center`}
        >
          <svg viewBox="0 0 64 64" className="w-[70%] h-[70%]">
            <circle cx="32" cy="30" r="17" fill="#18181B" stroke="#A855F7" strokeWidth="2.5" />
            <path
              d="M21 29c0-6 4.9-11 11-11s11 5 11 11v4c0 3-2 6-5 7v4H26v-4c-3-1-5-4-5-7v-4z"
              fill="#F4F4F5"
            />
            <circle cx="27" cy="29.5" r="2.6" fill="#18181B" />
            <circle cx="37" cy="29.5" r="2.6" fill="#18181B" />
            <path d="M29 37h6" stroke="#A855F7" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        </div>
      );

    case 'gang_supervisor':
      return (
        <div
          className={`${frameClass} bg-gradient-to-b from-[#991B1B] via-[#450A0A] to-[#09090B] flex items-center justify-center`}
        >
          <svg viewBox="0 0 64 64" className="w-[70%] h-[70%]">
            <path
              d="M14 42l5-19 13 9 13-9 5 19H14z"
              fill="#FBBF24"
              stroke="#FEF08A"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <rect x="14" y="45" width="36" height="5" rx="2.5" fill="#FDE68A" />
          </svg>
        </div>
      );

    case 'ministry_bulletins':
      return (
        <div
          className={`${frameClass} bg-gradient-to-b from-[#38BDF8] via-[#0284C7] to-[#0F172A] flex items-center justify-center`}
        >
          <svg viewBox="0 0 64 64" className="w-[70%] h-[70%]">
            <path
              d="M16 34v-8l24-11v30L16 34z"
              fill="#FFFFFF"
              stroke="#E0F2FE"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <rect x="11" y="25" width="7" height="10" rx="2" fill="#FBBF24" />
            <path d="M19 36l4 12h6l-3.5-11" fill="#BAE6FD" />
            <path d="M46 23c3 2.5 4.5 5 4.5 7.5S49 35.5 46 38" stroke="#FEF08A" strokeWidth="3" strokeLinecap="round" fill="none" />
          </svg>
        </div>
      );

    case 'admin_app':
      return (
        <div
          className={`${frameClass} bg-gradient-to-b from-[#4F46E5] via-[#312E81] to-[#090D16] flex items-center justify-center`}
        >
          <svg viewBox="0 0 64 64" className="w-[72%] h-[72%]">
            <defs>
              <linearGradient id="iosAdminCrown" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FDE68A" />
                <stop offset="100%" stopColor="#F59E0B" />
              </linearGradient>
            </defs>
            <path
              d="M32 8L12 16.5V31c0 12.8 8.6 22.8 20 25.5 11.4-2.7 20-12.7 20-25.5V16.5L32 8z"
              fill="#0F172A"
              stroke="#A5B4FC"
              strokeWidth="2.4"
            />
            <path
              d="M21 38l3-13 8 6.5L40 25l3 13H21z"
              fill="url(#iosAdminCrown)"
            />
            <rect x="21" y="40.5" width="22" height="3.5" rx="1.7" fill="#FDE68A" />
          </svg>
        </div>
      );

    case 'investments':
      return (
        <div
          className={`${frameClass} bg-gradient-to-b from-[#064E3B] via-[#062822] to-[#040D12] flex items-center justify-center`}
        >
          <svg viewBox="0 0 64 64" className="w-[74%] h-[74%]">
            <defs>
              <linearGradient id="iosInvestLine" x1="0" y1="1" x2="1" y2="0">
                <stop offset="0%" stopColor="#34D399" />
                <stop offset="65%" stopColor="#10B981" />
                <stop offset="100%" stopColor="#FDE047" />
              </linearGradient>
              <linearGradient id="iosInvestArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10B981" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
              </linearGradient>
            </defs>
            {/* Subtle chart grid */}
            <line x1="10" y1="22" x2="54" y2="22" stroke="#FFFFFF" strokeOpacity="0.1" strokeWidth="1" />
            <line x1="10" y1="34" x2="54" y2="34" stroke="#FFFFFF" strokeOpacity="0.1" strokeWidth="1" />
            <line x1="10" y1="46" x2="54" y2="46" stroke="#FFFFFF" strokeOpacity="0.1" strokeWidth="1" />
            {/* Candlestick bars */}
            <rect x="14" y="34" width="4" height="11" rx="1.5" fill="#F43F5E" fillOpacity="0.9" />
            <rect x="24" y="27" width="4" height="14" rx="1.5" fill="#34D399" />
            <rect x="34" y="30" width="4" height="10" rx="1.5" fill="#F43F5E" fillOpacity="0.85" />
            <rect x="44" y="16" width="4" height="20" rx="1.5" fill="#34D399" />
            {/* Gradient trend area & line */}
            <path
              d="M12 43 L23 32 L33 36 L47 17 L52 20 L52 50 L12 50 Z"
              fill="url(#iosInvestArea)"
            />
            <path
              d="M12 43 L23 32 L33 36 L47 17 L52 20"
              fill="none"
              stroke="url(#iosInvestLine)"
              strokeWidth="3.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="47" cy="17" r="3.2" fill="#FEF08A" />
          </svg>
        </div>
      );

    case 'market':
      return (
        <div
          className={`${frameClass} bg-gradient-to-b from-[#FB923C] via-[#EA580C] to-[#7C2D12] flex items-center justify-center`}
        >
          <svg viewBox="0 0 64 64" className="w-[72%] h-[72%]">
            <defs>
              <linearGradient id="iosMarketBag" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="100%" stopColor="#FFEDD5" />
              </linearGradient>
            </defs>
            {/* Bag handle */}
            <path
              d="M23 24v-4a9 9 0 0 1 18 0v4"
              fill="none"
              stroke="#FEF08A"
              strokeWidth="3.6"
              strokeLinecap="round"
            />
            {/* Bag body */}
            <path
              d="M15 24h34l-3 26a4 4 0 0 1-4 3.5H22a4 4 0 0 1-4-3.5L15 24z"
              fill="url(#iosMarketBag)"
            />
            {/* Auction gavel emblem */}
            <g transform="translate(32 38) rotate(-32)">
              <rect x="-8" y="-5" width="16" height="6" rx="2" fill="#C2410C" />
              <rect x="-2" y="1" width="4" height="12" rx="1.8" fill="#7C2D12" />
            </g>
            <circle cx="47" cy="24" r="6" fill="#FACC15" stroke="#7C2D12" strokeWidth="1.5" />
            <text x="47" y="27.5" textAnchor="middle" fontSize="8" fontWeight="900" fill="#7C2D12">
              $
            </text>
          </svg>
        </div>
      );

    case 'bills':
      return (
        <div
          className={`${frameClass} bg-gradient-to-b from-[#38BDF8] via-[#2563EB] to-[#1E3A8A] flex items-center justify-center`}
        >
          <svg viewBox="0 0 64 64" className="w-[72%] h-[72%]">
            {/* Crisp serrated receipt */}
            <path
              d="M16 12h32v40l-4-3-4 3-4-3-4 3-4-3-4 3-4-3-4 3V12z"
              fill="#FFFFFF"
            />
            <rect x="21" y="19" width="22" height="3.5" rx="1.75" fill="#1D4ED8" />
            <rect x="21" y="26.5" width="15" height="3" rx="1.5" fill="#93C5FD" />
            <rect x="21" y="33" width="18" height="3" rx="1.5" fill="#93C5FD" />
            {/* Payment badge */}
            <circle cx="43" cy="41" r="9.5" fill="#10B981" stroke="#FFFFFF" strokeWidth="2.2" />
            <path
              d="M39 41l2.8 2.8 5.2-5.4"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      );

    case 'jobs_center':
      return (
        <div
          className={`${frameClass} bg-gradient-to-b from-[#818CF8] via-[#4F46E5] to-[#1E1B4B] flex items-center justify-center`}
        >
          <svg viewBox="0 0 64 64" className="w-[72%] h-[72%]">
            {/* Briefcase handle */}
            <path
              d="M24 21v-3a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v3"
              fill="none"
              stroke="#E0E7FF"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            {/* Briefcase main body */}
            <rect x="11" y="21" width="42" height="29" rx="6" fill="#FFFFFF" />
            {/* Briefcase top flap */}
            <path
              d="M11 27a6 6 0 0 1 6-6h30a6 6 0 0 1 6 6v5H11v-5z"
              fill="#C7D2FE"
            />
            {/* Clasp */}
            <rect x="28" y="29" width="8" height="6" rx="2" fill="#4338CA" />
            {/* Discord-style chat pin badge */}
            <circle cx="46" cy="44" r="9" fill="#5865F2" stroke="#FFFFFF" strokeWidth="2.2" />
            <circle cx="43.2" cy="44" r="1.6" fill="#FFFFFF" />
            <circle cx="48.8" cy="44" r="1.6" fill="#FFFFFF" />
          </svg>
        </div>
      );

    case 'rides':
      return (
        <div
          className={`${frameClass} bg-gradient-to-b from-[#FDE047] via-[#FACC15] to-[#CA8A04] flex items-center justify-center`}
        >
          <svg viewBox="0 0 64 64" className="w-[74%] h-[74%]">
            {/* Roof TAXI sign */}
            <rect x="24" y="12" width="16" height="6.5" rx="2.5" fill="#18181B" />
            <rect x="26.5" y="13.8" width="11" height="2.8" rx="1" fill="#FDE047" />
            {/* Windshield & cabin */}
            <path
              d="M18 29l4-10.5a3 3 0 0 1 2.8-2h14.4a3 3 0 0 1 2.8 2L46 29H18z"
              fill="#1E293B"
            />
            {/* Car chassis */}
            <rect x="11" y="28" width="42" height="17" rx="5.5" fill="#18181B" />
            {/* Headlights */}
            <circle cx="18" cy="36.5" r="3.4" fill="#FEF08A" />
            <circle cx="46" cy="36.5" r="3.4" fill="#FEF08A" />
            {/* Checkered taxi stripe */}
            <rect x="24" y="34" width="4" height="4" fill="#FACC15" />
            <rect x="28" y="38" width="4" height="4" fill="#FACC15" />
            <rect x="32" y="34" width="4" height="4" fill="#FACC15" />
            <rect x="36" y="38" width="4" height="4" fill="#FACC15" />
            {/* Wheels */}
            <rect x="14" y="44" width="8" height="6" rx="2.5" fill="#09090B" />
            <rect x="42" y="44" width="8" height="6" rx="2.5" fill="#09090B" />
          </svg>
        </div>
      );

    case 'taxi_driver':
      return (
        <div
          className={`${frameClass} bg-gradient-to-b from-[#1E293B] via-[#0F172A] to-[#020617] flex items-center justify-center`}
        >
          <svg viewBox="0 0 64 64" className="w-[74%] h-[74%]">
            {/* Top TAXI Captain Crown Badge */}
            <rect x="20" y="9" width="24" height="8" rx="3" fill="#FACC15" />
            <rect x="24" y="11.5" width="4" height="3" rx="0.8" fill="#0F172A" />
            <rect x="30" y="11.5" width="4" height="3" rx="0.8" fill="#0F172A" />
            <rect x="36" y="11.5" width="4" height="3" rx="0.8" fill="#0F172A" />
            {/* Steering Wheel Outer Rim */}
            <circle
              cx="32"
              cy="37"
              r="17"
              fill="none"
              stroke="#FACC15"
              strokeWidth="4.5"
            />
            {/* Spokes */}
            <path
              d="M16 35h32M32 37v17"
              stroke="#E2E8F0"
              strokeWidth="3.8"
              strokeLinecap="round"
            />
            {/* Center Hub */}
            <circle cx="32" cy="37" r="6" fill="#FACC15" stroke="#0F172A" strokeWidth="2.2" />
            <circle cx="32" cy="37" r="2" fill="#0F172A" />
          </svg>
        </div>
      );

    case 'notes':
      return (
        <div
          className={`${frameClass} bg-[#FFFFFF] flex flex-col overflow-hidden`}
        >
          {/* Classic iOS Apple Notes Yellow Header Bar */}
          <div className="w-full h-[28%] bg-gradient-to-b from-[#FCD34D] via-[#FBBF24] to-[#F59E0B] border-b border-amber-500/40 relative">
            <div className="absolute inset-x-0 bottom-0 h-[1.5px] bg-amber-700/20" />
          </div>
          {/* Crisp Lined Paper Body */}
          <div className="flex-1 w-full bg-[#FFFBEB] px-2 py-1.5 flex flex-col justify-evenly">
            <div className="h-[1.5px] w-full bg-slate-300/75 rounded-full" />
            <div className="h-[1.5px] w-[86%] bg-slate-300/75 rounded-full" />
            <div className="h-[1.5px] w-full bg-slate-300/75 rounded-full" />
            <div className="h-[1.5px] w-[72%] bg-slate-300/75 rounded-full" />
          </div>
        </div>
      );

    case 'dark_chat':
      return (
        <div
          className={`${frameClass} bg-[#020603] border border-[#22c55e]/60 flex items-center justify-center`}
        >
          <svg viewBox="0 0 64 64" className="w-[78%] h-[78%]">
            <rect x="6" y="6" width="52" height="52" fill="#030D05" stroke="#22C55E" strokeWidth="2.4" />
            {/* Pixel corner blocks */}
            <rect x="6" y="6" width="5" height="5" fill="#4ADE80" />
            <rect x="53" y="6" width="5" height="5" fill="#4ADE80" />
            <rect x="6" y="53" width="5" height="5" fill="#4ADE80" />
            <rect x="53" y="53" width="5" height="5" fill="#4ADE80" />
            {/* Pixel encrypted chat frame */}
            <path
              d="M15 17h34v22H29l-8 8v-8h-6V17z"
              fill="#051A09"
              stroke="#4ADE80"
              strokeWidth="2.8"
              strokeLinejoin="miter"
            />
            {/* Terminal prompt glyph [>_] */}
            <path
              d="M22 24l5 4-5 4"
              fill="none"
              stroke="#4ADE80"
              strokeWidth="2.8"
              strokeLinecap="square"
              strokeLinejoin="miter"
            />
            <rect x="30" y="30" width="11" height="3" fill="#86EFAC" />
          </svg>
        </div>
      );

    default:
      return null;
  }
};


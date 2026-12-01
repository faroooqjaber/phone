import React from 'react';
import {
  Clapperboard,
  Feather,
  IdCard,
  Landmark,
  LogOut,
  MessageSquare,
  Settings,
  Settings2,
  Siren,
  Store,
} from 'lucide-react';
import {
  Citizen,
  InstallableAppId,
  PhoneAppId,
  PhoneSession,
  PhoneWallpaperId,
  UserAccount,
} from '../../types/mdt';
import { formatCurrency, getCitizenFullName } from '../../utils/mdtHelpers';
import { getWallpaperClass } from '../../utils/phoneThemes';
import { AvatarBadge } from './AvatarBadge';
import { CityEmblem } from '../CityEmblem';

interface PhoneHomeScreenProps {
  cityName: string;
  session: Exclude<PhoneSession, null>;
  citizen: Citizen | null;
  adminAccount: UserAccount | null;
  avatarUrl?: string;
  wallpaperId?: PhoneWallpaperId;
  installedApps: InstallableAppId[];
  mdtInstalled: boolean;
  openReportsCount: number;
  onOpenApp: (app: PhoneAppId) => void;
  onOpenMdtTablet: () => void;
  onLogout: () => void;
}

export const PhoneHomeScreen: React.FC<PhoneHomeScreenProps> = ({
  cityName,
  session,
  citizen,
  adminAccount,
  avatarUrl,
  wallpaperId,
  installedApps,
  mdtInstalled,
  openReportsCount,
  onOpenApp,
  onOpenMdtTablet,
  onLogout,
}) => {
  const isAdminSession = session.kind === 'admin';
  const displayName = isAdminSession
    ? adminAccount?.fullName ?? 'المسؤول العام'
    : getCitizenFullName(citizen);

  const hasTaghreeda = isAdminSession || installedApps.includes('taghreeda');
  const hasTikbook = isAdminSession || installedApps.includes('tikbook');
  const hasMdt = isAdminSession || mdtInstalled || installedApps.includes('mdt');

  const apps: {
    id: PhoneAppId | 'mdt';
    label: string;
    subtitle: string;
    icon: React.ReactNode;
    gradient: string;
    badge?: number;
    visible: boolean;
    onClick: () => void;
  }[] = [
    {
      id: 'bank',
      label: 'البنك',
      subtitle: 'التحويل والرصيد',
      icon: <Landmark className="w-7 h-7 text-white" />,
      gradient: 'from-emerald-500 to-teal-700',
      visible: true,
      onClick: () => onOpenApp('bank'),
    },
    {
      id: 'messages',
      label: 'المحادثات',
      subtitle: 'الرسائل الفورية',
      icon: <MessageSquare className="w-7 h-7 text-white" />,
      gradient: 'from-sky-500 to-blue-700',
      visible: !isAdminSession || Boolean(citizen),
      onClick: () => onOpenApp('messages'),
    },
    {
      id: 'reports',
      label: 'الطوارئ 911',
      subtitle: 'الشرطة والصحة',
      icon: <Siren className="w-7 h-7 text-white" />,
      gradient: 'from-rose-500 to-red-700',
      badge: openReportsCount > 0 ? openReportsCount : undefined,
      visible: true,
      onClick: () => onOpenApp('reports'),
    },
    {
      id: 'store',
      label: 'المتجر',
      subtitle: 'تطبيقات المدينة',
      icon: <Store className="w-7 h-7 text-white" />,
      gradient: 'from-indigo-500 to-violet-700',
      visible: true,
      onClick: () => onOpenApp('store'),
    },
    {
      id: 'identity',
      label: 'الهوية الرقمية',
      subtitle: 'الملف والتقارير',
      icon: <IdCard className="w-7 h-7 text-white" />,
      gradient: 'from-amber-500 to-orange-700',
      visible: !isAdminSession || Boolean(citizen),
      onClick: () => onOpenApp('identity'),
    },
    {
      id: 'settings',
      label: 'الإعدادات',
      subtitle: 'الخلفيات والصورة',
      icon: <Settings className="w-7 h-7 text-white" />,
      gradient: 'from-slate-600 to-slate-800',
      visible: true,
      onClick: () => onOpenApp('settings'),
    },
    {
      id: 'taghreeda',
      label: 'تغريدة',
      subtitle: 'تدوين وتواصل',
      icon: <Feather className="w-7 h-7 text-white" />,
      gradient: 'from-sky-400 to-blue-600',
      visible: hasTaghreeda,
      onClick: () => onOpenApp('taghreeda'),
    },
    {
      id: 'tikbook',
      label: 'التيك بوك',
      subtitle: 'مقاطع قصيرة',
      icon: <Clapperboard className="w-7 h-7 text-white" />,
      gradient: 'from-pink-600 via-rose-600 to-purple-700',
      visible: hasTikbook,
      onClick: () => onOpenApp('tikbook'),
    },
    {
      id: 'mdt',
      label: 'MDT',
      subtitle: 'النظام الحكومي',
      icon: (
        <div className="relative flex items-center justify-center">
          <CityEmblem variant="mdt" size={46} />
          {isAdminSession && (
            <span
              className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-violet-600 border border-[#0B0F19] flex items-center justify-center"
              title="صلاحية Admin"
            >
              <Settings2 className="w-2 h-2 text-white" />
            </span>
          )}
        </div>
      ),
      gradient: isAdminSession
        ? 'from-[#1e1b4b] via-[#0f172a] to-[#090d16] ring-1 ring-amber-400/35'
        : 'from-[#1e293b] via-[#0f172a] to-[#060b16] ring-1 ring-amber-400/30',
      visible: hasMdt,
      onClick: onOpenMdtTablet,
    },
  ];

  return (
    <div
      className={`flex-1 flex flex-col overflow-y-auto px-4 py-5 space-y-6 ${getWallpaperClass(
        wallpaperId
      )}`}
    >
      {/* Top Citizen / Admin Summary Widget */}
      <div className="p-4 rounded-2xl bg-[#111827]/85 backdrop-blur-md border border-white/10 shadow-lg space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <AvatarBadge
              avatarUrl={avatarUrl}
              name={displayName}
              sizeClass="w-11 h-11"
              textClass="text-xs"
            />
            <div className="min-w-0">
              <p className="text-[11px] text-slate-400 truncate">{cityName}</p>
              <h2 className="text-sm font-bold text-white truncate mt-0.5">{displayName}</h2>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {isAdminSession ? (
              <span className="px-2.5 py-0.5 rounded-md bg-violet-500/15 border border-violet-500/40 text-[11px] font-bold text-violet-300">
                Admin
              </span>
            ) : (
              citizen && (
                <span className="px-2.5 py-0.5 rounded-md bg-blue-500/15 border border-blue-500/30 text-xs font-mono-tabular font-bold text-blue-300">
                  #{citizen.nationalId}
                </span>
              )
            )}
            <button
              type="button"
              onClick={onLogout}
              className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 border border-slate-700/80 text-slate-300 hover:text-white transition-colors"
              title="قفل الهاتف"
              aria-label="قفل الهاتف"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {citizen && !isAdminSession && (
          <div className="pt-2.5 border-t border-slate-800/80 flex items-center justify-between text-xs">
            <span className="text-slate-400">الرصيد البنكي</span>
            <span className="font-mono-tabular text-base font-bold text-emerald-400">
              {formatCurrency(citizen.balance ?? 0)}
            </span>
          </div>
        )}

        {isAdminSession && (
          <button
            type="button"
            onClick={onOpenMdtTablet}
            className="w-full min-h-[42px] rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white transition-colors flex items-center justify-center gap-2"
          >
            <Settings2 className="w-4 h-4" />
            <span>فتح التابلت الحكومي (لوحة Admin)</span>
          </button>
        )}
      </div>

      {/* App Icons Grid */}
      <div className="grid grid-cols-3 gap-x-3.5 gap-y-5 px-1">
        {apps
          .filter((app) => app.visible)
          .map((app) => (
            <button
              key={app.id}
              type="button"
              onClick={app.onClick}
              className="flex flex-col items-center gap-1.5 group focus:outline-none"
            >
              <div className="relative">
                <div
                  className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${app.gradient} flex items-center justify-center shadow-lg border border-white/15 group-hover:scale-105 group-active:scale-95 transition-transform`}
                >
                  {app.icon}
                </div>
                {app.badge !== undefined && (
                  <span className="absolute -top-1.5 -left-1.5 min-w-[20px] h-5 px-1 rounded-full bg-red-600 border-2 border-[#0B0F19] text-[10px] font-mono-tabular font-bold text-white flex items-center justify-center">
                    {app.badge}
                  </span>
                )}
              </div>
              <span className="text-xs font-bold text-white leading-tight text-center drop-shadow">
                {app.label}
              </span>
              <span className="text-[10px] text-slate-300/90 leading-tight text-center">
                {app.subtitle}
              </span>
            </button>
          ))}
      </div>

      {!isAdminSession && (!hasTaghreeda || !hasTikbook || !hasMdt) && (
        <div className="p-3 rounded-xl bg-[#111827]/80 backdrop-blur-sm border border-white/10 text-[11px] text-slate-300 text-center leading-relaxed">
          لتحميل تطبيقات <strong className="text-white">تغريدة</strong> و
          <strong className="text-white">التيك بوك</strong> ونظام <strong className="text-white">MDT</strong> تفضل بزيارة{' '}
          <button
            type="button"
            onClick={() => onOpenApp('store')}
            className="text-indigo-300 font-bold hover:underline"
          >
            المتجر
          </button>
          .
        </div>
      )}
    </div>
  );
};

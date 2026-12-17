import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Minus,
  Pencil,
  Settings,
  Wallet,
} from 'lucide-react';
import {
  Citizen,
  GangSupervisor,
  InstallableAppId,
  PhoneAppId,
  PhoneLanguage,
  PhoneSession,
  PhoneThemeMode,
  PhoneWallpaperId,
  UserAccount,
} from '../../types/mdt';
import { formatCurrency, getCitizenFullName } from '../../utils/mdtHelpers';
import { getPhoneCopy } from '../../utils/phoneI18n';
import { getWallpaperClass, getWallpaperImageUrl } from '../../utils/phoneThemes';
import { AvatarBadge } from './AvatarBadge';
import { IosAppIcon } from './IosAppIcons';

interface PhoneHomeScreenProps {
  cityName: string;
  session: Exclude<PhoneSession, null>;
  citizen: Citizen | null;
  adminAccount: UserAccount | null;
  avatarUrl?: string;
  wallpaperId?: PhoneWallpaperId;
  theme?: PhoneThemeMode;
  language?: PhoneLanguage;
  installedApps: InstallableAppId[];
  mdtInstalled: boolean;
  openReportsCount: number;
  unreadMessagesCount?: number;
  unpaidBillsCount?: number;
  activeRidesCount?: number;
  activeDriverRidesCount?: number;
  activeGangSupervisor?: GangSupervisor | null;
  assignedSupervisorGangsCount?: number;
  onOpenApp: (app: PhoneAppId) => void;
  onOpenMdtTablet: () => void;
  onOpenGangSupervisorPortal?: () => void;
  onUninstallApp?: (appId: InstallableAppId) => void;
  onLogout: () => void;
}

const APPS_PER_PAGE = 16; // 4x4 true iPhone grid above Dock
const REMOVABLE_IDS = new Set<InstallableAppId>([
  'taghreeda',
  'tikbook',
  'mdt',
  'gang_tablet',
  'investments',
  'market',
  'bills',
  'jobs_center',
  'rides',
  'taxi_driver',
  'notes',
]);

export const PhoneHomeScreen: React.FC<PhoneHomeScreenProps> = ({
  cityName,
  session,
  citizen,
  adminAccount,
  avatarUrl,
  wallpaperId,
  theme = 'dark',
  language = 'ar',
  installedApps,
  mdtInstalled,
  openReportsCount,
  unreadMessagesCount = 0,
  unpaidBillsCount = 0,
  activeRidesCount = 0,
  activeDriverRidesCount = 0,
  activeGangSupervisor,
  assignedSupervisorGangsCount = 0,
  onOpenApp,
  onOpenMdtTablet,
  onOpenGangSupervisorPortal,
  onUninstallApp,
  onLogout,
}) => {
  const copy = getPhoneCopy(language);
  const isAdminSession = session.kind === 'admin';
  const isDark = theme === 'dark';
  const displayName = isAdminSession
    ? adminAccount?.fullName ?? (language === 'en' ? 'System Admin' : 'المسؤول العام')
    : getCitizenFullName(citizen);

  const wallpaperImg = getWallpaperImageUrl(wallpaperId);

  const hasTaghreeda = isAdminSession || installedApps.includes('taghreeda');
  const hasTikbook = isAdminSession || installedApps.includes('tikbook');
  const hasMdt = !isAdminSession && (mdtInstalled || installedApps.includes('mdt'));
  const hasGangTablet = isAdminSession || installedApps.includes('gang_tablet');
  const hasInvestments = isAdminSession || installedApps.includes('investments');
  const hasMarket = isAdminSession || installedApps.includes('market');
  const hasBills = isAdminSession || installedApps.includes('bills');
  const hasJobsCenter = isAdminSession || installedApps.includes('jobs_center');
  const hasRides = isAdminSession || installedApps.includes('rides');
  const hasTaxiDriver = isAdminSession || installedApps.includes('taxi_driver');
  const hasNotes = isAdminSession || installedApps.includes('notes');
  const isActiveGangSupervisor = Boolean(
    !isAdminSession && activeGangSupervisor?.active && onOpenGangSupervisorPortal
  );

  const [editMode, setEditMode] = useState(false);
  const [confirmRemoveApp, setConfirmRemoveApp] = useState<{
    id: InstallableAppId;
    label: string;
  } | null>(null);
  const longPressTimerRef = useRef<number | null>(null);

  const gridApps = useMemo(() => {
    const list: {
      id: PhoneAppId | 'mdt' | 'gang_supervisor';
      installableId?: InstallableAppId;
      label: string;
      badge?: number;
      visible: boolean;
      onClick: () => void;
    }[] = [
      {
        id: 'admin_app',
        label: copy.appNames.admin_app,
        visible: isAdminSession,
        onClick: () => onOpenApp('admin_app'),
      },
      {
        id: 'reports',
        label: copy.appNames.reports,
        badge: openReportsCount > 0 ? openReportsCount : undefined,
        visible: true,
        onClick: () => onOpenApp('reports'),
      },
      {
        id: 'identity',
        label: copy.appNames.identity,
        visible: !isAdminSession || Boolean(citizen),
        onClick: () => onOpenApp('identity'),
      },
      {
        id: 'store',
        label: copy.appNames.store,
        visible: true,
        onClick: () => onOpenApp('store'),
      },
      {
        id: 'dark_chat',
        label: copy.appNames.dark_chat,
        visible: true,
        onClick: () => onOpenApp('dark_chat'),
      },
      {
        id: 'taghreeda',
        installableId: 'taghreeda',
        label: copy.appNames.taghreeda,
        visible: hasTaghreeda,
        onClick: () => onOpenApp('taghreeda'),
      },
      {
        id: 'tikbook',
        installableId: 'tikbook',
        label: copy.appNames.tikbook,
        visible: hasTikbook,
        onClick: () => onOpenApp('tikbook'),
      },
      {
        id: 'mdt',
        installableId: 'mdt',
        label: copy.appNames.mdt,
        visible: hasMdt,
        onClick: onOpenMdtTablet,
      },
      {
        id: 'gang_tablet',
        installableId: 'gang_tablet',
        label: copy.appNames.gang_tablet,
        visible: hasGangTablet,
        onClick: () => onOpenApp('gang_tablet'),
      },
      {
        id: 'investments',
        installableId: 'investments',
        label: copy.appNames.investments,
        visible: hasInvestments,
        onClick: () => onOpenApp('investments'),
      },
      {
        id: 'market',
        installableId: 'market',
        label: copy.appNames.market,
        visible: hasMarket,
        onClick: () => onOpenApp('market'),
      },
      {
        id: 'bills',
        installableId: 'bills',
        label: copy.appNames.bills,
        badge: unpaidBillsCount > 0 ? unpaidBillsCount : undefined,
        visible: hasBills,
        onClick: () => onOpenApp('bills'),
      },
      {
        id: 'jobs_center',
        installableId: 'jobs_center',
        label: copy.appNames.jobs_center,
        visible: hasJobsCenter,
        onClick: () => onOpenApp('jobs_center'),
      },
      {
        id: 'rides',
        installableId: 'rides',
        label: copy.appNames.rides,
        badge: activeRidesCount > 0 ? activeRidesCount : undefined,
        visible: hasRides,
        onClick: () => onOpenApp('rides'),
      },
      {
        id: 'taxi_driver',
        installableId: 'taxi_driver',
        label: copy.appNames.taxi_driver,
        badge: activeDriverRidesCount > 0 ? activeDriverRidesCount : undefined,
        visible: hasTaxiDriver,
        onClick: () => onOpenApp('taxi_driver'),
      },
      {
        id: 'notes',
        installableId: 'notes',
        label: copy.appNames.notes,
        visible: hasNotes,
        onClick: () => onOpenApp('notes'),
      },
      {
        id: 'gang_supervisor',
        label: copy.appNames.gang_supervisor,
        badge: assignedSupervisorGangsCount > 0 ? assignedSupervisorGangsCount : undefined,
        visible: isActiveGangSupervisor,
        onClick: () => onOpenGangSupervisorPortal?.(),
      },
    ];
    return list.filter((app) => app.visible);
  }, [
    activeDriverRidesCount,
    activeRidesCount,
    assignedSupervisorGangsCount,
    citizen,
    copy.appNames,
    hasBills,
    hasGangTablet,
    hasInvestments,
    hasJobsCenter,
    hasMarket,
    hasMdt,
    hasNotes,
    hasRides,
    hasTaxiDriver,
    hasTaghreeda,
    hasTikbook,
    isActiveGangSupervisor,
    isAdminSession,
    onOpenApp,
    onOpenGangSupervisorPortal,
    onOpenMdtTablet,
    openReportsCount,
    unpaidBillsCount,
  ]);

  // Fixed iOS Bottom Dock (4 core built-in apps)
  const dockApps = useMemo(() => {
    const list: {
      id: PhoneAppId;
      label: string;
      badge?: number;
      visible: boolean;
      onClick: () => void;
    }[] = [
      {
        id: 'bank',
        label: copy.appNames.bank,
        visible: true,
        onClick: () => onOpenApp('bank'),
      },
      {
        id: 'messages',
        label: copy.appNames.messages,
        badge: unreadMessagesCount > 0 ? unreadMessagesCount : undefined,
        visible: !isAdminSession || Boolean(citizen),
        onClick: () => onOpenApp('messages'),
      },
      {
        id: 'maps',
        label: copy.appNames.maps,
        visible: true,
        onClick: () => onOpenApp('maps'),
      },
      {
        id: 'settings',
        label: copy.appNames.settings,
        visible: true,
        onClick: () => onOpenApp('settings'),
      },
    ];
    return list.filter((a) => a.visible);
  }, [citizen, copy.appNames, isAdminSession, onOpenApp, unreadMessagesCount]);

  const pages = useMemo(() => {
    const chunked: typeof gridApps[] = [];
    for (let i = 0; i < gridApps.length; i += APPS_PER_PAGE) {
      chunked.push(gridApps.slice(i, i + APPS_PER_PAGE));
    }
    return chunked.length > 0 ? chunked : [[]];
  }, [gridApps]);

  const [currentPage, setCurrentPage] = useState(0);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const pointerStartRef = useRef<{ x: number; y: number; active: boolean; moved: boolean }>({
    x: 0,
    y: 0,
    active: false,
    moved: false,
  });

  useEffect(() => {
    if (currentPage >= pages.length) {
      setCurrentPage(Math.max(0, pages.length - 1));
    }
  }, [currentPage, pages.length]);

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
    };
  }, []);

  const clearLongPress = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const startLongPress = () => {
    if (isAdminSession || !onUninstallApp) return;
    clearLongPress();
    longPressTimerRef.current = window.setTimeout(() => {
      setEditMode(true);
    }, 550);
  };

  const goToPage = (nextPage: number) => {
    setCurrentPage(Math.max(0, Math.min(pages.length - 1, nextPage)));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pages.length <= 1) return;
    pointerStartRef.current = { x: e.clientX, y: e.clientY, active: true, moved: false };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointerStartRef.current.active || pages.length <= 1) return;
    const dx = e.clientX - pointerStartRef.current.x;
    const dy = e.clientY - pointerStartRef.current.y;
    if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
      clearLongPress();
      pointerStartRef.current.moved = true;
      setDragOffsetPx(Math.max(-140, Math.min(140, dx)));
    }
  };

  const handlePointerUp = () => {
    clearLongPress();
    if (!pointerStartRef.current.active) return;
    const finalDx = dragOffsetPx;
    pointerStartRef.current.active = false;
    setDragOffsetPx(0);
    if (finalDx <= -40 && currentPage < pages.length - 1) {
      goToPage(currentPage + 1);
    } else if (finalDx >= 40 && currentPage > 0) {
      goToPage(currentPage - 1);
    }
  };

  return (
    <div
      className={`flex-1 flex flex-col justify-between overflow-hidden px-3.5 pt-2.5 pb-2 relative ${getWallpaperClass(
        wallpaperId
      )}`}
    >
      {/* Photorealistic Full-Bleed Wallpaper */}
      {wallpaperImg && (
        <img
          src={wallpaperImg}
          alt=""
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none brightness-[0.82] contrast-[1.06] saturate-[1.06]"
        />
      )}
      <div className="absolute inset-0 pointer-events-none bg-black/22" />
      <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-black/50 via-black/20 to-black/68" />

      {/* Redesigned iOS Dark-Glass User Profile Card */}
      <div className="relative z-10 shrink-0">
        <div
          className={`px-3.5 py-2.5 rounded-[24px] backdrop-blur-2xl border shadow-xl ${
            isDark
              ? 'bg-[#0B0F19]/75 border-white/15 text-white'
              : 'bg-[#0B0F19]/75 border-white/15 text-white'
          }`}
        >
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <AvatarBadge
                avatarUrl={avatarUrl}
                name={displayName}
                sizeClass="w-10 h-10 ring-1 ring-white/15"
                textClass="text-xs"
              />
              <div className="min-w-0">
                <h2 className="text-[13px] font-extrabold text-white truncate leading-snug">
                  {displayName}
                </h2>
                {!isAdminSession && citizen ? (
                  <p className="text-[11px] font-mono-tabular font-semibold text-slate-300/80 truncate leading-tight mt-0.5">
                    #{citizen.nationalId}
                  </p>
                ) : (
                  <p className="text-[11px] font-semibold text-slate-300/80 truncate leading-tight mt-0.5">
                    {cityName}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {!isAdminSession && onUninstallApp && (
                <button
                  type="button"
                  onClick={() => setEditMode((v) => !v)}
                  className={`h-8 px-2.5 rounded-xl text-[10px] font-bold inline-flex items-center gap-1 transition-colors ${
                    editMode
                      ? 'bg-blue-500 text-white shadow'
                      : 'bg-white/10 text-white/90 hover:bg-white/20 border border-white/10'
                  }`}
                >
                  {editMode ? <Check className="w-3 h-3" /> : <Pencil className="w-2.5 h-2.5" />}
                  <span>{editMode ? copy.doneEdit : copy.editHome}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onOpenApp('settings')}
                className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-white/85 flex items-center justify-center transition-colors"
                title={copy.appNames.settings}
                aria-label={copy.appNames.settings}
              >
                <Settings className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={onLogout}
                className="w-8 h-8 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/25 text-rose-300 flex items-center justify-center transition-colors"
                title={copy.logout}
                aria-label={copy.logout}
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {citizen && !isAdminSession && (
            <button
              type="button"
              onClick={() => onOpenApp('bank')}
              className="w-full mt-2 pt-2 border-t border-white/10 flex items-center justify-between text-start group focus:outline-none"
            >
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-300/85 group-hover:text-white transition-colors">
                <Wallet className="w-3.5 h-3.5 text-emerald-400" />
                <span>{language === 'en' ? 'Bank Balance' : 'الرصيد البنكي'}</span>
              </span>
              <span className="text-[13px] font-mono-tabular font-black text-emerald-400 group-hover:text-emerald-300 transition-colors">
                {formatCurrency(citizen.balance ?? 0)}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Authentic 4-Column iPhone App Grid */}
      <div
        className="relative z-10 flex-1 min-h-0 flex flex-col justify-start pt-3 overflow-hidden select-none touch-pan-y"
        dir="ltr"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <div
          className="flex transition-transform duration-300 ease-out"
          style={{
            transform: `translateX(calc(-${currentPage * 100}% + ${dragOffsetPx}px))`,
          }}
        >
          {pages.map((pageApps, pageIdx) => (
            <div
              key={`home-page-${pageIdx}`}
              dir={language === 'ar' ? 'rtl' : 'ltr'}
              className="w-full shrink-0 grid grid-cols-4 gap-x-2.5 gap-y-4 px-1 content-start"
            >
              {pageApps.map((app) => {
                const removable =
                  !isAdminSession &&
                  app.installableId !== undefined &&
                  REMOVABLE_IDS.has(app.installableId) &&
                  Boolean(onUninstallApp);
                const isJiggling = editMode && removable;

                return (
                  <div
                    key={app.id}
                    className={`flex flex-col items-center gap-1.5 relative ${
                      isJiggling ? 'animate-ios-jiggle' : ''
                    }`}
                  >
                    <div className="relative">
                      <button
                        type="button"
                        onPointerDown={startLongPress}
                        onPointerUp={clearLongPress}
                        onPointerLeave={clearLongPress}
                        onClick={() => {
                          if (pointerStartRef.current.moved) return;
                          if (editMode) return;
                          app.onClick();
                        }}
                        className="group focus:outline-none active:scale-90 transition-transform"
                      >
                        <IosAppIcon appId={app.id} size="md" />
                      </button>

                      {/* Remove (-) Badge during iOS Edit Mode */}
                      {editMode && removable && app.installableId && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmRemoveApp({
                              id: app.installableId!,
                              label: app.label,
                            });
                          }}
                          className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-slate-200 hover:bg-rose-500 text-slate-900 hover:text-white border border-black/20 shadow-md flex items-center justify-center z-20 transition-colors"
                          aria-label={`Remove ${app.label}`}
                        >
                          <Minus className="w-3 h-3 stroke-[3]" />
                        </button>
                      )}

                      {/* iOS Red Badge */}
                      {!editMode && app.badge !== undefined && (
                        <span className="absolute -top-1.5 -left-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF3B30] text-[10px] font-mono-tabular font-bold text-white flex items-center justify-center shadow-md">
                          {app.badge}
                        </span>
                      )}
                    </div>

                    <span className="text-[11.5px] font-bold text-white leading-tight text-center [text-shadow:0_1px_2px_rgba(0,0,0,0.98),0_2px_8px_rgba(0,0,0,0.92)] whitespace-nowrap max-w-[78px] truncate">
                      {app.label}
                    </span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Pagination Dots + Translucent iOS Bottom Dock */}
      <div className="relative z-10 shrink-0 space-y-2">
        {pages.length > 1 && (
          <div className="flex items-center justify-center gap-2" dir="ltr">
            <button
              type="button"
              onClick={() => goToPage(currentPage - 1)}
              disabled={currentPage === 0}
              className="w-6 h-6 rounded-full bg-black/25 text-white disabled:opacity-30 flex items-center justify-center"
              aria-label="Prev"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/30 backdrop-blur-md">
              {pages.map((_, idx) => (
                <button
                  key={`dot-${idx}`}
                  type="button"
                  onClick={() => goToPage(idx)}
                  className={`h-1.5 rounded-full transition-all ${
                    currentPage === idx ? 'w-4 bg-white' : 'w-1.5 bg-white/40'
                  }`}
                  aria-label={`Page ${idx + 1}`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => goToPage(currentPage + 1)}
              disabled={currentPage >= pages.length - 1}
              className="w-6 h-6 rounded-full bg-black/25 text-white disabled:opacity-30 flex items-center justify-center"
              aria-label="Next"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Authentic Frosted iOS Dock */}
        <div
          className={`px-3 py-2.5 rounded-[28px] backdrop-blur-2xl border flex items-center justify-around shadow-2xl ${
            isDark
              ? 'bg-white/14 border-white/18'
              : 'bg-white/55 border-white/75'
          }`}
        >
          {dockApps.map((app) => (
            <button
              key={`dock-${app.id}`}
              type="button"
              onClick={() => {
                if (editMode) setEditMode(false);
                app.onClick();
              }}
              className="relative group active:scale-90 transition-transform focus:outline-none"
              title={app.label}
              aria-label={app.label}
            >
              <IosAppIcon appId={app.id} size="md" />
              {app.badge !== undefined && (
                <span className="absolute -top-1.5 -left-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF3B30] text-[10px] font-mono-tabular font-bold text-white flex items-center justify-center shadow-md">
                  {app.badge}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* iOS In-App Remove Confirmation Dialog */}
      {confirmRemoveApp && (
        <div
          className="absolute inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-6"
          onClick={() => setConfirmRemoveApp(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-[290px] rounded-3xl border overflow-hidden shadow-2xl text-center ${
              isDark
                ? 'bg-[#1C1C1E] border-white/15 text-white'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="p-5 space-y-1.5">
              <h3 className="text-sm font-bold">{copy.removeAppConfirmTitle}</h3>
              <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                {copy.removeAppConfirmDesc(confirmRemoveApp.label)}
              </p>
            </div>
            <div
              className={`grid grid-cols-2 border-t text-xs font-bold ${
                isDark ? 'border-white/10 divide-white/10' : 'border-slate-200 divide-slate-200'
              } divide-x divide-x-reverse`}
            >
              <button
                type="button"
                onClick={() => setConfirmRemoveApp(null)}
                className={`py-3 ${isDark ? 'hover:bg-white/5' : 'hover:bg-black/5'}`}
              >
                {copy.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  onUninstallApp?.(confirmRemoveApp.id);
                  setConfirmRemoveApp(null);
                  setEditMode(false);
                }}
                className="py-3 text-rose-500 hover:bg-rose-500/10"
              >
                {copy.remove}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

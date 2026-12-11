import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Info,
  Lock,
  Trash2,
  Wifi,
  Signal,
  X,
  XCircle,
} from 'lucide-react';
import {
  PhoneAppId,
  PhoneLanguage,
  PhoneNotificationItem,
  PhoneThemeMode,
} from '../../types/mdt';
import { getPhoneCopy } from '../../utils/phoneI18n';
import { IosAppIcon } from './IosAppIcons';

interface SmartphoneFrameProps {
  cityName: string;
  showHomeBar?: boolean;
  onPressHome?: () => void;
  onLockDevice?: () => void;
  theme?: PhoneThemeMode;
  language?: PhoneLanguage;
  notifications?: PhoneNotificationItem[];
  activeBanner?: PhoneNotificationItem | null;
  onDismissBanner?: () => void;
  onClickNotification?: (notif: PhoneNotificationItem) => void;
  onClearNotifications?: () => void;
  wideLayout?: boolean;
  children: React.ReactNode;
}

export const SmartphoneFrame: React.FC<SmartphoneFrameProps> = ({
  cityName,
  showHomeBar = false,
  onPressHome,
  onLockDevice,
  theme = 'dark',
  language = 'ar',
  notifications = [],
  activeBanner = null,
  onDismissBanner,
  onClickNotification,
  onClearNotifications,
  wideLayout = false,
  children,
}) => {
  const [now, setNow] = useState(() => new Date());
  const [notifSheetOpen, setNotifSheetOpen] = useState(false);
  const copy = getPhoneCopy(language);
  const isDark = theme === 'dark';

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const formattedTime = new Intl.DateTimeFormat(
    language === 'en' ? 'en-US' : 'ar-SA-u-nu-latn',
    {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }
  ).format(now);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div
      dir={language === 'ar' ? 'rtl' : 'ltr'}
      className={`min-h-screen w-full max-w-full overflow-x-hidden flex flex-col items-center justify-center sm:p-5 lg:p-8 ${
        isDark
          ? 'dark bg-[#04060D] sm:bg-[radial-gradient(ellipse_at_top,_#151d30_0%,_#04060D_68%)] text-slate-100'
          : 'bg-slate-200 sm:bg-[radial-gradient(ellipse_at_top,_#e5e7eb_0%,_#cbd5e1_72%)] text-slate-900'
      }`}
    >
      {/* iPhone Pro Titanium / iPad Desk Chassis */}
      <div
        className={`w-full h-[100dvh] ${
          wideLayout
            ? 'sm:w-[412px] lg:w-[1220px] lg:max-w-[96vw] sm:h-[844px] sm:max-h-[92vh] sm:rounded-[50px] lg:rounded-[30px]'
            : 'sm:w-[412px] sm:h-[844px] sm:max-h-[92vh] sm:rounded-[50px]'
        } sm:border-[7px] flex flex-col overflow-hidden relative transition-all duration-300 ${
          isDark
            ? 'bg-[#090D16] sm:border-[#1E2433] sm:ring-1 sm:ring-white/15 sm:shadow-[0_32px_90px_-15px_rgba(0,0,0,0.92)]'
            : 'bg-[#F2F2F7] sm:border-[#D4D4D8] sm:ring-1 sm:ring-black/10 sm:shadow-[0_28px_80px_-15px_rgba(15,23,42,0.28)]'
        }`}
      >
        {/* Clean Translucent iOS Status Bar + Authentic Dynamic Island */}
        <header
          className={`px-5 pt-2.5 pb-1.5 flex items-center justify-between text-[12px] font-semibold shrink-0 select-none relative z-30 ${
            isDark
              ? 'bg-[#090D16]/90 backdrop-blur-md text-white'
              : 'bg-[#F2F2F7]/90 backdrop-blur-md text-slate-900'
          }`}
        >
          <div className="flex items-center min-w-[64px]">
            <span className="font-mono-tabular font-bold text-[13px] tracking-tight">
              {formattedTime}
            </span>
          </div>

          {/* Authentic iPhone Dynamic Island Pill (expands cleanly only for alerts) */}
          <button
            type="button"
            onClick={() => setNotifSheetOpen((v) => !v)}
            className={`h-[26px] rounded-full bg-black text-white flex items-center justify-between shadow-inner hover:scale-[1.03] active:scale-95 transition-all duration-200 ${
              unreadCount > 0 ? 'min-w-[120px] px-3 gap-2 ring-1 ring-amber-400/35' : 'w-[96px] px-2.5'
            }`}
            title={`${cityName} — ${copy.notificationsTitle}`}
            aria-label={copy.notificationsTitle}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-[#111827] ring-1 ring-white/10 flex items-center justify-center shrink-0">
              <span className="w-1 h-1 rounded-full bg-indigo-400/50" />
            </span>

            {unreadCount > 0 ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-300 font-mono-tabular">
                <Bell className="w-3 h-3 text-amber-400 fill-amber-400/25" />
                <span>{unreadCount}</span>
              </span>
            ) : (
              <span className="w-1.5 h-1.5 rounded-full bg-white/10" />
            )}
          </button>

          {/* Clean iOS Signal + Wi-Fi + Vector Battery Pill */}
          <div className="flex items-center justify-end gap-1.5 min-w-[64px]" dir="ltr">
            <Signal className="w-3.5 h-3.5 stroke-[2.2]" />
            <Wifi className="w-3.5 h-3.5 stroke-[2.2]" />
            <div className="inline-flex items-center gap-[1.5px]" aria-label="Battery 96%">
              <div
                className={`w-[22px] h-[11px] rounded-[3.5px] border p-[1.5px] flex items-center ${
                  isDark ? 'border-white/45' : 'border-slate-900/45'
                }`}
              >
                <div
                  className={`h-full w-[92%] rounded-[1.5px] ${
                    isDark ? 'bg-white' : 'bg-slate-900'
                  }`}
                />
              </div>
              <div
                className={`w-[1.5px] h-[4px] rounded-r-sm ${
                  isDark ? 'bg-white/45' : 'bg-slate-900/45'
                }`}
              />
            </div>
          </div>
        </header>

        {/* Live Slide-Down iOS Banner Notification (Unified Notifications + Action Alerts) */}
        {activeBanner && !notifSheetOpen && (() => {
          const toastVisual =
            activeBanner.kind === 'toast'
              ? {
                  success: {
                    border: 'border-emerald-400/40',
                    badgeBg: 'bg-emerald-500/20 border-emerald-400/35 text-emerald-300',
                    icon: <CheckCircle2 className="w-4 h-4" />,
                  },
                  error: {
                    border: 'border-rose-400/45',
                    badgeBg: 'bg-rose-500/20 border-rose-400/35 text-rose-300',
                    icon: <XCircle className="w-4 h-4" />,
                  },
                  warning: {
                    border: 'border-amber-400/45',
                    badgeBg: 'bg-amber-500/20 border-amber-400/35 text-amber-300',
                    icon: <AlertTriangle className="w-4 h-4" />,
                  },
                  info: {
                    border: 'border-sky-400/40',
                    badgeBg: 'bg-sky-500/20 border-sky-400/35 text-sky-300',
                    icon: <Info className="w-4 h-4" />,
                  },
                }[activeBanner.toastType ?? 'info']
              : null;

          const accentBorder = toastVisual
            ? toastVisual.border
            : activeBanner.accent === 'emerald'
              ? 'border-emerald-400/35'
              : activeBanner.accent === 'rose'
                ? 'border-rose-400/40'
                : activeBanner.accent === 'amber'
                  ? 'border-amber-400/40'
                  : activeBanner.accent === 'purple'
                    ? 'border-purple-400/35'
                    : 'border-white/15';

          return (
            <div
              key={activeBanner.id}
              className="absolute top-[44px] inset-x-2.5 z-50 pointer-events-none animate-notif-drop"
            >
              <div
                onClick={() => {
                  onClickNotification?.(activeBanner);
                  onDismissBanner?.();
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onClickNotification?.(activeBanner);
                    onDismissBanner?.();
                  }
                }}
                className={`pointer-events-auto w-full rounded-[22px] p-2.5 shadow-[0_14px_38px_rgba(0,0,0,0.68)] border backdrop-blur-2xl flex items-center gap-2.5 cursor-pointer active:scale-[0.99] transition-transform ${
                  isDark
                    ? `bg-[#0F172A]/94 ${accentBorder} text-white`
                    : `bg-white/95 ${accentBorder} text-slate-900`
                }`}
              >
                {toastVisual ? (
                  <div
                    className={`w-9 h-9 rounded-2xl border flex items-center justify-center shrink-0 ${toastVisual.badgeBg}`}
                  >
                    {toastVisual.icon}
                  </div>
                ) : (
                  <IosAppIcon appId={activeBanner.appId as PhoneAppId} size="sm" />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold truncate">
                      {activeBanner.title}
                    </span>
                    <span className="text-[10px] opacity-60 shrink-0">
                      {language === 'en' ? 'now' : 'الآن'}
                    </span>
                  </div>
                  <p className="text-[11px] opacity-85 line-clamp-2 mt-0.5 leading-snug">
                    {activeBanner.body}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDismissBanner?.();
                  }}
                  className="w-7 h-7 rounded-full flex items-center justify-center opacity-65 hover:opacity-100 hover:bg-white/10 shrink-0 transition-colors"
                  aria-label={language === 'en' ? 'Dismiss' : 'إغلاق'}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })()}

        {/* iOS Notification Center Drawer */}
        {notifSheetOpen && (
          <div
            className={`absolute inset-x-0 top-10 bottom-0 z-40 backdrop-blur-2xl flex flex-col animate-notif-drop ${
              isDark ? 'bg-[#090D16]/92 text-white' : 'bg-[#F2F2F7]/94 text-slate-900'
            }`}
          >
            <div className="px-4 py-3 flex items-center justify-between border-b border-black/10 dark:border-white/10">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-blue-500" />
                <h3 className="text-sm font-bold">{copy.notificationsTitle}</h3>
              </div>
              <div className="flex items-center gap-2">
                {notifications.length > 0 && onClearNotifications && (
                  <button
                    type="button"
                    onClick={onClearNotifications}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-500/15 text-rose-500 hover:bg-rose-500/25"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>{copy.clearAll}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setNotifSheetOpen(false)}
                  className="p-1.5 rounded-full bg-black/10 dark:bg-white/10 hover:opacity-80"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {notifications.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center opacity-55 py-16">
                  <Bell className="w-10 h-10 mb-2" />
                  <p className="text-xs font-semibold">{copy.noNotifications}</p>
                </div>
              ) : (
                notifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      setNotifSheetOpen(false);
                      onClickNotification?.(n);
                    }}
                    className={`w-full text-start p-3 rounded-2xl border flex items-start gap-3 transition-all ${
                      isDark
                        ? 'bg-slate-900/90 border-white/10 hover:bg-slate-800/90'
                        : 'bg-white border-slate-200 hover:bg-slate-50 shadow-sm'
                    }`}
                  >
                    <IosAppIcon appId={n.appId as PhoneAppId} size="sm" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold truncate">{n.title}</span>
                        {!n.read && <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />}
                      </div>
                      <p className="text-[11px] opacity-80 mt-0.5 line-clamp-2 leading-snug">
                        {n.body}
                      </p>
                      <span className="text-[10px] opacity-50 mt-1 block font-mono-tabular">
                        {new Date(n.createdAt).toLocaleTimeString(
                          language === 'en' ? 'en-US' : 'ar-SA-u-nu-latn',
                          { hour: '2-digit', minute: '2-digit' }
                        )}
                      </span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        {/* Active App / Screen Viewport */}
        <div
          className={`flex-1 flex flex-col min-h-0 overflow-hidden ${
            isDark ? 'bg-[#090D16] text-slate-100' : 'bg-[#F2F2F7] text-slate-900'
          }`}
        >
          {children}
        </div>

        {/* Minimal iOS Bottom Home Indicator Strip */}
        <footer
          className={`px-4 min-h-6 pb-[env(safe-area-inset-bottom)] sm:pb-0 flex items-center justify-between shrink-0 ${
            isDark ? 'bg-[#090D16]/95' : 'bg-[#F2F2F7]/95'
          }`}
        >
          <div className="w-7 flex items-center justify-start">
            {onLockDevice && (
              <button
                type="button"
                onClick={onLockDevice}
                className="p-1 rounded-full opacity-45 hover:opacity-100 transition-opacity"
                title={copy.lockDevice}
                aria-label={copy.lockDevice}
              >
                <Lock className="w-3 h-3" />
              </button>
            )}
          </div>

          {showHomeBar && onPressHome ? (
            <button
              type="button"
              onClick={onPressHome}
              className="flex-1 h-full flex items-center justify-center group"
              aria-label="Home"
            >
              <span
                className={`w-32 h-[4.5px] rounded-full transition-all group-active:scale-x-105 ${
                  isDark
                    ? 'bg-white/55 group-hover:bg-white/85'
                    : 'bg-slate-900/35 group-hover:bg-slate-900/70'
                }`}
              />
            </button>
          ) : (
            <div className="flex-1 h-full flex items-center justify-center">
              <span
                className={`w-32 h-[4.5px] rounded-full ${
                  isDark ? 'bg-white/30' : 'bg-slate-900/20'
                }`}
              />
            </div>
          )}

          <div className="w-7" />
        </footer>
      </div>
    </div>
  );
};

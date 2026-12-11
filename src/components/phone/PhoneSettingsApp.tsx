import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  Bell,
  BellRing,
  Camera,
  Check,
  Clock,
  Globe,
  KeyRound,
  Link2,
  Palette,
  ShieldCheck,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  Citizen,
  PhoneLanguage,
  PhoneThemeMode,
  PhoneTimeFormat,
  PhoneWallpaperId,
  UserAccount,
} from '../../types/mdt';
import { getCitizenFullName } from '../../utils/mdtHelpers';
import { getPhoneCopy } from '../../utils/phoneI18n';
import {
  AVATAR_PRESETS,
  formatPhoneClockTime,
  PHONE_WALLPAPERS,
} from '../../utils/phoneThemes';
import {
  getBrowserPushEnabled,
  getNotificationPermission,
  playNotificationChime,
  requestNotificationPermission,
  setBrowserPushEnabled,
  showBrowserNotification,
  unlockAudioContext,
  type BrowserNotificationPermissionState,
} from '../../utils/notificationSound';
import { AvatarBadge } from './AvatarBadge';
import { ImageCropperModal } from '../ImageCropperModal';

interface PhoneSettingsAppProps {
  isAdminSession: boolean;
  citizen: Citizen | null;
  adminAccount: UserAccount | null;
  currentAvatarUrl: string;
  currentWallpaperId: PhoneWallpaperId;
  currentPin: string;
  currentTheme: PhoneThemeMode;
  currentLanguage: PhoneLanguage;
  timeFormat: PhoneTimeFormat;
  soundNotificationsEnabled?: boolean;
  browserNotifPerm?: BrowserNotificationPermissionState;
  onBrowserNotifPermChange?: (perm: BrowserNotificationPermissionState) => void;
  onBack: () => void;
  onSaveAvatar: (avatarUrl: string) => void;
  onSaveWallpaper: (wallpaperId: PhoneWallpaperId) => void;
  onSaveTimeFormat: (format: PhoneTimeFormat) => void;
  onSavePreferences: (prefs: {
    phonePin?: string;
    phoneTheme?: PhoneThemeMode;
    phoneLanguage?: PhoneLanguage;
    soundNotificationsEnabled?: boolean;
  }) => Promise<void>;
}

export const PhoneSettingsApp: React.FC<PhoneSettingsAppProps> = ({
  isAdminSession,
  citizen,
  adminAccount,
  currentAvatarUrl,
  currentWallpaperId,
  currentPin,
  currentLanguage,
  timeFormat,
  soundNotificationsEnabled = true,
  browserNotifPerm,
  onBrowserNotifPermChange,
  onBack,
  onSaveAvatar,
  onSaveWallpaper,
  onSaveTimeFormat,
  onSavePreferences,
}) => {
  const copy = getPhoneCopy(currentLanguage);
  const isDark = true;
  const isEn = currentLanguage === 'en';
  const displayName = isAdminSession
    ? adminAccount?.fullName ?? (isEn ? 'System Admin' : 'المسؤول العام')
    : getCitizenFullName(citizen);

  const [avatarInput, setAvatarInput] = useState(
    currentAvatarUrl.startsWith('data:') || currentAvatarUrl.startsWith('preset:')
      ? ''
      : currentAvatarUrl
  );
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [cropFile, setCropFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [pinInput, setPinInput] = useState(currentPin || '');
  const [pinStatus, setPinStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [savingPref, setSavingPref] = useState(false);
  const [localPushPerm, setLocalPushPerm] = useState<BrowserNotificationPermissionState>(() =>
    getNotificationPermission()
  );
  const pushPerm = browserNotifPerm ?? localPushPerm;
  const [browserPushEnabled, setBrowserPushEnabledState] = useState<boolean>(() =>
    getBrowserPushEnabled()
  );
  const [pushFeedback, setPushFeedback] = useState<{ type: 'ok' | 'warn'; text: string } | null>(null);

  const isPushFullyActive = pushPerm === 'granted' && browserPushEnabled;

  const handleToggleSound = async () => {
    const next = !soundNotificationsEnabled;
    unlockAudioContext();
    if (next) {
      playNotificationChime('success');
    }
    setSavingPref(true);
    try {
      await onSavePreferences({ soundNotificationsEnabled: next });
    } finally {
      setSavingPref(false);
    }
  };

  const fireBrowserTestNotification = () => {
    showBrowserNotification({
      title: isEn ? 'Browser Notifications Active' : 'إشعارات المتصفح تعمل بنجاح',
      body: isEn
        ? 'You will receive instant alerts for live streams, PK invites & messages.'
        : 'ستصلك تنبيهات البثوث المباشرة ودعوات التحدي والرسائل فوراً!',
      tag: 'settings-browser-push-test',
      onlyWhenBackground: false,
    });
  };

  const handleEnableBrowserPush = async () => {
    unlockAudioContext();
    setPushFeedback(null);
    setBrowserPushEnabled(true);
    setBrowserPushEnabledState(true);

    const res = await requestNotificationPermission();
    setLocalPushPerm(res);
    onBrowserNotifPermChange?.(res);

    if (res === 'granted') {
      playNotificationChime('success');
      fireBrowserTestNotification();
      setPushFeedback({ type: 'ok', text: copy.settings.browserPushActivatedNotice });
    } else if (res === 'denied') {
      setPushFeedback({ type: 'warn', text: copy.settings.browserPushBlockedHint });
    } else if (res === 'unsupported') {
      setPushFeedback({ type: 'warn', text: copy.settings.browserPushUnsupported });
    }
  };

  const handleToggleBrowserPush = async () => {
    if (isPushFullyActive) {
      setBrowserPushEnabled(false);
      setBrowserPushEnabledState(false);
      setPushFeedback(null);
      return;
    }
    await handleEnableBrowserPush();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);
    setCropFile(file);
  };

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError(null);
    const trimmed = avatarInput.trim();
    if (!trimmed) return;
    if (!/^https?:\/\/.+/i.test(trimmed)) {
      setUploadError(
        isEn
          ? 'Enter a valid http:// or https:// image URL'
          : 'أدخل رابط صورة يبدأ بـ http:// أو https://'
      );
      return;
    }
    onSaveAvatar(trimmed);
  };

  const handleSavePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinStatus(null);
    if (!/^\d{4}$/.test(pinInput)) {
      setPinStatus({ type: 'err', text: copy.settings.pinInvalid });
      return;
    }
    setSavingPref(true);
    try {
      await onSavePreferences({ phonePin: pinInput });
      setPinStatus({ type: 'ok', text: copy.settings.pinSaved });
    } catch {
      setPinStatus({ type: 'err', text: isEn ? 'Failed to update PIN' : 'تعذر تحديث الرمز' });
    } finally {
      setSavingPref(false);
    }
  };

  const groupCardClass = isDark
    ? 'rounded-2xl bg-[#1C1C1E] border border-white/[0.08] overflow-hidden'
    : 'rounded-2xl bg-white border border-slate-200/80 shadow-[0_1px_4px_rgba(15,23,42,0.04)] overflow-hidden';

  const rowDividerClass = isDark ? 'border-white/[0.08]' : 'border-slate-200/80';

  const sectionLabelClass = `px-1.5 text-[11px] font-bold uppercase tracking-wider ${
    isDark ? 'text-slate-400' : 'text-slate-500'
  }`;

  return (
    <div
      className={`flex-1 flex flex-col overflow-hidden ${
        isDark ? 'bg-[#000000] text-white' : 'bg-[#F2F2F7] text-slate-900'
      }`}
    >
      {/* iOS Frosted Navigation Bar */}
      <div
        className={`px-4 py-3 border-b flex items-center justify-between shrink-0 backdrop-blur-xl ${
          isDark
            ? 'bg-[#1C1C1E]/85 border-white/10'
            : 'bg-white/85 border-slate-200/90'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className={`w-8 h-8 flex items-center justify-center rounded-full transition-colors ${
              isDark
                ? 'bg-white/10 text-slate-200 hover:bg-white/20'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
            aria-label={isEn ? 'Back' : 'رجوع'}
          >
            <ArrowRight className={`w-4 h-4 ${isEn ? 'rotate-180' : ''}`} />
          </button>
          <div>
            <h2 className="text-[15px] font-black tracking-tight leading-tight">
              {copy.settings.title}
            </h2>
            <p className="text-[10px] opacity-55 font-medium">{copy.settings.profileCardTitle}</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {/* Apple ID / Citizen Profile Hero Card */}
        <section
          className={`${groupCardClass} p-3.5 flex items-center justify-between gap-3`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <AvatarBadge
              avatarUrl={currentAvatarUrl}
              name={displayName}
              sizeClass="w-14 h-14"
              textClass="text-base"
            />
            <div className="min-w-0">
              <p className="text-sm font-black truncate">{displayName}</p>
              <p className="text-[11px] opacity-65 font-mono-tabular truncate mt-0.5">
                {isAdminSession
                  ? `${isEn ? 'System Administrator' : 'المسؤول العام'} · @${adminAccount?.username ?? 'admin'}`
                  : `${isEn ? 'National ID' : 'الرقم الوطني'}: #${citizen?.nationalId ?? '000000'}`}
              </p>
              <p className="text-[10px] text-blue-500 font-bold mt-0.5">
                {isEn ? 'iCloud Sync Active' : 'المزامنة السحابية مفعّلة'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className={`px-3 py-1.5 rounded-full text-[11px] font-bold shrink-0 transition-colors ${
              isDark
                ? 'bg-white/10 hover:bg-white/15 text-sky-400'
                : 'bg-blue-50 hover:bg-blue-100 text-blue-600'
            }`}
          >
            {isEn ? 'Edit' : 'تعديل'}
          </button>
        </section>

        {/* Language & Clock Format Group */}
        <div className="space-y-1.5">
          <p className={sectionLabelClass}>{copy.settings.appearanceSection}</p>
          <section className={groupCardClass}>
            {/* Language Row */}
            <div className={`p-3.5 space-y-2.5 border-b ${rowDividerClass}`}>
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-sky-500 to-cyan-500 text-white flex items-center justify-center shadow-sm">
                  <Globe className="w-3.5 h-3.5" />
                </span>
                <span className="text-xs font-bold">{copy.settings.languageLabel}</span>
              </div>

              <div className="grid grid-cols-2 p-1 rounded-xl bg-black/60">
                <button
                  type="button"
                  disabled={savingPref}
                  onClick={() => onSavePreferences({ phoneLanguage: 'ar' })}
                  className={`min-h-[38px] py-2 px-3 rounded-lg text-xs font-bold transition-all ${
                    currentLanguage === 'ar'
                      ? 'bg-[#2C2C2E] text-white shadow'
                      : 'opacity-60 hover:opacity-100'
                  }`}
                >
                  العربية (AR)
                </button>

                <button
                  type="button"
                  disabled={savingPref}
                  onClick={() => onSavePreferences({ phoneLanguage: 'en' })}
                  className={`min-h-[38px] py-2 px-3 rounded-lg text-xs font-bold transition-all ${
                    currentLanguage === 'en'
                      ? 'bg-[#2C2C2E] text-white shadow'
                      : 'opacity-60 hover:opacity-100'
                  }`}
                >
                  English (EN)
                </button>
              </div>
            </div>

            {/* Clock Format (12h / 24h) Row */}
            <div className="p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-blue-600 text-white flex items-center justify-center shadow-sm">
                    <Clock className="w-3.5 h-3.5" />
                  </span>
                  <span className="text-xs font-bold">{copy.settings.timeFormatLabel}</span>
                </div>
                <span className="text-[11px] font-mono-tabular font-bold text-sky-400">
                  {formatPhoneClockTime(new Date(), timeFormat, currentLanguage)}
                </span>
              </div>

              <div className="grid grid-cols-2 p-1 rounded-xl bg-black/60">
                <button
                  type="button"
                  onClick={() => onSaveTimeFormat('12h')}
                  className={`min-h-[38px] py-2 px-2.5 rounded-lg text-xs font-bold transition-all ${
                    timeFormat === '12h'
                      ? 'bg-[#2C2C2E] text-white shadow'
                      : 'opacity-60 hover:opacity-100'
                  }`}
                >
                  {copy.settings.time12h}
                </button>

                <button
                  type="button"
                  onClick={() => onSaveTimeFormat('24h')}
                  className={`min-h-[38px] py-2 px-2.5 rounded-lg text-xs font-bold transition-all ${
                    timeFormat === '24h'
                      ? 'bg-[#2C2C2E] text-white shadow'
                      : 'opacity-60 hover:opacity-100'
                  }`}
                >
                  {copy.settings.time24h}
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* Notifications & Sound Alerts Group */}
        <div className="space-y-1.5">
          <p className={sectionLabelClass}>{copy.settings.notificationsSection}</p>
          <section className={groupCardClass}>
            {/* Sound Alerts Row */}
            <div className={`p-3.5 flex items-center justify-between gap-3 border-b ${rowDividerClass}`}>
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`w-7 h-7 rounded-lg text-white flex items-center justify-center shadow-sm shrink-0 ${
                    soundNotificationsEnabled
                      ? 'bg-gradient-to-br from-emerald-500 to-teal-600'
                      : 'bg-slate-500'
                  }`}
                >
                  {soundNotificationsEnabled ? (
                    <Volume2 className="w-3.5 h-3.5" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5" />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold truncate">{copy.settings.soundAlertsLabel}</p>
                  <p className="text-[10px] opacity-60 leading-snug">
                    {copy.settings.soundAlertsDesc}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    unlockAudioContext();
                    playNotificationChime('default');
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold transition-colors ${
                    isDark
                      ? 'bg-white/10 hover:bg-white/15 text-sky-300'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  {copy.settings.testSoundBtn}
                </button>
                <button
                  type="button"
                  disabled={savingPref}
                  onClick={handleToggleSound}
                  role="switch"
                  aria-checked={soundNotificationsEnabled}
                  className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center ${
                    soundNotificationsEnabled
                      ? 'bg-emerald-500 justify-end'
                      : isDark
                        ? 'bg-white/20 justify-start'
                        : 'bg-slate-300 justify-start'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-white shadow-sm block" />
                </button>
              </div>
            </div>

            {/* Browser Push Notifications Row */}
            <div className="p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-lg text-white flex items-center justify-center shadow-sm shrink-0 ${
                      isPushFullyActive
                        ? 'bg-gradient-to-br from-rose-500 to-pink-600'
                        : 'bg-slate-600'
                    }`}
                  >
                    {isPushFullyActive ? (
                      <BellRing className="w-3.5 h-3.5" />
                    ) : (
                      <Bell className="w-3.5 h-3.5" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{copy.settings.browserPushLabel}</p>
                    <p className="text-[10px] opacity-60 leading-snug">
                      {copy.settings.browserPushDesc}
                    </p>
                  </div>
                </div>

                {pushPerm !== 'unsupported' && (
                  <button
                    type="button"
                    onClick={handleToggleBrowserPush}
                    role="switch"
                    aria-checked={isPushFullyActive}
                    aria-label={copy.settings.browserPushLabel}
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
                      isPushFullyActive
                        ? 'bg-emerald-500 justify-end'
                        : 'bg-white/20 justify-start'
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full bg-white shadow-sm block" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <div>
                  {isPushFullyActive ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-[10px] font-bold">
                      <Check className="w-3 h-3" />
                      <span>{copy.settings.browserPushEnabled}</span>
                    </span>
                  ) : pushPerm === 'granted' && !browserPushEnabled ? (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-400 text-[10px] font-bold">
                      {copy.settings.browserPushPaused}
                    </span>
                  ) : pushPerm === 'denied' ? (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-rose-500/15 text-rose-400 text-[10px] font-bold">
                      {copy.settings.browserPushBlocked}
                    </span>
                  ) : pushPerm === 'unsupported' ? (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-slate-500/15 text-slate-400 text-[10px] font-bold">
                      {copy.settings.browserPushUnsupported}
                    </span>
                  ) : null}
                </div>

                {pushPerm !== 'unsupported' && (
                  <div className="flex items-center gap-1.5">
                    {isPushFullyActive ? (
                      <button
                        type="button"
                        onClick={() => {
                          unlockAudioContext();
                          playNotificationChime('default');
                          fireBrowserTestNotification();
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-sky-300 text-[11px] font-bold transition-colors"
                      >
                        <BellRing className="w-3.5 h-3.5" />
                        <span>{copy.settings.browserPushTestBtn}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleEnableBrowserPush}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-[11px] font-bold text-white shadow-sm transition-colors"
                      >
                        <BellRing className="w-3.5 h-3.5" />
                        <span>{copy.settings.browserPushEnableBtn}</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {(pushFeedback || pushPerm === 'denied') && (
                <p
                  className={`text-[10.5px] leading-relaxed font-medium rounded-xl px-2.5 py-2 border ${
                    pushFeedback?.type === 'ok'
                      ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
                      : 'bg-amber-500/10 border-amber-500/25 text-amber-300'
                  }`}
                >
                  {pushFeedback?.text ?? copy.settings.browserPushBlockedHint}
                </p>
              )}
            </div>
          </section>
        </div>

        {/* Passcode PIN Group */}
        <div className="space-y-1.5">
          <p className={sectionLabelClass}>{copy.settings.securitySection}</p>
          <section className={`${groupCardClass} p-3.5 space-y-3`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shadow-sm">
                  <KeyRound className="w-3.5 h-3.5" />
                </span>
                <div>
                  <p className="text-xs font-bold">
                    {isEn ? 'Screen Passcode (PIN)' : 'رمز قفل الشاشة (PIN)'}
                  </p>
                  <p className="text-[10px] opacity-55">
                    {isEn ? '4-digit security code' : 'رمز حماية رباعي الأرقام'}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 text-[10px] font-bold">
                <ShieldCheck className="w-3 h-3" />
                <span>{currentPin ? '••••' : '----'}</span>
              </span>
            </div>

            <form onSubmit={handleSavePin} className="flex items-center gap-2">
              <input
                type="tel"
                inputMode="numeric"
                maxLength={4}
                value={pinInput}
                onChange={(e) => {
                  setPinStatus(null);
                  setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                }}
                placeholder="0000"
                dir="ltr"
                className={`flex-1 min-h-[40px] px-3 py-1.5 rounded-xl border text-center font-mono-tabular tracking-[0.4em] text-sm font-bold focus:outline-none focus:border-blue-500 ${
                  isDark
                    ? 'bg-black/60 border-white/10 text-white'
                    : 'bg-slate-100 border-slate-200 text-slate-900'
                }`}
              />
              <button
                type="submit"
                disabled={savingPref}
                className="min-h-[40px] px-4 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-xs font-bold text-white shrink-0 shadow-sm"
              >
                {copy.settings.updatePinBtn}
              </button>
            </form>

            {pinStatus && (
              <p
                className={`text-[11px] font-semibold ${
                  pinStatus.type === 'ok' ? 'text-emerald-500' : 'text-rose-500'
                }`}
              >
                {pinStatus.text}
              </p>
            )}
          </section>
        </div>

        {/* Profile Photo & Avatar Presets Group */}
        <div className="space-y-1.5">
          <p className={sectionLabelClass}>{copy.settings.avatarSection}</p>
          <section className={groupCardClass}>
            <div className={`p-3.5 flex items-center justify-between gap-3 border-b ${rowDividerClass}`}>
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-sky-500 to-indigo-500 text-white flex items-center justify-center shadow-sm shrink-0">
                  <Camera className="w-3.5 h-3.5" />
                </span>
                <span className="text-xs font-bold truncate">
                  {isEn ? 'Profile Photo' : 'صورة الملف الشخصي'}
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-blue-600 hover:bg-blue-500 text-[11px] font-bold text-white transition-colors"
                >
                  <Upload className="w-3 h-3" />
                  <span>{isEn ? 'Upload' : 'رفع صورة'}</span>
                </button>
                {currentAvatarUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setAvatarInput('');
                      onSaveAvatar('');
                    }}
                    className="p-1.5 rounded-full text-rose-500 hover:bg-rose-500/10"
                    title={copy.remove}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            <div className={`p-3.5 border-b ${rowDividerClass}`}>
              <div className="grid grid-cols-6 gap-2">
                {AVATAR_PRESETS.map((preset) => {
                  const selected = currentAvatarUrl === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onSaveAvatar(preset.id)}
                      className={`flex flex-col items-center justify-center p-1.5 rounded-xl border transition-all ${
                        selected
                          ? 'border-blue-500 bg-blue-500/10 ring-1 ring-blue-500/40'
                          : isDark
                            ? 'border-white/[0.07] bg-black/40 hover:border-white/20'
                            : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                      }`}
                      title={preset.label}
                    >
                      <span
                        className={`w-8 h-8 rounded-full ${preset.bgClass} border border-white/15 flex items-center justify-center text-[10px] font-bold text-white`}
                      >
                        {selected ? <Check className="w-4 h-4" /> : displayName.slice(0, 1)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <form onSubmit={handleUrlSubmit} className="p-3.5 space-y-2">
              <label className="flex items-center gap-1.5 text-[11px] font-semibold opacity-65">
                <Link2 className="w-3.5 h-3.5" />
                <span>{isEn ? 'Or paste direct image URL' : 'أو رابط صورة مباشر'}</span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="url"
                  value={avatarInput}
                  onChange={(e) => setAvatarInput(e.target.value)}
                  placeholder="https://..."
                  dir="ltr"
                  className={`flex-1 min-h-[38px] px-3 py-1.5 rounded-xl border text-xs focus:outline-none focus:border-blue-500 ${
                    isDark
                      ? 'bg-black/60 border-white/10 text-white'
                      : 'bg-slate-100 border-slate-200 text-slate-900'
                  }`}
                />
                <button
                  type="submit"
                  className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold shrink-0 ${
                    isDark
                      ? 'bg-white/15 hover:bg-white/20 text-white'
                      : 'bg-slate-900 hover:bg-slate-800 text-white'
                  }`}
                >
                  {isEn ? 'Save' : 'حفظ'}
                </button>
              </div>
              {uploadError && <p className="text-[11px] text-rose-500">{uploadError}</p>}
            </form>
          </section>
        </div>

        {/* Wallpapers Section (2-Column Photorealistic Gallery) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between px-1.5">
            <p className={sectionLabelClass}>{copy.settings.wallpaperSection}</p>
            <span className="text-[10px] font-mono-tabular opacity-55">
              {PHONE_WALLPAPERS.length}
            </span>
          </div>

          <section className={`${groupCardClass} p-3.5 space-y-3`}>
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-fuchsia-500 to-purple-600 text-white flex items-center justify-center shadow-sm">
                <Palette className="w-3.5 h-3.5" />
              </span>
              <span className="text-xs font-bold">
                {isEn ? 'Lock & Home Screen Wallpapers' : 'خلفيات الشاشة الرئيسية وشاشة القفل'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {PHONE_WALLPAPERS.map((wp) => {
                const active = currentWallpaperId === wp.id;
                const label = isEn ? wp.nameEn : wp.name;
                const sub = isEn ? wp.subtitleEn : wp.subtitle;
                const sampleTime = formatPhoneClockTime(new Date(), timeFormat, currentLanguage);
                return (
                  <button
                    key={wp.id}
                    type="button"
                    onClick={() => onSaveWallpaper(wp.id)}
                    className={`group rounded-2xl border overflow-hidden text-start transition-all ${
                      active
                        ? 'border-blue-500 ring-2 ring-blue-500/45 bg-blue-500/5'
                        : 'bg-black/45 border-white/[0.08] hover:border-white/25'
                    }`}
                  >
                    <div className={`relative h-32 w-full overflow-hidden ${wp.previewClass}`}>
                      <img
                        src={wp.imageUrl}
                        alt={label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover brightness-[0.86] contrast-[1.06] group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-black/45 pointer-events-none" />
                      <div className="absolute top-1.5 left-1/2 -translate-x-1/2 w-8 h-1.5 rounded-full bg-black/80 border border-white/10" />
                      <span
                        dir="ltr"
                        className="absolute top-4 inset-x-0 text-center text-[12px] font-bold text-white/95 tracking-tight font-mono-tabular [text-shadow:0_1px_4px_rgba(0,0,0,0.9)]"
                      >
                        {sampleTime}
                      </span>
                      {active && (
                        <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-blue-500 text-white flex items-center justify-center shadow-md">
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                    <div className="p-2.5 bg-[#11141D]">
                      <p className="text-[11px] font-extrabold truncate text-white">{label}</p>
                      <p className="text-[9.5px] text-slate-400 truncate mt-0.5">{sub}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      <ImageCropperModal
        file={cropFile}
        title={isEn ? 'Crop Avatar' : 'ضبط وقص الصورة الشخصية'}
        shape="circle"
        maxDataUrlLength={63000}
        onCancel={() => setCropFile(null)}
        onConfirm={(croppedUrl) => {
          setCropFile(null);
          setAvatarInput('');
          onSaveAvatar(croppedUrl);
        }}
      />
    </div>
  );
};

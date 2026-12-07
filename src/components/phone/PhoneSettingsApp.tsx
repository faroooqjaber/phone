import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  Camera,
  Check,
  Globe,
  Image as ImageIcon,
  KeyRound,
  Link2,
  Moon,
  Palette,
  Settings,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  Citizen,
  PhoneLanguage,
  PhoneThemeMode,
  PhoneWallpaperId,
  UserAccount,
} from '../../types/mdt';
import { getCitizenFullName } from '../../utils/mdtHelpers';
import { getPhoneCopy } from '../../utils/phoneI18n';
import { AVATAR_PRESETS, PHONE_WALLPAPERS } from '../../utils/phoneThemes';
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
  onBack: () => void;
  onSaveAvatar: (avatarUrl: string) => void;
  onSaveWallpaper: (wallpaperId: PhoneWallpaperId) => void;
  onSavePreferences: (prefs: {
    phonePin?: string;
    phoneTheme?: PhoneThemeMode;
    phoneLanguage?: PhoneLanguage;
  }) => Promise<void>;
}

export const PhoneSettingsApp: React.FC<PhoneSettingsAppProps> = ({
  isAdminSession,
  citizen,
  adminAccount,
  currentAvatarUrl,
  currentWallpaperId,
  currentPin,
  currentTheme,
  currentLanguage,
  onBack,
  onSaveAvatar,
  onSaveWallpaper,
  onSavePreferences,
}) => {
  const copy = getPhoneCopy(currentLanguage);
  const isDark = currentTheme === 'dark';
  const displayName = isAdminSession
    ? adminAccount?.fullName ?? (currentLanguage === 'en' ? 'System Admin' : 'المسؤول العام')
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
        currentLanguage === 'en'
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
      setPinStatus({ type: 'err', text: 'Failed to update PIN' });
    } finally {
      setSavingPref(false);
    }
  };

  const cardClass = isDark
    ? 'p-4 rounded-2xl bg-[#111827] border border-slate-800 space-y-3.5'
    : 'p-4 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-3.5';

  return (
    <div
      className={`flex-1 flex flex-col overflow-hidden ${
        isDark ? 'bg-[#090D16] text-white' : 'bg-[#F2F2F7] text-slate-900'
      }`}
    >
      {/* App Header */}
      <div
        className={`px-4 py-3 border-b flex items-center justify-between shrink-0 ${
          isDark ? 'bg-[#111827] border-slate-800' : 'bg-white border-slate-200'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className={`min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border ${
              isDark
                ? 'bg-[#090D16] border-slate-800 text-slate-300 hover:text-white'
                : 'bg-slate-100 border-slate-200 text-slate-700 hover:text-slate-900'
            }`}
            aria-label="Back"
          >
            <ArrowRight className={`w-4 h-4 ${currentLanguage === 'en' ? 'rotate-180' : ''}`} />
          </button>
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-slate-600/20 text-slate-400">
              <Settings className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold">{copy.settings.title}</h2>
              <p className="text-[10px] opacity-60">{copy.settings.profileCardTitle}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Theme & Language Section */}
        <section className={cardClass}>
          <div className="flex items-center gap-2 text-xs font-bold">
            <Globe className="w-4 h-4 text-blue-500" />
            <span>{copy.settings.appearanceSection}</span>
          </div>

          <div className="space-y-2">
            <p className="text-[11px] opacity-65 font-semibold">{copy.settings.themeLabel}</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={savingPref}
                onClick={() => onSavePreferences({ phoneTheme: 'dark' })}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-colors ${
                  currentTheme === 'dark'
                    ? 'bg-blue-600 border-blue-500 text-white'
                    : isDark
                    ? 'bg-[#090D16] border-slate-800 text-slate-300'
                    : 'bg-slate-100 border-slate-200 text-slate-700'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                <span>{copy.settings.darkMode}</span>
              </button>

              <button
                type="button"
                disabled={savingPref}
                onClick={() => onSavePreferences({ phoneTheme: 'light' })}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-colors ${
                  currentTheme === 'light'
                    ? 'bg-blue-600 border-blue-500 text-white'
                    : isDark
                    ? 'bg-[#090D16] border-slate-800 text-slate-300'
                    : 'bg-slate-100 border-slate-200 text-slate-700'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                <span>{copy.settings.lightMode}</span>
              </button>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-black/10 dark:border-white/10">
            <p className="text-[11px] opacity-65 font-semibold">{copy.settings.languageLabel}</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={savingPref}
                onClick={() => onSavePreferences({ phoneLanguage: 'ar' })}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-colors ${
                  currentLanguage === 'ar'
                    ? 'bg-blue-600 border-blue-500 text-white'
                    : isDark
                    ? 'bg-[#090D16] border-slate-800 text-slate-300'
                    : 'bg-slate-100 border-slate-200 text-slate-700'
                }`}
              >
                العربية (AR)
              </button>

              <button
                type="button"
                disabled={savingPref}
                onClick={() => onSavePreferences({ phoneLanguage: 'en' })}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-colors ${
                  currentLanguage === 'en'
                    ? 'bg-blue-600 border-blue-500 text-white'
                    : isDark
                    ? 'bg-[#090D16] border-slate-800 text-slate-300'
                    : 'bg-slate-100 border-slate-200 text-slate-700'
                }`}
              >
                English (EN)
              </button>
            </div>
          </div>
        </section>

        {/* Passcode PIN Section */}
        <section className={cardClass}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold">
              <KeyRound className="w-4 h-4 text-amber-500" />
              <span>{copy.settings.securitySection}</span>
            </div>
            <span className="text-[11px] font-mono-tabular opacity-60">
              {currentPin ? '••••' : '----'}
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
                  ? 'bg-[#090D16] border-slate-800 text-white'
                  : 'bg-slate-100 border-slate-200 text-slate-900'
              }`}
            />
            <button
              type="submit"
              disabled={savingPref}
              className="min-h-[40px] px-4 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-xs font-bold text-white shrink-0"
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

        {/* Profile Photo Section */}
        <section className={cardClass}>
          <div className="flex items-center gap-2 text-xs font-bold">
            <Camera className="w-4 h-4 text-sky-500" />
            <span>{copy.settings.avatarSection}</span>
          </div>

          <div className="flex items-center gap-3.5">
            <AvatarBadge
              avatarUrl={currentAvatarUrl}
              name={displayName}
              sizeClass="w-16 h-16"
              textClass="text-lg"
            />
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-sm font-bold truncate">{displayName}</p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-[11px] font-bold text-white transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{currentLanguage === 'en' ? 'Upload' : 'رفع صورة'}</span>
                </button>
                {currentAvatarUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setAvatarInput('');
                      onSaveAvatar('');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-700/30 text-[11px] text-rose-500 hover:bg-rose-500/10"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>{copy.remove}</span>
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
          </div>

          <div className="grid grid-cols-6 gap-2 pt-2 border-t border-black/10 dark:border-white/10">
            {AVATAR_PRESETS.map((preset) => {
              const selected = currentAvatarUrl === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSaveAvatar(preset.id)}
                  className={`flex flex-col items-center gap-1 p-1 rounded-xl border transition-all ${
                    selected
                      ? 'border-sky-400 bg-sky-500/10'
                      : isDark
                      ? 'border-slate-800 bg-[#090D16]'
                      : 'border-slate-200 bg-slate-100'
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

          <form
            onSubmit={handleUrlSubmit}
            className="space-y-2 pt-2 border-t border-black/10 dark:border-white/10"
          >
            <label className="flex items-center gap-1.5 text-[11px] font-semibold opacity-70">
              <Link2 className="w-3.5 h-3.5" />
              <span>{currentLanguage === 'en' ? 'Or paste image URL' : 'أو رابط صورة مباشر'}</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                type="url"
                value={avatarInput}
                onChange={(e) => setAvatarInput(e.target.value)}
                placeholder="https://..."
                dir="ltr"
                className={`flex-1 min-h-[38px] px-3 py-1.5 rounded-xl border text-xs focus:outline-none focus:border-sky-500 ${
                  isDark
                    ? 'bg-[#090D16] border-slate-800 text-white'
                    : 'bg-slate-100 border-slate-200 text-slate-900'
                }`}
              />
              <button
                type="submit"
                className="min-h-[38px] px-3.5 rounded-xl bg-slate-800 text-xs font-bold text-white shrink-0"
              >
                {currentLanguage === 'en' ? 'Save' : 'حفظ'}
              </button>
            </div>
            {uploadError && <p className="text-[11px] text-rose-500">{uploadError}</p>}
          </form>
        </section>

        {/* Wallpapers Section (2-Column Photorealistic Gallery) */}
        <section className={cardClass}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold">
              <Palette className="w-4 h-4 text-indigo-500" />
              <span>{copy.settings.wallpaperSection}</span>
            </div>
            <span className="text-[10px] font-mono-tabular opacity-60">
              {PHONE_WALLPAPERS.length}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {PHONE_WALLPAPERS.map((wp) => {
              const active = currentWallpaperId === wp.id;
              const label = currentLanguage === 'en' ? wp.nameEn : wp.name;
              const sub = currentLanguage === 'en' ? wp.subtitleEn : wp.subtitle;
              return (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() => onSaveWallpaper(wp.id)}
                  className={`group rounded-2xl border overflow-hidden text-start transition-all ${
                    active
                      ? 'border-blue-500 ring-2 ring-blue-500/40'
                      : isDark
                        ? 'bg-[#090D16]/70 border-slate-800 hover:border-slate-700'
                        : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className={`relative h-28 w-full overflow-hidden ${wp.previewClass}`}>
                    {wp.imageUrl ? (
                      <img
                        src={wp.imageUrl}
                        alt={label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <ImageIcon className="w-5 h-5 text-white/40" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/25 pointer-events-none" />
                    <span className="absolute top-2 inset-x-0 text-center text-[11px] font-bold text-white/90 tracking-tight font-mono-tabular drop-shadow">
                      09:41
                    </span>
                    {active && (
                      <span className="absolute bottom-2 left-2 w-5 h-5 rounded-full bg-blue-500 text-white flex items-center justify-center shadow">
                        <Check className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                  <div className="p-2">
                    <p className="text-[11px] font-extrabold truncate">{label}</p>
                    <p className="text-[9.5px] opacity-60 truncate">{sub}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      <ImageCropperModal
        file={cropFile}
        title={currentLanguage === 'en' ? 'Crop Avatar' : 'ضبط وقص الصورة الشخصية'}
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

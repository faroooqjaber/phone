import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  Camera,
  Check,
  Image as ImageIcon,
  Link2,
  Palette,
  Settings,
  Trash2,
  Upload,
} from 'lucide-react';
import { Citizen, PhoneWallpaperId, UserAccount } from '../../types/mdt';
import { getCitizenFullName } from '../../utils/mdtHelpers';
import {
  AVATAR_PRESETS,
  PHONE_WALLPAPERS,
} from '../../utils/phoneThemes';
import { AvatarBadge } from './AvatarBadge';
import { ImageCropperModal } from '../ImageCropperModal';

interface PhoneSettingsAppProps {
  isAdminSession: boolean;
  citizen: Citizen | null;
  adminAccount: UserAccount | null;
  currentAvatarUrl: string;
  currentWallpaperId: PhoneWallpaperId;
  onBack: () => void;
  onSaveAvatar: (avatarUrl: string) => void;
  onSaveWallpaper: (wallpaperId: PhoneWallpaperId) => void;
}

export const PhoneSettingsApp: React.FC<PhoneSettingsAppProps> = ({
  isAdminSession,
  citizen,
  adminAccount,
  currentAvatarUrl,
  currentWallpaperId,
  onBack,
  onSaveAvatar,
  onSaveWallpaper,
}) => {
  const displayName = isAdminSession
    ? adminAccount?.fullName ?? 'المسؤول العام'
    : getCitizenFullName(citizen);

  const [avatarInput, setAvatarInput] = useState(
    currentAvatarUrl.startsWith('data:') || currentAvatarUrl.startsWith('preset:')
      ? ''
      : currentAvatarUrl
  );
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [cropFile, setCropFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
      setUploadError('أدخل رابط صورة يبدأ بـ http:// أو https://');
      return;
    }
    onSaveAvatar(trimmed);
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[#0B0F19]">
      {/* App Header */}
      <div className="px-4 py-3 bg-[#111827] border-b border-slate-800 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-[#0B0F19] border border-slate-800 text-slate-300 hover:text-white"
            aria-label="رجوع"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-slate-700/60 text-slate-200">
              <Settings className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">إعدادات الهاتف</h2>
              <p className="text-[10px] text-slate-400">الصورة الشخصية وخلفيات النظام</p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {/* Profile Photo Section */}
        <section className="p-4 rounded-2xl bg-[#111827] border border-slate-800 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold text-white">
            <Camera className="w-4 h-4 text-sky-400" />
            <span>الصورة الشخصية للهاتف</span>
          </div>

          <div className="flex items-center gap-3.5">
            <AvatarBadge
              avatarUrl={currentAvatarUrl}
              name={displayName}
              sizeClass="w-16 h-16"
              textClass="text-lg"
            />
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-sm font-bold text-white truncate">{displayName}</p>
              <p className="text-[11px] text-slate-400">
                تظهر صورتك في الشاشة الرئيسية، المحادثات، والهوية الرقمية.
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-[11px] font-bold text-white transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>رفع وضبط صورة</span>
                </button>
                {currentAvatarUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setAvatarInput('');
                      onSaveAvatar('');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0B0F19] border border-slate-700 text-[11px] text-slate-300 hover:text-red-300"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>إزالة</span>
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

          {/* Preset Avatars */}
          <div className="space-y-2 pt-2 border-t border-slate-800/80">
            <p className="text-[11px] font-semibold text-slate-400">أو اختر تصميماً جاهزاً:</p>
            <div className="grid grid-cols-6 gap-2">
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
                        : 'border-slate-800 bg-[#0B0F19] hover:border-slate-700'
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

          {/* Direct Image URL */}
          <form onSubmit={handleUrlSubmit} className="space-y-2 pt-2 border-t border-slate-800/80">
            <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400">
              <Link2 className="w-3.5 h-3.5 text-slate-400" />
              <span>أو لصق رابط صورة مباشر (URL)</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                type="url"
                value={avatarInput}
                onChange={(e) => setAvatarInput(e.target.value)}
                placeholder="https://..."
                dir="ltr"
                className="flex-1 min-h-[40px] px-3 py-1.5 rounded-xl bg-[#0B0F19] border border-slate-800 text-xs text-white text-right placeholder:text-slate-600 focus:outline-none focus:border-sky-500"
              />
              <button
                type="submit"
                className="min-h-[40px] px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white shrink-0"
              >
                حفظ
              </button>
            </div>
            {uploadError && <p className="text-[11px] text-red-400">{uploadError}</p>}
          </form>
        </section>

        {/* Wallpapers Section */}
        <section className="p-4 rounded-2xl bg-[#111827] border border-slate-800 space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-white">
              <Palette className="w-4 h-4 text-indigo-400" />
              <span>خلفية الشاشة الرئيسية والقفل</span>
            </div>
            <span className="text-[10px] text-slate-400">5 ثيمات احترافية</span>
          </div>

          <div className="grid grid-cols-1 gap-2.5">
            {PHONE_WALLPAPERS.map((wp) => {
              const active = currentWallpaperId === wp.id;
              return (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() => onSaveWallpaper(wp.id)}
                  className={`w-full p-2.5 rounded-xl border flex items-center justify-between gap-3 text-right transition-all ${
                    active
                      ? `bg-[#0B0F19] border-white/40 ring-1 ${wp.accentRing}`
                      : 'bg-[#0B0F19]/70 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-12 h-14 rounded-lg ${wp.previewClass} border border-white/15 shrink-0 flex items-center justify-center shadow-inner`}
                    >
                      <ImageIcon className="w-4 h-4 text-white/40" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">{wp.name}</p>
                      <p className="text-[11px] text-slate-400 truncate mt-0.5">{wp.subtitle}</p>
                    </div>
                  </div>
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                      active
                        ? 'bg-sky-500 text-white'
                        : 'border border-slate-700 bg-slate-900 text-transparent'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      <ImageCropperModal
        file={cropFile}
        title="ضبط وقص الصورة الشخصية"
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

import React, { useRef, useState } from 'react';
import {
  IdCard,
  ArrowRight,
  Car,
  Home,
  FileWarning,
  HeartPulse,
  KeyRound,
  CheckCircle2,
  ShieldAlert,
  Download,
  Camera,
} from 'lucide-react';
import {
  Citizen,
  CitizenAsset,
  CriminalRecord,
  DEFAULT_JOB_TITLE,
  HealthReport,
  PhoneLanguage,
  PhoneThemeMode,
  Warrant,
} from '../../types/mdt';
import { formatCurrency, formatDateTime, getCitizenFullName } from '../../utils/mdtHelpers';
import { formatIdIssueDate } from '../../utils/idCardGenerator';
import { AVATAR_PRESETS } from '../../utils/phoneThemes';
import {
  getCitizenStatusStyle,
  getRecordStatusStyle,
  getWarrantStatusStyle,
} from '../../utils/statusStyles';
import { CityLogo } from '../CityLogo';
import { CitySkylineBackdrop } from '../CitySkylineBackdrop';
import { NationalIdCardModal } from '../NationalIdCardModal';
import { ImageCropperModal } from '../ImageCropperModal';

interface PhoneCitizenIdAppProps {
  cityName: string;
  cityLogoUrl?: string;
  citizen: Citizen | null;
  assets: CitizenAsset[];
  records: CriminalRecord[];
  warrants: Warrant[];
  healthReports: HealthReport[];
  theme?: PhoneThemeMode;
  language?: PhoneLanguage;
  onBack: () => void;
  onChangePassword: (newPassword: string) => string | null;
  onSaveAvatar?: (avatarUrl: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', text: string) => void;
}

export const PhoneCitizenIdApp: React.FC<PhoneCitizenIdAppProps> = ({
  cityName,
  cityLogoUrl,
  citizen,
  assets,
  records,
  warrants,
  healthReports,
  theme = 'dark',
  language = 'ar',
  onBack,
  onChangePassword,
  onSaveAvatar,
  onNotify,
}) => {
  const isLight = theme === 'light';
  const [tab, setTab] = useState<'health' | 'assets' | 'legal' | 'security'>('health');
  const [newPass, setNewPass] = useState('');
  const [passMsg, setPassMsg] = useState<string | null>(null);
  const [passErr, setPassErr] = useState<string | null>(null);
  const [showIdGenerator, setShowIdGenerator] = useState(false);
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [portraitFailed, setPortraitFailed] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);

  if (!citizen) {
    return (
      <div className="flex-1 flex flex-col bg-[#0B0F19]">
        <div className="px-4 py-3 bg-[#111827] border-b border-slate-800 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-[#0B0F19] border border-slate-800 text-slate-300"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <h2 className="text-sm font-bold text-white">الهوية الرقمية</h2>
        </div>
        <div className="flex-1 flex items-center justify-center p-6 text-center text-xs text-slate-400">
          تتوفر الهوية الرقمية لحسابات المواطنين المسجلين.
        </div>
      </div>
    );
  }

  const myAssets = assets.filter((a) => a.citizenId === citizen.id);
  const myRecords = records.filter((r) => r.citizenId === citizen.id);
  const myWarrants = warrants.filter((w) => w.citizenId === citizen.id);
  const myHealth = healthReports.filter(
    (h) => h.citizenId === citizen.id || h.citizenNationalId === citizen.nationalId
  );

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPassErr(null);
    setPassMsg(null);
    if (!newPass.trim() || newPass.trim().length < 4) {
      setPassErr('يجب أن تكون كلمة السر 4 أحرف على الأقل.');
      return;
    }
    const err = onChangePassword(newPass.trim());
    if (err) {
      setPassErr(err);
      return;
    }
    setNewPass('');
    setPassMsg('تم تحديث كلمة سر الهاتف بنجاح.');
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[#090D16] text-white">
      {/* App Header */}
      <div className="px-4 py-3 border-b flex items-center justify-between shrink-0 backdrop-blur-md bg-[#0F1624]/95 border-slate-800/80">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full border transition-colors bg-white/10 border-white/10 text-slate-200 hover:text-white"
            aria-label={language === 'en' ? 'Back' : 'رجوع'}
          >
            <ArrowRight className={`w-4 h-4 ${language === 'en' ? 'rotate-180' : ''}`} />
          </button>
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-xl bg-amber-500/15 text-amber-500">
              <IdCard className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold">
                {language === 'en' ? 'National ID' : 'الهوية الرقمية'}
              </h2>
              <p className="text-[10px] opacity-60">
                {language === 'en' ? 'Citizen Profile & Health Reports' : 'ملف المواطن والتقارير الصحية'}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Clean White Official National ID Card Preview */}
        {(() => {
          const cleanAvatar = (citizen.avatarUrl ?? '').trim();
          const avatarPreset = cleanAvatar
            ? AVATAR_PRESETS.find((p) => p.id === cleanAvatar)
            : undefined;
          const fullName = getCitizenFullName(citizen);
          const initials = fullName
            .split(/\s+/)
            .slice(0, 2)
            .map((p) => p[0] ?? '')
            .join('');

          return (
            <div className="space-y-2.5">
              <div className="relative rounded-2xl bg-gradient-to-br from-[#0A101D] via-[#0F172A] to-[#11192C] text-white border border-slate-700/80 overflow-hidden shadow-[0_20px_45px_-14px_rgba(0,0,0,0.85)]">
                <CitySkylineBackdrop />

                <div className="relative z-10">
                  <div className="h-1 bg-gradient-to-l from-slate-800 via-amber-500 to-slate-800" />

                  {/* Top Header: [Right: الهوية الوطنية] - [Center: City Logo] - [Left: City Name] */}
                  <div className="px-3.5 py-2.5 border-b border-slate-700/60 grid grid-cols-3 items-center gap-1.5">
                    <div className="text-right min-w-0">
                      <p className="text-[12px] font-extrabold text-white leading-tight truncate">
                        الهوية الوطنية
                      </p>
                      <p className="text-[9px] font-medium text-slate-400 truncate">
                        الأحوال المدنية
                      </p>
                    </div>

                    <div className="flex justify-center">
                      <div className="p-0.5 rounded-lg bg-[#131C2E] border border-amber-500/30">
                        <CityLogo
                          logoUrl={cityLogoUrl}
                          cityName={cityName}
                          size={30}
                          fallbackVariant="mdt"
                          roundedClass="rounded-md"
                        />
                      </div>
                    </div>

                    <div className="text-left min-w-0">
                      <p className="text-[11px] font-extrabold text-white leading-tight truncate">
                        {cityName}
                      </p>
                      <p className="text-[9px] font-medium text-slate-400 truncate">
                        {citizen.generalStatus}
                      </p>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-3.5 flex items-stretch gap-3">
                    {/* Citizen Details (Right) */}
                    <div className="flex-1 min-w-0 space-y-2 text-right">
                      <div className="pb-1.5 border-b border-slate-700/60">
                        <p className="text-[9px] font-semibold text-slate-400">الاسم الكامل</p>
                        <p className="text-xs font-extrabold text-white truncate mt-0.5">
                          {fullName}
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-x-2.5 gap-y-1.5 text-[11px]">
                        <div className="min-w-0">
                          <p className="text-[9px] font-medium text-slate-400">الوظيفة</p>
                          <p className="font-bold text-slate-100 truncate">
                            {citizen.jobTitle?.trim() || DEFAULT_JOB_TITLE}
                          </p>
                        </div>
                        <div className="min-w-0">
                          <p className="text-[9px] font-medium text-slate-400">الولاية / المدينة</p>
                          <p className="font-bold text-slate-200 truncate">
                            {citizen.province?.trim() || cityName}
                          </p>
                        </div>
                        {typeof citizen.age === 'number' && citizen.age > 0 && (
                          <div className="min-w-0">
                            <p className="text-[9px] font-medium text-slate-400">العمر</p>
                            <p className="font-mono-tabular font-bold text-slate-100">
                              {citizen.age} سنة
                            </p>
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-[9px] font-medium text-slate-400">تاريخ الإصدار</p>
                          <p className="font-mono-tabular font-semibold text-slate-300">
                            {formatIdIssueDate(citizen.createdAt)}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Portrait Photo Frame (Left) */}
                    <div className="w-[74px] h-[94px] rounded-xl border border-slate-600/70 bg-[#131C2E] overflow-hidden shrink-0 flex items-center justify-center shadow-inner">
                      {cleanAvatar && !avatarPreset && !portraitFailed ? (
                        <img
                          src={cleanAvatar}
                          alt={fullName}
                          referrerPolicy="no-referrer"
                          onError={() => setPortraitFailed(true)}
                          className="w-full h-full object-cover object-center"
                        />
                      ) : avatarPreset ? (
                        <div
                          className={`w-full h-full ${avatarPreset.bgClass} ${avatarPreset.textClass} flex items-center justify-center text-base font-extrabold`}
                        >
                          {initials || 'ID'}
                        </div>
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-slate-500">
                          <svg viewBox="0 0 64 80" className="w-12 h-14" fill="none">
                            <circle cx="32" cy="26" r="12" fill="currentColor" fillOpacity="0.65" />
                            <path
                              d="M12 68C12 53.5 21 44 32 44C43 44 52 53.5 52 68V74H12V68Z"
                              fill="currentColor"
                              fillOpacity="0.65"
                            />
                          </svg>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card Bottom Strip: National ID + Emblem */}
                  <div className="px-3.5 py-2 bg-[#070B14]/95 border-t border-slate-800/90 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <CityLogo
                        logoUrl={cityLogoUrl}
                        cityName={cityName}
                        size={20}
                        fallbackVariant="mdt"
                        roundedClass="rounded"
                      />
                      <div className="min-w-0">
                        <p className="text-[8px] font-semibold text-slate-400 leading-none">
                          الرقم الوطني
                        </p>
                        <p
                          dir="ltr"
                          className="text-xs font-mono-tabular font-extrabold text-white tracking-wider mt-0.5"
                        >
                          {citizen.nationalId}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded border text-[9px] font-bold shrink-0 ${getCitizenStatusStyle(
                        citizen.generalStatus
                      )}`}
                    >
                      {citizen.generalStatus}
                    </span>
                  </div>
                </div>
              </div>

              {/* Card Export & Photo Controls */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowIdGenerator(true)}
                  className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-xs font-bold text-white transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>توليد وتصدير الهوية (PNG)</span>
                </button>
                {onSaveAvatar && (
                  <>
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      className="min-h-[42px] inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[#111827] hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors whitespace-nowrap shrink-0"
                      title="رفع وضبط الصورة الشخصية للهوية"
                    >
                      <Camera className="w-3.5 h-3.5 text-sky-400" />
                      <span>الصورة</span>
                    </button>
                    <input
                      ref={photoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (file) setCropFile(file);
                      }}
                      className="hidden"
                    />
                  </>
                )}
              </div>
            </div>
          );
        })()}

        {/* Sub Tabs */}
        <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#111827] border border-slate-800">
          <button
            type="button"
            onClick={() => setTab('health')}
            className={`py-2 px-1 rounded-lg text-[10px] font-bold transition-colors ${
              tab === 'health' ? 'bg-emerald-600 text-white' : 'text-slate-400'
            }`}
          >
            الصحة ({myHealth.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('assets')}
            className={`py-2 px-1 rounded-lg text-[10px] font-bold transition-colors ${
              tab === 'assets' ? 'bg-blue-600 text-white' : 'text-slate-400'
            }`}
          >
            الأملاك ({myAssets.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('legal')}
            className={`py-2 px-1 rounded-lg text-[10px] font-bold transition-colors ${
              tab === 'legal' ? 'bg-amber-600 text-white' : 'text-slate-400'
            }`}
          >
            السجلات ({myRecords.length + myWarrants.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('security')}
            className={`py-2 px-1 rounded-lg text-[10px] font-bold transition-colors ${
              tab === 'security' ? 'bg-slate-700 text-white' : 'text-slate-400'
            }`}
          >
            كلمة السر
          </button>
        </div>

        {/* Health Reports Tab */}
        {tab === 'health' && (
          <div className="space-y-2.5">
            {myHealth.length === 0 ? (
              <div className="p-6 rounded-2xl bg-[#111827] border border-slate-800 text-center text-xs text-slate-400">
                لا توجد تقارير صحية مرفوعة في ملفك الطبي.
              </div>
            ) : (
              myHealth.map((rep) => (
                <div
                  key={rep.id}
                  className="p-3.5 rounded-2xl bg-[#111827] border border-emerald-500/25 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                      <HeartPulse className="w-4 h-4" />
                      <span>{rep.reportType}</span>
                    </span>
                    <span className="text-[10px] font-mono-tabular text-slate-400">
                      {formatDateTime(rep.createdAt)}
                    </span>
                  </div>
                  <div className="text-[11px] space-y-1 text-slate-200">
                    <p>
                      <span className="text-slate-400">التشخيص: </span>
                      {rep.diagnosis}
                    </p>
                    <p>
                      <span className="text-slate-400">العلاج والتوصية: </span>
                      {rep.treatment}
                    </p>
                    {rep.notes && (
                      <p className="text-slate-400">ملاحظات: {rep.notes}</p>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-400 pt-1 border-t border-slate-800">
                    الطبيب المسؤول: {rep.doctorName} ({rep.doctorRank})
                  </p>
                </div>
              ))
            )}
          </div>
        )}

        {/* Assets Tab */}
        {tab === 'assets' && (
          <div className="space-y-2.5">
            {myAssets.length === 0 ? (
              <div className="p-6 rounded-2xl bg-[#111827] border border-slate-800 text-center text-xs text-slate-400">
                لا توجد مركبات أو عقارات مسجلة باسمك.
              </div>
            ) : (
              myAssets.map((a) => (
                <div
                  key={a.id}
                  className="p-3.5 rounded-2xl bg-[#111827] border border-slate-800 flex items-start gap-3"
                >
                  <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 shrink-0">
                    {a.type === 'سيارة / مركبة' ? (
                      <Car className="w-4 h-4" />
                    ) : (
                      <Home className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white">{a.name}</p>
                    <p className="text-[10px] text-slate-400">{a.type}</p>
                    {a.notes && <p className="text-[11px] text-slate-300 mt-1">{a.notes}</p>}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Legal Records & Warrants Tab */}
        {tab === 'legal' && (
          <div className="space-y-3">
            {myWarrants.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] font-bold text-red-400 flex items-center gap-1">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>مذكرات المطلوبية ({myWarrants.length})</span>
                </p>
                {myWarrants.map((w) => (
                  <div
                    key={w.id}
                    className="p-3 rounded-xl bg-[#111827] border border-red-500/30 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-white">{w.requestingAgency}</span>
                      <span
                        className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${getWarrantStatusStyle(
                          w.status
                        )}`}
                      >
                        {w.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300">{w.reason}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2">
              <p className="text-[11px] font-bold text-slate-300 flex items-center gap-1">
                <FileWarning className="w-3.5 h-3.5 text-amber-400" />
                <span>المخالفات والأحكام ({myRecords.length})</span>
              </p>
              {myRecords.length === 0 ? (
                <div className="p-6 rounded-2xl bg-[#111827] border border-slate-800 text-center text-xs text-slate-400">
                  سجلك المروري والقضائي نظيف تماماً.
                </div>
              ) : (
                myRecords.map((r) => (
                  <div
                    key={r.id}
                    className="p-3 rounded-xl bg-[#111827] border border-slate-800 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white">{r.charge}</span>
                      <span
                        className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${getRecordStatusStyle(
                          r.status
                        )}`}
                      >
                        {r.status}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-slate-400">
                      <span className="font-mono-tabular text-amber-300">
                        {formatCurrency(r.fineAmount)}
                      </span>
                      {r.jailMonths > 0 && (
                        <>
                          <span>·</span>
                          <span className="font-mono-tabular">{r.jailMonths} شهر سجن</span>
                        </>
                      )}
                      <span>·</span>
                      <span>{r.issuerName}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Security / Change Password Tab */}
        {tab === 'security' && (
          <form
            onSubmit={handlePasswordSubmit}
            className="p-4 rounded-2xl bg-[#111827] border border-slate-800 space-y-3"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-white">
              <KeyRound className="w-4 h-4 text-amber-400" />
              <span>تغيير كلمة سر الهاتف</span>
            </div>
            <input
              type="password"
              required
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              placeholder="كلمة السر الجديدة (4 أحرف فأكثر)"
              dir="ltr"
              className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#0B0F19] border border-slate-800 text-xs text-white text-right"
            />
            {passErr && (
              <p className="text-[11px] text-red-400">{passErr}</p>
            )}
            {passMsg && (
              <p className="text-[11px] text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{passMsg}</span>
              </p>
            )}
            <button
              type="submit"
              className="w-full min-h-[42px] rounded-xl bg-amber-600 hover:bg-amber-500 text-xs font-bold text-white"
            >
              حفظ كلمة السر الجديدة
            </button>
          </form>
        )}
      </div>

      <NationalIdCardModal
        open={showIdGenerator}
        citizen={citizen}
        cityName={cityName}
        cityLogoUrl={cityLogoUrl}
        canEditPhoto={Boolean(onSaveAvatar)}
        onSaveAvatar={onSaveAvatar}
        onNotify={onNotify}
        onClose={() => setShowIdGenerator(false)}
      />

      <ImageCropperModal
        file={cropFile}
        title="ضبط وقص صورة الهوية الوطنية"
        shape="square"
        maxDataUrlLength={63000}
        onCancel={() => setCropFile(null)}
        onConfirm={(croppedUrl) => {
          setCropFile(null);
          setPortraitFailed(false);
          onSaveAvatar?.(croppedUrl);
        }}
      />
    </div>
  );
};

import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  Camera,
  Car,
  CheckCircle2,
  Download,
  FileWarning,
  HeartPulse,
  Home,
  IdCard,
  KeyRound,
  ShieldAlert,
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
  const isEn = language === 'en';
  const [tab, setTab] = useState<'health' | 'assets' | 'legal' | 'security'>('health');
  const [newPass, setNewPass] = useState('');
  const [passMsg, setPassMsg] = useState<string | null>(null);
  const [passErr, setPassErr] = useState<string | null>(null);
  const [showIdGenerator, setShowIdGenerator] = useState(false);
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [portraitFailed, setPortraitFailed] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const cardSurface = isLight
    ? 'bg-white border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.04)]'
    : 'bg-[#1C1C1E] border-white/[0.08]';

  const inputSurface = isLight
    ? 'bg-[#F2F2F7] border-slate-200 text-slate-900 placeholder:text-slate-400'
    : 'bg-black/60 border-white/10 text-white placeholder:text-slate-500';

  if (!citizen) {
    return (
      <div
        className={`flex-1 flex flex-col ${
          isLight ? 'bg-[#F2F2F7] text-slate-900' : 'bg-[#000000] text-white'
        }`}
      >
        <div
          className={`px-4 py-3 border-b flex items-center gap-2.5 backdrop-blur-xl ${
            isLight ? 'bg-white/85 border-slate-200/90' : 'bg-[#1C1C1E]/85 border-white/10'
          }`}
        >
          <button
            type="button"
            onClick={onBack}
            className={`w-8 h-8 flex items-center justify-center rounded-full ${
              isLight ? 'bg-slate-100 text-slate-700' : 'bg-white/10 text-slate-200'
            }`}
          >
            <ArrowRight className={`w-4 h-4 ${isEn ? 'rotate-180' : ''}`} />
          </button>
          <h2 className="text-[15px] font-black">{isEn ? 'Digital Wallet & ID' : 'الهوية الرقمية'}</h2>
        </div>
        <div className="flex-1 flex items-center justify-center p-6 text-center text-xs opacity-60">
          {isEn
            ? 'Digital National ID is available for registered citizen accounts.'
            : 'تتوفر الهوية الرقمية لحسابات المواطنين المسجلين.'}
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
      setPassErr(
        isEn ? 'Password must be at least 4 characters.' : 'يجب أن تكون كلمة السر 4 أحرف على الأقل.'
      );
      return;
    }
    const err = onChangePassword(newPass.trim());
    if (err) {
      setPassErr(err);
      return;
    }
    setNewPass('');
    setPassMsg(isEn ? 'Phone password updated.' : 'تم تحديث كلمة سر الهاتف بنجاح.');
  };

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
    <div
      className={`flex-1 flex flex-col overflow-hidden ${
        isLight ? 'bg-[#F2F2F7] text-slate-900' : 'bg-[#000000] text-white'
      }`}
    >
      {/* iOS Frosted Header */}
      <div
        className={`px-4 py-3 border-b flex items-center justify-between shrink-0 backdrop-blur-xl ${
          isLight ? 'bg-white/85 border-slate-200/90' : 'bg-[#1C1C1E]/85 border-white/10'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className={`w-8 h-8 flex items-center justify-center rounded-full transition-colors ${
              isLight
                ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                : 'bg-white/10 text-slate-200 hover:bg-white/20'
            }`}
            aria-label={isEn ? 'Back' : 'رجوع'}
          >
            <ArrowRight className={`w-4 h-4 ${isEn ? 'rotate-180' : ''}`} />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shadow-sm">
              <IdCard className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-[15px] font-black leading-tight">
                {isEn ? 'Digital ID Wallet' : 'الهوية الرقمية'}
              </h2>
              <p className="text-[10px] opacity-60 font-medium">
                {isEn ? 'Civil Registry, Health & Assets' : 'ملف المواطن والتقارير والأملاك'}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Official Apple Wallet National ID Pass (Crisp Dark Credential Pass) */}
        <div className="space-y-2.5">
          <div className="relative rounded-2xl bg-gradient-to-br from-[#0A101D] via-[#0F172A] to-[#11192C] text-white border border-slate-700/80 overflow-hidden shadow-[0_18px_38px_-14px_rgba(0,0,0,0.55)]">
            <CitySkylineBackdrop />

            <div className="relative z-10">
              <div className="h-1 bg-gradient-to-l from-slate-800 via-amber-500 to-slate-800" />

              {/* Top Header */}
              <div className="px-3.5 py-2.5 border-b border-slate-700/60 grid grid-cols-3 items-center gap-1.5">
                <div className="text-right min-w-0">
                  <p className="text-[12px] font-extrabold text-white leading-tight truncate">
                    {isEn ? 'National ID' : 'الهوية الوطنية'}
                  </p>
                  <p className="text-[9px] font-medium text-slate-400 truncate">
                    {isEn ? 'Civil Affairs' : 'الأحوال المدنية'}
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
                <div className="flex-1 min-w-0 space-y-2 text-right">
                  <div className="pb-1.5 border-b border-slate-700/60">
                    <p className="text-[9px] font-semibold text-slate-400">
                      {isEn ? 'Full Name' : 'الاسم الكامل'}
                    </p>
                    <p className="text-xs font-extrabold text-white truncate mt-0.5">{fullName}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-x-2.5 gap-y-1.5 text-[11px]">
                    <div className="min-w-0">
                      <p className="text-[9px] font-medium text-slate-400">
                        {isEn ? 'Occupation' : 'الوظيفة'}
                      </p>
                      <p className="font-bold text-slate-100 truncate">
                        {citizen.jobTitle?.trim() || DEFAULT_JOB_TITLE}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[9px] font-medium text-slate-400">
                        {isEn ? 'Province' : 'الولاية / المدينة'}
                      </p>
                      <p className="font-bold text-slate-200 truncate">
                        {citizen.province?.trim() || cityName}
                      </p>
                    </div>
                    {typeof citizen.age === 'number' && citizen.age > 0 && (
                      <div className="min-w-0">
                        <p className="text-[9px] font-medium text-slate-400">
                          {isEn ? 'Age' : 'العمر'}
                        </p>
                        <p className="font-mono-tabular font-bold text-slate-100">
                          {citizen.age} {isEn ? 'yrs' : 'سنة'}
                        </p>
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-[9px] font-medium text-slate-400">
                        {isEn ? 'Issued' : 'تاريخ الإصدار'}
                      </p>
                      <p className="font-mono-tabular font-semibold text-slate-300">
                        {formatIdIssueDate(citizen.createdAt)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Portrait */}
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

              {/* Card Bottom Strip */}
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
                      {isEn ? 'National ID' : 'الرقم الوطني'}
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
                  className={`px-2 py-0.5 rounded-full border text-[9px] font-bold shrink-0 ${getCitizenStatusStyle(
                    citizen.generalStatus
                  )}`}
                >
                  {citizen.generalStatus}
                </span>
              </div>
            </div>
          </div>

          {/* Export & Photo Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowIdGenerator(true)}
              className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black transition-colors whitespace-nowrap shadow-sm"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>{isEn ? 'Export Official ID (PNG)' : 'توليد وتصدير الهوية (PNG)'}</span>
            </button>
            {onSaveAvatar && (
              <>
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${cardSurface}`}
                  title={isEn ? 'Upload ID Portrait' : 'رفع وضبط الصورة الشخصية للهوية'}
                >
                  <Camera className="w-3.5 h-3.5 text-sky-500" />
                  <span>{isEn ? 'Photo' : 'الصورة'}</span>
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

        {/* iOS Segmented Sub Tabs */}
        <div
          className={`grid grid-cols-4 gap-1 p-1 rounded-xl border ${
            isLight ? 'bg-slate-200/70 border-slate-200/90' : 'bg-[#1C1C1E] border-white/[0.08]'
          }`}
        >
          {(
            [
              {
                id: 'health',
                label: isEn ? `Health (${myHealth.length})` : `الصحة (${myHealth.length})`,
                activeClass: isLight
                  ? 'bg-white text-emerald-600 shadow-sm'
                  : 'bg-emerald-600 text-white shadow',
              },
              {
                id: 'assets',
                label: isEn ? `Assets (${myAssets.length})` : `الأملاك (${myAssets.length})`,
                activeClass: isLight
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'bg-blue-600 text-white shadow',
              },
              {
                id: 'legal',
                label: isEn
                  ? `Legal (${myRecords.length + myWarrants.length})`
                  : `السجلات (${myRecords.length + myWarrants.length})`,
                activeClass: isLight
                  ? 'bg-white text-amber-600 shadow-sm'
                  : 'bg-amber-600 text-white shadow',
              },
              {
                id: 'security',
                label: isEn ? 'Password' : 'كلمة السر',
                activeClass: isLight
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'bg-[#2C2C2E] text-white shadow',
              },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`py-2 px-1 rounded-lg text-[10px] font-extrabold transition-all truncate ${
                tab === item.id ? item.activeClass : 'opacity-60 hover:opacity-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Health Reports Tab */}
        {tab === 'health' && (
          <div className="space-y-2.5">
            {myHealth.length === 0 ? (
              <div className={`p-6 rounded-2xl border text-center text-xs opacity-60 ${cardSurface}`}>
                {isEn
                  ? 'No medical reports recorded on file.'
                  : 'لا توجد تقارير صحية مرفوعة في ملفك الطبي.'}
              </div>
            ) : (
              myHealth.map((rep) => (
                <div
                  key={rep.id}
                  className={`p-3.5 rounded-2xl border space-y-2 ${cardSurface}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-500">
                      <HeartPulse className="w-4 h-4" />
                      <span>{rep.reportType}</span>
                    </span>
                    <span className="text-[10px] font-mono-tabular opacity-55">
                      {formatDateTime(rep.createdAt)}
                    </span>
                  </div>
                  <div className="text-[11px] space-y-1">
                    <p>
                      <span className="opacity-60 font-semibold">
                        {isEn ? 'Diagnosis: ' : 'التشخيص: '}
                      </span>
                      {rep.diagnosis}
                    </p>
                    <p>
                      <span className="opacity-60 font-semibold">
                        {isEn ? 'Treatment: ' : 'العلاج والتوصية: '}
                      </span>
                      {rep.treatment}
                    </p>
                    {rep.notes && (
                      <p className="opacity-65">
                        {isEn ? `Notes: ${rep.notes}` : `ملاحظات: ${rep.notes}`}
                      </p>
                    )}
                  </div>
                  <p
                    className={`text-[10px] opacity-60 pt-1.5 border-t ${
                      isLight ? 'border-slate-200/80' : 'border-white/[0.08]'
                    }`}
                  >
                    {isEn ? 'Physician' : 'الطبيب المسؤول'}: {rep.doctorName} ({rep.doctorRank})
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
              <div className={`p-6 rounded-2xl border text-center text-xs opacity-60 ${cardSurface}`}>
                {isEn
                  ? 'No registered vehicles or properties.'
                  : 'لا توجد مركبات أو عقارات مسجلة باسمك.'}
              </div>
            ) : (
              myAssets.map((a) => (
                <div
                  key={a.id}
                  className={`p-3.5 rounded-2xl border flex items-start gap-3 ${cardSurface}`}
                >
                  <div className="p-2.5 rounded-xl bg-blue-500/15 text-blue-500 shrink-0">
                    {a.type === 'سيارة / مركبة' ? (
                      <Car className="w-4 h-4" />
                    ) : (
                      <Home className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold">{a.name}</p>
                    <p className="text-[10px] opacity-60">{a.type}</p>
                    {a.notes && <p className="text-[11px] opacity-80 mt-1">{a.notes}</p>}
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
                <p className="text-[11px] font-extrabold text-rose-500 flex items-center gap-1 px-1">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>
                    {isEn ? `Warrants (${myWarrants.length})` : `مذكرات المطلوبية (${myWarrants.length})`}
                  </span>
                </p>
                {myWarrants.map((w) => (
                  <div
                    key={w.id}
                    className={`p-3.5 rounded-2xl border space-y-1 ${cardSurface}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold">{w.requestingAgency}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${getWarrantStatusStyle(
                          w.status
                        )}`}
                      >
                        {w.status}
                      </span>
                    </div>
                    <p className="text-[11px] opacity-80">{w.reason}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2">
              <p className="text-[11px] font-extrabold opacity-75 flex items-center gap-1 px-1">
                <FileWarning className="w-3.5 h-3.5 text-amber-500" />
                <span>
                  {isEn ? `Citations & Verdicts (${myRecords.length})` : `المخالفات والأحكام (${myRecords.length})`}
                </span>
              </p>
              {myRecords.length === 0 ? (
                <div className={`p-6 rounded-2xl border text-center text-xs opacity-60 ${cardSurface}`}>
                  {isEn ? 'Your legal record is completely clean.' : 'سجلك المروري والقضائي نظيف تماماً.'}
                </div>
              ) : (
                myRecords.map((r) => (
                  <div
                    key={r.id}
                    className={`p-3.5 rounded-2xl border space-y-1.5 ${cardSurface}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold">{r.charge}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${getRecordStatusStyle(
                          r.status
                        )}`}
                      >
                        {r.status}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[10px] opacity-65">
                      <span className="font-mono-tabular font-bold text-amber-500">
                        {formatCurrency(r.fineAmount)}
                      </span>
                      {r.jailMonths > 0 && (
                        <>
                          <span>·</span>
                          <span className="font-mono-tabular">
                            {r.jailMonths} {isEn ? 'mo' : 'شهر سجن'}
                          </span>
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
            className={`p-4 rounded-2xl border space-y-3 ${cardSurface}`}
          >
            <div className="flex items-center gap-2 text-xs font-extrabold">
              <KeyRound className="w-4 h-4 text-amber-500" />
              <span>{isEn ? 'Change Unified Account Password' : 'تغيير كلمة سر الهاتف الموحدة'}</span>
            </div>
            <input
              type="password"
              required
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              placeholder={isEn ? 'New password (min 4 chars)' : 'كلمة السر الجديدة (4 أحرف فأكثر)'}
              dir="ltr"
              className={`w-full min-h-[42px] px-3 py-2 rounded-xl border text-xs focus:outline-none focus:border-amber-500 ${
                isEn ? 'text-left' : 'text-right'
              } ${inputSurface}`}
            />
            {passErr && <p className="text-[11px] font-semibold text-rose-500">{passErr}</p>}
            {passMsg && (
              <p className="text-[11px] font-semibold text-emerald-500 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{passMsg}</span>
              </p>
            )}
            <button
              type="submit"
              className="w-full min-h-[42px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black transition-colors"
            >
              {isEn ? 'Save New Password' : 'حفظ كلمة السر الجديدة'}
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
        title={isEn ? 'Crop National ID Portrait' : 'ضبط وقص صورة الهوية الوطنية'}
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

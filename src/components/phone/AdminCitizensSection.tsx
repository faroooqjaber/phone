import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  Lock,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Unlock,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  Citizen,
  CitizenStatus,
  DEFAULT_JOB_TITLE,
  JobDefinition,
  Province,
} from '../../types/mdt';
import {
  copyTextToClipboard,
  formatCitizenDataForCopy,
  formatCurrency,
  formatRemainingJailCountdown,
  generateCitizenPassword,
  getCitizenFullName,
  isCitizenCurrentlyJailed,
} from '../../utils/mdtHelpers';
import { getCitizenStatusStyle } from '../../utils/statusStyles';
import { ConfirmDialog } from '../ConfirmDialog';
import { AvatarBadge } from './AvatarBadge';

interface AdminCitizensSectionProps {
  cityName: string;
  citizens: Citizen[];
  provinces: string[];
  jobs: JobDefinition[];
  isLight?: boolean;
  onCreateCitizen: (payload: {
    firstName: string;
    secondName: string;
    age: number;
    province: Province;
    password?: string;
    phonePin?: string;
    jobId?: string;
    jobTitle?: string;
  }) => Citizen;
  onUpdateCitizen: (
    citizenId: string,
    updates: {
      firstName: string;
      secondName: string;
      age: number;
      province: Province;
      generalStatus: CitizenStatus;
      password?: string;
      jobId?: string;
      jobTitle?: string;
    }
  ) => void;
  onDeleteCitizen?: (citizenId: string) => void;
  onOpenCitizen: (citizenId: string) => void;
  onAdminUpdateCitizenPin: (citizenId: string, newPin: string) => string | null;
  onSetCitizenJail?: (payload: {
    citizenId: string;
    isJailed: boolean;
    reason?: string;
    durationMinutes?: number;
  }) => Promise<string | null> | string | null;
}

export const AdminCitizensSection: React.FC<AdminCitizensSectionProps> = ({
  cityName,
  citizens,
  provinces,
  jobs,
  isLight = false,
  onCreateCitizen,
  onUpdateCitizen,
  onDeleteCitizen,
  onOpenCitizen,
  onAdminUpdateCitizenPin,
  onSetCitizenJail,
}) => {
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'jailed' | 'clear' | 'flagged'>('all');
  const [revealedPassIds, setRevealedPassIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [bannerFeedback, setBannerFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
    citizen?: Citizen;
  } | null>(null);

  // Add / Edit Modal
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingCitizen, setEditingCitizen] = useState<Citizen | null>(null);
  const [firstName, setFirstName] = useState('');
  const [secondName, setSecondName] = useState('');
  const [age, setAge] = useState(25);
  const [province, setProvince] = useState<Province>(provinces[0] ?? 'لوس سانتوس');
  const [generalStatus, setGeneralStatus] = useState<CitizenStatus>('سليم');
  const [jobId, setJobId] = useState('');
  const [preservedJobTitle, setPreservedJobTitle] = useState('');
  const [password, setPassword] = useState(() => generateCitizenPassword());
  const [phonePin, setPhonePin] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Delete Confirm
  const [deleteTarget, setDeleteTarget] = useState<Citizen | null>(null);

  // Jail Modal
  const [jailTarget, setJailTarget] = useState<Citizen | null>(null);
  const [jailReason, setJailReason] = useState('');
  const [jailDurationMinutes, setJailDurationMinutes] = useState(15);

  const metrics = useMemo(() => {
    const jailed = citizens.filter((c) => isCitizenCurrentlyJailed(c)).length;
    const flagged = citizens.filter((c) => c.generalStatus !== 'سليم').length;
    const withPin = citizens.filter((c) => /^\d{4}$/.test(c.phonePin ?? '')).length;
    return { total: citizens.length, jailed, flagged, withPin };
  }, [citizens]);

  const filteredCitizens = useMemo(() => {
    const q = search.trim().toLowerCase();
    return citizens
      .filter((c) => {
        const jailed = isCitizenCurrentlyJailed(c);
        if (filterMode === 'jailed' && !jailed) return false;
        if (filterMode === 'clear' && (c.generalStatus !== 'سليم' || jailed)) return false;
        if (filterMode === 'flagged' && c.generalStatus === 'سليم') return false;
        if (!q) return true;
        return (
          getCitizenFullName(c).toLowerCase().includes(q) ||
          c.nationalId.toLowerCase().includes(q) ||
          c.province.toLowerCase().includes(q) ||
          (c.jobTitle ?? '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [citizens, search, filterMode]);

  const handleCopyCitizen = async (citizen: Citizen) => {
    const ok = await copyTextToClipboard(formatCitizenDataForCopy(citizen, cityName));
    if (ok) {
      setCopiedId(citizen.id);
      setBannerFeedback({
        type: 'success',
        text: `تم نسخ بيانات المواطن ${getCitizenFullName(citizen)} (#${citizen.nationalId}) بنجاح.`,
      });
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === citizen.id ? null : prev));
      }, 2200);
    } else {
      setBannerFeedback({
        type: 'error',
        text: 'تعذر نسخ البيانات تلقائياً — يرجى المحاولة مرة أخرى.',
      });
    }
  };

  const openAddModal = () => {
    setEditingCitizen(null);
    setFirstName('');
    setSecondName('');
    setAge(25);
    setProvince(provinces[0] ?? 'لوس سانتوس');
    setGeneralStatus('سليم');
    setJobId('');
    setPreservedJobTitle('');
    setPassword(generateCitizenPassword());
    setPhonePin('');
    setFormError(null);
    setShowFormModal(true);
  };

  const openEditModal = (c: Citizen) => {
    setEditingCitizen(c);
    setFirstName(c.firstName ?? '');
    setSecondName(c.secondName ?? '');
    setAge(c.age ?? 25);
    setProvince(c.province ?? provinces[0] ?? 'لوس سانتوس');
    setGeneralStatus(c.generalStatus ?? 'سليم');
    const cJobTitle = c.jobTitle?.trim() || '';
    if (c.jobId && jobs.some((j) => j.id === c.jobId)) {
      setJobId(c.jobId);
      setPreservedJobTitle('');
    } else if (cJobTitle && cJobTitle !== DEFAULT_JOB_TITLE) {
      const matched = jobs.find((j) => j.name === cJobTitle);
      if (matched) {
        setJobId(matched.id);
        setPreservedJobTitle('');
      } else {
        setJobId('__preserved__');
        setPreservedJobTitle(cJobTitle);
      }
    } else {
      setJobId('');
      setPreservedJobTitle('');
    }
    setPassword(c.password?.trim() || generateCitizenPassword());
    setPhonePin(c.phonePin?.trim() || '');
    setFormError(null);
    setShowFormModal(true);
  };

  const handleSubmitCitizenForm = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!firstName.trim() || !secondName.trim()) {
      setFormError('يرجى إدخال الاسم الأول والاسم الثاني.');
      return;
    }
    const cleanPass = password.trim();
    if (cleanPass.length < 4) {
      setFormError('يجب أن تتكون كلمة السر الموحدة من 4 أحرف/أرقام على الأقل.');
      return;
    }
    const cleanPin = phonePin.trim();
    if (cleanPin && !/^\d{4}$/.test(cleanPin)) {
      setFormError('رمز قفل الهاتف (PIN) يجب أن يتكون من 4 أرقام أو يُترك فارغاً.');
      return;
    }
    const selectedJob =
      jobId && jobId !== '__preserved__' ? jobs.find((j) => j.id === jobId) : undefined;
    const resolvedJobId = selectedJob?.id ?? '';
    const resolvedJobTitle = selectedJob
      ? selectedJob.name
      : jobId === '__preserved__' && preservedJobTitle
        ? preservedJobTitle
        : DEFAULT_JOB_TITLE;

    if (editingCitizen) {
      onUpdateCitizen(editingCitizen.id, {
        firstName: firstName.trim(),
        secondName: secondName.trim(),
        age: Math.max(16, Math.min(100, Number(age) || 25)),
        province,
        generalStatus,
        password: cleanPass,
        jobId: resolvedJobId,
        jobTitle: resolvedJobTitle,
      });
      if (cleanPin && cleanPin !== (editingCitizen.phonePin ?? '').trim()) {
        onAdminUpdateCitizenPin(editingCitizen.id, cleanPin);
      }
      setBannerFeedback({
        type: 'success',
        text: `تم تحديث بيانات المواطن ${firstName.trim()} ${secondName.trim()} بنجاح.`,
      });
    } else {
      const created = onCreateCitizen({
        firstName: firstName.trim(),
        secondName: secondName.trim(),
        age: Math.max(16, Math.min(100, Number(age) || 25)),
        province,
        password: cleanPass,
        ...(cleanPin ? { phonePin: cleanPin } : {}),
        jobId: resolvedJobId,
        jobTitle: resolvedJobTitle,
      });
      setBannerFeedback({
        type: 'success',
        text: `تم إنشاء ملف المواطن ${getCitizenFullName(created)} برقم وطني #${created.nationalId}.`,
        citizen: created,
      });
    }
    setShowFormModal(false);
  };

  const handleConfirmJail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jailTarget || !onSetCitizenJail) return;
    const err = await onSetCitizenJail({
      citizenId: jailTarget.id,
      isJailed: true,
      reason: jailReason.trim() || 'أمر سجن إداري',
      durationMinutes: Math.max(0, Number(jailDurationMinutes) || 0),
    });
    if (err) {
      setBannerFeedback({ type: 'error', text: err });
    } else {
      setBannerFeedback({
        type: 'success',
        text: `تم تفعيل السجن على المواطن ${getCitizenFullName(jailTarget)} بنجاح.`,
      });
    }
    setJailTarget(null);
    setJailReason('');
  };

  const provinceOptions = editingCitizen
    ? Array.from(new Set([...provinces, editingCitizen.province]))
    : provinces;

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      {/* Header */}
      <div
        className={`rounded-2xl border p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          isLight ? 'bg-white border-slate-200 shadow-sm' : 'bg-[#111827] border-slate-800'
        }`}
      >
        <div className="space-y-1">
          <h2
            className={`text-lg sm:text-xl font-black flex items-center gap-2 ${
              isLight ? 'text-slate-900' : 'text-white'
            }`}
          >
            <Users className={`w-5 h-5 ${isLight ? 'text-indigo-600' : 'text-indigo-400'}`} />
            <span>إدارة المواطنون</span>
          </h2>
          <p className={`text-xs sm:text-sm ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
            إضافة، تعديل، حذف، سجن وإفراج، ونسخ بيانات أي مواطن بضغطة زر واحدة.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-extrabold text-white shadow-lg shadow-indigo-600/20 transition-colors shrink-0"
        >
          <UserPlus className="w-4 h-4" />
          <span>إضافة مواطن جديد</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'إجمالي المواطنين', value: metrics.total, tone: isLight ? 'text-slate-900' : 'text-white' },
          { label: 'مسجونون حالياً', value: metrics.jailed, tone: isLight ? 'text-rose-600' : 'text-rose-400' },
          { label: 'مطلوبون / محكومون', value: metrics.flagged, tone: isLight ? 'text-amber-600' : 'text-amber-400' },
          { label: 'رموز PIN مفعّلة', value: metrics.withPin, tone: isLight ? 'text-emerald-600' : 'text-emerald-400' },
        ].map((stat) => (
          <div
            key={stat.label}
            className={`p-3.5 rounded-2xl border ${
              isLight ? 'bg-white border-slate-200 shadow-sm' : 'bg-[#111827] border-slate-800'
            }`}
          >
            <p className={`text-[11px] font-semibold ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
              {stat.label}
            </p>
            <p className={`text-xl font-mono-tabular font-black mt-1 ${stat.tone}`}>{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Feedback Banner (with instant Copy action for newly created citizen) */}
      {bannerFeedback && (
        <div
          className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 text-xs font-bold ${
            bannerFeedback.type === 'success'
              ? isLight
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-emerald-500/15 border-emerald-500/35 text-emerald-200'
              : isLight
                ? 'bg-rose-50 border-rose-200 text-rose-800'
                : 'bg-rose-500/15 border-rose-500/35 text-rose-200'
          }`}
        >
          <span>{bannerFeedback.text}</span>
          <div className="flex items-center gap-2">
            {bannerFeedback.citizen && (
              <button
                type="button"
                onClick={() => handleCopyCitizen(bannerFeedback.citizen!)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>نسخ بياناته</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setBannerFeedback(null)}
              className="p-1 opacity-75 hover:opacity-100"
              aria-label="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Search & Filter Controls */}
      <div
        className={`rounded-2xl border p-4 space-y-3 ${
          isLight ? 'bg-white border-slate-200 shadow-sm' : 'bg-[#111827] border-slate-800'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث بالاسم، الرقم الوطني، المحافظة، أو الوظيفة..."
              className={`w-full min-h-[42px] pr-10 pl-4 py-2 rounded-xl border text-sm focus:outline-none focus:border-indigo-500 ${
                isLight
                  ? 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400'
                  : 'bg-[#0B0F19] border-slate-700 text-white placeholder:text-slate-500'
              }`}
            />
          </div>

          <div
            className={`flex flex-wrap items-center gap-1 p-1 rounded-xl border ${
              isLight ? 'bg-slate-100 border-slate-200' : 'bg-[#0B0F19] border-slate-800'
            }`}
          >
            {(
              [
                { id: 'all', label: `الكل (${metrics.total})` },
                { id: 'jailed', label: `مسجونون (${metrics.jailed})` },
                { id: 'clear', label: 'سليمون' },
                { id: 'flagged', label: `مطلوب/محكوم (${metrics.flagged})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                  filterMode === tab.id
                    ? 'bg-indigo-600 text-white'
                    : isLight
                      ? 'text-slate-600 hover:text-slate-900'
                      : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Citizens List */}
        {filteredCitizens.length === 0 ? (
          <div
            className={`py-12 text-center text-xs rounded-xl border ${
              isLight
                ? 'bg-slate-50 border-slate-200 text-slate-500'
                : 'bg-[#0B0F19] border-slate-800 text-slate-400'
            }`}
          >
            لا يوجد مواطنون مطابقون لخيارات البحث أو التصفية الحالية.
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredCitizens.map((cit) => {
              const jailed = isCitizenCurrentlyJailed(cit);
              const revealed = Boolean(revealedPassIds[cit.id]);
              const isCopied = copiedId === cit.id;

              return (
                <div
                  key={cit.id}
                  className={`p-3.5 sm:p-4 rounded-xl border flex flex-col xl:flex-row xl:items-center justify-between gap-3.5 transition-colors ${
                    jailed
                      ? isLight
                        ? 'bg-rose-50/60 border-rose-200'
                        : 'bg-rose-950/15 border-rose-500/35'
                      : isLight
                        ? 'bg-slate-50 border-slate-200 hover:border-slate-300'
                        : 'bg-[#0B0F19] border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <AvatarBadge
                      avatarUrl={cit.avatarUrl}
                      name={getCitizenFullName(cit)}
                      sizeClass="w-11 h-11"
                      textClass="text-xs"
                    />
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-sm font-extrabold ${
                            isLight ? 'text-slate-900' : 'text-white'
                          }`}
                        >
                          {getCitizenFullName(cit)}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-mono-tabular font-bold ${
                            isLight ? 'bg-slate-200 text-sky-700' : 'bg-slate-800 text-sky-300'
                          }`}
                        >
                          #{cit.nationalId}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold ${getCitizenStatusStyle(
                            cit.generalStatus
                          )}`}
                        >
                          {cit.generalStatus}
                        </span>
                        {jailed && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-rose-500/40 bg-rose-500/20 text-[11px] font-bold text-rose-300">
                            <Lock className="w-3 h-3" />
                            <span>
                              مسجون ({formatRemainingJailCountdown(cit.jailEndsAt)})
                            </span>
                          </span>
                        )}
                      </div>

                      <div
                        className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] ${
                          isLight ? 'text-slate-600' : 'text-slate-400'
                        }`}
                      >
                        <span>{cit.province}</span>
                        <span>· {cit.age} سنة</span>
                        <span>· {cit.jobTitle?.trim() || DEFAULT_JOB_TITLE}</span>
                        <span className="font-mono-tabular text-emerald-400 font-bold">
                          · {formatCurrency(cit.balance ?? 0)}
                        </span>
                        <span className="font-mono-tabular">
                          · PIN: {cit.phonePin?.trim() || 'غير مُعيّن'}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono-tabular">
                          · كلمة السر: {revealed ? cit.password || '—' : '••••••'}
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedPassIds((prev) => ({ ...prev, [cit.id]: !prev[cit.id] }))
                            }
                            className="p-0.5 hover:text-white"
                            aria-label={revealed ? 'إخفاء كلمة السر' : 'إظهار كلمة السر'}
                          >
                            {revealed ? (
                              <EyeOff className="w-3 h-3" />
                            ) : (
                              <Eye className="w-3 h-3" />
                            )}
                          </button>
                        </span>
                      </div>

                      {jailed && cit.jailReason && (
                        <p className="text-[11px] text-rose-300/90">
                          سبب السجن: {cit.jailReason}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Direct Actions Row */}
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopyCitizen(cit)}
                      className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors ${
                        isCopied
                          ? 'bg-emerald-600 border-emerald-500 text-white'
                          : isLight
                            ? 'bg-white hover:bg-slate-100 border-slate-300 text-slate-800'
                            : 'bg-slate-800/80 hover:bg-slate-700 border-slate-700 text-slate-100'
                      }`}
                    >
                      {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{isCopied ? 'تم النسخ' : 'نسخ'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditModal(cit)}
                      className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors ${
                        isLight
                          ? 'bg-white hover:bg-blue-50 border-blue-200 text-blue-700'
                          : 'bg-blue-500/10 hover:bg-blue-500/20 border-blue-500/30 text-blue-300'
                      }`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>تعديل</span>
                    </button>

                    {onSetCitizenJail && (
                      jailed ? (
                        <button
                          type="button"
                          onClick={async () => {
                            const err = await onSetCitizenJail({
                              citizenId: cit.id,
                              isJailed: false,
                            });
                            if (err) {
                              setBannerFeedback({ type: 'error', text: err });
                            } else {
                              setBannerFeedback({
                                type: 'success',
                                text: `تم فك السجن عن ${getCitizenFullName(cit)}.`,
                              });
                            }
                          }}
                          className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white transition-colors"
                        >
                          <Unlock className="w-3.5 h-3.5" />
                          <span>فك السجن</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setJailTarget(cit);
                            setJailReason('');
                            setJailDurationMinutes(15);
                          }}
                          className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors ${
                            isLight
                              ? 'bg-rose-50 hover:bg-rose-100 border-rose-200 text-rose-700'
                              : 'bg-rose-500/15 hover:bg-rose-500/25 border-rose-500/35 text-rose-300'
                          }`}
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>سجن</span>
                        </button>
                      )
                    )}

                    <button
                      type="button"
                      onClick={() => onOpenCitizen(cit.id)}
                      className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors ${
                        isLight
                          ? 'bg-white hover:bg-slate-100 border-slate-300 text-slate-700'
                          : 'bg-slate-800/60 hover:bg-slate-700 border-slate-700 text-slate-300'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>الملف</span>
                    </button>

                    {onDeleteCitizen && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(cit)}
                        className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors ${
                          isLight
                            ? 'bg-white hover:bg-red-50 border-red-200 text-red-700'
                            : 'bg-red-500/10 hover:bg-red-500/20 border-red-500/30 text-red-300'
                        }`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>حذف</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Citizen Modal */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-5">
          <div
            role="dialog"
            aria-modal="true"
            className={`w-full max-w-xl rounded-2xl border shadow-2xl overflow-hidden ${
              isLight
                ? 'bg-white border-slate-200 text-slate-900'
                : 'bg-[#111827] border-slate-700 text-white'
            }`}
          >
            <div
              className={`px-5 py-4 border-b flex items-center justify-between ${
                isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#0B0F19] border-slate-800'
              }`}
            >
              <h3 className="text-base font-black flex items-center gap-2">
                {editingCitizen ? (
                  <>
                    <Edit3 className="w-4 h-4 text-blue-400" />
                    <span>تعديل بيانات المواطن ({getCitizenFullName(editingCitizen)})</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4 text-indigo-400" />
                    <span>إضافة مواطن جديد</span>
                  </>
                )}
              </h3>
              <button
                type="button"
                onClick={() => setShowFormModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-800/30"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitCitizenForm} className="p-5 space-y-4 max-h-[82vh] overflow-y-auto">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-xs font-bold text-rose-300">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">الاسم الأول</label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="مثال: أحمد"
                    className={`w-full min-h-[42px] px-3 py-2 rounded-xl border text-sm ${
                      isLight
                        ? 'bg-slate-50 border-slate-300 text-slate-900'
                        : 'bg-[#0B0F19] border-slate-700 text-white'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">الاسم الثاني</label>
                  <input
                    type="text"
                    required
                    value={secondName}
                    onChange={(e) => setSecondName(e.target.value)}
                    placeholder="مثال: الحربي"
                    className={`w-full min-h-[42px] px-3 py-2 rounded-xl border text-sm ${
                      isLight
                        ? 'bg-slate-50 border-slate-300 text-slate-900'
                        : 'bg-[#0B0F19] border-slate-700 text-white'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">العمر</label>
                  <input
                    type="number"
                    min={16}
                    max={100}
                    required
                    value={age}
                    onChange={(e) => setAge(Number(e.target.value))}
                    className={`w-full min-h-[42px] px-3 py-2 rounded-xl border text-sm font-mono-tabular ${
                      isLight
                        ? 'bg-slate-50 border-slate-300 text-slate-900'
                        : 'bg-[#0B0F19] border-slate-700 text-white'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">المحافظة</label>
                  <select
                    value={province}
                    onChange={(e) => setProvince(e.target.value as Province)}
                    className={`w-full min-h-[42px] px-3 py-2 rounded-xl border text-sm ${
                      isLight
                        ? 'bg-slate-50 border-slate-300 text-slate-900'
                        : 'bg-[#0B0F19] border-slate-700 text-white'
                    }`}
                  >
                    {provinceOptions.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                {editingCitizen && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1">الحالة العامة</label>
                    <select
                      value={generalStatus}
                      onChange={(e) => setGeneralStatus(e.target.value as CitizenStatus)}
                      className={`w-full min-h-[42px] px-3 py-2 rounded-xl border text-sm ${
                        isLight
                          ? 'bg-slate-50 border-slate-300 text-slate-900'
                          : 'bg-[#0B0F19] border-slate-700 text-white'
                      }`}
                    >
                      <option value="سليم">سليم</option>
                      <option value="مطلوب للشرطة">مطلوب للشرطة</option>
                      <option value="مطلوب للقضاء">مطلوب للقضاء</option>
                      <option value="محكوم">محكوم</option>
                    </select>
                  </div>
                )}

                <div className={editingCitizen ? '' : 'sm:col-span-2'}>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">الوظيفة</label>
                  <select
                    value={jobId}
                    onChange={(e) => setJobId(e.target.value)}
                    className={`w-full min-h-[42px] px-3 py-2 rounded-xl border text-sm ${
                      isLight
                        ? 'bg-slate-50 border-slate-300 text-slate-900'
                        : 'bg-[#0B0F19] border-slate-700 text-white'
                    }`}
                  >
                    <option value="">{DEFAULT_JOB_TITLE}</option>
                    {jobId === '__preserved__' && preservedJobTitle && (
                      <option value="__preserved__">{preservedJobTitle} (محفوظة)</option>
                    )}
                    {jobs.map((j) => (
                      <option key={j.id} value={j.id}>
                        {j.name}
                        {j.sector ? ` — ${j.sector}` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    كلمة السر الموحدة (للهاتف وبوابة MDT)
                  </label>
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <KeyRound className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        minLength={4}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        dir="ltr"
                        className={`w-full min-h-[42px] pr-9 pl-3 py-2 rounded-xl border text-sm font-mono-tabular text-right ${
                          isLight
                            ? 'bg-slate-50 border-slate-300 text-slate-900'
                            : 'bg-[#0B0F19] border-slate-700 text-white'
                        }`}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setPassword(generateCitizenPassword())}
                      className={`min-h-[42px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold shrink-0 ${
                        isLight
                          ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800'
                          : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
                      }`}
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-amber-400" />
                      <span>توليد</span>
                    </button>
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    رمز قفل الهاتف (PIN من 4 أرقام — اختياري)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      dir="ltr"
                      value={phonePin}
                      onChange={(e) => setPhonePin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="يُعدّه المواطن عند فتح الهاتف أو أدخله هنا"
                      className={`flex-1 min-h-[42px] px-3 py-2 rounded-xl border text-sm font-mono-tabular text-right ${
                        isLight
                          ? 'bg-slate-50 border-slate-300 text-slate-900'
                          : 'bg-[#0B0F19] border-slate-700 text-white'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setPhonePin(String(Math.floor(1000 + Math.random() * 9000)))}
                      className={`min-h-[42px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold shrink-0 ${
                        isLight
                          ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800'
                          : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
                      }`}
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>توليد PIN</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
                  className={`min-h-[42px] px-4 py-2 rounded-xl border text-xs font-bold ${
                    isLight
                      ? 'border-slate-300 text-slate-700 hover:bg-slate-100'
                      : 'border-slate-700 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-extrabold text-white"
                >
                  {editingCitizen ? 'حفظ التعديلات' : 'إنشاء المواطن'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Jail Citizen Modal */}
      {jailTarget && onSetCitizenJail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-5">
          <div
            role="dialog"
            aria-modal="true"
            className={`w-full max-w-md rounded-2xl border shadow-2xl overflow-hidden ${
              isLight
                ? 'bg-white border-slate-200 text-slate-900'
                : 'bg-[#111827] border-slate-700 text-white'
            }`}
          >
            <div
              className={`px-5 py-4 border-b flex items-center justify-between ${
                isLight ? 'bg-rose-50 border-rose-200' : 'bg-[#0B0F19] border-slate-800'
              }`}
            >
              <h3 className="text-sm font-black flex items-center gap-2 text-rose-400">
                <Lock className="w-4 h-4" />
                <span>سجن المواطن: {getCitizenFullName(jailTarget)}</span>
              </h3>
              <button
                type="button"
                onClick={() => setJailTarget(null)}
                className="p-1.5 rounded-lg hover:bg-slate-800/30"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleConfirmJail} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">سبب السجن</label>
                <input
                  type="text"
                  required
                  value={jailReason}
                  onChange={(e) => setJailReason(e.target.value)}
                  placeholder="اكتب سبب السجن أو الحكم..."
                  className={`w-full min-h-[42px] px-3 py-2 rounded-xl border text-sm ${
                    isLight
                      ? 'bg-slate-50 border-slate-300 text-slate-900'
                      : 'bg-[#0B0F19] border-slate-700 text-white'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">
                  مدة السجن بالدقائق (0 = مفتوح حتى فك السجن)
                </label>
                <input
                  type="number"
                  min={0}
                  max={525600}
                  value={jailDurationMinutes}
                  onChange={(e) => setJailDurationMinutes(Math.max(0, Number(e.target.value) || 0))}
                  className={`w-full min-h-[42px] px-3 py-2 rounded-xl border text-sm font-mono-tabular ${
                    isLight
                      ? 'bg-slate-50 border-slate-300 text-slate-900'
                      : 'bg-[#0B0F19] border-slate-700 text-white'
                  }`}
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {[
                    { label: '5 د', mins: 5 },
                    { label: '15 د', mins: 15 },
                    { label: '30 د', mins: 30 },
                    { label: '60 د', mins: 60 },
                    { label: 'مفتوح', mins: 0 },
                  ].map((p) => (
                    <button
                      key={p.mins}
                      type="button"
                      onClick={() => setJailDurationMinutes(p.mins)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold ${
                        jailDurationMinutes === p.mins
                          ? 'bg-rose-600 border-rose-500 text-white'
                          : isLight
                            ? 'bg-slate-100 border-slate-300 text-slate-700'
                            : 'bg-[#0B0F19] border-slate-700 text-slate-300'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setJailTarget(null)}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-700 text-xs font-bold text-slate-300"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-extrabold text-white"
                >
                  تأكيد السجن
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Citizen Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="تأكيد حذف ملف المواطن"
        message={
          deleteTarget
            ? `سيتم حذف المواطن "${getCitizenFullName(deleteTarget)}" (#${deleteTarget.nationalId}) وكافة سجلاته وممتلكاته وتعاميمه وحساباته المرتبطة بشكل نهائي.`
            : ''
        }
        confirmLabel="تأكيد الحذف النهائي"
        danger={true}
        onConfirm={() => {
          if (deleteTarget && onDeleteCitizen) {
            onDeleteCitizen(deleteTarget.id);
            setBannerFeedback({
              type: 'success',
              text: `تم حذف ملف المواطن ${getCitizenFullName(deleteTarget)} بنجاح.`,
            });
          }
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

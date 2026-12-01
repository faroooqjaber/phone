import React, { useState } from 'react';
import { UserPlus, Search, Eye, Edit3, Trash2, X, RefreshCw, KeyRound, CheckCircle2, Copy } from 'lucide-react';
import { Citizen, CitizenStatus, DEFAULT_JOB_TITLE, JobDefinition, Province } from '../types/mdt';
import { formatDateTime, generateCitizenPassword, getCitizenFullName } from '../utils/mdtHelpers';
import { getCitizenStatusStyle } from '../utils/statusStyles';
import { ConfirmDialog } from './ConfirmDialog';

interface CitizensViewProps {
  citizens: Citizen[];
  provinces: string[];
  jobs: JobDefinition[];
  isAdmin: boolean;
  canManageCitizens: boolean;
  onOpenCitizen: (citizenId: string) => void;
  onCopyCitizenCredentials: (citizen: Citizen) => void;
  onCreateCitizen: (payload: {
    firstName: string;
    secondName: string;
    age: number;
    province: Province;
    password?: string;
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
  onDeleteCitizen: (citizenId: string) => void;
}

export const CitizensView: React.FC<CitizensViewProps> = ({
  citizens,
  provinces,
  jobs,
  isAdmin,
  canManageCitizens,
  onOpenCitizen,
  onCopyCitizenCredentials,
  onCreateCitizen,
  onUpdateCitizen,
  onDeleteCitizen,
}) => {
  const [query, setQuery] = useState('');
  const [provinceFilter, setProvinceFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [jobFilter, setJobFilter] = useState<string>('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingCitizen, setEditingCitizen] = useState<Citizen | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Citizen | null>(null);
  const [createdCitizenBanner, setCreatedCitizenBanner] = useState<Citizen | null>(null);

  // Form states
  const [firstName, setFirstName] = useState('');
  const [secondName, setSecondName] = useState('');
  const [age, setAge] = useState(24);
  const [province, setProvince] = useState<Province>(provinces[0] ?? 'لوس سانتوس');
  const [generalStatus, setGeneralStatus] = useState<CitizenStatus>('سليم');
  const [password, setPassword] = useState('');
  const [jobId, setJobId] = useState('');
  const [preservedJobTitle, setPreservedJobTitle] = useState('');

  const filtered = citizens.filter((c) => {
    const q = query.trim().toLowerCase();
    const cJobTitle = c.jobTitle?.trim() || DEFAULT_JOB_TITLE;
    const matchesSearch =
      !q ||
      c.firstName.toLowerCase().includes(q) ||
      c.secondName.toLowerCase().includes(q) ||
      `${c.firstName} ${c.secondName}`.toLowerCase().includes(q) ||
      c.nationalId.includes(q) ||
      cJobTitle.toLowerCase().includes(q);
    const matchesProvince = provinceFilter === 'all' || c.province === provinceFilter;
    const matchesStatus = statusFilter === 'all' || c.generalStatus === statusFilter;
    const matchesJob =
      jobFilter === 'all'
        ? true
        : jobFilter === '__default__'
          ? cJobTitle === DEFAULT_JOB_TITLE
          : c.jobId === jobFilter ||
            jobs.find((j) => j.id === jobFilter)?.name === cJobTitle;
    return matchesSearch && matchesProvince && matchesStatus && matchesJob;
  });

  const openCreate = () => {
    setEditingCitizen(null);
    setFirstName('');
    setSecondName('');
    setAge(24);
    setProvince(provinces[0] ?? 'لوس سانتوس');
    setPassword(generateCitizenPassword());
    setJobId('');
    setPreservedJobTitle('');
    setShowCreateModal(true);
  };

  const openEdit = (c: Citizen) => {
    setEditingCitizen(c);
    setFirstName(c.firstName ?? '');
    setSecondName(c.secondName ?? '');
    setAge(c.age ?? 18);
    setProvince(c.province ?? provinces[0] ?? 'لوس سانتوس');
    setGeneralStatus(c.generalStatus ?? 'آمن');
    setPassword(c.password ?? '');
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
    setShowCreateModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageCitizens) return;
    if (!firstName.trim() || !secondName.trim()) return;
    const cleanPass = password.trim();
    if (cleanPass.length < 4) return;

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
        age: Number(age) || 18,
        province,
        generalStatus,
        password: cleanPass,
        jobId: resolvedJobId,
        jobTitle: resolvedJobTitle,
      });
    } else {
      const created = onCreateCitizen({
        firstName: firstName.trim(),
        secondName: secondName.trim(),
        age: Number(age) || 18,
        province,
        password: cleanPass,
        jobId: resolvedJobId,
        jobTitle: resolvedJobTitle,
      });
      setCreatedCitizenBanner(created);
    }
    setShowCreateModal(false);
  };

  const provinceOptions = Array.from(
    new Set(editingCitizen ? [...provinces, editingCitizen.province] : provinces)
  );

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-white">سجل المواطنين والهوية المدنية</h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            الاستعلام الفوري عن الهويات الوطنية (6 أرقام) والسوابق المرتبطة بكل مواطن
          </p>
        </div>

        {canManageCitizens && (
          <button
            type="button"
            onClick={openCreate}
            className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            <span>إضافة مواطن جديد</span>
          </button>
        )}
      </div>

      {createdCitizenBanner && (
        <div className="p-3.5 sm:p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-bold text-white">
                تم إنشاء ملف المواطن: {getCitizenFullName(createdCitizenBanner)}
              </p>
              <p className="text-slate-300">
                الرقم الوطني (اسم المستخدم الموحد):{' '}
                <span className="font-mono-tabular font-bold text-blue-300">
                  {createdCitizenBanner.nationalId}
                </span>{' '}
                · كلمة السر الشخصية:{' '}
                <span className="font-mono-tabular font-bold text-emerald-300">
                  {createdCitizenBanner.password}
                </span>{' '}
                · الوظيفة:{' '}
                <span className="font-semibold text-amber-300">
                  {createdCitizenBanner.jobTitle?.trim() || DEFAULT_JOB_TITLE}
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCreatedCitizenBanner(null)}
            className="self-end sm:self-center text-slate-400 hover:text-white p-1"
            aria-label="إخلاق التنبيه"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filters Bar */}
      <div className="p-3 sm:p-4 rounded-xl bg-[#111827] border border-slate-800 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2.5 sm:gap-3">
        <div className="sm:col-span-2 relative">
          <Search className="w-4 h-4 text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="بحث بالاسم، الرقم الوطني، أو الوظيفة..."
            className="w-full min-h-[44px] sm:min-h-0 pr-10 pl-4 py-2 rounded-lg bg-[#0B0F19] border border-slate-800 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>

        <select
          value={provinceFilter}
          onChange={(e) => setProvinceFilter(e.target.value)}
          className="min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-800 text-sm text-slate-200 focus:outline-none focus:border-blue-500"
        >
          <option value="all">كل المحافظات</option>
          {provinces.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>

        <select
          value={jobFilter}
          onChange={(e) => setJobFilter(e.target.value)}
          className="min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-800 text-sm text-slate-200 focus:outline-none focus:border-blue-500"
        >
          <option value="all">كل الوظائف</option>
          <option value="__default__">{DEFAULT_JOB_TITLE}</option>
          {jobs.map((j) => (
            <option key={j.id} value={j.id}>
              {j.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-800 text-sm text-slate-200 focus:outline-none focus:border-blue-500"
        >
          <option value="all">كل الحالات</option>
          <option value="سليم">سليم</option>
          <option value="مطلوب للشرطة">مطلوب للشرطة</option>
          <option value="مطلوب للقضاء">مطلوب للقضاء</option>
          <option value="محكوم">محكوم</option>
        </select>
      </div>

      {/* Mobile Cards (< md) */}
      <div className="md:hidden space-y-3">
        {filtered.length === 0 ? (
          <div className="p-8 rounded-xl bg-[#111827] border border-slate-800 text-center text-sm text-slate-400">
            لا توجد نتائج مطابقة للبحث الحالي.
          </div>
        ) : (
          filtered.map((c) => (
            <div
              key={c.id}
              className="p-4 rounded-xl bg-[#111827] border border-slate-800 space-y-3"
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="min-w-0">
                  <p className="text-base font-bold text-white truncate">{getCitizenFullName(c)}</p>
                  <p className="text-xs font-mono-tabular font-semibold text-blue-300 mt-0.5">
                    الرقم الوطني: #{c.nationalId}
                  </p>
                </div>
                <span
                  className={`inline-flex px-2.5 py-0.5 rounded-md border text-xs font-semibold shrink-0 ${getCitizenStatusStyle(
                    c.generalStatus
                  )}`}
                >
                  {c.generalStatus}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800/80 text-xs">
                <div>
                  <span className="text-slate-400">المحافظة: </span>
                  <span className="text-slate-200 font-medium">{c.province}</span>
                </div>
                <div>
                  <span className="text-slate-400">العمر: </span>
                  <span className="font-mono-tabular text-slate-200">{c.age} سنة</span>
                </div>
                <div className="col-span-2">
                  <span className="text-slate-400">الوظيفة: </span>
                  <span className="text-amber-300 font-semibold">
                    {c.jobTitle?.trim() || DEFAULT_JOB_TITLE}
                  </span>
                </div>
                <div className="col-span-2 text-slate-500 font-mono-tabular">
                  تاريخ القيد: {formatDateTime(c.createdAt)}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onOpenCitizen(c.id)}
                  className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white transition-colors"
                >
                  <Eye className="w-4 h-4" />
                  <span>فتح الملف</span>
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => onCopyCitizenCredentials(c)}
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 rounded-lg border border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/20 text-xs font-semibold text-emerald-300 transition-colors shrink-0"
                    title="نسخ الرقم الوطني وكلمة السر"
                    aria-label="نسخ بيانات دخول المواطن"
                  >
                    <Copy className="w-4 h-4" />
                    <span>نسخ الدخول</span>
                  </button>
                )}
                {canManageCitizens && (
                  <>
                    <button
                      type="button"
                      onClick={() => openEdit(c)}
                      className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center px-3 rounded-lg border border-slate-700 text-slate-200 hover:text-amber-300 hover:border-amber-500/50 transition-colors"
                      title="تعديل بيانات المواطن"
                      aria-label="تعديل بيانات المواطن"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(c)}
                      className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center px-3 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/15 transition-colors"
                      title="حذف المواطن"
                      aria-label="حذف المواطن"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Citizens Table (md+) */}
      <div className="hidden md:block rounded-xl bg-[#111827] border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-[#0B0F19] border-b border-slate-800 text-xs font-semibold text-slate-400">
                <th className="py-3.5 px-4">الرقم الوطني</th>
                <th className="py-3.5 px-4">الاسم الكامل</th>
                <th className="py-3.5 px-4">الوظيفة</th>
                <th className="py-3.5 px-4">العمر</th>
                <th className="py-3.5 px-4">المحافظة</th>
                <th className="py-3.5 px-4">الحالة العامة</th>
                <th className="py-3.5 px-4">تاريخ القيد</th>
                <th className="py-3.5 px-4 text-left">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    لا توجد نتائج مطابقة للبحث الحالي.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-800/35 transition-colors">
                    <td className="py-3 px-4 font-mono-tabular font-semibold text-blue-300">
                      {c.nationalId}
                    </td>
                    <td className="py-3 px-4 font-semibold text-white">
                      {getCitizenFullName(c)}
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold text-amber-300">
                      {c.jobTitle?.trim() || DEFAULT_JOB_TITLE}
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-slate-300">{c.age}</td>
                    <td className="py-3 px-4 text-slate-300">{c.province}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-md border text-xs font-semibold ${getCitizenStatusStyle(
                          c.generalStatus
                        )}`}
                      >
                        {c.generalStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs font-mono-tabular text-slate-400">
                      {formatDateTime(c.createdAt)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenCitizen(c.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>فتح الملف</span>
                        </button>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => onCopyCitizenCredentials(c)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/20 text-xs font-semibold text-emerald-300 transition-colors whitespace-nowrap"
                            title="نسخ الرقم الوطني وكلمة السر"
                            aria-label="نسخ بيانات دخول المواطن"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span>نسخ الدخول</span>
                          </button>
                        )}
                        {canManageCitizens && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEdit(c)}
                              className="p-1.5 rounded-lg border border-slate-700 text-slate-300 hover:text-amber-300 hover:border-amber-500/50 transition-colors"
                              title="تعديل بيانات المواطن"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(c)}
                              className="p-1.5 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/15 hover:border-red-500/60 transition-colors"
                              title="حذف المواطن"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Citizen Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="w-[95vw] sm:w-full max-w-lg max-h-[88vh] flex flex-col rounded-xl bg-[#111827] border border-slate-800 shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 bg-[#0B0F19] border-b border-slate-800 shrink-0">
              <h3 className="text-sm sm:text-base font-bold text-white truncate">
                {editingCitizen ? 'تعديل بيانات المواطن' : 'إضافة مواطن جديد للسجل المدني'}
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-white min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-slate-800 shrink-0"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    الاسم الأول
                  </label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="مثال: خالد"
                    className="w-full min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    الاسم الثاني
                  </label>
                  <input
                    type="text"
                    required
                    value={secondName}
                    onChange={(e) => setSecondName(e.target.value)}
                    placeholder="مثال: الشمري"
                    className="w-full min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">العمر</label>
                  <input
                    type="number"
                    min={16}
                    max={100}
                    required
                    value={age}
                    onChange={(e) => setAge(Number(e.target.value))}
                    className="w-full min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white font-mono-tabular focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    المحافظة
                  </label>
                  <select
                    value={province}
                    onChange={(e) => setProvince(e.target.value as Province)}
                    className="w-full min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-500"
                  >
                    {provinceOptions.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  الوظيفة المعتمدة
                </label>
                <select
                  value={jobId}
                  onChange={(e) => setJobId(e.target.value)}
                  className="w-full min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-500"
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

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  كلمة السر الشخصية الموحدة (للهاتف وبوابة العمل MDT)
                </label>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <KeyRound className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      minLength={4}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="4 أحرف أو أرقام على الأقل"
                      dir="ltr"
                      className="w-full min-h-[44px] sm:min-h-0 pr-9 pl-3.5 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm font-mono-tabular text-white text-right focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setPassword(generateCitizenPassword())}
                    className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 bg-[#0B0F19] hover:bg-slate-800 text-xs font-semibold text-slate-200 whitespace-nowrap"
                    title="توليد كلمة سر عشوائية"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-amber-400" />
                    <span>توليد</span>
                  </button>
                </div>
              </div>

              {editingCitizen ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      الرقم الوطني (ثابت)
                    </label>
                    <input
                      type="text"
                      readOnly
                      value={editingCitizen.nationalId}
                      className="w-full min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-lg bg-[#0B0F19]/60 border border-slate-800 text-sm font-mono-tabular text-slate-400 cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      الحالة العامة
                    </label>
                    <select
                      value={generalStatus}
                      onChange={(e) => setGeneralStatus(e.target.value as CitizenStatus)}
                      className="w-full min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm text-white"
                    >
                      <option value="سليم">سليم</option>
                      <option value="مطلوب للشرطة">مطلوب للشرطة</option>
                      <option value="مطلوب للقضاء">مطلوب للقضاء</option>
                      <option value="محكوم">محكوم</option>
                    </select>
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-lg bg-[#0B0F19] border border-slate-800 text-xs text-slate-400 leading-relaxed">
                  الرقم الوطني: يتم توليده <strong className="text-slate-200">تلقائياً وعشوائياً</strong>{' '}
                  من 6 أرقام غير مكررة فور حفظ ملف المواطن، ويُستخدم مع كلمة السر أعلاه لدخول الهاتف وبوابة العمل.
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2 rounded-lg border border-slate-700 text-xs font-semibold text-slate-300 hover:bg-slate-800"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white"
                >
                  {editingCitizen ? 'حفظ التعديلات' : 'إنشاء ملف المواطن'}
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
        message={`هل أنت متأكد من حذف المواطن (${getCitizenFullName(deleteTarget)}) ذي الرقم الوطني (${
          deleteTarget?.nationalId ?? ''
        })؟ سيتم حذف كافة قيوده ومخالفاته ومذكراته وأملاكه بشكل نهائي.`}
        confirmLabel="نعم، حذف المواطن"
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteCitizen(deleteTarget.id);
          }
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

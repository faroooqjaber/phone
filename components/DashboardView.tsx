import React from 'react';
import {
  Users,
  Siren,
  FileText,
  ShieldCheck,
  Check,
  Ban,
  ArrowUpLeft,
  Gavel,
  HeartPulse,
  Landmark,
  PhoneCall,
} from 'lucide-react';
import {
  AgencyType,
  Citizen,
  CriminalRecord,
  EmergencyReport,
  EntityAccount,
  EntityTransaction,
  HealthOfficer,
  HealthReport,
  PoliceOfficer,
  Warrant,
  WarrantStatus,
} from '../types/mdt';
import { formatCurrency, formatDateTime, getCitizenFullName } from '../utils/mdtHelpers';
import {
  getEmergencyReportStatusStyle,
  getRecordStatusStyle,
  getSeverityStyle,
} from '../utils/statusStyles';

export type MdtNavTab =
  | 'dashboard'
  | 'reports'
  | 'citizens'
  | 'records'
  | 'warrants'
  | 'roster'
  | 'health_roster'
  | 'health_reports'
  | 'live_support_ledger'
  | 'admin';

interface DashboardViewProps {
  cityName: string;
  currentAgency: AgencyType;
  citizens: Citizen[];
  warrants: Warrant[];
  records: CriminalRecord[];
  roster: PoliceOfficer[];
  healthRoster: HealthOfficer[];
  emergencyReports: EmergencyReport[];
  healthReports: HealthReport[];
  entityAccounts?: EntityAccount[];
  entityTransactions?: EntityTransaction[];
  canManageWarrants: boolean;
  onOpenCitizen: (citizenId: string) => void;
  onUpdateWarrantStatus: (warrantId: string, status: WarrantStatus) => void;
  onNavigate: (tab: MdtNavTab) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  cityName,
  currentAgency,
  citizens,
  warrants,
  records,
  roster,
  healthRoster,
  emergencyReports,
  healthReports,
  entityAccounts = [],
  entityTransactions = [],
  canManageWarrants,
  onOpenCitizen,
  onUpdateWarrantStatus,
  onNavigate,
}) => {
  const activeWarrants = warrants.filter((w) => w.status === 'نشط');
  const priorityWarrants = [...activeWarrants].sort((a, b) => {
    const rankMap = { 'خطير جداً': 4, عالي: 3, متوسط: 2, منخفض: 1 };
    return rankMap[b.severity] - rankMap[a.severity];
  });
  const recentRecords = [...records].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const onDutyOfficers = roster.filter(
    (o) => o.status === 'Available' || o.status === 'Busy'
  ).length;
  const onDutyMedics = healthRoster.filter(
    (o) => o.status === 'Available' || o.status === 'Busy'
  ).length;
  const openHealthReports911 = emergencyReports.filter(
    (r) => r.agency === 'health' && r.status !== 'مغلق'
  );
  const openPoliceReports911 = emergencyReports.filter(
    (r) => r.agency === 'police' && r.status !== 'مغلق'
  );
  const recentHealthMedical = [...healthReports].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );

  const ministryAccounts = entityAccounts.filter((acc) => {
    if (acc.type !== 'ministry') return false;
    if (currentAgency === 'admin') return true;
    return acc.linkedAgency === currentAgency;
  });

  const renderMinistryTreasuryStrip = () => {
    if (ministryAccounts.length === 0) return null;
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {ministryAccounts.map((acc) => {
          const latestTxs = entityTransactions
            .filter((t) => t.accountId === acc.id)
            .slice(0, 3);
          return (
            <div
              key={acc.id}
              className="p-4 sm:p-5 rounded-xl bg-gradient-to-br from-[#0f2438] via-[#111827] to-[#0B0F19] border border-sky-500/35 shadow-lg space-y-2.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold text-sky-300">
                    <Landmark className="w-4 h-4" />
                    <span>ميزانية وخزينة الجهة — {acc.name}</span>
                  </div>
                  <p className="text-[11px] font-mono-tabular text-slate-400 mt-0.5">
                    رقم الحساب: {acc.accountNumber}
                  </p>
                </div>
                <div className="text-left">
                  <p className="text-[11px] text-slate-400">الرصيد المتاح</p>
                  <p className="text-2xl sm:text-3xl font-black font-mono-tabular text-emerald-400 tracking-tight">
                    {formatCurrency(acc.balance)}
                  </p>
                </div>
              </div>
              {latestTxs.length > 0 && (
                <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center gap-3 text-[11px] text-slate-300">
                  <span className="text-slate-500">أحدث الحركات:</span>
                  {latestTxs.map((tx) => (
                    <span
                      key={tx.id}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#0B0F19] border border-slate-800"
                    >
                      <span>{tx.actorName}</span>
                      <span
                        className={`font-mono-tabular font-bold ${
                          tx.direction === 'withdraw' ? 'text-amber-400' : 'text-emerald-400'
                        }`}
                      >
                        {tx.direction === 'withdraw' ? '-' : '+'}
                        {formatCurrency(tx.amount)}
                      </span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  if (currentAgency === 'health') {
    return (
      <div className="space-y-5 sm:space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
          <div>
            <h1 className="text-lg sm:text-2xl font-bold text-white">
              مركز طوارئ وزارة الصحة — {cityName}
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
              متابعة بلاغات الإسعاف الواردة، انتشار الفرق الطبية، والتقارير الصحية الصادرة
            </p>
          </div>
        </div>

        {renderMinistryTreasuryStrip()}

        {/* 4 Health KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="p-3.5 sm:p-5 rounded-xl bg-[#111827] border border-slate-800 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-medium text-slate-400">بلاغات الإسعاف المفتوحة</p>
              <p className="text-xl sm:text-2xl font-bold font-mono-tabular text-rose-400 mt-1">
                {openHealthReports911.length}
              </p>
            </div>
            <div className="p-2.5 sm:p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 shrink-0">
              <PhoneCall className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          </div>

          <div className="p-3.5 sm:p-5 rounded-xl bg-[#111827] border border-slate-800 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-medium text-slate-400">المسعفون في الميدان</p>
              <p className="text-xl sm:text-2xl font-bold font-mono-tabular text-emerald-400 mt-1">
                {onDutyMedics} / {healthRoster.length}
              </p>
            </div>
            <div className="p-2.5 sm:p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 shrink-0">
              <HeartPulse className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          </div>

          <div className="p-3.5 sm:p-5 rounded-xl bg-[#111827] border border-slate-800 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-medium text-slate-400">التقارير الصحية</p>
              <p className="text-xl sm:text-2xl font-bold font-mono-tabular text-sky-400 mt-1">
                {healthReports.length}
              </p>
            </div>
            <div className="p-2.5 sm:p-3 rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-400 shrink-0">
              <FileText className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          </div>

          <div className="p-3.5 sm:p-5 rounded-xl bg-[#111827] border border-slate-800 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-medium text-slate-400">إجمالي المواطنين</p>
              <p className="text-xl sm:text-2xl font-bold font-mono-tabular text-white mt-1">
                {citizens.length}
              </p>
            </div>
            <div className="p-2.5 sm:p-3 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 shrink-0">
              <Users className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 sm:gap-6">
          <section className="xl:col-span-7 rounded-xl bg-[#111827] border border-slate-800 overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-800 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-white">أحدث البلاغات الإسعافية الواردة</h2>
                <p className="text-xs text-slate-400 mt-0.5">بلاغات الطوارئ الموجهة لوزارة الصحة</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('reports')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300"
              >
                <span>قسم البلاغات</span>
                <ArrowUpLeft className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="divide-y divide-slate-800/80">
              {openHealthReports911.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-400">
                  لا توجد بلاغات إسعافية مفتوحة حالياً.
                </div>
              ) : (
                openHealthReports911.slice(0, 6).map((rep) => (
                  <div key={rep.id} className="p-4 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-white">{rep.title}</span>
                      <span
                        className={`px-2 py-0.5 rounded border text-xs font-semibold ${getEmergencyReportStatusStyle(
                          rep.status
                        )}`}
                      >
                        {rep.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 line-clamp-2">{rep.details}</p>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span>الموقع: {rep.location}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        المبلغ: {rep.reporterName} (#{rep.reporterNationalId})
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="xl:col-span-5 rounded-xl bg-[#111827] border border-slate-800 overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-800 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-white">آخر التقارير الطبية المرفوعة</h2>
                <p className="text-xs text-slate-400 mt-0.5">مرتبطة بالسجل المدني للمواطنين</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('health_reports')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300"
              >
                <span>عرض الكل</span>
                <ArrowUpLeft className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="divide-y divide-slate-800/80">
              {recentHealthMedical.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-400">
                  لا توجد تقارير صحية مسجلة حتى الآن.
                </div>
              ) : (
                recentHealthMedical.slice(0, 6).map((hr) => {
                  const cit = citizens.find((c) => c.id === hr.citizenId);
                  return (
                    <div key={hr.id} className="p-4 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => cit && onOpenCitizen(cit.id)}
                          className="text-sm font-bold text-white hover:text-emerald-400"
                        >
                          {getCitizenFullName(cit)}
                        </button>
                        <span className="text-xs font-mono-tabular text-emerald-400">
                          #{hr.citizenNationalId}
                        </span>
                      </div>
                      <p className="text-xs text-slate-200 font-semibold">{hr.reportType}</p>
                      <p className="text-xs text-slate-400 line-clamp-1">{hr.diagnosis}</p>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
        <div>
          <h1 className="text-lg sm:text-2xl font-bold text-white">
            مركز القيادة والعمليات — {cityName}
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            نظرة شاملة وفورية على البلاغات النشطة، السجلات الجنائية، وحالة الانتشار الأمني
          </p>
        </div>
        {(currentAgency === 'police' || currentAgency === 'admin') && (
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-rose-600/15 border border-rose-500/30 text-xs font-bold text-rose-300 hover:bg-rose-600/25 transition-colors self-start sm:self-auto"
          >
            <PhoneCall className="w-4 h-4" />
            <span>
              بلاغات 911 الواردة ({openPoliceReports911.length})
            </span>
          </button>
        )}
      </div>

      {renderMinistryTreasuryStrip()}

      {/* 4 KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-3.5 sm:p-5 rounded-xl bg-[#111827] border border-slate-800 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-medium text-slate-400 leading-snug">
              إجمالي المواطنين
            </p>
            <p className="text-xl sm:text-2xl font-bold font-mono-tabular text-white mt-1">
              {citizens.length}
            </p>
          </div>
          <div className="p-2.5 sm:p-3 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 shrink-0">
            <Users className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>

        <div className="p-3.5 sm:p-5 rounded-xl bg-[#111827] border border-slate-800 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-medium text-slate-400 leading-snug">
              المطلوبون النشطون
            </p>
            <p className="text-xl sm:text-2xl font-bold font-mono-tabular text-red-400 mt-1">
              {activeWarrants.length}
            </p>
          </div>
          <div className="p-2.5 sm:p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 shrink-0">
            <Siren className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>

        <div className="p-3.5 sm:p-5 rounded-xl bg-[#111827] border border-slate-800 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-medium text-slate-400 leading-snug">
              المخالفات والأحكام
            </p>
            <p className="text-xl sm:text-2xl font-bold font-mono-tabular text-amber-400 mt-1">
              {records.length}
            </p>
          </div>
          <div className="p-2.5 sm:p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 shrink-0">
            <FileText className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>

        <div className="p-3.5 sm:p-5 rounded-xl bg-[#111827] border border-slate-800 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-medium text-slate-400 leading-snug">
              العساكر في الميدان
            </p>
            <p className="text-xl sm:text-2xl font-bold font-mono-tabular text-emerald-400 mt-1">
              {onDutyOfficers} / {roster.length}
            </p>
          </div>
          <div className="p-2.5 sm:p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 shrink-0">
            <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>
      </div>

      {/* Main Two-Column Tactical Feed */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 sm:gap-6">
        {/* High-Risk / Active Warrants */}
        <section className="xl:col-span-7 rounded-xl bg-[#111827] border border-slate-800 overflow-hidden flex flex-col">
          <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-800 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-white">
                المطلوبون الخطرون والمذكرات النشطة
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                مرتبة حسب مستوى الخطورة مع إجراءات سريعة للقبض أو الإلغاء
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('warrants')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-400 hover:text-blue-300 transition-colors whitespace-nowrap shrink-0 py-1.5"
            >
              <span>عرض الكل</span>
              <ArrowUpLeft className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-800/80">
            {priorityWarrants.length === 0 ? (
              <div className="p-8 sm:p-10 text-center text-sm text-slate-400">
                لا توجد تعاميم مطلوبين نشطة في المدينة حالياً.
              </div>
            ) : (
              priorityWarrants.slice(0, 6).map((w) => {
                const citizen = citizens.find((c) => c.id === w.citizenId);
                const canResolve =
                  currentAgency === 'admin' ||
                  (w.requestingAgency === 'مطلوب للشرطة' && currentAgency === 'police') ||
                  (w.requestingAgency === 'مطلوب للقضاء' &&
                    (canManageWarrants || currentAgency === 'police'));

                return (
                  <div
                    key={w.id}
                    className="p-3.5 sm:p-4 hover:bg-slate-800/30 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => citizen && onOpenCitizen(citizen.id)}
                          className="text-sm font-bold text-white hover:text-blue-400 transition-colors text-right"
                        >
                          {getCitizenFullName(citizen)}
                        </button>
                        {citizen && (
                          <span className="text-xs font-mono-tabular text-slate-400">
                            ({citizen.nationalId})
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded border text-xs font-semibold ${getSeverityStyle(
                            w.severity
                          )}`}
                        >
                          {w.severity}
                        </span>
                        <span className="text-xs text-slate-400">{w.requestingAgency}</span>
                      </div>
                      <p className="text-xs text-slate-300 line-clamp-2">{w.reason}</p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span>المُعمِّم: {w.issuerName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">{formatDateTime(w.createdAt)}</span>
                      </div>
                    </div>

                    {canResolve && (
                      <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
                        <button
                          type="button"
                          onClick={() => onUpdateWarrantStatus(w.id, 'تم القبض')}
                          className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 min-h-[42px] sm:min-h-0 py-2 sm:py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white transition-colors whitespace-nowrap"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>تم القبض</span>
                        </button>
                        {(currentAgency === 'admin' ||
                          canManageWarrants ||
                          w.requestingAgency === 'مطلوب للشرطة') && (
                          <button
                            type="button"
                            onClick={() => onUpdateWarrantStatus(w.id, 'ملغى')}
                            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 min-h-[42px] sm:min-h-0 py-2 sm:py-1.5 rounded-lg border border-slate-700 bg-[#0B0F19] hover:bg-slate-800 text-xs font-semibold text-slate-300 transition-colors whitespace-nowrap"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>ملغى</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Recent Citations & Verdicts */}
        <section className="xl:col-span-5 rounded-xl bg-[#111827] border border-slate-800 overflow-hidden flex flex-col">
          <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-800 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-white">
                آخر المخالفات والأحكام الصادرة
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">أحدث القيود الجنائية والمرورية</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('records')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-400 hover:text-blue-300 transition-colors whitespace-nowrap shrink-0 py-1.5"
            >
              <span>السجل الكامل</span>
              <ArrowUpLeft className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-800/80">
            {recentRecords.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-400">
                لا توجد مخالفات أو أحكام صادرة حتى الآن.
              </div>
            ) : (
              recentRecords.slice(0, 6).map((rec) => {
                const citizen = citizens.find((c) => c.id === rec.citizenId);
                return (
                  <div
                    key={rec.id}
                    className="p-4 hover:bg-slate-800/30 transition-colors space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {rec.type === 'verdict' ? (
                          <Gavel className="w-4 h-4 text-amber-400 shrink-0" />
                        ) : (
                          <FileText className="w-4 h-4 text-blue-400 shrink-0" />
                        )}
                        <button
                          type="button"
                          onClick={() => citizen && onOpenCitizen(citizen.id)}
                          className="text-sm font-semibold text-white hover:text-blue-400 truncate"
                        >
                          {getCitizenFullName(citizen)}
                        </button>
                        <span className="text-xs text-slate-400">
                          ({rec.type === 'verdict' ? 'حكم قضائي' : 'مخالفة'})
                        </span>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded border text-xs font-semibold shrink-0 ${getRecordStatusStyle(
                          rec.status
                        )}`}
                      >
                        {rec.status}
                      </span>
                    </div>

                    <p className="text-xs text-slate-300 line-clamp-1">{rec.charge}</p>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono-tabular text-slate-300">
                        {formatCurrency(rec.fineAmount)}
                      </span>
                      {rec.jailMonths > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular">{rec.jailMonths} شهر سجن</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>بواسطة {rec.issuerName}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import {
  Siren,
  MapPin,
  Clock,
  CheckCircle2,
  XCircle,
  Search,
  UserCheck,
} from 'lucide-react';
import {
  AgencyType,
  Citizen,
  EmergencyReport,
  EmergencyReportAgency,
  EmergencyReportStatus,
} from '../types/mdt';
import { formatDateTime } from '../utils/mdtHelpers';
import { getEmergencyReportStatusStyle } from '../utils/statusStyles';
import { CityEmblem } from './CityEmblem';

interface IncomingReportsViewProps {
  currentAgency: AgencyType;
  reports: EmergencyReport[];
  citizens: Citizen[];
  onOpenCitizen: (citizenId: string) => void;
  onUpdateReportStatus: (reportId: string, status: EmergencyReportStatus) => void;
}

export const IncomingReportsView: React.FC<IncomingReportsViewProps> = ({
  currentAgency,
  reports,
  citizens,
  onOpenCitizen,
  onUpdateReportStatus,
}) => {
  const [statusFilter, setStatusFilter] = useState<EmergencyReportStatus | 'all'>('all');
  const [agencyFilter, setAgencyFilter] = useState<EmergencyReportAgency | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const agencyScopedReports = useMemo(() => {
    if (currentAgency === 'police') {
      return reports.filter((r) => r.agency === 'police');
    }
    if (currentAgency === 'health') {
      return reports.filter((r) => r.agency === 'health');
    }
    // Admin sees both with optional filter
    if (agencyFilter !== 'all') {
      return reports.filter((r) => r.agency === agencyFilter);
    }
    return reports;
  }, [reports, currentAgency, agencyFilter]);

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...agencyScopedReports]
      .filter((r) => {
        const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
        const matchesSearch =
          !q ||
          r.title.toLowerCase().includes(q) ||
          r.details.toLowerCase().includes(q) ||
          r.reporterName.toLowerCase().includes(q) ||
          r.reporterNationalId.includes(q) ||
          r.location.toLowerCase().includes(q);
        return matchesStatus && matchesSearch;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [agencyScopedReports, statusFilter, searchQuery]);

  const pendingCount = agencyScopedReports.filter((r) => r.status === 'قيد الانتظار').length;
  const acceptedCount = agencyScopedReports.filter((r) => r.status === 'تم الاستلام').length;
  const closedCount = agencyScopedReports.filter((r) => r.status === 'مغلق').length;

  const headerTitle =
    currentAgency === 'health'
      ? 'قسم البلاغات الواردة — وزارة الصحة (الإسعاف والطوارئ)'
      : currentAgency === 'police'
      ? 'قسم البلاغات الواردة — الأمن العام (الشرطة)'
      : 'قسم البلاغات الواردة الموحد (911)';

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Title & KPI strip */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-white">{headerTitle}</h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            استقبال ومعالجة بلاغات المواطنين الواردة لحظياً من تطبيق الطوارئ في الهاتف الذكي
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 font-semibold font-mono-tabular">
            قيد الانتظار: {pendingCount}
          </span>
          <span className="px-3 py-1.5 rounded-lg bg-blue-500/10 border border-blue-500/30 text-blue-300 font-semibold font-mono-tabular">
            تم الاستلام: {acceptedCount}
          </span>
          <span className="px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 font-semibold font-mono-tabular">
            مغلق: {closedCount}
          </span>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="p-3 sm:p-4 rounded-xl bg-[#111827] border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0B0F19] border border-slate-800 overflow-x-auto">
            {(['all', 'قيد الانتظار', 'تم الاستلام', 'مغلق'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 min-h-[36px] sm:min-h-0 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  statusFilter === st
                    ? currentAgency === 'health'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {st === 'all' ? 'الكل' : st}
              </button>
            ))}
          </div>

          {currentAgency === 'admin' && (
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0B0F19] border border-slate-800">
              {(['all', 'police', 'health'] as const).map((ag) => (
                <button
                  key={ag}
                  type="button"
                  onClick={() => setAgencyFilter(ag)}
                  className={`px-3 min-h-[36px] sm:min-h-0 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                    agencyFilter === ag
                      ? 'bg-violet-600 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {ag === 'all' ? 'كل الجهات' : ag === 'police' ? 'الشرطة' : 'الصحة'}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="relative lg:w-80">
          <Search className="w-4 h-4 text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث بالعنوان، المبلغ، الرقم الوطني، الموقع..."
            className="w-full min-h-[44px] sm:min-h-0 pr-10 pl-4 py-2 rounded-lg bg-[#0B0F19] border border-slate-800 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* Reports List */}
      <div className="space-y-3">
        {filteredReports.length === 0 ? (
          <div className="p-10 rounded-xl bg-[#111827] border border-slate-800 text-center space-y-2">
            <Siren className="w-10 h-10 text-slate-600 mx-auto" />
            <p className="text-sm text-slate-400">لا توجد بلاغات مطابقة في هذا القسم حالياً.</p>
          </div>
        ) : (
          filteredReports.map((rep) => {
            const citizen = citizens.find(
              (c) => c.id === rep.reporterCitizenId || c.nationalId === rep.reporterNationalId
            );

            return (
              <div
                key={rep.id}
                className="p-4 sm:p-5 rounded-xl bg-[#111827] border border-slate-800 hover:border-slate-700 transition-colors space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded border text-xs font-bold ${
                          rep.agency === 'police'
                            ? 'text-blue-300 bg-blue-500/10 border-blue-500/30'
                            : 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30'
                        }`}
                      >
                        {rep.agency === 'police' ? (
                          <CityEmblem variant="police" size={16} className="shrink-0" />
                        ) : (
                          <CityEmblem variant="health" size={16} className="shrink-0" />
                        )}
                        <span>{rep.agency === 'police' ? 'الشرطة' : 'وزارة الصحة'}</span>
                      </span>

                      <span
                        className={`px-2.5 py-0.5 rounded border text-xs font-semibold ${getEmergencyReportStatusStyle(
                          rep.status
                        )}`}
                      >
                        {rep.status}
                      </span>

                      <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                        <MapPin className="w-3.5 h-3.5 text-slate-500" />
                        <span>{rep.location}</span>
                      </span>
                    </div>

                    <h2 className="text-base font-bold text-white">{rep.title}</h2>
                    <p className="text-sm text-slate-300 leading-relaxed">{rep.details}</p>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {rep.status === 'قيد الانتظار' && (
                      <button
                        type="button"
                        onClick={() => onUpdateReportStatus(rep.id, 'تم الاستلام')}
                        className="min-h-[42px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white transition-colors whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>استلام البلاغ</span>
                      </button>
                    )}

                    {rep.status !== 'مغلق' && (
                      <button
                        type="button"
                        onClick={() => onUpdateReportStatus(rep.id, 'مغلق')}
                        className="min-h-[42px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white transition-colors whitespace-nowrap"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>إغلاق البلاغ</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Reporter & Timeline Footer */}
                <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                  <div className="flex flex-wrap items-center gap-2">
                    <UserCheck className="w-3.5 h-3.5 text-slate-500" />
                    <span>المُبلّغ:</span>
                    {citizen ? (
                      <button
                        type="button"
                        onClick={() => onOpenCitizen(citizen.id)}
                        className="font-bold text-white hover:text-blue-400 transition-colors"
                      >
                        {rep.reporterName} (#{rep.reporterNationalId})
                      </button>
                    ) : (
                      <span className="font-semibold text-white">
                        {rep.reporterName} (#{rep.reporterNationalId})
                      </span>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-mono-tabular text-slate-400">
                      <Clock className="w-3.5 h-3.5 text-slate-500" />
                      <span>{formatDateTime(rep.createdAt)}</span>
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {rep.acceptedBy && (
                      <span className="text-sky-400">استلمه: {rep.acceptedBy}</span>
                    )}
                    {rep.closedBy && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-emerald-400">أغلقه: {rep.closedBy}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

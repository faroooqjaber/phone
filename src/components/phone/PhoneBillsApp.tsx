import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  CarFront,
  CheckCircle2,
  FilePlus2,
  HeartPulse,
  Receipt,
  ShieldAlert,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';
import {
  Citizen,
  CityBill,
  CityBillCategory,
  CriminalRecord,
  PhoneLanguage,
  PhoneThemeMode,
} from '../../types/mdt';
import { formatCurrency, formatDateTime, getCitizenFullName } from '../../utils/mdtHelpers';
import { getPhoneCopy } from '../../utils/phoneI18n';

interface PhoneBillsAppProps {
  currentCitizen: Citizen | null;
  isAdminSession: boolean;
  canIssueBills: boolean;
  issuerAgencyLabel: string;
  citizens: Citizen[];
  bills: CityBill[];
  records: CriminalRecord[];
  theme?: PhoneThemeMode;
  language?: PhoneLanguage;
  onBack: () => void;
  onPayBill: (billId: string) => Promise<string | null>;
  onPayCitation: (recordId: string) => Promise<string | null>;
  onCreateBill?: (payload: {
    citizenId: string;
    category: CityBillCategory;
    amount: number;
    reason: string;
  }) => Promise<string | null>;
}

type BillsTab = 'unpaid' | 'paid' | 'issue';

interface UnifiedBillRow {
  kind: 'bill' | 'citation';
  id: string;
  category: CityBillCategory;
  title: string;
  issuer: string;
  citizenName: string;
  citizenNationalId: string;
  amount: number;
  isPaid: boolean;
  createdAt: string;
  paidAt?: string;
}

export const PhoneBillsApp: React.FC<PhoneBillsAppProps> = ({
  currentCitizen,
  isAdminSession,
  canIssueBills,
  issuerAgencyLabel,
  citizens,
  bills,
  records,
  theme = 'dark',
  language = 'ar',
  onBack,
  onPayBill,
  onPayCitation,
  onCreateBill,
}) => {
  const isDark = theme === 'dark';
  const isEn = language === 'en';
  const copy = getPhoneCopy(language);
  const t = copy.bills;

  const allowIssue = (canIssueBills || isAdminSession) && Boolean(onCreateBill);
  const [activeTab, setActiveTab] = useState<BillsTab>('unpaid');
  const [catFilter, setCatFilter] = useState<'all' | CityBillCategory>('all');
  const [payingKey, setPayingKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  // Issue form
  const [citizenSearch, setCitizenSearch] = useState('');
  const [selectedCitizenId, setSelectedCitizenId] = useState('');
  const [issueCategory, setIssueCategory] = useState<CityBillCategory>('traffic');
  const [issueAmount, setIssueAmount] = useState('');
  const [issueReason, setIssueReason] = useState('');
  const [issuing, setIssuing] = useState(false);

  const unifiedRows = useMemo<UnifiedBillRow[]>(() => {
    const citizenMap = new Map(citizens.map((c) => [c.id, c]));
    const scopedBills = currentCitizen && !isAdminSession
      ? bills.filter((b) => b.citizenId === currentCitizen.id)
      : bills;

    const billRows: UnifiedBillRow[] = scopedBills.map((b) => ({
      kind: 'bill',
      id: b.id,
      category: b.category,
      title: b.reason,
      issuer: b.issuerName,
      citizenName: b.citizenName,
      citizenNationalId: b.citizenNationalId,
      amount: b.amount,
      isPaid: b.status === 'paid',
      createdAt: b.createdAt,
      paidAt: b.paidAt,
    }));

    const scopedCitations = records.filter(
      (r) =>
        r.type === 'citation' &&
        (r.fineAmount ?? 0) > 0 &&
        (!currentCitizen || isAdminSession || r.citizenId === currentCitizen.id)
    );

    const citationRows: UnifiedBillRow[] = scopedCitations.map((r) => {
      const cit = citizenMap.get(r.citizenId);
      return {
        kind: 'citation',
        id: r.id,
        category: 'traffic',
        title: r.charge,
        issuer: `${t.citationTag} · ${r.issuerName}${r.issuerRank ? ` (${r.issuerRank})` : ''}`,
        citizenName: cit ? getCitizenFullName(cit) : r.citizenId,
        citizenNationalId: cit?.nationalId ?? '------',
        amount: r.fineAmount ?? 0,
        isPaid: r.status === 'مدفوعة',
        createdAt: r.createdAt,
      };
    });

    return [...billRows, ...citationRows].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [bills, citizens, currentCitizen, isAdminSession, records, t.citationTag]);

  const unpaidRows = useMemo(
    () =>
      unifiedRows.filter(
        (r) => !r.isPaid && (catFilter === 'all' || r.category === catFilter)
      ),
    [catFilter, unifiedRows]
  );

  const paidRows = useMemo(
    () =>
      unifiedRows.filter(
        (r) => r.isPaid && (catFilter === 'all' || r.category === catFilter)
      ),
    [catFilter, unifiedRows]
  );

  const totalUnpaidAmount = useMemo(
    () => unifiedRows.filter((r) => !r.isPaid).reduce((sum, r) => sum + r.amount, 0),
    [unifiedRows]
  );

  const filteredCitizenChoices = useMemo(() => {
    const q = citizenSearch.trim().toLowerCase();
    return citizens
      .filter((c) => {
        if (!q) return true;
        return (
          getCitizenFullName(c).toLowerCase().includes(q) ||
          c.nationalId.toLowerCase().includes(q)
        );
      })
      .slice(0, 40);
  }, [citizenSearch, citizens]);

  const getCategoryMeta = (cat: CityBillCategory) => {
    switch (cat) {
      case 'traffic':
        return {
          label: t.catTraffic,
          icon: CarFront,
          cls: isDark ? 'bg-amber-500/15 text-amber-300' : 'bg-amber-100 text-amber-700',
        };
      case 'workshop':
        return {
          label: t.catWorkshop,
          icon: Wrench,
          cls: isDark ? 'bg-orange-500/15 text-orange-300' : 'bg-orange-100 text-orange-700',
        };
      case 'hospital':
        return {
          label: t.catHospital,
          icon: HeartPulse,
          cls: isDark ? 'bg-rose-500/15 text-rose-300' : 'bg-rose-100 text-rose-700',
        };
      case 'gov':
        return {
          label: t.catGov,
          icon: Building2,
          cls: isDark ? 'bg-sky-500/15 text-sky-300' : 'bg-sky-100 text-sky-700',
        };
      default:
        return {
          label: t.catOther,
          icon: Receipt,
          cls: isDark ? 'bg-slate-700/60 text-slate-300' : 'bg-slate-200 text-slate-700',
        };
    }
  };

  const handlePayRow = async (row: UnifiedBillRow) => {
    const key = `${row.kind}:${row.id}`;
    setPayingKey(key);
    setFeedback(null);
    const err =
      row.kind === 'bill' ? await onPayBill(row.id) : await onPayCitation(row.id);
    setPayingKey(null);
    if (err) {
      setFeedback({ type: 'error', text: err });
    } else {
      setFeedback({
        type: 'success',
        text: isEn
          ? `Paid ${formatCurrency(row.amount)} successfully`
          : `تم سداد ${formatCurrency(row.amount)} بنجاح من حسابك البنكي`,
      });
    }
  };

  const handleIssueSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onCreateBill) return;
    const targetId = selectedCitizenId || filteredCitizenChoices[0]?.id || '';
    const amountNum = Number(issueAmount);
    if (!targetId || !Number.isFinite(amountNum) || amountNum < 1 || !issueReason.trim()) {
      setFeedback({
        type: 'error',
        text: isEn ? 'Complete all bill fields' : 'يرجى تحديد المواطن والمبلغ والسبب بشكل صحيح',
      });
      return;
    }
    setIssuing(true);
    setFeedback(null);
    const err = await onCreateBill({
      citizenId: targetId,
      category: issueCategory,
      amount: Math.round(amountNum),
      reason: issueReason.trim(),
    });
    setIssuing(false);
    if (err) {
      setFeedback({ type: 'error', text: err });
    } else {
      setIssueAmount('');
      setIssueReason('');
      setFeedback({
        type: 'success',
        text: isEn ? 'Bill issued to citizen!' : 'تم إصدار الفاتورة وإشعار المواطن بنجاح!',
      });
    }
  };

  const displayedRows = activeTab === 'unpaid' ? unpaidRows : paidRows;

  return (
    <div
      className={`flex-1 flex flex-col overflow-hidden relative ${
        isDark ? 'bg-[#000000] text-white' : 'bg-[#F2F2F7] text-slate-900'
      }`}
    >
      {/* Header */}
      <div
        className={`px-4 pt-3 pb-2.5 border-b space-y-2.5 shrink-0 backdrop-blur-xl ${
          isDark ? 'bg-[#1C1C1E]/90 border-white/10' : 'bg-white/90 border-slate-200'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className={`w-9 h-9 flex items-center justify-center rounded-full shrink-0 transition-colors ${
                isDark
                  ? 'bg-white/10 text-slate-200 hover:bg-white/20'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
              aria-label="Back"
            >
              <ArrowRight className={`w-4 h-4 ${isEn ? 'rotate-180' : ''}`} />
            </button>
            <div className="min-w-0">
              <h2 className="text-sm font-black truncate">{t.title}</h2>
              <p className="text-[10px] opacity-60 truncate">{t.subtitle}</p>
            </div>
          </div>

          {currentCitizen && (
            <div
              className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-mono-tabular font-bold flex items-center gap-1 shrink-0 ${
                isDark
                  ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-700'
              }`}
            >
              <Wallet className="w-3.5 h-3.5" />
              <span>{formatCurrency(currentCitizen.balance ?? 0)}</span>
            </div>
          )}
        </div>

        {/* Summary Card */}
        <div className="p-3 rounded-2xl bg-gradient-to-br from-[#0284C7] via-[#1D4ED8] to-[#1E3A8A] text-white shadow-md flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] text-sky-100/80 font-bold">{t.totalUnpaid}</p>
            <p className="text-xl font-mono-tabular font-black mt-0.5">
              {formatCurrency(totalUnpaidAmount)}
            </p>
          </div>
          <div className="text-end">
            <span className="px-2.5 py-1 rounded-full bg-white/15 text-[10px] font-mono-tabular font-extrabold">
              {unifiedRows.filter((r) => !r.isPaid).length} {t.unpaidBadge}
            </span>
          </div>
        </div>

        {/* Tabs */}
        <div
          className={`p-1 rounded-xl grid gap-1 ${
            allowIssue ? 'grid-cols-3' : 'grid-cols-2'
          } ${isDark ? 'bg-[#090D16]' : 'bg-slate-100'}`}
        >
          <button
            type="button"
            onClick={() => setActiveTab('unpaid')}
            className={`min-h-[34px] rounded-lg text-[11px] font-extrabold transition-colors ${
              activeTab === 'unpaid'
                ? 'bg-blue-600 text-white shadow'
                : isDark
                ? 'text-slate-400 hover:text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.unpaidTab}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('paid')}
            className={`min-h-[34px] rounded-lg text-[11px] font-extrabold transition-colors ${
              activeTab === 'paid'
                ? 'bg-blue-600 text-white shadow'
                : isDark
                ? 'text-slate-400 hover:text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.paidTab}
          </button>
          {allowIssue && (
            <button
              type="button"
              onClick={() => setActiveTab('issue')}
              className={`min-h-[34px] rounded-lg text-[11px] font-extrabold transition-colors ${
                activeTab === 'issue'
                  ? 'bg-blue-600 text-white shadow'
                  : isDark
                  ? 'text-slate-400 hover:text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.issueTab}
            </button>
          )}
        </div>

        {activeTab !== 'issue' && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {(
              [
                { id: 'all', label: isEn ? 'All' : 'الكل' },
                { id: 'traffic', label: t.catTraffic },
                { id: 'workshop', label: t.catWorkshop },
                { id: 'hospital', label: t.catHospital },
                { id: 'gov', label: t.catGov },
                { id: 'other', label: t.catOther },
              ] as const
            ).map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCatFilter(c.id)}
                className={`px-3 py-1 rounded-full text-[10px] font-bold whitespace-nowrap shrink-0 ${
                  catFilter === c.id
                    ? 'bg-blue-600 text-white'
                    : isDark
                    ? 'bg-[#090D16] border border-slate-800 text-slate-400'
                    : 'bg-slate-100 border border-slate-200 text-slate-600'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {feedback && (
          <div
            className={`px-3 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 ${
              feedback.type === 'error'
                ? 'bg-rose-500/15 border-rose-500/30 text-rose-400'
                : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
            }`}
          >
            <span>{feedback.text}</span>
            <button type="button" onClick={() => setFeedback(null)}>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {activeTab === 'issue' && allowIssue ? (
          <form
            onSubmit={handleIssueSubmit}
            className={`p-4 rounded-2xl border space-y-3 ${
              isDark ? 'bg-[#111827] border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black flex items-center gap-1.5">
                <FilePlus2 className="w-4 h-4 text-sky-400" />
                <span>{t.issueTitle}</span>
              </h3>
              <span className="text-[10px] px-2 py-0.5 rounded-md bg-sky-500/15 text-sky-400 font-bold">
                {issuerAgencyLabel}
              </span>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold opacity-70 block">{t.selectCitizen}</label>
              <input
                type="text"
                value={citizenSearch}
                onChange={(e) => setCitizenSearch(e.target.value)}
                placeholder={isEn ? 'Search name or National ID...' : 'ابحث بالاسم أو الرقم الوطني...'}
                className={`w-full min-h-[38px] px-3 rounded-xl border text-xs ${
                  isDark ? 'bg-[#090D16] border-slate-800 text-white' : 'bg-slate-50 border-slate-200'
                }`}
              />
              <select
                value={selectedCitizenId || filteredCitizenChoices[0]?.id || ''}
                onChange={(e) => setSelectedCitizenId(e.target.value)}
                className={`w-full min-h-[40px] px-3 rounded-xl border text-xs ${
                  isDark ? 'bg-[#090D16] border-slate-800 text-white' : 'bg-slate-50 border-slate-200'
                }`}
              >
                {filteredCitizenChoices.map((c) => (
                  <option key={c.id} value={c.id}>
                    {getCitizenFullName(c)} (#{c.nationalId})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-bold opacity-70 block mb-1">
                  {isEn ? 'Category' : 'التصنيف'}
                </label>
                <select
                  value={issueCategory}
                  onChange={(e) => setIssueCategory(e.target.value as CityBillCategory)}
                  className={`w-full min-h-[40px] px-2.5 rounded-xl border text-xs ${
                    isDark ? 'bg-[#090D16] border-slate-800 text-white' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <option value="traffic">{t.catTraffic}</option>
                  <option value="workshop">{t.catWorkshop}</option>
                  <option value="hospital">{t.catHospital}</option>
                  <option value="gov">{t.catGov}</option>
                  <option value="other">{t.catOther}</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-bold opacity-70 block mb-1">{t.amountLabel}</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={issueAmount}
                  onChange={(e) => setIssueAmount(e.target.value)}
                  placeholder="250"
                  className={`w-full min-h-[40px] px-3 rounded-xl border text-xs font-mono-tabular ${
                    isDark ? 'bg-[#090D16] border-slate-800 text-white' : 'bg-slate-50 border-slate-200'
                  }`}
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold opacity-70 block mb-1">{t.reasonLabel}</label>
              <textarea
                rows={2}
                required
                value={issueReason}
                onChange={(e) => setIssueReason(e.target.value)}
                placeholder={isEn ? 'e.g., Speeding citation or vehicle repair' : 'مثلاً: تجاوز السرعة أو صيانة مركبة'}
                className={`w-full px-3 py-2 rounded-xl border text-xs resize-none ${
                  isDark ? 'bg-[#090D16] border-slate-800 text-white' : 'bg-slate-50 border-slate-200'
                }`}
              />
            </div>

            <button
              type="submit"
              disabled={issuing}
              className="w-full min-h-[44px] rounded-2xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-extrabold shadow"
            >
              {issuing ? '...' : t.issueBtn}
            </button>
          </form>
        ) : displayedRows.length === 0 ? (
          <div
            className={`p-8 rounded-2xl border text-center space-y-2 ${
              isDark ? 'bg-[#111827]/70 border-slate-800' : 'bg-white border-slate-200'
            }`}
          >
            <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-500 opacity-60" />
            <p className="text-xs font-bold opacity-65">
              {activeTab === 'unpaid' ? t.noUnpaid : t.noPaid}
            </p>
          </div>
        ) : (
          displayedRows.map((row) => {
            const meta = getCategoryMeta(row.category);
            const CatIcon = meta.icon;
            const rowKey = `${row.kind}:${row.id}`;
            const isPaying = payingKey === rowKey;
            const canCitizenPay = Boolean(currentCitizen) && !row.isPaid;

            return (
              <div
                key={rowKey}
                className={`p-3.5 rounded-2xl border space-y-2.5 ${
                  isDark ? 'bg-[#111827] border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold inline-flex items-center gap-1 ${meta.cls}`}>
                      <CatIcon className="w-3 h-3" />
                      <span>{meta.label}</span>
                    </span>
                    {row.kind === 'citation' && (
                      <span className="px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-400 text-[10px] font-bold inline-flex items-center gap-1">
                        <ShieldAlert className="w-3 h-3" />
                        <span>{t.citationTag}</span>
                      </span>
                    )}
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                      row.isPaid
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : 'bg-rose-500/15 text-rose-400'
                    }`}
                  >
                    {row.isPaid ? t.paidBadge : t.unpaidBadge}
                  </span>
                </div>

                <div>
                  <h4 className="text-xs font-black leading-snug">{row.title}</h4>
                  <p className="text-[11px] opacity-65 mt-1">
                    {t.issuedBy}: <span className="font-bold">{row.issuer}</span>
                  </p>
                  {isAdminSession && (
                    <p className="text-[10px] opacity-55 mt-0.5 font-mono-tabular">
                      {row.citizenName} (#{row.citizenNationalId})
                    </p>
                  )}
                </div>

                <div
                  className={`pt-2.5 border-t flex items-center justify-between gap-2 ${
                    isDark ? 'border-slate-800/80' : 'border-slate-100'
                  }`}
                >
                  <div>
                    <p className="text-base font-mono-tabular font-black text-sky-400">
                      {formatCurrency(row.amount)}
                    </p>
                    <p className="text-[10px] opacity-55 font-mono-tabular">
                      {formatDateTime(row.paidAt || row.createdAt)}
                    </p>
                  </div>

                  {canCitizenPay && (
                    <button
                      type="button"
                      disabled={Boolean(payingKey)}
                      onClick={() => handlePayRow(row)}
                      className="min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{isPaying ? '...' : t.payNow}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import {
  Landmark,
  ArrowRight,
  Send,
  ArrowDownLeft,
  ArrowUpRight,
  Search,
  Coins,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import { BankTransaction, Citizen } from '../../types/mdt';
import { formatCurrency, formatDateTime, getCitizenFullName } from '../../utils/mdtHelpers';

interface PhoneBankAppProps {
  currentCitizen: Citizen | null;
  isAdminSession: boolean;
  citizens: Citizen[];
  transactions: BankTransaction[];
  onBack: () => void;
  onTransfer: (recipientNationalId: string, amount: number, reason: string) => string | null;
  onAdminAdjustBalance: (
    citizenId: string,
    newBalance: number,
    reason: string
  ) => string | null;
  onAdminDisburseSalary: (amount: number, reason: string) => string | null;
}

export const PhoneBankApp: React.FC<PhoneBankAppProps> = ({
  currentCitizen,
  isAdminSession,
  citizens,
  transactions,
  onBack,
  onTransfer,
  onAdminAdjustBalance,
  onAdminDisburseSalary,
}) => {
  const [recipientNatId, setRecipientNatId] = useState('');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Admin mode states
  const [adminSearch, setAdminSearch] = useState('');
  const [selectedTargetId, setSelectedTargetId] = useState<string>(citizens[0]?.id ?? '');
  const [adminEditBalance, setAdminEditBalance] = useState('');
  const [adminReason, setAdminReason] = useState('تعديل إداري من البنك المركزي');
  const [salaryAmount, setSalaryAmount] = useState('2500');
  const [salaryReason, setSalaryReason] = useState('راتب دوري للمواطنين');

  const otherCitizens = useMemo(
    () => citizens.filter((c) => c.id !== currentCitizen?.id),
    [citizens, currentCitizen]
  );

  const citizenTxs = useMemo(() => {
    if (isAdminSession || !currentCitizen) {
      return transactions.slice(0, 30);
    }
    return transactions.filter(
      (tx) => tx.fromCitizenId === currentCitizen.id || tx.toCitizenId === currentCitizen.id
    );
  }, [transactions, currentCitizen, isAdminSession]);

  const filteredAdminCitizens = useMemo(() => {
    const q = adminSearch.trim().toLowerCase();
    if (!q) return citizens;
    return citizens.filter(
      (c) =>
        getCitizenFullName(c).toLowerCase().includes(q) || c.nationalId.includes(q)
    );
  }, [citizens, adminSearch]);

  const matchedRecipient = useMemo(
    () =>
      otherCitizens.find((c) => c.nationalId === recipientNatId.trim()) ?? null,
    [otherCitizens, recipientNatId]
  );

  const handleTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    const num = Number(amount);
    if (!recipientNatId.trim() || recipientNatId.trim().length !== 6) {
      setError('يرجى إدخال رقم وطني صحيح مكون من 6 أرقام.');
      return;
    }
    if (!Number.isFinite(num) || num <= 0) {
      setError('يرجى إدخال مبلغ تحويل صحيح أكبر من صفر.');
      return;
    }
    const err = onTransfer(recipientNatId.trim(), Math.floor(num), reason.trim() || 'حوالة بنكية');
    if (err) {
      setError(err);
      return;
    }
    setSuccessMsg('تم تنفيذ التحويل البنكي بنجاح.');
    setAmount('');
    setReason('');
    setRecipientNatId('');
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
            <div className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-400">
              <Landmark className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">البنك الوطني</h2>
              <p className="text-[10px] text-slate-400">
                {isAdminSession ? 'إدارة الخزينة المركزية' : 'الحساب الجاري والتحويلات'}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Citizen Balance Card */}
        {!isAdminSession && currentCitizen && (
          <>
            <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-900/50 via-[#111827] to-[#0B0F19] border border-emerald-500/30 shadow-lg space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-emerald-300 font-semibold">الحساب البنكي الشخصي</span>
                <span className="font-mono-tabular text-slate-300 bg-black/30 px-2 py-0.5 rounded">
                  ACC-{currentCitizen.nationalId}
                </span>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">الرصيد المتاح</p>
                <p className="text-2xl font-mono-tabular font-extrabold text-white mt-0.5">
                  {formatCurrency(currentCitizen.balance ?? 0)}
                </p>
              </div>
              <div className="pt-2 border-t border-emerald-500/20 flex items-center justify-between text-[11px] text-slate-300">
                <span>{getCitizenFullName(currentCitizen)}</span>
                <span className="font-mono-tabular text-emerald-300">
                  #{currentCitizen.nationalId}
                </span>
              </div>
            </div>

            {/* Transfer Money Form */}
            <form
              onSubmit={handleTransferSubmit}
              className="p-4 rounded-2xl bg-[#111827] border border-slate-800 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Send className="w-3.5 h-3.5 text-emerald-400" />
                  <span>تحويل أموال فوري</span>
                </h3>
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  اختيار سريع من المواطنين أو إدخال الرقم الوطني
                </label>
                <select
                  value={matchedRecipient ? matchedRecipient.nationalId : ''}
                  onChange={(e) => setRecipientNatId(e.target.value)}
                  className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-[#0B0F19] border border-slate-800 text-xs text-white mb-2"
                >
                  <option value="">-- اختر مواطناً أو اكتب الرقم الوطني أدناه --</option>
                  {otherCitizens.map((c) => (
                    <option key={c.id} value={c.nationalId}>
                      {getCitizenFullName(c)} (#{c.nationalId})
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={recipientNatId}
                  onChange={(e) => setRecipientNatId(e.target.value.replace(/\D/g, ''))}
                  placeholder="الرقم الوطني للمستلم (6 أرقام)"
                  dir="ltr"
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#0B0F19] border border-slate-800 text-xs font-mono-tabular text-white text-right"
                />
                {matchedRecipient && (
                  <p className="text-[11px] text-emerald-400 mt-1">
                    المستلم: {getCitizenFullName(matchedRecipient)}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">المبلغ ($)</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="500"
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#0B0F19] border border-slate-800 text-xs font-mono-tabular text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">سبب التحويل</label>
                  <input
                    type="text"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="سداد / خدمة..."
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#0B0F19] border border-slate-800 text-xs text-white"
                  />
                </div>
              </div>

              {error && (
                <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-[11px] text-red-300">
                  {error}
                </div>
              )}
              {successMsg && (
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-[11px] text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white transition-colors flex items-center justify-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>إرسال الحوالة</span>
              </button>
            </form>
          </>
        )}

        {/* Admin Bank Controls */}
        {isAdminSession && (
          <div className="space-y-3">
            <div className="p-4 rounded-2xl bg-violet-600/10 border border-violet-500/30 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-violet-300">
                <ShieldCheck className="w-4 h-4" />
                <span>صلاحيات البنك المركزي (Admin)</span>
              </div>

              {/* Disburse General Salary */}
              <div className="p-3 rounded-xl bg-[#111827] border border-slate-800 space-y-2.5">
                <p className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Coins className="w-3.5 h-3.5 text-amber-400" />
                  <span>صرف راتب / منحة لجميع المواطنين ({citizens.length})</span>
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={1}
                    value={salaryAmount}
                    onChange={(e) => setSalaryAmount(e.target.value)}
                    placeholder="المبلغ"
                    className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs font-mono-tabular text-white"
                  />
                  <input
                    type="text"
                    value={salaryReason}
                    onChange={(e) => setSalaryReason(e.target.value)}
                    placeholder="البيان"
                    className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setSuccessMsg(null);
                    const amt = Number(salaryAmount);
                    if (!Number.isFinite(amt) || amt <= 0) {
                      setError('أدخل مبلغ راتب صحيح.');
                      return;
                    }
                    const err = onAdminDisburseSalary(Math.floor(amt), salaryReason.trim() || 'راتب حكومي');
                    if (err) setError(err);
                    else setSuccessMsg(`تم صرف ${formatCurrency(Math.floor(amt))} لجميع المواطنين.`);
                  }}
                  className="w-full min-h-[40px] rounded-lg bg-amber-600 hover:bg-amber-500 text-xs font-bold text-white"
                >
                  صرف للجميع الآن
                </button>
              </div>

              {/* Edit Citizen Balance */}
              <div className="p-3 rounded-xl bg-[#111827] border border-slate-800 space-y-2.5">
                <p className="text-xs font-bold text-white">تعديل رصيد مواطن محدد</p>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={adminSearch}
                    onChange={(e) => setAdminSearch(e.target.value)}
                    placeholder="بحث عن مواطن..."
                    className="w-full min-h-[38px] pr-8 pl-3 py-1.5 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white"
                  />
                </div>
                <select
                  value={selectedTargetId}
                  onChange={(e) => {
                    setSelectedTargetId(e.target.value);
                    const cit = citizens.find((c) => c.id === e.target.value);
                    if (cit) setAdminEditBalance(String(cit.balance ?? 0));
                  }}
                  className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white"
                >
                  {filteredAdminCitizens.map((c) => (
                    <option key={c.id} value={c.id}>
                      {getCitizenFullName(c)} (#{c.nationalId}) — {formatCurrency(c.balance ?? 0)}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={0}
                    value={adminEditBalance}
                    onChange={(e) => setAdminEditBalance(e.target.value)}
                    placeholder="الرصيد الجديد"
                    className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs font-mono-tabular text-white"
                  />
                  <input
                    type="text"
                    value={adminReason}
                    onChange={(e) => setAdminReason(e.target.value)}
                    placeholder="السبب"
                    className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setSuccessMsg(null);
                    const bal = Number(adminEditBalance);
                    if (!selectedTargetId || !Number.isFinite(bal) || bal < 0) {
                      setError('يرجى تحديد مواطن وإدخال رصيد صحيح.');
                      return;
                    }
                    const err = onAdminAdjustBalance(selectedTargetId, Math.floor(bal), adminReason);
                    if (err) setError(err);
                    else setSuccessMsg('تم تحديث رصيد المواطن بنجاح.');
                  }}
                  className="w-full min-h-[40px] rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white"
                >
                  تحديث الرصيد
                </button>
              </div>

              {error && (
                <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-[11px] text-red-300">
                  {error}
                </div>
              )}
              {successMsg && (
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-[11px] text-emerald-300">
                  {successMsg}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Transactions History */}
        <div className="rounded-2xl bg-[#111827] border border-slate-800 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
            <h3 className="text-xs font-bold text-white">سجل العمليات البنكية ({citizenTxs.length})</h3>
          </div>
          <div className="divide-y divide-slate-800/80">
            {citizenTxs.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">
                لا توجد عمليات بنكية مسجلة حتى الآن.
              </div>
            ) : (
              citizenTxs.map((tx) => {
                const isIncoming =
                  !isAdminSession && currentCitizen
                    ? tx.toCitizenId === currentCitizen.id && tx.type !== 'admin_deduct'
                    : tx.type === 'admin_deposit' || tx.type === 'salary';

                return (
                  <div key={tx.id} className="p-3.5 flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`p-2 rounded-xl border shrink-0 ${
                          isIncoming
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                            : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                        }`}
                      >
                        {isIncoming ? (
                          <ArrowDownLeft className="w-4 h-4" />
                        ) : (
                          <ArrowUpRight className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">
                          {isAdminSession
                            ? `${tx.fromName} ← ${tx.toName}`
                            : isIncoming
                            ? `من: ${tx.fromName}`
                            : `إلى: ${tx.toName}`}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate">{tx.reason}</p>
                        <p className="text-[10px] font-mono-tabular text-slate-500">
                          {formatDateTime(tx.createdAt)}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`font-mono-tabular text-xs font-bold shrink-0 ${
                        isIncoming ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {isIncoming ? '+' : '-'}
                      {formatCurrency(tx.amount)}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

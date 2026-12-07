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
import {
  BankTransaction,
  Citizen,
  EntityAccount,
  EntityTransaction,
  PhoneLanguage,
  PhoneThemeMode,
} from '../../types/mdt';
import { formatCurrency, formatDateTime, getCitizenFullName } from '../../utils/mdtHelpers';

interface PhoneBankAppProps {
  currentCitizen: Citizen | null;
  isAdminSession: boolean;
  citizens: Citizen[];
  transactions: BankTransaction[];
  entityAccounts?: EntityAccount[];
  entityTransactions?: EntityTransaction[];
  theme?: PhoneThemeMode;
  language?: PhoneLanguage;
  onBack: () => void;
  onTransfer: (recipientNationalId: string, amount: number, reason: string) => string | null;
  onAdminAdjustBalance: (
    citizenId: string,
    newBalance: number,
    reason: string
  ) => string | null;
  onAdminDisburseSalary: (amount: number, reason: string) => string | null;
  onEntityDeposit?: (
    entityAccountId: string,
    amount: number,
    reason: string
  ) => Promise<string | null> | string | null;
  onEntityWithdraw?: (
    entityAccountId: string,
    amount: number,
    reason: string
  ) => Promise<string | null> | string | null;
}

export const PhoneBankApp: React.FC<PhoneBankAppProps> = ({
  currentCitizen,
  isAdminSession,
  citizens,
  transactions,
  entityAccounts = [],
  entityTransactions = [],
  theme = 'dark',
  language = 'ar',
  onBack,
  onTransfer,
  onAdminAdjustBalance,
  onAdminDisburseSalary,
  onEntityDeposit,
  onEntityWithdraw,
}) => {
  const isLight = theme === 'light';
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

  // Entity account transfer states (per account)
  const [entityAmounts, setEntityAmounts] = useState<Record<string, string>>({});
  const [entityReasons, setEntityReasons] = useState<Record<string, string>>({});
  const [entityStatusMsg, setEntityStatusMsg] = useState<{
    accountId: string;
    type: 'error' | 'success';
    text: string;
  } | null>(null);

  const managedEntityAccounts = useMemo(() => {
    if (isAdminSession || !currentCitizen) return [];
    const myNatId = currentCitizen.nationalId.trim();
    return entityAccounts
      .map((acc) => {
        const mgr = (acc.managers ?? []).find(
          (m) =>
            m.citizenId === currentCitizen.id ||
            (m.nationalId && m.nationalId.trim() === myNatId)
        );
        return mgr ? { account: acc, manager: mgr } : null;
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item));
  }, [entityAccounts, currentCitizen, isAdminSession]);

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
            <div className="p-1.5 rounded-xl bg-emerald-500/15 text-emerald-500">
              <Landmark className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold">
                {language === 'en' ? 'National Bank' : 'البنك الوطني'}
              </h2>
              <p className="text-[10px] opacity-60">
                {isAdminSession
                  ? language === 'en' ? 'Central Treasury' : 'إدارة الخزينة المركزية'
                  : language === 'en' ? 'Checking & Transfers' : 'الحساب الجاري والتحويلات'}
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

            {/* Managed Entity (Ministry / Gang) Accounts */}
            {managedEntityAccounts.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between px-1">
                  <h3 className="text-xs font-extrabold text-white">
                    الحسابات المفوّض بإدارتها ({managedEntityAccounts.length})
                  </h3>
                  <span className="text-[10px] text-slate-400">
                    إيداع / سحب للحساب الشخصي فقط
                  </span>
                </div>

                {managedEntityAccounts.map(({ account, manager }) => {
                  const amtStr = entityAmounts[account.id] ?? '';
                  const reasonStr = entityReasons[account.id] ?? '';
                  const accTxs = entityTransactions
                    .filter((t) => t.accountId === account.id)
                    .slice(0, 4);
                  const isGang = account.type === 'gang';

                  const runEntityOp = async (dir: 'deposit' | 'withdraw') => {
                    setEntityStatusMsg(null);
                    const amt = Math.floor(Number(amtStr));
                    if (!Number.isFinite(amt) || amt <= 0) {
                      setEntityStatusMsg({
                        accountId: account.id,
                        type: 'error',
                        text: 'أدخل مبلغاً صحيحاً أكبر من صفر.',
                      });
                      return;
                    }
                    const fn = dir === 'deposit' ? onEntityDeposit : onEntityWithdraw;
                    const err = await fn?.(
                      account.id,
                      amt,
                      reasonStr.trim() ||
                        (dir === 'deposit'
                          ? `إيداع من الحساب الشخصي إلى ${account.name}`
                          : `سحب من ${account.name} إلى الحساب الشخصي`)
                    );
                    if (err) {
                      setEntityStatusMsg({
                        accountId: account.id,
                        type: 'error',
                        text: err,
                      });
                    } else {
                      setEntityStatusMsg({
                        accountId: account.id,
                        type: 'success',
                        text:
                          dir === 'deposit'
                            ? `تم إيداع ${formatCurrency(amt)} بنجاح.`
                            : `تم سحب ${formatCurrency(amt)} لحسابك الشخصي.`,
                      });
                      setEntityAmounts((p) => ({ ...p, [account.id]: '' }));
                      setEntityReasons((p) => ({ ...p, [account.id]: '' }));
                    }
                  };

                  return (
                    <div
                      key={account.id}
                      className={`p-4 rounded-2xl border space-y-3 ${
                        isGang
                          ? 'bg-gradient-to-br from-purple-950/40 via-[#111827] to-[#0B0F19] border-purple-500/35'
                          : 'bg-gradient-to-br from-sky-950/40 via-[#111827] to-[#0B0F19] border-sky-500/35'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold mb-1 ${
                              isGang
                                ? 'bg-purple-500/20 text-purple-300'
                                : 'bg-sky-500/20 text-sky-300'
                            }`}
                          >
                            {isGang ? 'حساب عصابة' : 'حساب وزارة / جهة'}
                          </span>
                          <h4 className="text-xs font-extrabold text-white">{account.name}</h4>
                          <p className="text-[10px] font-mono-tabular text-slate-400">
                            {account.accountNumber}
                          </p>
                        </div>
                        <div className="text-left">
                          <p className="text-[10px] text-slate-400">الرصيد</p>
                          <p className="text-lg font-black font-mono-tabular text-emerald-400">
                            {formatCurrency(account.balance)}
                          </p>
                        </div>
                      </div>

                      {(manager.canDeposit || manager.canWithdraw) && (
                        <div className="space-y-2 pt-2 border-t border-slate-800/80">
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="number"
                              min={1}
                              value={amtStr}
                              onChange={(e) =>
                                setEntityAmounts((p) => ({
                                  ...p,
                                  [account.id]: e.target.value,
                                }))
                              }
                              placeholder="المبلغ ($)"
                              className="min-h-[38px] px-2.5 rounded-xl bg-[#0B0F19] border border-slate-800 text-xs font-mono-tabular text-white"
                            />
                            <input
                              type="text"
                              value={reasonStr}
                              onChange={(e) =>
                                setEntityReasons((p) => ({
                                  ...p,
                                  [account.id]: e.target.value,
                                }))
                              }
                              placeholder="السبب (اختياري)"
                              className="min-h-[38px] px-2.5 rounded-xl bg-[#0B0F19] border border-slate-800 text-xs text-white"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            {manager.canDeposit && (
                              <button
                                type="button"
                                onClick={() => runEntityOp('deposit')}
                                className={`min-h-[38px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-[11px] font-extrabold text-white ${
                                  !manager.canWithdraw ? 'col-span-2' : ''
                                }`}
                              >
                                إيداع من حسابي
                              </button>
                            )}
                            {manager.canWithdraw && (
                              <button
                                type="button"
                                onClick={() => runEntityOp('withdraw')}
                                className={`min-h-[38px] rounded-xl bg-amber-600 hover:bg-amber-500 text-[11px] font-extrabold text-white ${
                                  !manager.canDeposit ? 'col-span-2' : ''
                                }`}
                              >
                                سحب لحسابي الشخصي
                              </button>
                            )}
                          </div>
                        </div>
                      )}

                      {entityStatusMsg && entityStatusMsg.accountId === account.id && (
                        <p
                          className={`text-[11px] px-2.5 py-1.5 rounded-lg border ${
                            entityStatusMsg.type === 'error'
                              ? 'bg-red-500/10 border-red-500/30 text-red-300'
                              : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                          }`}
                        >
                          {entityStatusMsg.text}
                        </p>
                      )}

                      {accTxs.length > 0 && (
                        <div className="pt-2 border-t border-slate-800/80 space-y-1">
                          <p className="text-[10px] font-bold text-slate-400">أحدث الحركات:</p>
                          {accTxs.map((tx) => (
                            <div
                              key={tx.id}
                              className="flex items-center justify-between text-[10px] text-slate-300"
                            >
                              <span className="truncate">
                                {tx.direction === 'deposit'
                                  ? 'إيداع'
                                  : tx.direction === 'withdraw'
                                    ? 'سحب'
                                    : 'تعديل'}{' '}
                                • {tx.actorName}
                              </span>
                              <span
                                className={`font-mono-tabular font-bold shrink-0 ${
                                  tx.direction === 'withdraw'
                                    ? 'text-amber-400'
                                    : 'text-emerald-400'
                                }`}
                              >
                                {tx.direction === 'withdraw' ? '-' : '+'}
                                {formatCurrency(tx.amount)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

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

            {entityAccounts.length > 0 && (
              <div className="p-3.5 rounded-2xl bg-[#111827] border border-slate-800 space-y-2.5">
                <p className="text-xs font-bold text-white">
                  حسابات الوزارات والعصابات ({entityAccounts.length})
                </p>
                <div className="space-y-2">
                  {entityAccounts.map((acc) => (
                    <div
                      key={acc.id}
                      className="p-2.5 rounded-xl bg-[#0B0F19] border border-slate-800 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">{acc.name}</p>
                        <p className="text-[10px] font-mono-tabular text-slate-400">
                          {acc.accountNumber} · {acc.managers.length} مدير
                        </p>
                      </div>
                      <span className="text-xs font-black font-mono-tabular text-emerald-400 shrink-0">
                        {formatCurrency(acc.balance)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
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

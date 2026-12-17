import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Coins,
  CreditCard,
  Landmark,
  Search,
  Send,
  ShieldCheck,
  Wifi,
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
import { AvatarBadge } from './AvatarBadge';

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
  const isEn = language === 'en';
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

  // Entity account transfer states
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
      (c) => getCitizenFullName(c).toLowerCase().includes(q) || c.nationalId.includes(q)
    );
  }, [citizens, adminSearch]);

  const matchedRecipient = useMemo(
    () => otherCitizens.find((c) => c.nationalId === recipientNatId.trim()) ?? null,
    [otherCitizens, recipientNatId]
  );

  const handleTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    const num = Number(amount);
    if (!recipientNatId.trim() || recipientNatId.trim().length !== 6) {
      setError(
        isEn
          ? 'Enter a valid 6-digit recipient National ID.'
          : 'يرجى إدخال رقم وطني صحيح مكون من 6 أرقام.'
      );
      return;
    }
    if (!Number.isFinite(num) || num <= 0) {
      setError(
        isEn ? 'Enter a valid amount greater than zero.' : 'يرجى إدخال مبلغ تحويل صحيح أكبر من صفر.'
      );
      return;
    }
    const err = onTransfer(
      recipientNatId.trim(),
      Math.floor(num),
      reason.trim() || (isEn ? 'Bank Transfer' : 'حوالة بنكية')
    );
    if (err) {
      setError(err);
      return;
    }
    setSuccessMsg(isEn ? 'Transfer completed.' : 'تم تنفيذ التحويل البنكي بنجاح.');
    setAmount('');
    setReason('');
    setRecipientNatId('');
  };

  const cardSurface = isLight
    ? 'bg-white border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.04)]'
    : 'bg-[#1C1C1E] border-white/[0.08]';

  const inputSurface = isLight
    ? 'bg-[#F2F2F7] border-slate-200 text-slate-900 placeholder:text-slate-400'
    : 'bg-black/60 border-white/10 text-white placeholder:text-slate-500';

  const dividerColor = isLight ? 'divide-slate-200/80' : 'divide-white/[0.08]';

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
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-sm">
              <Landmark className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-[15px] font-black leading-tight">
                {isEn ? 'National Bank' : 'البنك الوطني'}
              </h2>
              <p className="text-[10px] opacity-60 font-medium">
                {isAdminSession
                  ? isEn
                    ? 'Central Treasury'
                    : 'إدارة الخزينة المركزية'
                  : isEn
                    ? 'Apple Pay & Instant Transfers'
                    : 'الحساب الجاري والتحويلات الفورية'}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Apple Card / Neobank Debit Card Hero */}
        {!isAdminSession && currentCitizen && (
          <>
            <div className="relative p-5 rounded-3xl bg-gradient-to-br from-[#0F5132] via-[#0B2B26] to-[#08151A] text-white border border-emerald-400/25 shadow-[0_20px_40px_-16px_rgba(6,78,59,0.55)] overflow-hidden space-y-4">
              <div className="absolute -top-10 -left-10 w-36 h-36 rounded-full bg-emerald-400/15 blur-2xl pointer-events-none" />
              <div className="flex items-center justify-between text-xs relative z-10">
                <div className="flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4 text-emerald-300" />
                  <span className="text-emerald-200 font-bold">
                    {isEn ? 'Personal Checking' : 'الحساب البنكي الشخصي'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Wifi className="w-3.5 h-3.5 text-emerald-200/70 rotate-90" />
                  <span className="font-mono-tabular text-[11px] text-white/90 bg-white/10 px-2.5 py-0.5 rounded-full">
                    ACC-{currentCitizen.nationalId}
                  </span>
                </div>
              </div>

              <div className="relative z-10">
                <p className="text-[11px] text-emerald-100/70 font-medium">
                  {isEn ? 'Available Balance' : 'الرصيد المتاح'}
                </p>
                <p className="text-3xl font-mono-tabular font-black text-white tracking-tight mt-0.5">
                  {formatCurrency(currentCitizen.balance ?? 0)}
                </p>
              </div>

              <div className="pt-3 border-t border-white/15 flex items-center justify-between text-[11px] text-emerald-50/90 relative z-10">
                <span className="font-bold">{getCitizenFullName(currentCitizen)}</span>
                <span className="font-mono-tabular text-emerald-300 font-bold">
                  #{currentCitizen.nationalId}
                </span>
              </div>
            </div>

            {/* Delegated Ministry / Gang Accounts */}
            {managedEntityAccounts.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between px-1">
                  <h3 className="text-xs font-extrabold">
                    {isEn
                      ? `Managed Accounts (${managedEntityAccounts.length})`
                      : `الحسابات المفوّض بإدارتها (${managedEntityAccounts.length})`}
                  </h3>
                  <span className="text-[10px] opacity-55">
                    {isEn ? 'Personal deposit/withdraw' : 'إيداع / سحب للحساب الشخصي'}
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
                        text: isEn ? 'Enter a valid amount > 0.' : 'أدخل مبلغاً صحيحاً أكبر من صفر.',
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
                            ? isEn
                              ? `Deposited ${formatCurrency(amt)}`
                              : `تم إيداع ${formatCurrency(amt)} بنجاح.`
                            : isEn
                              ? `Withdrew ${formatCurrency(amt)}`
                              : `تم سحب ${formatCurrency(amt)} لحسابك الشخصي.`,
                      });
                      setEntityAmounts((p) => ({ ...p, [account.id]: '' }));
                      setEntityReasons((p) => ({ ...p, [account.id]: '' }));
                    }
                  };

                  return (
                    <div
                      key={account.id}
                      className={`p-4 rounded-2xl border space-y-3 ${cardSurface}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold mb-1 ${
                              isGang
                                ? 'bg-purple-500/15 text-purple-500'
                                : 'bg-sky-500/15 text-sky-500'
                            }`}
                          >
                            {isGang
                              ? isEn
                                ? 'Gang Account'
                                : 'حساب عصابة'
                              : isEn
                                ? 'Ministry Account'
                                : 'حساب وزارة / جهة'}
                          </span>
                          <h4 className="text-xs font-extrabold">{account.name}</h4>
                          <p className="text-[10px] font-mono-tabular opacity-60">
                            {account.accountNumber}
                          </p>
                        </div>
                        <div className="text-left">
                          <p className="text-[10px] opacity-60">{isEn ? 'Balance' : 'الرصيد'}</p>
                          <p className="text-lg font-black font-mono-tabular text-emerald-500">
                            {formatCurrency(account.balance)}
                          </p>
                        </div>
                      </div>

                      {(manager.canDeposit || manager.canWithdraw) && (
                        <div
                          className={`space-y-2 pt-2 border-t ${
                            isLight ? 'border-slate-200/80' : 'border-white/[0.08]'
                          }`}
                        >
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
                              placeholder={isEn ? 'Amount ($)' : 'المبلغ ($)'}
                              className={`min-h-[38px] px-2.5 rounded-xl border text-xs font-mono-tabular ${inputSurface}`}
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
                              placeholder={isEn ? 'Note (optional)' : 'السبب (اختياري)'}
                              className={`min-h-[38px] px-2.5 rounded-xl border text-xs ${inputSurface}`}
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
                                {isEn ? 'Deposit' : 'إيداع من حسابي'}
                              </button>
                            )}
                            {manager.canWithdraw && (
                              <button
                                type="button"
                                onClick={() => runEntityOp('withdraw')}
                                className={`min-h-[38px] rounded-xl bg-amber-500 hover:bg-amber-400 text-[11px] font-black text-slate-950 ${
                                  !manager.canDeposit ? 'col-span-2' : ''
                                }`}
                              >
                                {isEn ? 'Withdraw' : 'سحب لحسابي الشخصي'}
                              </button>
                            )}
                          </div>
                        </div>
                      )}

                      {entityStatusMsg && entityStatusMsg.accountId === account.id && (
                        <p
                          className={`text-[11px] px-2.5 py-1.5 rounded-lg border font-semibold ${
                            entityStatusMsg.type === 'error'
                              ? 'bg-rose-500/10 border-rose-500/30 text-rose-500'
                              : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500'
                          }`}
                        >
                          {entityStatusMsg.text}
                        </p>
                      )}

                      {accTxs.length > 0 && (
                        <div
                          className={`pt-2 border-t space-y-1 ${
                            isLight ? 'border-slate-200/80' : 'border-white/[0.08]'
                          }`}
                        >
                          <p className="text-[10px] font-bold opacity-60">
                            {isEn ? 'Recent Activity:' : 'أحدث الحركات:'}
                          </p>
                          {accTxs.map((tx) => (
                            <div
                              key={tx.id}
                              className="flex items-center justify-between text-[10px]"
                            >
                              <span className="truncate opacity-80">
                                {tx.direction === 'deposit'
                                  ? isEn
                                    ? 'Deposit'
                                    : 'إيداع'
                                  : tx.direction === 'withdraw'
                                    ? isEn
                                      ? 'Withdraw'
                                      : 'سحب'
                                    : isEn
                                      ? 'Adjust'
                                      : 'تعديل'}{' '}
                                • {tx.actorName}
                              </span>
                              <span
                                className={`font-mono-tabular font-bold shrink-0 ${
                                  tx.direction === 'withdraw'
                                    ? 'text-amber-500'
                                    : 'text-emerald-500'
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

            {/* Quick Recipient Avatars + Instant Transfer Form */}
            <form
              onSubmit={handleTransferSubmit}
              className={`p-4 rounded-2xl border space-y-3.5 ${cardSurface}`}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold flex items-center gap-1.5">
                  <Send className="w-3.5 h-3.5 text-emerald-500" />
                  <span>{isEn ? 'Instant Transfer' : 'تحويل أموال فوري'}</span>
                </h3>
                <span className="text-[10px] opacity-55">
                  {isEn ? '0% Fee' : 'بدون رسوم'}
                </span>
              </div>

              {otherCitizens.length > 0 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {otherCitizens.slice(0, 8).map((c) => {
                    const selected = recipientNatId === c.nationalId;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setRecipientNatId(c.nationalId)}
                        className={`flex flex-col items-center gap-1 px-2 py-1.5 rounded-xl border transition-all shrink-0 w-16 ${
                          selected
                            ? 'border-emerald-500 bg-emerald-500/10'
                            : isLight
                              ? 'border-slate-200/80 bg-slate-50 hover:bg-slate-100'
                              : 'border-white/[0.07] bg-black/40 hover:bg-white/[0.06]'
                        }`}
                      >
                        <AvatarBadge
                          avatarUrl={c.avatarUrl}
                          name={getCitizenFullName(c)}
                          sizeClass="w-8 h-8"
                          textClass="text-[10px]"
                        />
                        <span className="text-[9.5px] font-bold truncate w-full text-center">
                          {c.firstName}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              <div>
                <label className="block text-[11px] font-semibold opacity-65 mb-1">
                  {isEn
                    ? 'Select Citizen or Enter 6-Digit National ID'
                    : 'اختيار سريع من المواطنين أو إدخال الرقم الوطني'}
                </label>
                <select
                  value={matchedRecipient ? matchedRecipient.nationalId : ''}
                  onChange={(e) => setRecipientNatId(e.target.value)}
                  className={`w-full min-h-[40px] px-3 py-1.5 rounded-xl border text-xs mb-2 ${inputSurface}`}
                >
                  <option value="">
                    {isEn ? '-- Select or type National ID below --' : '-- اختر مواطناً أو اكتب الرقم الوطني أدناه --'}
                  </option>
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
                  placeholder={isEn ? 'Recipient National ID (6 digits)' : 'الرقم الوطني للمستلم (6 أرقام)'}
                  dir="ltr"
                  className={`w-full min-h-[42px] px-3 py-2 rounded-xl border text-xs font-mono-tabular ${
                    isEn ? 'text-left' : 'text-right'
                  } ${inputSurface}`}
                />
                {matchedRecipient && (
                  <p className="text-[11px] font-bold text-emerald-500 mt-1">
                    {isEn ? 'Recipient' : 'المستلم'}: {getCitizenFullName(matchedRecipient)}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold opacity-65 mb-1">
                    {isEn ? 'Amount ($)' : 'المبلغ ($)'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="500"
                    className={`w-full min-h-[42px] px-3 py-2 rounded-xl border text-xs font-mono-tabular ${inputSurface}`}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold opacity-65 mb-1">
                    {isEn ? 'Reason' : 'سبب التحويل'}
                  </label>
                  <input
                    type="text"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder={isEn ? 'Payment / Service...' : 'سداد / خدمة...'}
                    className={`w-full min-h-[42px] px-3 py-2 rounded-xl border text-xs ${inputSurface}`}
                  />
                </div>
              </div>

              {error && (
                <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-[11px] font-semibold text-rose-500">
                  {error}
                </div>
              )}
              {successMsg && (
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-semibold text-emerald-500 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-extrabold text-white transition-colors flex items-center justify-center gap-1.5 shadow-sm"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isEn ? 'Send Transfer' : 'إرسال الحوالة'}</span>
              </button>
            </form>
          </>
        )}

        {/* Admin Bank Controls */}
        {isAdminSession && (
          <div className="space-y-3">
            <div className={`p-4 rounded-2xl border space-y-3 ${cardSurface}`}>
              <div className="flex items-center gap-2 text-xs font-extrabold text-violet-500">
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {isEn ? 'Central Bank Controls (Admin)' : 'صلاحيات البنك المركزي (Admin)'}
                </span>
              </div>

              {/* Disburse General Salary */}
              <div
                className={`p-3 rounded-xl border space-y-2.5 ${
                  isLight ? 'bg-slate-50 border-slate-200' : 'bg-black/50 border-white/10'
                }`}
              >
                <p className="text-xs font-bold flex items-center gap-1.5">
                  <Coins className="w-3.5 h-3.5 text-amber-500" />
                  <span>
                    {isEn
                      ? `Disburse Salary to All (${citizens.length})`
                      : `صرف راتب / منحة لجميع المواطنين (${citizens.length})`}
                  </span>
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={1}
                    value={salaryAmount}
                    onChange={(e) => setSalaryAmount(e.target.value)}
                    placeholder={isEn ? 'Amount' : 'المبلغ'}
                    className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-xs font-mono-tabular ${inputSurface}`}
                  />
                  <input
                    type="text"
                    value={salaryReason}
                    onChange={(e) => setSalaryReason(e.target.value)}
                    placeholder={isEn ? 'Reason' : 'البيان'}
                    className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-xs ${inputSurface}`}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setSuccessMsg(null);
                    const amt = Number(salaryAmount);
                    if (!Number.isFinite(amt) || amt <= 0) {
                      setError(isEn ? 'Enter valid amount.' : 'أدخل مبلغ راتب صحيح.');
                      return;
                    }
                    const err = onAdminDisburseSalary(
                      Math.floor(amt),
                      salaryReason.trim() || 'راتب حكومي'
                    );
                    if (err) setError(err);
                    else
                      setSuccessMsg(
                        isEn
                          ? `Disbursed ${formatCurrency(Math.floor(amt))} to all citizens.`
                          : `تم صرف ${formatCurrency(Math.floor(amt))} لجميع المواطنين.`
                      );
                  }}
                  className="w-full min-h-[40px] rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black"
                >
                  {isEn ? 'Disburse Now' : 'صرف للجميع الآن'}
                </button>
              </div>

              {/* Edit Citizen Balance */}
              <div
                className={`p-3 rounded-xl border space-y-2.5 ${
                  isLight ? 'bg-slate-50 border-slate-200' : 'bg-black/50 border-white/10'
                }`}
              >
                <p className="text-xs font-bold">
                  {isEn ? 'Adjust Citizen Balance' : 'تعديل رصيد مواطن محدد'}
                </p>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 opacity-45 absolute right-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={adminSearch}
                    onChange={(e) => setAdminSearch(e.target.value)}
                    placeholder={isEn ? 'Search citizen...' : 'بحث عن مواطن...'}
                    className={`w-full min-h-[38px] pr-8 pl-3 py-1.5 rounded-lg border text-xs ${inputSurface}`}
                  />
                </div>
                <select
                  value={selectedTargetId}
                  onChange={(e) => {
                    setSelectedTargetId(e.target.value);
                    const cit = citizens.find((c) => c.id === e.target.value);
                    if (cit) setAdminEditBalance(String(cit.balance ?? 0));
                  }}
                  className={`w-full min-h-[40px] px-3 py-1.5 rounded-lg border text-xs ${inputSurface}`}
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
                    placeholder={isEn ? 'New Balance' : 'الرصيد الجديد'}
                    className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-xs font-mono-tabular ${inputSurface}`}
                  />
                  <input
                    type="text"
                    value={adminReason}
                    onChange={(e) => setAdminReason(e.target.value)}
                    placeholder={isEn ? 'Reason' : 'السبب'}
                    className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-xs ${inputSurface}`}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setSuccessMsg(null);
                    const bal = Number(adminEditBalance);
                    if (!selectedTargetId || !Number.isFinite(bal) || bal < 0) {
                      setError(
                        isEn
                          ? 'Select a citizen and enter a valid balance.'
                          : 'يرجى تحديد مواطن وإدخال رصيد صحيح.'
                      );
                      return;
                    }
                    const err = onAdminAdjustBalance(
                      selectedTargetId,
                      Math.floor(bal),
                      adminReason
                    );
                    if (err) setError(err);
                    else
                      setSuccessMsg(
                        isEn ? 'Citizen balance updated.' : 'تم تحديث رصيد المواطن بنجاح.'
                      );
                  }}
                  className="w-full min-h-[40px] rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white"
                >
                  {isEn ? 'Update Balance' : 'تحديث الرصيد'}
                </button>
              </div>

              {error && (
                <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-[11px] text-rose-500">
                  {error}
                </div>
              )}
              {successMsg && (
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-[11px] text-emerald-500">
                  {successMsg}
                </div>
              )}
            </div>

            {entityAccounts.length > 0 && (
              <div className={`p-3.5 rounded-2xl border space-y-2.5 ${cardSurface}`}>
                <p className="text-xs font-extrabold">
                  {isEn
                    ? `Entity Accounts (${entityAccounts.length})`
                    : `حسابات الوزارات والعصابات (${entityAccounts.length})`}
                </p>
                <div className="space-y-2">
                  {entityAccounts.map((acc) => (
                    <div
                      key={acc.id}
                      className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${
                        isLight ? 'bg-slate-50 border-slate-200' : 'bg-black/45 border-white/10'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{acc.name}</p>
                        <p className="text-[10px] font-mono-tabular opacity-60">
                          {acc.accountNumber} · {acc.managers.length}{' '}
                          {isEn ? 'managers' : 'مدير'}
                        </p>
                      </div>
                      <span className="text-xs font-black font-mono-tabular text-emerald-500 shrink-0">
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
        <div className={`rounded-2xl border overflow-hidden ${cardSurface}`}>
          <div
            className={`px-4 py-3 border-b flex items-center justify-between ${
              isLight ? 'border-slate-200/80' : 'border-white/[0.08]'
            }`}
          >
            <h3 className="text-xs font-extrabold">
              {isEn
                ? `Transactions (${citizenTxs.length})`
                : `سجل العمليات البنكية (${citizenTxs.length})`}
            </h3>
          </div>
          <div className={`divide-y ${dividerColor}`}>
            {citizenTxs.length === 0 ? (
              <div className="p-6 text-center text-xs opacity-60">
                {isEn ? 'No transactions recorded yet.' : 'لا توجد عمليات بنكية مسجلة حتى الآن.'}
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
                            ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-500'
                            : 'bg-rose-500/10 border-rose-500/25 text-rose-500'
                        }`}
                      >
                        {isIncoming ? (
                          <ArrowDownLeft className="w-4 h-4" />
                        ) : (
                          <ArrowUpRight className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">
                          {isAdminSession
                            ? `${tx.fromName} ← ${tx.toName}`
                            : isIncoming
                              ? isEn
                                ? `From: ${tx.fromName}`
                                : `من: ${tx.fromName}`
                              : isEn
                                ? `To: ${tx.toName}`
                                : `إلى: ${tx.toName}`}
                        </p>
                        <p className="text-[11px] opacity-65 truncate">{tx.reason}</p>
                        <p className="text-[10px] font-mono-tabular opacity-50">
                          {formatDateTime(tx.createdAt)}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`font-mono-tabular text-xs font-extrabold shrink-0 ${
                        isIncoming ? 'text-emerald-500' : 'text-rose-500'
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

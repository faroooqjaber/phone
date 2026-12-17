import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  Edit3,
  History,
  Landmark,
  Plus,
  Shield,
  Skull,
  Trash2,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  Citizen,
  EntityAccount,
  EntityAccountManager,
  EntityAccountType,
  EntityLinkedAgency,
  EntityTransaction,
  Gang,
} from '../types/mdt';
import {
  formatCurrency,
  formatDateTime,
  generateId,
  getCitizenFullName,
} from '../utils/mdtHelpers';

interface AdminEntityAccountsManagerProps {
  entityAccounts: EntityAccount[];
  entityTransactions: EntityTransaction[];
  gangs: Gang[];
  citizens: Citizen[];
  onSaveEntityAccount: (account: EntityAccount, isNew: boolean) => Promise<void> | void;
  onDeleteEntityAccount: (accountId: string) => Promise<void> | void;
  onAdminAdjustEntityAccount: (
    accountId: string,
    mode: 'deposit' | 'withdraw' | 'set',
    amount: number,
    reason: string
  ) => Promise<string | null> | string | null;
}

const AGENCY_LABELS: Record<EntityLinkedAgency, string> = {
  police: 'وزارة الداخلية / الشرطة',
  justice: 'وزارة العدل / القضاء',
  health: 'وزارة الصحة',
  custom: 'جهة حكومية أخرى',
};

function generateEntityAccountNumber(type: EntityAccountType): string {
  const prefix = type === 'gang' ? 'GNG' : 'GOV';
  const num = Math.floor(100000 + Math.random() * 900000);
  return `${prefix}-${num}`;
}

export const AdminEntityAccountsManager: React.FC<AdminEntityAccountsManagerProps> = ({
  entityAccounts,
  entityTransactions,
  gangs,
  citizens,
  onSaveEntityAccount,
  onDeleteEntityAccount,
  onAdminAdjustEntityAccount,
}) => {
  const [filterType, setFilterType] = useState<'all' | EntityAccountType>('all');
  const [selectedLedgerAccountId, setSelectedLedgerAccountId] = useState<string>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Account Create/Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAcc, setEditingAcc] = useState<EntityAccount | null>(null);
  const [accName, setAccName] = useState('');
  const [accNumber, setAccNumber] = useState('');
  const [accType, setAccType] = useState<EntityAccountType>('ministry');
  const [linkedAgency, setLinkedAgency] = useState<EntityLinkedAgency>('police');
  const [linkedGangId, setLinkedGangId] = useState('');
  const [initialBalance, setInitialBalance] = useState('0');
  const [managers, setManagers] = useState<EntityAccountManager[]>([]);
  const [mgrNationalId, setMgrNationalId] = useState('');
  const [mgrCanDeposit, setMgrCanDeposit] = useState(true);
  const [mgrCanWithdraw, setMgrCanWithdraw] = useState(true);
  const [accError, setAccError] = useState<string | null>(null);

  // Balance Adjust Modal
  const [adjustAcc, setAdjustAcc] = useState<EntityAccount | null>(null);
  const [adjustMode, setAdjustMode] = useState<'deposit' | 'withdraw' | 'set'>('deposit');
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustReason, setAdjustReason] = useState('');
  const [adjustError, setAdjustError] = useState<string | null>(null);

  const gangMap = useMemo(() => new Map(gangs.map((g) => [g.id, g])), [gangs]);
  const citizenMap = useMemo(() => new Map(citizens.map((c) => [c.id, c])), [citizens]);

  const filteredAccounts = useMemo(
    () =>
      filterType === 'all'
        ? entityAccounts
        : entityAccounts.filter((a) => a.type === filterType),
    [entityAccounts, filterType]
  );

  const visibleTransactions = useMemo(
    () =>
      selectedLedgerAccountId === 'all'
        ? entityTransactions.slice(0, 60)
        : entityTransactions
            .filter((tx) => tx.accountId === selectedLedgerAccountId)
            .slice(0, 60),
    [entityTransactions, selectedLedgerAccountId]
  );

  const matchedManagerCitizen = useMemo(() => {
    const clean = mgrNationalId.trim();
    if (clean.length !== 6) return null;
    return citizens.find((c) => c.nationalId === clean) ?? null;
  }, [citizens, mgrNationalId]);

  const openNewAccount = () => {
    setEditingAcc(null);
    setAccName('');
    setAccType('ministry');
    setAccNumber(generateEntityAccountNumber('ministry'));
    setLinkedAgency('police');
    setLinkedGangId(gangs[0]?.id ?? '');
    setInitialBalance('0');
    setManagers([]);
    setMgrNationalId('');
    setMgrCanDeposit(true);
    setMgrCanWithdraw(true);
    setAccError(null);
    setModalOpen(true);
  };

  const openEditAccount = (acc: EntityAccount) => {
    setEditingAcc(acc);
    setAccName(acc.name);
    setAccNumber(acc.accountNumber);
    setAccType(acc.type);
    setLinkedAgency(acc.linkedAgency ?? 'police');
    setLinkedGangId(acc.linkedGangId ?? gangs[0]?.id ?? '');
    setInitialBalance(String(acc.balance));
    setManagers(acc.managers ? [...acc.managers] : []);
    setMgrNationalId('');
    setMgrCanDeposit(true);
    setMgrCanWithdraw(true);
    setAccError(null);
    setModalOpen(true);
  };

  const handleAddManager = () => {
    setAccError(null);
    if (!matchedManagerCitizen) {
      setAccError('أدخل رقماً وطنياً صحيحاً من 6 أرقام لمواطن مسجل.');
      return;
    }
    if (
      managers.some(
        (m) =>
          m.citizenId === matchedManagerCitizen.id ||
          m.nationalId === matchedManagerCitizen.nationalId
      )
    ) {
      setAccError('هذا المواطن مضاف بالفعل كمدير لهذا الحساب.');
      return;
    }
    setManagers((prev) => [
      ...prev,
      {
        citizenId: matchedManagerCitizen.id,
        nationalId: matchedManagerCitizen.nationalId,
        canDeposit: mgrCanDeposit,
        canWithdraw: mgrCanWithdraw,
      },
    ]);
    setMgrNationalId('');
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setAccError(null);
    if (!accName.trim()) {
      setAccError('يرجى إدخال اسم الحساب المالي.');
      return;
    }
    if (!accNumber.trim()) {
      setAccError('يرجى إدخال رقم الحساب.');
      return;
    }
    if (accType === 'gang' && !linkedGangId) {
      setAccError('يرجى اختيار العصابة المرتبطة بهذا الحساب.');
      return;
    }

    const finalManagers = [...managers];
    if (
      matchedManagerCitizen &&
      !finalManagers.some(
        (m) =>
          m.citizenId === matchedManagerCitizen.id ||
          m.nationalId === matchedManagerCitizen.nationalId
      )
    ) {
      finalManagers.push({
        citizenId: matchedManagerCitizen.id,
        nationalId: matchedManagerCitizen.nationalId,
        canDeposit: mgrCanDeposit,
        canWithdraw: mgrCanWithdraw,
      });
    }

    const bal = editingAcc ? editingAcc.balance : Math.max(0, Number(initialBalance) || 0);
    const payload: EntityAccount = {
      id: editingAcc ? editingAcc.id : generateId('ent'),
      name: accName.trim(),
      accountNumber: accNumber.trim(),
      type: accType,
      ...(accType === 'ministry' ? { linkedAgency } : { linkedGangId }),
      balance: bal,
      managers: finalManagers,
      createdAt: editingAcc ? editingAcc.createdAt : new Date().toISOString(),
    };

    await onSaveEntityAccount(payload, !editingAcc);
    setModalOpen(false);
  };

  const handleSubmitAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdjustError(null);
    if (!adjustAcc) return;
    const amt = Number(adjustAmount);
    if (Number.isNaN(amt) || amt < 0 || (adjustMode !== 'set' && amt <= 0)) {
      setAdjustError('يرجى إدخال مبلغ صحيح.');
      return;
    }
    const err = await onAdminAdjustEntityAccount(
      adjustAcc.id,
      adjustMode,
      amt,
      adjustReason.trim() || 'تعديل إداري لرصيد الجهة'
    );
    if (err) {
      setAdjustError(err);
      return;
    }
    setAdjustAcc(null);
    setAdjustAmount('');
    setAdjustReason('');
  };

  const totalMinistryBalance = entityAccounts
    .filter((a) => a.type === 'ministry')
    .reduce((sum, a) => sum + (a.balance || 0), 0);
  const totalGangBalance = entityAccounts
    .filter((a) => a.type === 'gang')
    .reduce((sum, a) => sum + (a.balance || 0), 0);

  return (
    <div className="space-y-5" dir="rtl">
      {/* KPI Summary & Filter Bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-[#111827] border border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>إجمالي خزائن الوزارات</span>
            <Building2 className="w-4 h-4 text-sky-400" />
          </div>
          <p className="text-2xl font-black text-white font-mono-tabular mt-2">
            {formatCurrency(totalMinistryBalance)}
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-[#111827] border border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>إجمالي حسابات العصابات</span>
            <Skull className="w-4 h-4 text-purple-400" />
          </div>
          <p className="text-2xl font-black text-white font-mono-tabular mt-2">
            {formatCurrency(totalGangBalance)}
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-[#111827] border border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400">إدارة الحسابات المالية</p>
            <p className="text-sm font-bold text-white mt-1">
              {entityAccounts.length} حساب نشط
            </p>
          </div>
          <button
            type="button"
            onClick={openNewAccount}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-extrabold text-white"
          >
            <Plus className="w-4 h-4" />
            <span>حساب جهة جديد</span>
          </button>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2 bg-[#111827] border border-slate-800 rounded-xl p-2.5">
        {(
          [
            { id: 'all', label: `الكل (${entityAccounts.length})` },
            {
              id: 'ministry',
              label: `الوزارات (${entityAccounts.filter((a) => a.type === 'ministry').length})`,
            },
            {
              id: 'gang',
              label: `العصابات (${entityAccounts.filter((a) => a.type === 'gang').length})`,
            },
          ] as const
        ).map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => setFilterType(pill.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
              filterType === pill.id
                ? 'bg-violet-600 text-white'
                : 'bg-[#0B0F19] text-slate-400 hover:text-white'
            }`}
          >
            {pill.label}
          </button>
        ))}
      </div>

      {/* Accounts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredAccounts.length === 0 ? (
          <div className="md:col-span-2 xl:col-span-3 p-10 rounded-2xl bg-[#111827] border border-slate-800 text-center space-y-2">
            <Landmark className="w-10 h-10 text-slate-600 mx-auto" />
            <p className="text-sm font-bold text-slate-300">لا توجد حسابات مالية في هذا التصنيف</p>
            <p className="text-xs text-slate-500">
              أنشئ حساباً جديداً لأي وزارة أو عصابة وحدد المدراء المخولين بالإيداع أو السحب.
            </p>
          </div>
        ) : (
          filteredAccounts.map((acc) => {
            const linkedGang = acc.linkedGangId ? gangMap.get(acc.linkedGangId) : undefined;
            const accentColor =
              acc.type === 'gang' ? linkedGang?.color ?? '#9333ea' : '#0ea5e9';
            return (
              <div
                key={acc.id}
                className="rounded-2xl bg-[#111827] border border-slate-800 overflow-hidden flex flex-col"
              >
                <div className="h-1.5 w-full" style={{ backgroundColor: accentColor }} />
                <div className="p-4 space-y-3 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold mb-1.5"
                        style={{
                          backgroundColor: `${accentColor}22`,
                          color: accentColor,
                        }}
                      >
                        {acc.type === 'gang' ? (
                          <>
                            <Skull className="w-3 h-3" />
                            <span>{linkedGang?.name ?? 'حساب عصابة'}</span>
                          </>
                        ) : (
                          <>
                            <Building2 className="w-3 h-3" />
                            <span>{AGENCY_LABELS[acc.linkedAgency ?? 'custom']}</span>
                          </>
                        )}
                      </span>
                      <h3 className="text-sm font-extrabold text-white truncate">{acc.name}</h3>
                      <p className="text-[11px] font-mono-tabular text-slate-400">
                        رقم الحساب: {acc.accountNumber}
                      </p>
                    </div>
                  </div>

                  {/* Bold Balance Card */}
                  <div className="p-3 rounded-xl bg-[#0B0F19] border border-slate-800">
                    <p className="text-[11px] text-slate-400">الرصيد الحالي</p>
                    <p className="text-2xl font-black text-emerald-400 font-mono-tabular mt-0.5">
                      {formatCurrency(acc.balance)}
                    </p>
                  </div>

                  {/* Managers Summary */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span className="flex items-center gap-1 font-semibold">
                        <Users className="w-3.5 h-3.5" />
                        <span>المدراء المخولون ({acc.managers.length})</span>
                      </span>
                    </div>
                    {acc.managers.length === 0 ? (
                      <p className="text-[11px] text-slate-500">لا يوجد مدراء معينون بعد.</p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {acc.managers.map((m) => {
                          const cit = citizenMap.get(m.citizenId);
                          return (
                            <span
                              key={m.citizenId}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#0B0F19] border border-slate-800 text-[10px] text-slate-200"
                            >
                              <span>{cit ? getCitizenFullName(cit) : m.nationalId}</span>
                              {m.canDeposit && (
                                <span className="text-emerald-400" title="صلاحية إيداع">
                                  +إيداع
                                </span>
                              )}
                              {m.canWithdraw && (
                                <span className="text-amber-400" title="صلاحية سحب لحسابه الشخصي">
                                  -سحب
                                </span>
                              )}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-4 py-2.5 bg-[#0B0F19] border-t border-slate-800 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setAdjustAcc(acc);
                      setAdjustMode('deposit');
                      setAdjustAmount('');
                      setAdjustReason('');
                      setAdjustError(null);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-emerald-600/20 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-600/30 text-[11px] font-bold"
                  >
                    <Wallet className="w-3.5 h-3.5" />
                    <span>تعديل الرصيد</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedLedgerAccountId(acc.id)}
                    className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
                    title="عرض سجل الحساب"
                  >
                    <History className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditAccount(acc)}
                    className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
                    title="تعديل الحساب والمدراء"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  {confirmDeleteId === acc.id ? (
                    <button
                      type="button"
                      onClick={async () => {
                        await onDeleteEntityAccount(acc.id);
                        setConfirmDeleteId(null);
                      }}
                      className="px-2 py-1.5 rounded-lg bg-red-600 text-white text-[11px] font-bold"
                    >
                      تأكيد
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(acc.id)}
                      className="p-1.5 rounded-lg bg-red-950/50 border border-red-500/30 text-red-300"
                      title="حذف الحساب"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Entity Transactions Ledger */}
      <div className="rounded-2xl bg-[#111827] border border-slate-800 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-violet-400" />
            <h3 className="text-sm font-bold text-white">سجل العمليات المالية للوزارات والعصابات</h3>
          </div>
          <select
            value={selectedLedgerAccountId}
            onChange={(e) => setSelectedLedgerAccountId(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white"
          >
            <option value="all">جميع الحسابات ({entityTransactions.length})</option>
            {entityAccounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          {visibleTransactions.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-6">لا توجد حركات مالية مسجلة بعد.</p>
          ) : (
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 px-3">الحساب</th>
                  <th className="py-2 px-3">العملية</th>
                  <th className="py-2 px-3">المبلغ</th>
                  <th className="py-2 px-3">المنفذ</th>
                  <th className="py-2 px-3">السبب</th>
                  <th className="py-2 px-3">التوقيت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {visibleTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#0B0F19]/60">
                    <td className="py-2.5 px-3 font-bold text-white">{tx.accountName}</td>
                    <td className="py-2.5 px-3">
                      {tx.direction === 'deposit' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-400 font-bold">
                          <ArrowDownLeft className="w-3.5 h-3.5" />
                          إيداع
                        </span>
                      ) : tx.direction === 'withdraw' ? (
                        <span className="inline-flex items-center gap-1 text-amber-400 font-bold">
                          <ArrowUpRight className="w-3.5 h-3.5" />
                          سحب للحساب الشخصي
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-violet-400 font-bold">
                          <Shield className="w-3.5 h-3.5" />
                          تعديل إداري
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-mono-tabular font-extrabold text-white">
                      {formatCurrency(tx.amount)}
                    </td>
                    <td className="py-2.5 px-3 text-slate-300">
                      {tx.actorName} ({tx.actorNationalId})
                    </td>
                    <td className="py-2.5 px-3 text-slate-400">{tx.reason || '—'}</td>
                    <td className="py-2.5 px-3 text-slate-500 font-mono-tabular">
                      {formatDateTime(tx.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Create/Edit Entity Account Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveAccount}
            className="w-full max-w-lg rounded-2xl bg-[#111827] border border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
          >
            <div className="px-4 py-3 bg-[#0B0F19] border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">
                {editingAcc ? 'تعديل الحساب المالي والمدراء' : 'إنشاء حساب مالي لوزارة أو عصابة'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3.5 overflow-y-auto">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setAccType('ministry');
                    if (!editingAcc) setAccNumber(generateEntityAccountNumber('ministry'));
                  }}
                  className={`py-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 ${
                    accType === 'ministry'
                      ? 'bg-sky-600/20 border-sky-500 text-sky-300'
                      : 'bg-[#0B0F19] border-slate-800 text-slate-400'
                  }`}
                >
                  <Building2 className="w-4 h-4" />
                  <span>حساب وزارة / جهة</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAccType('gang');
                    if (!editingAcc) setAccNumber(generateEntityAccountNumber('gang'));
                  }}
                  className={`py-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 ${
                    accType === 'gang'
                      ? 'bg-purple-600/20 border-purple-500 text-purple-300'
                      : 'bg-[#0B0F19] border-slate-800 text-slate-400'
                  }`}
                >
                  <Skull className="w-4 h-4" />
                  <span>حساب عصابة</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">اسم الحساب</label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={accName}
                    onChange={(e) => setAccName(e.target.value)}
                    placeholder={
                      accType === 'ministry' ? 'خزينة وزارة الداخلية' : 'خزينة عصابة قروف ستريت'
                    }
                    className="w-full min-h-[40px] px-3 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    رقم الحساب البنكي
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={32}
                    disabled={Boolean(editingAcc)}
                    dir="ltr"
                    value={accNumber}
                    onChange={(e) => setAccNumber(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs font-mono-tabular text-white text-right disabled:opacity-60"
                  />
                </div>
              </div>

              {accType === 'ministry' ? (
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    الجهة الحكومية المرتبطة (لإظهار الرصيد في لوحتها)
                  </label>
                  <select
                    value={linkedAgency}
                    onChange={(e) => setLinkedAgency(e.target.value as EntityLinkedAgency)}
                    className="w-full min-h-[40px] px-3 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white"
                  >
                    <option value="police">وزارة الداخلية / الشرطة</option>
                    <option value="justice">وزارة العدل / القضاء</option>
                    <option value="health">وزارة الصحة</option>
                    <option value="custom">جهة أخرى</option>
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    العصابة المرتبطة
                  </label>
                  <select
                    value={linkedGangId}
                    onChange={(e) => setLinkedGangId(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white"
                  >
                    <option value="">-- اختر العصابة --</option>
                    {gangs.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {!editingAcc && (
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    الرصيد الافتتاحي ($)
                  </label>
                  <input
                    type="number"
                    min={0}
                    dir="ltr"
                    value={initialBalance}
                    onChange={(e) => setInitialBalance(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs font-mono-tabular text-white text-right"
                  />
                </div>
              )}

              {/* Managers Section */}
              <div className="p-3 rounded-xl bg-[#0B0F19] border border-slate-800 space-y-2.5">
                <p className="text-xs font-bold text-white flex items-center gap-1.5">
                  <UserPlus className="w-4 h-4 text-emerald-400" />
                  <span>تعيين مدراء الحساب (اختيار مواطن أو الرقم الوطني)</span>
                </p>

                <select
                  value={matchedManagerCitizen ? matchedManagerCitizen.nationalId : ''}
                  onChange={(e) => setMgrNationalId(e.target.value)}
                  className="w-full min-h-[36px] px-3 rounded-lg bg-[#111827] border border-slate-700 text-xs text-white"
                >
                  <option value="">-- اختر مواطناً مباشرة أو اكتب رقمه الوطني أدناه --</option>
                  {citizens.map((c) => (
                    <option key={c.id} value={c.nationalId}>
                      {getCitizenFullName(c)} (#{c.nationalId})
                    </option>
                  ))}
                </select>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    maxLength={6}
                    dir="ltr"
                    value={mgrNationalId}
                    onChange={(e) => setMgrNationalId(e.target.value.replace(/\D/g, ''))}
                    placeholder="الرقم الوطني 6 أرقام"
                    className="flex-1 min-w-[140px] min-h-[36px] px-3 rounded-lg bg-[#111827] border border-slate-700 text-xs font-mono-tabular text-white text-right"
                  />
                  <button
                    type="button"
                    onClick={handleAddManager}
                    disabled={!matchedManagerCitizen}
                    className="px-3 min-h-[36px] rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-xs font-bold text-white"
                  >
                    إضافة مدير
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-300">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={mgrCanDeposit}
                      onChange={(e) => setMgrCanDeposit(e.target.checked)}
                      className="accent-emerald-500"
                    />
                    <span>صلاحية الإيداع من حسابه الشخصي</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={mgrCanWithdraw}
                      onChange={(e) => setMgrCanWithdraw(e.target.checked)}
                      className="accent-amber-500"
                    />
                    <span>صلاحية السحب إلى حسابه الشخصي فقط</span>
                  </label>
                </div>

                {mgrNationalId.length === 6 && (
                  <p className={`text-[11px] ${matchedManagerCitizen ? 'text-emerald-400' : 'text-red-400'}`}>
                    {matchedManagerCitizen
                      ? `المواطن: ${getCitizenFullName(matchedManagerCitizen)}`
                      : 'لا يوجد مواطن بهذا الرقم الوطني'}
                  </p>
                )}

                {managers.length > 0 && (
                  <div className="space-y-1.5 pt-1 border-t border-slate-800">
                    {managers.map((m) => {
                      const cit = citizenMap.get(m.citizenId);
                      return (
                        <div
                          key={m.citizenId}
                          className="p-2 rounded-lg bg-[#111827] border border-slate-800 flex items-center justify-between gap-2 text-[11px]"
                        >
                          <div>
                            <p className="font-bold text-white">
                              {cit ? getCitizenFullName(cit) : m.nationalId}
                            </p>
                            <p className="text-[10px] font-mono-tabular text-slate-400">
                              #{m.nationalId}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <label className="inline-flex items-center gap-1 text-emerald-300">
                              <input
                                type="checkbox"
                                checked={m.canDeposit}
                                onChange={(e) =>
                                  setManagers((prev) =>
                                    prev.map((item) =>
                                      item.citizenId === m.citizenId
                                        ? { ...item, canDeposit: e.target.checked }
                                        : item
                                    )
                                  )
                                }
                              />
                              <span>إيداع</span>
                            </label>
                            <label className="inline-flex items-center gap-1 text-amber-300">
                              <input
                                type="checkbox"
                                checked={m.canWithdraw}
                                onChange={(e) =>
                                  setManagers((prev) =>
                                    prev.map((item) =>
                                      item.citizenId === m.citizenId
                                        ? { ...item, canWithdraw: e.target.checked }
                                        : item
                                    )
                                  )
                                }
                              />
                              <span>سحب</span>
                            </label>
                            <button
                              type="button"
                              onClick={() =>
                                setManagers((prev) =>
                                  prev.filter((item) => item.citizenId !== m.citizenId)
                                )
                              }
                              className="p-1 text-red-400 hover:bg-red-950/50 rounded"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {accError && (
                <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
                  {accError}
                </p>
              )}
            </div>

            <div className="px-4 py-3 bg-[#0B0F19] border-t border-slate-800 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="flex-1 min-h-[40px] rounded-xl bg-slate-800 text-xs font-bold text-slate-200"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[40px] rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-extrabold text-white"
              >
                {editingAcc ? 'حفظ التعديلات' : 'إنشاء الحساب'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Admin Balance Adjustment Modal */}
      {adjustAcc && (
        <div className="fixed inset-0 z-[75] bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitAdjust}
            className="w-full max-w-md rounded-2xl bg-[#111827] border border-slate-700 shadow-2xl overflow-hidden"
          >
            <div className="px-4 py-3 bg-[#0B0F19] border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">تعديل رصيد: {adjustAcc.name}</h3>
              <button
                type="button"
                onClick={() => setAdjustAcc(null)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3.5">
              <div className="p-3 rounded-xl bg-[#0B0F19] border border-slate-800 flex items-center justify-between">
                <span className="text-xs text-slate-400">الرصيد الحالي:</span>
                <span className="text-base font-black text-emerald-400 font-mono-tabular">
                  {formatCurrency(adjustAcc.balance)}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'deposit', label: 'إيداع (+)' },
                    { id: 'withdraw', label: 'خصم (-)' },
                    { id: 'set', label: 'تعيين الرصيد' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setAdjustMode(m.id)}
                    className={`py-2 rounded-lg text-xs font-bold border ${
                      adjustMode === m.id
                        ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
                        : 'bg-[#0B0F19] border-slate-800 text-slate-400'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">المبلغ ($)</label>
                <input
                  type="number"
                  required
                  min={adjustMode === 'set' ? 0 : 1}
                  dir="ltr"
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm font-mono-tabular text-white text-right"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  السبب / البيان
                </label>
                <input
                  type="text"
                  maxLength={250}
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder="مثال: دعم ميزانية الوزارة / تعديل إداري"
                  className="w-full min-h-[40px] px-3 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white"
                />
              </div>

              {adjustError && <p className="text-xs text-red-400">{adjustError}</p>}
            </div>

            <div className="px-4 py-3 bg-[#0B0F19] border-t border-slate-800 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAdjustAcc(null)}
                className="flex-1 min-h-[40px] rounded-xl bg-slate-800 text-xs font-bold text-slate-200"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[40px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-extrabold text-white"
              >
                تنفيذ العملية
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

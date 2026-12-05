import React, { useMemo, useState } from 'react';
import { Coins, Gift, Radio, Search, Sparkles, Trophy, UserCheck } from 'lucide-react';
import { TikbookLiveGiftRecord } from '../types/mdt';
import { formatCurrency, formatDateTime } from '../utils/mdtHelpers';
import { TIKBOOK_LIVE_GIFTS } from './phone/TikbookLiveStage';

interface LiveSupportLedgerViewProps {
  giftRecords: TikbookLiveGiftRecord[];
}

export const LiveSupportLedgerView: React.FC<LiveSupportLedgerViewProps> = ({ giftRecords }) => {
  const [search, setSearch] = useState('');
  const [giftFilter, setGiftFilter] = useState<string>('all');

  const sortedRecords = useMemo(
    () => [...giftRecords].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [giftRecords]
  );

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sortedRecords.filter((rec) => {
      if (giftFilter !== 'all' && rec.giftId !== giftFilter) return false;
      if (!q) return true;
      return (
        rec.supporterName.toLowerCase().includes(q) ||
        rec.supporterNationalId.toLowerCase().includes(q) ||
        rec.broadcasterName.toLowerCase().includes(q) ||
        rec.broadcasterNationalId.toLowerCase().includes(q) ||
        rec.streamTitle.toLowerCase().includes(q) ||
        rec.giftName.toLowerCase().includes(q)
      );
    });
  }, [sortedRecords, search, giftFilter]);

  const totalAmount = useMemo(
    () => filteredRecords.reduce((sum, r) => sum + (r.amount ?? 0), 0),
    [filteredRecords]
  );

  const uniqueSupporters = useMemo(
    () => new Set(filteredRecords.map((r) => r.supporterCitizenId)).size,
    [filteredRecords]
  );

  const uniqueBroadcasters = useMemo(
    () => new Set(filteredRecords.map((r) => r.broadcasterOwnerId)).size,
    [filteredRecords]
  );

  return (
    <div className="space-y-5 sm:space-y-6">
      <div>
        <h1 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
          <Gift className="w-5 h-5 text-amber-400" />
          <span>سجل دعم وهدايا بثوث التيك بوك</span>
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
          كشف مالي ورقابي كامل لوزارة العدل والمسؤول العام يوثق كافة تحويلات الهدايا بين الداعمين والمذيعين
        </p>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-xl bg-[#111827] border border-slate-800 flex items-center justify-between gap-2">
          <div>
            <p className="text-xs text-slate-400">إجمالي قيمة الهدايا</p>
            <p className="text-xl sm:text-2xl font-extrabold font-mono-tabular text-amber-400 mt-1">
              {formatCurrency(totalAmount)}
            </p>
          </div>
          <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400">
            <Coins className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#111827] border border-slate-800 flex items-center justify-between gap-2">
          <div>
            <p className="text-xs text-slate-400">عدد الهدايا المرسلة</p>
            <p className="text-xl sm:text-2xl font-extrabold font-mono-tabular text-rose-400 mt-1">
              {filteredRecords.length.toLocaleString('en-US')}
            </p>
          </div>
          <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400">
            <Sparkles className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#111827] border border-slate-800 flex items-center justify-between gap-2">
          <div>
            <p className="text-xs text-slate-400">عدد الداعمين</p>
            <p className="text-xl sm:text-2xl font-extrabold font-mono-tabular text-sky-400 mt-1">
              {uniqueSupporters}
            </p>
          </div>
          <div className="p-2.5 rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-400">
            <UserCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#111827] border border-slate-800 flex items-center justify-between gap-2">
          <div>
            <p className="text-xs text-slate-400">المذيعون المستفيدون</p>
            <p className="text-xl sm:text-2xl font-extrabold font-mono-tabular text-emerald-400 mt-1">
              {uniqueBroadcasters}
            </p>
          </div>
          <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
            <Trophy className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="p-3.5 rounded-xl bg-[#111827] border border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث باسم الداعم، المذيع، الرقم الوطني، أو عنوان البث..."
            className="w-full min-h-[42px] pr-9 pl-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-800 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
          />
        </div>
        <select
          value={giftFilter}
          onChange={(e) => setGiftFilter(e.target.value)}
          className="min-h-[42px] px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-800 text-xs text-white focus:outline-none focus:border-amber-500"
        >
          <option value="all">جميع الهدايا</option>
          {TIKBOOK_LIVE_GIFTS.map((g) => (
            <option key={g.id} value={g.id}>
              {g.emoji} {g.name} ({formatCurrency(g.price)})
            </option>
          ))}
        </select>
      </div>

      {/* Records Table / Mobile Cards */}
      <div className="rounded-xl bg-[#111827] border border-slate-800 overflow-hidden">
        {filteredRecords.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Radio className="w-8 h-8 text-slate-600 mx-auto" />
            <p className="text-sm font-semibold text-slate-300">لا توجد حركات دعم أو هدايا مطابقة</p>
            <p className="text-xs text-slate-500">
              يتم تسجيل كل هدية مرسلة داخل بثوث التيك بوك تلقائياً هنا مع بيانات الداعم والمستلم.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-[#0B0F19] border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="py-3 px-4 font-semibold">الداعم</th>
                    <th className="py-3 px-4 font-semibold">المذيع المستلم</th>
                    <th className="py-3 px-4 font-semibold">الهدية والقيمة</th>
                    <th className="py-3 px-4 font-semibold">عنوان البث</th>
                    <th className="py-3 px-4 font-semibold">التاريخ والوقت</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {filteredRecords.map((rec) => {
                    const giftMeta = TIKBOOK_LIVE_GIFTS.find((g) => g.id === rec.giftId);
                    return (
                      <tr key={rec.id} className="hover:bg-slate-800/30 transition-colors">
                        <td className="py-3 px-4">
                          <p className="font-bold text-white">{rec.supporterName}</p>
                          <p className="text-[11px] font-mono-tabular text-sky-300">
                            #{rec.supporterNationalId}
                          </p>
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-bold text-white">{rec.broadcasterName}</p>
                          <p className="text-[11px] font-mono-tabular text-emerald-300">
                            #{rec.broadcasterNationalId}
                          </p>
                        </td>
                        <td className="py-3 px-4">
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/25">
                            <span>{giftMeta?.emoji ?? '🎁'}</span>
                            <span className="font-bold text-amber-200">{rec.giftName}</span>
                            <span className="font-mono-tabular font-extrabold text-amber-400">
                              ({formatCurrency(rec.amount)})
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-300 max-w-xs truncate">
                          {rec.streamTitle}
                        </td>
                        <td className="py-3 px-4 font-mono-tabular text-slate-400 whitespace-nowrap">
                          {formatDateTime(rec.createdAt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-slate-800/80">
              {filteredRecords.map((rec) => {
                const giftMeta = TIKBOOK_LIVE_GIFTS.find((g) => g.id === rec.giftId);
                return (
                  <div key={rec.id} className="p-3.5 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-200 font-bold">
                        <span>{giftMeta?.emoji ?? '🎁'}</span>
                        <span>{rec.giftName}</span>
                        <span className="font-mono-tabular text-amber-300">
                          {formatCurrency(rec.amount)}
                        </span>
                      </span>
                      <span className="text-[10px] font-mono-tabular text-slate-400">
                        {formatDateTime(rec.createdAt)}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="p-2 rounded-lg bg-[#0B0F19] border border-slate-800">
                        <p className="text-[10px] text-slate-400">الداعم</p>
                        <p className="font-bold text-white truncate">{rec.supporterName}</p>
                        <p className="text-[10px] font-mono-tabular text-sky-300">
                          #{rec.supporterNationalId}
                        </p>
                      </div>
                      <div className="p-2 rounded-lg bg-[#0B0F19] border border-slate-800">
                        <p className="text-[10px] text-slate-400">المذيع المستلم</p>
                        <p className="font-bold text-white truncate">{rec.broadcasterName}</p>
                        <p className="text-[10px] font-mono-tabular text-emerald-300">
                          #{rec.broadcasterNationalId}
                        </p>
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-400 truncate">
                      البث: <span className="text-slate-200">{rec.streamTitle}</span>
                    </p>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CandlestickChart,
  CheckCircle2,
  Flame,
  History,
  Newspaper,
  Power,
  Save,
  Send,
  Settings2,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  CryptoAsset,
  CryptoHolding,
  CryptoMarketSettings,
  CryptoNewsImpact,
  CryptoNewsItem,
  CryptoTransaction,
} from '../types/mdt';
import { formatCurrency, formatDateTime } from '../utils/mdtHelpers';

export interface AdminCryptoMarketManagerProps {
  cryptoAssets: CryptoAsset[];
  cryptoSettings: CryptoMarketSettings;
  cryptoNews: CryptoNewsItem[];
  cryptoHoldings: CryptoHolding[];
  cryptoTransactions: CryptoTransaction[];
  onSetCryptoPrice: (assetId: string, newPrice: number) => Promise<void> | void;
  onTriggerCryptoWave: (
    targetAssetId: string | 'all',
    wave: 'rally' | 'drop' | 'crash'
  ) => Promise<void> | void;
  onUpdateCryptoSettings: (next: CryptoMarketSettings) => Promise<void> | void;
  onCreateCryptoNews: (payload: {
    title: string;
    body: string;
    impact: CryptoNewsImpact;
    targetAssetId: string;
  }) => Promise<void> | void;
  onDeleteCryptoNews: (newsId: string) => Promise<void> | void;
}

function formatPrice(val: number): string {
  if (!Number.isFinite(val)) return '$0.00';
  if (val >= 100) return `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  if (val >= 1) return `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`;
  return `$${val.toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 6 })}`;
}

export const AdminCryptoMarketManager: React.FC<AdminCryptoMarketManagerProps> = ({
  cryptoAssets,
  cryptoSettings,
  cryptoNews,
  cryptoHoldings,
  cryptoTransactions,
  onSetCryptoPrice,
  onTriggerCryptoWave,
  onUpdateCryptoSettings,
  onCreateCryptoNews,
  onDeleteCryptoNews,
}) => {
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});
  const [buySpread, setBuySpread] = useState(String(cryptoSettings.buySpreadPercent));
  const [sellSpread, setSellSpread] = useState(String(cryptoSettings.sellSpreadPercent));
  const [buyFee, setBuyFee] = useState(String(cryptoSettings.buyFeePercent));
  const [sellTax, setSellTax] = useState(String(cryptoSettings.sellTaxPercent));
  const [cooldownMins, setCooldownMins] = useState(String(cryptoSettings.cooldownMinutes));
  const [maxCap, setMaxCap] = useState(String(cryptoSettings.maxInvestmentPerCoin));

  const [newsTitle, setNewsTitle] = useState('');
  const [newsBody, setNewsBody] = useState('');
  const [newsImpact, setNewsImpact] = useState<CryptoNewsImpact>('neutral');
  const [newsTarget, setNewsTarget] = useState<string>('all');

  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    setBuySpread(String(cryptoSettings.buySpreadPercent));
    setSellSpread(String(cryptoSettings.sellSpreadPercent));
    setBuyFee(String(cryptoSettings.buyFeePercent));
    setSellTax(String(cryptoSettings.sellTaxPercent));
    setCooldownMins(String(cryptoSettings.cooldownMinutes));
    setMaxCap(String(cryptoSettings.maxInvestmentPerCoin));
  }, [cryptoSettings]);

  const totalInvestedAllCoins = useMemo(
    () => cryptoHoldings.reduce((sum, h) => sum + (h.totalInvestedAmount ?? 0), 0),
    [cryptoHoldings]
  );

  const totalFeesCollected = useMemo(
    () => cryptoTransactions.reduce((sum, tx) => sum + (tx.feeOrTaxAmount ?? 0), 0),
    [cryptoTransactions]
  );

  const sortedNews = useMemo(
    () => [...cryptoNews].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [cryptoNews]
  );

  const recentTxs = useMemo(
    () => [...cryptoTransactions].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 20),
    [cryptoTransactions]
  );

  const handleToggleTrading = async () => {
    await onUpdateCryptoSettings({
      ...cryptoSettings,
      tradingEnabled: !cryptoSettings.tradingEnabled,
      updatedAt: new Date().toISOString(),
    });
    setFeedback(
      !cryptoSettings.tradingEnabled
        ? 'تم فتح التداول في سوق الاستثمار بنجاح.'
        : 'تم إيقاف وتجميد التداول مؤقتاً من لوحة الإدارة.'
    );
  };

  const handleSaveRules = async (e: React.FormEvent) => {
    e.preventDefault();
    const clampPct = (v: string, fallback: number, max = 50) => {
      const n = Number(v);
      return Number.isFinite(n) ? Math.max(0, Math.min(max, n)) : fallback;
    };
    const nextSettings: CryptoMarketSettings = {
      id: 'main',
      buySpreadPercent: clampPct(buySpread, 1.5, 40),
      sellSpreadPercent: clampPct(sellSpread, 1.5, 40),
      buyFeePercent: clampPct(buyFee, 3, 50),
      sellTaxPercent: clampPct(sellTax, 5, 60),
      cooldownMinutes: Number.isFinite(Number(cooldownMins))
        ? Math.max(0, Math.min(1440, Math.round(Number(cooldownMins))))
        : 5,
      maxInvestmentPerCoin: Math.max(100, Math.min(10000000, Math.round(Number(maxCap) || 50000))),
      tradingEnabled: cryptoSettings.tradingEnabled,
      updatedAt: new Date().toISOString(),
    };
    await onUpdateCryptoSettings(nextSettings);
    setFeedback('تم حفظ القواعد الاقتصادية (السبريد، الضرائب، العداد، وسقف الاستثمار) بنجاح.');
  };

  const handlePublishNews = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsTitle.trim() || !newsBody.trim()) return;
    await onCreateCryptoNews({
      title: newsTitle.trim(),
      body: newsBody.trim(),
      impact: newsImpact,
      targetAssetId: newsTarget,
    });
    setNewsTitle('');
    setNewsBody('');
    setFeedback('تم نشر الخبر الاقتصادي العاجل وتعميمه في تطبيق الاستثمار.');
  };

  return (
    <div className="space-y-6">
      {/* Header & Master Freeze Control */}
      <div className="rounded-2xl bg-[#111827] border border-slate-800 p-4 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-lg font-black text-white flex items-center gap-2">
            <CandlestickChart className="w-5 h-5 text-emerald-400" />
            <span>إدارة سوق الاستثمار والعملات الرقمية</span>
          </h2>
          <p className="text-xs text-slate-400">
            تحكم مباشر بالأسعار، موجات الصعود والانهيار، الضرائب والسبريد، أخبار السوق العاجلة، وإيقاف التداول.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleToggleTrading}
            className={`px-4 py-2.5 rounded-xl text-xs font-black inline-flex items-center gap-2 border transition-colors ${
              cryptoSettings.tradingEnabled
                ? 'bg-rose-600/20 hover:bg-rose-600/30 border-rose-500/40 text-rose-300'
                : 'bg-emerald-600 hover:bg-emerald-500 border-emerald-500 text-white shadow-lg'
            }`}
          >
            <Power className="w-4 h-4" />
            <span>
              {cryptoSettings.tradingEnabled
                ? 'إيقاف التداول مؤقتاً'
                : 'تفعيل وإعادة فتح التداول'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onTriggerCryptoWave('all', 'rally')}
            className="px-3.5 py-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-xs font-bold text-emerald-300 inline-flex items-center gap-1.5"
          >
            <TrendingUp className="w-4 h-4" />
            <span>صعود جماعي</span>
          </button>
          <button
            type="button"
            onClick={() => onTriggerCryptoWave('all', 'drop')}
            className="px-3.5 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-xs font-bold text-amber-300 inline-flex items-center gap-1.5"
          >
            <TrendingDown className="w-4 h-4" />
            <span>هبوط حاد جماعي</span>
          </button>
          <button
            type="button"
            onClick={() => onTriggerCryptoWave('all', 'crash')}
            className="px-3.5 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-xs font-bold text-rose-300 inline-flex items-center gap-1.5"
          >
            <Flame className="w-4 h-4" />
            <span>انهيار سوق شامل</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-bold flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {feedback}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-[11px] opacity-75 hover:opacity-100"
          >
            إخفاء
          </button>
        </div>
      )}

      {/* Market KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl bg-[#111827] border border-slate-800 space-y-1">
          <p className="text-xs text-slate-400">حالة السوق</p>
          <p
            className={`text-base font-black ${
              cryptoSettings.tradingEnabled ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {cryptoSettings.tradingEnabled ? 'مفتوح للتداول' : 'متوقف من الإدارة'}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-[#111827] border border-slate-800 space-y-1">
          <p className="text-xs text-slate-400">إجمالي رؤوس الأموال المستثمرة</p>
          <p className="text-lg font-mono-tabular font-black text-white">
            {formatCurrency(totalInvestedAllCoins)}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-[#111827] border border-slate-800 space-y-1">
          <p className="text-xs text-slate-400">إجمالي العمولات والضرائب المحصّلة</p>
          <p className="text-lg font-mono-tabular font-black text-amber-400">
            {formatCurrency(totalFeesCollected)}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-[#111827] border border-slate-800 space-y-1">
          <p className="text-xs text-slate-400">عدد صفقات التداول</p>
          <p className="text-lg font-mono-tabular font-black text-sky-400">
            {cryptoTransactions.length}
          </p>
        </div>
      </div>

      {/* Coins Control Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {cryptoAssets.map((asset) => {
          const draft = priceDrafts[asset.id] ?? String(asset.currentPrice);
          const isUp = asset.changePercent >= 0;
          return (
            <div
              key={asset.id}
              className="rounded-2xl bg-[#111827] border border-slate-800 p-4 space-y-3.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0"
                    style={{ backgroundColor: asset.accentColor || '#10b981' }}
                  />
                  <div>
                    <h3 className="text-sm font-black text-white">
                      {asset.nameAr} ({asset.symbol})
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      موجات صعود متتالية: {asset.rallyStreak} · الحالة:{' '}
                      {asset.marketStatus === 'crash_risk'
                        ? 'خطر انهيار'
                        : asset.marketStatus === 'volatile'
                        ? 'متذبذب'
                        : 'صاعد'}
                    </p>
                  </div>
                </div>

                <div className="text-left">
                  <p className="text-base font-mono-tabular font-black text-white">
                    {formatPrice(asset.currentPrice)}
                  </p>
                  <p
                    className={`text-xs font-mono-tabular font-bold ${
                      isUp ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {isUp ? '+' : ''}
                    {asset.changePercent.toFixed(2)}%
                  </p>
                </div>
              </div>

              {/* Manual Price Editor */}
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="any"
                  min="0.01"
                  dir="ltr"
                  value={draft}
                  onChange={(e) =>
                    setPriceDrafts((prev) => ({ ...prev, [asset.id]: e.target.value }))
                  }
                  className="flex-1 px-3 py-2 rounded-xl bg-[#0B0F19] border border-slate-700 text-xs font-mono-tabular font-bold text-white focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="button"
                  onClick={async () => {
                    const num = Number(draft);
                    if (!Number.isFinite(num) || num <= 0) return;
                    await onSetCryptoPrice(asset.id, num);
                    setPriceDrafts((prev) => {
                      const next = { ...prev };
                      delete next[asset.id];
                      return next;
                    });
                    setFeedback(`تم تحديث سعر ${asset.symbol} يدوياً إلى ${formatPrice(num)}.`);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white inline-flex items-center gap-1.5 shrink-0"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>تثبيت السعر</span>
                </button>
              </div>

              {/* 1-Click Wave Controls */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => onTriggerCryptoWave(asset.id, 'rally')}
                  className="py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-xs font-bold text-emerald-300 inline-flex items-center justify-center gap-1"
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>صعود</span>
                </button>
                <button
                  type="button"
                  onClick={() => onTriggerCryptoWave(asset.id, 'drop')}
                  className="py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-xs font-bold text-amber-300 inline-flex items-center justify-center gap-1"
                >
                  <TrendingDown className="w-3.5 h-3.5" />
                  <span>هبوط حاد</span>
                </button>
                <button
                  type="button"
                  onClick={() => onTriggerCryptoWave(asset.id, 'crash')}
                  className="py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-xs font-bold text-rose-300 inline-flex items-center justify-center gap-1"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>انهيار</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Economic Rules Form + Breaking News Publisher */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <form
          onSubmit={handleSaveRules}
          className="rounded-2xl bg-[#111827] border border-slate-800 p-4 sm:p-5 space-y-4"
        >
          <h3 className="text-sm font-black text-white flex items-center gap-2">
            <Settings2 className="w-4 h-4 text-amber-400" />
            <span>قواعد السوق والتوازن الاقتصادي</span>
          </h3>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-300 mb-1">
                فارق سعر الشراء (Buy Spread %)
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="40"
                dir="ltr"
                value={buySpread}
                onChange={(e) => setBuySpread(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#0B0F19] border border-slate-700 text-xs font-mono-tabular text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-300 mb-1">
                فارق سعر البيع (Sell Spread %)
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="40"
                dir="ltr"
                value={sellSpread}
                onChange={(e) => setSellSpread(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#0B0F19] border border-slate-700 text-xs font-mono-tabular text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-300 mb-1">
                عمولة الشراء (Buy Fee %)
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="50"
                dir="ltr"
                value={buyFee}
                onChange={(e) => setBuyFee(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#0B0F19] border border-slate-700 text-xs font-mono-tabular text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-300 mb-1">
                ضريبة البيع والسحب (Sell Tax %)
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="60"
                dir="ltr"
                value={sellTax}
                onChange={(e) => setSellTax(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#0B0F19] border border-slate-700 text-xs font-mono-tabular text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-300 mb-1">
                فترة الانتظار بعد الشراء (دقيقة)
              </label>
              <input
                type="number"
                min="0"
                max="1440"
                dir="ltr"
                value={cooldownMins}
                onChange={(e) => setCooldownMins(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#0B0F19] border border-slate-700 text-xs font-mono-tabular text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-300 mb-1">
                سقف الاستثمار لكل عملة ($)
              </label>
              <input
                type="number"
                min="100"
                step="500"
                dir="ltr"
                value={maxCap}
                onChange={(e) => setMaxCap(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#0B0F19] border border-slate-700 text-xs font-mono-tabular text-white"
              />
            </div>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={async () => {
                await onUpdateCryptoSettings({
                  ...cryptoSettings,
                  buySpreadPercent: 1.5,
                  sellSpreadPercent: 1.5,
                  buyFeePercent: 3,
                  sellTaxPercent: 5,
                  cooldownMinutes: 5,
                  updatedAt: new Date().toISOString(),
                });
                setFeedback('تم تطبيق الإعدادات المتوازنة الموصى بها لسوق الاستثمار بنجاح.');
              }}
              className="w-full py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-xs font-bold text-amber-300"
            >
              تطبيق الإعدادات المتوازنة الموصى بها (1.5% / 3% / 5% / 5 د)
            </button>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-black text-white inline-flex items-center justify-center gap-2"
            >
              <Save className="w-4 h-4" />
              <span>حفظ إعدادات السوق والضرائب</span>
            </button>
          </div>
        </form>

        <form
          onSubmit={handlePublishNews}
          className="rounded-2xl bg-[#111827] border border-slate-800 p-4 sm:p-5 space-y-3.5"
        >
          <h3 className="text-sm font-black text-white flex items-center gap-2">
            <Newspaper className="w-4 h-4 text-sky-400" />
            <span>نشر خبر أو تحذير سوق عاجل</span>
          </h3>

          <input
            type="text"
            required
            value={newsTitle}
            onChange={(e) => setNewsTitle(e.target.value)}
            placeholder="عنوان الخبر العاجل (مثال: تحذير من تذبذب عنيف في BitCoinX)..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0F19] border border-slate-700 text-xs text-white"
          />

          <textarea
            required
            rows={3}
            value={newsBody}
            onChange={(e) => setNewsBody(e.target.value)}
            placeholder="تفاصيل الخبر الاقتصادي وتأثيره على المستثمرين..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0F19] border border-slate-700 text-xs text-white resize-none"
          />

          <div className="grid grid-cols-2 gap-3">
            <select
              value={newsImpact}
              onChange={(e) => setNewsImpact(e.target.value as CryptoNewsImpact)}
              className="px-3 py-2 rounded-xl bg-[#0B0F19] border border-slate-700 text-xs text-white"
            >
              <option value="neutral">تنبيه عام</option>
              <option value="bullish">إيجابي / دعم للسوق</option>
              <option value="bearish">سلبي / تصحيح مرتقب</option>
              <option value="crash">خطر انهيار عاجل</option>
            </select>

            <select
              value={newsTarget}
              onChange={(e) => setNewsTarget(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#0B0F19] border border-slate-700 text-xs text-white"
            >
              <option value="all">السوق بالكامل</option>
              {cryptoAssets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nameAr} ({a.symbol})
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-xs font-black text-white inline-flex items-center justify-center gap-2"
          >
            <Send className="w-4 h-4" />
            <span>نشر الخبر العاجل في السوق</span>
          </button>
        </form>
      </div>

      {/* Published News + Recent Trades */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-[#111827] border border-slate-800 p-4 space-y-3">
          <h3 className="text-sm font-black text-white">الأخبار المنشورة ({sortedNews.length})</h3>
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {sortedNews.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">لا توجد أخبار منشورة حالياً.</p>
            ) : (
              sortedNews.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl bg-[#0B0F19] border border-slate-800 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs font-extrabold text-white">{item.title}</p>
                    <p className="text-[11px] text-slate-400 leading-relaxed">{item.body}</p>
                    <p className="text-[10px] text-slate-500 font-mono-tabular">
                      {formatDateTime(item.createdAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteCryptoNews(item.id)}
                    className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 shrink-0"
                    title="حذف الخبر"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl bg-[#111827] border border-slate-800 p-4 space-y-3">
          <h3 className="text-sm font-black text-white flex items-center gap-2">
            <History className="w-4 h-4 text-sky-400" />
            <span>أحدث صفقات المواطنين</span>
          </h3>
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {recentTxs.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                لم تُنفّذ أي صفقات استثمار بعد.
              </p>
            ) : (
              recentTxs.map((tx) => (
                <div
                  key={tx.id}
                  className="p-2.5 rounded-xl bg-[#0B0F19] border border-slate-800 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-white truncate">
                      {tx.citizenName} (#{tx.citizenNationalId})
                    </p>
                    <p className="text-[11px] text-slate-400 font-mono-tabular">
                      {tx.side === 'buy' ? 'شراء' : 'بيع'} {tx.quantity.toFixed(4)} {tx.assetSymbol}
                    </p>
                  </div>
                  <div className="text-left shrink-0">
                    <p
                      className={`font-mono-tabular font-black ${
                        tx.side === 'buy' ? 'text-rose-400' : 'text-emerald-400'
                      }`}
                    >
                      {formatCurrency(tx.netBankAmount)}
                    </p>
                    <p className="text-[10px] font-mono-tabular text-amber-400">
                      رسوم: {formatCurrency(tx.feeOrTaxAmount)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Ban,
  CandlestickChart,
  CheckCircle2,
  Clock,
  Coins,
  Flame,
  History,
  Lock,
  Newspaper,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Citizen,
  CryptoAsset,
  CryptoHolding,
  CryptoMarketSettings,
  CryptoMarketStatus,
  CryptoNewsImpact,
  CryptoNewsItem,
  CryptoTransaction,
  PhoneLanguage,
  PhoneThemeMode,
} from '../../types/mdt';
import { formatCurrency, formatDateTime } from '../../utils/mdtHelpers';
import { getPhoneCopy } from '../../utils/phoneI18n';

interface PhoneInvestmentsAppProps {
  currentCitizen: Citizen | null;
  isAdminSession: boolean;
  assets: CryptoAsset[];
  settings: CryptoMarketSettings;
  holdings: CryptoHolding[];
  news: CryptoNewsItem[];
  transactions: CryptoTransaction[];
  theme?: PhoneThemeMode;
  language?: PhoneLanguage;
  onBack: () => void;
  onBuyCrypto: (assetId: string, principalUsd: number) => Promise<string | null> | string | null;
  onSellCrypto: (assetId: string, quantity: number) => Promise<string | null> | string | null;
}

type InvestTab = 'market' | 'portfolio' | 'news';

function formatCryptoPrice(price: number): string {
  if (!Number.isFinite(price)) return '$0.00';
  if (price >= 1000) {
    return `$${price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  if (price >= 1) {
    return `$${price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`;
  }
  return `$${price.toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 6 })}`;
}

function formatCryptoQty(qty: number): string {
  if (!Number.isFinite(qty) || qty <= 0) return '0';
  if (qty >= 100) return qty.toLocaleString('en-US', { maximumFractionDigits: 3 });
  if (qty >= 1) return qty.toLocaleString('en-US', { maximumFractionDigits: 4 });
  return qty.toLocaleString('en-US', { maximumFractionDigits: 6 });
}

function formatCountdownMs(ms: number): string {
  if (ms <= 0) return '00:00';
  const totalSec = Math.ceil(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const PhoneInvestmentsApp: React.FC<PhoneInvestmentsAppProps> = ({
  currentCitizen,
  isAdminSession,
  assets,
  settings,
  holdings,
  news,
  transactions,
  theme = 'dark',
  language = 'ar',
  onBack,
  onBuyCrypto,
  onSellCrypto,
}) => {
  const isDark = theme === 'dark';
  const isEn = language === 'en';
  const copy = getPhoneCopy(language);
  const t = copy.investments;

  const [activeTab, setActiveTab] = useState<InvestTab>('market');
  const [selectedAssetId, setSelectedAssetId] = useState<string>(assets[0]?.id ?? 'crypto-btcx');
  const [tradeSide, setTradeSide] = useState<'buy' | 'sell'>('buy');
  const [buyUsdInput, setBuyUsdInput] = useState<string>('500');
  const [sellQtyInput, setSellQtyInput] = useState<string>('');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Live 1-second tick for cooldown countdown timers
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!assets.some((a) => a.id === selectedAssetId) && assets.length > 0) {
      setSelectedAssetId(assets[0].id);
    }
  }, [assets, selectedAssetId]);

  const selectedAsset = useMemo(
    () => assets.find((a) => a.id === selectedAssetId) ?? assets[0] ?? null,
    [assets, selectedAssetId]
  );

  const myHoldings = useMemo(() => {
    if (!currentCitizen) return [];
    return holdings.filter((h) => h.citizenId === currentCitizen.id && h.quantity > 0.000001);
  }, [holdings, currentCitizen]);

  const myTransactions = useMemo(() => {
    const list = currentCitizen
      ? transactions.filter((tx) => tx.citizenId === currentCitizen.id)
      : transactions;
    return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 60);
  }, [transactions, currentCitizen]);

  const sortedNews = useMemo(
    () => [...news].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [news]
  );

  const selectedHolding = useMemo(() => {
    if (!currentCitizen || !selectedAsset) return null;
    return myHoldings.find((h) => h.assetId === selectedAsset.id) ?? null;
  }, [myHoldings, currentCitizen, selectedAsset]);

  // Portfolio valuation (gross & true after-spread, after-tax exit value)
  const portfolioSummary = useMemo(() => {
    let totalGrossValue = 0;
    let totalNetExitValue = 0;
    let totalCostWithFees = 0;
    let totalPrincipal = 0;

    const enriched = myHoldings
      .map((holding) => {
        const asset = assets.find((a) => a.id === holding.assetId);
        if (!asset) return null;
        const sellUnitPrice = asset.currentPrice * (1 - settings.sellSpreadPercent / 100);
        const grossAtMarket = holding.quantity * asset.currentPrice;
        const grossAtBid = holding.quantity * sellUnitPrice;
        const taxAmount = grossAtBid * (settings.sellTaxPercent / 100);
        const netExitValue = Math.max(0, grossAtBid - taxAmount);
        const netPnl = netExitValue - holding.totalCostWithFees;
        const netPnlPct =
          holding.totalCostWithFees > 0 ? (netPnl / holding.totalCostWithFees) * 100 : 0;
        const cooldownMsRemaining = Math.max(0, Date.parse(holding.cooldownUntil) - nowMs);

        totalGrossValue += grossAtMarket;
        totalNetExitValue += netExitValue;
        totalCostWithFees += holding.totalCostWithFees;
        totalPrincipal += holding.totalInvestedAmount;

        return {
          holding,
          asset,
          sellUnitPrice,
          grossAtMarket,
          netExitValue,
          netPnl,
          netPnlPct,
          cooldownMsRemaining,
        };
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item));

    const totalNetPnl = totalNetExitValue - totalCostWithFees;
    const totalNetPnlPct = totalCostWithFees > 0 ? (totalNetPnl / totalCostWithFees) * 100 : 0;

    return {
      items: enriched,
      totalGrossValue,
      totalNetExitValue,
      totalCostWithFees,
      totalPrincipal,
      totalNetPnl,
      totalNetPnlPct,
    };
  }, [myHoldings, assets, settings.sellSpreadPercent, settings.sellTaxPercent, nowMs]);

  const statusMeta = (status: CryptoMarketStatus) => {
    if (status === 'crash_risk') {
      return {
        label: t.statusCrashRisk,
        cls: 'bg-rose-500/15 text-rose-400 border-rose-500/35',
        icon: <Flame className="w-3 h-3" />,
      };
    }
    if (status === 'volatile') {
      return {
        label: t.statusVolatile,
        cls: 'bg-amber-500/15 text-amber-400 border-amber-500/35',
        icon: <AlertTriangle className="w-3 h-3" />,
      };
    }
    return {
      label: t.statusBullish,
      cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/35',
      icon: <TrendingUp className="w-3 h-3" />,
    };
  };

  const newsImpactMeta = (impact: CryptoNewsImpact) => {
    switch (impact) {
      case 'bullish':
        return {
          label: t.impactPositive,
          cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
        };
      case 'bearish':
        return {
          label: t.impactNegative,
          cls: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
        };
      case 'crash':
        return {
          label: t.impactCrash,
          cls: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
        };
      default:
        return {
          label: t.impactNeutral,
          cls: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
        };
    }
  };

  // Interactive SVG Chart calculations
  const chartData = useMemo(() => {
    if (!selectedAsset) return null;
    const raw =
      Array.isArray(selectedAsset.priceHistory) && selectedAsset.priceHistory.length > 0
        ? selectedAsset.priceHistory
        : [selectedAsset.currentPrice];
    const points = raw.length === 1 ? [raw[0], raw[0]] : raw;
    const min = Math.min(...points);
    const max = Math.max(...points);
    const span = max - min || Math.max(1, max * 0.05);
    const pad = span * 0.14;
    const yMin = Math.max(0.0001, min - pad);
    const yMax = max + pad;
    const ySpan = yMax - yMin || 1;

    const width = 320;
    const height = 128;

    const coords = points.map((val, idx) => {
      const x = (idx / Math.max(1, points.length - 1)) * width;
      const y = height - ((val - yMin) / ySpan) * (height - 14) - 7;
      return { x, y, val, idx };
    });

    const linePath = coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.y.toFixed(1)}`)
      .join(' ');
    const areaPath = `${linePath} L${width},${height} L0,${height} Z`;

    return {
      points,
      coords,
      linePath,
      areaPath,
      min,
      max,
      width,
      height,
      isUp: points[points.length - 1] >= points[0],
    };
  }, [selectedAsset]);

  // Trade Calculation Preview
  const bankBalance = currentCitizen?.balance ?? 0;
  const buyUnitPrice = selectedAsset
    ? selectedAsset.currentPrice * (1 + settings.buySpreadPercent / 100)
    : 0;
  const sellUnitPrice = selectedAsset
    ? selectedAsset.currentPrice * (1 - settings.sellSpreadPercent / 100)
    : 0;

  const activePrincipalOnCoin = selectedHolding?.totalInvestedAmount ?? 0;
  const remainingCapUsd = Math.max(0, settings.maxInvestmentPerCoin - activePrincipalOnCoin);
  const maxBuyByBalance = Math.max(
    0,
    Math.floor((bankBalance / (1 + settings.buyFeePercent / 100)) * 100) / 100
  );
  const maxAllowedBuyUsd = Math.min(remainingCapUsd, maxBuyByBalance);

  const parsedBuyUsd = Math.max(0, Number(buyUsdInput) || 0);
  const buyFeeUsd = parsedBuyUsd * (settings.buyFeePercent / 100);
  const totalBuyDebit = parsedBuyUsd + buyFeeUsd;
  const estimatedBuyQty = buyUnitPrice > 0 ? parsedBuyUsd / buyUnitPrice : 0;

  const parsedSellQty = Math.max(0, Number(sellQtyInput) || 0);
  const ownedQty = selectedHolding?.quantity ?? 0;
  const clampedSellQty = Math.min(ownedQty, parsedSellQty);
  const grossSellUsd = clampedSellQty * sellUnitPrice;
  const sellTaxUsd = grossSellUsd * (settings.sellTaxPercent / 100);
  const netSellCredit = Math.max(0, grossSellUsd - sellTaxUsd);

  const selectedCooldownMs = selectedHolding
    ? Math.max(0, Date.parse(selectedHolding.cooldownUntil) - nowMs)
    : 0;
  const isSellLocked = selectedCooldownMs > 0;

  const handleSubmitTrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAsset || isSubmitting) return;
    setFeedback(null);

    if (!currentCitizen) {
      setFeedback({
        type: 'error',
        text: isEn
          ? 'Trading requires a citizen bank account.'
          : 'التداول متاح لحسابات المواطنين المرتبطة برصيد بنكي.',
      });
      return;
    }

    if (!settings.tradingEnabled) {
      setFeedback({ type: 'error', text: t.marketHaltedBanner });
      return;
    }

    setIsSubmitting(true);
    try {
      if (tradeSide === 'buy') {
        if (parsedBuyUsd <= 0) {
          setFeedback({
            type: 'error',
            text: isEn ? 'Enter a valid USD amount.' : 'أدخل مبلغاً صحيحاً للشراء.',
          });
          return;
        }
        if (parsedBuyUsd > remainingCapUsd + 0.001) {
          setFeedback({ type: 'error', text: t.capExceeded });
          return;
        }
        if (totalBuyDebit > bankBalance + 0.001) {
          setFeedback({ type: 'error', text: t.insufficientBalance });
          return;
        }
        const err = await onBuyCrypto(selectedAsset.id, parsedBuyUsd);
        if (err) {
          setFeedback({ type: 'error', text: err });
        } else {
          setFeedback({
            type: 'success',
            text: isEn
              ? `Bought ${formatCryptoQty(estimatedBuyQty)} ${selectedAsset.symbol}`
              : `تم شراء ${formatCryptoQty(estimatedBuyQty)} ${selectedAsset.symbol} بنجاح`,
          });
        }
      } else {
        if (!selectedHolding || ownedQty <= 0.000001) {
          setFeedback({ type: 'error', text: t.noHoldingsYet });
          return;
        }
        if (isSellLocked) {
          setFeedback({ type: 'error', text: t.cooldownDesc });
          return;
        }
        if (clampedSellQty <= 0) {
          setFeedback({
            type: 'error',
            text: isEn ? 'Select quantity to sell.' : 'حدد الكمية المطلوب بيعها.',
          });
          return;
        }
        const err = await onSellCrypto(selectedAsset.id, clampedSellQty);
        if (err) {
          setFeedback({ type: 'error', text: err });
        } else {
          setSellQtyInput('');
          setFeedback({
            type: 'success',
            text: isEn
              ? `Sold & credited ${formatCurrency(netSellCredit)}`
              : `تم البيع وإيداع ${formatCurrency(netSellCredit)} في بنكك`,
          });
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const activePoint =
    chartData && hoveredIdx !== null ? chartData.coords[hoveredIdx] ?? null : null;

  return (
    <div
      className={`flex-1 flex flex-col overflow-hidden ${
        isDark ? 'bg-[#000000] text-white' : 'bg-[#F2F2F7] text-slate-900'
      }`}
    >
      {/* Compact iOS Sticky Header */}
      <div
        className={`px-3.5 pt-2.5 pb-2 border-b shrink-0 backdrop-blur-xl space-y-2 ${
          isDark ? 'bg-[#111318]/92 border-white/10' : 'bg-white/90 border-slate-200'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                isDark
                  ? 'bg-white/10 text-slate-200 hover:bg-white/20'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
              aria-label="Back"
            >
              <ArrowRight className={`w-4 h-4 ${isEn ? 'rotate-180' : ''}`} />
            </button>
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-white shadow shrink-0">
              <CandlestickChart className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-black truncate leading-tight">{t.title}</h2>
              <p className="text-[10px] opacity-60 truncate leading-tight">{t.subtitle}</p>
            </div>
          </div>

          {!isAdminSession && currentCitizen && (
            <div
              className={`px-2.5 py-1 rounded-xl border text-end shrink-0 ${
                isDark
                  ? 'bg-emerald-500/10 border-emerald-500/25'
                  : 'bg-emerald-50 border-emerald-200'
              }`}
            >
              <p className="text-[9px] font-semibold opacity-65 leading-none">{t.bankBalance}</p>
              <p className="text-xs font-mono-tabular font-black text-emerald-500 leading-tight mt-0.5">
                {formatCurrency(bankBalance)}
              </p>
            </div>
          )}
        </div>

        {/* Segmented Control */}
        <div
          className={`grid grid-cols-3 p-1 rounded-xl gap-1 ${
            isDark ? 'bg-white/[0.06]' : 'bg-slate-200/75'
          }`}
        >
          {(
            [
              { id: 'market', label: t.marketTab, icon: <CandlestickChart className="w-3.5 h-3.5" /> },
              {
                id: 'portfolio',
                label: t.portfolioTab,
                icon: <Wallet className="w-3.5 h-3.5" />,
                badge: myHoldings.length > 0 ? myHoldings.length : undefined,
              },
              {
                id: 'news',
                label: t.newsTab,
                icon: <Newspaper className="w-3.5 h-3.5" />,
              },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[34px] px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition-all ${
                  active
                    ? isDark
                      ? 'bg-[#2C2C2E] text-white shadow'
                      : 'bg-white text-slate-900 shadow-sm'
                    : isDark
                    ? 'text-slate-400 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.icon}
                <span className="truncate">{tab.label}</span>
                {'badge' in tab && tab.badge !== undefined && (
                  <span className="px-1.5 py-0.2 rounded-full bg-emerald-500 text-white text-[9px] font-mono-tabular">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Scrollable Content */}
      <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3">
        {/* Market Halted Banner */}
        {!settings.tradingEnabled && (
          <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-500/35 text-rose-400 flex items-center gap-2.5 text-xs font-bold">
            <Ban className="w-4 h-4 shrink-0" />
            <span>{t.marketHaltedBanner}</span>
          </div>
        )}

        {/* Latest Breaking Market News Ticker */}
        {sortedNews.length > 0 && activeTab !== 'news' && (
          <button
            type="button"
            onClick={() => setActiveTab('news')}
            className={`w-full px-3 py-2 rounded-2xl border text-start flex items-center justify-between gap-2 transition-colors ${
              isDark
                ? 'bg-[#161922] border-amber-500/25 hover:border-amber-400/50'
                : 'bg-amber-50/90 border-amber-200 hover:border-amber-300'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`px-1.5 py-0.5 rounded-md border text-[9px] font-black shrink-0 ${
                  newsImpactMeta(sortedNews[0].impact).cls
                }`}
              >
                {newsImpactMeta(sortedNews[0].impact).label}
              </span>
              <p className="text-[11px] font-bold truncate">{sortedNews[0].title}</p>
            </div>
            <Newspaper className="w-3.5 h-3.5 opacity-55 shrink-0" />
          </button>
        )}

        {/* ==================== TAB 1: MARKET & TRADING ==================== */}
        {activeTab === 'market' && (
          <div className="space-y-3">
            {/* 4 Coin Selector Strip */}
            <div className="grid grid-cols-2 gap-2">
              {assets.map((asset) => {
                const isSelected = selectedAsset?.id === asset.id;
                const up = asset.changePercent >= 0;
                const st = statusMeta(asset.marketStatus);
                return (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => {
                      setSelectedAssetId(asset.id);
                      setHoveredIdx(null);
                      setFeedback(null);
                    }}
                    className={`p-2.5 rounded-2xl border text-start transition-all space-y-1.5 ${
                      isSelected
                        ? isDark
                          ? 'bg-[#18212C] border-emerald-500/60 shadow-lg shadow-emerald-950/30'
                          : 'bg-white border-emerald-600 shadow-md ring-1 ring-emerald-500/20'
                        : isDark
                        ? 'bg-[#12151C] border-white/10 hover:border-white/20'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: asset.accentColor || '#10b981' }}
                        />
                        <span className="text-xs font-black tracking-tight">{asset.symbol}</span>
                      </div>
                      <span
                        className={`text-[10px] font-mono-tabular font-bold inline-flex items-center ${
                          up ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {up ? '+' : ''}
                        {asset.changePercent.toFixed(2)}%
                      </span>
                    </div>
                    <div className="flex items-end justify-between gap-1">
                      <span className="text-xs font-mono-tabular font-extrabold">
                        {formatCryptoPrice(asset.currentPrice)}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded-md border text-[9px] font-bold inline-flex items-center gap-0.5 ${st.cls}`}
                      >
                        {st.icon}
                        <span>{st.label}</span>
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Asset Detail + Interactive Chart */}
            {selectedAsset && chartData && (
              <div
                className={`p-3.5 rounded-2xl border space-y-3 ${
                  isDark
                    ? 'bg-[#12151C] border-white/10'
                    : 'bg-white border-slate-200 shadow-sm'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: selectedAsset.accentColor || '#10b981' }}
                      />
                      <h3 className="text-sm font-black">
                        {isEn ? selectedAsset.nameEn : selectedAsset.nameAr}
                      </h3>
                      <span className="text-[11px] font-mono-tabular opacity-55">
                        ({selectedAsset.symbol})
                      </span>
                    </div>
                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="text-xl font-mono-tabular font-black">
                        {activePoint
                          ? formatCryptoPrice(activePoint.val)
                          : formatCryptoPrice(selectedAsset.currentPrice)}
                      </span>
                      <span
                        className={`text-xs font-mono-tabular font-bold inline-flex items-center gap-0.5 ${
                          selectedAsset.changePercent >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {selectedAsset.changePercent >= 0 ? (
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        ) : (
                          <ArrowDownRight className="w-3.5 h-3.5" />
                        )}
                        {selectedAsset.changePercent >= 0 ? '+' : ''}
                        {selectedAsset.changePercent.toFixed(2)}%
                      </span>
                    </div>
                  </div>

                  <div className="text-end space-y-1">
                    {(() => {
                      const st = statusMeta(selectedAsset.marketStatus);
                      return (
                        <span
                          className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold inline-flex items-center gap-1 ${st.cls}`}
                        >
                          {st.icon}
                          <span>{st.label}</span>
                        </span>
                      );
                    })()}
                    <p className="text-[10px] font-mono-tabular opacity-60">
                      {t.low24}: {formatCryptoPrice(chartData.min)} · {t.high24}:{' '}
                      {formatCryptoPrice(chartData.max)}
                    </p>
                  </div>
                </div>

                {/* SVG Line & Area Chart */}
                <div
                  className={`rounded-xl p-2 border ${
                    isDark ? 'bg-[#090C11] border-white/[0.06]' : 'bg-slate-50 border-slate-200/80'
                  }`}
                  dir="ltr"
                >
                  <svg
                    viewBox={`0 0 ${chartData.width} ${chartData.height}`}
                    className="w-full h-32 overflow-visible touch-none"
                    onMouseLeave={() => setHoveredIdx(null)}
                  >
                    <defs>
                      <linearGradient id={`grad-${selectedAsset.id}`} x1="0" y1="0" x2="0" y2="1">
                        <stop
                          offset="0%"
                          stopColor={chartData.isUp ? '#10B981' : '#F43F5E'}
                          stopOpacity="0.35"
                        />
                        <stop
                          offset="100%"
                          stopColor={chartData.isUp ? '#10B981' : '#F43F5E'}
                          stopOpacity="0"
                        />
                      </linearGradient>
                    </defs>
                    <line
                      x1="0"
                      y1={chartData.height * 0.25}
                      x2={chartData.width}
                      y2={chartData.height * 0.25}
                      stroke="currentColor"
                      strokeOpacity="0.08"
                      strokeDasharray="3 3"
                    />
                    <line
                      x1="0"
                      y1={chartData.height * 0.55}
                      x2={chartData.width}
                      y2={chartData.height * 0.55}
                      stroke="currentColor"
                      strokeOpacity="0.08"
                      strokeDasharray="3 3"
                    />
                    <line
                      x1="0"
                      y1={chartData.height * 0.85}
                      x2={chartData.width}
                      y2={chartData.height * 0.85}
                      stroke="currentColor"
                      strokeOpacity="0.08"
                      strokeDasharray="3 3"
                    />
                    <path d={chartData.areaPath} fill={`url(#grad-${selectedAsset.id})`} />
                    <path
                      d={chartData.linePath}
                      fill="none"
                      stroke={chartData.isUp ? '#10B981' : '#F43F5E'}
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {chartData.coords.map((pt) => (
                      <rect
                        key={pt.idx}
                        x={Math.max(0, pt.x - chartData.width / chartData.coords.length / 2)}
                        y={0}
                        width={chartData.width / chartData.coords.length}
                        height={chartData.height}
                        fill="transparent"
                        className="cursor-crosshair"
                        onMouseEnter={() => setHoveredIdx(pt.idx)}
                        onClick={() => setHoveredIdx(pt.idx)}
                      />
                    ))}
                    {(() => {
                      const focus =
                        activePoint ?? chartData.coords[chartData.coords.length - 1];
                      return (
                        <>
                          <line
                            x1={focus.x}
                            y1={0}
                            x2={focus.x}
                            y2={chartData.height}
                            stroke={chartData.isUp ? '#34D399' : '#FB7185'}
                            strokeOpacity="0.45"
                            strokeDasharray="2 2"
                          />
                          <circle
                            cx={focus.x}
                            cy={focus.y}
                            r="4"
                            fill={chartData.isUp ? '#10B981' : '#F43F5E'}
                            stroke="#FFFFFF"
                            strokeWidth="1.5"
                          />
                        </>
                      );
                    })()}
                  </svg>
                </div>

                {/* Ask / Bid Spread Strip */}
                <div className="grid grid-cols-2 gap-2">
                  <div
                    className={`p-2 rounded-xl border ${
                      isDark
                        ? 'bg-emerald-500/[0.07] border-emerald-500/20'
                        : 'bg-emerald-50 border-emerald-200'
                    }`}
                  >
                    <p className="text-[10px] opacity-70">
                      {t.buyPrice} (+{settings.buySpreadPercent}%)
                    </p>
                    <p className="text-xs font-mono-tabular font-black text-emerald-500 mt-0.5">
                      {formatCryptoPrice(buyUnitPrice)}
                    </p>
                  </div>
                  <div
                    className={`p-2 rounded-xl border ${
                      isDark
                        ? 'bg-rose-500/[0.07] border-rose-500/20'
                        : 'bg-rose-50 border-rose-200'
                    }`}
                  >
                    <p className="text-[10px] opacity-70">
                      {t.sellPrice} (-{settings.sellSpreadPercent}%)
                    </p>
                    <p className="text-xs font-mono-tabular font-black text-rose-500 mt-0.5">
                      {formatCryptoPrice(sellUnitPrice)}
                    </p>
                  </div>
                </div>

                {/* Per-Coin Cap Meter */}
                {currentCitizen && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="opacity-70">{t.capLabel}</span>
                      <span className="font-mono-tabular font-bold">
                        {formatCurrency(activePrincipalOnCoin)} /{' '}
                        {formatCurrency(settings.maxInvestmentPerCoin)}
                      </span>
                    </div>
                    <div
                      className={`w-full h-1.5 rounded-full overflow-hidden ${
                        isDark ? 'bg-white/10' : 'bg-slate-200'
                      }`}
                    >
                      <div
                        className="h-full bg-gradient-to-r from-emerald-500 to-amber-500 transition-all"
                        style={{
                          width: `${Math.min(
                            100,
                            (activePrincipalOnCoin / Math.max(1, settings.maxInvestmentPerCoin)) * 100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Buy / Sell Execution Box */}
            {selectedAsset && (
              <form
                onSubmit={handleSubmitTrade}
                className={`p-3.5 rounded-2xl border space-y-3 ${
                  isDark
                    ? 'bg-[#12151C] border-white/10'
                    : 'bg-white border-slate-200 shadow-sm'
                }`}
              >
                <div
                  className={`grid grid-cols-2 p-1 rounded-xl gap-1 ${
                    isDark ? 'bg-white/[0.06]' : 'bg-slate-100'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setTradeSide('buy');
                      setFeedback(null);
                    }}
                    className={`min-h-[38px] rounded-lg text-xs font-black transition-all ${
                      tradeSide === 'buy'
                        ? 'bg-emerald-600 text-white shadow'
                        : 'opacity-65 hover:opacity-100'
                    }`}
                  >
                    {t.buy} {selectedAsset.symbol}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTradeSide('sell');
                      setFeedback(null);
                      if (selectedHolding && !sellQtyInput) {
                        setSellQtyInput(String(selectedHolding.quantity));
                      }
                    }}
                    className={`min-h-[38px] rounded-lg text-xs font-black transition-all ${
                      tradeSide === 'sell'
                        ? 'bg-rose-600 text-white shadow'
                        : 'opacity-65 hover:opacity-100'
                    }`}
                  >
                    {t.sell} {selectedAsset.symbol}
                  </button>
                </div>

                {tradeSide === 'buy' ? (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <label className="font-bold opacity-80">{t.amountUsd}</label>
                      <span className="font-mono-tabular opacity-65">
                        {t.remainingCap}: {formatCurrency(remainingCapUsd)}
                      </span>
                    </div>
                    <input
                      type="number"
                      min="1"
                      step="any"
                      dir="ltr"
                      value={buyUsdInput}
                      onChange={(e) => setBuyUsdInput(e.target.value)}
                      className={`w-full min-h-[44px] px-3.5 rounded-xl border text-sm font-mono-tabular font-bold focus:outline-none focus:border-emerald-500 ${
                        isDark
                          ? 'bg-[#090C11] border-white/15 text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                    />
                    <div className="grid grid-cols-4 gap-1.5">
                      {[100, 500, 2500].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setBuyUsdInput(String(preset))}
                          className={`min-h-[34px] rounded-lg text-[11px] font-mono-tabular font-bold border ${
                            isDark
                              ? 'bg-white/[0.05] border-white/10 hover:bg-white/10'
                              : 'bg-slate-100 border-slate-200 hover:bg-slate-200'
                          }`}
                        >
                          ${preset}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setBuyUsdInput(String(Math.floor(maxAllowedBuyUsd)))}
                        className="min-h-[34px] rounded-lg text-[11px] font-bold bg-emerald-500/15 border border-emerald-500/30 text-emerald-400"
                      >
                        {t.max}
                      </button>
                    </div>

                    {/* Transparent Buy Cost Breakdown */}
                    <div
                      className={`p-2.5 rounded-xl border text-[11px] space-y-1.5 ${
                        isDark ? 'bg-[#090C11] border-white/[0.08]' : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex justify-between">
                        <span className="opacity-70">{t.estimatedQty}</span>
                        <span className="font-mono-tabular font-bold">
                          {formatCryptoQty(estimatedBuyQty)} {selectedAsset.symbol}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="opacity-70">
                          {t.buyFeeLabel} ({settings.buyFeePercent}%)
                        </span>
                        <span className="font-mono-tabular font-bold text-amber-400">
                          +{formatCurrency(buyFeeUsd)}
                        </span>
                      </div>
                      <div className="flex justify-between pt-1 border-t border-white/10">
                        <span className="font-bold">{t.totalBankDebit}</span>
                        <span className="font-mono-tabular font-black text-rose-400">
                          {formatCurrency(totalBuyDebit)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[10px] text-amber-400/90 pt-0.5">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span>
                          {t.cooldownLabel}: {settings.cooldownMinutes}{' '}
                          {isEn ? 'min after buy' : 'دقيقة بعد الشراء'}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {isSellLocked && (
                      <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-400 flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <Lock className="w-4 h-4 shrink-0" />
                          <div className="min-w-0">
                            <p className="font-bold">{t.cooldownActive}</p>
                            <p className="text-[10px] opacity-80 truncate">{t.cooldownDesc}</p>
                          </div>
                        </div>
                        <span className="px-2 py-1 rounded-lg bg-amber-500/20 font-mono-tabular font-black shrink-0">
                          {formatCountdownMs(selectedCooldownMs)}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-between text-[11px]">
                      <label className="font-bold opacity-80">{t.ownedQty}</label>
                      <span className="font-mono-tabular font-bold">
                        {formatCryptoQty(ownedQty)} {selectedAsset.symbol}
                      </span>
                    </div>

                    <input
                      type="number"
                      min="0"
                      step="any"
                      dir="ltr"
                      value={sellQtyInput}
                      onChange={(e) => setSellQtyInput(e.target.value)}
                      placeholder="0.0000"
                      className={`w-full min-h-[44px] px-3.5 rounded-xl border text-sm font-mono-tabular font-bold focus:outline-none focus:border-rose-500 ${
                        isDark
                          ? 'bg-[#090C11] border-white/15 text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                    />

                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { label: t.quarter, ratio: 0.25 },
                        { label: t.half, ratio: 0.5 },
                        { label: t.max, ratio: 1 },
                      ].map((btn) => (
                        <button
                          key={btn.label}
                          type="button"
                          disabled={ownedQty <= 0}
                          onClick={() =>
                            setSellQtyInput(
                              ownedQty > 0 ? String(Number((ownedQty * btn.ratio).toFixed(6))) : ''
                            )
                          }
                          className={`min-h-[34px] rounded-lg text-[11px] font-bold border disabled:opacity-40 ${
                            btn.ratio === 1
                              ? 'bg-rose-500/15 border-rose-500/30 text-rose-400'
                              : isDark
                              ? 'bg-white/[0.05] border-white/10'
                              : 'bg-slate-100 border-slate-200'
                          }`}
                        >
                          {btn.label}
                        </button>
                      ))}
                    </div>

                    {/* Transparent Sell Proceeds Breakdown */}
                    <div
                      className={`p-2.5 rounded-xl border text-[11px] space-y-1.5 ${
                        isDark ? 'bg-[#090C11] border-white/[0.08]' : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex justify-between">
                        <span className="opacity-70">{t.grossProceeds}</span>
                        <span className="font-mono-tabular font-bold">
                          {formatCurrency(grossSellUsd)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="opacity-70">
                          {t.sellTaxLabel} ({settings.sellTaxPercent}%)
                        </span>
                        <span className="font-mono-tabular font-bold text-rose-400">
                          -{formatCurrency(sellTaxUsd)}
                        </span>
                      </div>
                      <div className="flex justify-between pt-1 border-t border-white/10">
                        <span className="font-bold">{t.netBankCredit}</span>
                        <span className="font-mono-tabular font-black text-emerald-400">
                          {formatCurrency(netSellCredit)}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {feedback && (
                  <div
                    className={`p-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 ${
                      feedback.type === 'success'
                        ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-400'
                        : 'bg-rose-500/15 border-rose-500/35 text-rose-400'
                    }`}
                  >
                    {feedback.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <ShieldAlert className="w-4 h-4 shrink-0" />
                    )}
                    <span>{feedback.text}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={
                    isSubmitting ||
                    !settings.tradingEnabled ||
                    !currentCitizen ||
                    (tradeSide === 'sell' && (isSellLocked || ownedQty <= 0.000001))
                  }
                  className={`w-full min-h-[44px] rounded-xl text-xs font-black text-white shadow-lg transition-all disabled:opacity-45 disabled:cursor-not-allowed ${
                    tradeSide === 'buy'
                      ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500'
                      : 'bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500'
                  }`}
                >
                  {!settings.tradingEnabled
                    ? t.tradingHaltedBtn
                    : tradeSide === 'buy'
                    ? t.confirmBuy
                    : isSellLocked
                    ? `${t.cooldownActive} (${formatCountdownMs(selectedCooldownMs)})`
                    : t.confirmSell}
                </button>

                <p className="text-[10px] opacity-55 text-center leading-relaxed">
                  {t.riskNotice}
                </p>
              </form>
            )}
          </div>
        )}

        {/* ==================== TAB 2: PORTFOLIO ==================== */}
        {activeTab === 'portfolio' && (
          <div className="space-y-3">
            <div
              className={`p-4 rounded-2xl border space-y-3 ${
                isDark
                  ? 'bg-gradient-to-br from-[#0F241D] via-[#12151C] to-[#12151C] border-emerald-500/30'
                  : 'bg-gradient-to-br from-emerald-50 via-white to-white border-emerald-200 shadow-sm'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] opacity-70 font-bold">{t.portfolioNetValue}</p>
                  <p className="text-2xl font-mono-tabular font-black mt-0.5">
                    {formatCurrency(portfolioSummary.totalNetExitValue)}
                  </p>
                </div>
                <div className="text-end">
                  <p className="text-[10px] opacity-65">{t.unrealizedPnl}</p>
                  <p
                    className={`text-sm font-mono-tabular font-black mt-0.5 ${
                      portfolioSummary.totalNetPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {portfolioSummary.totalNetPnl >= 0 ? '+' : ''}
                    {formatCurrency(portfolioSummary.totalNetPnl)} (
                    {portfolioSummary.totalNetPnlPct >= 0 ? '+' : ''}
                    {portfolioSummary.totalNetPnlPct.toFixed(1)}%)
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10 text-[11px]">
                <div>
                  <span className="opacity-65 block">{t.grossValue}</span>
                  <span className="font-mono-tabular font-bold">
                    {formatCurrency(portfolioSummary.totalGrossValue)}
                  </span>
                </div>
                <div className="text-end">
                  <span className="opacity-65 block">{t.investedPrincipal}</span>
                  <span className="font-mono-tabular font-bold">
                    {formatCurrency(portfolioSummary.totalCostWithFees)}
                  </span>
                </div>
              </div>
            </div>

            {portfolioSummary.items.length === 0 ? (
              <div
                className={`p-8 rounded-2xl border text-center space-y-2 ${
                  isDark ? 'bg-[#12151C] border-white/10' : 'bg-white border-slate-200'
                }`}
              >
                <Coins className="w-8 h-8 mx-auto opacity-35" />
                <p className="text-xs font-bold opacity-70">{t.noHoldingsYet}</p>
              </div>
            ) : (
              portfolioSummary.items.map((item) => {
                const positive = item.netPnl >= 0;
                return (
                  <div
                    key={item.holding.id}
                    className={`p-3.5 rounded-2xl border space-y-2.5 ${
                      isDark
                        ? 'bg-[#12151C] border-white/10'
                        : 'bg-white border-slate-200 shadow-sm'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: item.asset.accentColor || '#10b981' }}
                        />
                        <div className="min-w-0">
                          <h4 className="text-xs font-black truncate">
                            {isEn ? item.asset.nameEn : item.asset.nameAr} ({item.asset.symbol})
                          </h4>
                          <p className="text-[10px] font-mono-tabular opacity-65">
                            {t.ownedQty}: {formatCryptoQty(item.holding.quantity)}
                          </p>
                        </div>
                      </div>

                      <div className="text-end shrink-0">
                        <p className="text-xs font-mono-tabular font-black">
                          {formatCurrency(item.netExitValue)}
                        </p>
                        <p
                          className={`text-[10px] font-mono-tabular font-bold ${
                            positive ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {positive ? '+' : ''}
                          {formatCurrency(item.netPnl)} ({positive ? '+' : ''}
                          {item.netPnlPct.toFixed(1)}%)
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[10px] opacity-75">
                      <div>
                        <span>{t.avgBuyPrice}: </span>
                        <span className="font-mono-tabular font-bold">
                          {formatCryptoPrice(item.holding.avgBuyPrice)}
                        </span>
                      </div>
                      <div className="text-end">
                        <span>{t.netAfterFees}: </span>
                        <span className="font-mono-tabular font-bold">
                          {formatCurrency(item.netExitValue)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      {item.cooldownMsRemaining > 0 ? (
                        <span className="px-2 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-400 text-[10px] font-mono-tabular font-bold inline-flex items-center gap-1">
                          <Lock className="w-3 h-3" />
                          {formatCountdownMs(item.cooldownMsRemaining)}
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-emerald-400 inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          {isEn ? 'Ready to sell' : 'جاهز للبيع'}
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedAssetId(item.asset.id);
                          setTradeSide('sell');
                          setSellQtyInput(String(item.holding.quantity));
                          setActiveTab('market');
                          setFeedback(null);
                        }}
                        className="px-3.5 min-h-[34px] rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-extrabold"
                      >
                        {t.sell}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* ==================== TAB 3: BREAKING NEWS & LEDGER ==================== */}
        {activeTab === 'news' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <h3 className="text-xs font-black flex items-center gap-1.5">
                <Newspaper className="w-4 h-4 text-amber-400" />
                <span>{t.breakingNews}</span>
              </h3>
              {sortedNews.length === 0 ? (
                <div
                  className={`p-5 rounded-2xl border text-center text-xs opacity-60 ${
                    isDark ? 'bg-[#12151C] border-white/10' : 'bg-white border-slate-200'
                  }`}
                >
                  {t.noNews}
                </div>
              ) : (
                sortedNews.map((item) => {
                  const meta = newsImpactMeta(item.impact);
                  const target = assets.find((a) => a.id === item.targetAssetId);
                  return (
                    <div
                      key={item.id}
                      className={`p-3 rounded-2xl border space-y-1.5 ${
                        isDark
                          ? 'bg-[#12151C] border-white/10'
                          : 'bg-white border-slate-200 shadow-sm'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${meta.cls}`}
                          >
                            {meta.label}
                          </span>
                          {target && (
                            <span className="text-[10px] font-mono-tabular font-bold opacity-70">
                              {target.symbol}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] opacity-50 font-mono-tabular">
                          {formatDateTime(item.createdAt)}
                        </span>
                      </div>
                      <h4 className="text-xs font-black">{item.title}</h4>
                      <p className="text-[11px] opacity-75 leading-relaxed">{item.body}</p>
                    </div>
                  );
                })
              )}
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-black flex items-center gap-1.5">
                <History className="w-4 h-4 text-sky-400" />
                <span>{t.txHistory}</span>
              </h3>
              {myTransactions.length === 0 ? (
                <div
                  className={`p-5 rounded-2xl border text-center text-xs opacity-60 ${
                    isDark ? 'bg-[#12151C] border-white/10' : 'bg-white border-slate-200'
                  }`}
                >
                  {t.noTxHistory}
                </div>
              ) : (
                myTransactions.map((tx) => {
                  const isBuy = tx.side === 'buy';
                  return (
                    <div
                      key={tx.id}
                      className={`p-3 rounded-2xl border flex items-center justify-between gap-2 ${
                        isDark
                          ? 'bg-[#12151C] border-white/10'
                          : 'bg-white border-slate-200 shadow-sm'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                            isBuy
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : 'bg-rose-500/15 text-rose-400'
                          }`}
                        >
                          {isBuy ? (
                            <TrendingUp className="w-4 h-4" />
                          ) : (
                            <TrendingDown className="w-4 h-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-black truncate">
                            {isBuy ? t.buy : t.sell} {formatCryptoQty(tx.quantity)} {tx.assetSymbol}
                          </p>
                          <p className="text-[10px] opacity-60 font-mono-tabular truncate">
                            @ {formatCryptoPrice(tx.executedUnitPrice)} ·{' '}
                            {formatDateTime(tx.createdAt)}
                          </p>
                        </div>
                      </div>
                      <div className="text-end shrink-0">
                        <p
                          className={`text-xs font-mono-tabular font-black ${
                            isBuy ? 'text-rose-400' : 'text-emerald-400'
                          }`}
                        >
                          {isBuy ? '-' : '+'}
                          {formatCurrency(tx.netBankAmount)}
                        </p>
                        <p className="text-[9px] font-mono-tabular opacity-55">
                          {isEn ? 'Fee/Tax' : 'رسوم'}: {formatCurrency(tx.feeOrTaxAmount)}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

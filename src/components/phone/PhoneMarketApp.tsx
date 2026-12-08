import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BadgeDollarSign,
  Car,
  CheckCircle2,
  Clock,
  Gavel,
  Home,
  ImagePlus,
  Plus,
  Search,
  Sparkles,
  Tag,
  Trash2,
  User,
  Wallet,
  X,
} from 'lucide-react';
import {
  Citizen,
  MarketCategory,
  MarketListing,
  MarketSaleType,
  PhoneLanguage,
  PhoneThemeMode,
} from '../../types/mdt';
import { formatCurrency, formatDateTime } from '../../utils/mdtHelpers';
import { getPhoneCopy } from '../../utils/phoneI18n';

interface PhoneMarketAppProps {
  currentCitizen: Citizen | null;
  isAdminSession: boolean;
  listings: MarketListing[];
  theme?: PhoneThemeMode;
  language?: PhoneLanguage;
  onBack: () => void;
  onCreateListing: (payload: {
    category: MarketCategory;
    saleType: MarketSaleType;
    title: string;
    description: string;
    price: number;
    minBidIncrement: number;
    durationHours: number;
    imageUrl?: string;
  }) => Promise<string | null>;
  onBuyFixed: (listingId: string) => Promise<string | null>;
  onPlaceBid: (listingId: string, bidAmount: number) => Promise<string | null>;
  onSettleAuction: (listingId: string) => Promise<string | null>;
  onDeleteListing: (listingId: string) => Promise<string | null>;
}

type MarketTab = 'browse' | 'mine';

function formatRemainingTime(endsAt: string | undefined, nowMs: number, isEn: boolean): string {
  if (!endsAt) return '—';
  const diff = Date.parse(endsAt) - nowMs;
  if (!Number.isFinite(diff) || diff <= 0) {
    return isEn ? 'Ended' : 'انتهى الوقت';
  }
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (days > 0) {
    return `${days}d ${String(hours).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m`;
  }
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

async function compressListingImage(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('read_failed'));
    reader.readAsDataURL(file);
  });
  return await new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 640;
      const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl.slice(0, 95000));
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      const webp = canvas.toDataURL('image/webp', 0.72);
      resolve(webp.length < 95000 ? webp : canvas.toDataURL('image/jpeg', 0.6));
    };
    img.onerror = () => resolve(dataUrl.slice(0, 95000));
    img.src = dataUrl;
  });
}

export const PhoneMarketApp: React.FC<PhoneMarketAppProps> = ({
  currentCitizen,
  isAdminSession,
  listings,
  theme = 'dark',
  language = 'ar',
  onBack,
  onCreateListing,
  onBuyFixed,
  onPlaceBid,
  onSettleAuction,
  onDeleteListing,
}) => {
  const isDark = theme === 'dark';
  const isEn = language === 'en';
  const copy = getPhoneCopy(language);
  const t = copy.market;

  const [activeTab, setActiveTab] = useState<MarketTab>('browse');
  const [saleFilter, setSaleFilter] = useState<'all' | MarketSaleType>('all');
  const [catFilter, setCatFilter] = useState<'all' | MarketCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const [bidInput, setBidInput] = useState('');
  const [confirmBuyStep, setConfirmBuyStep] = useState(false);
  const [confirmDeleteStep, setConfirmDeleteStep] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  // Create form state
  const [newCategory, setNewCategory] = useState<MarketCategory>('vehicle');
  const [newSaleType, setNewSaleType] = useState<MarketSaleType>('fixed');
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newIncrement, setNewIncrement] = useState('250');
  const [newDurationHours, setNewDurationHours] = useState('24');
  const [newImageUrl, setNewImageUrl] = useState('');

  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    setConfirmBuyStep(false);
    setConfirmDeleteStep(false);
    setFeedback(null);
  }, [selectedId]);

  const selectedListing = useMemo(
    () => listings.find((l) => l.id === selectedId) ?? null,
    [listings, selectedId]
  );

  useEffect(() => {
    if (!selectedListing) return;
    const minNext = selectedListing.highestBidderId
      ? selectedListing.currentBid + Math.max(1, selectedListing.minBidIncrement)
      : selectedListing.price;
    setBidInput(String(minNext));
  }, [selectedListing?.id, selectedListing?.currentBid, selectedListing?.highestBidderId]);

  const filteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...listings]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .filter((item) => {
        if (activeTab === 'mine') {
          if (!currentCitizen) return false;
          const isSellerOrWinner =
            item.sellerId === currentCitizen.id ||
            item.buyerId === currentCitizen.id ||
            item.highestBidderId === currentCitizen.id;
          if (!isSellerOrWinner) return false;
        } else if (item.status !== 'active') {
          return false;
        }
        if (saleFilter !== 'all' && item.saleType !== saleFilter) return false;
        if (catFilter !== 'all' && item.category !== catFilter) return false;
        if (q) {
          const hay = `${item.title} ${item.description} ${item.sellerName} ${item.sellerNationalId}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [activeTab, catFilter, currentCitizen, listings, saleFilter, searchQuery]);

  const getCategoryMeta = (cat: MarketCategory) => {
    switch (cat) {
      case 'vehicle':
        return {
          label: t.catVehicle,
          icon: Car,
          badge: isDark
            ? 'bg-sky-500/15 text-sky-300 border-sky-500/25'
            : 'bg-sky-50 text-sky-700 border-sky-200',
        };
      case 'property':
        return {
          label: t.catProperty,
          icon: Home,
          badge: isDark
            ? 'bg-amber-500/15 text-amber-300 border-amber-500/25'
            : 'bg-amber-50 text-amber-700 border-amber-200',
        };
      default:
        return {
          label: t.catRare,
          icon: Sparkles,
          badge: isDark
            ? 'bg-purple-500/15 text-purple-300 border-purple-500/25'
            : 'bg-purple-50 text-purple-700 border-purple-200',
        };
    }
  };

  const getStatusBadge = (status: MarketListing['status']) => {
    switch (status) {
      case 'sold':
        return {
          label: t.statusSold,
          cls: isDark ? 'bg-emerald-500/15 text-emerald-300' : 'bg-emerald-100 text-emerald-700',
        };
      case 'ended':
        return {
          label: t.statusEnded,
          cls: isDark ? 'bg-slate-700/60 text-slate-300' : 'bg-slate-200 text-slate-700',
        };
      case 'cancelled':
        return {
          label: t.statusCancelled,
          cls: isDark ? 'bg-rose-500/15 text-rose-300' : 'bg-rose-100 text-rose-700',
        };
      default:
        return {
          label: t.statusActive,
          cls: isDark ? 'bg-orange-500/15 text-orange-300' : 'bg-orange-100 text-orange-700',
        };
    }
  };

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressListingImage(file);
      setNewImageUrl(compressed);
    } catch {
      setFeedback({
        type: 'error',
        text: isEn ? 'Failed to process image' : 'تعذر معالجة الصورة المختارة',
      });
    }
  };

  const handleSubmitListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentCitizen) {
      setFeedback({
        type: 'error',
        text: isEn ? 'Sign in with a citizen account to post' : 'يجب الدخول بحساب مواطن لنشر إعلان',
      });
      return;
    }
    const priceNum = Number(newPrice);
    if (!newTitle.trim() || !Number.isFinite(priceNum) || priceNum < 1) {
      setFeedback({
        type: 'error',
        text: isEn ? 'Enter a valid title and price' : 'يرجى إدخال عنوان وسعر صحيحين',
      });
      return;
    }
    setBusy(true);
    setFeedback(null);
    const err = await onCreateListing({
      category: newCategory,
      saleType: newSaleType,
      title: newTitle.trim(),
      description: newDesc.trim(),
      price: Math.round(priceNum),
      minBidIncrement: newSaleType === 'auction' ? Math.max(1, Math.round(Number(newIncrement) || 100)) : 0,
      durationHours: newSaleType === 'auction' ? Math.max(1, Math.round(Number(newDurationHours) || 24)) : 0,
      imageUrl: newImageUrl.trim() || undefined,
    });
    setBusy(false);
    if (err) {
      setFeedback({ type: 'error', text: err });
    } else {
      setShowCreateModal(false);
      setNewTitle('');
      setNewDesc('');
      setNewPrice('');
      setNewImageUrl('');
      setFeedback({
        type: 'success',
        text: isEn ? 'Listing published to Market!' : 'تم نشر الإعلان في السوق بنجاح!',
      });
    }
  };

  const handleBuyNowAction = async () => {
    if (!selectedListing) return;
    setBusy(true);
    setFeedback(null);
    const err = await onBuyFixed(selectedListing.id);
    setBusy(false);
    if (err) {
      setFeedback({ type: 'error', text: err });
      setConfirmBuyStep(false);
    } else {
      setConfirmBuyStep(false);
      setFeedback({
        type: 'success',
        text: isEn ? 'Purchase completed!' : 'تم الشراء بنجاح وتحويل المبلغ!',
      });
    }
  };

  const handlePlaceBidAction = async () => {
    if (!selectedListing) return;
    const amount = Number(bidInput);
    if (!Number.isFinite(amount) || amount <= 0) return;
    setBusy(true);
    setFeedback(null);
    const err = await onPlaceBid(selectedListing.id, Math.round(amount));
    setBusy(false);
    if (err) {
      setFeedback({ type: 'error', text: err });
    } else {
      setFeedback({
        type: 'success',
        text: isEn ? 'Bid placed and funds reserved!' : 'تم تسجيل مزايدتك وحجز المبلغ بنجاح!',
      });
    }
  };

  const handleSettleAction = async () => {
    if (!selectedListing) return;
    setBusy(true);
    setFeedback(null);
    const err = await onSettleAuction(selectedListing.id);
    setBusy(false);
    if (err) {
      setFeedback({ type: 'error', text: err });
    } else {
      setFeedback({
        type: 'success',
        text: isEn ? 'Auction settled cleanly!' : 'تم إغلاق وتسوية المزاد بنجاح!',
      });
    }
  };

  const handleDeleteAction = async () => {
    if (!selectedListing) return;
    setBusy(true);
    setFeedback(null);
    const err = await onDeleteListing(selectedListing.id);
    setBusy(false);
    if (err) {
      setFeedback({ type: 'error', text: err });
    } else {
      setSelectedId(null);
      setConfirmDeleteStep(false);
    }
  };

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
            <button
              type="button"
              onClick={() => {
                setFeedback(null);
                setShowCreateModal(true);
              }}
              className="min-h-[36px] px-3 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-white text-[11px] font-extrabold inline-flex items-center gap-1 shadow-md shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.newListing}</span>
            </button>
          )}
        </div>

        {/* Balance + Browse/Mine segmented control */}
        <div className="flex items-center justify-between gap-2">
          <div
            className={`flex-1 p-1 rounded-xl grid grid-cols-2 gap-1 ${
              isDark ? 'bg-[#090D16]' : 'bg-slate-100'
            }`}
          >
            <button
              type="button"
              onClick={() => setActiveTab('browse')}
              className={`min-h-[34px] rounded-lg text-[11px] font-extrabold transition-colors ${
                activeTab === 'browse'
                  ? 'bg-orange-500 text-white shadow'
                  : isDark
                  ? 'text-slate-400 hover:text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.browseTab}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('mine')}
              className={`min-h-[34px] rounded-lg text-[11px] font-extrabold transition-colors ${
                activeTab === 'mine'
                  ? 'bg-orange-500 text-white shadow'
                  : isDark
                  ? 'text-slate-400 hover:text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.myListingsTab}
            </button>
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

        {/* Search + Filter chips */}
        <div className="relative">
          <Search className="w-4 h-4 opacity-40 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className={`w-full min-h-[36px] pr-9 pl-8 py-1.5 rounded-xl border text-xs focus:outline-none focus:border-orange-500 ${
              isDark
                ? 'bg-[#090D16] border-slate-800 text-white placeholder:text-slate-500'
                : 'bg-slate-100 border-slate-200 text-slate-900 placeholder:text-slate-400'
            }`}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute left-2 top-1/2 -translate-y-1/2 opacity-60 p-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {(
            [
              { id: 'all', label: t.allTypes },
              { id: 'fixed', label: t.fixedOnly },
              { id: 'auction', label: t.auctionOnly },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setSaleFilter(f.id)}
              className={`px-3 py-1 rounded-full text-[10px] font-bold whitespace-nowrap shrink-0 transition-colors ${
                saleFilter === f.id
                  ? 'bg-orange-500 text-white'
                  : isDark
                  ? 'bg-[#090D16] border border-slate-800 text-slate-400'
                  : 'bg-slate-100 border border-slate-200 text-slate-600'
              }`}
            >
              {f.label}
            </button>
          ))}
          <span className="opacity-25">|</span>
          {(
            [
              { id: 'all', label: t.catAll },
              { id: 'vehicle', label: t.catVehicle },
              { id: 'property', label: t.catProperty },
              { id: 'rare', label: t.catRare },
            ] as const
          ).map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCatFilter(c.id)}
              className={`px-3 py-1 rounded-full text-[10px] font-bold whitespace-nowrap shrink-0 transition-colors ${
                catFilter === c.id
                  ? isDark
                    ? 'bg-white text-slate-950'
                    : 'bg-slate-900 text-white'
                  : isDark
                  ? 'bg-[#090D16] border border-slate-800 text-slate-400'
                  : 'bg-slate-100 border border-slate-200 text-slate-600'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && !selectedListing && !showCreateModal && (
        <div
          className={`mx-4 mt-3 px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 ${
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

      {/* Body List */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {filteredListings.length === 0 ? (
          <div
            className={`p-8 rounded-2xl border text-center space-y-2 ${
              isDark ? 'bg-[#111827]/70 border-slate-800' : 'bg-white border-slate-200'
            }`}
          >
            <Tag className="w-8 h-8 mx-auto opacity-30" />
            <p className="text-xs font-bold opacity-60">{t.empty}</p>
          </div>
        ) : (
          filteredListings.map((item) => {
            const catMeta = getCategoryMeta(item.category);
            const CatIcon = catMeta.icon;
            const statusMeta = getStatusBadge(item.status);
            const isAuction = item.saleType === 'auction';
            const displayPrice =
              isAuction && item.highestBidderId ? item.currentBid : item.price;
            const expired = isAuction && item.endsAt && nowMs >= Date.parse(item.endsAt);

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`w-full text-start p-3 rounded-2xl border transition-all space-y-2.5 ${
                  isDark
                    ? 'bg-[#111827] border-slate-800 hover:border-orange-500/40'
                    : 'bg-white border-slate-200 hover:border-orange-400 shadow-sm'
                }`}
              >
                <div className="flex gap-3">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-20 h-20 rounded-xl object-cover shrink-0 border border-white/10"
                    />
                  ) : (
                    <div
                      className={`w-20 h-20 rounded-xl flex items-center justify-center shrink-0 ${
                        isDark ? 'bg-[#090D16] text-orange-400' : 'bg-orange-50 text-orange-600'
                      }`}
                    >
                      <CatIcon className="w-7 h-7" />
                    </div>
                  )}

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-md border text-[10px] font-bold inline-flex items-center gap-1 ${catMeta.badge}`}
                      >
                        <CatIcon className="w-3 h-3" />
                        <span>{catMeta.label}</span>
                      </span>
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${statusMeta.cls}`}>
                        {statusMeta.label}
                      </span>
                    </div>

                    <h3 className="text-xs font-black truncate">{item.title}</h3>
                    {item.description && (
                      <p className="text-[11px] opacity-65 line-clamp-1">{item.description}</p>
                    )}

                    <div className="flex items-center justify-between pt-0.5 gap-2">
                      <div>
                        <p className="text-[10px] opacity-55">
                          {isAuction
                            ? item.highestBidderId
                              ? t.highestBid
                              : t.startingPrice
                            : t.fixedOnly}
                        </p>
                        <p className="text-sm font-mono-tabular font-black text-emerald-400">
                          {formatCurrency(displayPrice)}
                        </p>
                      </div>

                      {isAuction ? (
                        <div className="text-end">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono-tabular font-bold ${
                              expired
                                ? 'bg-amber-500/15 text-amber-400'
                                : 'bg-orange-500/15 text-orange-400'
                            }`}
                          >
                            <Clock className="w-3 h-3" />
                            <span>{formatRemainingTime(item.endsAt, nowMs, isEn)}</span>
                          </span>
                          <p className="text-[10px] opacity-55 mt-0.5">
                            {item.bids.length} {isEn ? 'bids' : 'مزايدة'}
                          </p>
                        </div>
                      ) : (
                        <span className="px-2.5 py-1 rounded-lg bg-orange-500/15 text-orange-400 text-[10px] font-extrabold inline-flex items-center gap-1">
                          <BadgeDollarSign className="w-3 h-3" />
                          <span>{t.buyNow}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div
                  className={`pt-2 border-t flex items-center justify-between text-[10px] opacity-65 ${
                    isDark ? 'border-slate-800/80' : 'border-slate-100'
                  }`}
                >
                  <span className="inline-flex items-center gap-1 truncate">
                    <User className="w-3 h-3" />
                    <span>
                      {t.seller}: {item.sellerName} (#{item.sellerNationalId})
                    </span>
                  </span>
                  <span className="font-mono-tabular shrink-0">{formatDateTime(item.createdAt)}</span>
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Listing Detail Modal */}
      {selectedListing && (
        <div
          className="absolute inset-0 z-30 bg-black/75 backdrop-blur-sm flex items-end justify-center"
          onClick={() => setSelectedId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-h-[90%] overflow-y-auto rounded-t-3xl border-t p-4 space-y-4 shadow-2xl ${
              isDark ? 'bg-[#111827] border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {(() => {
                  const meta = getCategoryMeta(selectedListing.category);
                  const Icon = meta.icon;
                  return (
                    <span
                      className={`px-2.5 py-1 rounded-lg border text-[10px] font-bold inline-flex items-center gap-1 ${meta.badge}`}
                    >
                      <Icon className="w-3 h-3" />
                      <span>{meta.label}</span>
                    </span>
                  );
                })()}
                <span
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                    getStatusBadge(selectedListing.status).cls
                  }`}
                >
                  {getStatusBadge(selectedListing.status).label}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="w-8 h-8 rounded-full bg-black/10 dark:bg-white/10 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {selectedListing.imageUrl && (
              <img
                src={selectedListing.imageUrl}
                alt={selectedListing.title}
                className="w-full h-44 rounded-2xl object-cover border border-white/10"
              />
            )}

            <div className="space-y-1">
              <h3 className="text-base font-black">{selectedListing.title}</h3>
              {selectedListing.description && (
                <p className="text-xs opacity-75 leading-relaxed whitespace-pre-wrap">
                  {selectedListing.description}
                </p>
              )}
              <p className="text-[11px] opacity-60 pt-1">
                {t.seller}: <span className="font-bold">{selectedListing.sellerName}</span> (#
                {selectedListing.sellerNationalId})
              </p>
              {selectedListing.buyerName && (
                <p className="text-[11px] text-emerald-400 font-bold">
                  {isEn ? 'Buyer' : 'المشتري'}: {selectedListing.buyerName} (#
                  {selectedListing.buyerNationalId})
                </p>
              )}
            </div>

            {/* Price & Auction Box */}
            <div
              className={`p-3.5 rounded-2xl border space-y-2 ${
                isDark ? 'bg-[#090D16] border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}
            >
              {selectedListing.saleType === 'fixed' ? (
                <div className="flex items-center justify-between">
                  <span className="text-xs opacity-70">{t.fixedOnly}</span>
                  <span className="text-xl font-mono-tabular font-black text-emerald-400">
                    {formatCurrency(selectedListing.price)}
                  </span>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[10px] opacity-60">
                        {selectedListing.highestBidderId ? t.highestBid : t.startingPrice}
                      </p>
                      <p className="text-xl font-mono-tabular font-black text-emerald-400">
                        {formatCurrency(
                          selectedListing.highestBidderId
                            ? selectedListing.currentBid
                            : selectedListing.price
                        )}
                      </p>
                    </div>
                    <div className="text-end">
                      <p className="text-[10px] opacity-60">{t.endsIn}</p>
                      <p className="text-xs font-mono-tabular font-extrabold text-orange-400">
                        {formatRemainingTime(selectedListing.endsAt, nowMs, isEn)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] opacity-70 pt-1 border-t border-slate-700/30">
                    <span>
                      {t.minIncrement}:{' '}
                      <strong className="font-mono-tabular">
                        {formatCurrency(Math.max(1, selectedListing.minBidIncrement))}
                      </strong>
                    </span>
                    {selectedListing.highestBidderName && (
                      <span>
                        {isEn ? 'Leader' : 'المتصدر'}: {selectedListing.highestBidderName}
                      </span>
                    )}
                  </div>
                </>
              )}
            </div>

            {feedback && (
              <div
                className={`p-3 rounded-xl border text-xs font-bold ${
                  feedback.type === 'error'
                    ? 'bg-rose-500/15 border-rose-500/30 text-rose-400'
                    : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                }`}
              >
                {feedback.text}
              </div>
            )}

            {/* Buyer / Bidder Actions */}
            {selectedListing.status === 'active' &&
              currentCitizen &&
              currentCitizen.id !== selectedListing.sellerId && (
                <div className="space-y-2.5">
                  {selectedListing.saleType === 'fixed' ? (
                    confirmBuyStep ? (
                      <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-2">
                        <p className="text-xs font-bold text-center">
                          {isEn
                            ? `Confirm instant purchase for ${formatCurrency(selectedListing.price)}?`
                            : `تأكيد الشراء الفوري وخصم ${formatCurrency(selectedListing.price)} من البنك؟`}
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setConfirmBuyStep(false)}
                            className="min-h-[44px] rounded-xl bg-slate-700/60 text-xs font-bold"
                          >
                            {copy.cancel}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={handleBuyNowAction}
                            className="min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold"
                          >
                            {busy ? '...' : t.buyNow}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmBuyStep(true)}
                        className="w-full min-h-[46px] rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-lg"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>
                          {t.buyNow} · {formatCurrency(selectedListing.price)}
                        </span>
                      </button>
                    )
                  ) : selectedListing.endsAt && nowMs < Date.parse(selectedListing.endsAt) ? (
                    <div className="space-y-2">
                      <div className="flex gap-2">
                        <input
                          type="number"
                          value={bidInput}
                          onChange={(e) => setBidInput(e.target.value)}
                          className={`flex-1 min-h-[44px] px-3 rounded-xl border text-sm font-mono-tabular font-bold focus:outline-none focus:border-orange-500 ${
                            isDark
                              ? 'bg-[#090D16] border-slate-800 text-white'
                              : 'bg-slate-50 border-slate-200 text-slate-900'
                          }`}
                        />
                        <button
                          type="button"
                          disabled={busy}
                          onClick={handlePlaceBidAction}
                          className="min-h-[44px] px-5 rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-md"
                        >
                          <Gavel className="w-4 h-4" />
                          <span>{busy ? '...' : t.placeBid}</span>
                        </button>
                      </div>
                      {selectedListing.highestBidderId === currentCitizen.id && (
                        <p className="text-[11px] text-emerald-400 font-bold">
                          {isEn
                            ? 'You currently hold the highest bid (amount reserved from your bank).'
                            : 'أنت حالياً صاحب أعلى مزايدة (المبلغ محجوز من رصيدك البنكي).'}
                        </p>
                      )}
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleSettleAction}
                      className="w-full min-h-[44px] rounded-2xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-extrabold"
                    >
                      {busy ? '...' : t.settleNow}
                    </button>
                  )}
                </div>
              )}

            {/* Seller / Admin Controls */}
            {selectedListing.status === 'active' &&
              (isAdminSession || currentCitizen?.id === selectedListing.sellerId) && (
                <div className="space-y-2 pt-1">
                  {selectedListing.saleType === 'auction' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleSettleAction}
                      className="w-full min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{t.settleNow}</span>
                    </button>
                  )}

                  {confirmDeleteStep ? (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setConfirmDeleteStep(false)}
                        className="min-h-[44px] rounded-xl bg-slate-700/60 text-xs font-bold"
                      >
                        {copy.cancel}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleDeleteAction}
                        className="min-h-[44px] rounded-xl bg-rose-600 text-white text-xs font-extrabold"
                      >
                        {busy ? '...' : t.deleteListing}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteStep(true)}
                      className="w-full min-h-[44px] rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-400 text-xs font-extrabold flex items-center justify-center gap-1.5"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>{t.deleteListing}</span>
                    </button>
                  )}
                </div>
              )}

            {/* Bid History */}
            {selectedListing.saleType === 'auction' && (
              <div className="space-y-2 pt-1">
                <h4 className="text-xs font-extrabold opacity-80">{t.bidHistory}</h4>
                {selectedListing.bids.length === 0 ? (
                  <p className="text-xs opacity-50">{t.noBidsYet}</p>
                ) : (
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {[...selectedListing.bids].reverse().map((b, idx) => (
                      <div
                        key={`${b.bidderId}-${b.createdAt}-${idx}`}
                        className={`px-3 py-2 rounded-xl border flex items-center justify-between text-xs ${
                          isDark ? 'bg-[#090D16] border-slate-800' : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div>
                          <span className="font-bold">{b.bidderName}</span>
                          <span className="text-[10px] opacity-55 ms-1.5 font-mono-tabular">
                            #{b.bidderNationalId}
                          </span>
                        </div>
                        <span className="font-mono-tabular font-black text-emerald-400">
                          {formatCurrency(b.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create Listing Modal */}
      {showCreateModal && (
        <div
          className="absolute inset-0 z-40 bg-black/75 backdrop-blur-sm flex items-end justify-center"
          onClick={() => setShowCreateModal(false)}
        >
          <form
            onSubmit={handleSubmitListing}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-h-[92%] overflow-y-auto rounded-t-3xl border-t p-4 space-y-3 shadow-2xl ${
              isDark ? 'bg-[#111827] border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black">{t.newListing}</h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="w-8 h-8 rounded-full bg-black/10 dark:bg-white/10 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {feedback && (
              <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs font-bold">
                {feedback.text}
              </div>
            )}

            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'vehicle', label: t.catVehicle },
                  { id: 'property', label: t.catProperty },
                  { id: 'rare', label: t.catRare },
                ] as const
              ).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setNewCategory(c.id)}
                  className={`min-h-[38px] rounded-xl text-[11px] font-bold border transition-colors ${
                    newCategory === c.id
                      ? 'bg-orange-500 border-orange-500 text-white'
                      : isDark
                      ? 'bg-[#090D16] border-slate-800 text-slate-400'
                      : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'fixed', label: t.fixedOnly },
                  { id: 'auction', label: t.auctionOnly },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setNewSaleType(s.id)}
                  className={`min-h-[38px] rounded-xl text-[11px] font-bold border transition-colors ${
                    newSaleType === s.id
                      ? 'bg-blue-600 border-blue-600 text-white'
                      : isDark
                      ? 'bg-[#090D16] border-slate-800 text-slate-400'
                      : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder={isEn ? 'Item / Vehicle / Property title' : 'عنوان الإعلان (مثلاً: مرسيدس G63 نظيفة)'}
                className={`w-full min-h-[42px] px-3 rounded-xl border text-xs ${
                  isDark ? 'bg-[#090D16] border-slate-800 text-white' : 'bg-slate-50 border-slate-200'
                }`}
              />
              <textarea
                rows={2}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder={isEn ? 'Details, mileage, location...' : 'التفاصيل والمواصفات...'}
                className={`w-full px-3 py-2 rounded-xl border text-xs resize-none ${
                  isDark ? 'bg-[#090D16] border-slate-800 text-white' : 'bg-slate-50 border-slate-200'
                }`}
              />
              <input
                type="number"
                required
                min={1}
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                placeholder={
                  newSaleType === 'auction'
                    ? `${t.startingPrice} ($)`
                    : isEn
                    ? 'Fixed Price ($)'
                    : 'السعر الثابت ($)'
                }
                className={`w-full min-h-[42px] px-3 rounded-xl border text-xs font-mono-tabular ${
                  isDark ? 'bg-[#090D16] border-slate-800 text-white' : 'bg-slate-50 border-slate-200'
                }`}
              />

              {newSaleType === 'auction' && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] opacity-65 block mb-1">{t.minIncrement} ($)</label>
                    <input
                      type="number"
                      min={1}
                      value={newIncrement}
                      onChange={(e) => setNewIncrement(e.target.value)}
                      className={`w-full min-h-[40px] px-3 rounded-xl border text-xs font-mono-tabular ${
                        isDark ? 'bg-[#090D16] border-slate-800 text-white' : 'bg-slate-50 border-slate-200'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="text-[10px] opacity-65 block mb-1">
                      {isEn ? 'Duration (Hours)' : 'مدة المزاد (ساعات)'}
                    </label>
                    <select
                      value={newDurationHours}
                      onChange={(e) => setNewDurationHours(e.target.value)}
                      className={`w-full min-h-[40px] px-3 rounded-xl border text-xs ${
                        isDark ? 'bg-[#090D16] border-slate-800 text-white' : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <option value="1">1 {isEn ? 'hour' : 'ساعة'}</option>
                      <option value="6">6 {isEn ? 'hours' : 'ساعات'}</option>
                      <option value="12">12 {isEn ? 'hours' : 'ساعة'}</option>
                      <option value="24">24 {isEn ? 'hours' : 'ساعة'}</option>
                      <option value="48">48 {isEn ? 'hours' : 'ساعة'}</option>
                      <option value="72">72 {isEn ? 'hours' : 'ساعة'}</option>
                    </select>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2">
                <label
                  className={`flex-1 min-h-[40px] px-3 rounded-xl border border-dashed flex items-center justify-center gap-1.5 text-[11px] font-bold cursor-pointer ${
                    isDark
                      ? 'bg-[#090D16] border-slate-700 text-slate-300'
                      : 'bg-slate-50 border-slate-300 text-slate-700'
                  }`}
                >
                  <ImagePlus className="w-4 h-4 text-orange-400" />
                  <span>{isEn ? 'Attach Photo (optional)' : 'إرفاق صورة (اختياري)'}</span>
                  <input type="file" accept="image/*" onChange={handleImagePick} className="hidden" />
                </label>
                {newImageUrl && (
                  <button
                    type="button"
                    onClick={() => setNewImageUrl('')}
                    className="px-3 min-h-[40px] rounded-xl bg-rose-500/15 text-rose-400 text-[11px] font-bold"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              {newImageUrl && (
                <img
                  src={newImageUrl}
                  alt=""
                  className="w-full h-28 rounded-xl object-cover border border-white/10"
                />
              )}
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[46px] rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 text-white text-xs font-extrabold shadow-lg"
            >
              {busy ? '...' : t.newListing}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

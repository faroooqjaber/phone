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
  Store,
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
  language = 'ar',
  onBack,
  onCreateListing,
  onBuyFixed,
  onPlaceBid,
  onSettleAuction,
  onDeleteListing,
}) => {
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

  const selectedMinNextBid = useMemo(() => {
    if (!selectedListing) return 0;
    return selectedListing.highestBidderId
      ? selectedListing.currentBid + Math.max(1, selectedListing.minBidIncrement)
      : selectedListing.price;
  }, [selectedListing]);

  useEffect(() => {
    if (!selectedListing) return;
    setBidInput(String(selectedMinNextBid));
  }, [selectedListing?.id, selectedMinNextBid]);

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
          badge: 'bg-sky-500/20 text-sky-300 border-sky-400/30',
          studioBg: 'from-sky-950/90 via-[#111827] to-[#141821]',
          iconColor: 'text-sky-400/35',
        };
      case 'property':
        return {
          label: t.catProperty,
          icon: Home,
          badge: 'bg-amber-500/20 text-amber-300 border-amber-400/30',
          studioBg: 'from-amber-950/80 via-[#17161B] to-[#141821]',
          iconColor: 'text-amber-400/35',
        };
      default:
        return {
          label: t.catRare,
          icon: Sparkles,
          badge: 'bg-violet-500/20 text-violet-300 border-violet-400/30',
          studioBg: 'from-violet-950/85 via-[#151324] to-[#141821]',
          iconColor: 'text-violet-400/35',
        };
    }
  };

  const getStatusBadge = (status: MarketListing['status']) => {
    switch (status) {
      case 'sold':
        return {
          label: t.statusSold,
          cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30',
        };
      case 'ended':
        return {
          label: t.statusEnded,
          cls: 'bg-slate-600/40 text-slate-300 border-white/15',
        };
      case 'cancelled':
        return {
          label: t.statusCancelled,
          cls: 'bg-rose-500/20 text-rose-300 border-rose-400/30',
        };
      default:
        return {
          label: t.statusActive,
          cls: 'bg-orange-500/20 text-orange-300 border-orange-400/30',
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
    <div className="flex-1 flex flex-col overflow-hidden relative bg-[#000000] text-white">
      {/* Glass Storefront Header */}
      <div className="px-4 pt-3 pb-3 border-b border-white/10 bg-[#0B0F19]/92 backdrop-blur-xl space-y-2.5 shrink-0">
        {/* Title + Publish Row */}
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="w-10 h-10 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white shrink-0 transition-colors"
              aria-label="Back"
            >
              <ArrowRight className={`w-4 h-4 ${isEn ? 'rotate-180' : ''}`} />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="text-[15px] font-black tracking-tight text-white truncate">
                  {t.title}
                </h2>
                <span className="px-1.5 py-0.5 rounded-md bg-white/10 text-[10px] font-mono-tabular font-bold text-slate-300 shrink-0">
                  {filteredListings.length}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate">{t.subtitle}</p>
            </div>
          </div>

          {currentCitizen && (
            <button
              type="button"
              onClick={() => {
                setFeedback(null);
                setShowCreateModal(true);
              }}
              className="min-h-[40px] px-3.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-white text-[11px] font-extrabold inline-flex items-center gap-1.5 shadow-lg shadow-orange-500/20 shrink-0 transition-all active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>{t.newListing}</span>
            </button>
          )}
        </div>

        {/* Segmented Browse/Mine Tabs + Wallet Balance */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex-1 p-1 rounded-xl bg-[#141821] border border-white/10 grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('browse')}
              className={`min-h-[36px] rounded-lg text-[11px] font-extrabold transition-colors ${
                activeTab === 'browse'
                  ? 'bg-orange-500 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {t.browseTab}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('mine')}
              className={`min-h-[36px] rounded-lg text-[11px] font-extrabold transition-colors ${
                activeTab === 'mine'
                  ? 'bg-orange-500 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {t.myListingsTab}
            </button>
          </div>

          {currentCitizen && (
            <div className="min-h-[44px] px-3 rounded-xl bg-emerald-500/12 border border-emerald-500/25 text-emerald-300 text-xs font-mono-tabular font-black flex items-center gap-1.5 shrink-0">
              <Wallet className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>{formatCurrency(currentCitizen.balance ?? 0)}</span>
            </div>
          )}
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full min-h-[42px] ps-10 pe-9 py-2 rounded-xl bg-[#141821] border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-orange-500 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute end-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Sale Type + Category Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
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
              className={`min-h-[32px] px-3 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors border ${
                saleFilter === f.id
                  ? 'bg-orange-500 border-orange-500 text-white'
                  : 'bg-[#141821] border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
          <span className="text-white/15 shrink-0">|</span>
          {(
            [
              { id: 'all', label: t.catAll, icon: Store },
              { id: 'vehicle', label: t.catVehicle, icon: Car },
              { id: 'property', label: t.catProperty, icon: Home },
              { id: 'rare', label: t.catRare, icon: Sparkles },
            ] as const
          ).map((c) => {
            const Icon = c.icon;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setCatFilter(c.id)}
                className={`min-h-[32px] px-3 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors border ${
                  catFilter === c.id
                    ? 'bg-white border-white text-slate-950'
                    : 'bg-[#141821] border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-3 h-3" />
                <span>{c.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && !selectedListing && !showCreateModal && (
        <div
          className={`mx-4 mt-3 px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 shrink-0 ${
            feedback.type === 'error'
              ? 'bg-rose-500/15 border-rose-500/30 text-rose-300'
              : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} className="p-1 opacity-80 hover:opacity-100">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Storefront Listings Feed */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {filteredListings.length === 0 ? (
          <div className="py-12 px-6 rounded-2xl border border-white/10 bg-[#141821]/70 text-center space-y-2.5">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-400">
              <Tag className="w-6 h-6" />
            </div>
            <p className="text-xs font-bold text-slate-300">{t.empty}</p>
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
                className="w-full text-start rounded-2xl overflow-hidden bg-[#141821] border border-white/10 hover:border-orange-500/45 transition-all shadow-lg group focus:outline-none"
              >
                {/* Top Visual Showcase */}
                <div className={`relative h-32 w-full overflow-hidden bg-gradient-to-br ${catMeta.studioBg}`}>
                  {item.imageUrl ? (
                    <>
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#141821] via-transparent to-black/35" />
                    </>
                  ) : (
                    <div className="w-full h-full flex items-center justify-center relative">
                      <div className="w-16 h-16 rounded-2xl bg-white/[0.04] border border-white/[0.07] flex items-center justify-center">
                        <CatIcon className={`w-9 h-9 ${catMeta.iconColor}`} />
                      </div>
                      <div className="absolute inset-0 bg-gradient-to-t from-[#141821] via-transparent to-transparent" />
                    </div>
                  )}

                  {/* Top Corner Badges */}
                  <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between gap-2">
                    <span
                      className={`px-2.5 py-1 rounded-lg border backdrop-blur-md text-[10px] font-bold inline-flex items-center gap-1 ${catMeta.badge}`}
                    >
                      <CatIcon className="w-3 h-3" />
                      <span>{catMeta.label}</span>
                    </span>

                    <div className="flex items-center gap-1.5">
                      {isAuction && item.status === 'active' && (
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border backdrop-blur-md text-[10px] font-mono-tabular font-bold ${
                            expired
                              ? 'bg-amber-950/80 border-amber-400/35 text-amber-300'
                              : 'bg-black/70 border-orange-400/35 text-orange-300'
                          }`}
                        >
                          <Clock className="w-3 h-3" />
                          <span>{formatRemainingTime(item.endsAt, nowMs, isEn)}</span>
                        </span>
                      )}
                      {(!isAuction || item.status !== 'active') && (
                        <span
                          className={`px-2 py-1 rounded-lg border backdrop-blur-md text-[10px] font-bold ${statusMeta.cls}`}
                        >
                          {statusMeta.label}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Card Details + Action Footer */}
                <div className="p-3.5 space-y-2.5">
                  <div className="space-y-1">
                    <h3 className="text-[14px] font-black text-white truncate leading-snug">
                      {item.title}
                    </h3>
                    {item.description && (
                      <p className="text-[11px] text-slate-400 line-clamp-1">
                        {item.description}
                      </p>
                    )}
                    <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5">
                      <span className="inline-flex items-center gap-1 truncate">
                        <User className="w-3 h-3 text-slate-500 shrink-0" />
                        <span className="truncate">
                          {item.sellerName} <span className="font-mono-tabular">#{item.sellerNationalId}</span>
                        </span>
                      </span>
                      <span className="font-mono-tabular shrink-0">{formatDateTime(item.createdAt)}</span>
                    </div>
                  </div>

                  {/* Price & Direct CTA Row */}
                  <div className="pt-2.5 border-t border-white/10 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[10px] font-medium text-slate-400">
                        {isAuction
                          ? item.highestBidderId
                            ? `${t.highestBid} · ${item.bids.length}`
                            : t.startingPrice
                          : t.fixedOnly}
                      </p>
                      <p className="text-base font-mono-tabular font-black text-emerald-400 leading-tight">
                        {formatCurrency(displayPrice)}
                      </p>
                    </div>

                    {item.status === 'active' ? (
                      isAuction ? (
                        <span className="min-h-[38px] px-3.5 rounded-xl bg-orange-500 group-hover:bg-orange-400 text-white text-[11px] font-extrabold inline-flex items-center gap-1.5 shadow-md shadow-orange-500/20 shrink-0 transition-colors">
                          <Gavel className="w-3.5 h-3.5" />
                          <span>{isEn ? 'Place Bid' : 'مزايدة'}</span>
                        </span>
                      ) : (
                        <span className="min-h-[38px] px-3.5 rounded-xl bg-emerald-600 group-hover:bg-emerald-500 text-white text-[11px] font-extrabold inline-flex items-center gap-1.5 shadow-md shadow-emerald-600/20 shrink-0 transition-colors">
                          <BadgeDollarSign className="w-3.5 h-3.5" />
                          <span>{t.buyNow}</span>
                        </span>
                      )
                    ) : (
                      <span className="min-h-[38px] px-3 rounded-xl bg-white/10 text-slate-300 text-[11px] font-bold inline-flex items-center shrink-0">
                        {isEn ? 'Details' : 'التفاصيل'}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Listing Detail Bottom Sheet */}
      {selectedListing && (
        <div
          className="absolute inset-0 z-30 bg-black/80 backdrop-blur-sm flex items-end justify-center"
          onClick={() => setSelectedId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-h-[90%] overflow-y-auto rounded-t-3xl border-t border-white/15 bg-[#141821] text-white p-4 space-y-4 shadow-2xl"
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
                  className={`px-2.5 py-1 rounded-lg border text-[10px] font-bold ${
                    getStatusBadge(selectedListing.status).cls
                  }`}
                >
                  {getStatusBadge(selectedListing.status).label}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
                aria-label="Close"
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

            <div className="space-y-1.5">
              <h3 className="text-base font-black text-white">{selectedListing.title}</h3>
              {selectedListing.description && (
                <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
                  {selectedListing.description}
                </p>
              )}
              <p className="text-[11px] text-slate-400 pt-1">
                {t.seller}: <span className="font-bold text-slate-200">{selectedListing.sellerName}</span>{' '}
                <span className="font-mono-tabular">(#{selectedListing.sellerNationalId})</span>
              </p>
              {selectedListing.buyerName && (
                <p className="text-[11px] text-emerald-400 font-bold">
                  {isEn ? 'Buyer' : 'المشتري'}: {selectedListing.buyerName}{' '}
                  <span className="font-mono-tabular">(#{selectedListing.buyerNationalId})</span>
                </p>
              )}
            </div>

            {/* Price & Auction Box */}
            <div className="p-3.5 rounded-2xl border border-white/10 bg-[#0B0F19] space-y-2.5">
              {selectedListing.saleType === 'fixed' ? (
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400">{t.fixedOnly}</span>
                  <span className="text-xl font-mono-tabular font-black text-emerald-400">
                    {formatCurrency(selectedListing.price)}
                  </span>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[10px] text-slate-400">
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
                      <p className="text-[10px] text-slate-400">{t.endsIn}</p>
                      <p className="text-xs font-mono-tabular font-extrabold text-orange-400">
                        {formatRemainingTime(selectedListing.endsAt, nowMs, isEn)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-300 pt-2 border-t border-white/10">
                    <span>
                      {t.minIncrement}:{' '}
                      <strong className="font-mono-tabular text-white">
                        {formatCurrency(Math.max(1, selectedListing.minBidIncrement))}
                      </strong>
                    </span>
                    {selectedListing.highestBidderName && (
                      <span>
                        {isEn ? 'Leader' : 'المتصدر'}: <strong className="text-white">{selectedListing.highestBidderName}</strong>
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
                    ? 'bg-rose-500/15 border-rose-500/30 text-rose-300'
                    : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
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
                      <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-2.5">
                        <p className="text-xs font-bold text-center text-white">
                          {isEn
                            ? `Confirm instant purchase for ${formatCurrency(selectedListing.price)}?`
                            : `تأكيد الشراء الفوري وخصم ${formatCurrency(selectedListing.price)} من البنك؟`}
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setConfirmBuyStep(false)}
                            className="min-h-[44px] rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white"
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
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span>{isEn ? 'Minimum valid bid:' : 'أقل مزايدة مسموحة:'}</span>
                        <button
                          type="button"
                          onClick={() => setBidInput(String(selectedMinNextBid))}
                          className="text-orange-400 hover:text-orange-300 font-mono-tabular font-bold"
                        >
                          {formatCurrency(selectedMinNextBid)}
                        </button>
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          value={bidInput}
                          onChange={(e) => setBidInput(e.target.value)}
                          className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#0B0F19] border border-white/15 text-sm font-mono-tabular font-bold text-white focus:outline-none focus:border-orange-500"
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
                        className="min-h-[44px] rounded-xl bg-white/10 text-xs font-bold text-white"
                      >
                        {copy.cancel}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleDeleteAction}
                        className="min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold"
                      >
                        {busy ? '...' : t.deleteListing}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteStep(true)}
                      className="w-full min-h-[44px] rounded-xl border border-rose-500/30 bg-rose-500/12 hover:bg-rose-500/20 text-rose-300 text-xs font-extrabold flex items-center justify-center gap-1.5"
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
                <h4 className="text-xs font-extrabold text-slate-300">{t.bidHistory}</h4>
                {selectedListing.bids.length === 0 ? (
                  <p className="text-xs text-slate-500">{t.noBidsYet}</p>
                ) : (
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {[...selectedListing.bids].reverse().map((b, idx) => (
                      <div
                        key={`${b.bidderId}-${b.createdAt}-${idx}`}
                        className="px-3 py-2.5 rounded-xl border border-white/10 bg-[#0B0F19] flex items-center justify-between text-xs"
                      >
                        <div>
                          <span className="font-bold text-white">{b.bidderName}</span>
                          <span className="text-[10px] text-slate-400 ms-1.5 font-mono-tabular">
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

      {/* Create Listing Bottom Sheet */}
      {showCreateModal && (
        <div
          className="absolute inset-0 z-40 bg-black/80 backdrop-blur-sm flex items-end justify-center"
          onClick={() => setShowCreateModal(false)}
        >
          <form
            onSubmit={handleSubmitListing}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-h-[92%] overflow-y-auto rounded-t-3xl border-t border-white/15 bg-[#141821] text-white p-4 space-y-3.5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-white">{t.newListing}</h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {feedback && (
              <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-bold">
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
                  className={`min-h-[40px] rounded-xl text-[11px] font-bold border transition-colors ${
                    newCategory === c.id
                      ? 'bg-orange-500 border-orange-500 text-white'
                      : 'bg-[#0B0F19] border-white/10 text-slate-400 hover:text-white'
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
                  className={`min-h-[40px] rounded-xl text-[11px] font-bold border transition-colors ${
                    newSaleType === s.id
                      ? 'bg-blue-600 border-blue-600 text-white'
                      : 'bg-[#0B0F19] border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <div className="space-y-2.5">
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder={isEn ? 'Item / Vehicle / Property title' : 'عنوان الإعلان (مثلاً: مرسيدس G63 نظيفة)'}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B0F19] border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-orange-500"
              />
              <textarea
                rows={2}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder={isEn ? 'Details, mileage, location...' : 'التفاصيل والمواصفات...'}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0F19] border border-white/10 text-xs text-white placeholder:text-slate-500 resize-none focus:outline-none focus:border-orange-500"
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
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B0F19] border border-white/10 text-xs font-mono-tabular text-white placeholder:text-slate-500 focus:outline-none focus:border-orange-500"
              />

              {newSaleType === 'auction' && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">{t.minIncrement} ($)</label>
                    <input
                      type="number"
                      min={1}
                      value={newIncrement}
                      onChange={(e) => setNewIncrement(e.target.value)}
                      className="w-full min-h-[42px] px-3 rounded-xl bg-[#0B0F19] border border-white/10 text-xs font-mono-tabular text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">
                      {isEn ? 'Duration (Hours)' : 'مدة المزاد (ساعات)'}
                    </label>
                    <select
                      value={newDurationHours}
                      onChange={(e) => setNewDurationHours(e.target.value)}
                      className="w-full min-h-[42px] px-3 rounded-xl bg-[#0B0F19] border border-white/10 text-xs text-white"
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
                <label className="flex-1 min-h-[44px] px-3 rounded-xl border border-dashed border-white/20 bg-[#0B0F19] hover:border-orange-400/50 text-slate-300 flex items-center justify-center gap-1.5 text-[11px] font-bold cursor-pointer transition-colors">
                  <ImagePlus className="w-4 h-4 text-orange-400" />
                  <span>{isEn ? 'Attach Photo (optional)' : 'إرفاق صورة (اختياري)'}</span>
                  <input type="file" accept="image/*" onChange={handleImagePick} className="hidden" />
                </label>
                {newImageUrl && (
                  <button
                    type="button"
                    onClick={() => setNewImageUrl('')}
                    className="px-3.5 min-h-[44px] rounded-xl bg-rose-500/15 text-rose-300 text-[11px] font-bold"
                    aria-label="Remove photo"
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
              className="w-full min-h-[46px] rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-white text-xs font-extrabold shadow-lg transition-all"
            >
              {busy ? '...' : t.newListing}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

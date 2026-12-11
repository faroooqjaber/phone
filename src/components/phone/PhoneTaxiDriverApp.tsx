import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  CarTaxiFront,
  CheckCircle2,
  Clock,
  DollarSign,
  Flag,
  History,
  Lock,
  MapPin,
  MessageCircle,
  Send,
  ShieldCheck,
  Timer,
  UserCheck,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import {
  Citizen,
  PhoneLanguage,
  PhoneThemeMode,
  RideRequest,
  RideStatus,
  TaxiDriverApplication,
} from '../../types/mdt';
import { formatCurrency, formatDateTime, getCitizenFullName } from '../../utils/mdtHelpers';
import { getPhoneCopy } from '../../utils/phoneI18n';

interface PhoneTaxiDriverAppProps {
  currentCitizen: Citizen | null;
  isAdminSession: boolean;
  driverApplication: TaxiDriverApplication | null;
  rides: RideRequest[];
  theme?: PhoneThemeMode;
  language?: PhoneLanguage;
  onBack: () => void;
  onSubmitDriverApplication: () => Promise<string | null>;
  onUpdateRideStatus: (rideId: string, status: RideStatus) => Promise<string | null>;
  onCompleteRide: (rideId: string) => Promise<string | null>;
  onNegotiateRide?: (params: {
    rideId: string;
    action: 'driver_counter' | 'passenger_counter' | 'passenger_accept' | 'driver_accept' | 'reject';
    price?: number;
  }) => Promise<string | null>;
  onSendRideChat?: (rideId: string, text: string) => Promise<string | null>;
  onExpireRide?: (rideId: string) => void;
}

type DriverTab = 'orders' | 'history';

const ACTIVE_STATUSES: RideStatus[] = ['pending', 'accepted', 'en_route', 'in_progress'];
const DEFAULT_RIDE_WINDOW_MS = 15 * 60_000;

function getRideExpiresAtMs(ride: RideRequest): number {
  const explicit = ride.expiresAt ? Date.parse(ride.expiresAt) : NaN;
  if (!Number.isNaN(explicit)) return explicit;
  const created = Date.parse(ride.createdAt);
  return (Number.isNaN(created) ? Date.now() : created) + DEFAULT_RIDE_WINDOW_MS;
}

function formatCountdownMMSS(remainingMs: number): string {
  const totalSec = Math.max(0, Math.ceil(remainingMs / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const PhoneTaxiDriverApp: React.FC<PhoneTaxiDriverAppProps> = ({
  currentCitizen,
  isAdminSession,
  driverApplication,
  rides,
  theme = 'dark',
  language = 'ar',
  onBack,
  onSubmitDriverApplication,
  onUpdateRideStatus,
  onCompleteRide,
  onNegotiateRide,
  onSendRideChat,
  onExpireRide,
}) => {
  const isDark = theme === 'dark';
  const isEn = language === 'en';
  const copy = getPhoneCopy(language);
  const t = copy.taxiDriver;

  const [activeTab, setActiveTab] = useState<DriverTab>('orders');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [submittingApp, setSubmittingApp] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [offerInputs, setOfferInputs] = useState<Record<string, string>>({});
  const [chatInputs, setChatInputs] = useState<Record<string, string>>({});
  const [expandedChatIds, setExpandedChatIds] = useState<Record<string, boolean>>({});
  const [sendingChatRideId, setSendingChatRideId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const expiredTriggeredRef = useRef<Set<string>>(new Set());
  const onExpireRideRef = useRef(onExpireRide);
  onExpireRideRef.current = onExpireRide;

  const isApprovedDriver = isAdminSession || driverApplication?.status === 'approved';
  const isPendingDriver = !isAdminSession && driverApplication?.status === 'pending';
  const isRejectedOrRevoked =
    !isAdminSession &&
    (driverApplication?.status === 'rejected' || driverApplication?.status === 'revoked');

  const sortedRides = useMemo(
    () => [...rides].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [rides]
  );

  const myActiveDriverRides = useMemo(() => {
    if (!currentCitizen) return [];
    return sortedRides.filter(
      (r) => r.driverId === currentCitizen.id && ACTIVE_STATUSES.includes(r.status)
    );
  }, [currentCitizen, sortedRides]);

  const openPendingRides = useMemo(() => {
    return sortedRides.filter(
      (r) =>
        r.status === 'pending' &&
        (!currentCitizen || r.passengerId !== currentCitizen.id)
    );
  }, [currentCitizen, sortedRides]);

  const driverHistoryRides = useMemo(() => {
    return sortedRides.filter((r) => {
      if (ACTIVE_STATUSES.includes(r.status)) return false;
      if (!currentCitizen || isAdminSession) return Boolean(r.driverId);
      return r.driverId === currentCitizen.id;
    });
  }, [currentCitizen, isAdminSession, sortedRides]);

  const totalDriverEarnings = useMemo(() => {
    return driverHistoryRides
      .filter((r) => r.status === 'completed')
      .reduce((sum, r) => sum + (r.paidAmount ?? r.suggestedPrice), 0);
  }, [driverHistoryRides]);

  // 1s ticker while approved driver views orders with active/open rides
  useEffect(() => {
    if (!isApprovedDriver || (openPendingRides.length === 0 && myActiveDriverRides.length === 0)) {
      return;
    }
    setNowMs(Date.now());
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isApprovedDriver, openPendingRides.length, myActiveDriverRides.length]);

  // Auto-expire pending orders once 15-minute window runs out
  useEffect(() => {
    if (!isApprovedDriver || openPendingRides.length === 0) return;
    for (const ride of openPendingRides) {
      const remMs = getRideExpiresAtMs(ride) - nowMs;
      if (remMs <= 0 && !expiredTriggeredRef.current.has(ride.id)) {
        expiredTriggeredRef.current.add(ride.id);
        onExpireRideRef.current?.(ride.id);
      }
    }
  }, [isApprovedDriver, openPendingRides, nowMs]);

  const handleApplyClick = async () => {
    setSubmittingApp(true);
    setFeedback(null);
    const err = await onSubmitDriverApplication();
    setSubmittingApp(false);
    if (err) {
      setFeedback({ type: 'error', text: err });
    } else {
      setFeedback({
        type: 'success',
        text: isEn
          ? 'Application submitted for Admin review!'
          : 'تم إرسال طلبك للإدارة بنجاح!',
      });
    }
  };

  const handleStatusAction = async (rideId: string, nextStatus: RideStatus) => {
    setBusyId(rideId);
    setFeedback(null);
    const err = await onUpdateRideStatus(rideId, nextStatus);
    setBusyId(null);
    if (err) {
      setFeedback({ type: 'error', text: err });
    }
  };

  const handleAcceptSuggestedAction = async (rideId: string) => {
    setBusyId(rideId);
    setFeedback(null);
    const err = onNegotiateRide
      ? await onNegotiateRide({ rideId, action: 'driver_accept' })
      : await onUpdateRideStatus(rideId, 'accepted');
    setBusyId(null);
    if (err) {
      setFeedback({ type: 'error', text: err });
    } else {
      setFeedback({
        type: 'success',
        text: isEn ? 'Fare accepted! Head to pickup.' : 'تم قبول الطلب وتأكيد الأجرة بنجاح!',
      });
    }
  };

  const handleDriverNegotiate = async (
    rideId: string,
    action: 'driver_counter' | 'reject',
    price?: number
  ) => {
    if (!onNegotiateRide) return;
    setBusyId(`neg_${rideId}`);
    setFeedback(null);
    const err = await onNegotiateRide({ rideId, action, price });
    setBusyId(null);
    if (err) {
      setFeedback({ type: 'error', text: err });
    } else if (action === 'driver_counter') {
      setExpandedChatIds((prev) => ({ ...prev, [rideId]: true }));
      setFeedback({
        type: 'success',
        text: isEn ? 'Counter-offer sent to passenger!' : 'تم إرسال عرض السعر للراكب!',
      });
    }
  };

  const handleSendChatSubmit = async (e: React.FormEvent, rideId: string) => {
    e.preventDefault();
    if (!onSendRideChat || sendingChatRideId === rideId) return;
    const text = (chatInputs[rideId] ?? '').trim();
    if (!text) return;
    setSendingChatRideId(rideId);
    setFeedback(null);
    const err = await onSendRideChat(rideId, text);
    setSendingChatRideId(null);
    if (err) {
      setFeedback({ type: 'error', text: err });
    } else {
      setChatInputs((prev) => ({ ...prev, [rideId]: '' }));
    }
  };

  const handleCompleteAction = async (rideId: string) => {
    setBusyId(rideId);
    setFeedback(null);
    const err = await onCompleteRide(rideId);
    setBusyId(null);
    if (err) {
      setFeedback({ type: 'error', text: err });
    } else {
      setFeedback({
        type: 'success',
        text: isEn
          ? 'Trip completed and fare deposited into your Bank!'
          : 'تم إنهاء الرحلة وإيداع الأجرة في حسابك البنكي!',
      });
    }
  };

  const renderRideLiveChat = (ride: RideRequest) => {
    const remMs = Math.max(0, getRideExpiresAtMs(ride) - nowMs);
    const isExpired = remMs <= 0;
    const messages = ride.chatMessages ?? [];
    const currentInput = chatInputs[ride.id] ?? '';

    return (
      <div className="p-3 rounded-xl bg-[#090D16] border border-slate-800 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10.5px] font-black text-sky-300 flex items-center gap-1">
            <MessageCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{t.openChatBtn}</span>
          </span>
          <span
            className={`text-[10px] font-mono-tabular font-bold px-2 py-0.5 rounded-md ${
              isExpired ? 'bg-rose-500/15 text-rose-400' : 'bg-sky-500/15 text-sky-300'
            }`}
          >
            {isExpired
              ? isEn
                ? 'Closed'
                : 'مغلقة'
              : `${t.chatExpiresIn}: ${formatCountdownMMSS(remMs)}`}
          </span>
        </div>

        <div className="max-h-[150px] overflow-y-auto space-y-1.5 pr-0.5">
          {messages.length === 0 ? (
            <p className="text-[11px] text-slate-400 text-center py-3">
              {isEn
                ? 'Send a message to coordinate pickup or fare.'
                : 'أرسل رسالة للراكب لتحديد الموقع أو التفاوض على السعر.'}
            </p>
          ) : (
            messages.map((msg) => {
              if (msg.kind === 'system') {
                return (
                  <div
                    key={msg.id}
                    className="text-center text-[10px] text-slate-300 bg-white/5 border border-white/10 rounded-lg px-2 py-1"
                  >
                    {msg.text}
                  </div>
                );
              }
              if (msg.kind === 'offer') {
                return (
                  <div
                    key={msg.id}
                    className="rounded-xl bg-amber-500/15 border border-amber-400/35 px-2.5 py-1.5 text-[11px] font-bold text-amber-200 flex items-center justify-between gap-2"
                  >
                    <span>{msg.text}</span>
                    {msg.offerPrice !== undefined && (
                      <span className="font-mono-tabular font-black text-amber-300 shrink-0">
                        {formatCurrency(msg.offerPrice)}
                      </span>
                    )}
                  </div>
                );
              }
              const isMine = msg.senderId === currentCitizen?.id;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMine ? 'items-start' : 'items-end'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3 py-1.5 text-[11px] ${
                      isMine
                        ? 'bg-sky-500 text-white font-semibold'
                        : 'bg-[#1C2436] text-white border border-slate-700'
                    }`}
                  >
                    <p className="text-[9px] font-extrabold opacity-75 mb-0.5">{msg.senderName}</p>
                    <p className="leading-snug break-words">{msg.text}</p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {isExpired ? (
          <div className="p-2 rounded-xl bg-rose-500/12 border border-rose-500/30 text-[10.5px] font-bold text-rose-300 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>{t.chatClosedExpired}</span>
          </div>
        ) : (
          onSendRideChat &&
          currentCitizen && (
            <form
              onSubmit={(e) => handleSendChatSubmit(e, ride.id)}
              className="flex items-center gap-1.5"
            >
              <input
                type="text"
                maxLength={240}
                value={currentInput}
                onChange={(e) =>
                  setChatInputs((prev) => ({ ...prev, [ride.id]: e.target.value }))
                }
                placeholder={isEn ? 'Reply to passenger...' : 'اكتب للراكب حول الموقع أو السعر...'}
                className="min-w-0 flex-1 min-h-[44px] px-3 rounded-xl bg-[#111827] border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
              />
              <button
                type="submit"
                disabled={!currentInput.trim() || sendingChatRideId === ride.id}
                className="w-11 h-11 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-45 text-white flex items-center justify-center shrink-0"
                aria-label={isEn ? 'Send' : 'إرسال'}
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          )
        )}
      </div>
    );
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
              className={`w-10 h-10 flex items-center justify-center rounded-full shrink-0 transition-colors ${
                isDark
                  ? 'bg-white/10 text-slate-200 hover:bg-white/20'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
              aria-label="Back"
            >
              <ArrowRight className={`w-4 h-4 ${isEn ? 'rotate-180' : ''}`} />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm font-black truncate">{t.title}</h2>
                {isApprovedDriver && !isAdminSession && (
                  <BadgeCheck className="w-4 h-4 text-amber-400 shrink-0" />
                )}
              </div>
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

        {/* Driver Tabs (shown only once approved) */}
        {isApprovedDriver && (
          <div
            className={`p-1 rounded-xl grid grid-cols-2 gap-1 ${
              isDark ? 'bg-[#090D16]' : 'bg-slate-100'
            }`}
          >
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`min-h-[38px] rounded-lg text-[11px] font-extrabold transition-colors ${
                activeTab === 'orders'
                  ? 'bg-amber-400 text-slate-950 shadow'
                  : isDark
                    ? 'text-slate-400 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.ordersTab} ({openPendingRides.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`min-h-[38px] rounded-lg text-[11px] font-extrabold transition-colors ${
                activeTab === 'history'
                  ? 'bg-amber-400 text-slate-950 shadow'
                  : isDark
                    ? 'text-slate-400 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.historyTab} ({driverHistoryRides.length})
            </button>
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
            <button type="button" onClick={() => setFeedback(null)} aria-label="Close">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Gate 1: Pending Admin Approval Screen (Locked) */}
        {!isApprovedDriver && isPendingDriver && currentCitizen && (
          <div className="py-6 space-y-4">
            <div
              className={`p-5 rounded-3xl border text-center space-y-4 ${
                isDark
                  ? 'bg-[#111827] border-amber-500/35'
                  : 'bg-white border-amber-300 shadow-sm'
              }`}
            >
              <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
                <Clock className="w-8 h-8" />
              </div>

              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-amber-400">
                  <Lock className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Locked Until Approved' : 'مقفل لحين الموافقة'}</span>
                </span>
                <h3 className="text-base font-black">{t.pendingTitle}</h3>
                <p className="text-xs opacity-70 leading-relaxed">{t.pendingDesc}</p>
              </div>

              <div
                className={`p-3.5 rounded-2xl border text-start space-y-1.5 text-xs ${
                  isDark ? 'bg-[#090D16] border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="opacity-60">{isEn ? 'Applicant' : 'مقدّم الطلب'}</span>
                  <span className="font-extrabold">{getCitizenFullName(currentCitizen)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="opacity-60">{isEn ? 'National ID' : 'الرقم الوطني'}</span>
                  <span className="font-mono-tabular font-bold text-sky-400">
                    #{currentCitizen.nationalId}
                  </span>
                </div>
                {driverApplication?.createdAt && (
                  <div className="flex items-center justify-between">
                    <span className="opacity-60">{isEn ? 'Submitted' : 'تاريخ التقديم'}</span>
                    <span className="font-mono-tabular text-[11px]">
                      {formatDateTime(driverApplication.updatedAt)}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Gate 2: Unapproved / First-Time / Rejected / Revoked Application Screen */}
        {!isApprovedDriver && !isPendingDriver && currentCitizen && (
          <div className="py-4 space-y-4">
            {isRejectedOrRevoked && driverApplication && (
              <div className="p-3.5 rounded-2xl bg-rose-500/12 border border-rose-500/30 space-y-1">
                <div className="flex items-center gap-2 text-rose-400 text-xs font-extrabold">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>
                    {driverApplication.status === 'revoked' ? t.revokedTitle : t.rejectedTitle}
                  </span>
                </div>
                {driverApplication.adminNote && (
                  <p className="text-[11px] text-rose-200/85 leading-relaxed">
                    {driverApplication.adminNote}
                  </p>
                )}
              </div>
            )}

            <div
              className={`p-5 rounded-3xl border space-y-4 ${
                isDark
                  ? 'bg-gradient-to-b from-[#1C1C1E] to-[#111827] border-slate-800'
                  : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 shadow">
                  <CarTaxiFront className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-sm font-black">{t.applyTitle}</h3>
                  <p className="text-[11px] opacity-70 mt-0.5 leading-snug">{t.applyDesc}</p>
                </div>
              </div>

              <div
                className={`p-3.5 rounded-2xl border space-y-2 text-xs ${
                  isDark ? 'bg-[#090D16] border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-400">
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Your Verified Citizen Details' : 'بياناتك المسجلة تلقائياً'}</span>
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-white/5">
                  <span className="opacity-65">{isEn ? 'Full Name' : 'الاسم الكامل'}</span>
                  <span className="font-black">{getCitizenFullName(currentCitizen)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="opacity-65">{isEn ? 'National ID' : 'الرقم الوطني'}</span>
                  <span className="font-mono-tabular font-extrabold text-sky-400">
                    #{currentCitizen.nationalId}
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={submittingApp}
                onClick={handleApplyClick}
                className="w-full min-h-[48px] rounded-2xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 text-xs font-black shadow-lg flex items-center justify-center gap-2 transition-transform active:scale-[0.98]"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {submittingApp
                    ? '...'
                    : isRejectedOrRevoked
                      ? t.reapplyBtn
                      : t.applyBtn}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Unlocked Approved Driver View */}
        {isApprovedDriver && activeTab === 'orders' && (
          <div className="space-y-3">
            {isAdminSession && !currentCitizen && (
              <div className="p-3 rounded-2xl bg-indigo-500/12 border border-indigo-500/30 text-[11px] text-indigo-300 font-semibold">
                {isEn
                  ? 'Admin Monitor View: viewing live passenger requests. Sign in as an approved citizen to accept & drive fares.'
                  : 'وضع معاينة الإدارة: يمكنك متابعة طلبات الركاب الحية. لقيادة التاكسي واستلام الأجرة يلزم الدخول بحساب مواطن معتمد كسائق.'}
              </div>
            )}

            {/* Driver Active Assigned Trips */}
            {myActiveDriverRides.map((ride) => (
              <div
                key={ride.id}
                className={`p-4 rounded-2xl border space-y-3 ${
                  isDark
                    ? 'bg-[#111827] border-emerald-500/40'
                    : 'bg-white border-emerald-300 shadow-md'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold text-emerald-400 uppercase">
                      {isEn ? 'Your Active Fare' : 'توصيلتك الحالية'}
                    </span>
                    <h4 className="text-xs font-black">
                      {ride.passengerName} (#{ride.passengerNationalId})
                    </h4>
                  </div>
                  <span className="text-base font-mono-tabular font-black text-emerald-400">
                    {formatCurrency(ride.suggestedPrice)}
                  </span>
                </div>

                <div className="space-y-1 text-xs">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="font-bold">{ride.pickupLocation}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Flag className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                    <span className="font-bold">{ride.destination}</span>
                  </div>
                  {ride.notes && <p className="text-[11px] opacity-65">{ride.notes}</p>}
                </div>

                {renderRideLiveChat(ride)}

                <div className="space-y-2">
                  {ride.status === 'accepted' && (
                    <button
                      type="button"
                      disabled={busyId === ride.id}
                      onClick={() => handleStatusAction(ride.id, 'en_route')}
                      className="w-full min-h-[44px] rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold"
                    >
                      {busyId === ride.id ? '...' : t.startEnRoute}
                    </button>
                  )}
                  {(ride.status === 'accepted' || ride.status === 'en_route') && (
                    <button
                      type="button"
                      disabled={busyId === ride.id}
                      onClick={() => handleStatusAction(ride.id, 'in_progress')}
                      className="w-full min-h-[44px] rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black"
                    >
                      {busyId === ride.id ? '...' : t.startTrip}
                    </button>
                  )}
                  {ride.status === 'in_progress' && (
                    <button
                      type="button"
                      disabled={busyId === ride.id}
                      onClick={() => handleCompleteAction(ride.id)}
                      className="w-full min-h-[46px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {busyId === ride.id
                          ? '...'
                          : `${t.completeTrip} (${formatCurrency(ride.suggestedPrice)})`}
                      </span>
                    </button>
                  )}
                  {ride.status !== 'in_progress' && (
                    <button
                      type="button"
                      disabled={busyId === ride.id}
                      onClick={() => handleStatusAction(ride.id, 'cancelled')}
                      className="w-full min-h-[44px] rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-400 text-[11px] font-bold flex items-center justify-center gap-1"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>{t.cancelRide}</span>
                    </button>
                  )}
                </div>
              </div>
            ))}

            {/* Available Pending Passenger Ride Requests */}
            {openPendingRides.length === 0 ? (
              <div
                className={`p-8 rounded-2xl border text-center space-y-2 ${
                  isDark ? 'bg-[#111827]/70 border-slate-800' : 'bg-white border-slate-200'
                }`}
              >
                <CarTaxiFront className="w-8 h-8 mx-auto opacity-30" />
                <p className="text-xs font-bold opacity-60">{t.emptyOpenRides}</p>
              </div>
            ) : (
              openPendingRides.map((ride) => {
                const remMs = Math.max(0, getRideExpiresAtMs(ride) - nowMs);
                const isExpired = remMs <= 0;
                const isNegotiatingWithMe = Boolean(
                  currentCitizen && ride.negotiatingDriverId === currentCitizen.id
                );
                const isOtherDriverOfferPending = Boolean(
                  ride.negotiationStatus === 'driver_counter' &&
                    ride.negotiatingDriverId &&
                    ride.negotiatingDriverId !== currentCitizen?.id
                );
                const chatExpanded = Boolean(expandedChatIds[ride.id] || isNegotiatingWithMe);
                const offerInputVal =
                  offerInputs[ride.id] ??
                  String(Math.max(0, Math.round(ride.counterPrice ?? ride.suggestedPrice)));
                const chatCount = (ride.chatMessages ?? []).length;

                return (
                  <div
                    key={ride.id}
                    className={`p-3.5 rounded-2xl border space-y-2.5 ${
                      isDark ? 'bg-[#111827] border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h4 className="text-xs font-black truncate">{ride.passengerName}</h4>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-[10px] opacity-60 font-mono-tabular">
                            #{ride.passengerNationalId}
                          </span>
                          <span
                            className={`inline-flex items-center gap-0.5 text-[10px] font-mono-tabular font-bold px-1.5 py-0.5 rounded ${
                              isExpired
                                ? 'bg-rose-500/15 text-rose-400'
                                : remMs <= 120_000
                                  ? 'bg-amber-500/20 text-amber-300'
                                  : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            <Timer className="w-2.5 h-2.5" />
                            <span>{formatCountdownMMSS(remMs)}</span>
                          </span>
                        </div>
                      </div>
                      <div className="text-end shrink-0">
                        <span className="text-base font-mono-tabular font-black text-amber-400 block">
                          {formatCurrency(ride.suggestedPrice)}
                        </span>
                        {ride.initialPrice !== undefined &&
                          ride.initialPrice !== ride.suggestedPrice && (
                            <span className="text-[10px] font-mono-tabular line-through opacity-50">
                              {formatCurrency(ride.initialPrice)}
                            </span>
                          )}
                      </div>
                    </div>

                    <div className="space-y-1 text-xs">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span className="truncate font-semibold">{ride.pickupLocation}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Flag className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                        <span className="truncate font-semibold">{ride.destination}</span>
                      </div>
                      {ride.notes && <p className="text-[11px] opacity-65">{ride.notes}</p>}
                    </div>

                    {/* Active Negotiation State Indicator */}
                    {ride.negotiationStatus === 'driver_counter' &&
                      ride.counterPrice !== undefined && (
                        <div className="px-2.5 py-2 rounded-xl bg-sky-500/12 border border-sky-400/35 text-[11px] font-bold text-sky-300 flex items-center justify-between gap-2">
                          <span className="truncate">
                            {isNegotiatingWithMe
                              ? t.waitingPassengerReply
                              : isEn
                                ? `Offer from ${ride.negotiatingDriverName ?? 'Captain'}`
                                : `عرض من ${ride.negotiatingDriverName ?? 'سائق آخر'}`}
                          </span>
                          <span className="font-mono-tabular font-black text-amber-300 shrink-0">
                            {formatCurrency(ride.counterPrice)}
                          </span>
                        </div>
                      )}

                    {ride.negotiationStatus === 'passenger_counter' && (
                      <div className="px-2.5 py-2 rounded-xl bg-amber-500/15 border border-amber-400/40 text-[11px] font-bold text-amber-300 flex items-center justify-between gap-2">
                        <span>{t.passengerCounterBadge}</span>
                        <span className="font-mono-tabular font-black">
                          {formatCurrency(ride.suggestedPrice)}
                        </span>
                      </div>
                    )}

                    {/* Driver Negotiation & Action Controls */}
                    {currentCitizen && !isExpired && (
                      <div className="space-y-2 pt-1">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busyId === ride.id}
                            onClick={() => handleAcceptSuggestedAction(ride.id)}
                            className="flex-1 min-h-[44px] px-3 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 text-xs font-black shadow"
                          >
                            {busyId === ride.id
                              ? '...'
                              : `${t.acceptRide} (${formatCurrency(ride.suggestedPrice)})`}
                          </button>

                          {(isNegotiatingWithMe ||
                            ride.negotiationStatus === 'passenger_counter') &&
                            onNegotiateRide && (
                              <button
                                type="button"
                                disabled={busyId === `neg_${ride.id}`}
                                onClick={() => handleDriverNegotiate(ride.id, 'reject')}
                                className="min-h-[44px] px-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 text-xs font-extrabold shrink-0"
                              >
                                {t.rejectNegotiationBtn}
                              </button>
                            )}
                        </div>

                        {onNegotiateRide && !isOtherDriverOfferPending && (
                          <div className="p-2.5 rounded-xl bg-[#090D16] border border-slate-800 space-y-1.5">
                            <label className="text-[10px] font-bold text-slate-300 flex items-center gap-1">
                              <DollarSign className="w-3 h-3 text-amber-400" />
                              <span>{t.proposePriceLabel}</span>
                            </label>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                min={0}
                                value={offerInputVal}
                                onChange={(e) =>
                                  setOfferInputs((prev) => ({
                                    ...prev,
                                    [ride.id]: e.target.value,
                                  }))
                                }
                                className="min-w-0 flex-1 min-h-[44px] px-3 rounded-xl bg-[#111827] border border-slate-700 text-xs font-mono-tabular text-white"
                              />
                              <button
                                type="button"
                                disabled={busyId === `neg_${ride.id}` || offerInputVal === ''}
                                onClick={() =>
                                  handleDriverNegotiate(
                                    ride.id,
                                    'driver_counter',
                                    Math.max(0, Number(offerInputVal) || 0)
                                  )
                                }
                                className="min-h-[44px] px-3 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-extrabold shrink-0"
                              >
                                {t.sendOfferBtn}
                              </button>
                            </div>
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedChatIds((prev) => ({
                              ...prev,
                              [ride.id]: !chatExpanded,
                            }))
                          }
                          className="w-full min-h-[44px] px-3 rounded-xl bg-white/8 hover:bg-white/12 border border-white/10 text-xs font-bold text-sky-300 flex items-center justify-between"
                        >
                          <span className="flex items-center gap-1.5">
                            <MessageCircle className="w-4 h-4" />
                            <span>{t.openChatBtn}</span>
                          </span>
                          <span className="text-[10px] font-mono-tabular px-2 py-0.5 rounded-md bg-sky-500/20 text-sky-200">
                            {chatCount}
                          </span>
                        </button>

                        {chatExpanded && renderRideLiveChat(ride)}
                      </div>
                    )}

                    {isExpired && (
                      <div className="p-2.5 rounded-xl bg-rose-500/12 border border-rose-500/30 text-[11px] font-bold text-rose-300 flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                        <span>{t.chatClosedExpired}</span>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {isApprovedDriver && activeTab === 'history' && (
          <div className="space-y-3">
            <div
              className={`p-3.5 rounded-2xl border flex items-center justify-between ${
                isDark
                  ? 'bg-emerald-500/10 border-emerald-500/25'
                  : 'bg-emerald-50 border-emerald-200'
              }`}
            >
              <span className="text-xs font-bold opacity-80">
                {isEn ? 'Total Completed Earnings' : 'إجمالي أرباح التوصيل'}
              </span>
              <span className="text-sm font-mono-tabular font-black text-emerald-400">
                {formatCurrency(totalDriverEarnings)}
              </span>
            </div>

            {driverHistoryRides.length === 0 ? (
              <div
                className={`p-8 rounded-2xl border text-center space-y-2 ${
                  isDark ? 'bg-[#111827]/70 border-slate-800' : 'bg-white border-slate-200'
                }`}
              >
                <History className="w-8 h-8 mx-auto opacity-30" />
                <p className="text-xs font-bold opacity-60">{t.emptyHistory}</p>
              </div>
            ) : (
              driverHistoryRides.map((ride) => (
                <div
                  key={ride.id}
                  className={`p-3.5 rounded-2xl border space-y-1.5 ${
                    isDark ? 'bg-[#111827] border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                        ride.status === 'completed'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-rose-500/15 text-rose-300'
                      }`}
                    >
                      {ride.status === 'completed'
                        ? copy.rides.statusCompleted
                        : ride.cancelReason === 'expired'
                          ? copy.rides.statusExpired
                          : copy.rides.statusCancelled}
                    </span>
                    <span className="text-xs font-mono-tabular font-black text-emerald-400">
                      {formatCurrency(ride.paidAmount ?? ride.suggestedPrice)}
                    </span>
                  </div>
                  <p className="text-xs font-bold">
                    {ride.pickupLocation} → {ride.destination}
                  </p>
                  <div className="flex items-center justify-between text-[10px] opacity-60">
                    <span>
                      {isEn ? `Passenger: ${ride.passengerName}` : `الراكب: ${ride.passengerName}`}
                    </span>
                    <span className="font-mono-tabular">{formatDateTime(ride.updatedAt)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};

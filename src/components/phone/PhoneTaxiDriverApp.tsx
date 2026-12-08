import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  CarTaxiFront,
  CheckCircle2,
  Clock,
  Flag,
  History,
  Lock,
  MapPin,
  ShieldCheck,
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
}

type DriverTab = 'orders' | 'history';

const ACTIVE_STATUSES: RideStatus[] = ['pending', 'accepted', 'en_route', 'in_progress'];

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
}) => {
  const isDark = theme === 'dark';
  const isEn = language === 'en';
  const copy = getPhoneCopy(language);
  const t = copy.taxiDriver;

  const [activeTab, setActiveTab] = useState<DriverTab>('orders');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [submittingApp, setSubmittingApp] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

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
              className={`min-h-[36px] rounded-lg text-[11px] font-extrabold transition-colors ${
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
              className={`min-h-[36px] rounded-lg text-[11px] font-extrabold transition-colors ${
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

              {/* Automatic Citizen Identity Summary */}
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
                      className="w-full min-h-[40px] rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-400 text-[11px] font-bold flex items-center justify-center gap-1"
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
              openPendingRides.map((ride) => (
                <div
                  key={ride.id}
                  className={`p-3.5 rounded-2xl border space-y-2.5 ${
                    isDark ? 'bg-[#111827] border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-black">{ride.passengerName}</h4>
                      <span className="text-[10px] opacity-60 font-mono-tabular">
                        #{ride.passengerNationalId}
                      </span>
                    </div>
                    <span className="text-base font-mono-tabular font-black text-amber-400">
                      {formatCurrency(ride.suggestedPrice)}
                    </span>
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

                  {currentCitizen && (
                    <button
                      type="button"
                      disabled={busyId === ride.id}
                      onClick={() => handleStatusAction(ride.id, 'accepted')}
                      className="w-full min-h-[44px] rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black shadow"
                    >
                      {busyId === ride.id ? '...' : t.acceptRide}
                    </button>
                  )}
                </div>
              ))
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

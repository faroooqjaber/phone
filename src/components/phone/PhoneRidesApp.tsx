import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CarTaxiFront,
  Clock,
  Flag,
  History,
  MapPin,
  Navigation,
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
} from '../../types/mdt';
import { formatCurrency, formatDateTime } from '../../utils/mdtHelpers';
import { getPhoneCopy } from '../../utils/phoneI18n';

interface PhoneRidesAppProps {
  currentCitizen: Citizen | null;
  isAdminSession: boolean;
  rides: RideRequest[];
  theme?: PhoneThemeMode;
  language?: PhoneLanguage;
  onBack: () => void;
  onCreateRide: (payload: {
    pickupLocation: string;
    destination: string;
    suggestedPrice: number;
    notes?: string;
  }) => Promise<string | null>;
  onCancelRide: (rideId: string) => Promise<string | null>;
}

type PassengerRidesTab = 'passenger' | 'history';

const ACTIVE_STATUSES: RideStatus[] = ['pending', 'accepted', 'en_route', 'in_progress'];

export const PhoneRidesApp: React.FC<PhoneRidesAppProps> = ({
  currentCitizen,
  isAdminSession,
  rides,
  theme = 'dark',
  language = 'ar',
  onBack,
  onCreateRide,
  onCancelRide,
}) => {
  const isDark = theme === 'dark';
  const isEn = language === 'en';
  const copy = getPhoneCopy(language);
  const t = copy.rides;

  const [activeTab, setActiveTab] = useState<PassengerRidesTab>('passenger');
  const [pickup, setPickup] = useState('');
  const [destination, setDestination] = useState('');
  const [priceInput, setPriceInput] = useState('150');
  const [notes, setNotes] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const sortedRides = useMemo(
    () => [...rides].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [rides]
  );

  const myActivePassengerRide = useMemo(() => {
    if (!currentCitizen) return null;
    return (
      sortedRides.find(
        (r) => r.passengerId === currentCitizen.id && ACTIVE_STATUSES.includes(r.status)
      ) ?? null
    );
  }, [currentCitizen, sortedRides]);

  const historyRides = useMemo(() => {
    return sortedRides.filter((r) => {
      if (ACTIVE_STATUSES.includes(r.status)) return false;
      if (!currentCitizen || isAdminSession) return true;
      return r.passengerId === currentCitizen.id;
    });
  }, [currentCitizen, isAdminSession, sortedRides]);

  const getStatusLabel = (status: RideStatus) => {
    switch (status) {
      case 'accepted':
        return {
          label: t.statusAccepted,
          cls: isDark ? 'bg-sky-500/15 text-sky-300' : 'bg-sky-100 text-sky-700',
        };
      case 'en_route':
        return {
          label: t.statusEnRoute,
          cls: isDark ? 'bg-indigo-500/15 text-indigo-300' : 'bg-indigo-100 text-indigo-700',
        };
      case 'in_progress':
        return {
          label: t.statusInProgress,
          cls: isDark ? 'bg-emerald-500/15 text-emerald-300' : 'bg-emerald-100 text-emerald-700',
        };
      case 'completed':
        return {
          label: t.statusCompleted,
          cls: isDark ? 'bg-emerald-500/15 text-emerald-300' : 'bg-emerald-100 text-emerald-700',
        };
      case 'cancelled':
        return {
          label: t.statusCancelled,
          cls: isDark ? 'bg-rose-500/15 text-rose-300' : 'bg-rose-100 text-rose-700',
        };
      default:
        return {
          label: t.statusPending,
          cls: isDark ? 'bg-amber-500/15 text-amber-300' : 'bg-amber-100 text-amber-700',
        };
    }
  };

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentCitizen) {
      setFeedback({
        type: 'error',
        text: isEn ? 'Sign in as a citizen to request a taxi' : 'يرجى الدخول بحساب مواطن لطلب التاكسي',
      });
      return;
    }
    const price = Math.max(0, Math.round(Number(priceInput) || 0));
    if (!pickup.trim() || !destination.trim()) {
      setFeedback({
        type: 'error',
        text: isEn ? 'Enter pickup and destination' : 'يرجى تحديد موقع الانطلاق والوجهة',
      });
      return;
    }
    setBusyId('create');
    setFeedback(null);
    const err = await onCreateRide({
      pickupLocation: pickup.trim(),
      destination: destination.trim(),
      suggestedPrice: price,
      notes: notes.trim() || undefined,
    });
    setBusyId(null);
    if (err) {
      setFeedback({ type: 'error', text: err });
    } else {
      setPickup('');
      setDestination('');
      setNotes('');
      setFeedback({
        type: 'success',
        text: isEn
          ? 'Taxi request sent to approved drivers!'
          : 'تم إرسال طلب التاكسي إلى السائقين المعتمدين!',
      });
    }
  };

  const handleCancel = async (rideId: string) => {
    setBusyId(rideId);
    setFeedback(null);
    const err = await onCancelRide(rideId);
    setBusyId(null);
    if (err) {
      setFeedback({ type: 'error', text: err });
    }
  };

  const progressSteps: { status: RideStatus; label: string }[] = [
    { status: 'pending', label: isEn ? 'Requested' : 'طلب' },
    { status: 'accepted', label: isEn ? 'Accepted' : 'مقبول' },
    { status: 'en_route', label: isEn ? 'En Route' : 'بالطريق' },
    { status: 'in_progress', label: isEn ? 'Riding' : 'جارية' },
  ];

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

        {/* Passenger-Only Mode Tabs */}
        <div
          className={`p-1 rounded-xl grid grid-cols-2 gap-1 ${
            isDark ? 'bg-[#090D16]' : 'bg-slate-100'
          }`}
        >
          <button
            type="button"
            onClick={() => setActiveTab('passenger')}
            className={`min-h-[36px] rounded-lg text-[11px] font-extrabold transition-colors ${
              activeTab === 'passenger'
                ? 'bg-amber-400 text-slate-950 shadow'
                : isDark
                ? 'text-slate-400 hover:text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.passengerMode}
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
            {t.historyTab} ({historyRides.length})
          </button>
        </div>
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

        {activeTab === 'passenger' && (
          <>
            {myActivePassengerRide ? (
              <div
                className={`p-4 rounded-2xl border space-y-3.5 ${
                  isDark
                    ? 'bg-gradient-to-br from-[#1C1C1E] to-[#111827] border-amber-500/35'
                    : 'bg-white border-amber-300 shadow-md'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center">
                      <CarTaxiFront className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-xs font-black">{t.activeTrip}</h3>
                      <span
                        className={`inline-block mt-0.5 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          getStatusLabel(myActivePassengerRide.status).cls
                        }`}
                      >
                        {getStatusLabel(myActivePassengerRide.status).label}
                      </span>
                    </div>
                  </div>
                  <span className="text-base font-mono-tabular font-black text-emerald-400">
                    {formatCurrency(myActivePassengerRide.suggestedPrice)}
                  </span>
                </div>

                {/* Live Timeline */}
                <div className="grid grid-cols-4 gap-1.5">
                  {progressSteps.map((step, idx) => {
                    const currentIdx = progressSteps.findIndex(
                      (s) => s.status === myActivePassengerRide.status
                    );
                    const reached = currentIdx >= idx;
                    return (
                      <div key={step.status} className="space-y-1 text-center">
                        <div
                          className={`h-1.5 rounded-full transition-colors ${
                            reached
                              ? 'bg-amber-400'
                              : isDark
                              ? 'bg-slate-800'
                              : 'bg-slate-200'
                          }`}
                        />
                        <span
                          className={`text-[9px] font-bold block ${
                            reached ? 'text-amber-400' : 'opacity-45'
                          }`}
                        >
                          {step.label}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div
                  className={`p-3 rounded-xl border space-y-2 text-xs ${
                    isDark ? 'bg-[#090D16] border-slate-800' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className="font-bold">{myActivePassengerRide.pickupLocation}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Flag className="w-4 h-4 text-rose-400 shrink-0" />
                    <span className="font-bold">{myActivePassengerRide.destination}</span>
                  </div>
                </div>

                {myActivePassengerRide.driverName ? (
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <UserCheck className="w-4 h-4 text-amber-400" />
                      <div>
                        <p className="font-black">{myActivePassengerRide.driverName}</p>
                        <p className="text-[10px] opacity-65 font-mono-tabular">
                          #{myActivePassengerRide.driverNationalId}
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-amber-400">
                      {isEn ? 'Assigned Captain' : 'الكابتن المعيّن'}
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-xs opacity-75">
                    <Clock className="w-4 h-4 animate-spin text-amber-400" />
                    <span>{t.statusPending}...</span>
                  </div>
                )}

                {(myActivePassengerRide.status === 'pending' ||
                  myActivePassengerRide.status === 'accepted') && (
                  <button
                    type="button"
                    disabled={busyId === myActivePassengerRide.id}
                    onClick={() => handleCancel(myActivePassengerRide.id)}
                    className="w-full min-h-[44px] rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-400 text-xs font-extrabold flex items-center justify-center gap-1.5"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>{busyId === myActivePassengerRide.id ? '...' : t.cancelRide}</span>
                  </button>
                )}
              </div>
            ) : (
              <form
                onSubmit={handleRequestSubmit}
                className={`p-4 rounded-2xl border space-y-3 ${
                  isDark ? 'bg-[#111827] border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                }`}
              >
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center">
                    <Navigation className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-xs font-black">{t.passengerMode}</h3>
                    <p className="text-[10px] opacity-60">
                      {isEn ? 'Automatic bank payment on drop-off' : 'دفع آلي عبر البنك عند الوصول'}
                    </p>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold opacity-70 block mb-1">
                    {t.pickupLabel}
                  </label>
                  <input
                    type="text"
                    required
                    value={pickup}
                    onChange={(e) => setPickup(e.target.value)}
                    placeholder={isEn ? 'e.g., Central Hospital' : 'مثلاً: أمام المستشفى المركزي'}
                    className={`w-full min-h-[42px] px-3 rounded-xl border text-xs ${
                      isDark ? 'bg-[#090D16] border-slate-800 text-white' : 'bg-slate-50 border-slate-200'
                    }`}
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold opacity-70 block mb-1">
                    {t.destinationLabel}
                  </label>
                  <input
                    type="text"
                    required
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    placeholder={isEn ? 'e.g., Car Dealership' : 'مثلاً: معرض السيارات'}
                    className={`w-full min-h-[42px] px-3 rounded-xl border text-xs ${
                      isDark ? 'bg-[#090D16] border-slate-800 text-white' : 'bg-slate-50 border-slate-200'
                    }`}
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold opacity-70 block mb-1">
                    {t.suggestedPriceLabel}
                  </label>
                  <div className="flex gap-1.5 mb-2">
                    {['100', '200', '350', '500'].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setPriceInput(amt)}
                        className={`flex-1 min-h-[36px] rounded-xl text-[11px] font-mono-tabular font-bold border ${
                          priceInput === amt
                            ? 'bg-amber-400 border-amber-400 text-slate-950'
                            : isDark
                            ? 'bg-[#090D16] border-slate-800 text-slate-300'
                            : 'bg-slate-100 border-slate-200 text-slate-700'
                        }`}
                      >
                        ${amt}
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    min={0}
                    value={priceInput}
                    onChange={(e) => setPriceInput(e.target.value)}
                    className={`w-full min-h-[42px] px-3 rounded-xl border text-xs font-mono-tabular ${
                      isDark ? 'bg-[#090D16] border-slate-800 text-white' : 'bg-slate-50 border-slate-200'
                    }`}
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold opacity-70 block mb-1">
                    {t.notesLabel}
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={isEn ? 'Clothes color, landmark...' : 'لون الملابس أو علامة مميزة...'}
                    className={`w-full min-h-[40px] px-3 rounded-xl border text-xs ${
                      isDark ? 'bg-[#090D16] border-slate-800 text-white' : 'bg-slate-50 border-slate-200'
                    }`}
                  />
                </div>

                <button
                  type="submit"
                  disabled={busyId === 'create'}
                  className="w-full min-h-[46px] rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black shadow-lg"
                >
                  {busyId === 'create' ? '...' : t.requestBtn}
                </button>
              </form>
            )}
          </>
        )}

        {activeTab === 'history' &&
          (historyRides.length === 0 ? (
            <div
              className={`p-8 rounded-2xl border text-center space-y-2 ${
                isDark ? 'bg-[#111827]/70 border-slate-800' : 'bg-white border-slate-200'
              }`}
            >
              <History className="w-8 h-8 mx-auto opacity-30" />
              <p className="text-xs font-bold opacity-60">{t.emptyHistory}</p>
            </div>
          ) : (
            historyRides.map((ride) => {
              const st = getStatusLabel(ride.status);
              return (
                <div
                  key={ride.id}
                  className={`p-3.5 rounded-2xl border space-y-1.5 ${
                    isDark ? 'bg-[#111827] border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${st.cls}`}>
                      {st.label}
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
                      {ride.driverName
                        ? isEn
                          ? `Captain: ${ride.driverName}`
                          : `الكابتن: ${ride.driverName}`
                        : isEn
                        ? 'Passenger trip'
                        : 'رحلة راكب'}
                    </span>
                    <span className="font-mono-tabular">{formatDateTime(ride.updatedAt)}</span>
                  </div>
                </div>
              );
            })
          ))}
      </div>
    </div>
  );
};

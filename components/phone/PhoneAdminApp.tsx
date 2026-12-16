import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  Building2,
  CandlestickChart,
  CarTaxiFront,
  CheckCircle2,
  Crown,
  History,
  KeyRound,
  Landmark,
  LayoutDashboard,
  Lock,
  MapPin,
  Menu,
  Radio,
  RefreshCw,
  Save,
  Search,
  Settings2,
  Shield,
  ShieldCheck,
  Skull,
  Sparkles,
  Users,
  Wallet,
  X,
  ZapOff,
} from 'lucide-react';
import { Citizen, PhoneLanguage, PhoneThemeMode } from '../../types/mdt';
import { formatCurrency, getCitizenFullName } from '../../utils/mdtHelpers';
import { AdminPanelView, AdminPanelViewProps, AdminSubTab } from '../AdminPanelView';
import { AdminCitizensSection } from './AdminCitizensSection';
import { AvatarBadge } from './AvatarBadge';
import { CityLogo } from '../CityLogo';

type AdminConsoleSection = 'overview' | 'citizens' | 'citizen_pins' | AdminSubTab;

interface PhoneAdminAppProps extends Omit<AdminPanelViewProps, 'controlledSubTab' | 'onSubTabChange' | 'hideHeaderAndTabs'> {
  adminName: string;
  adminUsername: string;
  theme?: PhoneThemeMode;
  language?: PhoneLanguage;
  onBack: () => void;
}

interface SidebarGroup {
  title: string;
  items: {
    id: AdminConsoleSection;
    label: string;
    icon: React.ReactNode;
    badge?: number | string;
    badgeTone?: 'indigo' | 'emerald' | 'rose' | 'amber';
  }[];
}

export const PhoneAdminApp: React.FC<PhoneAdminAppProps> = ({
  adminName,
  adminUsername,
  theme = 'dark',
  language = 'ar',
  onBack,
  ...adminProps
}) => {
  const [activeSection, setActiveSection] = useState<AdminConsoleSection>('overview');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  // Dedicated Citizen PIN Management State
  const [pinSearch, setPinSearch] = useState('');
  const [pinFilter, setPinFilter] = useState<'all' | 'has_pin' | 'no_pin'>('all');
  const [draftPins, setDraftPins] = useState<Record<string, string>>({});
  const [pinFeedback, setPinFeedback] = useState<{
    citizenId: string;
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const isLight = theme === 'light';

  const stats = useMemo(() => {
    const totalCitizens = adminProps.citizens.length;
    const pinsConfigured = adminProps.citizens.filter((c) => /^\d{4}$/.test(c.phonePin ?? '')).length;
    const activeAccounts = adminProps.accounts.filter((a) => a.agency !== 'admin' && a.active).length;
    const totalTreasury = adminProps.citizens.reduce((sum, c) => sum + (c.balance ?? 0), 0);
    const liveStreams = adminProps.tikbookLiveStreams.filter((s) => s.status === 'live').length;
    return {
      totalCitizens,
      pinsConfigured,
      pinsUnset: totalCitizens - pinsConfigured,
      activeAccounts,
      totalTreasury,
      liveStreams,
      gangsCount: adminProps.gangs.length,
      supervisorsCount: adminProps.gangSupervisors.filter((s) => s.active).length,
    };
  }, [
    adminProps.citizens,
    adminProps.accounts,
    adminProps.tikbookLiveStreams,
    adminProps.gangs.length,
    adminProps.gangSupervisors,
  ]);

  const sidebarGroups: SidebarGroup[] = useMemo(
    () => [
      {
        title: language === 'en' ? 'Command Hub' : 'القيادة والوصول السريع',
        items: [
          {
            id: 'overview',
            label: language === 'en' ? 'Overview' : 'نظرة عامة',
            icon: <LayoutDashboard className="w-4 h-4" />,
          },
          {
            id: 'citizen_pins',
            label: language === 'en' ? 'Citizen PINs' : 'إدارة رموز PIN للمواطنين',
            icon: <Lock className="w-4 h-4" />,
            badge: stats.pinsUnset > 0 ? stats.pinsUnset : stats.pinsConfigured,
            badgeTone: stats.pinsUnset > 0 ? 'amber' : 'emerald',
          },
        ],
      },
      {
        title: language === 'en' ? 'Citizens & Accounts' : 'المواطنون والحسابات',
        items: [
          {
            id: 'citizens',
            label: language === 'en' ? 'Citizens' : 'المواطنون',
            icon: <Users className="w-4 h-4" />,
            badge: stats.totalCitizens,
            badgeTone: 'indigo',
          },
          {
            id: 'depts_citizens',
            label: 'الأقسام الشرطية والمواطنون',
            icon: <Building2 className="w-4 h-4" />,
          },
          {
            id: 'accounts',
            label: 'حسابات القطاعات',
            icon: <Users className="w-4 h-4" />,
            badge: stats.activeAccounts,
            badgeTone: 'indigo',
          },
          {
            id: 'police_ranks',
            label: 'رتب الشرطة',
            icon: <Shield className="w-4 h-4" />,
          },
          {
            id: 'health_ranks',
            label: 'رتب الصحة',
            icon: <ShieldCheck className="w-4 h-4" />,
          },
          {
            id: 'judge_ranks',
            label: 'رتب القضاء والصلاحيات',
            icon: <Crown className="w-4 h-4" />,
          },
        ],
      },
      {
        title: language === 'en' ? 'Economy & Finance' : 'البنك والمالية',
        items: [
          {
            id: 'bank_admin',
            label: 'البنك والرواتب والهواتف',
            icon: <Landmark className="w-4 h-4" />,
          },
          {
            id: 'entity_accounts',
            label: 'الحسابات المالية للكيانات',
            icon: <Wallet className="w-4 h-4" />,
          },
          {
            id: 'investments_admin',
            label: language === 'en' ? 'Crypto Market' : 'إدارة سوق الاستثمار',
            icon: <CandlestickChart className="w-4 h-4" />,
            badge: adminProps.cryptoSettings.tradingEnabled ? 'مفتوح' : 'متوقف',
            badgeTone: adminProps.cryptoSettings.tradingEnabled ? 'emerald' : 'rose',
          },
        ],
      },
      {
        title: language === 'en' ? 'Gangs & Map' : 'العصابات والخريطة',
        items: [
          {
            id: 'gangs_turf',
            label: 'إدارة العصابات والنفوذ',
            icon: <Skull className="w-4 h-4" />,
            badge: stats.gangsCount,
            badgeTone: 'rose',
          },
          {
            id: 'gang_supervisors',
            label: 'مسؤولو العصابات',
            icon: <ShieldCheck className="w-4 h-4" />,
            badge: stats.supervisorsCount,
            badgeTone: 'amber',
          },
          {
            id: 'city_map',
            label: 'خريطة المدينة والمعالم',
            icon: <MapPin className="w-4 h-4" />,
            badge: adminProps.mapPins.length,
            badgeTone: 'indigo',
          },
          {
            id: 'hacker_sites',
            label: 'مواقع الهكر والـ IP',
            icon: <Skull className="w-4 h-4" />,
            badge: adminProps.settings.phonesHacked ? 'نشط' : undefined,
            badgeTone: 'emerald',
          },
        ],
      },
      {
        title: language === 'en' ? 'City & Social' : 'المدينة والرقابة',
        items: [
          {
            id: 'provinces',
            label: 'المحافظات',
            icon: <MapPin className="w-4 h-4" />,
          },
          {
            id: 'jobs',
            label: language === 'en' ? 'Jobs & Entities' : 'الوظائف والجهات والتوظيف',
            icon: <Briefcase className="w-4 h-4" />,
            badge:
              adminProps.jobs.filter((j) => j.isOpen !== false).length > 0
                ? adminProps.jobs.filter((j) => j.isOpen !== false).length
                : undefined,
            badgeTone: 'emerald',
          },
          {
            id: 'taxi_drivers',
            label: language === 'en' ? 'Taxi Driver Requests' : 'طلبات سائقي التاكسي',
            icon: <CarTaxiFront className="w-4 h-4" />,
            badge: (() => {
              const cnt = (adminProps.taxiDriverApplications ?? []).filter(
                (a) => a.status === 'pending'
              ).length;
              return cnt > 0 ? cnt : undefined;
            })(),
            badgeTone: 'amber',
          },
          {
            id: 'social_verify',
            label: 'توثيق تغريدة وتيك بوك',
            icon: <BadgeCheck className="w-4 h-4" />,
          },
          {
            id: 'tikbook_live',
            label: 'بثوث تيك بوك والرقابة',
            icon: <Radio className="w-4 h-4" />,
            badge: stats.liveStreams > 0 ? stats.liveStreams : undefined,
            badgeTone: 'rose',
          },
          {
            id: 'settings',
            label: 'إعدادات المدينة والنسخ',
            icon: <Settings2 className="w-4 h-4" />,
          },
          {
            id: 'logs',
            label: 'سجل العمليات الكامل',
            icon: <History className="w-4 h-4" />,
            badge: adminProps.logs.length,
            badgeTone: 'indigo',
          },
        ],
      },
    ],
    [
      language,
      stats,
      adminProps.mapPins.length,
      adminProps.logs.length,
      adminProps.cryptoSettings.tradingEnabled,
      adminProps.jobs,
      adminProps.taxiDriverApplications,
      adminProps.settings.phonesHacked,
    ]
  );

  const filteredPinCitizens = useMemo(() => {
    const q = pinSearch.trim().toLowerCase();
    return adminProps.citizens
      .filter((c) => {
        const hasPin = /^\d{4}$/.test(c.phonePin ?? '');
        if (pinFilter === 'has_pin' && !hasPin) return false;
        if (pinFilter === 'no_pin' && hasPin) return false;
        if (!q) return true;
        const fullName = getCitizenFullName(c).toLowerCase();
        return fullName.includes(q) || c.nationalId.toLowerCase().includes(q);
      })
      .sort((a, b) => a.nationalId.localeCompare(b.nationalId));
  }, [adminProps.citizens, pinSearch, pinFilter]);

  const handleSelectSection = (id: AdminConsoleSection) => {
    setActiveSection(id);
    setMobileDrawerOpen(false);
  };

  const handleSaveCitizenPin = (citizen: Citizen) => {
    const raw = (draftPins[citizen.id] ?? citizen.phonePin ?? '').trim();
    if (!/^\d{4}$/.test(raw)) {
      setPinFeedback({
        citizenId: citizen.id,
        type: 'error',
        text: 'يجب أن يتكون رمز القفل (PIN) من 4 أرقام صحيحة من 0 إلى 9.',
      });
      return;
    }
    const err = adminProps.onAdminUpdateCitizenPin(citizen.id, raw);
    if (err) {
      setPinFeedback({
        citizenId: citizen.id,
        type: 'error',
        text: err,
      });
      return;
    }
    setDraftPins((prev) => {
      const next = { ...prev };
      delete next[citizen.id];
      return next;
    });
    setPinFeedback({
      citizenId: citizen.id,
      type: 'success',
      text: `تم تحديث رمز PIN للمواطن ${getCitizenFullName(citizen)} إلى ${raw} وحفظه في القاعدة.`,
    });
  };

  const generateRandomPinFor = (citizenId: string) => {
    const randomPin = String(Math.floor(1000 + Math.random() * 9000));
    setDraftPins((prev) => ({ ...prev, [citizenId]: randomPin }));
    setPinFeedback(null);
  };

  const activeSectionLabel =
    sidebarGroups.flatMap((g) => g.items).find((i) => i.id === activeSection)?.label ??
    'لوحة الإدارة';

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      <div
        className={`p-4 border-b flex items-center gap-3 shrink-0 ${
          isLight ? 'border-slate-200' : 'border-white/10'
        }`}
      >
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-600 to-amber-500 p-[1.5px] shadow-md shrink-0">
          <div
            className={`w-full h-full rounded-[14px] flex items-center justify-center overflow-hidden ${
              isLight ? 'bg-white' : 'bg-[#0B0F19]'
            }`}
          >
            <CityLogo
              logoUrl={adminProps.settings.cityLogoUrl}
              cityName={adminProps.settings.cityName}
              size={30}
              fallbackVariant="mdt"
              roundedClass="rounded-lg"
            />
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <p className={`text-xs font-black truncate ${isLight ? 'text-slate-900' : 'text-white'}`}>
            {adminProps.settings.cityName || 'المدينة الذكية'}
          </p>
          <p
            className={`text-[11px] font-semibold truncate ${
              isLight ? 'text-indigo-600' : 'text-indigo-300'
            }`}
          >
            تطبيق الإدارة المستقل
          </p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
        {sidebarGroups.map((group) => (
          <div key={group.title} className="space-y-1">
            <p
              className={`px-2.5 text-[10px] font-extrabold uppercase tracking-wider ${
                isLight ? 'text-slate-500' : 'text-slate-400'
              }`}
            >
              {group.title}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const isActive = activeSection === item.id;
                const badgeClass = isLight
                  ? item.badgeTone === 'emerald'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : item.badgeTone === 'rose'
                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                      : item.badgeTone === 'amber'
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                  : item.badgeTone === 'emerald'
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                    : item.badgeTone === 'rose'
                      ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                      : item.badgeTone === 'amber'
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                        : 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30';

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectSection(item.id)}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between gap-2 transition-all ${
                      isActive
                        ? 'bg-gradient-to-l from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/20'
                        : isLight
                          ? 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                          : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={
                          isActive
                            ? 'text-white'
                            : isLight
                              ? 'text-slate-500'
                              : 'text-slate-400'
                        }
                      >
                        {item.icon}
                      </span>
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span
                        className={`px-1.5 py-0.5 rounded-md border text-[10px] font-mono-tabular font-bold shrink-0 ${
                          isActive ? 'bg-white/20 text-white border-white/25' : badgeClass
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div
        className={`p-3 border-t shrink-0 ${
          isLight ? 'border-slate-200' : 'border-white/10'
        }`}
      >
        <button
          type="button"
          onClick={onBack}
          className={`w-full py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-colors ${
            isLight
              ? 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-800'
              : 'bg-white/[0.07] hover:bg-white/[0.14] border-white/10 text-slate-200'
          }`}
        >
          <ArrowRight className="w-4 h-4" />
          <span>العودة إلى شاشة الهاتف</span>
        </button>
      </div>
    </div>
  );

  return (
    <div
      className={`flex-1 flex flex-col min-h-0 overflow-hidden ${
        isLight ? 'bg-[#F2F2F7] text-slate-900' : 'bg-[#070B14] text-white'
      }`}
      dir="rtl"
    >
      {/* Top Tablet Command Bar */}
      <header
        className={`h-14 px-3.5 sm:px-5 backdrop-blur-xl border-b flex items-center justify-between gap-3 shrink-0 ${
          isLight
            ? 'bg-white/90 border-slate-200 text-slate-900'
            : 'bg-[#0D1322]/95 border-white/10 text-white'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            className={`lg:hidden w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${
              isLight
                ? 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700'
                : 'bg-white/[0.07] hover:bg-white/[0.14] border-white/10 text-slate-200'
            }`}
            aria-label="القائمة"
          >
            <Menu className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onBack}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors shrink-0 ${
              isLight
                ? 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-800'
                : 'bg-white/[0.07] hover:bg-white/[0.14] border-white/10 text-slate-200'
            }`}
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">الهاتف</span>
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-extrabold shrink-0 ${
                  isLight
                    ? 'bg-amber-50 border-amber-200 text-amber-700'
                    : 'bg-amber-500/15 border-amber-400/30 text-amber-300'
                }`}
              >
                <Crown className="w-3 h-3" />
                ADMIN
              </span>
              <h1
                className={`text-sm sm:text-base font-extrabold truncate ${
                  isLight ? 'text-slate-900' : 'text-white'
                }`}
              >
                {activeSectionLabel}
              </h1>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="hidden sm:flex flex-col items-end">
            <span
              className={`text-xs font-bold leading-tight ${
                isLight ? 'text-slate-900' : 'text-white'
              }`}
            >
              {adminName}
            </span>
            <span className="text-[10px] font-mono-tabular text-slate-400 leading-tight">
              @{adminUsername}
            </span>
          </div>
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-xs font-black text-white shadow">
            {adminName.trim().slice(0, 1) || 'A'}
          </div>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {/* Desktop Sidebar */}
        <aside
          className={`hidden lg:flex w-64 xl:w-72 shrink-0 flex-col border-l overflow-hidden ${
            isLight ? 'bg-white border-slate-200' : 'bg-[#0B101D] border-white/10'
          }`}
        >
          {renderSidebarContent()}
        </aside>

        {/* Mobile Slide-Over Sidebar Drawer */}
        {mobileDrawerOpen && (
          <div
            className="lg:hidden fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex"
            onClick={() => setMobileDrawerOpen(false)}
          >
            <div
              className={`w-72 max-w-[85vw] h-full border-l flex flex-col shadow-2xl relative ${
                isLight
                  ? 'bg-white border-slate-200 text-slate-900'
                  : 'bg-[#0B101D] border-white/15 text-white'
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className={`absolute top-3 left-3 w-8 h-8 rounded-xl flex items-center justify-center z-10 ${
                  isLight ? 'bg-slate-100 text-slate-700' : 'bg-white/10 text-slate-200'
                }`}
                aria-label="إغلاق القائمة"
              >
                <X className="w-4 h-4" />
              </button>
              {renderSidebarContent()}
            </div>
          </div>
        )}

        {/* Active Scrollable Content Area */}
        <main
          className={`flex-1 min-w-0 min-h-0 overflow-y-auto p-4 sm:p-6 ${
            isLight ? 'bg-[#F2F2F7]' : 'bg-[#070B14]'
          }`}
        >
          {/* Persistent Phone Hacking Status Bar when Active */}
          {adminProps.settings.phonesHacked && adminProps.onTogglePhonesHacked && (
            <div className="max-w-6xl mx-auto mb-5 rounded-2xl border border-emerald-500/45 bg-[#041408] p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg shadow-emerald-950/30">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center shrink-0">
                  <Skull className="w-5 h-5 text-emerald-400" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-black text-emerald-300">
                    حدث تهكير الهواتف مفعّل الآن (انقطاع الكهرباء والشبكة)
                  </p>
                  <p className="text-[11px] text-emerald-200/80">
                    جميع هواتف المواطنين تعرض شاشة التهكير بعد إدخال الـ PIN، بينما حساب الأدمن مستثنى بالكامل.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => adminProps.onTogglePhonesHacked?.(false)}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5 shrink-0 shadow transition-colors"
              >
                <ZapOff className="w-4 h-4" />
                <span>إلغاء التهكير وإيقافه</span>
              </button>
            </div>
          )}

          {activeSection === 'overview' && (
            <div className="space-y-6 max-w-6xl mx-auto">
              {/* Hero Summary Banner */}
              <div
                className={`rounded-2xl border p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                  isLight
                    ? 'bg-gradient-to-l from-indigo-50 via-white to-slate-50 border-indigo-200 shadow-sm'
                    : 'bg-gradient-to-l from-indigo-950/90 via-[#111827] to-[#0D1322] border-indigo-500/30 shadow-xl'
                }`}
              >
                <div className="space-y-1.5">
                  <div
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-bold ${
                      isLight
                        ? 'bg-indigo-100 border-indigo-200 text-indigo-800'
                        : 'bg-indigo-500/20 border-indigo-400/30 text-indigo-200'
                    }`}
                  >
                    <Sparkles className={`w-3.5 h-3.5 ${isLight ? 'text-amber-500' : 'text-amber-300'}`} />
                    <span>نظام الإدارة المستقل • خارج جهاز MDT</span>
                  </div>
                  <h2
                    className={`text-xl sm:text-2xl font-black ${
                      isLight ? 'text-slate-900' : 'text-white'
                    }`}
                  >
                    مرحباً، {adminName}
                  </h2>
                  <p
                    className={`text-xs sm:text-sm max-w-2xl leading-relaxed ${
                      isLight ? 'text-slate-600' : 'text-slate-300'
                    }`}
                  >
                    كافة صلاحيات المدينة، الأرصدة المالية، الهويات، رموز القفل (PIN)، العصابات والخريطة، والرقابة متاحة هنا بشكل معزول وآمن.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  {adminProps.onTogglePhonesHacked && (
                    <button
                      type="button"
                      onClick={() =>
                        adminProps.onTogglePhonesHacked?.(!adminProps.settings.phonesHacked)
                      }
                      className={`px-4 py-2.5 rounded-xl text-xs font-black flex items-center gap-1.5 shadow transition-colors ${
                        adminProps.settings.phonesHacked
                          ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                          : 'bg-rose-600 hover:bg-rose-500 text-white'
                      }`}
                    >
                      <Skull className="w-4 h-4" />
                      <span>
                        {adminProps.settings.phonesHacked ? 'إلغاء التهكير' : 'تهكير الهواتف'}
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleSelectSection('citizens')}
                    className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 shadow transition-colors"
                  >
                    <Users className="w-4 h-4" />
                    <span>المواطنون</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectSection('citizen_pins')}
                    className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow transition-colors"
                  >
                    <Lock className="w-4 h-4" />
                    <span>إدارة رموز PIN</span>
                  </button>
                </div>
              </div>

              {/* KPI Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
                <div
                  className={`p-4 rounded-2xl border space-y-1.5 ${
                    isLight
                      ? 'bg-white border-slate-200 shadow-sm'
                      : 'bg-[#111827] border-slate-800'
                  }`}
                >
                  <p className={`text-xs font-semibold ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                    إجمالي المواطنين
                  </p>
                  <p
                    className={`text-2xl font-mono-tabular font-black ${
                      isLight ? 'text-slate-900' : 'text-white'
                    }`}
                  >
                    {stats.totalCitizens}
                  </p>
                  <p className={`text-[11px] ${isLight ? 'text-indigo-600' : 'text-indigo-300'}`}>
                    {stats.pinsConfigured} لديهم رمز PIN مفعّل
                  </p>
                </div>

                <div
                  className={`p-4 rounded-2xl border space-y-1.5 ${
                    isLight
                      ? 'bg-white border-slate-200 shadow-sm'
                      : 'bg-[#111827] border-slate-800'
                  }`}
                >
                  <p className={`text-xs font-semibold ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                    السيولة المصرفية
                  </p>
                  <p
                    className={`text-2xl font-mono-tabular font-black ${
                      isLight ? 'text-emerald-600' : 'text-emerald-400'
                    }`}
                  >
                    {formatCurrency(stats.totalTreasury)}
                  </p>
                  <p className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                    مجموع أرصدة المواطنين
                  </p>
                </div>

                <div
                  className={`p-4 rounded-2xl border space-y-1.5 ${
                    isLight
                      ? 'bg-white border-slate-200 shadow-sm'
                      : 'bg-[#111827] border-slate-800'
                  }`}
                >
                  <p className={`text-xs font-semibold ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                    حسابات القطاعات
                  </p>
                  <p
                    className={`text-2xl font-mono-tabular font-black ${
                      isLight ? 'text-sky-600' : 'text-sky-400'
                    }`}
                  >
                    {stats.activeAccounts}
                  </p>
                  <p className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                    الشرطة • الصحة • القضاء
                  </p>
                </div>

                <div
                  className={`p-4 rounded-2xl border space-y-1.5 ${
                    isLight
                      ? 'bg-white border-slate-200 shadow-sm'
                      : 'bg-[#111827] border-slate-800'
                  }`}
                >
                  <p className={`text-xs font-semibold ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                    العصابات والبثوث
                  </p>
                  <p
                    className={`text-2xl font-mono-tabular font-black ${
                      isLight ? 'text-rose-600' : 'text-rose-400'
                    }`}
                  >
                    {stats.gangsCount}
                  </p>
                  <p className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                    {stats.liveStreams} بث مباشر نشط الآن
                  </p>
                </div>
              </div>

              {/* Quick Launch Cards */}
              <div>
                <h3
                  className={`text-sm font-extrabold mb-3 ${
                    isLight ? 'text-slate-800' : 'text-slate-200'
                  }`}
                >
                  أقسام الإدارة السريعة
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {(
                    [
                      {
                        id: 'citizens',
                        title: 'المواطنون',
                        desc: 'إضافة وتعديل وحذف المواطنين، السجن والإفراج، ونسخ بيانات أي مواطن بضغطة زر.',
                        icon: <Users className={`w-5 h-5 ${isLight ? 'text-indigo-600' : 'text-indigo-400'}`} />,
                        accent: isLight
                          ? 'border-indigo-200 hover:border-indigo-400'
                          : 'border-indigo-500/30 hover:border-indigo-400/60',
                      },
                      {
                        id: 'citizen_pins',
                        title: 'إدارة رموز القفل (PIN)',
                        desc: 'عرض وتعديل وتوليد رمز القفل الرباعي لأي مواطن بالاسم أو الرقم الوطني.',
                        icon: <Lock className={`w-5 h-5 ${isLight ? 'text-amber-600' : 'text-amber-400'}`} />,
                        accent: isLight
                          ? 'border-amber-200 hover:border-amber-400'
                          : 'border-amber-500/30 hover:border-amber-400/60',
                      },
                      {
                        id: 'bank_admin',
                        title: 'البنك المركزي والرواتب',
                        desc: 'تعديل الأرصدة، صرف الرواتب الجماعية، وإعادة تعيين كلمات مرور الهواتف.',
                        icon: <Landmark className={`w-5 h-5 ${isLight ? 'text-emerald-600' : 'text-emerald-400'}`} />,
                        accent: isLight
                          ? 'border-emerald-200 hover:border-emerald-400'
                          : 'border-emerald-500/25 hover:border-emerald-400/50',
                      },
                      {
                        id: 'accounts',
                        title: 'حسابات القطاعات الحكومية',
                        desc: 'إنشاء وتعديل صلاحيات منسوبي الشرطة والصحة والقضاء وربطهم بهوياتهم.',
                        icon: <Users className={`w-5 h-5 ${isLight ? 'text-sky-600' : 'text-sky-400'}`} />,
                        accent: isLight
                          ? 'border-sky-200 hover:border-sky-400'
                          : 'border-sky-500/25 hover:border-sky-400/50',
                      },
                      {
                        id: 'gangs_turf',
                        title: 'العصابات ومناطق النفوذ',
                        desc: 'إدارة العصابات، الأعضاء، الرتب، وخريطة السيطرة والمناطق.',
                        icon: <Skull className={`w-5 h-5 ${isLight ? 'text-purple-600' : 'text-purple-400'}`} />,
                        accent: isLight
                          ? 'border-purple-200 hover:border-purple-400'
                          : 'border-purple-500/25 hover:border-purple-400/50',
                      },
                      {
                        id: 'city_map',
                        title: 'خريطة المدينة والمعالم',
                        desc: 'تحديث رابط الخريطة وإضافة وتعديل دبابيس ومعالم المدينة.',
                        icon: <MapPin className={`w-5 h-5 ${isLight ? 'text-indigo-600' : 'text-indigo-400'}`} />,
                        accent: isLight
                          ? 'border-indigo-200 hover:border-indigo-400'
                          : 'border-indigo-500/25 hover:border-indigo-400/50',
                      },
                      {
                        id: 'hacker_sites',
                        title: 'مواقع الهكر على الخريطة (IP)',
                        desc: 'تعيين أوكار الهكر وعناوين الـ IP وبيانات الدخول السرية وملاحظات المداهمة.',
                        icon: <Skull className={`w-5 h-5 ${isLight ? 'text-emerald-600' : 'text-emerald-400'}`} />,
                        accent: isLight
                          ? 'border-emerald-200 hover:border-emerald-400'
                          : 'border-emerald-500/30 hover:border-emerald-400/60',
                      },
                      {
                        id: 'tikbook_live',
                        title: 'رقابة وبثوث تيك بوك',
                        desc: 'متابعة البثوث المباشرة، إيقاف البثوث المخالفة، وحظر الحسابات.',
                        icon: <Radio className={`w-5 h-5 ${isLight ? 'text-rose-600' : 'text-rose-400'}`} />,
                        accent: isLight
                          ? 'border-rose-200 hover:border-rose-400'
                          : 'border-rose-500/25 hover:border-rose-400/50',
                      },
                      {
                        id: 'investments_admin',
                        title: 'إدارة سوق الاستثمار والعملات',
                        desc: 'التحكم بأسعار العملات، موجات الصعود والانهيار، الضرائب، وأخبار السوق.',
                        icon: <CandlestickChart className={`w-5 h-5 ${isLight ? 'text-emerald-600' : 'text-emerald-400'}`} />,
                        accent: isLight
                          ? 'border-emerald-200 hover:border-emerald-400'
                          : 'border-emerald-500/30 hover:border-emerald-400/60',
                      },
                      {
                        id: 'taxi_drivers',
                        title: 'طلبات سائقي التاكسي',
                        desc: 'مراجعة طلبات الانضمام لسائقي التاكسي، الموافقة، الرفض، أو سحب الصلاحية.',
                        icon: <CarTaxiFront className={`w-5 h-5 ${isLight ? 'text-amber-600' : 'text-amber-400'}`} />,
                        accent: isLight
                          ? 'border-amber-200 hover:border-amber-400'
                          : 'border-amber-500/30 hover:border-amber-400/60',
                      },
                    ] as const
                  ).map((card) => (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => handleSelectSection(card.id)}
                      className={`text-right p-4 rounded-2xl border transition-all space-y-2 ${card.accent} ${
                        isLight
                          ? 'bg-white hover:bg-slate-50 shadow-sm'
                          : 'bg-[#111827] hover:bg-[#151D30]'
                      }`}
                    >
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                          isLight ? 'bg-slate-100' : 'bg-white/[0.05]'
                        }`}
                      >
                        {card.icon}
                      </div>
                      <div>
                        <p
                          className={`text-sm font-extrabold ${
                            isLight ? 'text-slate-900' : 'text-white'
                          }`}
                        >
                          {card.title}
                        </p>
                        <p
                          className={`text-xs mt-1 leading-relaxed ${
                            isLight ? 'text-slate-500' : 'text-slate-400'
                          }`}
                        >
                          {card.desc}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Dedicated Citizen PIN Manager Section */}
          {activeSection === 'citizen_pins' && (
            <div className="space-y-5 max-w-6xl mx-auto">
              <div
                className={`rounded-2xl border p-4 sm:p-6 space-y-4 ${
                  isLight ? 'bg-white border-slate-200 shadow-sm' : 'bg-[#111827] border-slate-800'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2
                      className={`text-base sm:text-lg font-black flex items-center gap-2 ${
                        isLight ? 'text-slate-900' : 'text-white'
                      }`}
                    >
                      <KeyRound
                        className={`w-5 h-5 ${isLight ? 'text-amber-600' : 'text-amber-400'}`}
                      />
                      <span>إدارة رموز قفل الهواتف (Citizen PIN)</span>
                    </h2>
                    <p className={`text-xs mt-1 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                      ابحث بالاسم أو الرقم الوطني للاطلاع على الرمز الرباعي الحالي وتعديله أو توليده مباشرة وحفظه في Firestore.
                    </p>
                  </div>

                  <div
                    className={`flex items-center gap-1.5 p-1 rounded-xl border shrink-0 ${
                      isLight
                        ? 'bg-slate-100 border-slate-200'
                        : 'bg-[#0B0F19] border-slate-800'
                    }`}
                  >
                    {(
                      [
                        { id: 'all', label: `الكل (${stats.totalCitizens})` },
                        { id: 'has_pin', label: `مُعيّن (${stats.pinsConfigured})` },
                        { id: 'no_pin', label: `غير مُعيّن (${stats.pinsUnset})` },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setPinFilter(f.id)}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                          pinFilter === f.id
                            ? 'bg-indigo-600 text-white'
                            : isLight
                              ? 'text-slate-600 hover:text-slate-900'
                              : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Search Input */}
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={pinSearch}
                    onChange={(e) => setPinSearch(e.target.value)}
                    placeholder="ابحث باسم المواطن أو الرقم الوطني الموحد (6 أرقام)..."
                    className={`w-full pr-10 pl-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:border-indigo-500 ${
                      isLight
                        ? 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400'
                        : 'bg-[#0B0F19] border-slate-700 text-white placeholder:text-slate-500'
                    }`}
                  />
                </div>

                {pinFeedback && (
                  <div
                    className={`px-4 py-3 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 ${
                      pinFeedback.type === 'success'
                        ? isLight
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                          : 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                        : isLight
                          ? 'bg-rose-50 border-rose-200 text-rose-700'
                          : 'bg-rose-500/15 border-rose-500/35 text-rose-300'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      {pinFeedback.text}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPinFeedback(null)}
                      className="opacity-70 hover:opacity-100"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {/* Citizens PIN Table / Cards */}
                <div className="space-y-2.5">
                  {filteredPinCitizens.length === 0 ? (
                    <div
                      className={`py-10 text-center text-xs rounded-xl border ${
                        isLight
                          ? 'text-slate-500 bg-slate-50 border-slate-200'
                          : 'text-slate-400 bg-[#0B0F19] border-slate-800'
                      }`}
                    >
                      لا يوجد مواطنون مطابقون لنتيجة البحث الحالية.
                    </div>
                  ) : (
                    filteredPinCitizens.map((cit) => {
                      const currentPin = cit.phonePin?.trim() ?? '';
                      const hasValidPin = /^\d{4}$/.test(currentPin);
                      const draftValue = draftPins[cit.id] ?? currentPin;
                      const isDirty = draftPins[cit.id] !== undefined && draftPins[cit.id] !== currentPin;

                      return (
                        <div
                          key={cit.id}
                          className={`p-3.5 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-3 transition-colors ${
                            isLight
                              ? 'bg-slate-50 border-slate-200 hover:border-slate-300'
                              : 'bg-[#0B0F19] border-slate-800/90 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <AvatarBadge
                              avatarUrl={cit.avatarUrl}
                              name={getCitizenFullName(cit)}
                              sizeClass="w-10 h-10"
                              textClass="text-xs"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span
                                  className={`text-sm font-extrabold truncate ${
                                    isLight ? 'text-slate-900' : 'text-white'
                                  }`}
                                >
                                  {getCitizenFullName(cit)}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-md text-[11px] font-mono-tabular font-bold ${
                                    isLight
                                      ? 'bg-slate-200 text-sky-700'
                                      : 'bg-slate-800 text-sky-300'
                                  }`}
                                >
                                  #{cit.nationalId}
                                </span>
                                {hasValidPin ? (
                                  <span
                                    className={`px-2 py-0.5 rounded-md border text-[11px] font-mono-tabular font-bold ${
                                      isLight
                                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                        : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                                    }`}
                                  >
                                    PIN: {currentPin}
                                  </span>
                                ) : (
                                  <span
                                    className={`px-2 py-0.5 rounded-md border text-[11px] font-bold ${
                                      isLight
                                        ? 'bg-amber-50 border-amber-200 text-amber-700'
                                        : 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                                    }`}
                                  >
                                    غير مُعيّن
                                  </span>
                                )}
                              </div>
                              <p
                                className={`text-[11px] mt-0.5 ${
                                  isLight ? 'text-slate-500' : 'text-slate-400'
                                }`}
                              >
                                {cit.province} • الرصيد: {formatCurrency(cit.balance ?? 0)}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0 flex-wrap sm:flex-nowrap">
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={4}
                              dir="ltr"
                              value={draftValue}
                              onChange={(e) => {
                                const cleaned = e.target.value.replace(/\D/g, '').slice(0, 4);
                                setDraftPins((prev) => ({ ...prev, [cit.id]: cleaned }));
                              }}
                              placeholder="0000"
                              className={`w-28 px-3 py-2 rounded-xl border text-sm font-mono-tabular font-bold text-center tracking-[0.35em] focus:outline-none focus:border-amber-400 ${
                                isLight
                                  ? 'bg-white border-slate-300 text-slate-900'
                                  : 'bg-[#111827] border-slate-700 text-white'
                              }`}
                            />

                            <button
                              type="button"
                              onClick={() => generateRandomPinFor(cit.id)}
                              className={`px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                                isLight
                                  ? 'bg-white hover:bg-slate-100 border-slate-300 text-slate-700'
                                  : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
                              }`}
                              title="توليد رمز عشوائي"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              <span>توليد</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleSaveCitizenPin(cit)}
                              disabled={!/^\d{4}$/.test(draftValue)}
                              className={`px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors ${
                                /^\d{4}$/.test(draftValue)
                                  ? isDirty
                                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow'
                                    : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                                  : isLight
                                    ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                              }`}
                            >
                              <Save className="w-3.5 h-3.5" />
                              <span>حفظ PIN</span>
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Dedicated Citizens CRUD & Copy Section */}
          {activeSection === 'citizens' && (
            <AdminCitizensSection
              cityName={adminProps.settings.cityName}
              citizens={adminProps.citizens}
              provinces={adminProps.provinces}
              jobs={adminProps.jobs}
              isLight={isLight}
              onCreateCitizen={adminProps.onCreateCitizen}
              onUpdateCitizen={adminProps.onUpdateCitizen}
              onDeleteCitizen={adminProps.onDeleteCitizen}
              onOpenCitizen={adminProps.onOpenCitizen}
              onAdminUpdateCitizenPin={adminProps.onAdminUpdateCitizenPin}
              onSetCitizenJail={adminProps.onSetCitizenJail}
            />
          )}

          {/* Embedded AdminPanelView Sections (kept in dark scoped panel for guaranteed contrast) */}
          {activeSection !== 'overview' &&
            activeSection !== 'citizen_pins' &&
            activeSection !== 'citizens' && (
            <div
              className={
                isLight
                  ? 'dark max-w-7xl mx-auto rounded-2xl bg-[#0B0F19] text-slate-100 p-3 sm:p-5 border border-slate-200 shadow-sm'
                  : 'max-w-7xl mx-auto'
              }
            >
              <AdminPanelView
                {...adminProps}
                controlledSubTab={activeSection}
                onSubTabChange={(next) => setActiveSection(next)}
                hideHeaderAndTabs={true}
              />
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

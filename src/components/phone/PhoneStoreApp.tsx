import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  Clapperboard,
  Download,
  ExternalLink,
  Feather,
  IdCard,
  Landmark,
  MessageSquare,
  Search,
  Settings,
  Siren,
  Skull,
  Sparkles,
  Star,
  Store,
  X,
} from 'lucide-react';
import { InstallableAppId, PhoneAppId } from '../../types/mdt';
import { CityEmblem } from '../CityEmblem';

interface PhoneStoreAppProps {
  cityName: string;
  installedApps: InstallableAppId[];
  isAdminSession: boolean;
  onBack: () => void;
  onInstallApp: (appId: InstallableAppId) => void;
  onOpenPhoneApp: (appId: PhoneAppId) => void;
  onOpenMdtTablet: () => void;
}

type StoreCategory = 'all' | 'social' | 'gov' | 'services';

interface StoreAppItem {
  id: InstallableAppId | 'bank' | 'messages' | 'reports' | 'identity' | 'settings';
  installableId?: InstallableAppId;
  phoneAppId?: PhoneAppId;
  name: string;
  developer: string;
  category: Exclude<StoreCategory, 'all'>;
  categoryLabel: string;
  tagline: string;
  description: string;
  highlights: string[];
  rating: string;
  reviewsLabel: string;
  size: string;
  gradient: string;
  icon: React.ReactNode;
  builtIn?: boolean;
  featured?: boolean;
}

export const PhoneStoreApp: React.FC<PhoneStoreAppProps> = ({
  cityName,
  installedApps,
  isAdminSession,
  onBack,
  onInstallApp,
  onOpenPhoneApp,
  onOpenMdtTablet,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState<StoreCategory>('all');
  const [installingId, setInstallingId] = useState<InstallableAppId | null>(null);
  const [progress, setProgress] = useState(0);
  const [selectedApp, setSelectedApp] = useState<StoreAppItem | null>(null);

  useEffect(() => {
    if (!installingId) return;
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          const finishedId = installingId;
          setInstallingId(null);
          onInstallApp(finishedId);
          return 100;
        }
        return prev + 25;
      });
    }, 140);
    return () => clearInterval(interval);
  }, [installingId, onInstallApp]);

  const catalog: StoreAppItem[] = useMemo(
    () => [
      {
        id: 'tikbook',
        installableId: 'tikbook',
        phoneAppId: 'tikbook',
        name: 'التيك بوك',
        developer: 'TikBook Entertainment',
        category: 'social',
        categoryLabel: 'اجتماعي',
        tagline: 'مقاطع قصيرة وبثوث مباشرة بالهدايا',
        description:
          'منصة الفيديو والبث المباشر الأولى في المدينة: شاهد المقاطع بالسحب العمودي، افتح بثاً مباشراً تفاعلياً مع شات ودعم بالهدايا المرتبطة بالبنك.',
        highlights: [
          'مقاطع قصيرة عالية الوضوح مع التعليقات',
          'بثوث مباشرة تفاعلية 2D بشخصيات وخلفيات',
          'نظام هدايا مرتبط مباشرة بالرصيد البنكي',
        ],
        rating: '4.9',
        reviewsLabel: '2.4K',
        size: '46 MB',
        gradient: 'from-pink-600 via-rose-600 to-purple-700',
        icon: <Clapperboard className="w-7 h-7 text-white" />,
        featured: true,
      },
      {
        id: 'taghreeda',
        installableId: 'taghreeda',
        phoneAppId: 'taghreeda',
        name: 'تغريدة',
        developer: 'شبكة المدينة للتواصل',
        category: 'social',
        categoryLabel: 'اجتماعي',
        tagline: 'الأخبار العاجلة والتدوين اليومي',
        description:
          'منصة التدوين المصغر لسكان المدينة: شارك يومياتك، تابع المشاهير والجهات الرسمية، وتفاعل بالإعجابات مع شارات التوثيق المعتمدة.',
        highlights: [
          'نشر تغريدات وصور فورية لكل السكان',
          'متابعة الشخصيات العامة والجهات الرسمية',
          'ملف شخصي مخصص مع شارة التوثيق',
        ],
        rating: '4.9',
        reviewsLabel: '1.9K',
        size: '28 MB',
        gradient: 'from-sky-500 to-blue-700',
        icon: <Feather className="w-7 h-7 text-white" />,
        featured: true,
      },
      {
        id: 'mdt',
        installableId: 'mdt',
        name: 'MDT الحكومي',
        developer: `وزارات ${cityName}`,
        category: 'gov',
        categoryLabel: 'حكومي',
        tagline: 'محطة البيانات المتنقلة للجهات الرسمية',
        description:
          'محطة البيانات المتنقلة المعتمدة للشرطة والقضاء ووزارة الصحة بنظام التابلت العريض لإدارة البلاغات والملفات والأحكام.',
        highlights: [
          'إدارة البلاغات الواردة وسجلات المواطنين',
          'لوحة قضايا ومذكرات مطلوبين متزامنة',
          'تبديل سلس بين الجوال والتابلت الحكومي',
        ],
        rating: '5.0',
        reviewsLabel: '980',
        size: '64 MB',
        gradient: 'from-[#1e293b] via-[#0f172a] to-[#060b16] ring-1 ring-amber-400/35',
        icon: <CityEmblem variant="mdt" size={40} />,
        featured: true,
      },
      {
        id: 'gang_tablet',
        installableId: 'gang_tablet',
        phoneAppId: 'gang_tablet',
        name: 'تابلت العصابات',
        developer: 'DarkNet Encrypted OS',
        category: 'services',
        categoryLabel: 'سري',
        tagline: 'منظومة التنظيمات وخرائط النفوذ',
        description:
          'واجهة تابلت مشفرة لإدارة شات العصابة، التعميمات، خريطة مناطق النفوذ، الحسابات المشتركة، ومنشورات الدارك ويب.',
        highlights: [
          'تخطيط تابلت عريض مخصص وسهل القراءة',
          'خريطة نفوذ تفاعلية ومتزامنة حياً',
          'قنوات تواصل مشفرة حسب الرتبة',
        ],
        rating: '4.8',
        reviewsLabel: '640',
        size: '38 MB',
        gradient: 'from-purple-900 via-[#1a0b2e] to-black ring-1 ring-purple-500/40',
        icon: <Skull className="w-7 h-7 text-purple-300" />,
        featured: true,
      },
      {
        id: 'bank',
        phoneAppId: 'bank',
        name: 'البنك المركزي',
        developer: 'المصرف الحكومي',
        category: 'services',
        categoryLabel: 'خدمات',
        tagline: 'تحويلات فورية وحسابات مشتركة',
        description: 'إدارة رصيدك البنكي الشخصي وحسابات الوزارات والعصابات المخوّل بها وإجراء التحويلات بالرقم الوطني.',
        highlights: ['تحويل فوري بالرقم الوطني', 'متابعة سجل العمليات البنكية'],
        rating: '4.8',
        reviewsLabel: '3.1K',
        size: 'مثبّت',
        gradient: 'from-emerald-500 to-teal-700',
        icon: <Landmark className="w-6 h-6 text-white" />,
        builtIn: true,
      },
      {
        id: 'messages',
        phoneAppId: 'messages',
        name: 'المحادثات',
        developer: 'نظام الرسائل',
        category: 'social',
        categoryLabel: 'اجتماعي',
        tagline: 'رسائل فورية ومجموعات حتى 5 أعضاء',
        description: 'محادثات خاصة ومجموعات سريعة مع الرد على الرسائل والتفاعلات وحالة الاتصال الفورية.',
        highlights: ['مجموعات تضم حتى 5 أعضاء', 'رد وتعديل وتفاعلات ومشاركة فيديوهات'],
        rating: '4.9',
        reviewsLabel: '2.8K',
        size: 'مثبّت',
        gradient: 'from-cyan-500 to-blue-700',
        icon: <MessageSquare className="w-6 h-6 text-white" />,
        builtIn: true,
      },
      {
        id: 'reports',
        phoneAppId: 'reports',
        name: 'الطوارئ 911',
        developer: 'عمليات الطوارئ',
        category: 'gov',
        categoryLabel: 'حكومي',
        tagline: 'إبلاغ فوري للشرطة والإسعاف',
        description: 'رفع بلاغات فورية لوزارة الداخلية ووزارة الصحة ومتابعة استلامها من الطواقم الميدانية.',
        highlights: ['تحديد الموقع والجهة المختصة', 'متابعة حالة البلاغ لحظياً'],
        rating: '4.9',
        reviewsLabel: '1.5K',
        size: 'مثبّت',
        gradient: 'from-rose-500 to-red-700',
        icon: <Siren className="w-6 h-6 text-white" />,
        builtIn: true,
      },
      {
        id: 'identity',
        phoneAppId: 'identity',
        name: 'الهوية الرقمية',
        developer: 'الأحوال المدنية',
        category: 'gov',
        categoryLabel: 'حكومي',
        tagline: 'البطاقة الرسمية والسجل المدني',
        description: 'عرض بطاقة الهوية الوطنية الرقمية وتصديرها كصورة مع استعراض الأملاك والتقارير.',
        highlights: ['توليد بطاقة هوية رسمية داكنة', 'استعراض السجل الصحي والممتلكات'],
        rating: '4.8',
        reviewsLabel: '2.0K',
        size: 'مثبّت',
        gradient: 'from-amber-500 to-orange-700',
        icon: <IdCard className="w-6 h-6 text-white" />,
        builtIn: true,
      },
      {
        id: 'settings',
        phoneAppId: 'settings',
        name: 'الإعدادات',
        developer: 'النظام',
        category: 'services',
        categoryLabel: 'خدمات',
        tagline: 'الخلفيات والصورة الشخصية',
        description: 'تخصيص الصورة الشخصية وخلفيات شاشة الهاتف الذكي.',
        highlights: ['تغيير خلفية الهاتف فورياً', 'رفع أو تعديل الصورة الشخصية'],
        rating: '4.9',
        reviewsLabel: '1.1K',
        size: 'مثبّت',
        gradient: 'from-slate-600 to-slate-800',
        icon: <Settings className="w-6 h-6 text-white" />,
        builtIn: true,
      },
    ],
    [cityName]
  );

  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalog.filter((app) => {
      if (category !== 'all' && app.category !== category) return false;
      if (!q) return true;
      return (
        app.name.toLowerCase().includes(q) ||
        app.tagline.toLowerCase().includes(q) ||
        app.description.toLowerCase().includes(q) ||
        app.categoryLabel.includes(q)
      );
    });
  }, [catalog, category, searchQuery]);

  const featuredApps = useMemo(() => catalog.filter((a) => a.featured), [catalog]);

  const isInstalled = (item: StoreAppItem) => {
    if (item.builtIn || isAdminSession) return true;
    return item.installableId ? installedApps.includes(item.installableId) : false;
  };

  const handleOpenItem = (item: StoreAppItem) => {
    setSelectedApp(null);
    if (item.id === 'mdt') {
      onOpenMdtTablet();
      return;
    }
    if (item.phoneAppId) {
      onOpenPhoneApp(item.phoneAppId);
    }
  };

  const startInstall = (app: StoreAppItem) => {
    if (!app.installableId || installingId !== null) return;
    setProgress(15);
    setInstallingId(app.installableId);
  };

  const categories: { id: StoreCategory; label: string }[] = [
    { id: 'all', label: 'الكل' },
    { id: 'social', label: 'اجتماعي' },
    { id: 'gov', label: 'حكومي' },
    { id: 'services', label: 'خدمات' },
  ];

  const renderActionButton = (app: StoreAppItem, fullWidth = false) => {
    const installed = isInstalled(app);
    const currentlyInstalling =
      app.installableId !== undefined && installingId === app.installableId;

    if (currentlyInstalling) {
      return (
        <div className={fullWidth ? 'w-full space-y-1.5' : 'w-20 shrink-0 space-y-1'}>
          <div className="flex items-center justify-between text-[10px]">
            <span className="text-sky-300 font-bold">جاري التثبيت</span>
            <span className="font-mono-tabular text-white">{progress}%</span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-sky-400 to-indigo-500 transition-all duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      );
    }

    if (installed) {
      return (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleOpenItem(app);
          }}
          className={`${
            fullWidth ? 'w-full min-h-[44px]' : 'px-4 min-h-[34px] shrink-0'
          } rounded-full bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-extrabold text-sky-300 flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap`}
        >
          <span>فتح</span>
          {fullWidth && <ExternalLink className="w-3.5 h-3.5" />}
        </button>
      );
    }

    return (
      <button
        type="button"
        disabled={installingId !== null}
        onClick={(e) => {
          e.stopPropagation();
          startInstall(app);
        }}
        className={`${
          fullWidth ? 'w-full min-h-[44px]' : 'px-4 min-h-[34px] shrink-0'
        } rounded-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-extrabold text-white flex items-center justify-center gap-1.5 transition-colors shadow-md shadow-indigo-950/50 whitespace-nowrap`}
      >
        <Download className="w-3.5 h-3.5" />
        <span>تثبيت</span>
      </button>
    );
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[#090D16] relative">
      {/* Modern App Store Top Bar */}
      <div className="px-4 pt-3 pb-2.5 bg-[#0F1624] border-b border-slate-800/80 space-y-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl bg-[#090D16] border border-slate-800 text-slate-300 hover:text-white shrink-0"
              aria-label="رجوع"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 via-violet-600 to-sky-500 flex items-center justify-center text-white shadow shrink-0">
                <Store className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-black text-white truncate">متجر المدينة</h2>
                <p className="text-[10px] text-slate-400 truncate">{cityName}</p>
              </div>
            </div>
          </div>
          <span className="text-[11px] font-mono-tabular text-slate-400 shrink-0">
            {catalog.length} تطبيقات
          </span>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث عن التطبيقات والألعاب والخدمات..."
            className="w-full min-h-[38px] pr-9 pl-8 py-1.5 rounded-xl bg-[#090D16] border border-slate-800 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
              aria-label="مسح البحث"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Segmented Category Filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 ${
                category === cat.id
                  ? 'bg-white text-slate-950 shadow'
                  : 'bg-[#090D16] border border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Store Body */}
      <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-5">
        {/* Spotlight Hero + Horizontal Featured Cards */}
        {category === 'all' && !searchQuery.trim() && (
          <div className="space-y-3">
            <div className="p-4 rounded-2xl bg-gradient-to-br from-rose-950/80 via-[#1b1636] to-[#0F1624] border border-pink-500/30 shadow-xl space-y-2.5">
              <div className="flex items-center justify-between text-[10px]">
                <span className="inline-flex items-center gap-1 font-extrabold text-pink-300">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>اختيار المحررين</span>
                </span>
                <span className="text-slate-400">TikBook Live</span>
              </div>
              <div>
                <h3 className="text-sm font-black text-white">
                  التيك بوك لايف وصل الآن إلى المتجر!
                </h3>
                <p className="text-[11px] text-slate-300 leading-relaxed mt-1">
                  بثوث مباشرة تفاعلية 2D مع نظام هدايا مرتبط مباشرة بالحساب البنكي ودعم فوري لصنّاع المحتوى.
                </p>
              </div>
              <div className="pt-1 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-pink-600 via-rose-600 to-purple-700 flex items-center justify-center border border-white/20 shrink-0">
                    <Clapperboard className="w-4 h-4 text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-white truncate">التيك بوك</p>
                    <p className="text-[10px] text-slate-400 truncate">اجتماعي · 46 MB</p>
                  </div>
                </div>
                {renderActionButton(catalog[0])}
              </div>
            </div>

            {/* Quick Featured Strip */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold text-white">الأكثر رواجاً في المدينة</h3>
                <span className="text-[10px] text-slate-400">اسحب للمزيد</span>
              </div>
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {featuredApps.map((app) => {
                  const installed = isInstalled(app);
                  return (
                    <button
                      key={`feat-${app.id}`}
                      type="button"
                      onClick={() => setSelectedApp(app)}
                      className="w-36 shrink-0 p-3 rounded-2xl bg-[#111827] border border-slate-800/90 hover:border-slate-700 text-right flex flex-col justify-between gap-2.5 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div
                          className={`w-11 h-11 rounded-xl bg-gradient-to-br ${app.gradient} flex items-center justify-center border border-white/15 shrink-0`}
                        >
                          {app.icon}
                        </div>
                        <span className="text-[10px] font-mono-tabular text-amber-400 font-bold inline-flex items-center gap-0.5">
                          <Star className="w-2.5 h-2.5 fill-amber-400" />
                          {app.rating}
                        </span>
                      </div>
                      <div>
                        <p className="text-xs font-extrabold text-white truncate">{app.name}</p>
                        <p className="text-[10px] text-slate-400 truncate mt-0.5">
                          {app.categoryLabel} · {installed ? 'مثبّت' : app.size}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Store Apps List (Clean Play Store / App Store Rows) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold text-white">
              {category === 'all' ? 'جميع التطبيقات' : categories.find((c) => c.id === category)?.label}
            </h3>
            <span className="text-[10px] font-mono-tabular text-slate-400">
              {filteredApps.length} عنصر
            </span>
          </div>

          {filteredApps.length === 0 ? (
            <div className="p-8 rounded-2xl bg-[#111827] border border-slate-800 text-center text-xs text-slate-400">
              لا توجد تطبيقات مطابقة لـ "{searchQuery}".
            </div>
          ) : (
            <div className="divide-y divide-slate-800/70 rounded-2xl bg-[#111827] border border-slate-800/90 overflow-hidden">
              {filteredApps.map((app, index) => {
                const installed = isInstalled(app);
                return (
                  <div
                    key={app.id}
                    onClick={() => setSelectedApp(app)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') setSelectedApp(app);
                    }}
                    className="p-3 hover:bg-slate-800/40 active:bg-slate-800/60 transition-colors cursor-pointer flex items-center gap-3"
                  >
                    <span className="w-4 text-[11px] font-mono-tabular font-bold text-slate-500 text-center shrink-0">
                      {index + 1}
                    </span>
                    <div
                      className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${app.gradient} flex items-center justify-center shrink-0 border border-white/15 shadow-md`}
                    >
                      {app.icon}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="text-xs font-extrabold text-white truncate">{app.name}</h4>
                      <p className="text-[10px] text-slate-400 truncate mt-0.5">{app.tagline}</p>
                      <div className="flex items-center gap-1.5 mt-1 text-[10px] text-slate-400 font-mono-tabular">
                        <span className="text-amber-400 font-bold inline-flex items-center gap-0.5">
                          <Star className="w-2.5 h-2.5 fill-amber-400" />
                          {app.rating}
                        </span>
                        <span>·</span>
                        <span className="font-sans">{app.categoryLabel}</span>
                        <span>·</span>
                        <span>{installed ? 'مثبّت' : app.size}</span>
                      </div>
                    </div>
                    {renderActionButton(app)}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* App Detail Sheet */}
      {selectedApp && (
        <div
          className="absolute inset-0 z-30 bg-black/75 backdrop-blur-sm flex items-end justify-center"
          onClick={() => setSelectedApp(null)}
        >
          <div
            className="w-full max-h-[85%] overflow-y-auto rounded-t-3xl bg-[#111827] border-t border-slate-700 p-4 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="inline-flex items-center gap-1 text-xs font-bold text-slate-300 hover:text-white"
              >
                <ChevronLeft className="w-4 h-4 rotate-180" />
                <span>العودة للمتجر</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-3.5">
              <div
                className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${selectedApp.gradient} flex items-center justify-center border border-white/15 shadow-lg shrink-0`}
              >
                {selectedApp.icon}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-black text-white truncate">{selectedApp.name}</h3>
                <p className="text-xs text-sky-400 truncate mt-0.5">{selectedApp.developer}</p>
                <p className="text-[11px] text-slate-400 mt-0.5">{selectedApp.tagline}</p>
              </div>
            </div>

            {/* 3 KPI Strip */}
            <div className="grid grid-cols-3 divide-x divide-x-reverse divide-slate-800 rounded-xl bg-[#090D16] border border-slate-800 py-2.5 text-center">
              <div>
                <p className="text-xs font-mono-tabular font-bold text-amber-400 inline-flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-amber-400" />
                  {selectedApp.rating}
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5">{selectedApp.reviewsLabel} تقييم</p>
              </div>
              <div>
                <p className="text-xs font-mono-tabular font-bold text-white">{selectedApp.size}</p>
                <p className="text-[10px] text-slate-400 mt-0.5">الحجم</p>
              </div>
              <div>
                <p className="text-xs font-bold text-white">{selectedApp.categoryLabel}</p>
                <p className="text-[10px] text-slate-400 mt-0.5">التصنيف</p>
              </div>
            </div>

            <div className="space-y-1.5">
              <h4 className="text-xs font-extrabold text-white">حول هذا التطبيق</h4>
              <p className="text-xs text-slate-300 leading-relaxed">{selectedApp.description}</p>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-extrabold text-white">أبرز المميزات</h4>
              <div className="space-y-1.5">
                {selectedApp.highlights.map((h) => (
                  <div key={h} className="flex items-start gap-2 text-xs text-slate-300">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{h}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-1">{renderActionButton(selectedApp, true)}</div>
          </div>
        </div>
      )}
    </div>
  );
};

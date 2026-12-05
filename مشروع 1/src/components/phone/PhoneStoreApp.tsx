import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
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
  Sparkles,
  Star,
  Store,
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
  description: string;
  rating: string;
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
    }, 150);
    return () => clearInterval(interval);
  }, [installingId, onInstallApp]);

  const catalog: StoreAppItem[] = useMemo(
    () => [
      {
        id: 'taghreeda',
        installableId: 'taghreeda',
        phoneAppId: 'taghreeda',
        name: 'تغريدة',
        developer: 'شبكة المدينة للتواصل',
        category: 'social',
        categoryLabel: 'اجتماعي',
        description:
          'منصة التدوين المصغر لسكان المدينة: شارك يومياتك، تابع المشاهير والجهات الرسمية، وتفاعل بالإعجابات مع شارات التوثيق الزرقاء.',
        rating: '4.9',
        size: '28 MB',
        gradient: 'from-sky-500 to-blue-700',
        icon: <Feather className="w-7 h-7 text-white" />,
        featured: true,
      },
      {
        id: 'tikbook',
        installableId: 'tikbook',
        phoneAppId: 'tikbook',
        name: 'التيك بوك',
        developer: 'TikBook Entertainment',
        category: 'social',
        categoryLabel: 'اجتماعي',
        description:
          'تطبيق الفيديوهات الطولية القصيرة: تصفح المقاطع بالسحب العمودي، تفاعل بالإعجاب، وشارك المقاطع فوراً داخل محادثاتك.',
        rating: '4.8',
        size: '46 MB',
        gradient: 'from-pink-600 via-rose-600 to-purple-700',
        icon: <Clapperboard className="w-7 h-7 text-white" />,
        featured: true,
      },
      {
        id: 'mdt',
        installableId: 'mdt',
        name: 'MDT الحكومي',
        developer: `وزارات ${cityName}`,
        category: 'gov',
        categoryLabel: 'حكومي',
        description:
          'محطة البيانات المتنقلة المعتمدة للشرطة والقضاء ووزارة الصحة بنظام التابلت العريض لإدارة البلاغات والملفات.',
        rating: '5.0',
        size: '64 MB',
        gradient: 'from-[#1e293b] via-[#0f172a] to-[#060b16] ring-1 ring-amber-400/35',
        icon: <CityEmblem variant="mdt" size={44} />,
        featured: true,
      },
      {
        id: 'bank',
        phoneAppId: 'bank',
        name: 'البنك المركزي',
        developer: 'المصرف الحكومي',
        category: 'services',
        categoryLabel: 'خدمات',
        description: 'إدارة رصيدك البنكي وإجراء التحويلات المالية الفورية بالرقم الوطني.',
        rating: '4.7',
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
        description: 'رسائل نصية فورية ومشاركة مقاطع التيك بوك مع جميع المواطنين.',
        rating: '4.8',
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
        description: 'رفع بلاغات فورية لوزارة الداخلية ووزارة الصحة ومتابعة استلامها.',
        rating: '4.9',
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
        description: 'بطاقة الهوية المدنية والتقارير الطبية والأملاك والسجلات.',
        rating: '4.8',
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
        description: 'تخصيص الصورة الشخصية وخلفيات شاشة الهاتف الذكي.',
        rating: '4.9',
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
        app.description.toLowerCase().includes(q) ||
        app.categoryLabel.includes(q)
      );
    });
  }, [catalog, category, searchQuery]);

  const isInstalled = (item: StoreAppItem) => {
    if (item.builtIn) return true;
    if (isAdminSession) return true;
    return item.installableId ? installedApps.includes(item.installableId) : false;
  };

  const handleOpenItem = (item: StoreAppItem) => {
    if (item.id === 'mdt') {
      onOpenMdtTablet();
      return;
    }
    if (item.phoneAppId) {
      onOpenPhoneApp(item.phoneAppId);
    }
  };

  const categories: { id: StoreCategory; label: string }[] = [
    { id: 'all', label: 'الكل' },
    { id: 'social', label: 'اجتماعي' },
    { id: 'gov', label: 'حكومي' },
    { id: 'services', label: 'خدمات' },
  ];

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[#0B0F19]">
      {/* Store Header */}
      <div className="px-4 py-3 bg-[#111827] border-b border-slate-800 space-y-3 shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onBack}
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-[#0B0F19] border border-slate-800 text-slate-300 hover:text-white"
              aria-label="رجوع"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-700 text-white shadow">
                <Store className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-white">متجر التطبيقات</h2>
                <p className="text-[10px] text-slate-400">تطبيقات ومنصات {cityName}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث عن تغريدة، التيك بوك، MDT..."
            className="w-full min-h-[40px] pr-10 pl-3 py-2 rounded-xl bg-[#0B0F19] border border-slate-800 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
          />
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`px-3.5 py-1.5 rounded-xl text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 ${
                category === cat.id
                  ? 'bg-indigo-600 text-white shadow'
                  : 'bg-[#0B0F19] border border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Store Catalog */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Featured Spotlight Banner */}
        {category === 'all' && !searchQuery.trim() && (
          <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-950/90 via-[#151c36] to-[#111827] border border-indigo-500/30 shadow-lg space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-indigo-500/20 border border-indigo-400/30 text-[10px] font-bold text-indigo-300">
                <Sparkles className="w-3 h-3" />
                <span>تطبيقات مميزة للمدينة</span>
              </span>
              <span className="text-[10px] text-slate-400 font-semibold">تحديث جديد</span>
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-white">
                تغريدة &amp; التيك بوك متاحان الآن!
              </h3>
              <p className="text-[11px] text-slate-300 leading-relaxed mt-1">
                ثبّت منصات التواصل الرسمية في هاتفك وتابع أخبار المدينة والمقاطع اليومية لحظة بلحظة.
              </p>
            </div>
            <div className="flex items-center gap-2 pt-0.5">
              <span className="inline-flex items-center gap-1 text-[10px] text-sky-300 font-semibold">
                <Feather className="w-3 h-3" /> تغريدة
              </span>
              <span className="text-slate-600">·</span>
              <span className="inline-flex items-center gap-1 text-[10px] text-pink-300 font-semibold">
                <Clapperboard className="w-3 h-3" /> التيك بوك
              </span>
              <span className="text-slate-600">·</span>
              <span className="inline-flex items-center gap-1 text-[10px] text-slate-200 font-semibold">
                <CityEmblem variant="mdt" size={14} /> MDT
              </span>
            </div>
          </div>
        )}

        {/* App Cards List */}
        {filteredApps.length === 0 ? (
          <div className="p-8 rounded-2xl bg-[#111827] border border-slate-800 text-center text-xs text-slate-400">
            لا توجد تطبيقات مطابقة لـ "{searchQuery}".
          </div>
        ) : (
          <div className="space-y-3">
            {filteredApps.map((app) => {
              const installed = isInstalled(app);
              const currentlyInstalling =
                app.installableId !== undefined && installingId === app.installableId;

              return (
                <div
                  key={app.id}
                  className="p-3.5 rounded-2xl bg-[#111827] border border-slate-800/90 hover:border-slate-700 transition-colors space-y-3 shadow-md"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${app.gradient} flex items-center justify-center shrink-0 border border-white/15 shadow-lg`}
                    >
                      {app.icon}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-extrabold text-white truncate">
                          {app.name}
                        </h3>
                        <span className="px-2 py-0.5 rounded-md bg-[#0B0F19] border border-slate-800 text-[10px] font-semibold text-slate-300 shrink-0">
                          {app.categoryLabel}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 truncate mt-0.5">
                        {app.developer}
                      </p>
                      <div className="flex items-center gap-2.5 mt-1 text-[10px] text-slate-400 font-mono-tabular">
                        <span className="inline-flex items-center gap-0.5 text-amber-400 font-bold">
                          <Star className="w-3 h-3 fill-amber-400" />
                          <span>{app.rating}</span>
                        </span>
                        <span>·</span>
                        <span>{app.size}</span>
                        {installed && !app.builtIn && (
                          <>
                            <span>·</span>
                            <span className="text-emerald-400 font-sans font-bold inline-flex items-center gap-0.5">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>مثبّت</span>
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    {app.description}
                  </p>

                  {currentlyInstalling ? (
                    <div className="space-y-1.5 pt-0.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-indigo-300 font-semibold">
                          جاري تثبيت {app.name}...
                        </span>
                        <span className="font-mono-tabular text-white">{progress}%</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-[#0B0F19] border border-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-indigo-500 to-sky-400 transition-all duration-150"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                  ) : installed ? (
                    <button
                      type="button"
                      onClick={() => handleOpenItem(app)}
                      className="w-full min-h-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <span>فتح</span>
                      <ExternalLink className="w-3.5 h-3.5 text-sky-400" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={installingId !== null}
                      onClick={() => {
                        if (!app.installableId) return;
                        setProgress(15);
                        setInstallingId(app.installableId);
                      }}
                      className="w-full min-h-[42px] rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-extrabold text-white flex items-center justify-center gap-1.5 transition-colors shadow-lg shadow-indigo-950/40"
                    >
                      <Download className="w-4 h-4" />
                      <span>تثبيت</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

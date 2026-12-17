import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  Download,
  ExternalLink,
  Search,
  Sparkles,
  Star,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import {
  InstallableAppId,
  PhoneAppId,
  PhoneLanguage,
  PhoneThemeMode,
} from '../../types/mdt';
import { getPhoneCopy } from '../../utils/phoneI18n';
import { IosAppIcon } from './IosAppIcons';

interface PhoneStoreAppProps {
  cityName: string;
  installedApps: InstallableAppId[];
  isAdminSession: boolean;
  theme?: PhoneThemeMode;
  language?: PhoneLanguage;
  onBack: () => void;
  onInstallApp: (appId: InstallableAppId) => void;
  onUninstallApp?: (appId: InstallableAppId) => void;
  onOpenPhoneApp: (appId: PhoneAppId) => void;
  onOpenMdtTablet: () => void;
}

type StoreCategory = 'all' | 'social' | 'gov' | 'services';

interface StoreAppItem {
  id: PhoneAppId | 'mdt';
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
  builtIn?: boolean;
  featured?: boolean;
}

export const PhoneStoreApp: React.FC<PhoneStoreAppProps> = ({
  cityName,
  installedApps,
  isAdminSession,
  theme = 'dark',
  language = 'ar',
  onBack,
  onInstallApp,
  onUninstallApp,
  onOpenPhoneApp,
  onOpenMdtTablet,
}) => {
  const isDark = theme === 'dark';
  const copy = getPhoneCopy(language);
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState<StoreCategory>('all');
  const [installingId, setInstallingId] = useState<InstallableAppId | null>(null);
  const [progress, setProgress] = useState(0);
  const [selectedApp, setSelectedApp] = useState<StoreAppItem | null>(null);
  const onInstallAppRef = useRef(onInstallApp);
  onInstallAppRef.current = onInstallApp;

  useEffect(() => {
    if (!installingId) return;
    const targetId = installingId;
    let current = 20;
    setProgress(current);
    const interval = setInterval(() => {
      current += 25;
      if (current >= 100) {
        clearInterval(interval);
        setProgress(100);
        setInstallingId(null);
        onInstallAppRef.current(targetId);
      } else {
        setProgress(current);
      }
    }, 120);
    return () => clearInterval(interval);
  }, [installingId]);

  const catalog: StoreAppItem[] = useMemo(
    () => [
      {
        id: 'tikbook',
        installableId: 'tikbook',
        phoneAppId: 'tikbook',
        name: copy.appNames.tikbook,
        developer: 'TikBook Entertainment',
        category: 'social',
        categoryLabel: language === 'en' ? 'Social' : 'اجتماعي',
        tagline:
          language === 'en'
            ? 'Short reels & interactive 2D Live streams'
            : 'مقاطع قصيرة وبثوث مباشرة بالهدايا',
        description:
          language === 'en'
            ? 'Watch city vertical reels, go live with customizable characters and stages, and receive bank-linked gifts.'
            : 'منصة الفيديو والبث المباشر الأولى في المدينة: شاهد المقاطع بالسحب العمودي، افتح بثاً مباشراً تفاعلياً مع شات ودعم بالهدايا المرتبطة بالبنك.',
        highlights: [
          language === 'en' ? 'HD short video feed & comments' : 'مقاطع قصيرة عالية الوضوح مع التعليقات',
          language === 'en' ? '2D Interactive Live Stage with live viewer count' : 'بثوث مباشرة تفاعلية بشخصيات وخلفيات وعداد مشاهدين',
          language === 'en' ? 'Instant bank-synced gifting' : 'نظام هدايا مرتبط مباشرة بالرصيد البنكي',
        ],
        rating: '4.9',
        reviewsLabel: '2.4K',
        size: '46 MB',
        featured: true,
      },
      {
        id: 'taghreeda',
        installableId: 'taghreeda',
        phoneAppId: 'taghreeda',
        name: copy.appNames.taghreeda,
        developer: language === 'en' ? 'City Network' : 'شبكة المدينة للتواصل',
        category: 'social',
        categoryLabel: language === 'en' ? 'Social' : 'اجتماعي',
        tagline:
          language === 'en' ? 'Breaking city news & microblogging' : 'الأخبار العاجلة والتدوين اليومي',
        description:
          language === 'en'
            ? 'Share updates, follow verified citizens and ministries, and react in real time.'
            : 'منصة التدوين المصغر لسكان المدينة: شارك يومياتك، تابع المشاهير والجهات الرسمية، وتفاعل بالإعجابات مع شارات التوثيق المعتمدة.',
        highlights: [
          language === 'en' ? 'Instant posts & media sharing' : 'نشر تغريدات وصور فورية لكل السكان',
          language === 'en' ? 'Verified badges & follows' : 'متابعة الشخصيات العامة والجهات الرسمية',
        ],
        rating: '4.9',
        reviewsLabel: '1.9K',
        size: '28 MB',
        featured: true,
      },
      {
        id: 'mdt',
        installableId: 'mdt',
        name: copy.appNames.mdt,
        developer: `${language === 'en' ? 'Ministries of' : 'وزارات'} ${cityName}`,
        category: 'gov',
        categoryLabel: language === 'en' ? 'Gov' : 'حكومي',
        tagline:
          language === 'en' ? 'Mobile Data Terminal for agencies' : 'محطة البيانات المتنقلة للجهات الرسمية',
        description:
          language === 'en'
            ? 'Authorized Police, Justice, and Health Mobile Data Terminal in wide tablet mode.'
            : 'محطة البيانات المتنقلة المعتمدة للشرطة والقضاء ووزارة الصحة بنظام التابلت العريض لإدارة البلاغات والملفات والأحكام.',
        highlights: [
          language === 'en' ? 'Dispatch reports & citizen records' : 'إدارة البلاغات الواردة وسجلات المواطنين',
          language === 'en' ? 'Synced warrants and ministry bulletins' : 'لوحة قضايا ومذكرات وتعميمات متزامنة',
        ],
        rating: '5.0',
        reviewsLabel: '980',
        size: '64 MB',
        featured: true,
      },
      {
        id: 'gang_tablet',
        installableId: 'gang_tablet',
        phoneAppId: 'gang_tablet',
        name: copy.appNames.gang_tablet,
        developer: 'DarkNet Encrypted OS',
        category: 'services',
        categoryLabel: language === 'en' ? 'Encrypted' : 'سري',
        tagline:
          language === 'en' ? 'Organizations & turf control tablet' : 'منظومة التنظيمات وخرائط النفوذ',
        description:
          language === 'en'
            ? 'Encrypted wide tablet for gang chat, announcements, live turf map, treasury, and Dark Web.'
            : 'واجهة تابلت مشفرة لإدارة شات العصابة، التعميمات، خريطة مناطق النفوذ، الحسابات المشتركة، ومنشورات الدارك ويب.',
        highlights: [
          language === 'en' ? 'Wide tablet workspace' : 'تخطيط تابلت عريض مخصص وسهل القراءة',
          language === 'en' ? 'Interactive synced turf map' : 'خريطة نفوذ تفاعلية ومتزامنة حياً',
        ],
        rating: '4.8',
        reviewsLabel: '640',
        size: '38 MB',
        featured: true,
      },
      {
        id: 'investments',
        installableId: 'investments',
        phoneAppId: 'investments',
        name: copy.appNames.investments,
        developer: language === 'en' ? 'City Crypto Exchange' : 'بورصة المدينة الرقمية',
        category: 'services',
        categoryLabel: language === 'en' ? 'Finance' : 'خدمات',
        tagline:
          language === 'en'
            ? 'High-risk server crypto market & portfolio'
            : 'تداول العملات الرقمية والمحفظة الاستثمارية',
        description:
          language === 'en'
            ? 'Trade 4 server cryptocurrencies synced with your bank account. Features live charts, spread/fee dynamics, cooldown locks, and breaking market alerts.'
            : 'منصة الاستثمار وتداول العملات الرقمية المعتمدة في السيرفر والمرتبطة مباشرة بالبنك، مع رسوم بيانية حية وتنبيهات سوق عاجلة وتحديات اقتصادية متوازنة.',
        highlights: [
          language === 'en' ? 'Live charts & asymmetric market volatility' : 'رسوم بيانية حية وتقلبات سوقية واقعية',
          language === 'en' ? 'Direct bank balance integration & net P&L tracking' : 'ربط مباشر مع الحساب البنكي وحساب صافي الربح والخسارة',
        ],
        rating: '4.7',
        reviewsLabel: '1.3K',
        size: '34 MB',
        featured: true,
      },
      {
        id: 'market',
        installableId: 'market',
        phoneAppId: 'market',
        name: copy.appNames.market,
        developer: language === 'en' ? 'City Exchange' : 'سوق المدينة المفتوح',
        category: 'services',
        categoryLabel: language === 'en' ? 'Commerce' : 'تجارة',
        tagline:
          language === 'en'
            ? 'Direct sales & live timed auctions with bank escrow'
            : 'بيع مباشر ومزادات زمنية محمية بالبنك',
        description:
          language === 'en'
            ? 'List used vehicles, properties, and rare items for direct purchase or timed auctions with bank-verified escrow bids.'
            : 'منصة التداول الأولى بين اللاعبين لبيع وشراء السيارات المستعملة والعقارات والأغراض النادرة بسعر ثابت أو بمزاد مؤقّت وحجز بنكي فوري.',
        highlights: [
          language === 'en' ? 'Direct Buy & Timed Auctions' : 'خيار البيع المباشر والمزاد الزمني',
          language === 'en' ? 'Automatic bank hold & outbid refund' : 'حجز المبلغ واسترجاع فوري عند المزايدة الأعلى',
        ],
        rating: '4.9',
        reviewsLabel: '1.8K',
        size: '31 MB',
        featured: true,
      },
      {
        id: 'bills',
        installableId: 'bills',
        phoneAppId: 'bills',
        name: copy.appNames.bills,
        developer: language === 'en' ? 'City Treasury' : 'خزينة وفواتير المدينة',
        category: 'gov',
        categoryLabel: language === 'en' ? 'Finance' : 'حكومي',
        tagline:
          language === 'en'
            ? 'Pay traffic fines, hospital & workshop bills instantly'
            : 'سداد الغرامات والمخالفات وفواتير الورش والمستشفى',
        description:
          language === 'en'
            ? 'View unpaid bills, official citations, workshop invoices, and hospital charges, and settle them immediately from your bank.'
            : 'تصفح جميع الغرامات المرورية وفواتير الورش والمستشفيات والرسوم الحكومية وادفعها بضغطة زر مع تحديث الرصيد لحظياً.',
        highlights: [
          language === 'en' ? 'Synced official citations & agency bills' : 'مربوط بالمخالفات الرسمية وفواتير الجهات',
          language === 'en' ? 'One-tap bank settlement' : 'دفع فوري وسجل مدفوعات كامل',
        ],
        rating: '4.8',
        reviewsLabel: '1.5K',
        size: '22 MB',
        featured: true,
      },
      {
        id: 'jobs_center',
        installableId: 'jobs_center',
        phoneAppId: 'jobs_center',
        name: copy.appNames.jobs_center,
        developer: language === 'en' ? 'Labor & Careers' : 'بوابة التوظيف والمهن',
        category: 'services',
        categoryLabel: language === 'en' ? 'Careers' : 'توظيف',
        tagline:
          language === 'en'
            ? 'Browse open careers & submit Discord applications'
            : 'استعرض الوظائف المتاحة وقدّم عبر الموقع والديسكورد',
        description:
          language === 'en'
            ? 'Explore open roles, view job requirements, submit applications synced with Admin review, and jump straight to the Discord channel.'
            : 'تصفح وظائف المطاعم والورش والشركات في المدينة، اطلع على الشروط، أرسل طلبك أو انسخه وتابع حالة قبولك مع ربط مباشر بالديسكورد.',
        highlights: [
          language === 'en' ? 'Discord channel link & webhook dispatch' : 'ربط مباشر مع روم وويبهوك الديسكورد',
          language === 'en' ? 'Live application status tracking' : 'متابعة حالة القبول والرفض لحظياً',
        ],
        rating: '4.9',
        reviewsLabel: '1.2K',
        size: '26 MB',
        featured: true,
      },
      {
        id: 'rides',
        installableId: 'rides',
        phoneAppId: 'rides',
        name: copy.appNames.rides,
        developer: language === 'en' ? 'City Mobility' : 'نقل وتاكسي المدينة',
        category: 'services',
        categoryLabel: language === 'en' ? 'Transport' : 'خدمات',
        tagline:
          language === 'en'
            ? 'Book a taxi & follow your captain live'
            : 'اطلب سيارة تاكسي وتابع وصول السائق لحظياً',
        description:
          language === 'en'
            ? 'Dedicated passenger taxi booking app: choose pickup, destination, and suggested fare, and pay automatically via Bank on arrival.'
            : 'تطبيق طلب التاكسي المخصص للركاب: حدد نقطة الانطلاق والوجهة والسعر المقترح، وتابع حالة رحلتك مع السائق لحظة بلحظة.',
        highlights: [
          language === 'en' ? 'Quick ride request & live trip tracker' : 'طلب تاكسي فوري ومتابعة مسار الرحلة',
          language === 'en' ? 'Automatic bank fare payment on drop-off' : 'دفع آلي للأجرة عبر البنك عند الوصول',
        ],
        rating: '4.8',
        reviewsLabel: '1.4K',
        size: '27 MB',
        featured: true,
      },
      {
        id: 'taxi_driver',
        installableId: 'taxi_driver',
        phoneAppId: 'taxi_driver',
        name: copy.appNames.taxi_driver,
        developer: language === 'en' ? 'City Taxi Syndicate' : 'هيئة سائقي تاكسي المدينة',
        category: 'services',
        categoryLabel: language === 'en' ? 'Transport' : 'عمل وخدمات',
        tagline:
          language === 'en'
            ? 'Authorized Captain portal for passenger fares'
            : 'تطبيق الكباتن المعتمدين لاستلام طلبات التوصيل',
        description:
          language === 'en'
            ? 'Independent app for Taxi Captains: submit your driver application for Admin approval, accept passenger rides, update trip progress, and earn bank payouts.'
            : 'تطبيق مستقل لسائقي التاكسي: قدّم طلب انضمام كسائق للإدارة، وبعد الموافقة استعرض طلبات الركاب، حدّث حالة الرحلة، واستلم الأجرة في حسابك البنكي.',
        highlights: [
          language === 'en' ? 'Admin-approved driver verification gate' : 'نظام اعتماد وموافقة الإدارة قبل القيادة',
          language === 'en' ? 'Live fare board & instant bank earnings' : 'استلام رحلات الركاب وتحويل الأجرة بنكياً',
        ],
        rating: '4.9',
        reviewsLabel: '920',
        size: '30 MB',
        featured: true,
      },
      {
        id: 'notes',
        installableId: 'notes',
        phoneAppId: 'notes',
        name: copy.appNames.notes,
        developer: language === 'en' ? 'Apple City Productivity' : 'تطبيقات المدينة الذكية',
        category: 'services',
        categoryLabel: language === 'en' ? 'Productivity' : 'إنتاجية',
        tagline:
          language === 'en'
            ? 'Notes, pinned memos & interactive task checklists'
            : 'تدوين الملاحظات وقوائم المهام التفاعلية',
        description:
          language === 'en'
            ? 'Write personal memos, color-code and pin important notes, and track interactive daily checklists synced to your cloud account.'
            : 'دوّن ملاحظاتك الشخصية، رتّبها بالألوان وثبّت المهم منها في الأعلى، مع قوائم مهام تفاعلية محفوظة سحابياً في حسابك.',
        highlights: [
          language === 'en' ? 'Interactive task checklists & progress tracking' : 'قوائم مهام تفاعلية مع عداد الإنجاز',
          language === 'en' ? 'Pin notes, color tags & cloud sync' : 'تثبيت الملاحظات وتصنيفها بالألوان ومزامنتها سحابياً',
        ],
        rating: '4.9',
        reviewsLabel: '1.6K',
        size: '18 MB',
        featured: true,
      },
      {
        id: 'maps',
        phoneAppId: 'maps',
        name: copy.appNames.maps,
        developer: cityName,
        category: 'services',
        categoryLabel: language === 'en' ? 'Navigation' : 'خرائط',
        tagline:
          language === 'en' ? 'City landmarks, banks, police & hospitals' : 'خريطة المدينة والمعالم والخدمات',
        description:
          language === 'en'
            ? 'Interactive city map with zoom, search, and 16 landmark categories.'
            : 'استكشف خريطة المدينة التفاعلية مع البحث والتصنيف لـ 16 فئة من المعالم والمراكز الحيوية.',
        highlights: [
          language === 'en' ? '16 landmark categories' : '16 تصنيفاً للمعالم والمنشآت',
          language === 'en' ? 'Zoom, pan & instant search' : 'تكبير وتحريك وبحث فوري عن المواقع',
        ],
        rating: '4.9',
        reviewsLabel: '2.1K',
        size: copy.store.installed,
        builtIn: true,
      },
      {
        id: 'bank',
        phoneAppId: 'bank',
        name: copy.appNames.bank,
        developer: language === 'en' ? 'Central Bank' : 'المصرف الحكومي',
        category: 'services',
        categoryLabel: language === 'en' ? 'Finance' : 'خدمات',
        tagline:
          language === 'en' ? 'Instant transfers & shared accounts' : 'تحويلات فورية وحسابات مشتركة',
        description:
          language === 'en'
            ? 'Manage personal balance, shared ministry/gang accounts, and instant transfers.'
            : 'إدارة رصيدك البنكي الشخصي وحسابات الوزارات والعصابات المخوّل بها.',
        highlights: [language === 'en' ? 'Instant National ID transfers' : 'تحويل فوري بالرقم الوطني'],
        rating: '4.8',
        reviewsLabel: '3.1K',
        size: copy.store.installed,
        builtIn: true,
      },
      {
        id: 'messages',
        phoneAppId: 'messages',
        name: copy.appNames.messages,
        developer: 'iOS Messaging',
        category: 'social',
        categoryLabel: language === 'en' ? 'Social' : 'اجتماعي',
        tagline:
          language === 'en' ? 'Instant chats, groups & read receipts' : 'رسائل فورية ومجموعات وعلامات قراءة',
        description:
          language === 'en'
            ? 'Private & group chats with live online status and blue read receipts.'
            : 'محادثات خاصة ومجموعات سريعة مع مؤشر القراءة الأزرق وحالة الاتصال الفورية.',
        highlights: [language === 'en' ? 'WhatsApp-style read receipts' : 'علامات تسليم وقراءة حقيقية'],
        rating: '4.9',
        reviewsLabel: '2.8K',
        size: copy.store.installed,
        builtIn: true,
      },
      {
        id: 'dark_chat',
        phoneAppId: 'dark_chat',
        name: copy.appNames.dark_chat,
        developer: 'ANON // E2E',
        category: 'social',
        categoryLabel: language === 'en' ? 'Encrypted' : 'مشفر',
        tagline:
          language === 'en'
            ? 'Anonymous invite-only encrypted terminal chat'
            : 'دردشة سرية مشفرة بأسماء مستعارة وأكواد دعوة',
        description:
          language === 'en'
            ? 'Create or join encrypted rooms using invite codes with automatic random aliases and zero read receipts.'
            : 'أنشئ غرفاً مشفرة أو انضم عبر كود خاص بأسماء مستعارة عشوائية وبدون كشف الهوية أو إشعارات قراءة.',
        highlights: [
          language === 'en' ? 'Automatic random masked aliases' : 'أسماء مستعارة عشوائية تحفظ سرية الهوية',
          language === 'en' ? 'Invite-code channels with local cache' : 'قنوات بأكواد دعوة مع حفظ محلي سريع',
        ],
        rating: '4.9',
        reviewsLabel: '940',
        size: copy.store.installed,
        builtIn: true,
      },
      {
        id: 'reports',
        phoneAppId: 'reports',
        name: copy.appNames.reports,
        developer: '911 Dispatch',
        category: 'gov',
        categoryLabel: language === 'en' ? 'Gov' : 'حكومي',
        tagline: language === 'en' ? 'Emergency Police & EMS reports' : 'إبلاغ فوري للشرطة والإسعاف',
        description:
          language === 'en'
            ? 'Submit 911 emergency reports directly to Police and Health dispatch.'
            : 'رفع بلاغات فورية لوزارة الداخلية ووزارة الصحة ومتابعة استلامها.',
        highlights: [language === 'en' ? 'Live dispatch status' : 'متابعة حالة البلاغ لحظياً'],
        rating: '4.9',
        reviewsLabel: '1.5K',
        size: copy.store.installed,
        builtIn: true,
      },
      {
        id: 'identity',
        phoneAppId: 'identity',
        name: copy.appNames.identity,
        developer: language === 'en' ? 'Civil Registry' : 'الأحوال المدنية',
        category: 'gov',
        categoryLabel: language === 'en' ? 'Gov' : 'حكومي',
        tagline: language === 'en' ? 'Digital National ID & Assets' : 'البطاقة الرسمية والسجل المدني',
        description:
          language === 'en'
            ? 'Export your official dark National ID card image and inspect assets.'
            : 'عرض بطاقة الهوية الوطنية الرقمية وتصديرها كصورة مع استعراض الأملاك والتقارير.',
        highlights: [language === 'en' ? 'Exportable ID card PNG' : 'توليد بطاقة هوية رسمية داكنة'],
        rating: '4.8',
        reviewsLabel: '2.0K',
        size: copy.store.installed,
        builtIn: true,
      },
      {
        id: 'settings',
        phoneAppId: 'settings',
        name: copy.appNames.settings,
        developer: 'iOS System',
        category: 'services',
        categoryLabel: language === 'en' ? 'System' : 'خدمات',
        tagline:
          language === 'en' ? 'PIN, Dark Theme, Language & Wallpaper' : 'الرمز، المظهر الداكن، اللغة، والخلفيات',
        description:
          language === 'en'
            ? 'Customize Lock PIN, Arabic/English language, avatar, sounds, and wallpaper.'
            : 'تخصيص رمز قفل الشاشة، المظهر الداكن، لغة الهاتف، الأصوات، الصورة الشخصية والخلفيات.',
        highlights: [language === 'en' ? 'Synced across sessions' : 'مزامنة سحابية فورية'],
        rating: '4.9',
        reviewsLabel: '1.1K',
        size: copy.store.installed,
        builtIn: true,
      },
    ],
    [cityName, copy, language]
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
        app.categoryLabel.toLowerCase().includes(q)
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
    setProgress(20);
    setInstallingId(app.installableId);
  };

  const categories: { id: StoreCategory; label: string }[] = [
    { id: 'all', label: language === 'en' ? 'All' : 'الكل' },
    { id: 'social', label: language === 'en' ? 'Social' : 'اجتماعي' },
    { id: 'gov', label: language === 'en' ? 'Gov' : 'حكومي' },
    { id: 'services', label: language === 'en' ? 'Services' : 'خدمات' },
  ];

  const renderActionButton = (app: StoreAppItem, fullWidth = false) => {
    const installed = isInstalled(app);
    const currentlyInstalling =
      app.installableId !== undefined && installingId === app.installableId;

    if (currentlyInstalling) {
      return (
        <div className={fullWidth ? 'w-full space-y-1.5' : 'w-20 shrink-0 space-y-1'}>
          <div className="flex items-center justify-between text-[10px]">
            <span className="text-blue-500 font-bold">
              {language === 'en' ? 'Installing' : 'جاري التثبيت'}
            </span>
            <span className="font-mono-tabular">{progress}%</span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-blue-500 transition-all duration-150"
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
            fullWidth ? 'w-full min-h-[44px]' : 'px-4 min-h-[32px] shrink-0'
          } rounded-full text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
            isDark
              ? 'bg-slate-800 hover:bg-slate-700 text-sky-400'
              : 'bg-slate-200/80 hover:bg-slate-300 text-blue-600'
          }`}
        >
          <span>{copy.store.open}</span>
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
          fullWidth ? 'w-full min-h-[44px]' : 'px-4 min-h-[32px] shrink-0'
        } rounded-full bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-xs font-extrabold text-white flex items-center justify-center gap-1.5 transition-colors shadow-sm whitespace-nowrap`}
      >
        <Download className="w-3.5 h-3.5" />
        <span>{copy.store.get}</span>
      </button>
    );
  };

  return (
    <div
      className={`flex-1 flex flex-col overflow-hidden relative ${
        isDark ? 'bg-[#000000] text-white' : 'bg-[#F2F2F7] text-slate-900'
      }`}
    >
      {/* Top Bar */}
      <div
        className={`px-4 pt-3 pb-2.5 border-b space-y-2.5 shrink-0 backdrop-blur-xl ${
          isDark ? 'bg-[#1C1C1E]/85 border-white/10' : 'bg-white/85 border-slate-200/90'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className={`w-8 h-8 flex items-center justify-center rounded-full shrink-0 transition-colors ${
                isDark
                  ? 'bg-white/10 text-slate-200 hover:bg-white/20'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
              aria-label="Back"
            >
              <ArrowRight className={`w-4 h-4 ${language === 'en' ? 'rotate-180' : ''}`} />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#2BB5FF] to-[#0055D4] flex items-center justify-center text-white shadow shrink-0">
                <Store className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-black truncate">{copy.store.title}</h2>
                <p className="text-[10px] opacity-60 truncate">{cityName}</p>
              </div>
            </div>
          </div>
          <span className="text-[11px] font-mono-tabular opacity-60 shrink-0">
            {catalog.length}
          </span>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="w-4 h-4 opacity-40 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              language === 'en' ? 'Search App Store...' : 'ابحث عن التطبيقات والخدمات...'
            }
            className={`w-full min-h-[36px] pr-9 pl-8 py-1.5 rounded-xl border text-xs focus:outline-none focus:border-blue-500 ${
              isDark
                ? 'bg-[#090D16] border-slate-800 text-white placeholder:text-slate-500'
                : 'bg-slate-100 border-slate-200 text-slate-900 placeholder:text-slate-400'
            }`}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute left-2 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 p-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Category Filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 ${
                category === cat.id
                  ? isDark
                    ? 'bg-white text-slate-950 shadow'
                    : 'bg-blue-600 text-white shadow'
                  : isDark
                  ? 'bg-[#090D16] border border-slate-800 text-slate-400'
                  : 'bg-slate-100 border border-slate-200 text-slate-600'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-5">
        {category === 'all' && !searchQuery.trim() && (
          <div className="space-y-3">
            <div className="p-4 rounded-2xl bg-gradient-to-br from-rose-950/90 via-[#1b1636] to-[#0F1624] border border-pink-500/30 text-white shadow-xl space-y-2.5">
              <div className="flex items-center justify-between text-[10px]">
                <span className="inline-flex items-center gap-1 font-extrabold text-pink-300">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{language === 'en' ? "EDITORS' CHOICE" : 'اختيار المحررين'}</span>
                </span>
                <span className="text-slate-400">TikBook Live</span>
              </div>
              <div>
                <h3 className="text-sm font-black">
                  {language === 'en'
                    ? 'TikBook Live 2D Stage Upgraded!'
                    : 'التيك بوك لايف وصل الآن بتحديثه الجديد!'}
                </h3>
                <p className="text-[11px] text-slate-300 leading-relaxed mt-1">
                  {language === 'en'
                    ? 'New characters, live viewer counters, floating hearts, and instant gifts.'
                    : 'بثوث مباشرة تفاعلية بشخصيات جديدة وعداد مشاهدين حيّ وهدايا مرتبطة بالبنك.'}
                </p>
              </div>
              <div className="pt-1 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <IosAppIcon appId="tikbook" size="sm" />
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold truncate">{copy.appNames.tikbook}</p>
                    <p className="text-[10px] text-slate-300 truncate">46 MB</p>
                  </div>
                </div>
                {renderActionButton(catalog[0])}
              </div>
            </div>

            {/* Quick Strip */}
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {featuredApps.map((app) => {
                const installed = isInstalled(app);
                return (
                  <button
                    key={`feat-${app.id}`}
                    type="button"
                    onClick={() => setSelectedApp(app)}
                    className={`w-36 shrink-0 p-3 rounded-2xl border text-start flex flex-col justify-between gap-2.5 transition-colors ${
                      isDark
                        ? 'bg-[#111827] border-slate-800/90 hover:border-slate-700'
                        : 'bg-white border-slate-200 hover:border-slate-300 shadow-sm'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <IosAppIcon appId={app.id} size="sm" />
                      <span className="text-[10px] font-mono-tabular text-amber-500 font-bold inline-flex items-center gap-0.5">
                        <Star className="w-2.5 h-2.5 fill-amber-500" />
                        {app.rating}
                      </span>
                    </div>
                    <div>
                      <p className="text-xs font-extrabold truncate">{app.name}</p>
                      <p className="text-[10px] opacity-60 truncate mt-0.5">
                        {app.categoryLabel} · {installed ? copy.store.installed : app.size}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Store Apps List */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold">
              {category === 'all'
                ? language === 'en'
                  ? 'All Apps'
                  : 'جميع التطبيقات'
                : categories.find((c) => c.id === category)?.label}
            </h3>
            <span className="text-[10px] font-mono-tabular opacity-60">{filteredApps.length}</span>
          </div>

          <div
            className={`divide-y rounded-2xl border overflow-hidden ${
              isDark
                ? 'divide-slate-800/70 bg-[#111827] border-slate-800/90'
                : 'divide-slate-200 bg-white border-slate-200 shadow-sm'
            }`}
          >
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
                  className={`p-3 transition-colors cursor-pointer flex items-center gap-3 ${
                    isDark ? 'hover:bg-slate-800/40' : 'hover:bg-slate-50'
                  }`}
                >
                  <span className="w-4 text-[11px] font-mono-tabular font-bold opacity-40 text-center shrink-0">
                    {index + 1}
                  </span>
                  <IosAppIcon appId={app.id} size="md" />
                  <div className="min-w-0 flex-1">
                    <h4 className="text-xs font-extrabold truncate">{app.name}</h4>
                    <p className="text-[10px] opacity-60 truncate mt-0.5">{app.tagline}</p>
                    <div className="flex items-center gap-1.5 mt-1 text-[10px] opacity-60 font-mono-tabular">
                      <span className="text-amber-500 font-bold inline-flex items-center gap-0.5">
                        <Star className="w-2.5 h-2.5 fill-amber-500" />
                        {app.rating}
                      </span>
                      <span>·</span>
                      <span className="font-sans">{app.categoryLabel}</span>
                      <span>·</span>
                      <span>{installed ? copy.store.installed : app.size}</span>
                    </div>
                  </div>
                  {renderActionButton(app)}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* App Detail Sheet */}
      {selectedApp && (
        <div
          className="absolute inset-0 z-30 bg-black/70 backdrop-blur-sm flex items-end justify-center"
          onClick={() => setSelectedApp(null)}
        >
          <div
            className={`w-full max-h-[85%] overflow-y-auto rounded-t-3xl border-t p-4 space-y-4 shadow-2xl ${
              isDark ? 'bg-[#111827] border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="inline-flex items-center gap-1 text-xs font-bold opacity-75 hover:opacity-100"
              >
                <ChevronLeft className={`w-4 h-4 ${language === 'ar' ? 'rotate-180' : ''}`} />
                <span>{copy.store.title}</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="p-1.5 rounded-lg bg-black/10 dark:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-3.5">
              <IosAppIcon appId={selectedApp.id} size="lg" />
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-black truncate">{selectedApp.name}</h3>
                <p className="text-xs text-blue-500 truncate mt-0.5">{selectedApp.developer}</p>
                <p className="text-[11px] opacity-60 mt-0.5">{selectedApp.tagline}</p>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs opacity-80 leading-relaxed">{selectedApp.description}</p>
            </div>

            <div className="space-y-1.5">
              {selectedApp.highlights.map((h) => (
                <div key={h} className="flex items-start gap-2 text-xs opacity-85">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{h}</span>
                </div>
              ))}
            </div>

            <div className="pt-1 space-y-2">
              {renderActionButton(selectedApp, true)}
              {!isAdminSession &&
                selectedApp.installableId &&
                isInstalled(selectedApp) &&
                onUninstallApp && (
                  <button
                    type="button"
                    onClick={() => {
                      onUninstallApp(selectedApp.installableId!);
                      setSelectedApp(null);
                    }}
                    className="w-full min-h-[40px] rounded-full border border-rose-500/30 bg-rose-500/10 text-rose-500 text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{copy.store.uninstall}</span>
                  </button>
                )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

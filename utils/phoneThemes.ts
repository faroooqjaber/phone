import { PhoneLanguage, PhoneTimeFormat, PhoneWallpaperId } from '../types/mdt';
import wpIosTitanium from '../assets/images/wallpaper_ios_glass_1796651286200.jpg';
import wpCityNight from '../assets/images/wallpaper_city_night_1796651286519.jpg';
import wpSupercarNight from '../assets/images/wallpaper_supercar_night_1796651286598.jpg';
import wpAlpineDusk from '../assets/images/wallpaper_alpine_dusk_1796651287394.jpg';
import wpOceanHorizon from '../assets/images/wallpaper_ocean_horizon_1796651285869.jpg';
import wpDesertStars from '../assets/images/wallpaper_desert_stars_1796651287923.jpg';
import wpCoastalHighway from '../assets/images/wallpaper_coastal_highway_1797012283452.jpg';
import wpMistyForest from '../assets/images/wallpaper_misty_pine_forest_1797012283689.jpg';
import wpMilkyWayLake from '../assets/images/wallpaper_milky_way_lake_1797012284406.jpg';
import wpRainyAvenue from '../assets/images/wallpaper_rainy_street_night_1797012284884.jpg';
import wpBlackSand from '../assets/images/wallpaper_black_sand_waves_1797012284811.jpg';
import wpMountainPass from '../assets/images/wallpaper_mountain_pass_dusk_1797012285425.jpg';

export interface WallpaperOption {
  id: PhoneWallpaperId;
  name: string;
  nameEn: string;
  subtitle: string;
  subtitleEn: string;
  className: string;
  previewClass: string;
  accentRing: string;
  imageUrl: string;
}

export const PHONE_WALLPAPERS: WallpaperOption[] = [
  {
    id: 'ios-titanium',
    name: 'تيتانيوم iOS الأصلي',
    nameEn: 'iOS Titanium Glass',
    subtitle: 'تموجات زجاجية زرقاء وتيتانيوم داكن',
    subtitleEn: 'Sculpted deep sapphire & titanium waves',
    className: 'wallpaper-photo-base',
    previewClass: 'bg-[#05070d]',
    accentRing: 'ring-sky-400',
    imageUrl: wpIosTitanium,
  },
  {
    id: 'city-night',
    name: 'أفق المدينة ليلاً',
    nameEn: 'City Skyline Night',
    subtitle: 'أضواء الأبراج وانعكاس الواجهة البحرية',
    subtitleEn: 'High-rise city lights over calm water',
    className: 'wallpaper-photo-base',
    previewClass: 'bg-[#05070d]',
    accentRing: 'ring-amber-400',
    imageUrl: wpCityNight,
  },
  {
    id: 'rainy-avenue',
    name: 'جادة المطر الليلية',
    nameEn: 'Rainy City Avenue',
    subtitle: 'انعكاسات الأضواء على شوارع المدينة بعد المطر',
    subtitleEn: 'Wet asphalt streetlights & urban skyline',
    className: 'wallpaper-photo-base',
    previewClass: 'bg-[#05070d]',
    accentRing: 'ring-amber-300',
    imageUrl: wpRainyAvenue,
  },
  {
    id: 'supercar-night',
    name: 'الشارع الليلي والسباق',
    nameEn: 'Midnight Supercar',
    subtitle: 'أضواء النيون وإسفلت المدينة ليلاً',
    subtitleEn: 'Rain-slicked midnight avenue reflections',
    className: 'wallpaper-photo-base',
    previewClass: 'bg-[#05070d]',
    accentRing: 'ring-rose-400',
    imageUrl: wpSupercarNight,
  },
  {
    id: 'milky-way-lake',
    name: 'مجرة درب التبانة والبحيرة',
    nameEn: 'Milky Way Lake',
    subtitle: 'سماء مرصعة بالنجوم تنعكس فوق بحيرة جبلية',
    subtitleEn: 'Starry night sky reflected on alpine lake',
    className: 'wallpaper-photo-base',
    previewClass: 'bg-[#05070d]',
    accentRing: 'ring-indigo-400',
    imageUrl: wpMilkyWayLake,
  },
  {
    id: 'desert-stars',
    name: 'صحراء النجوم الذهبية',
    nameEn: 'Desert Starlight',
    subtitle: 'كثبان رملية تحت سماء المجرة الصافية',
    subtitleEn: 'Golden dunes beneath starry night sky',
    className: 'wallpaper-photo-base',
    previewClass: 'bg-[#05070d]',
    accentRing: 'ring-amber-300',
    imageUrl: wpDesertStars,
  },
  {
    id: 'alpine-dusk',
    name: 'قمم الألب عند الغسق',
    nameEn: 'Alpine Dusk Peaks',
    subtitle: 'جبال ثلجية وسماء بنفسجية صافية',
    subtitleEn: 'Twilight snow peaks in violet mist',
    className: 'wallpaper-photo-base',
    previewClass: 'bg-[#05070d]',
    accentRing: 'ring-indigo-400',
    imageUrl: wpAlpineDusk,
  },
  {
    id: 'mountain-pass',
    name: 'طريق الممر الجبلي',
    nameEn: 'Granite Mountain Pass',
    subtitle: 'منعطفات الطريق بين القمم الجبلية عند الغروب',
    subtitleEn: 'Winding alpine road at late twilight',
    className: 'wallpaper-photo-base',
    previewClass: 'bg-[#05070d]',
    accentRing: 'ring-orange-400',
    imageUrl: wpMountainPass,
  },
  {
    id: 'coastal-highway',
    name: 'طريق الساحل البحري',
    nameEn: 'Coastal Cliff Highway',
    subtitle: 'طريق ساحلي متعرج على جرف البحر وقت الغسق',
    subtitleEn: 'Winding cliffside road above dark ocean',
    className: 'wallpaper-photo-base',
    previewClass: 'bg-[#05070d]',
    accentRing: 'ring-sky-400',
    imageUrl: wpCoastalHighway,
  },
  {
    id: 'ocean-horizon',
    name: 'أفق المحيط والأمواج',
    nameEn: 'Ocean Twilight',
    subtitle: 'شاطئ هادئ ومياه تركوازية عميقة',
    subtitleEn: 'Serene dark ocean tide at blue hour',
    className: 'wallpaper-photo-base',
    previewClass: 'bg-[#05070d]',
    accentRing: 'ring-cyan-400',
    imageUrl: wpOceanHorizon,
  },
  {
    id: 'black-sand-beach',
    name: 'شاطئ الرمال البركانية',
    nameEn: 'Volcanic Black Shore',
    subtitle: 'أمواج المحيط البيضاء فوق الرمال البركانية السوداء',
    subtitleEn: 'Atlantic waves on dark basalt coastline',
    className: 'wallpaper-photo-base',
    previewClass: 'bg-[#05070d]',
    accentRing: 'ring-slate-300',
    imageUrl: wpBlackSand,
  },
  {
    id: 'misty-forest',
    name: 'غابة الصنوبر والضباب',
    nameEn: 'Misty Pine Ridge',
    subtitle: 'أشجار الصنوبر الداكنة وسط ضباب الفجر',
    subtitleEn: 'Evergreen forest ridges veiled in dawn mist',
    className: 'wallpaper-photo-base',
    previewClass: 'bg-[#05070d]',
    accentRing: 'ring-emerald-400',
    imageUrl: wpMistyForest,
  },
];

export function getWallpaperOption(wallpaperId?: string): WallpaperOption {
  return PHONE_WALLPAPERS.find((w) => w.id === wallpaperId) ?? PHONE_WALLPAPERS[0];
}

export function getWallpaperClass(wallpaperId?: string): string {
  return getWallpaperOption(wallpaperId).className;
}

export function getWallpaperImageUrl(wallpaperId?: string): string | null {
  return getWallpaperOption(wallpaperId).imageUrl ?? null;
}

const PHONE_TIME_FORMAT_KEY = 'mdt_phone_time_format_v1';

export function getSavedPhoneTimeFormat(): PhoneTimeFormat {
  try {
    const raw = localStorage.getItem(PHONE_TIME_FORMAT_KEY);
    if (raw === '12h' || raw === '24h') return raw;
  } catch {
    // ignore storage access issues
  }
  return '12h';
}

export function savePhoneTimeFormat(format: PhoneTimeFormat): void {
  try {
    localStorage.setItem(PHONE_TIME_FORMAT_KEY, format);
  } catch {
    // ignore storage access issues
  }
}

export function formatPhoneClockParts(
  date: Date,
  timeFormat: PhoneTimeFormat,
  language: PhoneLanguage = 'ar'
): { time: string; period: string } {
  const hours24 = date.getHours();
  const minutesStr = String(date.getMinutes()).padStart(2, '0');
  if (timeFormat === '24h') {
    const hoursStr = String(hours24).padStart(2, '0');
    return { time: `${hoursStr}:${minutesStr}`, period: '' };
  }
  const isPm = hours24 >= 12;
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  const period = language === 'en' ? (isPm ? 'PM' : 'AM') : isPm ? 'م' : 'ص';
  return {
    time: `${hours12}:${minutesStr}`,
    period,
  };
}

export function formatPhoneClockTime(
  date: Date,
  timeFormat: PhoneTimeFormat,
  language: PhoneLanguage = 'ar'
): string {
  const parts = formatPhoneClockParts(date, timeFormat, language);
  return parts.period ? `${parts.time} ${parts.period}` : parts.time;
}

export interface AvatarPreset {
  id: string;
  label: string;
  bgClass: string;
  textClass: string;
  ringColor: string;
  accentHex: [string, string];
  glyph: 'crown' | 'shield' | 'flame' | 'star' | 'gem' | 'bolt' | 'feather' | 'compass';
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  {
    id: 'preset:sapphire',
    label: 'أزرق ملكي',
    bgClass: 'bg-gradient-to-br from-sky-400 via-blue-600 to-indigo-900',
    textClass: 'text-white',
    ringColor: 'ring-sky-400/50',
    accentHex: ['#38bdf8', '#1d4ed8'],
    glyph: 'shield',
  },
  {
    id: 'preset:emerald',
    label: 'زمردي',
    bgClass: 'bg-gradient-to-br from-emerald-400 via-teal-600 to-emerald-950',
    textClass: 'text-white',
    ringColor: 'ring-emerald-400/50',
    accentHex: ['#34d399', '#0f766e'],
    glyph: 'compass',
  },
  {
    id: 'preset:amber',
    label: 'ذهبي',
    bgClass: 'bg-gradient-to-br from-amber-300 via-orange-500 to-amber-900',
    textClass: 'text-white',
    ringColor: 'ring-amber-300/50',
    accentHex: ['#fbbf24', '#c2410c'],
    glyph: 'crown',
  },
  {
    id: 'preset:rose',
    label: 'قرمزي',
    bgClass: 'bg-gradient-to-br from-rose-400 via-pink-600 to-rose-950',
    textClass: 'text-white',
    ringColor: 'ring-rose-400/50',
    accentHex: ['#fb7185', '#be185d'],
    glyph: 'flame',
  },
  {
    id: 'preset:violet',
    label: 'أرجواني',
    bgClass: 'bg-gradient-to-br from-violet-400 via-purple-600 to-indigo-950',
    textClass: 'text-white',
    ringColor: 'ring-violet-400/50',
    accentHex: ['#a78bfa', '#6d28d9'],
    glyph: 'gem',
  },
  {
    id: 'preset:slate',
    label: 'فولاذي',
    bgClass: 'bg-gradient-to-br from-slate-500 via-slate-700 to-slate-950',
    textClass: 'text-slate-100',
    ringColor: 'ring-slate-400/40',
    accentHex: ['#94a3b8', '#0f172a'],
    glyph: 'star',
  },
  {
    id: 'preset:cyber',
    label: 'نيون سماوي',
    bgClass: 'bg-gradient-to-br from-cyan-400 via-sky-600 to-slate-950',
    textClass: 'text-white',
    ringColor: 'ring-cyan-400/50',
    accentHex: ['#22d3ee', '#0369a1'],
    glyph: 'bolt',
  },
  {
    id: 'preset:gold_vip',
    label: 'ملكي فاخر',
    bgClass: 'bg-gradient-to-br from-yellow-300 via-amber-600 to-stone-950',
    textClass: 'text-white',
    ringColor: 'ring-yellow-400/55',
    accentHex: ['#fde047', '#92400e'],
    glyph: 'feather',
  },
];

export function compressImageFile(
  file: File,
  maxDim = 180,
  quality = 0.72
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذر قراءة ملف الصورة.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('ملف الصورة غير صالح.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * ratio));
        const h = Math.max(1, Math.round(img.height * ratio));
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('تعذر معالجة الصورة.'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.src = String(reader.result ?? '');
    };
    reader.readAsDataURL(file);
  });
}

const MAX_CLOUD_VIDEO_DATA_URI_CHARS = 680_000;
const VIDEO_CHUNK_CHAR_SIZE = 600_000;
const MAX_DIRECT_CLOUD_BYTES = 4.5 * 1024 * 1024;
const MAX_UPLOAD_VIDEO_BYTES = 25 * 1024 * 1024;
const MAX_CHUNKS_COUNT = 14;

export interface PreparedTikbookVideo {
  previewUrl: string;
  mimeType: string;
  inlineDataUrl?: string;
  chunks?: string[];
  width: number;
  height: number;
  durationSeconds: number;
  finalSizeBytes: number;
}

const ALLOWED_VIDEO_EXTENSIONS = /\.(mp4|webm|mov|m4v|ogv|ogg)$/i;
const BANNED_VIDEO_EXTENSIONS = /\.(avi|mkv|wmv|flv|3gp|ts|vob)$/i;

function inferVideoMimeType(file: File): string {
  if (file.type && file.type.startsWith('video/')) {
    return file.type;
  }
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.webm')) return 'video/webm';
  if (lower.endsWith('.mov')) return 'video/quicktime';
  if (lower.endsWith('.ogv') || lower.endsWith('.ogg')) return 'video/ogg';
  return 'video/mp4';
}

export function validateVideoFileCandidate(file: File): { mimeType: string } {
  if (!file || file.size <= 0) {
    throw new Error('ملف الفيديو المختار فارغ أو تالف.');
  }
  if (BANNED_VIDEO_EXTENSIONS.test(file.name)) {
    throw new Error(
      'صيغة هذا الملف غير مدعومة للتشغيل المباشر في المتصفح. يرجى اختيار ملف MP4 أو WebM أو MOV.'
    );
  }
  const hasVideoMime = Boolean(file.type && file.type.startsWith('video/'));
  const hasVideoExt = ALLOWED_VIDEO_EXTENSIONS.test(file.name);
  if (!hasVideoMime && !hasVideoExt) {
    throw new Error(
      'الملف المختار ليس فيديو صالحاً. الصيغ المدعومة هي: MP4 و WebM و MOV.'
    );
  }
  if (file.size > MAX_UPLOAD_VIDEO_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    throw new Error(
      `حجم الفيديو (${sizeMb} ميجابايت) يتجاوز الحد الأقصى المسموح به (25 ميجابايت). يرجى اختيار مقطع أصغر أو وضع رابط فيديو مباشر.`
    );
  }
  return { mimeType: inferVideoMimeType(file) };
}

export async function probePlayableVideoSource(
  src: string,
  options: { isRemoteUrl?: boolean; timeoutMs?: number } = {}
): Promise<{ width: number; height: number; duration: number }> {
  const { isRemoteUrl = false, timeoutMs = 8500 } = options;
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = isRemoteUrl ? 'metadata' : 'auto';
  video.style.position = 'fixed';
  video.style.left = '-9999px';
  video.style.top = '0';
  video.style.width = '4px';
  video.style.height = '4px';
  video.style.opacity = '0.001';
  video.style.pointerEvents = 'none';
  document.body.appendChild(video);

  try {
    return await new Promise<{ width: number; height: number; duration: number }>(
      (resolve, reject) => {
        let settled = false;
        const cleanup = () => {
          window.clearTimeout(timer);
          video.onloadeddata = null;
          video.onloadedmetadata = null;
          video.onerror = null;
        };

        const finishSuccess = () => {
          if (settled) return;
          const w = video.videoWidth || 0;
          const h = video.videoHeight || 0;
          if (w <= 0 || h <= 0) {
            settled = true;
            cleanup();
            reject(
              new Error(
                isRemoteUrl
                  ? 'هذا الرابط لا يحتوي على مسار فيديو قابل للعرض.'
                  : 'تعذر فك تشفير صورة الفيديو. تأكد أن الملف بترميز H.264 (MP4) أو WebM.'
              )
            );
            return;
          }
          settled = true;
          cleanup();
          resolve({
            width: w,
            height: h,
            duration: Number.isFinite(video.duration) ? video.duration : 0,
          });
        };

        const timer = window.setTimeout(() => {
          if (settled) return;
          settled = true;
          cleanup();
          reject(
            new Error(
              isRemoteUrl
                ? 'انتهت مهلة التحقق من رابط الفيديو. تأكد من أن الرابط مباشر وسريع الاستجابة.'
                : 'تعذر تحميل معاينة الفيديو في المهلة المحددة. يرجى تجربة ملف MP4 أو WebM آخر.'
            )
          );
        }, timeoutMs);

        video.onloadeddata = finishSuccess;
        video.onloadedmetadata = () => {
          if (isRemoteUrl && video.videoWidth > 0) {
            finishSuccess();
          }
        };
        video.onerror = () => {
          if (settled) return;
          settled = true;
          cleanup();
          reject(
            new Error(
              isRemoteUrl
                ? 'تعذر تشغيل هذا الرابط داخل مشغل الفيديو. تأكد أنه رابط مباشر لملف MP4/WebM صالح أو رابط YouTube / Vimeo.'
                : 'ترميز هذا الفيديو غير مدعوم للتشغيل في المتصفح الحالي (مثل بعض ملفات MOV/HEVC). يرجى تحويله إلى MP4 (H.264) أو WebM.'
            )
          );
        };

        video.src = src;
        video.load();
      }
    );
  } finally {
    video.pause();
    video.removeAttribute('src');
    video.load();
    video.remove();
  }
}

function readBlobAsDataUrlWithProgress(
  blob: Blob,
  onProgress?: (fraction: number) => void
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذر قراءة بيانات الفيديو من الجهاز.'));
    reader.onprogress = (ev) => {
      if (ev.lengthComputable && ev.total > 0 && onProgress) {
        onProgress(Math.min(1, ev.loaded / ev.total));
      }
    };
    reader.onload = () => {
      const res = String(reader.result ?? '');
      if (!res || !res.includes(',')) {
        reject(new Error('تعذر تحويل ملف الفيديو للقراءة السحابية.'));
        return;
      }
      onProgress?.(1);
      resolve(res);
    };
    reader.readAsDataURL(blob);
  });
}

function splitBase64IntoChunks(dataUrl: string): {
  mimeType: string;
  inlineDataUrl?: string;
  chunks?: string[];
} {
  const commaIdx = dataUrl.indexOf(',');
  const header = commaIdx >= 0 ? dataUrl.slice(0, commaIdx) : 'data:video/mp4;base64';
  const mimeMatch = /^data:([^;]+)/i.exec(header);
  const mimeType = mimeMatch?.[1] || 'video/mp4';

  if (dataUrl.length <= MAX_CLOUD_VIDEO_DATA_URI_CHARS) {
    return { mimeType, inlineDataUrl: dataUrl };
  }

  const base64Body = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const chunks: string[] = [];
  for (let i = 0; i < base64Body.length; i += VIDEO_CHUNK_CHAR_SIZE) {
    chunks.push(base64Body.slice(i, i + VIDEO_CHUNK_CHAR_SIZE));
  }
  if (chunks.length > MAX_CHUNKS_COUNT) {
    throw new Error(
      'حجم الفيديو النهائي أكبر من السعة السحابية المسموحة (~6 ميجابايت). يرجى اختيار مقطع أقصر أو وضع رابط فيديو مباشر.'
    );
  }
  return { mimeType, chunks };
}

export function decodeBase64ChunksToBlobUrl(chunks: string[], mimeType: string): string {
  const combinedBase64 = chunks.join('');
  const binaryStr = atob(combinedBase64);
  const bytes = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i++) {
    bytes[i] = binaryStr.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType || 'video/mp4' });
  return URL.createObjectURL(blob);
}

async function compressLargeVideoForCloud(
  file: File,
  sourceProbe: { width: number; height: number; duration: number },
  onProgress?: (percent: number, stage: string) => void
): Promise<Blob> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error(
      'المتصفح لا يدعم ضغط الفيديوهات الكبيرة (> 4.5 ميجابايت). يرجى اختيار فيديو أصغر من 4.5 ميجابايت أو وضع رابط مباشر.'
    );
  }

  const duration = sourceProbe.duration > 0 ? sourceProbe.duration : 10;
  if (duration > 45) {
    throw new Error(
      `مدة الفيديو (${Math.round(duration)} ثانية) طويلة جداً للملفات الكبيرة. يرجى اختيار مقطع لا يتجاوز 45 ثانية أو وضع رابط فيديو مباشر.`
    );
  }

  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.style.position = 'fixed';
  video.style.left = '-9999px';
  video.style.top = '0';
  video.style.width = '4px';
  video.style.height = '4px';
  video.style.opacity = '0.001';
  video.style.pointerEvents = 'none';
  document.body.appendChild(video);

  try {
    await new Promise<void>((resolve, reject) => {
      const timer = window.setTimeout(
        () => reject(new Error('تعذر تجهيز الفيديو للضغط.')),
        8000
      );
      video.onloadeddata = () => {
        window.clearTimeout(timer);
        resolve();
      };
      video.onerror = () => {
        window.clearTimeout(timer);
        reject(new Error('تعذر قراءة إطارات الفيديو أثناء الضغط.'));
      };
      video.src = objectUrl;
      video.load();
    });

    const srcW = video.videoWidth || sourceProbe.width || 480;
    const srcH = video.videoHeight || sourceProbe.height || 854;
    const maxEdge = 640;
    const scale = Math.min(1, maxEdge / Math.max(srcW, srcH));
    const width = Math.max(160, Math.round((srcW * scale) / 2) * 2);
    const height = Math.max(160, Math.round((srcH * scale) / 2) * 2);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('تعذر تهيئة معالج ضغط الفيديو.');
    }

    const stream = canvas.captureStream(24);
    try {
      const captureFn =
        (video as HTMLVideoElement & { captureStream?: () => MediaStream }).captureStream ||
        (video as HTMLVideoElement & { mozCaptureStream?: () => MediaStream }).mozCaptureStream;
      const sourceStream = captureFn?.call(video);
      const audioTracks = sourceStream?.getAudioTracks?.() ?? [];
      audioTracks.forEach((track) => stream.addTrack(track));
    } catch {
      // Proceed cleanly with video track if audio capture is restricted
    }

    const hasAudio = stream.getAudioTracks().length > 0;
    const mimeCandidates = hasAudio
      ? [
          'video/webm;codecs=vp8,opus',
          'video/webm;codecs=vp9,opus',
          'video/webm',
          'video/mp4',
        ]
      : [
          'video/webm;codecs=vp8',
          'video/webm;codecs=vp9',
          'video/webm',
          'video/mp4',
        ];
    const supportedMime =
      mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? '';

    const targetBitsPerSec = Math.max(
      280_000,
      Math.min(900_000, Math.floor((3_200_000 * 8) / Math.max(duration, 2)))
    );

    const recorder = supportedMime
      ? new MediaRecorder(stream, {
          mimeType: supportedMime,
          videoBitsPerSecond: targetBitsPerSec,
        })
      : new MediaRecorder(stream, { videoBitsPerSecond: targetBitsPerSec });

    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    const recordedBlobPromise = new Promise<Blob>((resolve, reject) => {
      recorder.onstop = () => {
        const outType = supportedMime.split(';')[0] || 'video/webm';
        resolve(new Blob(chunks, { type: outType }));
      };
      recorder.onerror = () => reject(new Error('حدث خطأ أثناء ضغط الفيديو.'));
    });

    ctx.drawImage(video, 0, 0, width, height);
    let rafId = 0;
    const drawFrame = () => {
      if (!video.paused && !video.ended) {
        ctx.drawImage(video, 0, 0, width, height);
        if (duration > 0) {
          const pct = 18 + Math.min(58, Math.round((video.currentTime / duration) * 58));
          onProgress?.(pct, 'جاري ضغط وتحسين الفيديو للجوال...');
        }
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    recorder.start(250);
    video.currentTime = 0;
    await video.play();
    drawFrame();

    await new Promise<void>((resolve) => {
      let stopped = false;
      const finish = () => {
        if (stopped) return;
        stopped = true;
        cancelAnimationFrame(rafId);
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
        resolve();
      };
      video.onended = finish;
      window.setTimeout(finish, Math.min(duration * 1000 + 600, 46000));
    });

    const compressedBlob = await recordedBlobPromise;
    if (compressedBlob.size < 1024) {
      throw new Error(
        'تعذر إنتاج فيديو صالح بعد الضغط. يرجى استخدام مقطع MP4 أصغر من 4.5 ميجابايت أو وضع رابط مباشر.'
      );
    }
    return compressedBlob;
  } finally {
    video.pause();
    video.removeAttribute('src');
    video.load();
    video.remove();
    URL.revokeObjectURL(objectUrl);
  }
}

export async function prepareVideoFileForCloud(
  file: File,
  onProgress?: (percent: number, stage: string) => void
): Promise<PreparedTikbookVideo> {
  onProgress?.(5, 'جاري التحقق من صيغة الفيديو وحجمه...');
  const { mimeType } = validateVideoFileCandidate(file);

  onProgress?.(12, 'جاري فحص قابلية تشغيل الفيديو...');
  const rawObjectUrl = URL.createObjectURL(file);
  let probe: { width: number; height: number; duration: number };
  try {
    probe = await probePlayableVideoSource(rawObjectUrl, { isRemoteUrl: false });
  } finally {
    URL.revokeObjectURL(rawObjectUrl);
  }

  let workingBlob: Blob = file;
  let finalMime = mimeType;

  if (file.size > MAX_DIRECT_CLOUD_BYTES) {
    onProgress?.(18, 'حجم الملف كبير — جاري ضغط الفيديو للجوال...');
    workingBlob = await compressLargeVideoForCloud(file, probe, onProgress);
    finalMime = workingBlob.type || 'video/webm';

    onProgress?.(78, 'جاري التأكد من جودة وتشغيل المقطع المضغوط...');
    const compressedObjUrl = URL.createObjectURL(workingBlob);
    try {
      probe = await probePlayableVideoSource(compressedObjUrl, { isRemoteUrl: false });
    } finally {
      URL.revokeObjectURL(compressedObjUrl);
    }
  }

  onProgress?.(82, 'جاري تجهيز الحزم للرفع السحابي...');
  const dataUrl = await readBlobAsDataUrlWithProgress(workingBlob, (frac) => {
    const basePct = file.size > MAX_DIRECT_CLOUD_BYTES ? 82 : 20;
    const span = file.size > MAX_DIRECT_CLOUD_BYTES ? 14 : 70;
    onProgress?.(basePct + Math.round(frac * span), 'جاري تجهيز ملف الفيديو...');
  });

  const split = splitBase64IntoChunks(dataUrl);
  const previewUrl = URL.createObjectURL(workingBlob);
  onProgress?.(100, 'الفيديو جاهز للنشر!');

  return {
    previewUrl,
    mimeType: split.mimeType || finalMime,
    inlineDataUrl: split.inlineDataUrl,
    chunks: split.chunks,
    width: probe.width,
    height: probe.height,
    durationSeconds: probe.duration,
    finalSizeBytes: workingBlob.size,
  };
}

export function parseEmbedVideoUrl(url: string): string | null {
  try {
    const parsed = new URL(url.trim());
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    let ytId = '';
    if (host === 'youtu.be') {
      ytId = parsed.pathname.slice(1).split('/')[0] ?? '';
    } else if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (parsed.pathname.startsWith('/shorts/')) {
        ytId = parsed.pathname.replace('/shorts/', '').split('/')[0] ?? '';
      } else if (parsed.pathname === '/watch') {
        ytId = parsed.searchParams.get('v') ?? '';
      } else if (parsed.pathname.startsWith('/embed/')) {
        ytId = parsed.pathname.replace('/embed/', '').split('/')[0] ?? '';
      }
    }
    if (ytId && /^[a-zA-Z0-9_-]{6,20}$/.test(ytId)) {
      return `https://www.youtube.com/embed/${ytId}?autoplay=0&controls=1&rel=0&playsinline=1`;
    }
    if (host === 'vimeo.com') {
      const vimeoId = parsed.pathname.replace(/^\/+/, '').split('/')[0] ?? '';
      if (/^\d{5,15}$/.test(vimeoId)) {
        return `https://player.vimeo.com/video/${vimeoId}`;
      }
    }
  } catch {
    // not a valid URL
  }
  return null;
}

export async function validateDirectVideoUrl(rawUrl: string): Promise<string> {
  const clean = rawUrl.trim();
  let parsed: URL;
  try {
    parsed = new URL(clean);
  } catch {
    throw new Error('صيغة الرابط غير صحيحة. يرجى إدخال رابط يبدأ بـ https:// أو http://');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('يجب أن يبدأ رابط الفيديو بـ https:// أو http://');
  }
  if (parseEmbedVideoUrl(clean)) {
    return clean;
  }
  await probePlayableVideoSource(clean, { isRemoteUrl: true, timeoutMs: 8500 });
  return clean;
}

export function formatRelativeTimeAr(isoString: string): string {
  const ms = Date.now() - new Date(isoString).getTime();
  if (Number.isNaN(ms) || ms < 0) return 'الآن';
  const sec = Math.floor(ms / 1000);
  if (sec < 45) return 'الآن';
  const min = Math.floor(sec / 60);
  if (min < 60) return `منذ ${min} د`;
  const hrs = Math.floor(min / 60);
  if (hrs < 24) return `منذ ${hrs} س`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `منذ ${days} ي`;
  return new Intl.DateTimeFormat('ar-SA-u-nu-latn', {
    month: 'short',
    day: 'numeric',
  }).format(new Date(isoString));
}

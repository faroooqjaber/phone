import winBloomImg from '../assets/images/win_wallpaper_bloom_1797444368171.jpg';
import winLakeImg from '../assets/images/win_wallpaper_lake_1797444367501.jpg';
import winDuskImg from '../assets/images/win_wallpaper_dusk_1797444367591.jpg';

export type WindowsWallpaperId = 'win_bloom' | 'win_lake' | 'win_dusk';

export interface WindowsWallpaperOption {
  id: WindowsWallpaperId;
  name: string;
  subtitle: string;
  imageUrl: string;
  fallbackGradient: string;
}

export const WINDOWS_WALLPAPER_STORAGE_KEY = 'mdt_windows_desktop_wallpaper_v1';

export const WINDOWS_WALLPAPERS: WindowsWallpaperOption[] = [
  {
    id: 'win_bloom',
    name: 'تدرج ويندوز الأزرق',
    subtitle: 'خلفية حريرية هادئة بأسلوب Windows 11',
    imageUrl: winBloomImg,
    fallbackGradient:
      'radial-gradient(circle at 60% 42%, #38bdf8 0%, #1d4ed8 46%, #0f172a 100%)',
  },
  {
    id: 'win_lake',
    name: 'بحيرة الجبال الهادئة',
    subtitle: 'منظر طبيعي صباحي مريح للعين',
    imageUrl: winLakeImg,
    fallbackGradient:
      'linear-gradient(180deg, #334155 0%, #1e3a5f 55%, #0f172a 100%)',
  },
  {
    id: 'win_dusk',
    name: 'غسق المحيط والسماء',
    subtitle: 'أمواج زرقاء داكنة هادئة للعمل',
    imageUrl: winDuskImg,
    fallbackGradient:
      'linear-gradient(135deg, #0f172a 0%, #1e3a8a 52%, #0c4a6e 100%)',
  },
];

export function getSavedWindowsWallpaperId(): WindowsWallpaperId {
  try {
    const raw = localStorage.getItem(WINDOWS_WALLPAPER_STORAGE_KEY);
    if (raw === 'win_bloom' || raw === 'win_lake' || raw === 'win_dusk') {
      return raw;
    }
  } catch {
    // ignore storage access errors
  }
  return 'win_bloom';
}

export function saveWindowsWallpaperId(id: WindowsWallpaperId): void {
  try {
    localStorage.setItem(WINDOWS_WALLPAPER_STORAGE_KEY, id);
  } catch {
    // ignore storage access errors
  }
}

export function getWindowsWallpaperById(id: WindowsWallpaperId): WindowsWallpaperOption {
  return WINDOWS_WALLPAPERS.find((w) => w.id === id) ?? WINDOWS_WALLPAPERS[0];
}

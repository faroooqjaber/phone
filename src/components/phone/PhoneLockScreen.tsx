import React, { useEffect, useState } from 'react';
import { Delete, Lock, LogOut } from 'lucide-react';
import {
  PhoneLanguage,
  PhoneThemeMode,
  PhoneTimeFormat,
  PhoneWallpaperId,
} from '../../types/mdt';
import { getPhoneCopy } from '../../utils/phoneI18n';
import {
  formatPhoneClockParts,
  getWallpaperClass,
  getWallpaperImageUrl,
} from '../../utils/phoneThemes';
import { CityEmblem } from '../CityEmblem';
import { AvatarBadge } from './AvatarBadge';

interface PhoneLockScreenProps {
  cityName: string;
  cityLogoUrl?: string;
  ownerName: string;
  ownerNationalId: string;
  expectedPin: string;
  avatarUrl?: string;
  wallpaperId?: PhoneWallpaperId;
  theme: PhoneThemeMode;
  language: PhoneLanguage;
  timeFormat?: PhoneTimeFormat;
  onUnlock: () => void;
  onNotYouLogout: () => void;
}

export const PhoneLockScreen: React.FC<PhoneLockScreenProps> = ({
  cityName,
  cityLogoUrl,
  ownerName,
  ownerNationalId,
  expectedPin,
  avatarUrl,
  wallpaperId,
  language,
  timeFormat = '12h',
  onUnlock,
  onNotYouLogout,
}) => {
  const copy = getPhoneCopy(language);
  const [enteredPin, setEnteredPin] = useState('');
  const [errorShake, setErrorShake] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [now, setNow] = useState(() => new Date());
  const wallpaperImg = getWallpaperImageUrl(wallpaperId);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(timer);
  }, []);

  const clockParts = formatPhoneClockParts(now, timeFormat, language);

  const dateText = new Intl.DateTimeFormat(language === 'en' ? 'en-US' : 'ar-SA', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(now);

  const handleDigit = (digit: string) => {
    if (enteredPin.length >= 4) return;
    setErrorText('');
    const next = enteredPin + digit;
    setEnteredPin(next);

    if (next.length === 4) {
      if (next === expectedPin) {
        setTimeout(() => {
          onUnlock();
        }, 120);
      } else {
        setErrorShake(true);
        setErrorText(copy.wrongPin);
        setTimeout(() => {
          setErrorShake(false);
          setEnteredPin('');
        }, 420);
      }
    }
  };

  const handleBackspace = () => {
    setErrorText('');
    setEnteredPin((prev) => prev.slice(0, -1));
  };

  return (
    <div
      className={`flex-1 flex flex-col justify-between px-6 py-4 text-white relative overflow-hidden ${getWallpaperClass(
        wallpaperId
      )}`}
    >
      {wallpaperImg && (
        <img
          src={wallpaperImg}
          alt=""
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none brightness-[0.86] contrast-[1.06]"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/28 to-black/72 pointer-events-none" />

      {/* Top iOS Lock Screen Clock & Date */}
      <div className="relative z-10 flex flex-col items-center text-center pt-1">
        <div className="inline-flex items-center gap-1.5 text-white/85 mb-1">
          <Lock className="w-3 h-3" />
          <span className="text-[11px] font-medium tracking-wide">{dateText}</span>
        </div>

        <div className="flex items-baseline justify-center gap-1.5 mt-0.5" dir="ltr">
          <span className="text-[58px] font-semibold font-mono-tabular tracking-tight text-white drop-shadow-[0_4px_18px_rgba(0,0,0,0.45)] leading-none">
            {clockParts.time}
          </span>
          {clockParts.period && (
            <span className="text-[18px] font-bold text-white/85 drop-shadow">
              {clockParts.period}
            </span>
          )}
        </div>

        {/* Sleek Translucent Owner Pill */}
        <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur-xl border border-white/20 pl-3 pr-1.5 py-1 shadow-lg max-w-full">
          {avatarUrl ? (
            <AvatarBadge avatarUrl={avatarUrl} name={ownerName} sizeClass="w-7 h-7" textClass="text-[10px]" />
          ) : cityLogoUrl ? (
            <img
              src={cityLogoUrl}
              alt={cityName}
              referrerPolicy="no-referrer"
              className="w-7 h-7 rounded-full object-cover shrink-0"
            />
          ) : (
            <CityEmblem variant="mdt" size={28} />
          )}
          <span className="text-[11px] font-bold text-white truncate max-w-[205px]">
            {ownerName} · #{ownerNationalId}
          </span>
          <button
            type="button"
            onClick={onNotYouLogout}
            className="p-1 rounded-full hover:bg-white/15 text-rose-200 transition-colors shrink-0"
            title={copy.notYou}
            aria-label={copy.notYou}
          >
            <LogOut className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Center PIN Prompt & Dots */}
      <div className="relative z-10 flex flex-col items-center my-2">
        <p className="text-[12px] font-medium text-white/90 mb-3 drop-shadow">
          {errorText ? (
            <span className="text-rose-300 font-bold">{errorText}</span>
          ) : (
            copy.enterPinPrompt
          )}
        </p>

        <div
          className={`flex items-center gap-4 ${errorShake ? 'animate-pin-shake' : ''}`}
          dir="ltr"
        >
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < enteredPin.length;
            return (
              <span
                key={idx}
                className={`w-3.5 h-3.5 rounded-full border-[1.5px] transition-all duration-150 ${
                  filled
                    ? 'bg-white border-white scale-110 shadow-[0_0_12px_rgba(255,255,255,0.75)]'
                    : 'bg-transparent border-white/70'
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* Authentic Frosted iOS Numeric Keypad */}
      <div className="relative z-10 flex flex-col items-center pb-3" dir="ltr">
        <div className="grid grid-cols-3 gap-x-6 gap-y-3.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleDigit(digit)}
              className="w-[66px] h-[66px] rounded-full bg-white/18 hover:bg-white/28 active:bg-white/45 backdrop-blur-xl border border-white/15 flex items-center justify-center text-[26px] font-normal text-white transition-all active:scale-95 font-mono-tabular shadow-sm"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            onClick={onNotYouLogout}
            className="w-[66px] h-[66px] rounded-full flex items-center justify-center text-[11px] font-semibold text-white/80 hover:text-white transition-colors text-center leading-tight px-1"
          >
            {copy.notYou}
          </button>
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="w-[66px] h-[66px] rounded-full bg-white/18 hover:bg-white/28 active:bg-white/45 backdrop-blur-xl border border-white/15 flex items-center justify-center text-[26px] font-normal text-white transition-all active:scale-95 font-mono-tabular shadow-sm"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            disabled={enteredPin.length === 0}
            className="w-[66px] h-[66px] rounded-full flex items-center justify-center text-white/85 hover:text-white disabled:opacity-30 transition-colors"
            aria-label="Backspace"
          >
            <Delete className="w-6 h-6" />
          </button>
        </div>
      </div>
    </div>
  );
};

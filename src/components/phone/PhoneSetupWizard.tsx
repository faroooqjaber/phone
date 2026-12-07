import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Globe, KeyRound, Moon, Sun } from 'lucide-react';
import { PhoneLanguage, PhoneThemeMode } from '../../types/mdt';
import { getPhoneCopy } from '../../utils/phoneI18n';
import { CityEmblem } from '../CityEmblem';

interface PhoneSetupWizardProps {
  cityName: string;
  cityLogoUrl?: string;
  ownerName: string;
  initialTheme?: PhoneThemeMode;
  initialLanguage?: PhoneLanguage;
  onComplete: (prefs: {
    phonePin: string;
    phoneTheme: PhoneThemeMode;
    phoneLanguage: PhoneLanguage;
  }) => Promise<void>;
}

export const PhoneSetupWizard: React.FC<PhoneSetupWizardProps> = ({
  cityName,
  cityLogoUrl,
  ownerName,
  initialTheme = 'dark',
  initialLanguage = 'ar',
  onComplete,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [pin, setPin] = useState('');
  const [theme, setTheme] = useState<PhoneThemeMode>(initialTheme);
  const [language, setLanguage] = useState<PhoneLanguage>(initialLanguage);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const copy = getPhoneCopy(language);
  const isDark = theme === 'dark';

  const handleNext = async () => {
    setError('');
    if (step === 1) {
      if (!/^\d{4}$/.test(pin)) {
        setError(copy.setup.pinRequired);
        return;
      }
      setStep(2);
      return;
    }
    if (step === 2) {
      setStep(3);
      return;
    }
    setSaving(true);
    try {
      await onComplete({
        phonePin: pin,
        phoneTheme: theme,
        phoneLanguage: language,
      });
    } catch {
      setError('تعذر حفظ الإعدادات');
      setSaving(false);
    }
  };

  return (
    <div
      dir={language === 'ar' ? 'rtl' : 'ltr'}
      className={`flex-1 flex flex-col justify-between p-5 transition-colors duration-300 ${
        isDark ? 'bg-[#090D16] text-slate-100' : 'bg-[#F2F2F7] text-slate-900'
      }`}
    >
      {/* Header & Progress */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            {cityLogoUrl ? (
              <img
                src={cityLogoUrl}
                alt={cityName}
                className="w-[30px] h-[30px] rounded-lg object-cover shrink-0"
              />
            ) : (
              <CityEmblem variant="mdt" size={30} />
            )}
            <span className="text-xs font-bold opacity-80">{cityName}</span>
          </div>
          <div className="flex items-center gap-1.5">
            {[1, 2, 3].map((idx) => (
              <span
                key={idx}
                className={`h-1.5 rounded-full transition-all ${
                  step === idx
                    ? 'w-6 bg-blue-500'
                    : idx < step
                    ? 'w-3 bg-emerald-500'
                    : isDark
                    ? 'w-3 bg-slate-700'
                    : 'w-3 bg-slate-300'
                }`}
              />
            ))}
          </div>
        </div>

        <h1 className="text-lg font-bold leading-snug">{copy.setup.welcome}</h1>
        <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
          {ownerName} — {copy.setup.subtitle}
        </p>
      </div>

      {/* Step Content */}
      <div className="my-4 flex-1 flex flex-col justify-center">
        {step === 1 && (
          <div
            className={`rounded-3xl p-5 border shadow-sm space-y-4 ${
              isDark ? 'bg-[#121826] border-slate-800' : 'bg-white border-slate-200'
            }`}
          >
            <div className="w-12 h-12 rounded-2xl bg-blue-500/15 text-blue-500 flex items-center justify-center mx-auto">
              <KeyRound className="w-6 h-6" />
            </div>
            <div className="text-center">
              <h2 className="text-base font-bold">{copy.setup.step1Title}</h2>
              <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {copy.setup.step1Desc}
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 pt-1" dir="ltr">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className={`w-11 h-12 rounded-xl border-2 flex items-center justify-center text-xl font-bold font-mono-tabular ${
                    pin[i]
                      ? 'border-blue-500 bg-blue-500/10'
                      : isDark
                      ? 'border-slate-700 bg-slate-900'
                      : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  {pin[i] ? '•' : ''}
                </div>
              ))}
            </div>

            <input
              type="tel"
              inputMode="numeric"
              maxLength={4}
              value={pin}
              onChange={(e) => {
                setError('');
                setPin(e.target.value.replace(/\D/g, '').slice(0, 4));
              }}
              placeholder="0000"
              dir="ltr"
              className={`w-full text-center tracking-[0.6em] font-mono-tabular text-lg font-bold py-2.5 rounded-xl border outline-none focus:ring-2 focus:ring-blue-500 ${
                isDark
                  ? 'bg-slate-900 border-slate-700 text-white'
                  : 'bg-slate-50 border-slate-300 text-slate-900'
              }`}
            />
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="text-center">
              <h2 className="text-base font-bold">{copy.setup.step2Title}</h2>
              <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {copy.setup.step2Desc}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`p-4 rounded-2xl border-2 text-center transition-all space-y-2.5 ${
                  theme === 'dark'
                    ? 'border-blue-500 bg-[#111827] text-white shadow-lg'
                    : 'border-slate-300 bg-[#111827]/90 text-slate-200 opacity-75'
                }`}
              >
                <div className="w-11 h-11 rounded-full bg-slate-800 border border-slate-700 mx-auto flex items-center justify-center">
                  <Moon className="w-5 h-5 text-blue-400" />
                </div>
                <div className="text-sm font-bold">{copy.setup.darkMode}</div>
                {theme === 'dark' && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-400">
                    <Check className="w-3.5 h-3.5" /> Selected
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`p-4 rounded-2xl border-2 text-center transition-all space-y-2.5 ${
                  theme === 'light'
                    ? 'border-blue-500 bg-white text-slate-900 shadow-lg'
                    : 'border-slate-700 bg-white/95 text-slate-800 opacity-75'
                }`}
              >
                <div className="w-11 h-11 rounded-full bg-amber-100 border border-amber-200 mx-auto flex items-center justify-center">
                  <Sun className="w-5 h-5 text-amber-500" />
                </div>
                <div className="text-sm font-bold">{copy.setup.lightMode}</div>
                {theme === 'light' && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600">
                    <Check className="w-3.5 h-3.5" /> Selected
                  </span>
                )}
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/15 text-indigo-500 flex items-center justify-center mx-auto">
              <Globe className="w-6 h-6" />
            </div>
            <div className="text-center">
              <h2 className="text-base font-bold">{copy.setup.step3Title}</h2>
              <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {copy.setup.step3Desc}
              </p>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setLanguage('ar')}
                className={`w-full p-4 rounded-2xl border-2 flex items-center justify-between transition-all ${
                  language === 'ar'
                    ? 'border-blue-500 bg-blue-500/10'
                    : isDark
                    ? 'border-slate-800 bg-[#121826]'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="text-start">
                  <p className="text-sm font-bold">{copy.setup.arabic}</p>
                  <p className="text-[11px] opacity-60">واجهة عربية كاملة (RTL)</p>
                </div>
                {language === 'ar' && <Check className="w-5 h-5 text-blue-500" />}
              </button>

              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`w-full p-4 rounded-2xl border-2 flex items-center justify-between transition-all ${
                  language === 'en'
                    ? 'border-blue-500 bg-blue-500/10'
                    : isDark
                    ? 'border-slate-800 bg-[#121826]'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="text-start">
                  <p className="text-sm font-bold">{copy.setup.english}</p>
                  <p className="text-[11px] opacity-60">Full English Interface (LTR)</p>
                </div>
                {language === 'en' && <Check className="w-5 h-5 text-blue-500" />}
              </button>
            </div>
          </div>
        )}

        {error && (
          <p className="mt-3 text-center text-xs font-bold text-rose-500">{error}</p>
        )}
      </div>

      {/* Footer Navigation */}
      <div className="flex items-center gap-2.5">
        {step > 1 && (
          <button
            type="button"
            onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
            disabled={saving}
            className={`px-4 min-h-[46px] rounded-2xl text-xs font-bold border flex items-center justify-center gap-1.5 ${
              isDark
                ? 'bg-slate-800 border-slate-700 text-slate-200'
                : 'bg-white border-slate-300 text-slate-700'
            }`}
          >
            {language === 'ar' ? (
              <ArrowRight className="w-4 h-4" />
            ) : (
              <ArrowLeft className="w-4 h-4" />
            )}
            <span>{copy.setup.back}</span>
          </button>
        )}
        <button
          type="button"
          onClick={handleNext}
          disabled={saving}
          className="flex-1 min-h-[46px] rounded-2xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-bold shadow-lg shadow-blue-600/25 transition-colors"
        >
          {saving
            ? copy.setup.saving
            : step === 3
            ? copy.setup.finish
            : copy.setup.next}
        </button>
      </div>
    </div>
  );
};

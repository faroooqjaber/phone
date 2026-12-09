import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Globe, KeyRound } from 'lucide-react';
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
  initialLanguage = 'ar',
  onComplete,
}) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [pin, setPin] = useState('');
  const [language, setLanguage] = useState<PhoneLanguage>(initialLanguage);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const copy = getPhoneCopy(language);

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
    setSaving(true);
    try {
      await onComplete({
        phonePin: pin,
        phoneTheme: 'dark',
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
      className="flex-1 flex flex-col justify-between p-5 bg-[#090D16] text-slate-100 transition-colors duration-300"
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
            {[1, 2].map((idx) => (
              <span
                key={idx}
                className={`h-1.5 rounded-full transition-all ${
                  step === idx
                    ? 'w-6 bg-blue-500'
                    : idx < step
                    ? 'w-3 bg-emerald-500'
                    : 'w-3 bg-slate-700'
                }`}
              />
            ))}
          </div>
        </div>

        <h1 className="text-lg font-bold leading-snug">{copy.setup.welcome}</h1>
        <p className="text-xs mt-1 text-slate-400">
          {ownerName} — {copy.setup.subtitle}
        </p>
      </div>

      {/* Step Content */}
      <div className="my-4 flex-1 flex flex-col justify-center">
        {step === 1 && (
          <div className="rounded-3xl p-5 border shadow-sm space-y-4 bg-[#121826] border-slate-800">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/15 text-blue-500 flex items-center justify-center mx-auto">
              <KeyRound className="w-6 h-6" />
            </div>
            <div className="text-center">
              <h2 className="text-base font-bold">{copy.setup.step1Title}</h2>
              <p className="text-xs mt-1 text-slate-400">{copy.setup.step1Desc}</p>
            </div>

            <div className="flex items-center justify-center gap-3 pt-1" dir="ltr">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className={`w-11 h-12 rounded-xl border-2 flex items-center justify-center text-xl font-bold font-mono-tabular ${
                    pin[i] ? 'border-blue-500 bg-blue-500/10' : 'border-slate-700 bg-slate-900'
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
              className="w-full text-center tracking-[0.6em] font-mono-tabular text-lg font-bold py-2.5 rounded-xl border outline-none focus:ring-2 focus:ring-blue-500 bg-slate-900 border-slate-700 text-white"
            />
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/15 text-indigo-500 flex items-center justify-center mx-auto">
              <Globe className="w-6 h-6" />
            </div>
            <div className="text-center">
              <h2 className="text-base font-bold">{copy.setup.step2Title}</h2>
              <p className="text-xs mt-1 text-slate-400">{copy.setup.step2Desc}</p>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setLanguage('ar')}
                className={`w-full p-4 rounded-2xl border-2 flex items-center justify-between transition-all ${
                  language === 'ar'
                    ? 'border-blue-500 bg-blue-500/10'
                    : 'border-slate-800 bg-[#121826]'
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
                    : 'border-slate-800 bg-[#121826]'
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
            onClick={() => setStep(1)}
            disabled={saving}
            className="px-4 min-h-[46px] rounded-2xl text-xs font-bold border flex items-center justify-center gap-1.5 bg-slate-800 border-slate-700 text-slate-200"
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
            : step === 2
            ? copy.setup.finish
            : copy.setup.next}
        </button>
      </div>
    </div>
  );
};

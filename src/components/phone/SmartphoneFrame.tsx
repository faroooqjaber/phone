import React, { useEffect, useState } from 'react';
import { Wifi, Battery, Cloud, Signal } from 'lucide-react';

interface SmartphoneFrameProps {
  cityName: string;
  showHomeBar?: boolean;
  onPressHome?: () => void;
  children: React.ReactNode;
}

export const SmartphoneFrame: React.FC<SmartphoneFrameProps> = ({
  cityName,
  showHomeBar = false,
  onPressHome,
  children,
}) => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const formattedTime = new Intl.DateTimeFormat('ar-SA-u-nu-latn', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(now);

  return (
    <div
      dir="rtl"
      className="min-h-screen w-full max-w-full overflow-x-hidden bg-[#060911] sm:bg-[radial-gradient(ellipse_at_top,_#172036_0%,_#060911_65%)] text-slate-100 flex flex-col items-center justify-center sm:p-5 lg:p-8"
    >
      {/* Smartphone Chassis: Full-bleed exact viewport height on mobile (< sm), sleek rounded bezel on sm+ */}
      <div className="w-full h-[100dvh] sm:w-[410px] sm:h-[820px] sm:max-h-[90vh] bg-[#0B0F19] sm:rounded-[44px] sm:border-[6px] sm:border-slate-800 sm:ring-1 sm:ring-slate-700/80 sm:shadow-[0_32px_90px_-15px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden relative">
        {/* Dynamic Island / Speaker Notch (Desktop/Tablet preview) */}
        <div className="hidden sm:flex items-center justify-center pt-2.5 pb-1 bg-[#0B0F19] shrink-0">
          <div className="w-28 h-5 rounded-full bg-black border border-slate-800/90 flex items-center justify-between px-3">
            <span className="w-2 h-2 rounded-full bg-slate-800" />
            <span className="w-8 h-1 rounded-full bg-slate-800" />
            <span className="w-2.5 h-2.5 rounded-full bg-slate-900 ring-1 ring-slate-700/60" />
          </div>
        </div>

        {/* Top Phone Status Bar */}
        <header className="px-4 sm:px-5 py-2 flex items-center justify-between text-[11px] font-medium text-slate-300 bg-[#0B0F19]/95 border-b border-slate-800/60 shrink-0 select-none">
          <div className="flex items-center gap-2">
            <span className="font-mono-tabular font-bold text-white text-xs">{formattedTime}</span>
            <span className="text-slate-500 hidden xs:inline">·</span>
            <span className="text-[10px] text-slate-400 truncate max-w-[115px]">{cityName}</span>
          </div>

          <div className="flex items-center gap-2 text-slate-300" dir="ltr">
            <span
              className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400"
              title="متصل لحظياً بالسحابة"
            >
              <Cloud className="w-3 h-3" />
              <span>Sync</span>
            </span>
            <Signal className="w-3.5 h-3.5 text-slate-200" />
            <Wifi className="w-3.5 h-3.5 text-slate-200" />
            <div className="inline-flex items-center gap-1">
              <span className="font-mono-tabular text-[10px] text-slate-300">96%</span>
              <Battery className="w-4 h-4 text-emerald-400" />
            </div>
          </div>
        </header>

        {/* Active App / Screen Viewport */}
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-[#0B0F19]">
          {children}
        </div>

        {/* Bottom Home Bar */}
        <footer className="px-4 py-2 bg-[#0B0F19] border-t border-slate-800/60 flex flex-col items-center justify-center shrink-0">
          {showHomeBar && onPressHome ? (
            <button
              type="button"
              onClick={onPressHome}
              className="w-full min-h-[34px] flex flex-col items-center justify-center gap-1 text-[11px] font-semibold text-slate-400 hover:text-white transition-colors group"
              aria-label="العودة للشاشة الرئيسية للهاتف"
            >
              <span className="w-28 h-1.5 rounded-full bg-slate-600 group-hover:bg-blue-400 transition-colors" />
              <span className="text-[10px]">الشاشة الرئيسية</span>
            </button>
          ) : (
            <div className="py-1.5 flex items-center justify-center">
              <span className="w-28 h-1.5 rounded-full bg-slate-700/80" />
            </div>
          )}
        </footer>
      </div>
    </div>
  );
};

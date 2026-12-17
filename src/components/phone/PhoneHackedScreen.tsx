import React, { useEffect, useState } from 'react';
import { LogOut, Skull, Terminal, ZapOff } from 'lucide-react';

interface PhoneHackedScreenProps {
  cityName: string;
  ownerNationalId: string;
  hackedAt?: string;
  onOpenDarkChat?: () => void;
  onOpenHackerTerminal?: () => void;
  onLogout: () => void;
}

const BINARY_FRAMES = [
  '01010011 01011001 01010011 01010100 01000101 01001101',
  '01001000 01000001 01000011 01001011 01000101 01000100',
  '01000010 01001100 01000001 01000011 01001011 01001111',
  '01010101 01010100 00101111 01010000 01010111 01010010',
];

export const PhoneHackedScreen: React.FC<PhoneHackedScreenProps> = ({
  cityName,
  ownerNationalId,
  hackedAt,
  onOpenDarkChat,
  onOpenHackerTerminal,
  onLogout,
}) => {
  const [frameIndex, setFrameIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % BINARY_FRAMES.length);
    }, 650);
    return () => window.clearInterval(timer);
  }, []);

  const glitchLine = BINARY_FRAMES[frameIndex];
  const nodeSuffix = ownerNationalId || '000000';

  return (
    <div
      dir="ltr"
      data-testid="phone-hacked-screen"
      className="flex-1 min-h-0 flex flex-col justify-between gap-3 bg-[#020402] text-[#4ade80] font-mono-tabular relative overflow-y-auto overflow-x-hidden px-4 py-4 pb-[max(14px,env(safe-area-inset-bottom))] select-none"
    >
      {/* Digital Pixel Grid + CRT Scanline Overlay */}
      <div className="absolute inset-0 hacker-pixel-grid opacity-70 pointer-events-none" />
      <div className="absolute inset-0 hacker-crt-scanlines pointer-events-none" />
      <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-transparent via-[#22c55e]/15 to-transparent animate-hacker-scanline pointer-events-none" />

      {/* Scattered Pixel Noise Blocks */}
      <div className="absolute top-12 left-4 w-3 h-1.5 bg-[#22c55e]/35 pointer-events-none animate-hacker-flicker" />
      <div className="absolute top-28 right-6 w-5 h-1 bg-[#4ade80]/30 pointer-events-none" />
      <div className="absolute bottom-36 left-7 w-4 h-2 bg-[#22c55e]/25 pointer-events-none animate-hacker-flicker" />
      <div className="absolute bottom-24 right-5 w-2.5 h-2.5 bg-[#4ade80]/30 pointer-events-none" />

      {/* Top Breach Banner */}
      <div className="relative z-10 shrink-0 space-y-1.5">
        <div className="flex items-center justify-between gap-2 border border-[#22c55e]/45 bg-[#041207]/90 px-3 py-1.5 text-[10px] tracking-[0.14em] uppercase text-[#86efac]">
          <span className="inline-flex items-center gap-1.5 font-bold min-w-0 truncate">
            <Terminal className="w-3.5 h-3.5 text-[#22c55e] shrink-0" />
            <span className="truncate">ANONYMOUS // BLACKOUT</span>
          </span>
          <span className="text-[#22c55e] shrink-0">ERR_0x9F</span>
        </div>

        <p className="text-[9.5px] tracking-[0.18em] text-[#22c55e]/75 text-center overflow-hidden whitespace-nowrap">
          {glitchLine}
        </p>
      </div>

      {/* Central Skull & Compromise Message */}
      <div className="relative z-10 shrink-0 flex flex-col items-center text-center my-auto py-2 space-y-3">
        <div className="relative flex items-center justify-center animate-hacker-glitch">
          <div className="absolute inset-0 rounded-2xl bg-[#22c55e]/20 blur-xl scale-125 pointer-events-none" />
          <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border-2 border-[#22c55e]/80 bg-[#041106] flex items-center justify-center shadow-[0_0_28px_rgba(34,197,94,0.38)]">
            <Skull
              className="w-9 h-9 sm:w-11 sm:h-11 text-[#4ade80] drop-shadow-[0_0_12px_rgba(74,222,128,0.85)]"
              strokeWidth={1.8}
            />
            <span className="absolute -top-1.5 -left-1.5 w-3 h-3 border-t-2 border-l-2 border-[#4ade80]" />
            <span className="absolute -top-1.5 -right-1.5 w-3 h-3 border-t-2 border-r-2 border-[#4ade80]" />
            <span className="absolute -bottom-1.5 -left-1.5 w-3 h-3 border-b-2 border-l-2 border-[#4ade80]" />
            <span className="absolute -bottom-1.5 -right-1.5 w-3 h-3 border-b-2 border-r-2 border-[#4ade80]" />
          </div>
        </div>

        <div className="space-y-1.5 animate-hacker-flicker">
          <h1 className="text-lg sm:text-[20px] font-black tracking-[0.12em] uppercase text-[#4ade80] drop-shadow-[0_0_10px_rgba(34,197,94,0.65)]">
            SYSTEM COMPROMISED
          </h1>
          <div className="flex flex-wrap items-center justify-center gap-2 text-[10px] font-bold tracking-[0.12em] uppercase">
            <span className="px-2.5 py-1 border border-[#22c55e]/60 bg-[#061809] text-[#86efac]">
              DEVICE HACKED
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#22c55e]/60 bg-[#061809] text-[#4ade80]">
              <ZapOff className="w-3 h-3" />
              POWER GRID DOWN
            </span>
          </div>
        </div>

        {/* Terminal Diagnostics Box */}
        <div className="w-full rounded-none border border-[#22c55e]/45 bg-[#030B04]/95 p-2.5 sm:p-3 text-left text-[10.5px] leading-relaxed space-y-1 shadow-[inset_0_0_18px_rgba(34,197,94,0.12)]">
          <p className="text-[#86efac]">
            <span className="text-[#22c55e]">&gt;</span> NODE_ID: #{nodeSuffix}
          </p>
          <p className="text-[#4ade80]/90 truncate">
            <span className="text-[#22c55e]">&gt;</span> SECTOR: {cityName || 'CITY_MAIN_GRID'}
          </p>
          <p className="text-[#4ade80]/90">
            <span className="text-[#22c55e]">&gt;</span> STATUS: APPS LOCKED // DARK_CHAT ONLINE
          </p>
          {hackedAt && (
            <p className="text-[#22c55e]/75 text-[10px]">
              <span className="text-[#22c55e]">&gt;</span> BREACH_TS: {hackedAt.slice(0, 19).replace('T', ' ')}Z
            </p>
          )}
          <p className="text-[#86efac] pt-0.5">
            <span className="text-[#22c55e]">&gt;</span> AWAITING GRID RESTORATION
            <span className="inline-block w-2 h-3.5 bg-[#4ade80] ml-1 align-middle animate-pulse" />
          </p>
        </div>
      </div>

      {/* Bottom Actions: Dark Chat (Active), Hacker PC Terminal, Logout */}
      <div className="relative z-10 shrink-0 pt-1 space-y-2">
        {onOpenDarkChat && (
          <button
            type="button"
            onClick={onOpenDarkChat}
            className="w-full min-h-[44px] flex items-center justify-center gap-2 border border-[#4ade80]/70 bg-[#082410] hover:bg-[#0e3a1a] active:scale-[0.99] text-[11px] font-black tracking-[0.08em] uppercase text-[#86efac] transition-colors shadow-[0_0_16px_rgba(34,197,94,0.22)] whitespace-nowrap"
          >
            <Terminal className="w-3.5 h-3.5 text-[#4ade80] shrink-0" />
            <span>DARK CHAT // الدارك شات المشفر</span>
          </button>
        )}
        {onOpenHackerTerminal && (
          <button
            type="button"
            onClick={onOpenHackerTerminal}
            className="w-full min-h-[44px] flex items-center justify-center gap-2 border border-[#22c55e]/50 bg-[#041609] hover:bg-[#092912] active:scale-[0.99] text-[11px] font-bold tracking-[0.06em] uppercase text-[#4ade80] transition-colors whitespace-nowrap"
          >
            <Skull className="w-3.5 h-3.5 text-[#4ade80] shrink-0" />
            <span>HACKER PC // جهاز فك التهكير</span>
          </button>
        )}
        <button
          type="button"
          onClick={onLogout}
          className="w-full min-h-[44px] flex items-center justify-center gap-2 border border-[#22c55e]/35 bg-[#051408] hover:bg-[#0a2610] active:scale-[0.99] text-[10.5px] font-bold tracking-[0.1em] uppercase text-[#86efac]/85 transition-colors whitespace-nowrap"
        >
          <LogOut className="w-3.5 h-3.5 text-[#4ade80] shrink-0" />
          <span>SWITCH ACCOUNT / LOGOUT</span>
        </button>
      </div>
    </div>
  );
};

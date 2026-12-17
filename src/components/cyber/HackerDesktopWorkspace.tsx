import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Clock,
  Copy,
  Cpu,
  Crosshair,
  Gamepad2,
  Image as ImageIcon,
  Lock,
  LogOut,
  Maximize2,
  Minimize2,
  Minus,
  Play,
  Power,
  Radio,
  RotateCcw,
  Search,
  Send,
  Settings,
  ShieldAlert,
  Terminal,
  Unlock,
  User,
  Users,
  Wifi,
  X,
} from 'lucide-react';
import {
  CircleHuntState,
  CyberChatMessage,
  CyberSystemId,
  CyberTerminalSession,
  CyberWarfareState,
  HackerLocationNode,
  TerminalLogEntry,
} from '../../types/cyber';
import { CYBER_SYSTEM_ORDER } from '../../utils/arabicCyberLang';
import { copyTextToClipboard } from '../../utils/mdtHelpers';
import {
  WINDOWS_WALLPAPERS,
  WindowsWallpaperId,
  getSavedWindowsWallpaperId,
  getWindowsWallpaperById,
  saveWindowsWallpaperId,
} from '../../utils/windowsWallpapers';
import { CircleRoundMiniGame } from './CyberMiniGames';
import { HackerLocationsMapViewport } from './HackerLocationsMapViewport';

export type DesktopAppId =
  | 'map_hunt'
  | 'puzzles'
  | 'systems'
  | 'hacker_chat'
  | 'terminal'
  | 'guide'
  | 'settings';

interface WindowRectState {
  id: DesktopAppId;
  title: string;
  isOpen: boolean;
  isMinimized: boolean;
  isMaximized: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
}

export interface QuickCliItem {
  title: string;
  syntax: string;
  desc: string;
  autoRun?: boolean;
}

interface HackerDesktopWorkspaceProps {
  cityName: string;
  effectiveMapUrl: string;
  session: CyberTerminalSession;
  warfareState: CyberWarfareState;
  chatMessages: CyberChatMessage[];
  logs: TerminalLogEntry[];
  commandInput: string;
  cmdHistory: string[];
  historyIndex: number;
  nowMs: number;
  policePresent: boolean;
  hackerPresent: boolean;
  bothSidesPresent: boolean;
  policeLockRemaining: string | null;
  hackerLockRemaining: string | null;
  isMySideLocked: boolean;
  myLockCountdown: string | null;
  seizedDevice: boolean;
  visibleMapLocations: HackerLocationNode[];
  selectedLoc: HackerLocationNode | null;
  activeHunt: CircleHuntState | null;
  isHuntRoundActive: boolean;
  roundSecondsLeft: number;
  roundSubmitting: boolean;
  actionFeedback: string | null;
  restoredCount: number;
  compromisedHackerLocs: HackerLocationNode[];
  hijackNodeId: string;
  canSendInHackerChat: boolean;
  chatInput: string;
  quickCliExamples: QuickCliItem[];
  onSetCommandInput: (val: string) => void;
  onSetHistoryIndex: (idx: number) => void;
  onRunCommand: (raw: string) => void;
  onSelectMapLoc: (id: string) => void;
  onStartCircleHunt: (targetLocId?: string) => void;
  onWinCircleRound: (winner: 'police' | 'hacker') => void;
  onOpenSystemPuzzle: (systemId: CyberSystemId, mode: 'restore' | 'sabotage') => void;
  onSetHijackNodeId: (id: string) => void;
  onSetChatInput: (val: string) => void;
  onSendHackerChat: (e: React.FormEvent) => void;
  onSwitchSession: () => void;
  onBack: () => void;
}

interface DesktopAppMeta {
  id: DesktopAppId;
  title: string;
  shortTitle: string;
  icon: React.ReactNode;
  tileBg: string;
}

const DESKTOP_APPS: DesktopAppMeta[] = [
  {
    id: 'map_hunt',
    title: 'رادار التتبع والخريطة',
    shortTitle: 'رادار التتبع والخريطة',
    icon: <Crosshair className="w-6 h-6" />,
    tileBg: 'bg-gradient-to-br from-sky-500 to-blue-700 text-white',
  },
  {
    id: 'puzzles',
    title: 'الألغاز والمواجهات',
    shortTitle: 'الألغاز والمواجهات',
    icon: <Gamepad2 className="w-6 h-6" />,
    tileBg: 'bg-gradient-to-br from-amber-500 to-orange-600 text-white',
  },
  {
    id: 'systems',
    title: 'استعادة الأنظمة',
    shortTitle: 'استعادة الأنظمة',
    icon: <Cpu className="w-6 h-6" />,
    tileBg: 'bg-gradient-to-br from-indigo-500 to-blue-700 text-white',
  },
  {
    id: 'hacker_chat',
    title: 'شات الهاكرز',
    shortTitle: 'شات الهاكرز',
    icon: <Radio className="w-6 h-6" />,
    tileBg: 'bg-gradient-to-br from-emerald-500 to-teal-700 text-white',
  },
  {
    id: 'terminal',
    title: 'طرفية البرمجة',
    shortTitle: 'طرفية البرمجة',
    icon: <Terminal className="w-6 h-6" />,
    tileBg: 'bg-gradient-to-br from-slate-700 to-slate-900 text-emerald-300',
  },
  {
    id: 'guide',
    title: 'دليل الأوامر',
    shortTitle: 'دليل الأوامر',
    icon: <BookOpen className="w-6 h-6" />,
    tileBg: 'bg-gradient-to-br from-violet-500 to-purple-700 text-white',
  },
  {
    id: 'settings',
    title: 'إعدادات الجهاز',
    shortTitle: 'إعدادات الجهاز',
    icon: <Settings className="w-6 h-6" />,
    tileBg: 'bg-gradient-to-br from-slate-500 to-slate-700 text-white',
  },
];

const WindowsStartLogo: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="2" y="2" width="9" height="9" rx="1.2" fill="#38BDF8" />
    <rect x="13" y="2" width="9" height="9" rx="1.2" fill="#0EA5E9" />
    <rect x="2" y="13" width="9" height="9" rx="1.2" fill="#0284C7" />
    <rect x="13" y="13" width="9" height="9" rx="1.2" fill="#38BDF8" />
  </svg>
);

function createInitialWindows(canvasW: number, canvasH: number): Record<DesktopAppId, WindowRectState> {
  const safeW = Math.max(960, canvasW);
  const safeH = Math.max(540, canvasH);
  const availW = safeW - 180;
  const leftColW = Math.min(560, Math.floor(availW * 0.52));
  const rightColW = Math.min(540, Math.floor(availW * 0.46));
  const mainH = Math.min(600, Math.max(410, safeH - 36));

  return {
    map_hunt: {
      id: 'map_hunt',
      title: 'رادار التتبع والخريطة',
      isOpen: true,
      isMinimized: false,
      isMaximized: false,
      x: 24,
      y: 18,
      width: leftColW,
      height: mainH,
      zIndex: 12,
    },
    systems: {
      id: 'systems',
      title: 'استعادة الأنظمة',
      isOpen: true,
      isMinimized: false,
      isMaximized: false,
      x: Math.max(48, leftColW + 40),
      y: 18,
      width: rightColW,
      height: Math.min(470, mainH),
      zIndex: 11,
    },
    puzzles: {
      id: 'puzzles',
      title: 'الألغاز والمواجهات',
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      x: 84,
      y: 44,
      width: 540,
      height: 490,
      zIndex: 10,
    },
    hacker_chat: {
      id: 'hacker_chat',
      title: 'شات الهاكرز',
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      x: 110,
      y: 64,
      width: 480,
      height: 450,
      zIndex: 10,
    },
    terminal: {
      id: 'terminal',
      title: 'طرفية البرمجة',
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      x: 140,
      y: 48,
      width: 590,
      height: 470,
      zIndex: 10,
    },
    guide: {
      id: 'guide',
      title: 'دليل الأوامر',
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      x: 180,
      y: 78,
      width: 540,
      height: 440,
      zIndex: 10,
    },
    settings: {
      id: 'settings',
      title: 'إعدادات الجهاز',
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      x: 210,
      y: 56,
      width: 560,
      height: 480,
      zIndex: 10,
    },
  };
}

export const HackerDesktopWorkspace: React.FC<HackerDesktopWorkspaceProps> = ({
  cityName,
  effectiveMapUrl,
  session,
  warfareState,
  chatMessages,
  logs,
  commandInput,
  cmdHistory,
  historyIndex,
  nowMs,
  policePresent,
  hackerPresent,
  bothSidesPresent,
  policeLockRemaining,
  hackerLockRemaining,
  isMySideLocked,
  myLockCountdown,
  seizedDevice,
  visibleMapLocations,
  selectedLoc,
  activeHunt,
  isHuntRoundActive,
  roundSecondsLeft,
  roundSubmitting,
  actionFeedback,
  restoredCount,
  compromisedHackerLocs,
  hijackNodeId,
  canSendInHackerChat,
  chatInput,
  quickCliExamples,
  onSetCommandInput,
  onSetHistoryIndex,
  onRunCommand,
  onSelectMapLoc,
  onStartCircleHunt,
  onWinCircleRound,
  onOpenSystemPuzzle,
  onSetHijackNodeId,
  onSetChatInput,
  onSendHackerChat,
  onSwitchSession,
  onBack,
}) => {
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const [canvasBounds, setCanvasBounds] = useState({ width: 1280, height: 680 });
  const [wallpaperId, setWallpaperId] = useState<WindowsWallpaperId>(() =>
    getSavedWindowsWallpaperId()
  );
  const [windows, setWindows] = useState<Record<DesktopAppId, WindowRectState>>(() =>
    createInitialWindows(
      typeof window !== 'undefined' ? window.innerWidth : 1280,
      typeof window !== 'undefined' ? window.innerHeight - 48 : 680
    )
  );
  const [topZ, setTopZ] = useState(20);
  const [selectedIconId, setSelectedIconId] = useState<DesktopAppId | null>(null);
  const [startMenuOpen, setStartMenuOpen] = useState(false);
  const [startSearch, setStartSearch] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const logsEndRef = useRef<HTMLDivElement | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const activeWallpaper = useMemo(() => getWindowsWallpaperById(wallpaperId), [wallpaperId]);

  const handleSelectWallpaper = (nextId: WindowsWallpaperId) => {
    setWallpaperId(nextId);
    saveWindowsWallpaperId(nextId);
  };

  // Track canvas bounds dynamically on desktop resize
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 100 && rect.height > 100) {
        setCanvasBounds({ width: rect.width, height: rect.height });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Keep open non-maximized windows safely inside desktop canvas if viewport shrinks
  useEffect(() => {
    setWindows((prev) => {
      let changed = false;
      const next = { ...prev };
      (Object.keys(next) as DesktopAppId[]).forEach((id) => {
        const w = next[id];
        if (!w.isOpen || w.isMaximized) return;
        const clampedW = Math.min(w.width, Math.max(320, canvasBounds.width - 16));
        const clampedH = Math.min(w.height, Math.max(240, canvasBounds.height - 16));
        const clampedX = Math.max(0, Math.min(w.x, Math.max(0, canvasBounds.width - clampedW)));
        const clampedY = Math.max(0, Math.min(w.y, Math.max(0, canvasBounds.height - clampedH)));
        if (
          clampedW !== w.width ||
          clampedH !== w.height ||
          clampedX !== w.x ||
          clampedY !== w.y
        ) {
          changed = true;
          next[id] = {
            ...w,
            x: clampedX,
            y: clampedY,
            width: clampedW,
            height: clampedH,
          };
        }
      });
      return changed ? next : prev;
    });
  }, [canvasBounds.width, canvasBounds.height]);

  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [logs]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [chatMessages]);

  const bringToFront = useCallback((id: DesktopAppId) => {
    setTopZ((prevZ) => {
      const nextZ = prevZ + 1;
      setWindows((prev) => ({
        ...prev,
        [id]: {
          ...prev[id],
          zIndex: nextZ,
        },
      }));
      return nextZ;
    });
  }, []);

  const openOrFocusApp = useCallback((id: DesktopAppId) => {
    setStartMenuOpen(false);
    setSelectedIconId(id);
    setTopZ((prevZ) => {
      const nextZ = prevZ + 1;
      setWindows((prev) => ({
        ...prev,
        [id]: {
          ...prev[id],
          isOpen: true,
          isMinimized: false,
          zIndex: nextZ,
        },
      }));
      return nextZ;
    });
  }, []);

  const toggleMinimizeWindow = useCallback((id: DesktopAppId) => {
    setStartMenuOpen(false);
    setTopZ((prevZ) => {
      const nextZ = prevZ + 1;
      setWindows((prev) => {
        const w = prev[id];
        const nextMin = !w.isMinimized;
        return {
          ...prev,
          [id]: {
            ...w,
            isMinimized: nextMin,
            zIndex: nextMin ? w.zIndex : nextZ,
          },
        };
      });
      return nextZ;
    });
  }, []);

  const toggleMaximizeWindow = useCallback((id: DesktopAppId) => {
    setTopZ((prevZ) => {
      const nextZ = prevZ + 1;
      setWindows((prev) => ({
        ...prev,
        [id]: {
          ...prev[id],
          isMaximized: !prev[id].isMaximized,
          isMinimized: false,
          zIndex: nextZ,
        },
      }));
      return nextZ;
    });
  }, []);

  const closeWindow = useCallback((id: DesktopAppId) => {
    setWindows((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        isOpen: false,
        isMinimized: false,
        isMaximized: false,
      },
    }));
  }, []);

  // Drag handler (bounds-clamped to desktop canvas)
  const startWindowDrag = (id: DesktopAppId, e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    const win = windows[id];
    if (!win || win.isMaximized) return;

    e.preventDefault();
    bringToFront(id);

    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const origX = win.x;
    const origY = win.y;

    const handleMove = (moveEv: PointerEvent) => {
      const dx = moveEv.clientX - startClientX;
      const dy = moveEv.clientY - startClientY;
      const maxX = Math.max(0, canvasBounds.width - win.width);
      const maxY = Math.max(0, canvasBounds.height - 44);
      const nextX = Math.max(0, Math.min(maxX, origX + dx));
      const nextY = Math.max(0, Math.min(maxY, origY + dy));

      setWindows((prev) => ({
        ...prev,
        [id]: { ...prev[id], x: nextX, y: nextY },
      }));
    };

    const handleUp = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  // Resize handler (supports corner + edge drags safely within canvas)
  const startWindowResize = (
    id: DesktopAppId,
    direction: 'br' | 'bl' | 'b' | 'r',
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const win = windows[id];
    if (!win || win.isMaximized) return;
    bringToFront(id);

    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const origX = win.x;
    const origW = win.width;
    const origH = win.height;

    const handleMove = (moveEv: PointerEvent) => {
      const dx = moveEv.clientX - startClientX;
      const dy = moveEv.clientY - startClientY;

      let nextX = origX;
      let nextW = origW;
      let nextH = origH;

      if (direction === 'br' || direction === 'r') {
        const maxW = Math.max(320, canvasBounds.width - origX);
        nextW = Math.max(320, Math.min(maxW, origW + dx));
      } else if (direction === 'bl') {
        const maxShift = origW - 320;
        const clampedDx = Math.max(-origX, Math.min(maxShift, dx));
        nextX = origX + clampedDx;
        nextW = origW - clampedDx;
      }

      if (direction === 'br' || direction === 'b' || direction === 'bl') {
        const maxH = Math.max(240, canvasBounds.height - win.y);
        nextH = Math.max(240, Math.min(maxH, origH + dy));
      }

      setWindows((prev) => ({
        ...prev,
        [id]: { ...prev[id], x: nextX, y: prev[id].y, width: nextW, height: nextH },
      }));
    };

    const handleUp = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  const nowDate = new Date(nowMs);
  const timeFormatted = nowDate.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const dateFormatted = nowDate.toLocaleDateString('en-GB', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

  const openWindowList = (Object.values(windows) as WindowRectState[]).filter((w) => w.isOpen);
  const topOpenZ = openWindowList
    .filter((w) => !w.isMinimized)
    .reduce((max, w) => Math.max(max, w.zIndex), 0);

  const filteredStartApps = useMemo(() => {
    const q = startSearch.trim();
    if (!q) return DESKTOP_APPS;
    return DESKTOP_APPS.filter((a) => a.title.includes(q) || a.shortTitle.includes(q));
  }, [startSearch]);

  const renderWindowBody = (id: DesktopAppId) => {
    if (id === 'map_hunt') {
      return (
        <div className="h-full overflow-y-auto p-4 space-y-3">
          {/* Dual Presence & Isolation Strip */}
          <div className="flex items-center justify-between gap-2 flex-wrap rounded-lg border border-white/10 bg-slate-950/60 px-3 py-2 text-xs">
            <div className="flex items-center gap-3">
              <span className={policePresent ? 'text-sky-300 font-bold' : 'text-slate-400'}>
                الشرطة: {policePresent ? 'متصل' : 'غير متصل'}
              </span>
              <span className="text-white/20">|</span>
              <span className={hackerPresent ? 'text-emerald-300 font-bold' : 'text-slate-400'}>
                الهكر: {hackerPresent ? 'متصل' : 'غير متصل'}
              </span>
            </div>
            <span className="font-mono-tabular text-[11px] text-sky-300 font-semibold">
              {activeHunt ? `قطر الدائرة: ${activeHunt.circleRadiusPct}%` : `${visibleMapLocations.length} عقدة`}
            </span>
          </div>

          {seizedDevice && (
            <div className="p-2.5 rounded-lg border border-amber-400/40 bg-amber-950/35 text-[11px] font-bold text-amber-200 flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0 text-amber-300" />
              <span>وضع عزل الجهاز: بيانات هذا الجهاز فقط ({session.hackerName}) دون كشف بقية الأوكار.</span>
            </div>
          )}

          {/* Pannable 4-Way Interactive Map Canvas */}
          <HackerLocationsMapViewport
            mapUrl={effectiveMapUrl}
            locations={visibleMapLocations}
            selectedLocationId={selectedLoc?.id}
            onSelectLocation={(loc) => onSelectMapLoc(loc.id)}
            activeHunt={activeHunt}
            variant="windows"
            viewportHeightClass="h-[290px] xl:h-[320px]"
          />

          {selectedLoc && (
            <div className="p-3 rounded-xl border border-white/10 bg-slate-950/65 space-y-1">
              <p className="text-xs font-bold text-white truncate">{selectedLoc.hackerName}</p>
              <p className="text-[11px] font-mono-tabular text-sky-300">
                IP: {selectedLoc.ip} • ({selectedLoc.x}%, {selectedLoc.y}%)
                {selectedLoc.compromised ? ' • تم الكشف والسيطرة' : ''}
              </p>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                {selectedLoc.raidNote || 'عقدة نشطة في الشبكة.'}
              </p>
            </div>
          )}

          {isHuntRoundActive && activeHunt ? (
            <CircleRoundMiniGame
              hunt={activeHunt}
              role={session.role}
              isMySideLocked={isMySideLocked}
              roundSecondsLeft={roundSecondsLeft}
              submitting={roundSubmitting}
              onWinRound={() =>
                onWinCircleRound(session.role === 'hacker' ? 'hacker' : 'police')
              }
            />
          ) : (
            <div className="space-y-2">
              {activeHunt && activeHunt.status === 'revealed' && (
                <div className="p-2.5 rounded-lg border border-emerald-400/45 bg-emerald-950/40 text-xs font-bold text-emerald-200">
                  تم كشف الوكر بنجاح: {activeHunt.targetName} ({activeHunt.targetIp}) — الهكر مقيد 01:00.
                </div>
              )}
              {activeHunt && activeHunt.status === 'signal_lost' && (
                <div className="p-2.5 rounded-lg border border-rose-500/45 bg-rose-950/40 text-xs font-bold text-rose-200">
                  اتسعت الدائرة وضاعت الإشارة! الشرطة مقيدة لمدة 01:00 دقيقة.
                </div>
              )}
              <button
                type="button"
                disabled={isMySideLocked || !bothSidesPresent}
                onClick={() => onStartCircleHunt(seizedDevice ? session.locationId : undefined)}
                className="w-full min-h-[42px] px-4 rounded-lg bg-[#0078D4] hover:bg-[#1a86d8] disabled:opacity-45 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors whitespace-nowrap shadow-md"
              >
                <Crosshair className="w-4 h-4 shrink-0" />
                <span>
                  {!bothSidesPresent
                    ? !hackerPresent
                      ? 'بانتظار دخول طرف الهكر للبدء'
                      : 'بانتظار دخول طرف الشرطة للبدء'
                    : isMySideLocked
                      ? `مقيد مؤقتاً (${myLockCountdown})`
                      : activeHunt
                        ? 'بدء جولة دائرة بحث جديدة'
                        : 'بدء مواجهة الدائرة (مهاجم ومدافع)'}
                </span>
              </button>
            </div>
          )}
        </div>
      );
    }

    if (id === 'puzzles') {
      return (
        <div className="h-full overflow-y-auto p-4 space-y-4">
          <div className="rounded-xl border border-white/10 bg-slate-950/65 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <Gamepad2 className="w-4 h-4 text-amber-300" />
                <h3 className="text-xs font-bold text-white">المواجهة المباشرة (تضييق وتوسيع الدائرة)</h3>
              </div>
              <span className="text-[11px] font-mono-tabular text-slate-300">
                {bothSidesPresent ? 'الطرفان جاهزان' : 'بانتظار اكتمال الطرفين'}
              </span>
            </div>

            {isHuntRoundActive && activeHunt ? (
              <CircleRoundMiniGame
                hunt={activeHunt}
                role={session.role}
                isMySideLocked={isMySideLocked}
                roundSecondsLeft={roundSecondsLeft}
                submitting={roundSubmitting}
                onWinRound={() =>
                  onWinCircleRound(session.role === 'hacker' ? 'hacker' : 'police')
                }
              />
            ) : (
              <div className="space-y-2">
                <p className="text-xs text-slate-300 leading-relaxed">
                  تعتمد المواجهة على السرعة: يتنافس فريق الشرطة لتضييق دائرة البحث نحو الوكر بينما يدافع الهكر لتوسيعها.
                </p>
                <button
                  type="button"
                  disabled={isMySideLocked || !bothSidesPresent}
                  onClick={() => onStartCircleHunt(seizedDevice ? session.locationId : undefined)}
                  className="w-full min-h-[42px] px-4 rounded-lg bg-[#0078D4] hover:bg-[#1a86d8] disabled:opacity-45 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <Crosshair className="w-4 h-4" />
                  <span>
                    {!bothSidesPresent
                      ? 'بانتظار دخول الشرطة والهكر معاً'
                      : isMySideLocked
                        ? `مقيد مؤقتاً (${myLockCountdown})`
                        : 'بدء جولة المواجهة المباشرة'}
                  </span>
                </button>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-bold text-slate-200">ألغاز فك التشفير والتعطيل السريعة</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {CYBER_SYSTEM_ORDER.map((sysId: CyberSystemId) => {
                const sys = warfareState.systems[sysId];
                const isRestored = sys.status === 'restored';
                const canPoliceRestore =
                  !isRestored &&
                  (session.role === 'police' || session.role === 'admin') &&
                  !isMySideLocked;
                const canHackerSabotage =
                  isRestored &&
                  (session.role === 'hacker' || session.role === 'admin') &&
                  !isMySideLocked;

                return (
                  <div
                    key={sysId}
                    className="p-3 rounded-xl border border-white/10 bg-slate-950/60 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">{sys.id}</p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {isRestored ? 'مستعاد ويعمل' : 'مخترق وبانتظار الحل'}
                      </p>
                    </div>
                    {canPoliceRestore ? (
                      <button
                        type="button"
                        onClick={() => onOpenSystemPuzzle(sys.id, 'restore')}
                        className="min-h-[36px] px-3 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold shrink-0"
                      >
                        حل اللغز
                      </button>
                    ) : canHackerSabotage ? (
                      <button
                        type="button"
                        onClick={() => onOpenSystemPuzzle(sys.id, 'sabotage')}
                        className="min-h-[36px] px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold shrink-0"
                      >
                        تحدي التعطيل
                      </button>
                    ) : (
                      <span className="text-[11px] font-semibold text-slate-400 shrink-0">
                        {isMySideLocked ? 'مقيد' : isRestored ? 'آمن' : 'مقفل'}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      );
    }

    if (id === 'systems') {
      return (
        <div className="h-full overflow-y-auto p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-300">
              يُحل ويُستعاد كل نظام من الأنظمة الستة بشكل مستقل
            </span>
            <span className="font-mono-tabular font-bold text-sky-300">
              {restoredCount} / 6 مستعاد
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {CYBER_SYSTEM_ORDER.map((sysId: CyberSystemId) => {
              const sys = warfareState.systems[sysId];
              const isRestored = sys.status === 'restored';
              const canPoliceRestore =
                !isRestored &&
                (session.role === 'police' || session.role === 'admin') &&
                !isMySideLocked;
              const canHackerSabotage =
                isRestored &&
                (session.role === 'hacker' || session.role === 'admin') &&
                !isMySideLocked;

              return (
                <div
                  key={sysId}
                  className={`p-3 rounded-xl border space-y-2.5 ${
                    isRestored
                      ? 'border-emerald-400/35 bg-emerald-950/25'
                      : 'border-rose-400/30 bg-rose-950/20'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white truncate">{sys.id}</span>
                    <span
                      className={`inline-flex items-center gap-1 text-[10.5px] font-bold shrink-0 ${
                        isRestored ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      {isRestored ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>يعمل</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5" />
                          <span>مخترق</span>
                        </>
                      )}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 truncate">{sys.label}</p>

                  {canPoliceRestore && (
                    <button
                      type="button"
                      onClick={() => onOpenSystemPuzzle(sys.id, 'restore')}
                      className="w-full min-h-[38px] px-3 rounded-lg bg-[#0078D4] hover:bg-[#1a86d8] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <Unlock className="w-3.5 h-3.5 shrink-0" />
                      <span>حل اللغز واستعادة النظام</span>
                    </button>
                  )}

                  {canHackerSabotage && (
                    <button
                      type="button"
                      onClick={() => onOpenSystemPuzzle(sys.id, 'sabotage')}
                      className="w-full min-h-[38px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                      <span>إعادة تشفير وتعطيل</span>
                    </button>
                  )}

                  {isMySideLocked && (
                    <p className="text-[10.5px] font-mono-tabular text-rose-300 font-bold text-center">
                      مقيد ({myLockCountdown})
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    if (id === 'hacker_chat') {
      return (
        <div className="h-full flex flex-col">
          <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-2 bg-slate-950/75 text-xs">
            {chatMessages.map((msg) => (
              <div
                key={msg.id}
                className={`p-2.5 rounded-xl border ${
                  msg.systemEvent
                    ? 'border-amber-400/35 bg-amber-950/25 text-amber-200'
                    : msg.hijackedFromId
                      ? 'border-sky-400/40 bg-sky-950/30 text-sky-100'
                      : 'border-emerald-500/25 bg-slate-900/90 text-emerald-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[10px] font-mono-tabular mb-1">
                  <span className="font-bold text-white">{msg.senderAlias}</span>
                  <span className="text-slate-400">{msg.createdAt.slice(11, 19)}</span>
                </div>
                <p className="leading-relaxed break-words">{msg.text}</p>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          <div className="shrink-0 p-3 border-t border-white/10 bg-slate-900/90 space-y-2">
            {session.role === 'police' && compromisedHackerLocs.length === 0 && (
              <p className="text-[11px] text-amber-300 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>اكشف وكر هكر بتضييق الدائرة حتى 8% للسيطرة على حسابه والإرسال هنا.</span>
              </p>
            )}

            {session.role === 'police' && compromisedHackerLocs.length > 0 && (
              <div className="flex items-center gap-2 text-[11px]">
                <span className="text-sky-300 font-bold shrink-0">بهوية:</span>
                <select
                  value={hijackNodeId}
                  onChange={(e) => onSetHijackNodeId(e.target.value)}
                  className="flex-1 min-h-[38px] px-2.5 py-1 rounded-lg bg-slate-950 border border-white/20 text-xs text-white"
                >
                  {compromisedHackerLocs.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.hackerName} ({loc.ip})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <form onSubmit={onSendHackerChat} className="flex items-center gap-2">
              <input
                type="text"
                disabled={!canSendInHackerChat}
                value={chatInput}
                onChange={(e) => onSetChatInput(e.target.value)}
                placeholder={
                  isMySideLocked
                    ? `الإرسال موقوف (${myLockCountdown})...`
                    : canSendInHackerChat
                      ? 'اكتب رسالة في شات الهاكرز...'
                      : 'اكشف وكر هكر أولاً لتفعيل الإرسال...'
                }
                className="flex-1 min-w-0 min-h-[40px] px-3 py-1.5 rounded-lg bg-slate-950 border border-white/20 text-xs text-white placeholder:text-slate-400 disabled:opacity-50 focus:outline-none focus:border-sky-400"
              />
              <button
                type="submit"
                disabled={!canSendInHackerChat || !chatInput.trim()}
                className="min-h-[40px] px-3.5 rounded-lg bg-[#0078D4] hover:bg-[#1a86d8] disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                <span>إرسال</span>
              </button>
            </form>
          </div>
        </div>
      );
    }

    if (id === 'terminal') {
      return (
        <div className="h-full flex flex-col bg-[#080D14]">
          <div className="shrink-0 px-3 py-2 border-b border-white/10 bg-slate-900/80 flex flex-wrap gap-1.5">
            {[
              { label: 'افحص_النظام', run: true },
              { label: 'فحص_سجل', run: true },
              { label: 'بحث_ايبي("")', run: false },
              { label: 'فك_تشفير("")', run: false },
              { label: 'استعادة("MDT_الشرطة")', run: false },
              ...(session.role !== 'police'
                ? [{ label: 'تعطيل("الهواتف")', run: false }]
                : []),
            ].map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => {
                  if (chip.run) onRunCommand(chip.label);
                  else onSetCommandInput(chip.label);
                }}
                className="min-h-[30px] px-2.5 py-1 rounded-md border border-white/15 bg-slate-800/80 hover:bg-slate-700 text-[11px] font-mono-tabular font-semibold text-sky-200"
              >
                {chip.label}
              </button>
            ))}
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-1.5 font-mono-tabular text-xs bg-[#06090F]">
            {logs.map((entry) => {
              const cls =
                entry.type === 'input'
                  ? 'text-white font-bold bg-white/[0.05] px-2.5 py-1 rounded border-r-2 border-sky-400'
                  : entry.type === 'success'
                    ? 'text-emerald-300'
                    : entry.type === 'warning'
                      ? 'text-amber-300'
                      : entry.type === 'error'
                        ? 'text-rose-400 font-bold'
                        : entry.type === 'code'
                          ? 'text-sky-300 font-bold pt-1'
                          : 'text-slate-300';
              return (
                <div key={entry.id} className={`leading-relaxed break-words ${cls}`}>
                  {entry.text}
                </div>
              );
            })}
            <div ref={logsEndRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              onRunCommand(commandInput);
            }}
            className="shrink-0 p-2.5 border-t border-white/10 bg-slate-900/90 flex items-center gap-2"
          >
            <input
              type="text"
              value={commandInput}
              onChange={(e) => onSetCommandInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowUp' && cmdHistory.length > 0) {
                  e.preventDefault();
                  const nextIdx = Math.min(cmdHistory.length - 1, historyIndex + 1);
                  onSetHistoryIndex(nextIdx);
                  onSetCommandInput(cmdHistory[nextIdx]);
                } else if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  if (historyIndex <= 0) {
                    onSetHistoryIndex(-1);
                    onSetCommandInput('');
                  } else {
                    const nextIdx = historyIndex - 1;
                    onSetHistoryIndex(nextIdx);
                    onSetCommandInput(cmdHistory[nextIdx]);
                  }
                }
              }}
              placeholder='اكتب أمراً مثل: افحص_النظام أو اذا_كان القفل_انتهى نفذ ...'
              className="flex-1 min-w-0 min-h-[40px] px-3 py-1.5 rounded-lg bg-slate-950 border border-white/20 text-xs font-mono-tabular text-white placeholder:text-slate-400 focus:outline-none focus:border-sky-400"
            />
            <button
              type="submit"
              className="min-h-[40px] px-4 rounded-lg bg-[#0078D4] hover:bg-[#1a86d8] text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" />
              <span>تنفيذ</span>
            </button>
          </form>
        </div>
      );
    }

    if (id === 'guide') {
      return (
        <div className="h-full overflow-y-auto p-4 space-y-2.5">
          {quickCliExamples.map((item) => (
            <div
              key={item.syntax}
              className="p-3 rounded-xl border border-white/10 bg-slate-950/65 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-white">{item.title}</span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      void copyTextToClipboard(item.syntax);
                      setCopiedKey(item.syntax);
                      window.setTimeout(() => setCopiedKey(null), 1200);
                    }}
                    className="min-h-[30px] px-2.5 rounded-md border border-white/15 bg-slate-800 hover:bg-slate-700 text-[10.5px] font-semibold text-slate-200 inline-flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" />
                    <span>{copiedKey === item.syntax ? 'نُسخ' : 'نسخ'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      openOrFocusApp('terminal');
                      if (item.autoRun) {
                        onRunCommand(item.syntax);
                      } else {
                        onSetCommandInput(item.syntax);
                      }
                    }}
                    className="min-h-[30px] px-2.5 rounded-md bg-[#0078D4] hover:bg-[#1a86d8] text-[10.5px] font-bold text-white"
                  >
                    {item.autoRun ? 'تشغيل في الطرفية' : 'إدراج بالطرفية'}
                  </button>
                </div>
              </div>
              <p className="text-[11px] font-mono-tabular text-sky-300 break-all">{item.syntax}</p>
              <p className="text-[11px] text-slate-300 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      );
    }

    // settings: Device Settings (Windows Wallpapers, Session Status, Presence, Account Switch)
    return (
      <div className="h-full overflow-y-auto p-4 space-y-4 text-xs">
        {/* Wallpaper Picker */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-sky-300" />
            <h3 className="font-bold text-white">تخصيص خلفية سطح المكتب</h3>
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            {WINDOWS_WALLPAPERS.map((wp) => {
              const selected = wp.id === wallpaperId;
              return (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() => handleSelectWallpaper(wp.id)}
                  className={`group rounded-xl overflow-hidden border text-start transition-all ${
                    selected
                      ? 'border-sky-400 ring-2 ring-sky-400/35 bg-sky-950/35'
                      : 'border-white/15 bg-slate-950/60 hover:border-white/35'
                  }`}
                >
                  <div
                    style={{ background: wp.fallbackGradient }}
                    className="aspect-video w-full overflow-hidden relative"
                  >
                    <img
                      src={wp.imageUrl}
                      alt={wp.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="p-2">
                    <p className="text-[11px] font-bold text-white truncate">{wp.name}</p>
                    <p className="text-[10px] text-slate-400 truncate">{wp.subtitle}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Account & Device Information */}
        <div className="p-3.5 rounded-xl border border-white/10 bg-slate-950/65 space-y-2">
          <p className="font-bold text-white">بيانات الجلسة والجهاز</p>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div>
              <span className="text-slate-400 block">اسم العقدة:</span>
              <span className="font-mono-tabular font-bold text-sky-300">{session.hackerName}</span>
            </div>
            <div>
              <span className="text-slate-400 block">عنوان IP:</span>
              <span className="font-mono-tabular font-bold text-white">{session.ip}</span>
            </div>
            <div>
              <span className="text-slate-400 block">المدينة:</span>
              <span className="font-bold text-slate-200">{cityName}</span>
            </div>
            <div>
              <span className="text-slate-400 block">الدور الحالي:</span>
              <span className="font-bold text-slate-200">
                {session.role === 'police'
                  ? 'فريق الشرطة (مهاجم)'
                  : session.role === 'hacker'
                    ? 'فريق الهكر (مدافع)'
                    : 'الأدمن (مراقبة)'}
              </span>
            </div>
          </div>
        </div>

        {/* Live Presence Status */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="p-3 rounded-xl border border-sky-400/25 bg-sky-950/20 space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-sky-300">
              <Users className="w-3.5 h-3.5" />
              <span>تواجد الشرطة</span>
            </div>
            <p className="text-white font-semibold">{policePresent ? 'متصل الآن' : 'غير متصل'}</p>
            {policeLockRemaining && (
              <p className="font-mono-tabular text-rose-300 font-bold">حظر: {policeLockRemaining}</p>
            )}
          </div>
          <div className="p-3 rounded-xl border border-emerald-400/25 bg-emerald-950/20 space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-emerald-300">
              <Users className="w-3.5 h-3.5" />
              <span>تواجد الهكر</span>
            </div>
            <p className="text-white font-semibold">{hackerPresent ? 'متصل الآن' : 'غير متصل'}</p>
            {hackerLockRemaining && (
              <p className="font-mono-tabular text-amber-300 font-bold">حظر: {hackerLockRemaining}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={onSwitchSession}
            className="flex-1 min-h-[40px] px-3 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-bold text-white inline-flex items-center justify-center gap-2"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>تبديل الحساب</span>
          </button>
          <button
            type="button"
            onClick={onBack}
            className="flex-1 min-h-[40px] px-3 rounded-lg border border-rose-500/35 bg-rose-950/35 hover:bg-rose-900/50 text-xs font-bold text-rose-200 inline-flex items-center justify-center gap-2"
          >
            <Power className="w-3.5 h-3.5" />
            <span>إغلاق النظام</span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <div
      data-testid="hacker-desktop-os"
      style={{ background: activeWallpaper.fallbackGradient }}
      className="h-[100dvh] w-full text-slate-100 flex flex-col overflow-hidden select-none relative"
    >
      {/* Calm Windows 10/11 Desktop Wallpaper */}
      <img
        src={activeWallpaper.imageUrl}
        alt={activeWallpaper.name}
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/12 via-transparent to-slate-950/35 pointer-events-none" />

      {/* Desktop Canvas (Shortcuts + Floating Windows + Start Menu) */}
      <div
        ref={canvasRef}
        onClick={() => {
          setStartMenuOpen(false);
          setSelectedIconId(null);
        }}
        className="relative flex-1 min-h-0 overflow-hidden"
      >
        {/* Subtle Windows Toast Feedback Banner */}
        {actionFeedback && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[150] px-4 py-2 rounded-xl border border-white/20 bg-slate-900/90 backdrop-blur-xl text-xs font-bold text-white shadow-2xl flex items-center gap-2 pointer-events-none">
            <ShieldAlert className="w-4 h-4 text-sky-400 shrink-0" />
            <span>{actionFeedback}</span>
          </div>
        )}

        {/* Windows Desktop Shortcut Icons Grid */}
        <div className="absolute top-4 right-4 z-10 grid grid-flow-col grid-rows-4 gap-2.5">
          {DESKTOP_APPS.map((app) => {
            const isSelected = selectedIconId === app.id;
            const win = windows[app.id];
            return (
              <button
                key={app.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  openOrFocusApp(app.id);
                }}
                className={`group w-[100px] p-2 rounded-xl border flex flex-col items-center gap-1.5 text-center transition-all focus-visible:outline-none ${
                  isSelected
                    ? 'bg-white/20 border-white/40 backdrop-blur-md shadow-lg'
                    : 'border-transparent hover:bg-white/12 hover:border-white/20'
                }`}
              >
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-[0_8px_20px_rgba(0,0,0,0.35)] relative transition-transform group-hover:scale-105 ${app.tileBg}`}
                >
                  {app.icon}
                  {win.isOpen && (
                    <span className="absolute -bottom-1.5 w-3.5 h-1 rounded-full bg-sky-300 shadow" />
                  )}
                </div>
                <span className="text-[11px] font-semibold text-white leading-tight drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)] line-clamp-2">
                  {app.shortTitle}
                </span>
              </button>
            );
          })}
        </div>

        {/* Floating Windows (Windows 11 Mica/Acrylic Style) */}
        {openWindowList.map((win) => {
          if (win.isMinimized) return null;
          const isFocused = win.zIndex === topOpenZ;
          const appMeta = DESKTOP_APPS.find((a) => a.id === win.id);

          const styleObj: React.CSSProperties = win.isMaximized
            ? {
                left: 0,
                top: 0,
                width: '100%',
                height: '100%',
                zIndex: win.zIndex,
              }
            : {
                left: win.x,
                top: win.y,
                width: win.width,
                height: win.height,
                zIndex: win.zIndex,
              };

          return (
            <div
              key={win.id}
              data-testid={`desktop-window-${win.id}`}
              onPointerDown={() => {
                if (!isFocused) bringToFront(win.id);
              }}
              style={styleObj}
              className={`absolute flex flex-col backdrop-blur-2xl overflow-hidden transition-shadow ${
                win.isMaximized ? 'rounded-none' : 'rounded-xl'
              } ${
                isFocused
                  ? 'bg-[#0F172A]/94 border border-white/22 shadow-[0_24px_64px_rgba(0,0,0,0.65)]'
                  : 'bg-[#0F172A]/86 border border-white/12 shadow-[0_14px_38px_rgba(0,0,0,0.45)]'
              }`}
            >
              {/* Classic Windows Title Bar */}
              <div
                onPointerDown={(e) => startWindowDrag(win.id, e)}
                onDoubleClick={() => toggleMaximizeWindow(win.id)}
                className={`h-10 shrink-0 px-3 border-b flex items-center justify-between gap-2 cursor-move ${
                  isFocused
                    ? 'bg-slate-900/95 border-white/12'
                    : 'bg-slate-900/70 border-white/8'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${
                      appMeta?.tileBg ?? 'bg-sky-600 text-white'
                    }`}
                  >
                    {appMeta
                      ? React.cloneElement(
                          appMeta.icon as React.ReactElement<{ className?: string }>,
                          { className: 'w-3.5 h-3.5' }
                        )
                      : null}
                  </span>
                  <span className="text-xs font-bold text-white truncate">{win.title}</span>
                </div>

                {/* Classic Window Controls: Minimize, Maximize/Restore, Close */}
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleMinimizeWindow(win.id)}
                    className="w-8 h-7 rounded-md hover:bg-white/12 text-slate-300 hover:text-white flex items-center justify-center transition-colors"
                    title="تصغير"
                    aria-label={`تصغير ${win.title}`}
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleMaximizeWindow(win.id)}
                    className="w-8 h-7 rounded-md hover:bg-white/12 text-slate-300 hover:text-white flex items-center justify-center transition-colors"
                    title={win.isMaximized ? 'استعادة الحجم' : 'تكبير'}
                    aria-label={win.isMaximized ? `استعادة ${win.title}` : `تكبير ${win.title}`}
                  >
                    {win.isMaximized ? (
                      <Minimize2 className="w-3.5 h-3.5" />
                    ) : (
                      <Maximize2 className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => closeWindow(win.id)}
                    className="w-8 h-7 rounded-md hover:bg-[#e81123] text-slate-300 hover:text-white flex items-center justify-center transition-colors"
                    title="إغلاق"
                    aria-label={`إغلاق ${win.title}`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Window Interior Content */}
              <div className="flex-1 min-h-0 overflow-hidden">{renderWindowBody(win.id)}</div>

              {/* Resize Handles (Disabled when maximized) */}
              {!win.isMaximized && (
                <>
                  <div
                    onPointerDown={(e) => startWindowResize(win.id, 'r', e)}
                    className="absolute top-10 right-0 bottom-3 w-1.5 cursor-ew-resize hover:bg-sky-400/35"
                  />
                  <div
                    onPointerDown={(e) => startWindowResize(win.id, 'b', e)}
                    className="absolute left-3 right-3 bottom-0 h-1.5 cursor-ns-resize hover:bg-sky-400/35"
                  />
                  <div
                    onPointerDown={(e) => startWindowResize(win.id, 'br', e)}
                    className="absolute right-0 bottom-0 w-3.5 h-3.5 cursor-nwse-resize"
                    title="تغيير الحجم"
                  />
                  <div
                    onPointerDown={(e) => startWindowResize(win.id, 'bl', e)}
                    className="absolute left-0 bottom-0 w-3.5 h-3.5 cursor-nesw-resize flex items-end justify-start p-1"
                    title="تغيير الحجم"
                  >
                    <span className="w-2 h-2 border-b-2 border-l-2 border-white/35 block" />
                  </div>
                </>
              )}
            </div>
          );
        })}

        {/* Authentic Frosted Windows Start Menu Popover */}
        {startMenuOpen && (
          <div
            data-testid="windows-start-menu"
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-3 right-3 z-[200] w-[380px] rounded-2xl border border-white/18 bg-[#0F172A]/95 backdrop-blur-2xl shadow-[0_28px_80px_rgba(0,0,0,0.75)] overflow-hidden flex flex-col"
          >
            {/* Start Search */}
            <div className="p-4 pb-3 space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={startSearch}
                  onChange={(e) => setStartSearch(e.target.value)}
                  placeholder="ابحث عن تطبيق أو أداة..."
                  className="w-full min-h-[38px] pr-9 pl-3 py-1.5 rounded-full bg-slate-950/80 border border-white/15 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-sky-400"
                />
              </div>

              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold text-slate-200">التطبيقات المثبتة</span>
                <span className="text-[11px] font-mono-tabular text-sky-300">
                  الأنظمة المستعادة: {restoredCount}/6
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {filteredStartApps.map((app) => (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => openOrFocusApp(app.id)}
                    className="p-2.5 rounded-xl hover:bg-white/10 flex flex-col items-center gap-1.5 text-center transition-colors"
                  >
                    <span
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shadow ${app.tileBg}`}
                    >
                      {React.cloneElement(
                        app.icon as React.ReactElement<{ className?: string }>,
                        { className: 'w-5 h-5' }
                      )}
                    </span>
                    <span className="text-[11px] font-medium text-slate-100 leading-tight line-clamp-2">
                      {app.shortTitle}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Start Footer (User + Account Switch + Power/Exit) */}
            <div className="px-4 py-3 border-t border-white/10 bg-slate-950/60 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-sky-500/20 border border-sky-400/40 flex items-center justify-center shrink-0">
                  <User className="w-4 h-4 text-sky-300" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">{session.hackerName}</p>
                  <p className="text-[10px] font-mono-tabular text-slate-400 truncate">
                    {session.ip}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={onSwitchSession}
                  className="min-h-[34px] px-2.5 rounded-lg hover:bg-white/10 text-xs font-semibold text-slate-200 inline-flex items-center gap-1"
                  title="تبديل الحساب"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>تبديل</span>
                </button>
                <button
                  type="button"
                  onClick={onBack}
                  className="min-h-[34px] w-9 rounded-lg hover:bg-rose-500/25 text-rose-300 flex items-center justify-center"
                  title="إغلاق النظام"
                  aria-label="إغلاق النظام"
                >
                  <Power className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Authentic Windows Bottom Taskbar */}
      <footer
        data-testid="windows-taskbar"
        className="relative z-[180] h-12 shrink-0 border-t border-white/12 bg-[#0B1120]/88 backdrop-blur-2xl px-3 flex items-center justify-between gap-3"
      >
        {/* Start Button + Open Windows */}
        <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-x-auto">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setStartMenuOpen((v) => !v);
            }}
            className={`min-h-[36px] px-3 rounded-lg text-xs font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
              startMenuOpen
                ? 'bg-white/20 text-white'
                : 'hover:bg-white/12 text-slate-100'
            }`}
          >
            <WindowsStartLogo className="w-4 h-4 shrink-0" />
            <span>ابدأ</span>
          </button>

          <span className="w-px h-5 bg-white/12 mx-1 shrink-0" />

          {openWindowList.length === 0 ? (
            <span className="text-[11px] text-slate-400 px-2 truncate">
              اضغط على أي أيقونة على سطح المكتب لفتح نافذتها
            </span>
          ) : (
            openWindowList.map((win) => {
              const appMeta = DESKTOP_APPS.find((a) => a.id === win.id);
              const isActive = !win.isMinimized && win.zIndex === topOpenZ;
              return (
                <button
                  key={win.id}
                  type="button"
                  onClick={() => toggleMinimizeWindow(win.id)}
                  className={`relative min-h-[36px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors ${
                    isActive
                      ? 'bg-white/16 text-white'
                      : win.isMinimized
                        ? 'text-slate-400 hover:bg-white/10 hover:text-slate-200'
                        : 'bg-white/8 text-slate-200 hover:bg-white/14'
                  }`}
                >
                  {appMeta &&
                    React.cloneElement(
                      appMeta.icon as React.ReactElement<{ className?: string }>,
                      { className: 'w-3.5 h-3.5 text-sky-300 shrink-0' }
                    )}
                  <span className="truncate max-w-[145px]">{win.title}</span>
                  <span
                    className={`absolute bottom-0.5 left-1/2 -translate-x-1/2 h-[3px] rounded-full transition-all ${
                      isActive
                        ? 'w-5 bg-sky-400'
                        : win.isMinimized
                          ? 'w-1.5 bg-slate-400'
                          : 'w-3 bg-sky-300/60'
                    }`}
                  />
                </button>
              );
            })
          )}
        </div>

        {/* Windows System Tray (Lockout Alerts, Systems Count, Network, Clock & Date) */}
        <div className="flex items-center gap-2 shrink-0">
          {policeLockRemaining && (
            <span className="px-2.5 py-1 rounded-md border border-rose-400/50 bg-rose-950/60 text-rose-200 text-[11px] font-mono-tabular font-bold inline-flex items-center gap-1 whitespace-nowrap">
              <Clock className="w-3 h-3 text-rose-300" />
              <span>الشرطة: {policeLockRemaining}</span>
            </span>
          )}
          {hackerLockRemaining && (
            <span className="px-2.5 py-1 rounded-md border border-amber-400/50 bg-amber-950/60 text-amber-200 text-[11px] font-mono-tabular font-bold inline-flex items-center gap-1 whitespace-nowrap">
              <Clock className="w-3 h-3 text-amber-300" />
              <span>الهكر: {hackerLockRemaining}</span>
            </span>
          )}

          <button
            type="button"
            onClick={() => openOrFocusApp('systems')}
            className="min-h-[34px] px-2.5 rounded-lg hover:bg-white/10 text-[11px] font-mono-tabular font-semibold text-slate-200 whitespace-nowrap"
            title="حالة الأنظمة الستة"
          >
            الأنظمة: {restoredCount}/6
          </button>

          <button
            type="button"
            onClick={() => openOrFocusApp('settings')}
            className="min-h-[34px] px-2 rounded-lg hover:bg-white/10 text-slate-200 flex items-center gap-1.5"
            title="الشبكة وإعدادات الجهاز"
          >
            <Wifi className={`w-4 h-4 ${bothSidesPresent ? 'text-sky-300' : 'text-amber-300'}`} />
          </button>

          <div className="px-2 py-0.5 rounded-lg hover:bg-white/10 text-end font-mono-tabular leading-tight">
            <div className="text-[11px] font-bold text-white">{timeFormatted}</div>
            <div className="text-[10px] text-slate-300">{dateFormatted}</div>
          </div>
        </div>
      </footer>
    </div>
  );
};

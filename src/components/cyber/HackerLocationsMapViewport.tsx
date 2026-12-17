import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Crosshair,
  LocateFixed,
  Maximize2,
  Move,
  Shield,
  Skull,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { CircleHuntState, HackerLocationNode } from '../../types/cyber';

interface HackerLocationsMapViewportProps {
  mapUrl: string;
  locations: HackerLocationNode[];
  selectedLocationId?: string | null;
  onSelectLocation?: (loc: HackerLocationNode) => void;
  activeHunt?: CircleHuntState | null;
  /** Admin placement / editing support */
  placementMode?: boolean;
  editingCoords?: { x: number; y: number } | null;
  onMapCoordinateClick?: (xPct: number, yPct: number) => void;
  /** Visual variant: 'windows' for Desktop Windows OS, 'cyber' for Mobile/Admin */
  variant?: 'windows' | 'cyber';
  /** Height class for viewport container */
  viewportHeightClass?: string;
}

function clampPct(val: number): number {
  if (!Number.isFinite(val)) return 50;
  return Math.round(Math.max(2, Math.min(98, val)) * 10) / 10;
}

export const HackerLocationsMapViewport: React.FC<HackerLocationsMapViewportProps> = ({
  mapUrl,
  locations,
  selectedLocationId,
  onSelectLocation,
  activeHunt,
  placementMode = false,
  editingCoords = null,
  onMapCoordinateClick,
  variant = 'cyber',
  viewportHeightClass = 'h-[320px] sm:h-[360px]',
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const mapInnerRef = useRef<HTMLDivElement | null>(null);

  // Start slightly zoomed-in (1.6x) so the map can immediately pan up, down, left, and right
  const [zoom, setZoom] = useState<number>(1.6);
  const [isPanning, setIsPanning] = useState(false);

  const panStateRef = useRef<{
    clientX: number;
    clientY: number;
    origScrollLeft: number;
    origScrollTop: number;
    moved: boolean;
  } | null>(null);

  const holdIntervalRef = useRef<number | null>(null);

  const stopHoldPan = useCallback(() => {
    if (holdIntervalRef.current !== null) {
      window.clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
  }, []);

  useEffect(() => stopHoldPan, [stopHoldPan]);

  const scrollByDirection = useCallback((dx: number, dy: number, smooth = true) => {
    const vp = viewportRef.current;
    if (!vp) return;
    if (vp.scrollWidth <= vp.clientWidth + 2 && vp.scrollHeight <= vp.clientHeight + 2) {
      // Auto zoom slightly when user clicks pan buttons while zoomed out at 1.0x
      setZoom((z) => (z < 1.5 ? 1.6 : z));
      return;
    }
    vp.scrollBy({
      left: dx,
      top: dy,
      behavior: smooth ? 'smooth' : 'auto',
    });
  }, []);

  const startHoldPan = (dx: number, dy: number) => {
    stopHoldPan();
    scrollByDirection(dx, dy, true);
    holdIntervalRef.current = window.setInterval(() => {
      scrollByDirection(Math.round(dx * 0.45), Math.round(dy * 0.45), false);
    }, 90);
  };

  const centerOnPercent = useCallback((xPct: number, yPct: number, smooth = true) => {
    const vp = viewportRef.current;
    const inner = mapInnerRef.current;
    if (!vp || !inner) return;
    const targetX = (xPct / 100) * inner.clientWidth - vp.clientWidth / 2;
    const targetY = (yPct / 100) * inner.clientHeight - vp.clientHeight / 2;
    vp.scrollTo({
      left: Math.max(0, targetX),
      top: Math.max(0, targetY),
      behavior: smooth ? 'smooth' : 'auto',
    });
  }, []);

  // Center map smoothly on initial mount or when an active hunt starts
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (activeHunt) {
        centerOnPercent(activeHunt.circleCenterX, activeHunt.circleCenterY, false);
      } else if (selectedLocationId) {
        const sel = locations.find((l) => l.id === selectedLocationId);
        if (sel) centerOnPercent(sel.x, sel.y, false);
        else centerOnPercent(50, 50, false);
      } else {
        centerOnPercent(50, 50, false);
      }
    }, 50);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeHunt?.huntId]);

  const handleZoomStep = (delta: number) => {
    const vp = viewportRef.current;
    const inner = mapInnerRef.current;
    let centerXPct = 50;
    let centerYPct = 50;
    if (vp && inner && inner.clientWidth > 0 && inner.clientHeight > 0) {
      centerXPct = ((vp.scrollLeft + vp.clientWidth / 2) / inner.clientWidth) * 100;
      centerYPct = ((vp.scrollTop + vp.clientHeight / 2) / inner.clientHeight) * 100;
    }

    setZoom((prev) => {
      const next = Math.max(1, Math.min(3.2, Number((prev + delta).toFixed(2))));
      window.requestAnimationFrame(() => {
        centerOnPercent(centerXPct, centerYPct, false);
      });
      return next;
    });
  };

  const handleResetView = () => {
    if (zoom <= 1.05) {
      setZoom(1.6);
      window.requestAnimationFrame(() => {
        if (activeHunt) {
          centerOnPercent(activeHunt.circleCenterX, activeHunt.circleCenterY, true);
        } else {
          centerOnPercent(50, 50, true);
        }
      });
    } else {
      setZoom(1);
      window.requestAnimationFrame(() => {
        viewportRef.current?.scrollTo({ left: 0, top: 0, behavior: 'smooth' });
      });
    }
  };

  const handleFocusTarget = () => {
    if (zoom < 1.5) setZoom(1.75);
    window.requestAnimationFrame(() => {
      if (activeHunt) {
        centerOnPercent(activeHunt.circleCenterX, activeHunt.circleCenterY, true);
        return;
      }
      const sel = locations.find((l) => l.id === selectedLocationId) ?? locations[0];
      if (sel) {
        centerOnPercent(sel.x, sel.y, true);
      } else {
        centerOnPercent(50, 50, true);
      }
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if ((e.target as HTMLElement).closest('button')) return;
    const vp = viewportRef.current;
    if (!vp) return;

    // Support smooth pointer drag panning for mouse, pen, and touch
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsPanning(true);
    panStateRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      origScrollLeft: vp.scrollLeft,
      origScrollTop: vp.scrollTop,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const vp = viewportRef.current;
    const pan = panStateRef.current;
    if (!isPanning || !pan || !vp) return;

    const dx = e.clientX - pan.clientX;
    const dy = e.clientY - pan.clientY;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
      pan.moved = true;
    }
    vp.scrollLeft = pan.origScrollLeft - dx;
    vp.scrollTop = pan.origScrollTop - dy;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsPanning(false);
    window.setTimeout(() => {
      if (panStateRef.current) panStateRef.current.moved = false;
    }, 40);
  };

  const handleMapSurfaceClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (panStateRef.current?.moved) return;
    if (!onMapCoordinateClick) return;
    const inner = mapInnerRef.current;
    if (!inner) return;
    const rect = inner.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const xPct = clampPct(((e.clientX - rect.left) / rect.width) * 100);
    const yPct = clampPct(((e.clientY - rect.top) / rect.height) * 100);
    onMapCoordinateClick(xPct, yPct);
  };

  const isWin = variant === 'windows';
  const hudPanelCls = isWin
    ? 'bg-slate-900/88 border border-white/20 text-white rounded-xl shadow-xl backdrop-blur-md'
    : 'bg-[#030B05]/92 border border-[#22c55e]/45 text-[#86efac] rounded-lg shadow-xl backdrop-blur-md';
  const hudBtnCls = isWin
    ? 'hover:bg-white/15 active:bg-white/25 text-white transition-colors'
    : 'hover:bg-[#0D2E16] active:bg-[#144221] text-[#86efac] transition-colors';

  return (
    <div
      className={`relative overflow-hidden select-none ${
        isWin
          ? 'rounded-xl border border-white/15 bg-slate-950'
          : 'border border-[#22c55e]/35 bg-[#040906]'
      }`}
    >
      {/* Scrollable & Pannable 4-Direction Map Canvas */}
      <div
        ref={viewportRef}
        dir="ltr"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={(e) => {
          if (e.key === 'ArrowUp') {
            e.preventDefault();
            scrollByDirection(0, -110);
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            scrollByDirection(0, 110);
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            scrollByDirection(-110, 0);
          } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            scrollByDirection(110, 0);
          }
        }}
        tabIndex={0}
        aria-label="خريطة مواقع الهاكرز التفاعلية القابلة للتحريك"
        className={`relative w-full ${viewportHeightClass} overflow-auto touch-none focus:outline-none ${
          placementMode
            ? 'cursor-crosshair'
            : isPanning
              ? 'cursor-grabbing'
              : 'cursor-grab'
        }`}
      >
        <div
          ref={mapInnerRef}
          onClick={handleMapSurfaceClick}
          style={{ width: `${Math.round(zoom * 100)}%`, minWidth: '100%' }}
          className="relative aspect-[16/10] bg-slate-950"
        >
          <img
            src={mapUrl}
            alt="خريطة مواقع الهاكرز والمدينة"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-85 pointer-events-none select-none"
            draggable={false}
          />

          {/* Subtle Tactical Spatial Grid + Contrast Vignette */}
          <div
            className="absolute inset-0 pointer-events-none opacity-25"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(148,163,184,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.22) 1px, transparent 1px)',
              backgroundSize: '10% 10%',
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/20 pointer-events-none" />

          {/* Active Search Circle Overlay */}
          {activeHunt && (
            <div
              style={{
                left: `${activeHunt.circleCenterX}%`,
                top: `${activeHunt.circleCenterY}%`,
                width: `${activeHunt.circleRadiusPct * 2}%`,
              }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 aspect-square rounded-full border-2 pointer-events-none transition-all duration-500 flex items-center justify-center ${
                activeHunt.status === 'revealed'
                  ? 'border-emerald-300 bg-emerald-400/20 shadow-[0_0_24px_rgba(52,211,153,0.45)]'
                  : activeHunt.status === 'signal_lost'
                    ? 'border-rose-400/75 bg-rose-500/15 border-dashed'
                    : 'border-amber-300 bg-amber-400/15 border-dashed shadow-[0_0_24px_rgba(251,191,36,0.3)]'
              }`}
            >
              <span className="px-2 py-0.5 rounded bg-slate-950/90 border border-white/25 text-[10px] font-mono-tabular font-black text-white whitespace-nowrap shadow">
                {activeHunt.status === 'revealed'
                  ? 'تم كشف الوكر!'
                  : activeHunt.status === 'signal_lost'
                    ? 'ضاعت الإشارة!'
                    : `دائرة ${activeHunt.circleRadiusPct}%`}
              </span>
            </div>
          )}

          {/* Admin Draft Placement Marker */}
          {editingCoords && (
            <div
              style={{ left: `${editingCoords.x}%`, top: `${editingCoords.y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none"
            >
              <div className="w-8 h-8 rounded-full bg-amber-400/30 border-2 border-amber-300 flex items-center justify-center animate-pulse" />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-3.5 h-3.5 rounded-full bg-amber-400 border-2 border-slate-950" />
              </div>
            </div>
          )}

          {/* Hacker / Police Location Pins */}
          {locations.map((loc) => {
            const isSelected = selectedLocationId === loc.id;
            const badgeCls =
              loc.role === 'police'
                ? 'bg-sky-500 border-white text-white'
                : loc.compromised || loc.role === 'dual'
                  ? 'bg-amber-400 border-white text-slate-950'
                  : 'bg-emerald-500 border-white text-slate-950';

            return (
              <button
                key={loc.id}
                type="button"
                onClick={(ev) => {
                  ev.stopPropagation();
                  if (panStateRef.current?.moved) return;
                  onSelectLocation?.(loc);
                }}
                style={{ left: `${loc.x}%`, top: `${loc.y}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 z-10 transition-transform ${
                  isSelected ? 'scale-125 z-30' : 'hover:scale-110'
                }`}
                title={`${loc.hackerName} (${loc.ip})`}
              >
                <div
                  className={`w-8 h-8 rounded-xl border-2 flex items-center justify-center shadow-lg ${badgeCls} ${
                    isSelected ? 'ring-2 ring-white/80' : ''
                  }`}
                >
                  {loc.role === 'police' ? (
                    <Shield className="w-4 h-4" />
                  ) : (
                    <Skull className="w-4 h-4" />
                  )}
                </div>
                <div className="mt-1 px-1.5 py-0.5 rounded bg-slate-950/90 border border-white/20 text-[9.5px] font-mono-tabular font-bold text-slate-100 whitespace-nowrap shadow">
                  {loc.ip}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Top HUD: Drag Hint + Zoom Controls */}
      <div className="absolute top-2.5 left-2.5 right-2.5 z-30 flex items-center justify-between gap-2 pointer-events-none">
        <div
          className={`pointer-events-auto px-2.5 py-1 text-[10.5px] font-bold inline-flex items-center gap-1.5 ${hudPanelCls}`}
        >
          <Move className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <span className="hidden sm:inline">اسحب الخريطة أو استخدم الأسهم للتحريك</span>
          <span className="sm:hidden">اسحب للتحريك</span>
        </div>

        <div className={`pointer-events-auto flex items-center p-0.5 ${hudPanelCls}`}>
          <button
            type="button"
            onClick={() => handleZoomStep(-0.3)}
            disabled={zoom <= 1}
            className={`w-8 h-8 rounded-lg flex items-center justify-center disabled:opacity-35 ${hudBtnCls}`}
            title="تصغير الخريطة"
            aria-label="تصغير الخريطة"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="px-1.5 text-[11px] font-mono-tabular font-bold min-w-[40px] text-center">
            {zoom.toFixed(1)}x
          </span>
          <button
            type="button"
            onClick={() => handleZoomStep(0.3)}
            disabled={zoom >= 3.2}
            className={`w-8 h-8 rounded-lg flex items-center justify-center disabled:opacity-35 ${hudBtnCls}`}
            title="تكبير الخريطة"
            aria-label="تكبير الخريطة"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <span className="w-px h-4 bg-white/15 mx-0.5" />
          <button
            type="button"
            onClick={handleFocusTarget}
            className={`w-8 h-8 rounded-lg flex items-center justify-center ${hudBtnCls}`}
            title="التركيز على العقدة أو الدائرة"
            aria-label="التركيز على الهدف"
          >
            <Crosshair className="w-4 h-4 text-amber-300" />
          </button>
          <button
            type="button"
            onClick={handleResetView}
            className={`w-8 h-8 rounded-lg flex items-center justify-center ${hudBtnCls}`}
            title={zoom <= 1.05 ? 'تكبير افتراضي للتحريك' : 'عرض الخريطة بالكامل'}
            aria-label="إعادة ضبط عرض الخريطة"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Bottom Corner 4-Way Directional Pad (Up, Down, Left, Right) */}
      <div
        dir="ltr"
        className={`absolute bottom-2.5 right-2.5 z-30 p-1 grid grid-cols-3 gap-0.5 pointer-events-auto ${hudPanelCls}`}
        aria-label="أزرار تحريك الخريطة في الاتجاهات الأربعة"
      >
        <div />
        <button
          type="button"
          onPointerDown={() => startHoldPan(0, -130)}
          onPointerUp={stopHoldPan}
          onPointerLeave={stopHoldPan}
          onPointerCancel={stopHoldPan}
          className={`w-8 h-8 rounded-md flex items-center justify-center ${hudBtnCls}`}
          title="تحريك للأعلى"
          aria-label="تحريك الخريطة للأعلى"
        >
          <ChevronUp className="w-4 h-4" />
        </button>
        <div />

        <button
          type="button"
          onPointerDown={() => startHoldPan(-130, 0)}
          onPointerUp={stopHoldPan}
          onPointerLeave={stopHoldPan}
          onPointerCancel={stopHoldPan}
          className={`w-8 h-8 rounded-md flex items-center justify-center ${hudBtnCls}`}
          title="تحريك لليسار"
          aria-label="تحريك الخريطة لليسار"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => centerOnPercent(50, 50, true)}
          className={`w-8 h-8 rounded-md flex items-center justify-center ${hudBtnCls}`}
          title="توسيط الخريطة"
          aria-label="توسيط الخريطة"
        >
          <LocateFixed className="w-3.5 h-3.5 text-sky-300" />
        </button>
        <button
          type="button"
          onPointerDown={() => startHoldPan(130, 0)}
          onPointerUp={stopHoldPan}
          onPointerLeave={stopHoldPan}
          onPointerCancel={stopHoldPan}
          className={`w-8 h-8 rounded-md flex items-center justify-center ${hudBtnCls}`}
          title="تحريك لليمين"
          aria-label="تحريك الخريطة لليمين"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        <div />
        <button
          type="button"
          onPointerDown={() => startHoldPan(0, 130)}
          onPointerUp={stopHoldPan}
          onPointerLeave={stopHoldPan}
          onPointerCancel={stopHoldPan}
          className={`w-8 h-8 rounded-md flex items-center justify-center ${hudBtnCls}`}
          title="تحريك للأسفل"
          aria-label="تحريك الخريطة للأسفل"
        >
          <ChevronDown className="w-4 h-4" />
        </button>
        <div />
      </div>

      {/* Placement Mode Bottom-Left Helper Badge (Admin) */}
      {placementMode && (
        <div className="absolute bottom-3 left-3 z-30 px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 text-[11px] font-black shadow-xl pointer-events-none">
          انقر على الخريطة لوضع الموقع
        </div>
      )}
    </div>
  );
};

import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Compass,
  MapPin as MapPinIcon,
  Maximize2,
  RotateCcw,
  Search,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { MapPin, MapPinCategory, PhoneLanguage, PhoneThemeMode } from '../../types/mdt';
import { getMapCategoryMeta, MAP_PIN_CATEGORIES } from '../../utils/mapCategories';
import { getPhoneCopy } from '../../utils/phoneI18n';
import { CITY_MAP_IMAGE_URL } from '../TurfMapCanvas';

interface PhoneMapsAppProps {
  cityName: string;
  cityMapUrl?: string;
  mapPins: MapPin[];
  theme: PhoneThemeMode;
  language: PhoneLanguage;
  onBack: () => void;
}

export const PhoneMapsApp: React.FC<PhoneMapsAppProps> = ({
  cityName,
  cityMapUrl,
  mapPins,
  theme,
  language,
  onBack,
}) => {
  const copy = getPhoneCopy(language);
  const isLight = theme === 'light';
  const viewportRef = useRef<HTMLDivElement>(null);

  const [zoom, setZoom] = useState(1.3);
  const [fitAll, setFitAll] = useState(false);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<MapPinCategory | 'all'>('all');
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [sheetExpanded, setSheetExpanded] = useState(false);

  const panStartRef = useRef<{
    clientX: number;
    clientY: number;
    origScrollLeft: number;
    origScrollTop: number;
    moved: boolean;
  } | null>(null);
  const sheetDragStartYRef = useRef<number | null>(null);
  const [isPanning, setIsPanning] = useState(false);

  const effectiveMapUrl = cityMapUrl?.trim() ? cityMapUrl.trim() : CITY_MAP_IMAGE_URL;

  const filteredPins = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mapPins.filter((pin) => {
      if (activeCategory !== 'all' && pin.category !== activeCategory) return false;
      if (!q) return true;
      const meta = getMapCategoryMeta(pin.category);
      return (
        pin.name.toLowerCase().includes(q) ||
        pin.description.toLowerCase().includes(q) ||
        meta.labelAr.toLowerCase().includes(q) ||
        meta.labelEn.toLowerCase().includes(q)
      );
    });
  }, [mapPins, activeCategory, search]);

  const selectedPin = useMemo(
    () => (selectedPinId ? mapPins.find((p) => p.id === selectedPinId) ?? null : null),
    [mapPins, selectedPinId]
  );

  const handleZoomChange = (delta: number) => {
    setFitAll(false);
    setZoom((prev) => Math.max(0.75, Math.min(3.0, Number((prev + delta).toFixed(2)))));
  };

  const centerOnPin = (pin: MapPin) => {
    setSelectedPinId(pin.id);
    setSheetExpanded(false);
    setFitAll(false);
    setTimeout(() => {
      const el = viewportRef.current;
      if (!el) return;
      const targetLeft = Math.max(0, (pin.x / 100) * el.scrollWidth - el.clientWidth / 2);
      const targetTop = Math.max(0, (pin.y / 100) * el.scrollHeight - el.clientHeight / 2);
      el.scrollTo({ left: targetLeft, top: targetTop, behavior: 'smooth' });
    }, 30);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || e.pointerType === 'touch' || !viewportRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsPanning(true);
    panStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      origScrollLeft: viewportRef.current.scrollLeft,
      origScrollTop: viewportRef.current.scrollTop,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPanning || !panStartRef.current || !viewportRef.current) return;
    const dx = e.clientX - panStartRef.current.clientX;
    const dy = e.clientY - panStartRef.current.clientY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      panStartRef.current.moved = true;
    }
    viewportRef.current.scrollLeft = panStartRef.current.origScrollLeft - dx;
    viewportRef.current.scrollTop = panStartRef.current.origScrollTop - dy;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPanning) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    setIsPanning(false);
    setTimeout(() => {
      panStartRef.current = null;
    }, 0);
  };

  const BackIcon = language === 'ar' ? ArrowRight : ArrowLeft;
  const surfaceGlass = isLight
    ? 'bg-white/88 border-black/10 text-slate-900'
    : 'bg-[#121926]/86 border-white/15 text-white';

  return (
    <div className="h-full w-full relative overflow-hidden bg-[#060a12] select-none">
      {/* 1. Edge-to-Edge Fullscreen Map Viewport */}
      <div
        ref={viewportRef}
        dir="ltr"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onClick={() => {
          if (!panStartRef.current?.moved) {
            setSelectedPinId(null);
            setSheetExpanded(false);
          }
        }}
        className={`w-full h-full overflow-auto select-none touch-pan-x touch-pan-y no-scrollbar ${
          isPanning ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div
          style={
            fitAll
              ? { width: '100%' }
              : { width: `${Math.round(zoom * 100)}%`, minWidth: '100%' }
          }
          className="mx-auto transition-[width] duration-150 ease-out pb-24"
        >
          <div className="relative w-full">
            <img
              src={effectiveMapUrl}
              alt={cityName}
              draggable={false}
              className="w-full h-auto block select-none pointer-events-none"
            />

          {/* Landmark Pin Markers */}
          {filteredPins.map((pin) => {
            const meta = getMapCategoryMeta(pin.category);
            const Icon = meta.Icon;
            const isSelected = selectedPinId === pin.id;
            return (
              <button
                key={pin.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (panStartRef.current?.moved) return;
                  centerOnPin(pin);
                }}
                style={{
                  left: `${pin.x}%`,
                  top: `${pin.y}%`,
                  transform: `translate(-50%, -100%) scale(${isSelected ? 1.24 : 1})`,
                }}
                className="absolute z-10 flex flex-col items-center group transition-transform"
                title={pin.name}
              >
                <div
                  className={`w-7 h-7 rounded-full border-2 flex items-center justify-center shadow-lg ${
                    isSelected ? 'border-white ring-2 ring-white/75' : 'border-white/90'
                  }`}
                  style={{ backgroundColor: meta.hex }}
                >
                  <Icon className="w-3.5 h-3.5 text-white" />
                </div>
                <div
                  className="w-0 h-0 border-l-[4px] border-r-[4px] border-t-[5px] border-l-transparent border-r-transparent -mt-[1px]"
                  style={{ borderTopColor: meta.hex }}
                />
                <span className="mt-0.5 px-1.5 py-0.5 rounded-md bg-black/80 text-white text-[9px] font-bold whitespace-nowrap max-w-[96px] truncate shadow">
                  {pin.name}
                </span>
              </button>
            );
          })}
          </div>
        </div>
      </div>

      {/* 2. Floating Translucent Apple Maps Search & Category Chips Bar */}
      <div className="pointer-events-none absolute top-2.5 inset-x-2.5 z-20 space-y-2 max-w-full min-w-0 overflow-hidden">
        {/* Search Row */}
        <div
          className={`pointer-events-auto flex items-center gap-1.5 p-1.5 rounded-2xl border backdrop-blur-xl shadow-xl min-w-0 ${surfaceGlass}`}
        >
          <button
            type="button"
            onClick={onBack}
            className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors shrink-0 ${
              isLight ? 'bg-slate-100 text-slate-700 hover:bg-slate-200' : 'bg-white/10 text-white hover:bg-white/20'
            }`}
            aria-label={copy.setup.back}
          >
            <BackIcon className="w-4 h-4" />
          </button>

          <div className="relative flex-1 min-w-0">
            <Search
              className={`w-3.5 h-3.5 absolute top-1/2 -translate-y-1/2 ${
                language === 'ar' ? 'right-2.5' : 'left-2.5'
              } ${isLight ? 'text-slate-400' : 'text-slate-400'}`}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                if (e.target.value.trim()) setSheetExpanded(true);
              }}
              placeholder={copy.maps.searchPlaceholder}
              className={`w-full h-8 rounded-xl text-[11px] font-medium focus:outline-none ${
                language === 'ar' ? 'pr-8 pl-7' : 'pl-8 pr-7'
              } ${
                isLight
                  ? 'bg-slate-100/90 text-slate-900 placeholder:text-slate-400'
                  : 'bg-black/35 text-white placeholder:text-slate-400'
              }`}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className={`absolute top-1/2 -translate-y-1/2 p-1 ${
                  language === 'ar' ? 'left-1.5' : 'right-1.5'
                } text-slate-400 hover:text-slate-200`}
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setFitAll((v) => !v);
              setZoom(1);
            }}
            className={`w-8 h-8 rounded-xl flex items-center justify-center border shrink-0 transition-colors ${
              fitAll
                ? 'bg-sky-500 text-white border-sky-400'
                : isLight
                  ? 'bg-slate-100 border-slate-200 text-slate-700'
                  : 'bg-white/10 border-white/10 text-slate-200'
            }`}
            title={language === 'ar' ? 'ملاءمة الخريطة' : 'Fit map'}
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Floating Horizontal Category Pills */}
        <div className="pointer-events-auto w-full max-w-full min-w-0 flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={`shrink-0 px-3 py-1 rounded-full text-[10px] font-bold border backdrop-blur-xl shadow-md transition-colors ${
              activeCategory === 'all'
                ? 'bg-sky-600 text-white border-sky-400'
                : isLight
                  ? 'bg-white/88 text-slate-800 border-black/10'
                  : 'bg-[#121926]/85 text-slate-200 border-white/15'
            }`}
          >
            {copy.maps.allCategories} ({mapPins.length})
          </button>
          {MAP_PIN_CATEGORIES.map((cat) => {
            const count = mapPins.filter((p) => p.category === cat.id).length;
            const active = activeCategory === cat.id;
            const Icon = cat.Icon;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(active ? 'all' : cat.id)}
                className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border backdrop-blur-xl shadow-md transition-colors ${
                  active
                    ? 'text-white border-white/40'
                    : isLight
                      ? 'bg-white/88 text-slate-700 border-black/10'
                      : 'bg-[#121926]/85 text-slate-200 border-white/15'
                }`}
                style={active ? { backgroundColor: cat.hex } : undefined}
              >
                <Icon className="w-3 h-3 shrink-0" />
                <span>{language === 'ar' ? cat.labelAr : cat.labelEn}</span>
                {count > 0 && <span className="opacity-75 font-mono-tabular">({count})</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Side Floating Zoom Controls */}
      <div
        className={`absolute top-24 ${
          language === 'ar' ? 'left-2.5' : 'right-2.5'
        } z-20 flex flex-col gap-1 p-1 rounded-2xl border backdrop-blur-xl shadow-xl ${surfaceGlass}`}
      >
        <button
          type="button"
          onClick={() => handleZoomChange(0.3)}
          disabled={!fitAll && zoom >= 3}
          className="w-8 h-8 rounded-xl flex items-center justify-center hover:bg-sky-500/15 disabled:opacity-40"
          aria-label={copy.maps.zoomIn}
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => handleZoomChange(-0.3)}
          disabled={!fitAll && zoom <= 0.75}
          className="w-8 h-8 rounded-xl flex items-center justify-center hover:bg-sky-500/15 disabled:opacity-40"
          aria-label={copy.maps.zoomOut}
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => {
            setFitAll(false);
            setZoom(1.3);
            viewportRef.current?.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
          }}
          className="w-8 h-8 rounded-xl flex items-center justify-center hover:bg-sky-500/15"
          aria-label={copy.maps.resetView}
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Empty State Indicator */}
      {filteredPins.length === 0 && (
        <div className="pointer-events-none absolute inset-x-4 top-28 z-10 flex justify-center">
          <div className={`px-3.5 py-1.5 rounded-full backdrop-blur-md border text-[11px] flex items-center gap-1.5 shadow ${
            isLight
              ? 'bg-white/92 border-slate-200 text-slate-800'
              : 'bg-black/75 border-white/15 text-slate-200'
          }`}>
            <MapPinIcon className="w-3.5 h-3.5 text-sky-500" />
            <span>{copy.maps.noPins}</span>
          </div>
        </div>
      )}

      {/* 4. Apple Maps Interactive Bottom Sheet (Detail View OR Draggable/Expandable Nearby List) */}
      {selectedPin ? (() => {
        const meta = getMapCategoryMeta(selectedPin.category);
        const Icon = meta.Icon;
        return (
          <div
            onClick={(e) => e.stopPropagation()}
            className={`absolute inset-x-2 bottom-2 z-30 rounded-[24px] border p-3.5 shadow-2xl backdrop-blur-2xl space-y-2.5 ${
              isLight
                ? 'bg-white/95 border-black/10 text-slate-900'
                : 'bg-[#101725]/94 border-white/15 text-white'
            }`}
          >
            <div className="flex justify-center -mt-1">
              <span className="w-9 h-1 rounded-full bg-slate-400/40" />
            </div>

            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-md"
                  style={{ backgroundColor: meta.hex }}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-black truncate">{selectedPin.name}</p>
                  <p className="text-[10px] font-bold" style={{ color: meta.hex }}>
                    {language === 'ar' ? meta.labelAr : meta.labelEn}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPinId(null);
                    setSheetExpanded(true);
                  }}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold ${
                    isLight
                      ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      : 'bg-white/10 text-slate-200 hover:bg-white/20'
                  }`}
                >
                  {copy.maps.allLandmarks}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPinId(null)}
                  className={`p-1.5 rounded-full ${
                    isLight ? 'bg-slate-100 text-slate-500' : 'bg-white/10 text-slate-300'
                  }`}
                  aria-label={copy.maps.close}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {selectedPin.description && (
              <p
                className={`text-[11px] leading-relaxed rounded-xl p-2.5 border ${
                  isLight
                    ? 'bg-slate-50 border-slate-200 text-slate-700'
                    : 'bg-black/30 border-white/10 text-slate-300'
                }`}
              >
                {selectedPin.description}
              </p>
            )}

            <div className="flex items-center justify-between text-[10px] font-mono-tabular opacity-75 px-0.5">
              <span>
                {copy.maps.coordinates}: X {selectedPin.x.toFixed(1)}% · Y {selectedPin.y.toFixed(1)}%
              </span>
              <span>{cityName}</span>
            </div>
          </div>
        );
      })() : (
        <div
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => {
            sheetDragStartYRef.current = e.clientY;
          }}
          onPointerUp={(e) => {
            if (sheetDragStartYRef.current === null) return;
            const dy = e.clientY - sheetDragStartYRef.current;
            sheetDragStartYRef.current = null;
            if (dy < -24) setSheetExpanded(true);
            else if (dy > 24) setSheetExpanded(false);
          }}
          className={`absolute inset-x-0 bottom-0 z-30 rounded-t-[26px] border-t shadow-[0_-12px_36px_rgba(0,0,0,0.45)] backdrop-blur-2xl flex flex-col transition-[max-height] duration-250 ${
            sheetExpanded ? 'max-h-[54%]' : 'max-h-[58px]'
          } ${
            isLight
              ? 'bg-white/94 border-black/10 text-slate-900'
              : 'bg-[#101725]/92 border-white/15 text-white'
          }`}
        >
          {/* Sheet Grabber & Summary Bar */}
          <button
            type="button"
            onClick={() => setSheetExpanded((v) => !v)}
            className="w-full px-4 pt-2 pb-2.5 flex flex-col items-center gap-1.5 shrink-0"
          >
            <span className="w-9 h-1 rounded-full bg-slate-400/45" />
            <div className="w-full flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Compass className="w-4 h-4 text-sky-500 shrink-0" />
                <span className="text-xs font-extrabold truncate">
                  {copy.maps.nearbyPlaces}
                </span>
                <span className="text-[10px] opacity-65 font-mono-tabular shrink-0">
                  ({filteredPins.length})
                </span>
              </div>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-sky-500 shrink-0">
                <span>{cityName}</span>
                {sheetExpanded ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronUp className="w-4 h-4" />
                )}
              </span>
            </div>
          </button>

          {/* Expanded Landmarks List */}
          {sheetExpanded && (
            <div className={`flex-1 overflow-y-auto px-3 pb-3 space-y-1.5 border-t pt-2 ${isLight ? 'border-slate-200' : 'border-white/10'}`}>
              {filteredPins.length === 0 ? (
                <p className="py-6 text-center text-xs opacity-60">{copy.maps.noPins}</p>
              ) : (
                filteredPins.map((pin) => {
                  const meta = getMapCategoryMeta(pin.category);
                  const Icon = meta.Icon;
                  return (
                    <button
                      key={pin.id}
                      type="button"
                      onClick={() => centerOnPin(pin)}
                      className={`w-full p-2.5 rounded-2xl border flex items-center gap-2.5 text-start transition-colors ${
                        isLight
                          ? 'bg-slate-50/90 border-slate-200 hover:bg-slate-100'
                          : 'bg-white/5 border-white/10 hover:bg-white/10'
                      }`}
                    >
                      <span
                        className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0 shadow"
                        style={{ backgroundColor: meta.hex }}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-extrabold truncate">{pin.name}</p>
                        <p className="text-[10px] opacity-65 truncate">
                          {language === 'ar' ? meta.labelAr : meta.labelEn}
                          {pin.description ? ` · ${pin.description}` : ''}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

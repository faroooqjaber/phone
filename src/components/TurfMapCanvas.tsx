import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Circle,
  Edit3,
  Hand,
  Layers,
  MapPin,
  Maximize2,
  Pentagon,
  Plus,
  RotateCcw,
  Square,
  Trash2,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Gang, MapPin as CityMapPin, TurfPoint, TurfShapeType, TurfZone } from '../types/mdt';
import { getMapCategoryMeta } from '../utils/mapCategories';

export const CITY_MAP_IMAGE_URL = `${import.meta.env.BASE_URL}assets/aistudio/city-map.png`;

interface TurfMapCanvasProps {
  gangs: Gang[];
  turfZones: TurfZone[];
  cityMapUrl?: string;
  mapPins?: CityMapPin[];
  adminMode?: boolean;
  actorName?: string;
  onSaveZone?: (zone: TurfZone, isNew: boolean) => Promise<void> | void;
  onDeleteZone?: (zoneId: string) => Promise<void> | void;
  compact?: boolean;
}

type DrawTool = 'select' | 'circle' | 'rect' | 'polygon';

function clampPct(val: number): number {
  return Math.round(Math.max(0, Math.min(100, val)) * 100) / 100;
}

function getZoneCenter(zone: TurfZone): TurfPoint {
  if (!zone.points || zone.points.length === 0) return { x: 50, y: 50 };
  if (zone.shapeType === 'circle') return zone.points[0];
  const sum = zone.points.reduce(
    (acc, pt) => ({ x: acc.x + pt.x, y: acc.y + pt.y }),
    { x: 0, y: 0 }
  );
  return {
    x: sum.x / zone.points.length,
    y: sum.y / zone.points.length,
  };
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : '#16a34a';
  const r = parseInt(clean.slice(1, 3), 16);
  const g = parseInt(clean.slice(3, 5), 16);
  const b = parseInt(clean.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export const TurfMapCanvas: React.FC<TurfMapCanvasProps> = ({
  gangs,
  turfZones,
  cityMapUrl,
  mapPins = [],
  adminMode = false,
  actorName = 'الأدمن',
  onSaveZone,
  onDeleteZone,
  compact = false,
}) => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const mapInnerRef = useRef<HTMLDivElement>(null);

  const [zoom, setZoom] = useState(1);
  const [fitAll, setFitAll] = useState(false);
  const [tool, setTool] = useState<DrawTool>('select');
  const [filterGangId, setFilterGangId] = useState<string>('all');
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Active drawing state
  const [dragOrigin, setDragOrigin] = useState<TurfPoint | null>(null);
  const [dragCurrent, setDragCurrent] = useState<TurfPoint | null>(null);
  const [polyPoints, setPolyPoints] = useState<TurfPoint[]>([]);

  // Drag-to-scroll panning state (desktop mouse in select mode)
  const panStartRef = useRef<{
    clientX: number;
    clientY: number;
    origScrollLeft: number;
    origScrollTop: number;
    moved: boolean;
  } | null>(null);
  const [isPanning, setIsPanning] = useState(false);

  // Zone Create / Edit modal state
  const [zoneFormOpen, setZoneFormOpen] = useState(false);
  const [editingZone, setEditingZone] = useState<TurfZone | null>(null);
  const [draftShape, setDraftShape] = useState<{
    shapeType: TurfShapeType;
    points: TurfPoint[];
    radius?: number;
  } | null>(null);
  const [formGangId, setFormGangId] = useState<string>('');
  const [formName, setFormName] = useState<string>('');
  const [formNotes, setFormNotes] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const gangMap = useMemo(() => new Map(gangs.map((g) => [g.id, g])), [gangs]);

  const visibleZones = useMemo(
    () =>
      filterGangId === 'all'
        ? turfZones
        : turfZones.filter((z) => z.gangId === filterGangId),
    [turfZones, filterGangId]
  );

  const selectedZone = useMemo(
    () => (selectedZoneId ? turfZones.find((z) => z.id === selectedZoneId) ?? null : null),
    [turfZones, selectedZoneId]
  );

  const getMapPercent = (clientX: number, clientY: number): TurfPoint | null => {
    const el = mapInnerRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      x: clampPct(((clientX - rect.left) / rect.width) * 100),
      y: clampPct(((clientY - rect.top) / rect.height) * 100),
    };
  };

  const handleZoomChange = (delta: number) => {
    setFitAll(false);
    setZoom((prev) => Math.max(0.5, Math.min(3.5, Number((prev + delta).toFixed(2)))));
  };

  const toggleFitAll = () => {
    setFitAll((prev) => {
      const next = !prev;
      if (next) {
        setZoom(1);
        if (viewportRef.current) {
          viewportRef.current.scrollTo({ top: 0, left: 0 });
        }
      }
      return next;
    });
  };

  const resetView = () => {
    setFitAll(false);
    setZoom(1);
    if (viewportRef.current) {
      viewportRef.current.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    }
  };

  const cancelActiveDrawing = () => {
    setDragOrigin(null);
    setDragCurrent(null);
    setPolyPoints([]);
  };

  const openNewZoneForm = (shape: {
    shapeType: TurfShapeType;
    points: TurfPoint[];
    radius?: number;
  }) => {
    setEditingZone(null);
    setDraftShape(shape);
    setFormGangId(gangs[0]?.id ?? '');
    setFormName('');
    setFormNotes('');
    setFormError(null);
    setZoneFormOpen(true);
  };

  const openEditZoneForm = (zone: TurfZone) => {
    setEditingZone(zone);
    setDraftShape({
      shapeType: zone.shapeType,
      points: zone.points,
      radius: zone.radius,
    });
    setFormGangId(zone.gangId);
    setFormName(zone.name);
    setFormNotes(zone.notes ?? '');
    setFormError(null);
    setZoneFormOpen(true);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;

    if (adminMode && (tool === 'circle' || tool === 'rect')) {
      const pt = getMapPercent(e.clientX, e.clientY);
      if (!pt) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      setDragOrigin(pt);
      setDragCurrent(pt);
      setSelectedZoneId(null);
      return;
    }

    if (adminMode && tool === 'polygon') {
      const pt = getMapPercent(e.clientX, e.clientY);
      if (!pt) return;
      if (polyPoints.length >= 3) {
        const first = polyPoints[0];
        const dist = Math.hypot(pt.x - first.x, pt.y - first.y);
        if (dist <= 3.2) {
          openNewZoneForm({ shapeType: 'polygon', points: polyPoints });
          setPolyPoints([]);
          return;
        }
      }
      setPolyPoints((prev) => (prev.length < 55 ? [...prev, pt] : prev));
      return;
    }

    // Drag-to-scroll panning in select mode for mouse/pen (touch scrolls natively)
    if (e.pointerType !== 'touch' && viewportRef.current) {
      e.currentTarget.setPointerCapture(e.pointerId);
      setIsPanning(true);
      panStartRef.current = {
        clientX: e.clientX,
        clientY: e.clientY,
        origScrollLeft: viewportRef.current.scrollLeft,
        origScrollTop: viewportRef.current.scrollTop,
        moved: false,
      };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (adminMode && (tool === 'circle' || tool === 'rect') && dragOrigin) {
      const pt = getMapPercent(e.clientX, e.clientY);
      if (pt) setDragCurrent(pt);
      return;
    }

    if (isPanning && panStartRef.current && viewportRef.current) {
      const dx = e.clientX - panStartRef.current.clientX;
      const dy = e.clientY - panStartRef.current.clientY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
        panStartRef.current.moved = true;
      }
      viewportRef.current.scrollLeft = panStartRef.current.origScrollLeft - dx;
      viewportRef.current.scrollTop = panStartRef.current.origScrollTop - dy;
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (adminMode && (tool === 'circle' || tool === 'rect') && dragOrigin) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      const end = dragCurrent ?? dragOrigin;
      if (tool === 'circle') {
        const dist = Math.hypot(end.x - dragOrigin.x, end.y - dragOrigin.y);
        const radius = Math.round(Math.max(3, Math.min(45, dist)) * 100) / 100;
        setDragOrigin(null);
        setDragCurrent(null);
        openNewZoneForm({
          shapeType: 'circle',
          points: [dragOrigin],
          radius,
        });
      } else {
        const dx = Math.abs(end.x - dragOrigin.x);
        const dy = Math.abs(end.y - dragOrigin.y);
        const p1: TurfPoint =
          dx < 1.5 && dy < 1.5
            ? { x: clampPct(dragOrigin.x - 4), y: clampPct(dragOrigin.y - 4) }
            : { x: Math.min(dragOrigin.x, end.x), y: Math.min(dragOrigin.y, end.y) };
        const p2: TurfPoint =
          dx < 1.5 && dy < 1.5
            ? { x: clampPct(dragOrigin.x + 4), y: clampPct(dragOrigin.y + 4) }
            : { x: Math.max(dragOrigin.x, end.x), y: Math.max(dragOrigin.y, end.y) };
        setDragOrigin(null);
        setDragCurrent(null);
        openNewZoneForm({
          shapeType: 'rect',
          points: [p1, p2],
        });
      }
      return;
    }

    if (isPanning) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      setIsPanning(false);
      setTimeout(() => {
        panStartRef.current = null;
      }, 0);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      handleZoomChange(e.deltaY < 0 ? 0.25 : -0.25);
    }
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!draftShape) return;
    if (!formGangId) {
      setFormError('يرجى اختيار العصابة المالكة لهذه المنطقة.');
      return;
    }
    if (!formName.trim()) {
      setFormError('يرجى إدخال اسم منطقة النفوذ.');
      return;
    }
    if (!onSaveZone) return;

    setSaving(true);
    try {
      const zone: TurfZone = {
        id: editingZone ? editingZone.id : `turf-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        gangId: formGangId,
        name: formName.trim(),
        notes: formNotes.trim(),
        shapeType: draftShape.shapeType,
        points: draftShape.points,
        ...(draftShape.shapeType === 'circle' ? { radius: draftShape.radius ?? 5 } : {}),
        createdBy: editingZone ? editingZone.createdBy : actorName,
        createdAt: editingZone ? editingZone.createdAt : new Date().toISOString(),
      };
      await onSaveZone(zone, !editingZone);
      setZoneFormOpen(false);
      setDraftShape(null);
      setEditingZone(null);
      setSelectedZoneId(zone.id);
      setTool('select');
    } finally {
      setSaving(false);
    }
  };

  const focusZone = (zone: TurfZone) => {
    setSelectedZoneId(zone.id);
    setConfirmDeleteId(null);
  };

  const renderShapeSvg = (
    shapeType: TurfShapeType,
    points: TurfPoint[],
    color: string,
    key: string,
    radius?: number,
    isSelected = false,
    onClick?: () => void
  ) => {
    const fill = hexToRgba(color, isSelected ? 0.42 : 0.28);
    const commonProps = {
      fill,
      stroke: color,
      strokeWidth: isSelected ? 3 : 2,
      vectorEffect: 'non-scaling-stroke' as const,
      className: onClick ? 'cursor-pointer transition-opacity hover:opacity-90' : 'pointer-events-none',
      onClick: onClick
        ? (ev: React.MouseEvent) => {
            ev.stopPropagation();
            if (panStartRef.current?.moved) return;
            onClick();
          }
        : undefined,
    };

    if (shapeType === 'circle' && points[0]) {
      return (
        <circle
          key={key}
          cx={points[0].x}
          cy={points[0].y}
          r={radius ?? 5}
          {...commonProps}
        />
      );
    }
    if (shapeType === 'rect' && points.length >= 2) {
      const x = Math.min(points[0].x, points[1].x);
      const y = Math.min(points[0].y, points[1].y);
      const w = Math.max(0.8, Math.abs(points[1].x - points[0].x));
      const h = Math.max(0.8, Math.abs(points[1].y - points[0].y));
      return <rect key={key} x={x} y={y} width={w} height={h} rx={0.6} {...commonProps} />;
    }
    if (shapeType === 'polygon' && points.length >= 2) {
      const ptsAttr = points.map((p) => `${p.x},${p.y}`).join(' ');
      return <polygon key={key} points={ptsAttr} {...commonProps} />;
    }
    return null;
  };

  const selectedGang = selectedZone ? gangMap.get(selectedZone.gangId) : undefined;

  return (
    <div className="space-y-3" dir="rtl">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0B0F19] border border-slate-800 rounded-xl p-2.5">
        {/* Admin Drawing Tools or Filter Label */}
        {adminMode ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'select', label: 'تصفح وتحديد', icon: <Hand className="w-3.5 h-3.5" /> },
                { id: 'circle', label: 'رسم دائرة', icon: <Circle className="w-3.5 h-3.5" /> },
                { id: 'rect', label: 'رسم مربع', icon: <Square className="w-3.5 h-3.5" /> },
                { id: 'polygon', label: 'رسم مضلع حر', icon: <Pentagon className="w-3.5 h-3.5" /> },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => {
                  cancelActiveDrawing();
                  setTool(btn.id);
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                  tool === btn.id
                    ? 'bg-violet-600 text-white shadow'
                    : 'bg-[#111827] text-slate-300 border border-slate-700 hover:text-white'
                }`}
              >
                {btn.icon}
                <span>{btn.label}</span>
              </button>
            ))}

            {tool === 'polygon' && polyPoints.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => setPolyPoints((p) => p.slice(0, -1))}
                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-slate-800 text-slate-200 text-[11px] font-semibold hover:bg-slate-700"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  <span>تراجع</span>
                </button>
                {polyPoints.length >= 3 && (
                  <button
                    type="button"
                    onClick={() => {
                      openNewZoneForm({ shapeType: 'polygon', points: polyPoints });
                      setPolyPoints([]);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>إنهاء المضلع ({polyPoints.length})</span>
                  </button>
                )}
              </>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
            <Layers className="w-4 h-4 text-purple-400" />
            <span>خريطة النفوذ الحية ({visibleZones.length} منطقة)</span>
          </div>
        )}

        {/* Zoom Controls + Gang Filter */}
        <div className="flex flex-wrap items-center gap-1.5">
          {gangs.length > 0 && (
            <select
              value={filterGangId}
              onChange={(e) => setFilterGangId(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-[#111827] border border-slate-700 text-[11px] text-slate-200 focus:outline-none focus:border-purple-500"
            >
              <option value="all">كل العصابات ({turfZones.length})</option>
              {gangs.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name} ({turfZones.filter((z) => z.gangId === g.id).length})
                </option>
              ))}
            </select>
          )}

          <div className="flex items-center gap-1 bg-[#111827] border border-slate-800 rounded-lg p-0.5">
            <button
              type="button"
              onClick={toggleFitAll}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-bold transition-colors ${
                fitAll
                  ? 'bg-purple-600 text-white'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
              title="عرض كامل الخريطة"
            >
              <Maximize2 className="w-3 h-3" />
              <span>عرض كامل</span>
            </button>
            <button
              type="button"
              onClick={() => handleZoomChange(-0.25)}
              disabled={!fitAll && zoom <= 0.5}
              className="p-1.5 rounded text-slate-300 hover:text-white disabled:opacity-40"
              title="تصغير"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-1.5 text-[11px] font-mono-tabular text-slate-300">
              {fitAll ? 'ملاءمة' : `${zoom.toFixed(1)}x`}
            </span>
            <button
              type="button"
              onClick={() => handleZoomChange(0.25)}
              disabled={!fitAll && zoom >= 3.5}
              className="p-1.5 rounded text-slate-300 hover:text-white disabled:opacity-40"
              title="تكبير"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            {(zoom !== 1 || fitAll) && (
              <button
                type="button"
                onClick={resetView}
                className="p-1.5 rounded text-slate-400 hover:text-white"
                title="إعادة ضبط العرض"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Drawing Hint */}
      {adminMode && tool !== 'select' && (
        <div className="px-3 py-2 rounded-lg bg-violet-950/40 border border-violet-500/30 text-[11px] text-violet-200 flex items-center justify-between">
          <span>
            {tool === 'circle' && 'اسحب على الخريطة من مركز الدائرة لتحديد نطاق المنطقة.'}
            {tool === 'rect' && 'اسحب على الخريطة من الزاوية الأولى للزاوية المقابلة لرسم مربع النفوذ.'}
            {tool === 'polygon' &&
              'انقر على الخريطة لإضافة زوايا المضلع، ثم اضغط "إنهاء المضلع" أو انقر على أول نقطة.'}
          </span>
          <button
            type="button"
            onClick={() => {
              cancelActiveDrawing();
              setTool('select');
            }}
            className="text-violet-300 hover:text-white underline shrink-0 mr-2"
          >
            إلغاء الأداة
          </button>
        </div>
      )}

      {/* Interactive Scrollable Map Container */}
      <div className="relative rounded-2xl border border-slate-800 bg-[#070B14] overflow-hidden">
        <div
          ref={viewportRef}
          dir="ltr"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
          className={`w-full overflow-auto select-none ${
            compact ? 'max-h-[460px] min-h-[300px]' : 'max-h-[72vh] min-h-[400px]'
          } ${
            adminMode && tool !== 'select'
              ? 'touch-none cursor-crosshair'
              : isPanning
                ? 'touch-pan-x touch-pan-y cursor-grabbing'
                : 'touch-pan-x touch-pan-y cursor-grab'
          }`}
        >
          <div
            ref={mapInnerRef}
            style={
              fitAll
                ? { width: '100%', maxWidth: compact ? '380px' : '560px' }
                : { width: `${Math.round(zoom * 100)}%` }
            }
            className={`relative transition-all duration-100 ease-out ${
              fitAll || zoom < 1 ? 'mx-auto' : ''
            }`}
          >
            <img
              src={cityMapUrl?.trim() ? cityMapUrl.trim() : CITY_MAP_IMAGE_URL}
              alt="خريطة المدينة التفاعلية"
              draggable={false}
              className="w-full h-auto block select-none pointer-events-none"
            />

          {/* Vector Overlay SVG */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full"
          >
            {visibleZones.map((zone) => {
              const gang = gangMap.get(zone.gangId);
              const color = gang?.color ?? '#94a3b8';
              return renderShapeSvg(
                zone.shapeType,
                zone.points,
                color,
                zone.id,
                zone.radius,
                selectedZoneId === zone.id,
                () => focusZone(zone)
              );
            })}

            {/* Live Drawing Preview */}
            {dragOrigin && dragCurrent && tool === 'circle' && (
              <circle
                cx={dragOrigin.x}
                cy={dragOrigin.y}
                r={Math.max(2, Math.hypot(dragCurrent.x - dragOrigin.x, dragCurrent.y - dragOrigin.y))}
                fill="rgba(168, 85, 247, 0.25)"
                stroke="#c084fc"
                strokeWidth={2}
                strokeDasharray="4 2"
                vectorEffect="non-scaling-stroke"
              />
            )}
            {dragOrigin && dragCurrent && tool === 'rect' && (
              <rect
                x={Math.min(dragOrigin.x, dragCurrent.x)}
                y={Math.min(dragOrigin.y, dragCurrent.y)}
                width={Math.abs(dragCurrent.x - dragOrigin.x)}
                height={Math.abs(dragCurrent.y - dragOrigin.y)}
                fill="rgba(168, 85, 247, 0.25)"
                stroke="#c084fc"
                strokeWidth={2}
                strokeDasharray="4 2"
                vectorEffect="non-scaling-stroke"
              />
            )}
            {tool === 'polygon' && polyPoints.length > 0 && (
              <>
                <polyline
                  points={polyPoints.map((p) => `${p.x},${p.y}`).join(' ')}
                  fill={polyPoints.length >= 3 ? 'rgba(168, 85, 247, 0.2)' : 'none'}
                  stroke="#c084fc"
                  strokeWidth={2}
                  strokeDasharray="3 2"
                  vectorEffect="non-scaling-stroke"
                />
                {polyPoints.map((pt, idx) => (
                  <circle
                    key={idx}
                    cx={pt.x}
                    cy={pt.y}
                    r={1.1}
                    fill={idx === 0 ? '#22c55e' : '#f8fafc'}
                    stroke="#0f172a"
                    strokeWidth={1}
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
              </>
            )}
          </svg>

          {/* Crisp Zone Badges Overlay */}
          {visibleZones.map((zone) => {
            const center = getZoneCenter(zone);
            const gang = gangMap.get(zone.gangId);
            const color = gang?.color ?? '#94a3b8';
            return (
              <button
                key={`lbl-${zone.id}`}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (panStartRef.current?.moved) return;
                  focusZone(zone);
                }}
                style={{
                  left: `${center.x}%`,
                  top: `${center.y}%`,
                  transform: `translate(-50%, -50%) scale(${fitAll ? 0.9 : 1 / Math.sqrt(Math.max(0.65, zoom))})`,
                  borderColor: color,
                }}
                className="absolute z-10 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-black/75 border text-[10px] font-bold text-white shadow-md whitespace-nowrap hover:bg-black/90"
              >
                {gang?.logoUrl ? (
                  <img
                    src={gang.logoUrl}
                    alt=""
                    className="w-3.5 h-3.5 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: color }}
                  />
                )}
                <span className="max-w-[90px] truncate">{zone.name}</span>
              </button>
            );
          })}

          {/* Subtle Landmark Pins */}
          {mapPins.map((pin) => {
            const meta = getMapCategoryMeta(pin.category);
            const Icon = meta.Icon;
            return (
              <div
                key={`cpin-${pin.id}`}
                title={`${pin.name} (${meta.labelAr})`}
                style={{
                  left: `${pin.x}%`,
                  top: `${pin.y}%`,
                  transform: 'translate(-50%, -100%)',
                }}
                className="pointer-events-none absolute z-[5] flex flex-col items-center opacity-85"
              >
                <div
                  className="w-5 h-5 rounded-full border border-white flex items-center justify-center shadow"
                  style={{ backgroundColor: meta.hex }}
                >
                  <Icon className="w-2.5 h-2.5 text-white" />
                </div>
              </div>
            );
          })}
          </div>
        </div>

        {/* Selected Zone Floating Popup Card (Pinned outside scrollable area) */}
        {selectedZone && (
          <div
            dir="rtl"
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute bottom-3 right-3 left-3 sm:left-auto sm:w-80 z-20 rounded-xl bg-[#0B0F19]/95 backdrop-blur-md border border-slate-700 p-3.5 shadow-2xl space-y-2.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 overflow-hidden bg-slate-900"
                  style={{ borderColor: selectedGang?.color ?? '#475569' }}
                >
                  {selectedGang?.logoUrl ? (
                    <img
                      src={selectedGang.logoUrl}
                      alt={selectedGang.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <MapPin
                      className="w-5 h-5"
                      style={{ color: selectedGang?.color ?? '#94a3b8' }}
                    />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-white truncate">{selectedZone.name}</p>
                  <p
                    className="text-[11px] font-bold truncate"
                    style={{ color: selectedGang?.color ?? '#94a3b8' }}
                  >
                    {selectedGang?.name ?? 'عصابة غير محددة'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedZoneId(null);
                  setConfirmDeleteId(null);
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {selectedZone.notes ? (
              <p className="text-[11px] text-slate-300 bg-[#111827] border border-slate-800 rounded-lg p-2 leading-relaxed">
                {selectedZone.notes}
              </p>
            ) : (
              <p className="text-[11px] text-slate-500">لا توجد ملاحظات مسجلة لهذه المنطقة.</p>
            )}

            {adminMode && (
              <div className="flex items-center gap-2 pt-1 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => openEditZoneForm(selectedZone)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>تعديل</span>
                </button>
                {confirmDeleteId === selectedZone.id ? (
                  <button
                    type="button"
                    onClick={async () => {
                      await onDeleteZone?.(selectedZone.id);
                      setConfirmDeleteId(null);
                      setSelectedZoneId(null);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-bold text-white"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>تأكيد الحذف</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(selectedZone.id)}
                    className="px-3 py-1.5 rounded-lg bg-red-950/50 border border-red-500/30 hover:bg-red-900/50 text-xs font-bold text-red-300"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Gang Color Legend */}
      {gangs.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 bg-[#0B0F19] border border-slate-800 rounded-xl p-2.5">
          <span className="text-[11px] font-semibold text-slate-400 ml-1">دليل العصابات:</span>
          {gangs.map((g) => {
            const count = turfZones.filter((z) => z.gangId === g.id).length;
            const active = filterGangId === g.id;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => setFilterGangId(active ? 'all' : g.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                  active
                    ? 'bg-slate-800 text-white border-white/40'
                    : 'bg-[#111827] text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: g.color }}
                />
                <span>{g.name}</span>
                <span className="text-[10px] text-slate-400 font-mono-tabular">({count})</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Admin Save/Edit Zone Modal */}
      {zoneFormOpen && (
        <div className="fixed inset-0 z-[75] bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveForm}
            className="w-full max-w-md rounded-2xl bg-[#111827] border border-slate-700 shadow-2xl overflow-hidden"
          >
            <div className="px-4 py-3 bg-[#0B0F19] border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Plus className="w-4 h-4 text-violet-400" />
                <h3 className="text-sm font-bold text-white">
                  {editingZone ? 'تعديل منطقة النفوذ' : 'تخصيص منطقة نفوذ جديدة'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setZoneFormOpen(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  العصابة المالكة للمنطقة
                </label>
                <select
                  value={formGangId}
                  onChange={(e) => setFormGangId(e.target.value)}
                  required
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white focus:outline-none focus:border-violet-500"
                >
                  <option value="">-- اختر العصابة --</option>
                  {gangs.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  اسم المنطقة / الحي
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="مثال: حي قروف ستريت - الميناء"
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white focus:outline-none focus:border-violet-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  ملاحظات وتفاصيل السيطرة (اختياري)
                </label>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="مثال: منطقة عمليات رئيسية - يمنع دخول أي عصابة دون إذن..."
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white focus:outline-none focus:border-violet-500 resize-none"
                />
              </div>

              {formError && (
                <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
                  {formError}
                </p>
              )}
            </div>

            <div className="px-4 py-3 bg-[#0B0F19] border-t border-slate-800 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoneFormOpen(false)}
                className="flex-1 min-h-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 min-h-[40px] rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-xs font-extrabold text-white"
              >
                {saving ? 'جاري الحفظ...' : 'حفظ المنطقة'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

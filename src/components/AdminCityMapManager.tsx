import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Edit3,
  Image as ImageIcon,
  Layers,
  MapPin as MapPinIcon,
  Maximize2,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { MapPin, MapPinCategory } from '../types/mdt';
import { getMapCategoryMeta, MAP_PIN_CATEGORIES } from '../utils/mapCategories';
import { CITY_MAP_IMAGE_URL } from './TurfMapCanvas';

interface AdminCityMapManagerProps {
  cityName: string;
  cityMapUrl?: string;
  mapPins: MapPin[];
  actorName: string;
  onUpdateCityMapUrl: (url: string) => Promise<void> | void;
  onSaveMapPin: (pin: MapPin, isNew: boolean) => Promise<void> | void;
  onDeleteMapPin: (pinId: string) => Promise<void> | void;
}

async function compressMapImageFile(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('تعذر قراءة ملف الصورة.'));
      el.src = objectUrl;
    });

    const maxDim = 1800;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('تعذر معالجة الصورة في المتصفح.');
    ctx.drawImage(img, 0, 0, width, height);

    for (const quality of [0.85, 0.72, 0.58, 0.45, 0.35]) {
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      if (dataUrl.length <= 350_000) {
        return dataUrl;
      }
    }
    return canvas.toDataURL('image/jpeg', 0.3);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function clampPct(val: number, fallback = 50): number {
  if (!Number.isFinite(val)) return fallback;
  return Math.round(Math.max(0, Math.min(100, val)) * 100) / 100;
}

function parseCoordinateInput(raw: string, fallback = 50): number {
  const normalized = raw
    .trim()
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[,،]/g, '.');
  if (!normalized) return fallback;
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) return fallback;
  return clampPct(parsed, fallback);
}

export const AdminCityMapManager: React.FC<AdminCityMapManagerProps> = ({
  cityName,
  cityMapUrl,
  mapPins,
  actorName,
  onUpdateCityMapUrl,
  onSaveMapPin,
  onDeleteMapPin,
}) => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const mapInnerRef = useRef<HTMLDivElement>(null);
  const mapImgRef = useRef<HTMLImageElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [urlInput, setUrlInput] = useState(
    cityMapUrl && !cityMapUrl.startsWith('data:') ? cityMapUrl : ''
  );
  const [mapNotice, setMapNotice] = useState<string | null>(null);
  const [mapError, setMapError] = useState<string | null>(null);
  const [uploadingMap, setUploadingMap] = useState(false);

  const [zoom, setZoom] = useState(1);
  const [fitAll, setFitAll] = useState(false);
  const [placementMode, setPlacementMode] = useState(false);
  const [repositioningPinId, setRepositioningPinId] = useState<string | null>(null);
  const [filterCategory, setFilterCategory] = useState<MapPinCategory | 'all'>('all');
  const [search, setSearch] = useState('');
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Pin Form Modal
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [editingPin, setEditingPin] = useState<MapPin | null>(null);
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState<MapPinCategory>('bank');
  const [formDesc, setFormDesc] = useState('');
  const [formXInput, setFormXInput] = useState('50');
  const [formYInput, setFormYInput] = useState('50');
  const [formErr, setFormErr] = useState<string | null>(null);
  const [savingPin, setSavingPin] = useState(false);
  const [pinNotice, setPinNotice] = useState<string | null>(null);

  // Panning
  const panStartRef = useRef<{
    clientX: number;
    clientY: number;
    origScrollLeft: number;
    origScrollTop: number;
    moved: boolean;
  } | null>(null);
  const [isPanning, setIsPanning] = useState(false);

  const effectiveMapUrl = cityMapUrl?.trim() ? cityMapUrl.trim() : CITY_MAP_IMAGE_URL;

  const filteredPins = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mapPins.filter((pin) => {
      if (filterCategory !== 'all' && pin.category !== filterCategory) return false;
      if (!q) return true;
      const meta = getMapCategoryMeta(pin.category);
      return (
        pin.name.toLowerCase().includes(q) ||
        pin.description.toLowerCase().includes(q) ||
        meta.labelAr.toLowerCase().includes(q)
      );
    });
  }, [mapPins, filterCategory, search]);

  const handleUploadCustomMap = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setMapError(null);
    setMapNotice(null);
    setUploadingMap(true);
    try {
      const compressed = await compressMapImageFile(file);
      await onUpdateCityMapUrl(compressed);
      setUrlInput('');
      setMapNotice('تم رفع وتحديث خريطة المدينة بنجاح لجميع الأنظمة والمواطنين.');
    } catch (err) {
      setMapError(err instanceof Error ? err.message : 'تعذر رفع صورة الخريطة.');
    } finally {
      setUploadingMap(false);
    }
  };

  const handleSaveMapUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    setMapError(null);
    setMapNotice(null);
    const trimmed = urlInput.trim();
    if (!trimmed) {
      setMapError('يرجى إدخال رابط صورة الخريطة أو استخدام زر الرفع.');
      return;
    }
    await onUpdateCityMapUrl(trimmed);
    setMapNotice('تم تحديث رابط صورة الخريطة بنجاح.');
  };

  const getMapPercent = (clientX: number, clientY: number) => {
    const el = mapImgRef.current ?? mapInnerRef.current;
    if (!el) return { x: 50, y: 50 };
    const rect = el.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return { x: 50, y: 50 };
    return {
      x: clampPct(((clientX - rect.left) / rect.width) * 100, 50),
      y: clampPct(((clientY - rect.top) / rect.height) * 100, 50),
    };
  };

  const openNewPinModal = (coords?: { x: number; y: number }) => {
    const x = coords ? clampPct(coords.x, 50) : 50;
    const y = coords ? clampPct(coords.y, 50) : 50;
    setEditingPin(null);
    setFormName('');
    setFormCategory(filterCategory !== 'all' ? filterCategory : 'bank');
    setFormDesc('');
    setFormXInput(String(x));
    setFormYInput(String(y));
    setFormErr(null);
    setPinModalOpen(true);
  };

  const handleMapClick = async (e: React.MouseEvent<HTMLDivElement>) => {
    if (panStartRef.current?.moved) return;
    const pt = getMapPercent(e.clientX, e.clientY);

    if (repositioningPinId) {
      const target = mapPins.find((p) => p.id === repositioningPinId);
      setRepositioningPinId(null);
      if (target) {
        await onSaveMapPin(
          {
            ...target,
            x: pt.x,
            y: pt.y,
            updatedAt: new Date().toISOString(),
          },
          false
        );
        setSelectedPinId(target.id);
        setPinNotice(`تم نقل موقع "${target.name}" إلى (${pt.x}%, ${pt.y}%).`);
      }
      return;
    }

    if (placementMode) {
      setPlacementMode(false);
      openNewPinModal(pt);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || e.pointerType === 'touch' || !viewportRef.current) return;
    if (placementMode || repositioningPinId) return;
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

  const openEditPin = (pin: MapPin) => {
    setEditingPin(pin);
    setFormName(pin.name);
    setFormCategory(pin.category);
    setFormDesc(pin.description);
    setFormXInput(String(clampPct(pin.x, 50)));
    setFormYInput(String(clampPct(pin.y, 50)));
    setFormErr(null);
    setPinModalOpen(true);
  };

  const handleSavePinForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormErr(null);
    if (!formName.trim()) {
      setFormErr('يرجى إدخال اسم المعلم أو الموقع.');
      return;
    }
    const finalX = parseCoordinateInput(formXInput, 50);
    const finalY = parseCoordinateInput(formYInput, 50);

    setSavingPin(true);
    try {
      const nowIso = new Date().toISOString();
      const safeCreator = actorName?.trim() || 'الإدارة';
      const pin: MapPin = {
        id: editingPin
          ? editingPin.id
          : `pin-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        name: formName.trim(),
        description: formDesc.trim(),
        category: formCategory,
        x: finalX,
        y: finalY,
        createdBy: editingPin ? editingPin.createdBy || safeCreator : safeCreator,
        createdAt: editingPin ? editingPin.createdAt : nowIso,
        updatedAt: nowIso,
      };
      await onSaveMapPin(pin, !editingPin);
      if (filterCategory !== 'all' && filterCategory !== pin.category) {
        setFilterCategory('all');
      }
      if (search.trim() && !pin.name.toLowerCase().includes(search.trim().toLowerCase())) {
        setSearch('');
      }
      setPinModalOpen(false);
      setSelectedPinId(pin.id);
      setPinNotice(
        editingPin
          ? `تم تحديث المعلم "${pin.name}" عند الإحداثيات (${finalX}%, ${finalY}%).`
          : `تمت إضافة المعلم "${pin.name}" وظهوره على الخريطة عند (${finalX}%, ${finalY}%).`
      );
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : 'تعذر حفظ المعلم، حاول مجدداً.');
    } finally {
      setSavingPin(false);
    }
  };

  return (
    <div className="space-y-5" dir="rtl">
      {/* 1. Custom City Map Image Manager */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#111827] border border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-sky-400" />
              <span>صورة خريطة المدينة المخصصة — {cityName}</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              تُستخدم الخريطة المحددة هنا في تطبيق الخرائط بالهاتف وخريطة نفوذ العصابات تلقائياً
            </p>
          </div>
          {cityMapUrl?.trim() && (
            <button
              type="button"
              onClick={async () => {
                setMapError(null);
                setUrlInput('');
                await onUpdateCityMapUrl('');
                setMapNotice('تمت استعادة صورة الخريطة الافتراضية للنظام.');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 self-start sm:self-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>استعادة الخريطة الافتراضية</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-3">
            <div className="aspect-square max-w-[160px] rounded-xl overflow-hidden border border-slate-700 bg-[#0B0F19]">
              <img
                src={effectiveMapUrl}
                alt="معاينة الخريطة"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-9 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={uploadingMap}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-xs font-bold text-white"
              >
                <Upload className="w-4 h-4" />
                <span>{uploadingMap ? 'جاري ضغط ورفع الخريطة...' : 'رفع صورة خريطة من الجهاز'}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleUploadCustomMap}
                className="hidden"
              />
              <span className="text-[11px] text-slate-400">
                يتم ضغط الصورة تلقائياً بجودة عالية لتعمل بسلاسة في السحابة والهاتف.
              </span>
            </div>

            <form onSubmit={handleSaveMapUrl} className="flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                dir="ltr"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="أو الصق رابط صورة خريطة مباشر (https://...)"
                className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#0B0F19] border border-slate-700 text-xs text-white text-right focus:outline-none focus:border-sky-500"
              />
              <button
                type="submit"
                className="min-h-[40px] px-4 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white shrink-0"
              >
                حفظ الرابط
              </button>
            </form>

            {mapNotice && (
              <p className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-3 py-2">
                {mapNotice}
              </p>
            )}
            {mapError && (
              <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
                {mapError}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* 2. Interactive Landmarks & 16-Category Pins Editor */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#111827] border border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <MapPinIcon className="w-4 h-4 text-emerald-400" />
              <span>دبابيس المعالم والمواقع ({mapPins.length})</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              إضافة وتعديل وحذف مواقع الخدمات والمعالم على الخريطة بـ 16 تصنيفاً معتمداً
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                panStartRef.current = null;
                setIsPanning(false);
                setRepositioningPinId(null);
                setPinNotice(null);
                setPlacementMode((v) => !v);
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition-colors ${
                placementMode
                  ? 'bg-amber-600 text-white shadow'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white'
              }`}
            >
              <Plus className="w-4 h-4" />
              <span>{placementMode ? 'انقر على الخريطة لتحديد الموقع...' : 'إضافة معلم على الخريطة'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                panStartRef.current = null;
                setIsPanning(false);
                setPlacementMode(false);
                setRepositioningPinId(null);
                setPinNotice(null);
                openNewPinModal({ x: 50, y: 50 });
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 transition-colors"
            >
              <MapPinIcon className="w-3.5 h-3.5 text-sky-400" />
              <span>إضافة مباشرة (المنتصف 50,50)</span>
            </button>
          </div>
        </div>

        {pinNotice && (
          <div className="px-3.5 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center justify-between gap-2">
            <span>{pinNotice}</span>
            <button
              type="button"
              onClick={() => setPinNotice(null)}
              className="text-emerald-200 hover:text-white p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {(placementMode || repositioningPinId) && (
          <div className="px-3.5 py-2.5 rounded-xl bg-amber-500/15 border border-amber-500/35 text-xs text-amber-200 flex items-center justify-between gap-2">
            <span>
              {placementMode
                ? 'وضع إضافة المعلم نشط: انقر في أي نقطة على الخريطة لوضع الدبوس وإدخال بياناته.'
                : 'وضع نقل الموقع نشط: انقر على الموقع الجديد على الخريطة لنقل الدبوس المختار.'}
            </span>
            <button
              type="button"
              onClick={() => {
                setPlacementMode(false);
                setRepositioningPinId(null);
              }}
              className="px-2.5 py-1 rounded-lg bg-black/40 text-amber-100 hover:bg-black/60 font-bold shrink-0"
            >
              إلغاء
            </button>
          </div>
        )}

        {/* Filter & Zoom Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0B0F19] border border-slate-800 rounded-xl p-2.5">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
            <div className="relative flex-1 max-w-xs">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="بحث في المعالم..."
                className="w-full h-9 pr-8 pl-3 rounded-lg bg-[#111827] border border-slate-700 text-xs text-white focus:outline-none focus:border-sky-500"
              />
            </div>

            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value as MapPinCategory | 'all')}
              className="h-9 px-3 rounded-lg bg-[#111827] border border-slate-700 text-xs text-white focus:outline-none focus:border-sky-500"
            >
              <option value="all">كل التصنيفات ({mapPins.length})</option>
              {MAP_PIN_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.labelAr} ({mapPins.filter((p) => p.category === cat.id).length})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1 bg-[#111827] border border-slate-800 rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => {
                setFitAll((v) => !v);
                setZoom(1);
              }}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-bold ${
                fitAll ? 'bg-sky-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Maximize2 className="w-3 h-3" />
              <span>ملاءمة</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setFitAll(false);
                setZoom((z) => Math.max(0.6, Number((z - 0.25).toFixed(2))));
              }}
              className="p-1.5 rounded text-slate-300 hover:text-white"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-1.5 text-[11px] font-mono-tabular text-slate-300">
              {fitAll ? 'كامل' : `${zoom.toFixed(1)}x`}
            </span>
            <button
              type="button"
              onClick={() => {
                setFitAll(false);
                setZoom((z) => Math.min(3.0, Number((z + 0.25).toFixed(2))));
              }}
              className="p-1.5 rounded text-slate-300 hover:text-white"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Map Canvas + Side Pin Directory */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className="xl:col-span-8 relative rounded-2xl border border-slate-800 bg-[#070B14] overflow-hidden">
            <div
              ref={viewportRef}
              dir="ltr"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className={`w-full max-h-[70vh] min-h-[380px] overflow-auto select-none ${
                placementMode || repositioningPinId
                  ? 'cursor-crosshair touch-none'
                  : isPanning
                    ? 'cursor-grabbing touch-pan-x touch-pan-y'
                    : 'cursor-grab touch-pan-x touch-pan-y'
              }`}
            >
              <div
                ref={mapInnerRef}
                onClick={handleMapClick}
                style={
                  fitAll
                    ? { width: '100%', maxWidth: '620px' }
                    : { width: `${Math.round(zoom * 100)}%` }
                }
                className={`relative transition-all duration-100 ease-out ${
                  fitAll || zoom < 1 ? 'mx-auto' : ''
                }`}
              >
                <img
                  ref={mapImgRef}
                  src={effectiveMapUrl}
                  alt={cityName}
                  draggable={false}
                  className="w-full h-auto block select-none pointer-events-none"
                />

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
                        if (placementMode || repositioningPinId || panStartRef.current?.moved) return;
                        setSelectedPinId(pin.id);
                      }}
                      style={{
                        left: `${pin.x}%`,
                        top: `${pin.y}%`,
                        transform: `translate(-50%, -100%) scale(${isSelected ? 1.2 : 1})`,
                      }}
                      className={`absolute z-10 flex flex-col items-center transition-transform ${
                        placementMode || repositioningPinId ? 'pointer-events-none opacity-75' : ''
                      }`}
                    >
                      <div
                        className={`w-7 h-7 rounded-full border-2 flex items-center justify-center shadow-lg ${
                          isSelected ? 'border-white ring-2 ring-white/70' : 'border-white/90'
                        }`}
                        style={{ backgroundColor: meta.hex }}
                      >
                        <Icon className="w-3.5 h-3.5 text-white" />
                      </div>
                      <span className="mt-0.5 px-1.5 py-0.5 rounded bg-black/80 text-white text-[10px] font-bold whitespace-nowrap max-w-[100px] truncate">
                        {pin.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Pins List */}
          <div className="xl:col-span-4 rounded-2xl bg-[#0B0F19] border border-slate-800 p-3 flex flex-col max-h-[70vh]">
            <div className="flex items-center justify-between pb-2.5 mb-2 border-b border-slate-800">
              <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-sky-400" />
                <span>المعالم المسجلة ({filteredPins.length})</span>
              </span>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-0.5">
              {filteredPins.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  لا توجد معالم مطابقة حالياً. اضغط «إضافة معلم على الخريطة» ثم انقر موقع المعلم.
                </div>
              ) : (
                filteredPins.map((pin) => {
                  const meta = getMapCategoryMeta(pin.category);
                  const Icon = meta.Icon;
                  const isSelected = selectedPinId === pin.id;
                  return (
                    <div
                      key={pin.id}
                      onClick={() => setSelectedPinId(pin.id)}
                      className={`p-2.5 rounded-xl border transition-colors cursor-pointer space-y-2 ${
                        isSelected
                          ? 'bg-slate-800/80 border-sky-500/60'
                          : 'bg-[#111827] border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <div
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0"
                            style={{ backgroundColor: meta.hex }}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white truncate">{pin.name}</p>
                            <p className="text-[10px]" style={{ color: meta.hex }}>
                              {meta.labelAr}
                            </p>
                          </div>
                        </div>
                        <span className="text-[10px] font-mono-tabular text-slate-500 shrink-0">
                          {pin.x.toFixed(0)}%, {pin.y.toFixed(0)}%
                        </span>
                      </div>

                      {pin.description && (
                        <p className="text-[11px] text-slate-400 line-clamp-2">{pin.description}</p>
                      )}

                      <div className="flex items-center gap-1.5 pt-1 border-t border-slate-800/80">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditPin(pin);
                          }}
                          className="flex-1 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-slate-200 inline-flex items-center justify-center gap-1"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>تعديل</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            panStartRef.current = null;
                            setIsPanning(false);
                            setPlacementMode(false);
                            setRepositioningPinId(pin.id);
                          }}
                          className="flex-1 py-1 rounded-lg bg-sky-600/20 hover:bg-sky-600/30 border border-sky-500/30 text-[11px] font-bold text-sky-300"
                        >
                          نقل الموقع
                        </button>
                        {confirmDeleteId === pin.id ? (
                          <button
                            type="button"
                            onClick={async (e) => {
                              e.stopPropagation();
                              await onDeleteMapPin(pin.id);
                              setConfirmDeleteId(null);
                              if (selectedPinId === pin.id) setSelectedPinId(null);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-500 text-[11px] font-bold text-white inline-flex items-center gap-1"
                          >
                            <Check className="w-3 h-3" />
                            <span>حذف</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteId(pin.id);
                            }}
                            className="p-1.5 rounded-lg bg-red-950/50 border border-red-500/30 text-red-300 hover:bg-red-900/50"
                            title="حذف المعلم"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Add / Edit Pin Modal */}
      {pinModalOpen && (
        <div className="fixed inset-0 z-[75] bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSavePinForm}
            noValidate
            className="w-full max-w-md rounded-2xl bg-[#111827] border border-slate-700 shadow-2xl overflow-hidden"
          >
            <div className="px-4 py-3 bg-[#0B0F19] border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MapPinIcon className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-bold text-white">
                  {editingPin ? 'تعديل معلم الخريطة' : 'إضافة معلم جديد على الخريطة'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPinModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  التصنيف (16 فئة معتمدة)
                </label>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value as MapPinCategory)}
                  className="w-full min-h-[42px] px-3 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white focus:outline-none focus:border-sky-500"
                >
                  {MAP_PIN_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.labelAr} — {cat.labelEn}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  اسم المعلم / الموقع
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="مثال: البنك المركزي الرئيسي"
                  className="w-full min-h-[42px] px-3 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  وصف وملاحظات المعلم
                </label>
                <textarea
                  rows={3}
                  maxLength={350}
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder="وصف مختصر يظهر للمواطنين عند النقر على المعلم..."
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white focus:outline-none focus:border-sky-500 resize-none"
                />
              </div>

              <div className="space-y-1.5">
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">الإحداثي X (%)</label>
                    <input
                      type="text"
                      inputMode="decimal"
                      dir="ltr"
                      value={formXInput}
                      onChange={(e) => setFormXInput(e.target.value)}
                      placeholder="50"
                      className="w-full px-3 py-1.5 rounded-lg bg-[#0B0F19] border border-slate-700 font-mono-tabular text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">الإحداثي Y (%)</label>
                    <input
                      type="text"
                      inputMode="decimal"
                      dir="ltr"
                      value={formYInput}
                      onChange={(e) => setFormYInput(e.target.value)}
                      placeholder="50"
                      className="w-full px-3 py-1.5 rounded-lg bg-[#0B0F19] border border-slate-700 font-mono-tabular text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>
                <p className="text-[10px] text-slate-400">
                  يقبل القيم العشرية بدقة من 0 إلى 100، وفي حال ترك الحقل فارغاً يُضبط تلقائياً على المنتصف (50, 50).
                </p>
              </div>

              {formErr && (
                <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
                  {formErr}
                </p>
              )}
            </div>

            <div className="px-4 py-3 bg-[#0B0F19] border-t border-slate-800 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPinModalOpen(false)}
                className="flex-1 min-h-[40px] rounded-xl bg-slate-800 text-xs font-bold text-slate-200"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={savingPin}
                className="flex-1 min-h-[40px] rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-xs font-extrabold text-white"
              >
                {savingPin ? 'جاري الحفظ...' : 'حفظ المعلم'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

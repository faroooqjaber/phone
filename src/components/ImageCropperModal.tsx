import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Maximize2, Move, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';

export type CropShape = 'circle' | 'square' | 'landscape';

interface ImageCropperModalProps {
  file: File | null;
  title?: string;
  shape?: CropShape;
  maxDataUrlLength?: number;
  preserveTransparency?: boolean;
  onCancel: () => void;
  onConfirm: (dataUrl: string) => void;
}

const FRAME_DIMS: Record<CropShape, { w: number; h: number; outW: number; outH: number }> = {
  circle: { w: 240, h: 240, outW: 256, outH: 256 },
  square: { w: 240, h: 240, outW: 280, outH: 280 },
  landscape: { w: 280, h: 180, outW: 640, outH: 412 },
};

export const ImageCropperModal: React.FC<ImageCropperModalProps> = ({
  file,
  title = 'ضبط وقص الصورة',
  shape = 'circle',
  maxDataUrlLength = 63000,
  preserveTransparency = false,
  onCancel,
  onConfirm,
}) => {
  const [imageSrc, setImageSrc] = useState<string>('');
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const dragStartRef = useRef<{ x: number; y: number; origX: number; origY: number } | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const dims = FRAME_DIMS[shape];

  useEffect(() => {
    if (!file) {
      setImageSrc('');
      setNaturalSize({ w: 0, h: 0 });
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      setError(null);
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => setError('تعذر قراءة ملف الصورة.');
    reader.onload = () => {
      const result = String(reader.result ?? '');
      setImageSrc(result);
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      setError(null);
    };
    reader.readAsDataURL(file);
  }, [file]);

  const baseScale = useMemo(() => {
    if (!naturalSize.w || !naturalSize.h) return 1;
    // Use cover fit for photos; contain fit when preserving logo transparency so nothing is clipped unintentionally at zoom=1
    if (preserveTransparency) {
      return Math.min(dims.w / naturalSize.w, dims.h / naturalSize.h);
    }
    return Math.max(dims.w / naturalSize.w, dims.h / naturalSize.h);
  }, [naturalSize, dims, preserveTransparency]);

  const effectiveScale = baseScale * zoom;

  const clampOffset = useCallback(
    (nx: number, ny: number, nextZoom = zoom) => {
      if (!naturalSize.w || !naturalSize.h) return { x: 0, y: 0 };
      const s = baseScale * nextZoom;
      const drawnW = naturalSize.w * s;
      const drawnH = naturalSize.h * s;
      const maxPanX = Math.max(dims.w * 0.45, Math.abs(drawnW - dims.w) / 2 + 24);
      const maxPanY = Math.max(dims.h * 0.45, Math.abs(drawnH - dims.h) / 2 + 24);
      return {
        x: Math.max(-maxPanX, Math.min(maxPanX, nx)),
        y: Math.max(-maxPanY, Math.min(maxPanY, ny)),
      };
    },
    [naturalSize, baseScale, zoom, dims]
  );

  if (!file) return null;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      origX: offset.x,
      origY: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setOffset(clampOffset(dragStartRef.current.origX + dx, dragStartRef.current.origY + dy));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragging) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      setDragging(false);
      dragStartRef.current = null;
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.12 : -0.12;
    const nextZoom = Math.max(0.6, Math.min(3.5, Number((zoom + delta).toFixed(2))));
    setZoom(nextZoom);
    setOffset((prev) => clampOffset(prev.x, prev.y, nextZoom));
  };

  const handleConfirm = () => {
    const img = imgRef.current;
    if (!img || !naturalSize.w || !naturalSize.h) {
      setError('لم يكتمل تحميل الصورة بعد.');
      return;
    }
    setSaving(true);
    setError(null);

    try {
      const scales = [1, 0.85, 0.72, 0.58];
      let chosen = '';

      for (const dimFactor of scales) {
        const outW = Math.max(64, Math.round(dims.outW * dimFactor));
        const outH = Math.max(64, Math.round(dims.outH * dimFactor));
        const canvas = document.createElement('canvas');
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;

        ctx.clearRect(0, 0, outW, outH);
        if (!preserveTransparency) {
          ctx.fillStyle = '#0B0F19';
          ctx.fillRect(0, 0, outW, outH);
        }

        const ratioToOut = outW / dims.w;
        const drawW = naturalSize.w * effectiveScale * ratioToOut;
        const drawH = naturalSize.h * effectiveScale * ratioToOut;
        const drawX = outW / 2 + offset.x * ratioToOut - drawW / 2;
        const drawY = outH / 2 + offset.y * ratioToOut - drawH / 2;

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, drawX, drawY, drawW, drawH);

        if (preserveTransparency) {
          const pngUrl = canvas.toDataURL('image/png');
          if (pngUrl.length <= maxDataUrlLength) {
            chosen = pngUrl;
            break;
          }
          const webpUrl = canvas.toDataURL('image/webp', 0.82);
          if (webpUrl.startsWith('data:image/webp') && webpUrl.length <= maxDataUrlLength) {
            chosen = webpUrl;
            break;
          }
        }

        const qualities = [0.85, 0.74, 0.62, 0.5];
        for (const q of qualities) {
          const jpegUrl = canvas.toDataURL('image/jpeg', q);
          if (jpegUrl.length <= maxDataUrlLength) {
            chosen = jpegUrl;
            break;
          }
        }
        if (chosen) break;
      }

      if (!chosen) {
        setError('تعذر ضغط الصورة ضمن الحد المسموح. جرب صورة أصغر حجماً.');
        setSaving(false);
        return;
      }

      onConfirm(chosen);
    } catch {
      setError('حدث خطأ أثناء قص الصورة.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      dir="rtl"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#111827] border border-slate-700 shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-4 py-3 bg-[#0B0F19] border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Maximize2 className="w-4 h-4 text-sky-400" />
            <h3 className="text-sm font-bold text-white">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Interactive Crop Stage */}
        <div className="p-4 flex flex-col items-center space-y-4">
          <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
            <Move className="w-3.5 h-3.5 text-sky-400" />
            <span>اسحب الصورة للتحريك واستخدم شريط التكبير لضبط الموضع المناسب</span>
          </p>

          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onWheel={handleWheel}
            style={{ width: dims.w, height: dims.h }}
            className={`relative overflow-hidden bg-[#070A12] border-2 border-sky-500/70 shadow-inner select-none touch-none ${
              dragging ? 'cursor-grabbing' : 'cursor-grab'
            } ${
              shape === 'circle'
                ? 'rounded-full'
                : shape === 'square'
                  ? 'rounded-2xl'
                  : 'rounded-xl'
            }`}
          >
            {imageSrc && (
              <img
                ref={imgRef}
                src={imageSrc}
                alt="معاينة القص"
                draggable={false}
                onLoad={(e) => {
                  const el = e.currentTarget;
                  setNaturalSize({ w: el.naturalWidth, h: el.naturalHeight });
                }}
                style={{
                  width: naturalSize.w ? naturalSize.w * effectiveScale : 'auto',
                  height: naturalSize.h ? naturalSize.h * effectiveScale : 'auto',
                  left: '50%',
                  top: '50%',
                  transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
                }}
                className="absolute max-w-none pointer-events-none select-none"
              />
            )}

            {/* Subtle Alignment Guide Crosshair */}
            <div className="pointer-events-none absolute inset-0 border border-white/15 rounded-[inherit]" />
          </div>

          {/* Zoom & Reset Controls */}
          <div className="w-full space-y-2.5 bg-[#0B0F19] border border-slate-800 rounded-xl p-3">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const next = Math.max(0.6, Number((zoom - 0.15).toFixed(2)));
                  setZoom(next);
                  setOffset((p) => clampOffset(p.x, p.y, next));
                }}
                className="p-1.5 rounded-lg bg-[#111827] border border-slate-700 text-slate-300 hover:text-white"
                title="تصغير"
              >
                <ZoomOut className="w-4 h-4" />
              </button>

              <input
                type="range"
                min={preserveTransparency ? 0.6 : 1}
                max={3.5}
                step={0.05}
                value={zoom}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setZoom(next);
                  setOffset((p) => clampOffset(p.x, p.y, next));
                }}
                className="flex-1 accent-sky-500 cursor-pointer"
              />

              <button
                type="button"
                onClick={() => {
                  const next = Math.min(3.5, Number((zoom + 0.15).toFixed(2)));
                  setZoom(next);
                  setOffset((p) => clampOffset(p.x, p.y, next));
                }}
                className="p-1.5 rounded-lg bg-[#111827] border border-slate-700 text-slate-300 hover:text-white"
                title="تكبير"
              >
                <ZoomIn className="w-4 h-4" />
              </button>

              <span className="text-[11px] font-mono-tabular text-sky-300 w-10 text-center">
                {zoom.toFixed(1)}x
              </span>
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => {
                  setZoom(1);
                  setOffset({ x: 0, y: 0 });
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#111827] border border-slate-800 text-[11px] font-semibold text-slate-300 hover:text-white"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>توسيط وإعادة ضبط</span>
              </button>

              <span className="text-[10px] text-slate-500">
                {shape === 'circle' ? 'إطار دائري' : shape === 'square' ? 'إطار مربع' : 'إطار عرضي'}
              </span>
            </div>
          </div>

          {error && (
            <p className="w-full text-center text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg py-2 px-3">
              {error}
            </p>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-4 py-3 bg-[#0B0F19] border-t border-slate-800 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 min-h-[42px] rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 transition-colors"
          >
            إلغاء
          </button>
          <button
            type="button"
            disabled={saving || !naturalSize.w}
            onClick={handleConfirm}
            className="flex-1 min-h-[42px] rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-xs font-extrabold text-white inline-flex items-center justify-center gap-1.5 transition-colors shadow-lg shadow-sky-950/40"
          >
            <Check className="w-4 h-4" />
            <span>{saving ? 'جاري الحفظ...' : 'اعتماد الصورة'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

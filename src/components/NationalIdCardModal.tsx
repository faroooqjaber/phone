import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Copy,
  Download,
  Loader2,
  RotateCcw,
  Share2,
  Sparkles,
  X,
  ZoomIn,
} from 'lucide-react';
import { Citizen } from '../types/mdt';
import {
  DEFAULT_ID_PHOTO_ADJUST,
  GeneratedIdCardResult,
  generateNationalIdCardPng,
  IdCardPhotoAdjust,
} from '../utils/idCardGenerator';
import { copyTextToClipboard, getCitizenFullName } from '../utils/mdtHelpers';
import { ImageCropperModal } from './ImageCropperModal';

interface NationalIdCardModalProps {
  open: boolean;
  citizen: Citizen;
  cityName: string;
  cityLogoUrl?: string;
  canEditPhoto?: boolean;
  onSaveAvatar?: (newAvatarUrl: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', text: string) => void;
  onClose: () => void;
}

export const NationalIdCardModal: React.FC<NationalIdCardModalProps> = ({
  open,
  citizen,
  cityName,
  cityLogoUrl,
  canEditPhoto = false,
  onSaveAvatar,
  onNotify,
  onClose,
}) => {
  const [photoAdjust, setPhotoAdjust] = useState<IdCardPhotoAdjust>(DEFAULT_ID_PHOTO_ADJUST);
  const [generated, setGenerated] = useState<GeneratedIdCardResult | null>(null);
  const [rendering, setRendering] = useState(false);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [cropFile, setCropFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const renderSeqRef = useRef(0);

  const runGenerate = useCallback(
    async (explicitTrigger = false) => {
      const seq = ++renderSeqRef.current;
      setRendering(true);
      try {
        const res = await generateNationalIdCardPng({
          citizen,
          cityName,
          cityLogoUrl,
          photoAdjust,
        });
        if (seq !== renderSeqRef.current) return null;
        setGenerated(res);
        if (explicitTrigger) {
          setExportStatus('تم توليد بطاقة الهوية بدقة عالية (1280×800 PNG).');
          onNotify?.('success', 'تم توليد صورة بطاقة الهوية بنجاح.');
        }
        return res;
      } catch {
        if (seq === renderSeqRef.current) {
          setExportStatus('تعذر توليد صورة بطاقة الهوية.');
          onNotify?.('error', 'تعذر توليد صورة بطاقة الهوية.');
        }
        return null;
      } finally {
        if (seq === renderSeqRef.current) {
          setRendering(false);
        }
      }
    },
    [citizen, cityName, cityLogoUrl, photoAdjust, onNotify]
  );

  useEffect(() => {
    if (!open) return;
    setExportStatus(null);
    void runGenerate(false);
  }, [open, runGenerate]);

  if (!open) return null;

  const ensureLatestResult = async (): Promise<GeneratedIdCardResult | null> => {
    if (generated && !rendering) return generated;
    return runGenerate(false);
  };

  const handleDownloadPng = async () => {
    const res = await ensureLatestResult();
    if (!res) return;
    const url = URL.createObjectURL(res.blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = res.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setExportStatus('تم تحميل صورة بطاقة الهوية (PNG) على جهازك.');
    onNotify?.('success', 'تم تحميل صورة بطاقة الهوية بنجاح.');
  };

  const handleCopyImage = async () => {
    const res = await ensureLatestResult();
    if (!res) return;
    try {
      if (navigator.clipboard && 'write' in navigator.clipboard && typeof ClipboardItem !== 'undefined') {
        await navigator.clipboard.write([
          new ClipboardItem({ 'image/png': res.blob }),
        ]);
        setExportStatus('تم نسخ صورة البطاقة إلى الحافظة بنجاح.');
        onNotify?.('success', 'تم نسخ صورة بطاقة الهوية.');
        return;
      }
    } catch {
      // Fallback to copying Citizen ID details if browser clipboard image API is restricted
    }

    const copiedText = await copyTextToClipboard(
      `الهوية الوطنية — ${cityName}\nالاسم: ${getCitizenFullName(citizen)}\nالرقم الوطني: ${citizen.nationalId}`
    );
    if (copiedText) {
      setExportStatus('المتصفح قيّد نسخ الصور مباشرة؛ تم نسخ بيانات الهوية النصية ويمكنك تحميل الـ PNG.');
      onNotify?.('info', 'تم نسخ بيانات الهوية النصية؛ يمكنك تحميل الصورة بصيغة PNG.');
    } else {
      setExportStatus('يرجى استخدام زر "تحميل PNG" لحفظ البطاقة على جهازك.');
    }
  };

  const handleShare = async () => {
    const res = await ensureLatestResult();
    if (!res) return;
    const nav = navigator as Navigator & {
      canShare?: (data?: ShareData) => boolean;
      share?: (data?: ShareData) => Promise<void>;
    };
    const file = new File([res.blob], res.filename, { type: 'image/png' });

    if (nav.share && (!nav.canShare || nav.canShare({ files: [file] }))) {
      try {
        await nav.share({
          title: `الهوية الوطنية — ${getCitizenFullName(citizen)}`,
          text: `بطاقة الهوية الوطنية (${cityName}) — #${citizen.nationalId}`,
          files: [file],
        });
        setExportStatus('تمت مشاركة بطاقة الهوية بنجاح.');
        return;
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
      }
    }

    await handleCopyImage();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCropFile(file);
  };

  const isAdjusted =
    photoAdjust.zoom !== 1 || photoAdjust.offsetX !== 0 || photoAdjust.offsetY !== 0;

  return (
    <div
      className="fixed inset-0 z-[65] bg-black/85 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-5"
      dir="rtl"
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-[96vw] sm:w-full max-w-2xl max-h-[92vh] flex flex-col rounded-2xl bg-[#111827] border border-slate-700/90 shadow-2xl overflow-hidden"
      >
        {/* Modal Header */}
        <div className="px-4 sm:px-5 py-3.5 bg-[#0B0F19] border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-bold text-white truncate">
              مولّد وتصدير بطاقة الهوية الوطنية
            </h3>
            <p className="text-[11px] text-slate-400 truncate mt-0.5">
              {getCitizenFullName(citizen)} · الرقم الوطني {citizen.nationalId}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 shrink-0"
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Generated PNG Live Card Preview */}
          <div className="relative rounded-2xl bg-[#070A12] border border-slate-800 p-2.5 sm:p-4 flex items-center justify-center">
            <div className="relative w-full aspect-[16/10] rounded-xl overflow-hidden shadow-[0_18px_45px_-12px_rgba(0,0,0,0.85)] bg-[#0A101D] border border-slate-800/80">
              {generated?.dataUrl ? (
                <img
                  src={generated.dataUrl}
                  alt={`بطاقة الهوية الوطنية - ${getCitizenFullName(citizen)}`}
                  className="w-full h-full object-contain select-none"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-slate-300">
                  <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
                  <span className="text-xs font-medium">جاري تجهيز البطاقة...</span>
                </div>
              )}

              {rendering && generated?.dataUrl && (
                <div className="absolute inset-0 bg-[#0A101D]/60 backdrop-blur-[1px] flex items-center justify-center">
                  <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
                </div>
              )}
            </div>
          </div>

          {/* Photo Framing & Centering Controls */}
          <div className="p-3.5 sm:p-4 rounded-xl bg-[#0B0F19] border border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-white">
                ضبط وتوسيط الصورة الشخصية على البطاقة
              </p>

              <div className="flex items-center gap-2">
                {canEditPhoto && onSaveAvatar && (
                  <>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>{citizen.avatarUrl ? 'تغيير / قص الصورة' : 'رفع صورة شخصية'}</span>
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </>
                )}

                {isAdjusted && (
                  <button
                    type="button"
                    onClick={() => setPhotoAdjust(DEFAULT_ID_PHOTO_ADJUST)}
                    className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-700 bg-[#111827] hover:bg-slate-800 text-xs font-semibold text-slate-300 whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>توسيط تلقائي</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px] text-slate-300">
              <label className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 text-slate-400">
                    <ZoomIn className="w-3 h-3" />
                    <span>التكبير</span>
                  </span>
                  <span className="font-mono-tabular text-sky-300">
                    {photoAdjust.zoom.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.8}
                  max={2.2}
                  step={0.05}
                  value={photoAdjust.zoom}
                  onChange={(e) =>
                    setPhotoAdjust((p) => ({ ...p, zoom: Number(e.target.value) }))
                  }
                  className="w-full accent-sky-500 cursor-pointer"
                />
              </label>

              <label className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">الإزاحة الأفقية</span>
                  <span className="font-mono-tabular text-slate-300">{photoAdjust.offsetX}%</span>
                </div>
                <input
                  type="range"
                  min={-60}
                  max={60}
                  step={2}
                  value={photoAdjust.offsetX}
                  onChange={(e) =>
                    setPhotoAdjust((p) => ({ ...p, offsetX: Number(e.target.value) }))
                  }
                  className="w-full accent-sky-500 cursor-pointer"
                />
              </label>

              <label className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">الإزاحة العمودية</span>
                  <span className="font-mono-tabular text-slate-300">{photoAdjust.offsetY}%</span>
                </div>
                <input
                  type="range"
                  min={-60}
                  max={60}
                  step={2}
                  value={photoAdjust.offsetY}
                  onChange={(e) =>
                    setPhotoAdjust((p) => ({ ...p, offsetY: Number(e.target.value) }))
                  }
                  className="w-full accent-sky-500 cursor-pointer"
                />
              </label>
            </div>
          </div>

          {exportStatus && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-2 text-xs text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{exportStatus}</span>
            </div>
          )}
        </div>

        {/* Export Action Footer */}
        <div className="px-4 sm:px-5 py-3.5 bg-[#0B0F19] border-t border-slate-800 grid grid-cols-2 sm:flex sm:items-center sm:justify-between gap-2.5 shrink-0">
          <button
            type="button"
            disabled={rendering}
            onClick={() => void runGenerate(true)}
            className="col-span-2 sm:col-span-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-slate-700 bg-[#111827] hover:bg-slate-800 text-xs font-bold text-slate-200 transition-colors whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>{rendering ? 'جاري التوليد...' : 'توليد صورة (PNG)'}</span>
          </button>

          <div className="col-span-2 sm:flex sm:items-center grid grid-cols-3 gap-2">
            <button
              type="button"
              disabled={rendering}
              onClick={() => void handleCopyImage()}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>نسخ</span>
            </button>

            <button
              type="button"
              disabled={rendering}
              onClick={() => void handleShare()}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>مشاركة</span>
            </button>

            <button
              type="button"
              disabled={rendering}
              onClick={() => void handleDownloadPng()}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-xs font-bold text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>تحميل PNG</span>
            </button>
          </div>
        </div>
      </div>

      <ImageCropperModal
        file={cropFile}
        title="ضبط وقص صورة الهوية الوطنية"
        shape="square"
        maxDataUrlLength={63000}
        onCancel={() => setCropFile(null)}
        onConfirm={(croppedUrl) => {
          setCropFile(null);
          setPhotoAdjust(DEFAULT_ID_PHOTO_ADJUST);
          onSaveAvatar?.(croppedUrl);
        }}
      />
    </div>
  );
};

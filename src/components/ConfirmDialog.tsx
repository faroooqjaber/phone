import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  message,
  confirmLabel = 'تأكيد',
  cancelLabel = 'إلغاء',
  danger = true,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="w-[95vw] sm:w-full max-w-md max-h-[88vh] flex flex-col rounded-xl bg-[#111827] border border-slate-800 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertTriangle
              className={`w-5 h-5 shrink-0 ${danger ? 'text-red-400' : 'text-amber-400'}`}
            />
            <h3 className="text-sm sm:text-base font-bold text-slate-100 truncate">{title}</h3>
          </div>
          <button
            onClick={onCancel}
            className="text-slate-400 hover:text-slate-200 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-slate-800 transition-colors shrink-0"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 sm:px-5 py-4 text-sm text-slate-300 leading-relaxed overflow-y-auto flex-1">
          {message}
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 sm:gap-3 px-4 sm:px-5 py-3.5 bg-[#0B0F19] border-t border-slate-800 shrink-0">
          <button
            type="button"
            onClick={onCancel}
            className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2 text-xs font-medium rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2 text-xs font-semibold rounded-lg text-white transition-colors whitespace-nowrap ${
              danger
                ? 'bg-red-600 hover:bg-red-500'
                : 'bg-blue-600 hover:bg-blue-500'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

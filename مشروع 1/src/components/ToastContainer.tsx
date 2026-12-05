import React from 'react';
import { CheckCircle2, AlertTriangle, Info, XCircle, X } from 'lucide-react';
import { ToastMessage } from '../types/mdt';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 left-3 right-3 sm:bottom-5 sm:left-5 sm:right-auto z-50 flex flex-col gap-2.5 sm:max-w-sm sm:w-full pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((t) => {
        const config = {
          success: {
            icon: <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />,
            border: 'border-emerald-500/30',
            bg: 'bg-[#111827]',
          },
          error: {
            icon: <XCircle className="w-4 h-4 text-red-400 shrink-0" />,
            border: 'border-red-500/30',
            bg: 'bg-[#111827]',
          },
          warning: {
            icon: <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />,
            border: 'border-amber-500/30',
            bg: 'bg-[#111827]',
          },
          info: {
            icon: <Info className="w-4 h-4 text-blue-400 shrink-0" />,
            border: 'border-blue-500/30',
            bg: 'bg-[#111827]',
          },
        }[t.type];

        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center justify-between gap-3 px-3.5 sm:px-4 py-3 rounded-lg border ${config.border} ${config.bg} shadow-xl text-xs sm:text-sm text-slate-100`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {config.icon}
              <span className="leading-snug">{t.text}</span>
            </div>
            <button
              onClick={() => onDismiss(t.id)}
              className="text-slate-400 hover:text-slate-200 transition-colors p-2 -m-1 shrink-0"
              aria-label="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

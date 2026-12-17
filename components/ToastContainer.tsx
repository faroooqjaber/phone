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
      className="fixed top-3 inset-x-3 sm:left-1/2 sm:-translate-x-1/2 sm:right-auto z-[70] flex flex-col gap-2 sm:max-w-md sm:w-full pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((t) => {
        const config = {
          success: {
            icon: <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />,
            border: 'border-emerald-400/35',
            bg: 'bg-[#111827]/95 backdrop-blur-2xl',
          },
          error: {
            icon: <XCircle className="w-4 h-4 text-rose-400 shrink-0" />,
            border: 'border-rose-400/40',
            bg: 'bg-[#111827]/95 backdrop-blur-2xl',
          },
          warning: {
            icon: <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />,
            border: 'border-amber-400/40',
            bg: 'bg-[#111827]/95 backdrop-blur-2xl',
          },
          info: {
            icon: <Info className="w-4 h-4 text-sky-400 shrink-0" />,
            border: 'border-sky-400/35',
            bg: 'bg-[#111827]/95 backdrop-blur-2xl',
          },
        }[t.type];

        return (
          <div
            key={t.id}
            className={`pointer-events-auto animate-notif-drop flex items-center justify-between gap-3 px-3.5 sm:px-4 py-2.5 rounded-2xl border ${config.border} ${config.bg} shadow-[0_14px_38px_rgba(0,0,0,0.65)] text-xs sm:text-sm text-slate-100`}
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

import React, { useState } from 'react';
import { ShieldAlert, KeyRound, X } from 'lucide-react';

interface CommandPinModalProps {
  open: boolean;
  onClose: () => void;
  onVerify: (pin: string) => boolean;
  title?: string;
  description?: string;
  submitLabel?: string;
  accentColor?: 'blue' | 'emerald';
}

export const CommandPinModal: React.FC<CommandPinModalProps> = ({
  open,
  onClose,
  onVerify,
  title = 'تسجيل دخول القيادة (Command Center)',
  description = 'أدخل الرمز الموحد للقيادة المعتمد من مسؤول النظام لفتح صلاحيات إدارة شؤون الشرطة (التوظيف، الترقيات، الفصل، وإدارة الأقسام).',
  submitLabel = 'فتح مركز القيادة',
  accentColor = 'blue',
}) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!pin.trim()) {
      setError('يرجى إدخال الرمز الموحد للقيادة.');
      return;
    }
    const ok = onVerify(pin.trim());
    if (!ok) {
      setError('الرمز الموحد غير صحيح. يرجى التحقق من مسؤول النظام.');
      return;
    }
    setPin('');
    onClose();
  };

  const borderClass = accentColor === 'emerald' ? 'border-emerald-500/30' : 'border-blue-500/30';
  const iconClass = accentColor === 'emerald' ? 'text-emerald-400' : 'text-blue-400';
  const btnClass =
    accentColor === 'emerald'
      ? 'bg-emerald-600 hover:bg-emerald-500'
      : 'bg-blue-600 hover:bg-blue-500';
  const ringClass =
    accentColor === 'emerald' ? 'focus:border-emerald-500' : 'focus:border-blue-500';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        className={`w-[95vw] sm:w-full max-w-md max-h-[88vh] flex flex-col rounded-xl bg-[#111827] border ${borderClass} shadow-2xl overflow-hidden`}
      >
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 bg-[#0B0F19] border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <ShieldAlert className={`w-5 h-5 ${iconClass} shrink-0`} />
            <h3 className="text-sm sm:text-base font-bold text-white truncate">{title}</h3>
          </div>
          <button
            type="button"
            onClick={() => {
              setPin('');
              setError(null);
              onClose();
            }}
            className="text-slate-400 hover:text-white min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-slate-800 shrink-0"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1">
          <p className="text-xs text-slate-300 leading-relaxed">{description}</p>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              الرمز الموحد للقيادة (Command PIN)
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                autoFocus
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="••••"
                dir="ltr"
                className={`w-full min-h-[44px] pr-10 pl-4 py-2.5 rounded-lg bg-[#0B0F19] border border-slate-700 text-sm font-mono-tabular text-white text-right focus:outline-none ${ringClass}`}
              />
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300">
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                setPin('');
                setError(null);
                onClose();
              }}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2 rounded-lg border border-slate-700 text-xs font-semibold text-slate-300 hover:bg-slate-800"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className={`w-full sm:w-auto min-h-[44px] sm:min-h-0 px-5 py-2 rounded-lg ${btnClass} text-xs font-semibold text-white`}
            >
              {submitLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

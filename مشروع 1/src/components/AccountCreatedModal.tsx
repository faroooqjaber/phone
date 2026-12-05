import React from 'react';
import { CheckCircle2, Copy, X } from 'lucide-react';
import { CreatedCredentialsInfo } from '../types/mdt';
import { buildWelcomeCredentialsMessage } from '../utils/mdtHelpers';

interface AccountCreatedModalProps {
  info: CreatedCredentialsInfo | null;
  onCopy: (username: string, password: string) => void;
  onClose: () => void;
}

export const AccountCreatedModal: React.FC<AccountCreatedModalProps> = ({
  info,
  onCopy,
  onClose,
}) => {
  if (!info) return null;

  const previewText = buildWelcomeCredentialsMessage(info.username, info.password);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="w-[95vw] sm:w-full max-w-md max-h-[88vh] flex flex-col rounded-xl bg-[#111827] border border-emerald-500/30 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 sm:py-4 bg-[#0B0F19] border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <h3 className="text-sm sm:text-base font-bold text-white truncate">
              تم إنشاء الحساب بنجاح
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-slate-800 shrink-0"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1">
          <div className="text-xs text-slate-300 space-y-1">
            <p>
              تم تفعيل حساب <strong className="text-white">{info.fullName}</strong> ({info.roleLabel}).
            </p>
            <p className="text-slate-400">
              يمكنك نسخ رسالة معلومات الدخول الجاهزة لإرسالها مباشرة للمستخدم:
            </p>
          </div>

          <pre className="p-3.5 sm:p-4 rounded-lg bg-[#0B0F19] border border-slate-800 text-xs text-slate-200 whitespace-pre-wrap break-words leading-relaxed font-sans select-all">
            {previewText}
          </pre>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2 rounded-lg border border-slate-700 text-xs font-semibold text-slate-300 hover:bg-slate-800"
            >
              إغلاق
            </button>
            <button
              type="button"
              onClick={() => onCopy(info.username, info.password)}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-2 px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white transition-colors"
            >
              <Copy className="w-4 h-4" />
              <span>نسخ معلومات الدخول</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

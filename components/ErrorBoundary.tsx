import React from 'react';
import { AlertTriangle, ExternalLink, RotateCcw } from 'lucide-react';
import firebaseConfig from '../../firebase-applet-config.json';
import { isFirestoreQuotaError } from '../firebase';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  isQuotaError: boolean;
}

function extractReadableErrorMessage(raw: string): { message: string; isQuota: boolean } {
  let inner = raw;
  try {
    const parsed = JSON.parse(raw) as { error?: string };
    if (parsed && typeof parsed.error === 'string' && parsed.error.trim()) {
      inner = parsed.error;
    }
  } catch {
    // plain error message
  }
  const isQuota = isFirestoreQuotaError(inner) || isFirestoreQuotaError(raw);
  if (isQuota) {
    return {
      isQuota: true,
      message:
        'تم بلوغ الحد اليومي المجاني لعمليات القراءة/الكتابة في قاعدة بيانات Firestore. يُعاد ضبط الحصة يومياً عند منتصف الليل بتوقيت المحيط الهادئ (Pacific)، أو يمكنك ترقية خطة المشروع من لوحة Firebase.',
    };
  }
  return {
    isQuota: false,
    message: inner || 'حدث خطأ غير متوقع في الاتصال بقاعدة البيانات.',
  };
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '', isQuotaError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const { message, isQuota } = extractReadableErrorMessage(
      error?.message || 'حدث خطأ غير متوقع في الاتصال بقاعدة البيانات.'
    );
    return {
      hasError: true,
      errorMessage: message,
      isQuotaError: isQuota,
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    console.error('MDT ErrorBoundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      const upgradeUrl = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/firestore/databases/${firebaseConfig.firestoreDatabaseId}/data?openUpgradeDialog=true`;
      return (
        <div
          dir="rtl"
          className="min-h-screen bg-[#0B0F19] text-slate-100 flex items-center justify-center p-6"
        >
          <div className="max-w-md w-full rounded-xl bg-[#111827] border border-red-500/40 p-6 space-y-4 text-center shadow-2xl">
            <div className="mx-auto w-12 h-12 rounded-full bg-red-500/15 border border-red-500/30 flex items-center justify-center text-red-400">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-lg font-bold text-white">
              {this.state.isQuotaError
                ? 'تم استهلاك الحصة اليومية لقاعدة البيانات'
                : 'تعذر إتمام الاتصال السحابي'}
            </h1>
            <p className="text-xs text-slate-300 leading-relaxed break-words">
              {this.state.errorMessage}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>إعادة تحميل النظام</span>
              </button>
              {this.state.isQuotaError && (
                <a
                  href={upgradeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors"
                >
                  <span>إدارة خطة Firestore</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Globe,
  Lock,
  Megaphone,
  Send,
  Trash2,
} from 'lucide-react';
import { MinistryAnnouncement } from '../types/mdt';
import { formatDateTime } from '../utils/mdtHelpers';

type SectorAgency = 'police' | 'health' | 'justice';

interface MinistryAnnouncementsViewProps {
  cityName: string;
  currentAgency: SectorAgency;
  announcements: MinistryAnnouncement[];
  defaultSenderName: string;
  defaultSenderRank: string;
  canPublish: boolean;
  canDelete: boolean;
  onCreateAnnouncement: (payload: {
    agency: SectorAgency;
    audience: 'internal' | 'public';
    title: string;
    content: string;
    isUrgent: boolean;
    senderName: string;
    senderRank: string;
  }) => Promise<string | null> | string | null;
  onDeleteAnnouncement: (annId: string) => Promise<void> | void;
}

export const MinistryAnnouncementsView: React.FC<MinistryAnnouncementsViewProps> = ({
  cityName,
  currentAgency,
  announcements,
  defaultSenderName,
  defaultSenderRank,
  canPublish,
  canDelete,
  onCreateAnnouncement,
  onDeleteAnnouncement,
}) => {
  const [audience, setAudience] = useState<'internal' | 'public'>('internal');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isUrgent, setIsUrgent] = useState(false);
  const [filterAudience, setFilterAudience] = useState<'all' | 'public' | 'internal'>('all');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const visibleAnnouncements = useMemo(() => {
    return [...announcements]
      .filter((a) => {
        if (a.agency !== currentAgency) return false;
        if (filterAudience !== 'all' && a.audience !== filterAudience) return false;
        return true;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [announcements, currentAgency, filterAudience]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!canPublish) {
      setFeedback({ type: 'error', text: 'إصدار التعميمات متاح لقيادة الوزارة المعتمدة.' });
      return;
    }
    if (!title.trim() || !content.trim()) {
      setFeedback({ type: 'error', text: 'يرجى كتابة عنوان التعميم ومحتواه بالكامل.' });
      return;
    }
    setSubmitting(true);
    try {
      const err = await onCreateAnnouncement({
        agency: currentAgency,
        audience,
        title: title.trim(),
        content: content.trim(),
        isUrgent,
        senderName: defaultSenderName,
        senderRank: defaultSenderRank,
      });
      if (err) {
        setFeedback({ type: 'error', text: err });
        return;
      }
      setTitle('');
      setContent('');
      setIsUrgent(false);
      setFeedback({
        type: 'success',
        text:
          audience === 'public'
            ? 'تم نشر التعميم العام بنجاح وإرساله فورياً لهواتف المواطنين والمنسوبين.'
            : 'تم نشر التعميم الداخلي لمنسوبي الوزارة بنجاح.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6" dir="rtl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-amber-400" />
            <span>التعميمات والبيانات الوزارية — {cityName}</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            إصدار ونشر التعميمات الداخلية لمنسوبي الوزارة أو البيانات العامة لهواتف المواطنين
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 sm:gap-6">
        {/* Publish Announcement Form */}
        <div className="xl:col-span-5">
          <form
            onSubmit={handleSubmit}
            className="p-4 sm:p-5 rounded-xl bg-[#111827] border border-slate-800 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-sm font-bold text-white">إصدار تعميم وزاري جديد</h2>
              {!canPublish && (
                <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] font-semibold text-slate-400">
                  للقراءة فقط (يتطلب صلاحية القيادة)
                </span>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                نطاق التعميم والجمهور المستهدف
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAudience('public')}
                  disabled={!canPublish}
                  className={`py-2.5 px-3 rounded-xl text-xs font-bold border inline-flex items-center justify-center gap-1.5 transition-colors ${
                    audience === 'public'
                      ? 'bg-sky-600/20 border-sky-500 text-sky-300'
                      : 'bg-[#0B0F19] border-slate-800 text-slate-400'
                  }`}
                >
                  <Globe className="w-4 h-4 shrink-0" />
                  <span>عام (للمواطنين والمنسوبين)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAudience('internal')}
                  disabled={!canPublish}
                  className={`py-2.5 px-3 rounded-xl text-xs font-bold border inline-flex items-center justify-center gap-1.5 transition-colors ${
                    audience === 'internal'
                      ? 'bg-amber-600/20 border-amber-500 text-amber-300'
                      : 'bg-[#0B0F19] border-slate-800 text-slate-400'
                  }`}
                >
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>داخلي (منسوبي الوزارة)</span>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                عنوان التعميم
              </label>
              <input
                type="text"
                required
                disabled={!canPublish}
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: تعميم مروري هام أو تنبيه ميداني..."
                className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-500 disabled:opacity-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                نص التعميم والتوجيهات
              </label>
              <textarea
                rows={4}
                required
                disabled={!canPublish}
                maxLength={1500}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="اكتب نص التعميم الرسمي هنا..."
                className="w-full px-3 py-2.5 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-500 resize-none disabled:opacity-50"
              />
            </div>

            <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#0B0F19] border border-slate-800 cursor-pointer">
              <input
                type="checkbox"
                disabled={!canPublish}
                checked={isUrgent}
                onChange={(e) => setIsUrgent(e.target.checked)}
                className="w-4 h-4 accent-red-500"
              />
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
              <span className="text-xs font-semibold text-slate-200">
                تعميم عاجل وطارئ (يميز بشارة تحذيرية فورية)
              </span>
            </label>

            {feedback && (
              <div
                className={`p-3 rounded-lg text-xs border ${
                  feedback.type === 'success'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-red-500/10 border-red-500/30 text-red-300'
                }`}
              >
                {feedback.text}
              </div>
            )}

            <button
              type="submit"
              disabled={!canPublish || submitting}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-xs font-extrabold text-white transition-colors"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? 'جاري النشر...' : 'نشر التعميم الآن'}</span>
            </button>
          </form>
        </div>

        {/* Announcements Feed */}
        <div className="xl:col-span-7 rounded-xl bg-[#111827] border border-slate-800 overflow-hidden flex flex-col">
          <div className="px-4 sm:px-5 py-3.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-white">
              سجل التعميمات ({visibleAnnouncements.length})
            </h2>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'الكل' },
                  { id: 'public', label: 'عام' },
                  { id: 'internal', label: 'داخلي' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilterAudience(f.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                    filterAudience === f.id
                      ? 'bg-amber-600 text-white border-amber-500'
                      : 'bg-[#0B0F19] text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-800/80 max-h-[640px] overflow-y-auto">
            {visibleAnnouncements.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-400">
                لا توجد تعميمات صادرة ضمن هذا النطاق حالياً.
              </div>
            ) : (
              visibleAnnouncements.map((ann) => {
                const isPoliceAnn = ann.agency === 'police';
                const isJusticeAnn = ann.agency === 'justice';
                return (
                  <div key={ann.id} className="p-4 space-y-2.5 hover:bg-slate-800/20">
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                              isPoliceAnn
                                ? 'bg-blue-500/15 text-blue-300 border-blue-500/30'
                                : isJusticeAnn
                                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                  : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                            }`}
                          >
                            {isPoliceAnn
                              ? 'وزارة الداخلية (الشرطة)'
                              : isJusticeAnn
                                ? 'وزارة العدل (القضاء)'
                                : 'وزارة الصحة (EMS)'}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold border inline-flex items-center gap-1 ${
                              ann.audience === 'public'
                                ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                                : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                            }`}
                          >
                            {ann.audience === 'public' ? (
                              <Globe className="w-2.5 h-2.5" />
                            ) : (
                              <Lock className="w-2.5 h-2.5" />
                            )}
                            <span>{ann.audience === 'public' ? 'عام للمواطنين' : 'داخلي للوزارة'}</span>
                          </span>
                          {ann.isUrgent && (
                            <span className="px-2 py-0.5 rounded bg-red-600/20 border border-red-500/40 text-red-300 text-[10px] font-extrabold inline-flex items-center gap-1">
                              <AlertTriangle className="w-2.5 h-2.5" />
                              <span>عاجل</span>
                            </span>
                          )}
                        </div>
                        <h3 className="text-sm font-extrabold text-white">{ann.title}</h3>
                      </div>

                      {canDelete && (
                        <div className="shrink-0">
                          {confirmDeleteId === ann.id ? (
                            <button
                              type="button"
                              onClick={async () => {
                                await onDeleteAnnouncement(ann.id);
                                setConfirmDeleteId(null);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-500 text-[11px] font-bold text-white"
                            >
                              <Check className="w-3 h-3" />
                              <span>تأكيد</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(ann.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-950/40"
                              title="حذف التعميم"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
                      {ann.content}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-1">
                      <span>
                        بواسطة: <strong className="text-slate-300">{ann.senderName}</strong> (
                        {ann.senderRank})
                      </span>
                      <span className="font-mono-tabular">{formatDateTime(ann.createdAt)}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

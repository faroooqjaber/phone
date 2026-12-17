import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Circle,
  ListChecks,
  Pin,
  PinOff,
  Plus,
  Search,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import {
  CitizenNote,
  CitizenNoteChecklistItem,
  CitizenNoteColorTag,
  PhoneLanguage,
  PhoneThemeMode,
} from '../../types/mdt';
import { getPhoneCopy } from '../../utils/phoneI18n';

interface PhoneNotesAppProps {
  notes: CitizenNote[];
  ownerId: string;
  ownerType: 'citizen' | 'admin';
  theme?: PhoneThemeMode;
  language?: PhoneLanguage;
  onBack: () => void;
  onSaveNote: (note: CitizenNote) => Promise<void> | void;
  onDeleteNote: (noteId: string) => Promise<void> | void;
}

const COLOR_TAGS: {
  id: CitizenNoteColorTag;
  dotClass: string;
  borderClass: string;
  pillClassLight: string;
  pillClassDark: string;
}[] = [
  {
    id: 'amber',
    dotClass: 'bg-amber-400',
    borderClass: 'border-r-amber-400',
    pillClassLight: 'bg-amber-50 border-amber-200 text-amber-800',
    pillClassDark: 'bg-amber-500/15 border-amber-500/35 text-amber-300',
  },
  {
    id: 'sky',
    dotClass: 'bg-sky-400',
    borderClass: 'border-r-sky-400',
    pillClassLight: 'bg-sky-50 border-sky-200 text-sky-800',
    pillClassDark: 'bg-sky-500/15 border-sky-500/35 text-sky-300',
  },
  {
    id: 'emerald',
    dotClass: 'bg-emerald-400',
    borderClass: 'border-r-emerald-400',
    pillClassLight: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    pillClassDark: 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300',
  },
  {
    id: 'rose',
    dotClass: 'bg-rose-400',
    borderClass: 'border-r-rose-400',
    pillClassLight: 'bg-rose-50 border-rose-200 text-rose-800',
    pillClassDark: 'bg-rose-500/15 border-rose-500/35 text-rose-300',
  },
  {
    id: 'violet',
    dotClass: 'bg-violet-400',
    borderClass: 'border-r-violet-400',
    pillClassLight: 'bg-violet-50 border-violet-200 text-violet-800',
    pillClassDark: 'bg-violet-500/15 border-violet-500/35 text-violet-300',
  },
  {
    id: 'slate',
    dotClass: 'bg-slate-400',
    borderClass: 'border-r-slate-400',
    pillClassLight: 'bg-slate-100 border-slate-300 text-slate-700',
    pillClassDark: 'bg-slate-500/15 border-slate-500/35 text-slate-300',
  },
];

const getColorMeta = (tag: CitizenNoteColorTag) =>
  COLOR_TAGS.find((t) => t.id === tag) ?? COLOR_TAGS[0];

const formatNoteDate = (iso: string, language: PhoneLanguage) => {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return '';
  try {
    return new Intl.DateTimeFormat(language === 'en' ? 'en-US' : 'ar-SA', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ts));
  } catch {
    return '';
  }
};

export const PhoneNotesApp: React.FC<PhoneNotesAppProps> = ({
  notes,
  ownerId,
  ownerType,
  theme = 'dark',
  language = 'ar',
  onBack,
  onSaveNote,
  onDeleteNote,
}) => {
  const isLight = theme === 'light';
  const copy = getPhoneCopy(language);
  const BackIcon = language === 'en' ? ArrowLeft : ArrowRight;

  const myNotes = useMemo(
    () =>
      notes
        .filter((n) => n.ownerId === ownerId)
        .sort((a, b) => {
          if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
          return (b.updatedAt || b.createdAt).localeCompare(a.updatedAt || a.createdAt);
        }),
    [notes, ownerId]
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [filterColor, setFilterColor] = useState<CitizenNoteColorTag | 'all'>('all');

  // Editor State
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const [draftChecklist, setDraftChecklist] = useState<CitizenNoteChecklistItem[]>([]);
  const [draftPinned, setDraftPinned] = useState(false);
  const [draftColor, setDraftColor] = useState<CitizenNoteColorTag>('amber');
  const [newTaskText, setNewTaskText] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return myNotes.filter((n) => {
      if (filterColor !== 'all' && n.colorTag !== filterColor) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.checklist.some((c) => c.text.toLowerCase().includes(q))
      );
    });
  }, [myNotes, searchQuery, filterColor]);

  const pinnedNotes = useMemo(() => filteredNotes.filter((n) => n.isPinned), [filteredNotes]);
  const otherNotes = useMemo(() => filteredNotes.filter((n) => !n.isPinned), [filteredNotes]);

  const openNewEditor = () => {
    setIsCreating(true);
    setEditingNoteId(null);
    setDraftTitle('');
    setDraftContent('');
    setDraftChecklist([]);
    setDraftPinned(false);
    setDraftColor('amber');
    setNewTaskText('');
    setConfirmDeleteId(null);
    setSavedToast(false);
  };

  const openExistingEditor = (note: CitizenNote) => {
    setIsCreating(false);
    setEditingNoteId(note.id);
    setDraftTitle(note.title);
    setDraftContent(note.content);
    setDraftChecklist(note.checklist.map((item) => ({ ...item })));
    setDraftPinned(note.isPinned);
    setDraftColor(note.colorTag);
    setNewTaskText('');
    setConfirmDeleteId(null);
    setSavedToast(false);
  };

  const closeEditor = () => {
    setIsCreating(false);
    setEditingNoteId(null);
    setConfirmDeleteId(null);
    setSavedToast(false);
  };

  const handleAddChecklistItem = () => {
    const text = newTaskText.trim();
    if (!text || draftChecklist.length >= 50) return;
    setDraftChecklist((prev) => [
      ...prev,
      {
        id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        text: text.slice(0, 160),
        done: false,
      },
    ]);
    setNewTaskText('');
  };

  const handleToggleChecklistItem = (id: string) => {
    setDraftChecklist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item))
    );
  };

  const handleRemoveChecklistItem = (id: string) => {
    setDraftChecklist((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSaveCurrentNote = async () => {
    if (saving) return;
    const now = new Date().toISOString();
    const existing = editingNoteId ? myNotes.find((n) => n.id === editingNoteId) ?? null : null;
    const finalTitle =
      draftTitle.trim() ||
      (draftContent.trim().split('\n')[0]?.slice(0, 48) ?? '') ||
      (draftChecklist[0]?.text.slice(0, 48) ?? '') ||
      copy.notes.untitled;

    const notePayload: CitizenNote = {
      id: existing?.id ?? `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ownerId,
      ownerType,
      title: finalTitle.slice(0, 120),
      content: draftContent.slice(0, 3500),
      checklist: draftChecklist.slice(0, 50),
      isPinned: draftPinned,
      colorTag: draftColor,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };

    setSaving(true);
    try {
      await onSaveNote(notePayload);
      setIsCreating(false);
      setEditingNoteId(notePayload.id);
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 1800);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleQuickPin = async (e: React.MouseEvent, note: CitizenNote) => {
    e.stopPropagation();
    await onSaveNote({
      ...note,
      isPinned: !note.isPinned,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleToggleInlineCardCheck = async (
    e: React.MouseEvent,
    note: CitizenNote,
    itemId: string
  ) => {
    e.stopPropagation();
    const nextChecklist = note.checklist.map((item) =>
      item.id === itemId ? { ...item, done: !item.done } : item
    );
    await onSaveNote({
      ...note,
      checklist: nextChecklist,
      updatedAt: new Date().toISOString(),
    });
  };

  const renderNoteCard = (note: CitizenNote) => {
    const colorMeta = getColorMeta(note.colorTag);
    const totalTasks = note.checklist.length;
    const doneTasks = note.checklist.filter((c) => c.done).length;
    return (
      <div
        key={note.id}
        role="button"
        tabIndex={0}
        onClick={() => openExistingEditor(note)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openExistingEditor(note);
          }
        }}
        className={`rounded-2xl border p-3.5 transition-all cursor-pointer relative overflow-hidden ${
          isLight
            ? 'bg-white border-slate-200/90 hover:border-amber-400 shadow-xs'
            : 'bg-[#1C1C1E] border-white/10 hover:border-amber-400/50'
        }`}
      >
        <span className={`absolute top-0 bottom-0 right-0 w-1 ${colorMeta.dotClass}`} />
        <div className="flex items-start justify-between gap-2 pr-1.5">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-1.5">
              <h3 className={`text-xs font-extrabold truncate ${isLight ? 'text-slate-900' : 'text-white'}`}>
                {note.title || copy.notes.untitled}
              </h3>
            </div>
            {note.content && (
              <p className={`text-[11px] line-clamp-2 leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                {note.content}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={(e) => handleToggleQuickPin(e, note)}
            className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
              note.isPinned
                ? 'bg-amber-500/20 text-amber-500'
                : isLight
                  ? 'bg-slate-100 text-slate-400 hover:text-amber-500'
                  : 'bg-white/5 text-slate-500 hover:text-amber-400'
            }`}
            aria-label={note.isPinned ? copy.notes.unpinNote : copy.notes.pinNote}
          >
            <Pin className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Preview first 2 checklist tasks interactively */}
        {totalTasks > 0 && (
          <div className="mt-2 pr-1.5 space-y-1">
            {note.checklist.slice(0, 2).map((item) => (
              <div
                key={item.id}
                onClick={(e) => handleToggleInlineCardCheck(e, note, item.id)}
                className="flex items-center gap-1.5 text-[11px]"
              >
                {item.done ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                ) : (
                  <Circle className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-slate-400' : 'text-slate-500'}`} />
                )}
                <span
                  className={`truncate ${
                    item.done
                      ? 'line-through opacity-50'
                      : isLight
                        ? 'text-slate-700'
                        : 'text-slate-300'
                  }`}
                >
                  {item.text}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="mt-2.5 pr-1.5 flex items-center justify-between gap-2 text-[10px]">
          <span className={isLight ? 'text-slate-400' : 'text-slate-500'}>
            {formatNoteDate(note.updatedAt || note.createdAt, language)}
          </span>
          {totalTasks > 0 && (
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono-tabular font-bold border ${
                doneTasks === totalTasks
                  ? isLight
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                  : isLight
                    ? 'bg-amber-50 border-amber-200 text-amber-700'
                    : 'bg-amber-500/15 border-amber-500/30 text-amber-300'
              }`}
            >
              <ListChecks className="w-3 h-3" />
              <span>
                {doneTasks}/{totalTasks}
              </span>
            </span>
          )}
        </div>
      </div>
    );
  };

  // Note Editor View
  if (isCreating || editingNoteId) {
    const doneCount = draftChecklist.filter((c) => c.done).length;
    return (
      <div
        className={`flex-1 flex flex-col overflow-hidden ${
          isLight ? 'bg-[#FFFDF7] text-slate-900' : 'bg-[#090B10] text-white'
        }`}
      >
        {/* Editor Top Bar */}
        <div
          className={`px-3 py-2.5 border-b flex items-center justify-between gap-2 shrink-0 ${
            isLight ? 'bg-white/95 border-amber-200/70' : 'bg-[#1C1C1E]/95 border-white/10'
          }`}
        >
          <button
            type="button"
            onClick={closeEditor}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold text-amber-500 hover:bg-amber-500/10"
          >
            <BackIcon className="w-4 h-4" />
            <span>{copy.notes.title}</span>
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDraftPinned((v) => !v)}
              className={`w-8 h-8 rounded-xl flex items-center justify-center border transition-colors ${
                draftPinned
                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                  : isLight
                    ? 'bg-slate-100 border-slate-200 text-slate-600'
                    : 'bg-white/5 border-white/10 text-slate-300'
              }`}
              title={draftPinned ? copy.notes.unpinNote : copy.notes.pinNote}
            >
              {draftPinned ? <Pin className="w-3.5 h-3.5" /> : <PinOff className="w-3.5 h-3.5" />}
            </button>

            {editingNoteId &&
              (confirmDeleteId === editingNoteId ? (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={async () => {
                      const targetId = editingNoteId;
                      closeEditor();
                      await onDeleteNote(targetId);
                    }}
                    className="h-8 px-2.5 rounded-xl bg-rose-600 text-white text-[10px] font-bold"
                  >
                    {copy.notes.confirmDelete}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className={`h-8 px-2 rounded-xl text-[10px] font-bold ${
                      isLight ? 'bg-slate-200 text-slate-700' : 'bg-white/10 text-slate-300'
                    }`}
                  >
                    {copy.cancel}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(editingNoteId)}
                  className="w-8 h-8 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-500 flex items-center justify-center"
                  title={copy.notes.deleteNote}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              ))}

            <button
              type="button"
              disabled={saving}
              onClick={handleSaveCurrentNote}
              className="h-8 px-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-black inline-flex items-center gap-1 shadow-xs"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{saving ? copy.notes.saving : copy.notes.saveBtn}</span>
            </button>
          </div>
        </div>

        {/* Editor Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {savedToast && (
            <div className="px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-500 text-xs font-bold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{copy.notes.saved}</span>
            </div>
          )}

          {/* Color Tag Picker */}
          <div className="flex items-center justify-between gap-2">
            <span className={`text-[11px] font-bold ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
              {copy.notes.colorTagLabel}
            </span>
            <div className="flex items-center gap-2">
              {COLOR_TAGS.map((tag) => (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => setDraftColor(tag.id)}
                  className={`w-6 h-6 rounded-full ${tag.dotClass} transition-transform ${
                    draftColor === tag.id
                      ? isLight
                        ? 'ring-2 ring-offset-2 ring-slate-900 scale-110'
                        : 'ring-2 ring-offset-2 ring-offset-[#090B10] ring-white scale-110'
                      : 'opacity-65 hover:opacity-100'
                  }`}
                  aria-label={tag.id}
                />
              ))}
            </div>
          </div>

          <input
            type="text"
            maxLength={120}
            value={draftTitle}
            onChange={(e) => setDraftTitle(e.target.value)}
            placeholder={copy.notes.titlePlaceholder}
            className={`w-full text-lg font-black bg-transparent border-b pb-2 focus:outline-none focus:border-amber-500 ${
              isLight
                ? 'border-amber-200 text-slate-900 placeholder:text-slate-400'
                : 'border-white/10 text-white placeholder:text-slate-500'
            }`}
          />

          <textarea
            rows={5}
            maxLength={3500}
            value={draftContent}
            onChange={(e) => setDraftContent(e.target.value)}
            placeholder={copy.notes.bodyPlaceholder}
            className={`w-full rounded-2xl border p-3 text-xs leading-relaxed focus:outline-none focus:border-amber-500 resize-y min-h-[110px] ${
              isLight
                ? 'bg-white border-amber-200/80 text-slate-800 placeholder:text-slate-400'
                : 'bg-[#1C1C1E] border-white/10 text-slate-100 placeholder:text-slate-500'
            }`}
          />

          {/* Interactive Checklist Builder */}
          <div
            className={`rounded-2xl border p-3.5 space-y-3 ${
              isLight ? 'bg-white border-slate-200 shadow-xs' : 'bg-[#1C1C1E] border-white/10'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <ListChecks className="w-4 h-4 text-amber-500" />
                <h4 className="text-xs font-extrabold">{copy.notes.checklistTitle}</h4>
              </div>
              {draftChecklist.length > 0 && (
                <span className="text-[10px] font-mono-tabular font-bold text-amber-500">
                  {copy.notes.tasksCount(doneCount, draftChecklist.length)}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <input
                type="text"
                maxLength={160}
                value={newTaskText}
                onChange={(e) => setNewTaskText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddChecklistItem();
                  }
                }}
                placeholder={copy.notes.addTaskPlaceholder}
                className={`flex-1 min-w-0 h-9 px-3 rounded-xl border text-xs focus:outline-none focus:border-amber-500 ${
                  isLight
                    ? 'bg-slate-50 border-slate-200 text-slate-900'
                    : 'bg-[#090B10] border-white/10 text-white'
                }`}
              />
              <button
                type="button"
                onClick={handleAddChecklistItem}
                disabled={!newTaskText.trim() || draftChecklist.length >= 50}
                className="h-9 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-45 text-slate-950 text-[11px] font-black inline-flex items-center gap-1 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{copy.notes.addTaskBtn}</span>
              </button>
            </div>

            {draftChecklist.length > 0 && (
              <div className="space-y-1.5">
                {draftChecklist.map((item) => (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border ${
                      isLight
                        ? 'bg-slate-50 border-slate-200/80'
                        : 'bg-[#090B10] border-white/10'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleChecklistItem(item.id)}
                      className="flex items-center gap-2 min-w-0 flex-1 text-start"
                    >
                      {item.done ? (
                        <CheckCircle2 className="w-4 h-4 text-amber-500 shrink-0" />
                      ) : (
                        <Circle
                          className={`w-4 h-4 shrink-0 ${
                            isLight ? 'text-slate-400' : 'text-slate-500'
                          }`}
                        />
                      )}
                      <span
                        className={`text-xs break-words ${
                          item.done
                            ? 'line-through opacity-50'
                            : isLight
                              ? 'text-slate-800'
                              : 'text-slate-100'
                        }`}
                      >
                        {item.text}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveChecklistItem(item.id)}
                      className="p-1 rounded-lg text-slate-400 hover:text-rose-500 shrink-0"
                      aria-label="Remove task"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex-1 flex flex-col overflow-hidden ${
        isLight ? 'bg-[#F2F2F7] text-slate-900' : 'bg-[#000000] text-white'
      }`}
    >
      {/* Top Apple Notes Header */}
      <div
        className={`px-3.5 pt-3 pb-2.5 border-b space-y-2.5 shrink-0 ${
          isLight ? 'bg-white border-slate-200' : 'bg-[#1C1C1E] border-white/10'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                isLight
                  ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
              aria-label={copy.setup.back}
            >
              <BackIcon className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 flex items-center justify-center shadow-xs shrink-0">
                <StickyNote className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-black truncate">{copy.notes.title}</h2>
                <p className={`text-[10px] font-mono-tabular ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                  {myNotes.length} {language === 'en' ? 'notes' : 'ملاحظات'}
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={openNewEditor}
            className="h-8 px-3 rounded-full bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black inline-flex items-center gap-1 shadow-xs shrink-0"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.75]" />
            <span>{copy.notes.newNote}</span>
          </button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search
            className={`w-4 h-4 opacity-40 absolute top-1/2 -translate-y-1/2 ${
              language === 'en' ? 'left-3' : 'right-3'
            }`}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={copy.notes.searchPlaceholder}
            className={`w-full h-9 rounded-xl border text-xs focus:outline-none focus:border-amber-500 ${
              language === 'en' ? 'pl-9 pr-8' : 'pr-9 pl-8'
            } ${
              isLight
                ? 'bg-slate-100 border-slate-200 text-slate-900'
                : 'bg-[#090B10] border-white/10 text-white'
            }`}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className={`absolute top-1/2 -translate-y-1/2 p-1 opacity-60 hover:opacity-100 ${
                language === 'en' ? 'right-2' : 'left-2'
              }`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Color Tag Filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => setFilterColor('all')}
            className={`px-2.5 py-1 rounded-full text-[10px] font-bold border shrink-0 ${
              filterColor === 'all'
                ? 'bg-amber-500 text-slate-950 border-amber-400'
                : isLight
                  ? 'bg-slate-100 border-slate-200 text-slate-600'
                  : 'bg-[#090B10] border-white/10 text-slate-400'
            }`}
          >
            {language === 'en' ? 'All' : 'الكل'}
          </button>
          {COLOR_TAGS.map((tag) => (
            <button
              key={tag.id}
              type="button"
              onClick={() => setFilterColor((prev) => (prev === tag.id ? 'all' : tag.id))}
              className={`w-7 h-7 rounded-full border flex items-center justify-center shrink-0 transition-transform ${
                filterColor === tag.id
                  ? isLight
                    ? 'border-slate-900 bg-white scale-105'
                    : 'border-white bg-white/15 scale-105'
                  : isLight
                    ? 'border-slate-200 bg-white'
                    : 'border-white/10 bg-[#090B10]'
              }`}
              aria-label={tag.id}
            >
              <span className={`w-3.5 h-3.5 rounded-full ${tag.dotClass}`} />
            </button>
          ))}
        </div>
      </div>

      {/* Notes List */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
        {filteredNotes.length === 0 ? (
          <div className="py-16 flex flex-col items-center justify-center text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-500 flex items-center justify-center">
              <StickyNote className="w-7 h-7" />
            </div>
            <div className="space-y-1 max-w-xs">
              <p className="text-sm font-extrabold">{copy.notes.title}</p>
              <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                {copy.notes.empty}
              </p>
            </div>
            <button
              type="button"
              onClick={openNewEditor}
              className="min-h-[42px] px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>{copy.notes.newNote}</span>
            </button>
          </div>
        ) : (
          <>
            {pinnedNotes.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 px-1">
                  <Pin className="w-3.5 h-3.5 text-amber-500" />
                  <h3 className={`text-[11px] font-extrabold ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                    {copy.notes.pinnedSection} ({pinnedNotes.length})
                  </h3>
                </div>
                <div className="space-y-2">{pinnedNotes.map(renderNoteCard)}</div>
              </div>
            )}

            {otherNotes.length > 0 && (
              <div className="space-y-2">
                <h3 className={`text-[11px] font-extrabold px-1 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                  {copy.notes.allNotesSection} ({otherNotes.length})
                </h3>
                <div className="space-y-2">{otherNotes.map(renderNoteCard)}</div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

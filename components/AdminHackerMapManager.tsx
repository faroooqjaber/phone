import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Crosshair,
  Edit3,
  KeyRound,
  MapPin,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Skull,
  Trash2,
  User,
  Wifi,
  X,
} from 'lucide-react';
import { HackerLocationsMapViewport } from './cyber/HackerLocationsMapViewport';
import { CyberWarfareState, HackerLocationNode } from '../types/cyber';
import {
  CYBER_SYSTEM_ORDER,
  createDefaultHackerLocations,
} from '../utils/arabicCyberLang';
import {
  fetchCyberWarfareStateOnce,
  loadCachedCyberWarfareState,
  resetCyberAttackPreserveLocations,
  saveCyberHackerLocations,
} from '../services/cyberWarfareService';
import { CITY_MAP_IMAGE_URL } from './TurfMapCanvas';

interface AdminHackerMapManagerProps {
  cityName: string;
  cityMapUrl?: string;
  actorName: string;
  phonesHacked?: boolean;
  onTogglePhonesHacked?: (hacked: boolean) => void;
}

function clampPct(val: number): number {
  if (!Number.isFinite(val)) return 50;
  return Math.round(Math.max(2, Math.min(98, val)) * 10) / 10;
}

function generateRandomIp(): string {
  const a = [10, 172, 192][Math.floor(Math.random() * 3)];
  const b = a === 192 ? 168 : a === 172 ? 16 + Math.floor(Math.random() * 15) : Math.floor(Math.random() * 200) + 10;
  const c = Math.floor(Math.random() * 220) + 10;
  const d = Math.floor(Math.random() * 230) + 11;
  return `${a}.${b}.${c}.${d}`;
}

export const AdminHackerMapManager: React.FC<AdminHackerMapManagerProps> = ({
  cityName,
  cityMapUrl,
  actorName,
  phonesHacked,
  onTogglePhonesHacked,
}) => {
  const [warfareState, setWarfareState] = useState<CyberWarfareState>(() =>
    loadCachedCyberWarfareState()
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [placementMode, setPlacementMode] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const [hackerName, setHackerName] = useState('');
  const [ip, setIp] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [raidNote, setRaidNote] = useState('');
  const [role, setRole] = useState<'police' | 'hacker' | 'dual'>('hacker');
  const [coordX, setCoordX] = useState(50);
  const [coordY, setCoordY] = useState(50);

  useEffect(() => {
    let active = true;
    void fetchCyberWarfareStateOnce()
      .then((loaded) => {
        if (!active) return;
        setWarfareState(loaded);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const effectiveMapUrl = cityMapUrl?.trim() ? cityMapUrl.trim() : CITY_MAP_IMAGE_URL;
  const locations = warfareState.hackerLocations ?? [];

  const openCreateForm = (x = 50, y = 50) => {
    setEditingId(null);
    setHackerName('');
    setIp(generateRandomIp());
    setUsername(`node_${Math.floor(100 + Math.random() * 899)}`);
    setPassword(`KEY#${Math.floor(1000 + Math.random() * 8999)}`);
    setRaidNote('');
    setRole('hacker');
    setCoordX(clampPct(x));
    setCoordY(clampPct(y));
    setError(null);
    setFormOpen(true);
  };

  const openEditForm = (loc: HackerLocationNode) => {
    setEditingId(loc.id);
    setHackerName(loc.hackerName);
    setIp(loc.ip);
    setUsername(loc.username);
    setPassword(loc.password);
    setRaidNote(loc.raidNote ?? '');
    setRole(loc.role);
    setCoordX(clampPct(loc.x));
    setCoordY(clampPct(loc.y));
    setError(null);
    setFormOpen(true);
  };

  const handleMapCoordinatePick = (xPct: number, yPct: number) => {
    const x = clampPct(xPct);
    const y = clampPct(yPct);
    if (placementMode) {
      setPlacementMode(false);
      openCreateForm(x, y);
    } else if (formOpen) {
      setCoordX(x);
      setCoordY(y);
      setNotice(`تم تحديث الإحداثيات إلى (${x}%, ${y}%)`);
    }
  };

  const handleSaveLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!hackerName.trim() || !ip.trim() || !username.trim() || !password.trim()) {
      setError('يرجى إدخال اسم الهكر وعنوان IP واسم المستخدم وكلمة المرور.');
      return;
    }

    const duplicateIp = locations.some(
      (l) => l.id !== editingId && l.ip.trim().toLowerCase() === ip.trim().toLowerCase()
    );
    if (duplicateIp) {
      setError('عنوان IP مستخدم في موقع آخر بالفعل.');
      return;
    }

    const duplicateUsername = locations.some(
      (l) => l.id !== editingId && l.username.trim().toLowerCase() === username.trim().toLowerCase()
    );
    if (duplicateUsername) {
      setError('اسم المستخدم مكرر في موقع آخر. اختر اسماً مختلفاً.');
      return;
    }

    setSaving(true);
    try {
      const nextLoc: HackerLocationNode = {
        id: editingId ?? `hl-${Date.now()}`,
        hackerName: hackerName.trim(),
        ip: ip.trim(),
        username: username.trim(),
        password: password.trim(),
        raidNote: raidNote.trim() || 'موقع وكر إلكتروني مرصود على خريطة المدينة.',
        role,
        x: clampPct(coordX),
        y: clampPct(coordY),
        compromised: false,
        discoveredOnMap: role === 'police',
      };

      const nextList = editingId
        ? locations.map((l) => (l.id === editingId ? nextLoc : l))
        : [...locations, nextLoc];

      const updatedState = await saveCyberHackerLocations(nextList);
      setWarfareState(updatedState);
      setFormOpen(false);
      setNotice(
        editingId
          ? `تم تحديث موقع الهكر "${nextLoc.hackerName}" (${nextLoc.ip}).`
          : `تمت إضافة موقع الهكر "${nextLoc.hackerName}" على الخريطة بنجاح.`
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteLocation = async (id: string) => {
    setSaving(true);
    try {
      const nextList = locations.filter((l) => l.id !== id);
      const updatedState = await saveCyberHackerLocations(nextList);
      setWarfareState(updatedState);
      if (editingId === id) setFormOpen(false);
      setNotice('تم حذف الموقع من خريطة الهكرز.');
    } finally {
      setSaving(false);
    }
  };

  const handleRestoreDefaults = async () => {
    setSaving(true);
    try {
      const updatedState = await saveCyberHackerLocations(createDefaultHackerLocations());
      setWarfareState(updatedState);
      setNotice('تمت استعادة العقد الافتراضية الـ 3 على الخريطة.');
    } finally {
      setSaving(false);
    }
  };

  const handleFreshCyberRound = async () => {
    setSaving(true);
    try {
      const fresh = await resetCyberAttackPreserveLocations(actorName);
      setWarfareState(fresh);
      setNotice('تم توليد جولة اختراق جديدة للأنظمة الـ 6 مع الحفاظ على مواقع الخريطة.');
    } finally {
      setSaving(false);
    }
  };

  const restoredCount = CYBER_SYSTEM_ORDER.filter(
    (id) => warfareState.systems?.[id]?.status === 'restored'
  ).length;

  return (
    <div className="space-y-5">
      {/* Header Control Bar */}
      <div className="rounded-2xl bg-[#0C131F] border border-emerald-500/30 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <Skull className="w-5 h-5 text-emerald-400" />
            <h3 className="text-base sm:text-lg font-black text-white">
              إدارة مواقع الهكر والمداهمة على الخريطة — {cityName}
            </h3>
            <span
              className={`px-2.5 py-0.5 rounded-md border text-[11px] font-bold ${
                phonesHacked
                  ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-300'
                  : 'bg-slate-800 border-slate-700 text-slate-300'
              }`}
            >
              {phonesHacked ? 'وضع التهكير مفعّل' : 'التهكير متوقف (الطرفية مقفلة)'}
            </span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            ضع دبابيس أوكار الهكر ومحطات الاختراق على خريطة المدينة مع ربط كل نقطة باسم الهكر، عنوان IP، اسم المستخدم، كلمة المرور، وملاحظة المداهمة.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onTogglePhonesHacked && (
            <button
              type="button"
              onClick={() => onTogglePhonesHacked(!phonesHacked)}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-black inline-flex items-center gap-1.5 transition-colors ${
                phonesHacked
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                  : 'bg-rose-600 hover:bg-rose-500 text-white'
              }`}
            >
              <Skull className="w-4 h-4" />
              <span>{phonesHacked ? 'إيقاف التهكير' : 'تفعيل تهكير الهواتف'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setPlacementMode((v) => !v);
              setNotice(null);
            }}
            className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border transition-colors ${
              placementMode
                ? 'bg-amber-500 text-slate-950 border-amber-400 animate-pulse'
                : 'bg-indigo-600 hover:bg-indigo-500 text-white border-indigo-500'
            }`}
          >
            <Crosshair className="w-4 h-4" />
            <span>{placementMode ? 'انقر فوق الخريطة الآن...' : 'تعيين موقع على الخريطة'}</span>
          </button>
          <button
            type="button"
            onClick={() => openCreateForm()}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-100 inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة يدوية</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-xs font-bold text-emerald-300 flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {notice}
          </span>
          <button type="button" onClick={() => setNotice(null)} className="opacity-75 hover:opacity-100">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-xs font-bold text-rose-300">
          {error}
        </div>
      )}

      {/* Map + Editor Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Interactive City Map Canvas */}
        <div className="xl:col-span-7 rounded-2xl bg-[#0B101B] border border-slate-800 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
              <MapPin className="w-4 h-4 text-emerald-400" />
              <span>خريطة مواقع الهكر ({locations.length} عقدة)</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleFreshCyberRound()}
                className="px-2.5 py-1.5 rounded-lg bg-emerald-950/70 hover:bg-emerald-900/70 border border-emerald-500/35 text-[11px] font-bold text-emerald-300 inline-flex items-center gap-1"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>تصفير مفاتيح الأنظمة الـ 6</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleRestoreDefaults()}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold text-slate-300 inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>الافتراضي</span>
              </button>
            </div>
          </div>

          <HackerLocationsMapViewport
            mapUrl={effectiveMapUrl}
            locations={locations}
            selectedLocationId={formOpen ? editingId : null}
            onSelectLocation={(loc) => openEditForm(loc)}
            placementMode={placementMode || formOpen}
            editingCoords={formOpen ? { x: coordX, y: coordY } : null}
            onMapCoordinateClick={handleMapCoordinatePick}
            variant="cyber"
            viewportHeightClass="h-[340px] sm:h-[420px]"
          />

          {/* 6 Independent Systems Mini Status */}
          <div className="p-3.5 border-t border-slate-800 bg-[#080D16] space-y-2">
            <div className="flex items-center justify-between text-[11px] font-bold">
              <span className="text-slate-300 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-emerald-400" />
                حالة الأنظمة الـ 6 المستقلة
              </span>
              <span className="font-mono-tabular text-emerald-300">
                {restoredCount} / {CYBER_SYSTEM_ORDER.length} مستعاد
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {CYBER_SYSTEM_ORDER.map((sysId) => {
                const sys = warfareState.systems?.[sysId];
                const ok = sys?.status === 'restored';
                return (
                  <div
                    key={sysId}
                    className={`px-2.5 py-1.5 rounded-lg border text-[11px] flex items-center justify-between gap-1 ${
                      ok
                        ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-300'
                        : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                    }`}
                  >
                    <span className="truncate font-bold">{sysId}</span>
                    <span className="font-mono-tabular text-[10px] shrink-0">
                      {ok ? 'OK' : sys?.decrypted ? 'UNLOCKED' : 'LOCK'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Side: Location Form or Saved Locations List */}
        <div className="xl:col-span-5 space-y-4">
          {formOpen && (
            <form
              onSubmit={handleSaveLocation}
              className="rounded-2xl bg-[#0F172A] border border-emerald-500/40 p-4 space-y-3.5 shadow-xl"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-black text-white">
                  {editingId ? 'تعديل موقع هكر' : 'إضافة موقع هكر جديد'}
                </h4>
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  اسم الهكر / الوكر
                </label>
                <input
                  type="text"
                  value={hackerName}
                  onChange={(e) => setHackerName(e.target.value)}
                  placeholder="مثال: GHOST-CORE // مستودع الميناء"
                  className="w-full px-3 py-2 rounded-xl bg-[#070B14] border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-400"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    عنوان IP
                  </label>
                  <div className="relative">
                    <Wifi className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      dir="ltr"
                      value={ip}
                      onChange={(e) => setIp(e.target.value)}
                      placeholder="192.168.77.14"
                      className="w-full pr-9 pl-3 py-2 rounded-xl bg-[#070B14] border border-slate-700 text-xs font-mono-tabular text-emerald-300 focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    صلاحية الجهاز عند الدخول
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as 'police' | 'hacker' | 'dual')}
                    className="w-full px-3 py-2 rounded-xl bg-[#070B14] border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-400"
                  >
                    <option value="hacker">وكر هاكر (فريق التهكير)</option>
                    <option value="police">محطة شرطة (فك التهكير)</option>
                    <option value="dual">مكشوف/مزدوج (قابل للسيطرة)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    اسم المستخدم (الدخول السري)
                  </label>
                  <div className="relative">
                    <User className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      dir="ltr"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="ghost_root"
                      className="w-full pr-9 pl-3 py-2 rounded-xl bg-[#070B14] border border-slate-700 text-xs font-mono-tabular text-white focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    كلمة المرور
                  </label>
                  <div className="relative">
                    <KeyRound className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      dir="ltr"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="DARK#7714"
                      className="w-full pr-9 pl-3 py-2 rounded-xl bg-[#070B14] border border-slate-700 text-xs font-mono-tabular text-amber-300 focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  ملاحظة المداهمة (تظهر للشرطة عند كشف الـ IP)
                </label>
                <textarea
                  rows={2}
                  value={raidNote}
                  onChange={(e) => setRaidNote(e.target.value)}
                  placeholder="وصف الموقع أو تعليمات المداهمة الميدانية..."
                  className="w-full px-3 py-2 rounded-xl bg-[#070B14] border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">
                    إحداثي X (%)
                  </label>
                  <input
                    type="number"
                    min={2}
                    max={98}
                    step={0.5}
                    value={coordX}
                    onChange={(e) => setCoordX(clampPct(Number(e.target.value)))}
                    className="w-full px-3 py-1.5 rounded-lg bg-[#070B14] border border-slate-700 text-xs font-mono-tabular text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">
                    إحداثي Y (%)
                  </label>
                  <input
                    type="number"
                    min={2}
                    max={98}
                    step={0.5}
                    value={coordY}
                    onChange={(e) => setCoordY(clampPct(Number(e.target.value)))}
                    className="w-full px-3 py-1.5 rounded-lg bg-[#070B14] border border-slate-700 text-xs font-mono-tabular text-white"
                  />
                </div>
              </div>

              <p className="text-[11px] text-amber-300/85">
                تلميح: يمكنك النقر مباشرة على أي مكان في الخريطة لتعديل الإحداثيات أثناء فتح هذا النموذج.
              </p>

              <button
                type="submit"
                disabled={saving}
                className="w-full min-h-[42px] rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 text-xs font-black flex items-center justify-center gap-2 transition-colors"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'جاري الحفظ...' : 'حفظ موقع الهكر'}</span>
              </button>
            </form>
          )}

          <div className="rounded-2xl bg-[#0B101B] border border-slate-800 p-4 space-y-3">
            <h4 className="text-xs font-black text-slate-200 flex items-center justify-between">
              <span>المواقع والعقد المربوطة بالحدث</span>
              <span className="text-slate-400 font-mono-tabular">{locations.length}</span>
            </h4>

            {loading ? (
              <p className="text-xs text-slate-400 py-6 text-center">جاري تحميل مواقع الهكر...</p>
            ) : locations.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">
                لا توجد مواقع هكر حالياً. انقر على "تعيين موقع على الخريطة" للبدء.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-[430px] overflow-y-auto pr-1">
                {locations.map((loc) => (
                  <div
                    key={loc.id}
                    className="p-3 rounded-xl bg-[#070B14] border border-slate-800 hover:border-emerald-500/40 transition-colors space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-black text-white truncate">
                          {loc.hackerName}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] font-mono-tabular">
                          <span className="text-emerald-300 font-bold">IP: {loc.ip}</span>
                          <span className="text-slate-400">•</span>
                          <span className="text-sky-300">
                            {loc.role === 'police'
                              ? 'الشرطة'
                              : loc.role === 'dual'
                                ? 'مزدوج'
                                : 'وكر هكر'}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditForm(loc)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                          title="تعديل"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteLocation(loc.id)}
                          className="p-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900/70 text-rose-300"
                          title="حذف"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] font-mono-tabular bg-[#0B111E] rounded-lg px-2.5 py-1.5 border border-slate-800/80">
                      <div className="truncate">
                        <span className="text-slate-500">USER: </span>
                        <span className="text-slate-200">{loc.username}</span>
                      </div>
                      <div className="truncate">
                        <span className="text-slate-500">PASS: </span>
                        <span className="text-amber-300">{loc.password}</span>
                      </div>
                    </div>

                    {loc.raidNote && (
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        ملاحظة: {loc.raidNote}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  KeyRound,
  Map as MapIcon,
  Plus,
  Shield,
  Skull,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  Citizen,
  Gang,
  GangMember,
  GangRank,
  GangRankPermissions,
  MapPin,
  TurfZone,
} from '../types/mdt';
import { copyTextToClipboard, generateId, getCitizenFullName } from '../utils/mdtHelpers';
import { ImageCropperModal } from './ImageCropperModal';
import { TurfMapCanvas } from './TurfMapCanvas';

interface AdminGangsManagerProps {
  gangs: Gang[];
  gangRanks: GangRank[];
  gangMembers: GangMember[];
  turfZones: TurfZone[];
  cityMapUrl?: string;
  mapPins?: MapPin[];
  citizens: Citizen[];
  actorName: string;
  onSaveGang: (gang: Gang, isNew: boolean) => Promise<void> | void;
  onDeleteGang: (gangId: string) => Promise<void> | void;
  onSaveGangRank: (rank: GangRank, isNew: boolean) => Promise<void> | void;
  onDeleteGangRank: (rankId: string) => Promise<void> | void;
  onAddGangMember: (gangId: string, citizen: Citizen, rankId: string) => Promise<string | null> | string | null;
  onUpdateGangMemberRank: (memberId: string, rankId: string) => Promise<void> | void;
  onRemoveGangMember: (memberId: string) => Promise<void> | void;
  onSaveTurfZone: (zone: TurfZone, isNew: boolean) => Promise<void> | void;
  onDeleteTurfZone: (zoneId: string) => Promise<void> | void;
}

const PRESET_COLORS = [
  '#16a34a',
  '#9333ea',
  '#dc2626',
  '#eab308',
  '#0ea5e9',
  '#f97316',
  '#ec4899',
  '#14b8a6',
];

const EMPTY_PERMS: GangRankPermissions = {
  manageMembersAndRanks: false,
  publishAnnouncements: false,
  sendEmergencyAlerts: false,
  postDarkWeb: false,
  viewFinance: false,
};

const PERMISSION_LABELS: { key: keyof GangRankPermissions; label: string }[] = [
  { key: 'manageMembersAndRanks', label: 'إدارة الأعضاء والرتب داخل العصابة' },
  { key: 'publishAnnouncements', label: 'نشر تعميمات العصابة' },
  { key: 'sendEmergencyAlerts', label: 'إرسال تنبيهات الطوارئ العاجلة' },
  { key: 'postDarkWeb', label: 'النشر والتعليق في الدارك ويب' },
  { key: 'viewFinance', label: 'الاطلاع على الحساب المالي للعصابة' },
];

type GangAdminSubView = 'gangs' | 'ranks_members' | 'turf_map';

function generateSecretCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const a = letters[Math.floor(Math.random() * letters.length)];
  const b = letters[Math.floor(Math.random() * letters.length)];
  return `GN-${a}${b}-${num}`;
}

export const AdminGangsManager: React.FC<AdminGangsManagerProps> = ({
  gangs,
  gangRanks,
  gangMembers,
  turfZones,
  cityMapUrl,
  mapPins = [],
  citizens,
  actorName,
  onSaveGang,
  onDeleteGang,
  onSaveGangRank,
  onDeleteGangRank,
  onAddGangMember,
  onUpdateGangMemberRank,
  onRemoveGangMember,
  onSaveTurfZone,
  onDeleteTurfZone,
}) => {
  const [subView, setSubView] = useState<GangAdminSubView>('gangs');
  const [selectedGangId, setSelectedGangId] = useState<string>(gangs[0]?.id ?? '');
  const [revealedSecrets, setRevealedSecrets] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteGangId, setConfirmDeleteGangId] = useState<string | null>(null);

  // Gang Create/Edit Modal
  const [gangModalOpen, setGangModalOpen] = useState(false);
  const [editingGang, setEditingGang] = useState<Gang | null>(null);
  const [gName, setGName] = useState('');
  const [gColor, setGColor] = useState('#16a34a');
  const [gLogoUrl, setGLogoUrl] = useState('');
  const [gSecretCode, setGSecretCode] = useState('');
  const [gError, setGError] = useState<string | null>(null);
  const [cropLogoFile, setCropLogoFile] = useState<File | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  // Rank Create/Edit Modal
  const [rankModalOpen, setRankModalOpen] = useState(false);
  const [editingRank, setEditingRank] = useState<GangRank | null>(null);
  const [rName, setRName] = useState('');
  const [rOrder, setROrder] = useState(1);
  const [rPerms, setRPerms] = useState<GangRankPermissions>({ ...EMPTY_PERMS });

  // Add Member by National ID
  const [memberNationalId, setMemberNationalId] = useState('');
  const [memberRankId, setMemberRankId] = useState('');
  const [memberError, setMemberError] = useState<string | null>(null);

  useEffect(() => {
    if (!gangs.some((g) => g.id === selectedGangId)) {
      setSelectedGangId(gangs[0]?.id ?? '');
    }
  }, [gangs, selectedGangId]);

  const activeGang = useMemo(
    () => gangs.find((g) => g.id === selectedGangId) ?? gangs[0] ?? null,
    [gangs, selectedGangId]
  );

  const activeGangRanks = useMemo(
    () =>
      gangRanks
        .filter((r) => r.gangId === activeGang?.id)
        .sort((a, b) => a.order - b.order),
    [gangRanks, activeGang]
  );

  const activeGangMembers = useMemo(
    () => gangMembers.filter((m) => m.gangId === activeGang?.id),
    [gangMembers, activeGang]
  );

  useEffect(() => {
    if (activeGangRanks.length > 0 && !activeGangRanks.some((r) => r.id === memberRankId)) {
      setMemberRankId(activeGangRanks[activeGangRanks.length - 1].id);
    }
  }, [activeGangRanks, memberRankId]);

  const matchedCitizen = useMemo(() => {
    const clean = memberNationalId.trim();
    if (clean.length !== 6) return null;
    return citizens.find((c) => c.nationalId === clean) ?? null;
  }, [citizens, memberNationalId]);

  const openNewGang = () => {
    setEditingGang(null);
    setGName('');
    setGColor('#16a34a');
    setGLogoUrl('');
    setGSecretCode(generateSecretCode());
    setGError(null);
    setGangModalOpen(true);
  };

  const openEditGang = (gang: Gang) => {
    setEditingGang(gang);
    setGName(gang.name);
    setGColor(gang.color);
    setGLogoUrl(gang.logoUrl ?? '');
    setGSecretCode(gang.secretCode);
    setGError(null);
    setGangModalOpen(true);
  };

  const handleSaveGangSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGError(null);
    if (!gName.trim()) {
      setGError('يرجى إدخال اسم العصابة.');
      return;
    }
    if (!gSecretCode.trim() || gSecretCode.trim().length < 3) {
      setGError('الرمز السري للعصابة يجب أن يكون 3 أحرف/أرقام على الأقل.');
      return;
    }
    const hex = /^#[0-9a-fA-F]{6}$/.test(gColor) ? gColor : '#16a34a';
    const gangObj: Gang = {
      id: editingGang ? editingGang.id : generateId('gang'),
      name: gName.trim(),
      color: hex,
      logoUrl: gLogoUrl.trim(),
      secretCode: gSecretCode.trim(),
      createdAt: editingGang ? editingGang.createdAt : new Date().toISOString(),
    };
    await onSaveGang(gangObj, !editingGang);
    setSelectedGangId(gangObj.id);
    setGangModalOpen(false);
  };

  const openNewRank = () => {
    setEditingRank(null);
    setRName('');
    setROrder(activeGangRanks.length + 1);
    setRPerms({ ...EMPTY_PERMS });
    setRankModalOpen(true);
  };

  const openEditRank = (rank: GangRank) => {
    setEditingRank(rank);
    setRName(rank.name);
    setROrder(rank.order);
    setRPerms({ ...rank.permissions });
    setRankModalOpen(true);
  };

  const handleSaveRankSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGang || !rName.trim()) return;
    const rankObj: GangRank = {
      id: editingRank ? editingRank.id : generateId('grank'),
      gangId: activeGang.id,
      name: rName.trim(),
      order: Math.max(1, Number(rOrder) || 1),
      permissions: { ...rPerms },
      createdAt: editingRank ? editingRank.createdAt : new Date().toISOString(),
    };
    await onSaveGangRank(rankObj, !editingRank);
    setRankModalOpen(false);
  };

  const handleAddMemberSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMemberError(null);
    if (!activeGang) return;
    const clean = memberNationalId.trim();
    if (!/^\d{6}$/.test(clean)) {
      setMemberError('يجب إدخال رقم وطني مكون من 6 أرقام.');
      return;
    }
    const cit = citizens.find((c) => c.nationalId === clean);
    if (!cit) {
      setMemberError('لا يوجد مواطن مسجل بهذا الرقم الوطني.');
      return;
    }
    const chosenRankId = memberRankId || activeGangRanks[0]?.id || '';
    if (!chosenRankId) {
      setMemberError('يرجى إنشاء رتبة للعصابة أولاً.');
      return;
    }
    const err = await onAddGangMember(activeGang.id, cit, chosenRankId);
    if (err) {
      setMemberError(err);
      return;
    }
    setMemberNationalId('');
  };

  return (
    <div className="space-y-5" dir="rtl">
      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#111827] border border-slate-800 rounded-xl p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'gangs', label: 'العصابات والشعارات', icon: <Skull className="w-4 h-4" /> },
            { id: 'ranks_members', label: 'الرتب والأعضاء والصلاحيات', icon: <Users className="w-4 h-4" /> },
            { id: 'turf_map', label: 'خريطة مناطق النفوذ', icon: <MapIcon className="w-4 h-4" /> },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubView(tab.id as GangAdminSubView)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${
                subView === tab.id
                  ? 'bg-purple-600 text-white'
                  : 'bg-[#0B0F19] text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={openNewGang}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-extrabold text-white"
        >
          <Plus className="w-4 h-4" />
          <span>إنشاء عصابة جديدة</span>
        </button>
      </div>

      {/* View 1: Gangs Cards */}
      {subView === 'gangs' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {gangs.length === 0 ? (
            <div className="md:col-span-2 xl:col-span-3 p-10 rounded-2xl bg-[#111827] border border-slate-800 text-center space-y-2">
              <Skull className="w-10 h-10 text-slate-600 mx-auto" />
              <p className="text-sm font-bold text-slate-300">لا توجد عصابات مسجلة حالياً</p>
              <p className="text-xs text-slate-500">
                اضغط "إنشاء عصابة جديدة" لإعداد أول عصابة وتحديد لونها وشعارها ورمز الدخول السري.
              </p>
            </div>
          ) : (
            gangs.map((gang) => {
              const membersCount = gangMembers.filter((m) => m.gangId === gang.id).length;
              const ranksCount = gangRanks.filter((r) => r.gangId === gang.id).length;
              const zonesCount = turfZones.filter((z) => z.gangId === gang.id).length;
              const isRevealed = Boolean(revealedSecrets[gang.id]);
              return (
                <div
                  key={gang.id}
                  className="rounded-2xl bg-[#111827] border border-slate-800 overflow-hidden flex flex-col"
                >
                  <div className="h-1.5 w-full" style={{ backgroundColor: gang.color }} />
                  <div className="p-4 space-y-3 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-12 h-12 rounded-xl border bg-[#0B0F19] flex items-center justify-center shrink-0 overflow-hidden"
                          style={{ borderColor: gang.color }}
                        >
                          {gang.logoUrl ? (
                            <img
                              src={gang.logoUrl}
                              alt={gang.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Skull className="w-6 h-6" style={{ color: gang.color }} />
                          )}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-extrabold text-white truncate">{gang.name}</h3>
                          <div className="flex items-center gap-1.5 mt-1">
                            <span
                              className="w-2.5 h-2.5 rounded-full"
                              style={{ backgroundColor: gang.color }}
                            />
                            <span className="text-[11px] font-mono-tabular text-slate-400">
                              {gang.color}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="p-2 rounded-lg bg-[#0B0F19] border border-slate-800">
                        <p className="text-[10px] text-slate-500">الأعضاء</p>
                        <p className="text-xs font-extrabold text-white font-mono-tabular">
                          {membersCount}
                        </p>
                      </div>
                      <div className="p-2 rounded-lg bg-[#0B0F19] border border-slate-800">
                        <p className="text-[10px] text-slate-500">الرتب</p>
                        <p className="text-xs font-extrabold text-white font-mono-tabular">
                          {ranksCount}
                        </p>
                      </div>
                      <div className="p-2 rounded-lg bg-[#0B0F19] border border-slate-800">
                        <p className="text-[10px] text-slate-500">النفوذ</p>
                        <p className="text-xs font-extrabold text-white font-mono-tabular">
                          {zonesCount}
                        </p>
                      </div>
                    </div>

                    {/* Secret Code Box */}
                    <div className="p-2.5 rounded-xl bg-[#0B0F19] border border-slate-800 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <KeyRound className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span className="text-[11px] text-slate-400">الرمز السري:</span>
                        <span className="text-xs font-mono-tabular font-bold text-amber-300 truncate">
                          {isRevealed ? gang.secretCode : '••••••'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedSecrets((p) => ({ ...p, [gang.id]: !p[gang.id] }))
                          }
                          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                          title={isRevealed ? 'إخفاء' : 'إظهار'}
                        >
                          {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await copyTextToClipboard(gang.secretCode);
                            setCopiedId(gang.id);
                            setTimeout(() => setCopiedId(null), 1500);
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                          title="نسخ الرمز السري"
                        >
                          {copiedId === gang.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="px-4 py-2.5 bg-[#0B0F19] border-t border-slate-800 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedGangId(gang.id);
                        setSubView('ranks_members');
                      }}
                      className="flex-1 py-1.5 rounded-lg bg-purple-600/20 border border-purple-500/30 text-purple-300 hover:bg-purple-600/30 text-xs font-bold"
                    >
                      الرتب والأعضاء
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditGang(gang)}
                      className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                      title="تعديل العصابة"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    {confirmDeleteGangId === gang.id ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await onDeleteGang(gang.id);
                          setConfirmDeleteGangId(null);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-[11px] font-bold"
                      >
                        تأكيد
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteGangId(gang.id)}
                        className="p-2 rounded-lg bg-red-950/50 border border-red-500/30 text-red-300 hover:bg-red-900/50"
                        title="حذف العصابة"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* View 2: Ranks & Members */}
      {subView === 'ranks_members' && (
        <div className="space-y-4">
          {gangs.length === 0 ? (
            <div className="p-8 rounded-2xl bg-[#111827] border border-slate-800 text-center text-xs text-slate-400">
              قم بإنشاء عصابة أولاً لإدارة رتبها وأعضائها.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2 bg-[#111827] border border-slate-800 rounded-xl p-3">
                <span className="text-xs font-bold text-slate-300 ml-2">العصابة المختارة:</span>
                {gangs.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setSelectedGangId(g.id)}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                      activeGang?.id === g.id
                        ? 'bg-slate-800 text-white border-white/40'
                        : 'bg-[#0B0F19] text-slate-400 border-slate-800 hover:text-white'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: g.color }}
                    />
                    <span>{g.name}</span>
                  </button>
                ))}
              </div>

              {activeGang && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {/* Ranks Section */}
                  <div className="rounded-2xl bg-[#111827] border border-slate-800 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Shield className="w-4 h-4 text-purple-400" />
                        <h3 className="text-sm font-bold text-white">رتب العصابة وصلاحياتها</h3>
                      </div>
                      <button
                        type="button"
                        onClick={openNewRank}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-xs font-bold text-white"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>إضافة رتبة</span>
                      </button>
                    </div>

                    <div className="space-y-2.5">
                      {activeGangRanks.length === 0 ? (
                        <p className="text-xs text-slate-500 py-4 text-center">
                          لا توجد رتب لهذه العصابة بعد.
                        </p>
                      ) : (
                        activeGangRanks.map((rank) => {
                          const enabledLabels = PERMISSION_LABELS.filter(
                            (p) => rank.permissions[p.key]
                          );
                          return (
                            <div
                              key={rank.id}
                              className="p-3 rounded-xl bg-[#0B0F19] border border-slate-800 space-y-2"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] font-mono-tabular text-slate-300">
                                    #{rank.order}
                                  </span>
                                  <span className="text-xs font-extrabold text-white">
                                    {rank.name}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => openEditRank(rank)}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onDeleteGangRank(rank.id)}
                                    className="p-1.5 rounded-lg text-red-400 hover:bg-red-950/50"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {enabledLabels.length === 0 ? (
                                  <span className="text-[10px] text-slate-500">
                                    عضو أساسي (شات + خريطة)
                                  </span>
                                ) : (
                                  enabledLabels.map((pl) => (
                                    <span
                                      key={pl.key}
                                      className="px-2 py-0.5 rounded bg-purple-950/50 border border-purple-500/30 text-[10px] text-purple-200"
                                    >
                                      {pl.label}
                                    </span>
                                  ))
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Members Section */}
                  <div className="rounded-2xl bg-[#111827] border border-slate-800 p-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <UserPlus className="w-4 h-4 text-emerald-400" />
                      <h3 className="text-sm font-bold text-white">
                        أعضاء العصابة ({activeGangMembers.length})
                      </h3>
                    </div>

                    <form
                      onSubmit={handleAddMemberSubmit}
                      className="p-3 rounded-xl bg-[#0B0F19] border border-slate-800 space-y-2.5"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] text-slate-400 mb-1">
                            الرقم الوطني للمواطن (6 أرقام)
                          </label>
                          <input
                            type="text"
                            maxLength={6}
                            dir="ltr"
                            value={memberNationalId}
                            onChange={(e) =>
                              setMemberNationalId(e.target.value.replace(/\D/g, ''))
                            }
                            placeholder="123456"
                            className="w-full min-h-[38px] px-3 rounded-lg bg-[#111827] border border-slate-700 text-xs font-mono-tabular text-white text-right focus:outline-none focus:border-emerald-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-400 mb-1">الرتبة</label>
                          <select
                            value={memberRankId}
                            onChange={(e) => setMemberRankId(e.target.value)}
                            className="w-full min-h-[38px] px-2.5 rounded-lg bg-[#111827] border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                          >
                            {activeGangRanks.map((r) => (
                              <option key={r.id} value={r.id}>
                                {r.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {memberNationalId.length === 6 && (
                        <p
                          className={`text-[11px] ${
                            matchedCitizen ? 'text-emerald-400' : 'text-red-400'
                          }`}
                        >
                          {matchedCitizen
                            ? `المواطن: ${getCitizenFullName(matchedCitizen)} (${matchedCitizen.province})`
                            : 'لا يوجد مواطن مسجل بهذا الرقم الوطني'}
                        </p>
                      )}

                      {memberError && <p className="text-[11px] text-red-400">{memberError}</p>}

                      <button
                        type="submit"
                        disabled={!matchedCitizen || activeGangRanks.length === 0}
                        className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-xs font-extrabold text-white"
                      >
                        إضافة العضو للعصابة
                      </button>
                    </form>

                    <div className="space-y-2 max-h-96 overflow-y-auto">
                      {activeGangMembers.length === 0 ? (
                        <p className="text-xs text-slate-500 text-center py-4">
                          لا يوجد أعضاء في هذه العصابة حتى الآن.
                        </p>
                      ) : (
                        activeGangMembers.map((mem) => {
                          const cit = citizens.find((c) => c.id === mem.citizenId);
                          return (
                            <div
                              key={mem.id}
                              className="p-2.5 rounded-xl bg-[#0B0F19] border border-slate-800 flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-white truncate">
                                  {cit ? getCitizenFullName(cit) : 'مواطن محذوف'}
                                </p>
                                <p className="text-[11px] font-mono-tabular text-slate-400">
                                  #{mem.nationalId}
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <select
                                  value={mem.rankId}
                                  onChange={(e) => onUpdateGangMemberRank(mem.id, e.target.value)}
                                  className="px-2 py-1 rounded-lg bg-[#111827] border border-slate-700 text-[11px] text-white"
                                >
                                  {activeGangRanks.map((r) => (
                                    <option key={r.id} value={r.id}>
                                      {r.name}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  onClick={() => onRemoveGangMember(mem.id)}
                                  className="p-1.5 rounded-lg text-red-400 hover:bg-red-950/50"
                                  title="إزالة العضو"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* View 3: Turf Map Editor */}
      {subView === 'turf_map' && (
        <div className="rounded-2xl bg-[#111827] border border-slate-800 p-4">
          <TurfMapCanvas
            gangs={gangs}
            turfZones={turfZones}
            cityMapUrl={cityMapUrl}
            mapPins={mapPins}
            adminMode
            actorName={actorName}
            onSaveZone={onSaveTurfZone}
            onDeleteZone={onDeleteTurfZone}
          />
        </div>
      )}

      {/* Gang Modal */}
      {gangModalOpen && (
        <div className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveGangSubmit}
            className="w-full max-w-md rounded-2xl bg-[#111827] border border-slate-700 shadow-2xl overflow-hidden"
          >
            <div className="px-4 py-3 bg-[#0B0F19] border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">
                {editingGang ? 'تعديل بيانات العصابة' : 'إنشاء عصابة جديدة'}
              </h3>
              <button
                type="button"
                onClick={() => setGangModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3.5 max-h-[75vh] overflow-y-auto">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  اسم العصابة
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={gName}
                  onChange={(e) => setGName(e.target.value)}
                  placeholder="مثال: عصابة القروف ستريت"
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  لون العصابة الأساسي
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="color"
                    value={gColor}
                    onChange={(e) => setGColor(e.target.value)}
                    className="w-10 h-9 rounded-lg bg-transparent border border-slate-700 cursor-pointer"
                  />
                  {PRESET_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setGColor(hex)}
                      style={{ backgroundColor: hex }}
                      className={`w-7 h-7 rounded-lg border-2 ${
                        gColor.toLowerCase() === hex ? 'border-white scale-110' : 'border-transparent'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  شعار العصابة (رفع أو رابط صورة)
                </label>
                <div className="flex items-center gap-3">
                  <div
                    className="w-14 h-14 rounded-xl border bg-[#0B0F19] flex items-center justify-center shrink-0 overflow-hidden"
                    style={{ borderColor: gColor }}
                  >
                    {gLogoUrl ? (
                      <img src={gLogoUrl} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <Skull className="w-6 h-6" style={{ color: gColor }} />
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => logoInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-[11px] font-bold text-white"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>رفع وضبط الشعار</span>
                      </button>
                      {gLogoUrl && (
                        <button
                          type="button"
                          onClick={() => setGLogoUrl('')}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-[11px] text-slate-300"
                        >
                          مسح
                        </button>
                      )}
                      <input
                        ref={logoInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (file) setCropLogoFile(file);
                        }}
                      />
                    </div>
                    <input
                      type="url"
                      dir="ltr"
                      value={gLogoUrl.startsWith('data:') ? '' : gLogoUrl}
                      onChange={(e) => setGLogoUrl(e.target.value)}
                      placeholder="https://example.com/gang-logo.png"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#0B0F19] border border-slate-700 text-[11px] text-white text-right"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  الرمز السري للدخول الخاص بالعصابة (Gang Secret Code)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    required
                    maxLength={64}
                    dir="ltr"
                    value={gSecretCode}
                    onChange={(e) => setGSecretCode(e.target.value)}
                    className="flex-1 min-h-[40px] px-3 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs font-mono-tabular text-amber-300 text-right focus:outline-none focus:border-purple-500"
                  />
                  <button
                    type="button"
                    onClick={() => setGSecretCode(generateSecretCode())}
                    className="px-3 min-h-[40px] rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-slate-200"
                  >
                    توليد
                  </button>
                </div>
              </div>

              {gError && (
                <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
                  {gError}
                </p>
              )}
            </div>

            <div className="px-4 py-3 bg-[#0B0F19] border-t border-slate-800 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setGangModalOpen(false)}
                className="flex-1 min-h-[40px] rounded-xl bg-slate-800 text-xs font-bold text-slate-200"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[40px] rounded-xl bg-purple-600 hover:bg-purple-500 text-xs font-extrabold text-white"
              >
                {editingGang ? 'حفظ التعديلات' : 'إنشاء العصابة'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Rank Modal */}
      {rankModalOpen && (
        <div className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveRankSubmit}
            className="w-full max-w-md rounded-2xl bg-[#111827] border border-slate-700 shadow-2xl overflow-hidden"
          >
            <div className="px-4 py-3 bg-[#0B0F19] border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">
                {editingRank ? 'تعديل رتبة العصابة' : 'إضافة رتبة جديدة'}
              </h3>
              <button
                type="button"
                onClick={() => setRankModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3.5">
              <div className="grid grid-cols-3 gap-2.5">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-300 mb-1">اسم الرتبة</label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={rName}
                    onChange={(e) => setRName(e.target.value)}
                    placeholder="مثال: زعيم / نائب / منفذ"
                    className="w-full min-h-[40px] px-3 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">الترتيب</label>
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    value={rOrder}
                    onChange={(e) => setROrder(Number(e.target.value) || 1)}
                    className="w-full min-h-[40px] px-3 rounded-lg bg-[#0B0F19] border border-slate-700 text-xs font-mono-tabular text-white"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <p className="text-xs font-bold text-slate-300">الصلاحيات:</p>
                {PERMISSION_LABELS.map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center gap-2.5 p-2 rounded-lg bg-[#0B0F19] border border-slate-800 cursor-pointer hover:border-slate-700"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(rPerms[item.key])}
                      onChange={(e) =>
                        setRPerms((prev) => ({ ...prev, [item.key]: e.target.checked }))
                      }
                      className="accent-purple-500 w-4 h-4"
                    />
                    <span className="text-xs text-slate-200">{item.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="px-4 py-3 bg-[#0B0F19] border-t border-slate-800 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setRankModalOpen(false)}
                className="flex-1 min-h-[40px] rounded-xl bg-slate-800 text-xs font-bold text-slate-200"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[40px] rounded-xl bg-purple-600 hover:bg-purple-500 text-xs font-extrabold text-white"
              >
                حفظ الرتبة
              </button>
            </div>
          </form>
        </div>
      )}

      <ImageCropperModal
        file={cropLogoFile}
        title="ضبط شعار العصابة"
        shape="square"
        preserveTransparency
        onCancel={() => setCropLogoFile(null)}
        onConfirm={(dataUrl) => {
          setGLogoUrl(dataUrl);
          setCropLogoFile(null);
        }}
      />
    </div>
  );
};

import {
  CircleHuntState,
  CircleRoundChallengeType,
  CyberPresenceMap,
  CyberRole,
  CyberSystemId,
  CyberSystemState,
  CyberTerminalSession,
  CyberWarfareState,
  HackerLocationNode,
} from '../types/cyber';

export const CYBER_SYSTEM_ORDER: CyberSystemId[] = [
  'MDT_الشرطة',
  'MDT_العدل',
  'MDT_الصحة',
  'الهواتف',
  'الكهرباء',
  'الراديو',
];

export const CYBER_LOCKOUT_MS = 60_000;
export const CYBER_PRESENCE_TTL_MS = 130_000;
export const CIRCLE_START_RADIUS = 32;
export const CIRCLE_STEP_PCT = 10;
export const CIRCLE_REVEAL_THRESHOLD = 8;
export const CIRCLE_MIN_RADIUS = 6;
export const CIRCLE_LOST_THRESHOLD = 52;
export const CIRCLE_ROUND_DURATION_MS = 22_000;

export function createDefaultHackerLocations(): HackerLocationNode[] {
  return [
    {
      id: 'hl-police-1',
      hackerName: 'وحدة الرصد الجنائي (محطة الشرطة)',
      ip: '10.44.8.10',
      username: 'sec_unit01',
      password: 'SEC#409',
      raidNote: 'محطة فك التهكير الميدانية التابعة لقسم العمليات الأمنية.',
      role: 'police',
      x: 38,
      y: 46,
      compromised: false,
      discoveredOnMap: true,
    },
    {
      id: 'hl-hacker-1',
      hackerName: 'GHOST-CORE // وكر الميناء',
      ip: '192.168.77.14',
      username: 'ghost_root',
      password: 'DARK#7714',
      raidNote: 'خادم التوزيع الرئيسي للكهرباء والراديو — مستودع رقم 4 بالميناء الجنوبي.',
      role: 'hacker',
      x: 64,
      y: 74,
      compromised: false,
      discoveredOnMap: false,
    },
    {
      id: 'hl-hacker-2',
      hackerName: 'ZERO-GRID // برج الاتصالات',
      ip: '172.16.90.52',
      username: 'zero_node',
      password: 'GRID#9052',
      raidNote: 'عقدة تعطيل شبكات الهواتف و MDT الصحة والعدل — السطح الشمالي.',
      role: 'dual',
      x: 26,
      y: 28,
      compromised: false,
      discoveredOnMap: false,
    },
  ];
}

export function createFreshCyberSystems(
  seedNum = Date.now()
): Record<CyberSystemId, CyberSystemState> {
  const codeA = String(100 + (seedNum % 899));
  const codeB = String(200 + ((seedNum >> 3) % 799));
  const mathX = 14 + (seedNum % 15);
  const mathY = 21 + ((seedNum >> 2) % 18);
  const mathSum = String(mathX + mathY);
  const revDigits = String(410 + (seedNum % 580));
  const revSource = revDigits.split('').reverse().join('');
  const portA = String(50 + (seedNum % 40));
  const portB = String(70 + ((seedNum >> 4) % 29));

  return {
    MDT_الشرطة: {
      id: 'MDT_الشرطة',
      label: 'MDT الشرطة والأمن العام',
      category: 'mdt',
      status: 'compromised',
      decrypted: false,
      decryptKey: `POL-${codeA}`,
      cipherDisplay: `ENC::POL-${codeA.split('').reverse().join('')}-REV`,
      clueTitle: 'تسريب بوابة الأمن',
      clueHint: `السجل الأمني التقط بادئة POL متبوعة بعكس الرقم (${codeA.split('').reverse().join('')}) -> الصيغة: POL-XXX`,
    },
    MDT_العدل: {
      id: 'MDT_العدل',
      label: 'MDT وزارة العدل والقضاء',
      category: 'mdt',
      status: 'compromised',
      decrypted: false,
      decryptKey: `JUS-${mathSum}`,
      cipherDisplay: `MATH::JUS-[${mathX}+${mathY}]`,
      clueTitle: 'بوابة التوثيق القضائي',
      clueHint: `لفتح التشفير اجمع الرقمين (${mathX} + ${mathY}) وأضف البادئة JUS- مثال: JUS-النتيجة`,
    },
    MDT_الصحة: {
      id: 'MDT_الصحة',
      label: 'MDT وزارة الصحة والطوارئ',
      category: 'mdt',
      status: 'compromised',
      decrypted: false,
      decryptKey: `EMS-${codeB}`,
      cipherDisplay: `SEG::[EMS]::[${codeB}]`,
      clueTitle: 'إشارة إسعاف مقطوعة',
      clueHint: `تم رصد حزمة طوارئ صالحة في العقدة السرية بالرمز الكامل: EMS-${codeB}`,
    },
    الهواتف: {
      id: 'الهواتف',
      label: 'شبكة الهواتف والاتصالات',
      category: 'infrastructure',
      status: 'compromised',
      decrypted: false,
      decryptKey: `NET-${revDigits}`,
      cipherDisplay: `MIRROR::${revSource}-TEN`,
      clueTitle: 'برج الاتصال الخلوي',
      clueHint: `اعكس الترتيب الحرفي للرمز التالي: (${revSource}-TEN) ليصبح NET-XXX`,
    },
    الكهرباء: {
      id: 'الكهرباء',
      label: 'شبكة الكهرباء والطاقة',
      category: 'infrastructure',
      status: 'compromised',
      decrypted: false,
      decryptKey: `PWR-${portA}${portB}`,
      cipherDisplay: `GRID::PWR-[${portA}]+[${portB}]`,
      clueTitle: 'محول الطاقة الرئيسي',
      clueHint: `ادمج مقطعي المنفذين (${portA}) ثم (${portB}) بعد PWR- لتكوين مفتاح الشبكة`,
    },
    الراديو: {
      id: 'الراديو',
      label: 'موجات الراديو واللاسلكي',
      category: 'infrastructure',
      status: 'compromised',
      decrypted: false,
      decryptKey: `RAD-${codeA}`,
      cipherDisplay: `FREQ::RAD-${codeA}MHZ`,
      clueTitle: 'تردد الطوارئ المشوش',
      clueHint: `التردد الملتقط بدون MHz هو مفتاح الفك المباشر: RAD-${codeA}`,
    },
  };
}

export function createInitialCyberWarfareState(
  existingLocations?: HackerLocationNode[]
): CyberWarfareState {
  const nowIso = new Date().toISOString();
  const locations =
    existingLocations && existingLocations.length > 0
      ? existingLocations.map((loc) => ({
          ...loc,
          compromised: false,
          compromisedBy: undefined,
          discoveredOnMap: loc.role === 'police',
        }))
      : createDefaultHackerLocations();

  return {
    version: 2,
    attackId: `atk-${Date.now()}`,
    startedAt: nowIso,
    hackerLocations: locations,
    systems: createFreshCyberSystems(Date.now()),
    policeLockoutUntil: 0,
    hackerLockoutUntil: 0,
    compromisedHackerAccountIds: [],
    activeIpBattle: null,
    activeHunt: null,
    presence: {},
    lastEventNotice: 'تم رصد هجوم إلكتروني متزامن على 6 أنظمة حيوية في المدينة.',
    updatedAt: nowIso,
  };
}

export function isSidePresent(
  presence: CyberPresenceMap | undefined,
  side: 'police' | 'hacker',
  nowMs = Date.now()
): boolean {
  const entry = presence?.[side];
  if (!entry || typeof entry.lastSeenAt !== 'number') return false;
  return nowMs - entry.lastSeenAt < CYBER_PRESENCE_TTL_MS;
}

export function areBothSidesPresent(
  state: CyberWarfareState,
  nowMs = Date.now()
): boolean {
  return (
    isSidePresent(state.presence, 'police', nowMs) &&
    isSidePresent(state.presence, 'hacker', nowMs)
  );
}

/**
 * Strict device isolation helper:
 * True ONLY when Police are logged into / operating a specific hacker-linked device (not police base).
 */
export function isSeizedHackerDevice(
  session: Pick<CyberTerminalSession, 'role' | 'locationId'>,
  state: CyberWarfareState
): boolean {
  if (session.role !== 'police') return false;
  const currentNode = state.hackerLocations.find(
    (l) => l.id === session.locationId
  );
  return Boolean(currentNode && currentNode.role !== 'police');
}

/**
 * Computes which map location nodes should be rendered for this session.
 * - Police on seized hacker device: ONLY that exact seized node (never other hackers).
 * - Police on police station: ONLY own station + targets that have been strictly revealed/compromised.
 * - Hacker: Hacker-team nodes + any discovered police node.
 * - Admin: All nodes.
 */
export function getVisibleLocationsForSession(
  state: CyberWarfareState,
  session: Pick<CyberTerminalSession, 'role' | 'locationId'>
): HackerLocationNode[] {
  const locs = state.hackerLocations ?? [];
  if (session.role === 'admin') return locs;

  if (isSeizedHackerDevice(session, state)) {
    const exact = locs.find((l) => l.id === session.locationId);
    return exact ? [exact] : [];
  }

  if (session.role === 'police') {
    return locs.filter(
      (l) =>
        l.id === session.locationId ||
        l.role === 'police' ||
        Boolean(l.compromised) ||
        Boolean(l.discoveredOnMap && (state.compromisedHackerAccountIds ?? []).includes(l.id))
    );
  }

  // Hacker sees their own team nodes + discovered police stations
  return locs.filter((l) => l.role !== 'police' || l.discoveredOnMap);
}

function clampCoord(val: number): number {
  return Math.round(Math.max(6, Math.min(94, val)) * 10) / 10;
}

/**
 * Deterministic search circle center around the real target coordinates.
 * Guarantees target lies strictly inside the rendered circle while hiding exact pin center
 * until the circle shrinks down below CIRCLE_REVEAL_THRESHOLD.
 */
export function computeObfuscatedCircleCenter(
  targetX: number,
  targetY: number,
  radiusPct: number,
  seed: number
): { cx: number; cy: number } {
  if (radiusPct <= CIRCLE_REVEAL_THRESHOLD) {
    return { cx: clampCoord(targetX), cy: clampCoord(targetY) };
  }
  const angle = ((seed % 360) * Math.PI) / 180;
  const offsetMag = radiusPct * 0.42;
  const cx = clampCoord(targetX + Math.cos(angle) * offsetMag);
  const cy = clampCoord(targetY + Math.sin(angle) * offsetMag);
  return { cx, cy };
}

export function pickNextRoundType(roundNumber: number): CircleRoundChallengeType {
  const types: CircleRoundChallengeType[] = [
    'pattern_lock',
    'checksum_pick',
    'signal_tune',
  ];
  return types[(Math.max(1, roundNumber) - 1) % types.length];
}

export function startCircleHunt(params: {
  state: CyberWarfareState;
  role: CyberRole;
  locationId: string;
  actorName: string;
  targetLocationId?: string;
  targetIp?: string;
  requireBothSides?: boolean;
  nowMs?: number;
}): {
  ok: boolean;
  reason?: string;
  nextState?: CyberWarfareState;
} {
  const nowMs = params.nowMs ?? Date.now();
  const { state } = params;

  if (params.role === 'police' && state.policeLockoutUntil > nowMs) {
    return {
      ok: false,
      reason: `طرفية الشرطة مقيدة مؤقتاً (${formatRemainingSeconds(
        state.policeLockoutUntil,
        nowMs
      )}). انتظر انتهاء المهلة.`,
    };
  }
  if (params.role === 'hacker' && state.hackerLockoutUntil > nowMs) {
    return {
      ok: false,
      reason: `طرفية الهكر مقيدة مؤقتاً (${formatRemainingSeconds(
        state.hackerLockoutUntil,
        nowMs
      )}). انتظر انتهاء المهلة.`,
    };
  }

  if (params.requireBothSides !== false && params.role !== 'admin') {
    const policeOn = isSidePresent(state.presence, 'police', nowMs);
    const hackerOn = isSidePresent(state.presence, 'hacker', nowMs);
    if (!policeOn || !hackerOn) {
      return {
        ok: false,
        reason: !hackerOn
          ? 'لا يمكن بدء مواجهة الدائرة: بانتظار دخول طرف الهكر إلى الطرفية أولاً.'
          : 'لا يمكن بدء مواجهة الدائرة: بانتظار دخول طرف الشرطة إلى الطرفية أولاً.',
      };
    }
  }

  const seizedDevice = isSeizedHackerDevice(
    { role: params.role, locationId: params.locationId },
    state
  );

  let target: HackerLocationNode | undefined;
  if (seizedDevice) {
    target = state.hackerLocations.find((l) => l.id === params.locationId);
  } else if (params.targetLocationId) {
    target = state.hackerLocations.find((l) => l.id === params.targetLocationId);
  } else if (params.targetIp) {
    target = state.hackerLocations.find(
      (l) => l.ip.toLowerCase() === params.targetIp!.trim().toLowerCase()
    );
  } else {
    target =
      state.hackerLocations.find(
        (l) => l.role !== 'police' && !l.compromised
      ) ?? state.hackerLocations.find((l) => l.role !== 'police');
  }

  if (!target || target.role === 'police') {
    return {
      ok: false,
      reason: 'لم يتم العثور على هدف هكر صالح لبدء دائرة البحث.',
    };
  }

  const seed = (nowMs % 89993) + 17;
  const { cx, cy } = computeObfuscatedCircleCenter(
    target.x,
    target.y,
    CIRCLE_START_RADIUS,
    seed
  );
  const nowIso = new Date(nowMs).toISOString();

  const activeHunt: CircleHuntState = {
    huntId: `ch-${nowMs}`,
    targetLocationId: target.id,
    targetIp: target.ip,
    targetName: target.hackerName,
    startedAt: nowIso,
    circleRadiusPct: CIRCLE_START_RADIUS,
    circleCenterX: cx,
    circleCenterY: cy,
    roundNumber: 1,
    roundType: pickNextRoundType(1),
    roundSeed: seed,
    roundStartedAt: nowMs,
    roundExpiresAt: nowMs + CIRCLE_ROUND_DURATION_MS,
    status: 'active_round',
    winner: null,
    lastRoundWinner: null,
    lastActionBy: params.actorName,
  };

  return {
    ok: true,
    nextState: {
      ...state,
      activeHunt,
      activeIpBattle: null,
      lastEventNotice: `بدأت مواجهة الدائرة ضد إشارة (${target.ip}) — الشرطة تضيق الدائرة والهكر يوسّعها!`,
      updatedAt: nowIso,
    },
  };
}

export function applyCircleRoundOutcome(params: {
  state: CyberWarfareState;
  roundWinner: 'police' | 'hacker';
  actorName: string;
  nowMs?: number;
}): {
  ok: boolean;
  nextState?: CyberWarfareState;
  finalOutcome?: 'revealed' | 'signal_lost';
} {
  const nowMs = params.nowMs ?? Date.now();
  const hunt = params.state.activeHunt;
  if (!hunt || hunt.status !== 'active_round') {
    return { ok: false };
  }

  const target = params.state.hackerLocations.find(
    (l) => l.id === hunt.targetLocationId
  );
  const targetX = target?.x ?? hunt.circleCenterX;
  const targetY = target?.y ?? hunt.circleCenterY;
  const nowIso = new Date(nowMs).toISOString();

  if (params.roundWinner === 'police') {
    const nextRadius = Math.max(
      CIRCLE_MIN_RADIUS,
      hunt.circleRadiusPct - CIRCLE_STEP_PCT
    );
    const revealed = nextRadius <= CIRCLE_REVEAL_THRESHOLD;
    const nextRound = hunt.roundNumber + 1;
    const nextSeed = ((nowMs % 99991) + nextRound * 73) % 99999;
    const { cx, cy } = computeObfuscatedCircleCenter(
      targetX,
      targetY,
      nextRadius,
      nextSeed
    );

    const updatedLocs = revealed
      ? params.state.hackerLocations.map((loc) =>
          loc.id === hunt.targetLocationId
            ? {
                ...loc,
                discoveredOnMap: true,
                compromised: true,
                compromisedBy: params.actorName,
              }
            : loc
        )
      : params.state.hackerLocations;

    const compromisedIds = revealed
      ? Array.from(
          new Set([
            ...(params.state.compromisedHackerAccountIds ?? []),
            hunt.targetLocationId,
          ])
        )
      : params.state.compromisedHackerAccountIds ?? [];

    const nextHunt: CircleHuntState = {
      ...hunt,
      circleRadiusPct: nextRadius,
      circleCenterX: cx,
      circleCenterY: cy,
      roundNumber: revealed ? hunt.roundNumber : nextRound,
      roundType: revealed ? hunt.roundType : pickNextRoundType(nextRound),
      roundSeed: nextSeed,
      roundStartedAt: revealed ? hunt.roundStartedAt : nowMs,
      roundExpiresAt: revealed
        ? hunt.roundExpiresAt
        : nowMs + CIRCLE_ROUND_DURATION_MS,
      status: revealed ? 'revealed' : 'active_round',
      winner: revealed ? 'police' : null,
      lastRoundWinner: 'police',
      lastActionBy: params.actorName,
    };

    return {
      ok: true,
      finalOutcome: revealed ? 'revealed' : undefined,
      nextState: {
        ...params.state,
        hackerLocations: updatedLocs,
        compromisedHackerAccountIds: compromisedIds,
        hackerLockoutUntil: revealed
          ? nowMs + CYBER_LOCKOUT_MS
          : params.state.hackerLockoutUntil,
        activeHunt: nextHunt,
        lastEventNotice: revealed
          ? `تم تضييق الدائرة وكشف موقع (${hunt.targetName})! حُظر الهكر لمدة 01:00 دقيقة.`
          : `فازت الشرطة بالجولة #${hunt.roundNumber}: تقلّصت دائرة البحث إلى ${nextRadius}%!`,
        updatedAt: nowIso,
      },
    };
  }

  // Hacker wins round -> expand circle radius
  const nextRadius = Math.min(
    CIRCLE_LOST_THRESHOLD,
    hunt.circleRadiusPct + CIRCLE_STEP_PCT
  );
  const signalLost = nextRadius >= CIRCLE_LOST_THRESHOLD;
  const nextRound = hunt.roundNumber + 1;
  const nextSeed = ((nowMs % 99991) + nextRound * 97) % 99999;
  const { cx, cy } = computeObfuscatedCircleCenter(
    targetX,
    targetY,
    nextRadius,
    nextSeed
  );

  const nextHunt: CircleHuntState = {
    ...hunt,
    circleRadiusPct: nextRadius,
    circleCenterX: cx,
    circleCenterY: cy,
    roundNumber: signalLost ? hunt.roundNumber : nextRound,
    roundType: signalLost ? hunt.roundType : pickNextRoundType(nextRound),
    roundSeed: nextSeed,
    roundStartedAt: signalLost ? hunt.roundStartedAt : nowMs,
    roundExpiresAt: signalLost
      ? hunt.roundExpiresAt
      : nowMs + CIRCLE_ROUND_DURATION_MS,
    status: signalLost ? 'signal_lost' : 'active_round',
    winner: signalLost ? 'hacker' : null,
    lastRoundWinner: 'hacker',
    lastActionBy: params.actorName,
  };

  return {
    ok: true,
    finalOutcome: signalLost ? 'signal_lost' : undefined,
    nextState: {
      ...params.state,
      policeLockoutUntil: signalLost
        ? nowMs + CYBER_LOCKOUT_MS
        : params.state.policeLockoutUntil,
      activeHunt: nextHunt,
      lastEventNotice: signalLost
        ? `توسّعت الدائرة وضاعت إشارة (${hunt.targetIp})! حُظرت أوامر الشرطة لمدة 01:00 دقيقة.`
        : `نجح الهكر في الجولة #${hunt.roundNumber}: اتسعت الدائرة وزاد التشويش إلى ${nextRadius}%!`,
      updatedAt: nowIso,
    },
  };
}

export function restoreSystemDirectly(params: {
  state: CyberWarfareState;
  systemId: CyberSystemId;
  actorName: string;
  nowMs?: number;
}): {
  ok: boolean;
  reason?: string;
  nextState?: CyberWarfareState;
  unlockPhonesTriggered?: boolean;
} {
  const nowMs = params.nowMs ?? Date.now();
  if (params.state.policeLockoutUntil > nowMs) {
    return {
      ok: false,
      reason: `أوامرك مقيدة مؤقتاً لمدة ${formatRemainingSeconds(
        params.state.policeLockoutUntil,
        nowMs
      )}`,
    };
  }
  const sys = params.state.systems[params.systemId];
  if (!sys) return { ok: false, reason: 'النظام غير موجود.' };
  if (sys.status === 'restored') {
    return { ok: false, reason: 'النظام مستعاد بالفعل.' };
  }

  const nowIso = new Date(nowMs).toISOString();
  const updatedSystems: Record<CyberSystemId, CyberSystemState> = {
    ...params.state.systems,
    [params.systemId]: {
      ...sys,
      decrypted: true,
      status: 'restored',
      restoredBy: params.actorName,
      restoredAt: nowIso,
    },
  };
  const phonesAndPowerRestored =
    updatedSystems['الهواتف'].status === 'restored' &&
    updatedSystems['الكهرباء'].status === 'restored';

  return {
    ok: true,
    unlockPhonesTriggered: phonesAndPowerRestored,
    nextState: {
      ...params.state,
      systems: updatedSystems,
      lastEventNotice: phonesAndPowerRestored
        ? `تم حل لغز ${params.systemId} وعادت الكهرباء والهواتف للعمل!`
        : `تم حل لغز واستعادة نظام ${params.systemId} بواسطة ${params.actorName}.`,
      updatedAt: nowIso,
    },
  };
}

export function sabotageSystemDirectly(params: {
  state: CyberWarfareState;
  systemId: CyberSystemId;
  actorName: string;
  nowMs?: number;
}): {
  ok: boolean;
  reason?: string;
  nextState?: CyberWarfareState;
} {
  const nowMs = params.nowMs ?? Date.now();
  if (params.state.hackerLockoutUntil > nowMs) {
    return {
      ok: false,
      reason: `أوامرك مقيدة مؤقتاً لمدة ${formatRemainingSeconds(
        params.state.hackerLockoutUntil,
        nowMs
      )}`,
    };
  }
  const sys = params.state.systems[params.systemId];
  if (!sys) return { ok: false, reason: 'النظام غير موجود.' };
  if (sys.status === 'compromised') {
    return { ok: false, reason: 'النظام مخترق ومُعطّل بالفعل.' };
  }

  const nowIso = new Date(nowMs).toISOString();
  return {
    ok: true,
    nextState: {
      ...params.state,
      systems: {
        ...params.state.systems,
        [params.systemId]: {
          ...sys,
          status: 'compromised',
          decrypted: false,
          restoredBy: undefined,
          restoredAt: undefined,
        },
      },
      lastEventNotice: `أعاد الهكر ${params.actorName} تعطيل وتشفير نظام ${params.systemId}!`,
      updatedAt: nowIso,
    },
  };
}

export interface ArabicCommandExecutionResult {
  handled: boolean;
  outputLines: {
    type: 'info' | 'success' | 'warning' | 'error' | 'code';
    text: string;
  }[];
  nextState?: CyberWarfareState;
  stateChanged: boolean;
  openedBattleLocationId?: string;
  unlockPhonesTriggered?: boolean;
  chatBroadcast?: { text: string; hijackedFromId?: string };
}

function normalizeArabicPunctuation(raw: string): string {
  return raw
    .trim()
    .replace(/[“”«»]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[（]/g, '(')
    .replace(/[）]/g, ')')
    .replace(/[،]/g, ',');
}

function extractArgs(argChunk: string): string[] {
  const trimmed = argChunk.trim();
  if (!trimmed) return [];
  const results: string[] = [];
  let current = '';
  let quoteChar: '"' | "'" | null = null;

  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if ((ch === '"' || ch === "'") && (!quoteChar || quoteChar === ch)) {
      quoteChar = quoteChar ? null : ch;
      continue;
    }
    if (ch === ',' && !quoteChar) {
      if (current.trim()) results.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }
  if (current.trim()) results.push(current.trim());
  return results;
}

function parseSystemIdInput(raw: string): CyberSystemId | null {
  const cleaned = raw.trim().replace(/["']/g, '').replace(/\s+/g, '_');
  const direct = CYBER_SYSTEM_ORDER.find(
    (id) =>
      id === cleaned ||
      id.replace(/_/g, ' ') === raw.trim().replace(/["']/g, '') ||
      id.toLowerCase() === cleaned.toLowerCase()
  );
  if (direct) return direct;

  if (cleaned.includes('شرط')) return 'MDT_الشرطة';
  if (cleaned.includes('عدل') || cleaned.includes('قضا')) return 'MDT_العدل';
  if (cleaned.includes('صح') || cleaned.includes('اسعاف')) return 'MDT_الصحة';
  if (cleaned.includes('هاتف') || cleaned.includes('جوال')) return 'الهواتف';
  if (cleaned.includes('كهرب') || cleaned.includes('طاق')) return 'الكهرباء';
  if (cleaned.includes('راديو') || cleaned.includes('لاسلك')) return 'الراديو';
  return null;
}

function evaluateArabicCondition(
  condRaw: string,
  state: CyberWarfareState,
  role: CyberRole,
  nowMs: number
): { ok: boolean; error?: string } {
  const cond = normalizeArabicPunctuation(condRaw);
  const policeLocked = state.policeLockoutUntil > nowMs;
  const hackerLocked = state.hackerLockoutUntil > nowMs;
  const myLocked =
    role === 'police' ? policeLocked : role === 'hacker' ? hackerLocked : false;

  if (cond === 'القفل_انتهى' || cond === 'لا_يوجد_قفل' || cond === 'غير_مقيد') {
    return { ok: !myLocked };
  }
  if (cond === 'في_قفل' || cond === 'مقيد') {
    return { ok: myLocked };
  }
  if (cond === 'الطرفان_متصلان' || cond === 'كلا_الطرفين_متصل') {
    return { ok: areBothSidesPresent(state, nowMs) };
  }
  if (cond === 'الكل_مستعاد') {
    return {
      ok: CYBER_SYSTEM_ORDER.every(
        (id) => state.systems[id].status === 'restored'
      ),
    };
  }
  if (cond.startsWith('النظام_مفكوك(') || cond.startsWith('مفكوك(')) {
    const inner = cond.slice(cond.indexOf('(') + 1, cond.lastIndexOf(')'));
    const sysId = parseSystemIdInput(inner);
    if (!sysId) return { ok: false, error: `اسم نظام غير معروف: ${inner}` };
    return { ok: state.systems[sysId].decrypted };
  }
  if (cond.startsWith('النظام_مستعاد(') || cond.startsWith('مستعاد(')) {
    const inner = cond.slice(cond.indexOf('(') + 1, cond.lastIndexOf(')'));
    const sysId = parseSystemIdInput(inner);
    if (!sysId) return { ok: false, error: `اسم نظام غير معروف: ${inner}` };
    return { ok: state.systems[sysId].status === 'restored' };
  }
  if (cond.startsWith('الموقع_مكشوف(') || cond.startsWith('ايبي_مكشوف(')) {
    const inner = cond
      .slice(cond.indexOf('(') + 1, cond.lastIndexOf(')'))
      .replace(/["']/g, '')
      .trim();
    const loc = state.hackerLocations.find(
      (l) => l.ip === inner || l.hackerName.includes(inner)
    );
    return { ok: Boolean(loc?.compromised) };
  }
  if (cond === 'ايبي_مكشوف') {
    return {
      ok: state.hackerLocations.some(
        (l) => l.role !== 'police' && l.compromised
      ),
    };
  }
  if (cond.includes('عدد_المستعادة')) {
    const restoredCount = CYBER_SYSTEM_ORDER.filter(
      (id) => state.systems[id].status === 'restored'
    ).length;
    const m = cond.match(/عدد_المستعادة\s*(>=|<=|==|>|<)\s*(\d+)/);
    if (m) {
      const op = m[1];
      const num = Number(m[2]);
      if (op === '>=') return { ok: restoredCount >= num };
      if (op === '<=') return { ok: restoredCount <= num };
      if (op === '==') return { ok: restoredCount === num };
      if (op === '>') return { ok: restoredCount > num };
      if (op === '<') return { ok: restoredCount < num };
    }
  }
  if (cond.startsWith('الدور')) {
    const eq = cond.match(/الدور\s*==\s*["']?([^"']+)["']?/);
    if (eq) {
      const target = eq[1].trim();
      const mapRole =
        target === 'الشرطة'
          ? 'police'
          : target === 'الهاكر' || target === 'هكر'
            ? 'hacker'
            : target === 'الادمن' || target === 'الأدمن'
              ? 'admin'
              : target;
      return { ok: role === mapRole };
    }
  }

  return {
    ok: false,
    error: `شرط غير مفهوم: "${condRaw}". جرب: القفل_انتهى أو الطرفان_متصلان أو مفكوك("MDT_الشرطة")`,
  };
}

export function formatRemainingSeconds(
  untilMs: number,
  nowMs = Date.now()
): string {
  const diff = Math.max(0, Math.ceil((untilMs - nowMs) / 1000));
  const mins = Math.floor(diff / 60);
  const secs = diff % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function executeArabicCyberCommand(params: {
  rawCommand: string;
  state: CyberWarfareState;
  role: CyberRole;
  locationId?: string;
  actorName: string;
  nowMs?: number;
}): ArabicCommandExecutionResult {
  const nowMs = params.nowMs ?? Date.now();
  const normalized = normalizeArabicPunctuation(params.rawCommand);

  if (!normalized) {
    return { handled: false, outputLines: [], stateChanged: false };
  }

  // Sequential statements separated by ; or newline
  if (normalized.includes('\n') || normalized.includes(';')) {
    const parts = normalized
      .split(/[;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length > 1) {
      let runningState = params.state;
      const combinedOutput: ArabicCommandExecutionResult['outputLines'] = [];
      let changed = false;
      let openedBattleLocationId: string | undefined;
      let unlockPhonesTriggered = false;
      let chatBroadcast: ArabicCommandExecutionResult['chatBroadcast'];

      for (const part of parts) {
        const res = executeArabicCyberCommand({
          rawCommand: part,
          state: runningState,
          role: params.role,
          locationId: params.locationId,
          actorName: params.actorName,
          nowMs,
        });
        combinedOutput.push(...res.outputLines);
        if (res.nextState) runningState = res.nextState;
        if (res.stateChanged) changed = true;
        if (res.openedBattleLocationId) {
          openedBattleLocationId = res.openedBattleLocationId;
        }
        if (res.unlockPhonesTriggered) unlockPhonesTriggered = true;
        if (res.chatBroadcast) chatBroadcast = res.chatBroadcast;
      }

      return {
        handled: true,
        outputLines: combinedOutput,
        nextState: changed ? runningState : undefined,
        stateChanged: changed,
        openedBattleLocationId,
        unlockPhonesTriggered,
        chatBroadcast,
      };
    }
  }

  // Conditional: اذا_كان <شرط> نفذ <أمر> [والا نفذ <بديل>]
  if (normalized.startsWith('اذا_كان ') || normalized.startsWith('إذا_كان ')) {
    const body = normalized.replace(/^(اذا_كان|إذا_كان)\s+/, '');
    const execIdx = body.indexOf(' نفذ ');
    const thenIdx = execIdx >= 0 ? execIdx : body.indexOf(' ثم ');
    if (thenIdx === -1) {
      return {
        handled: true,
        stateChanged: false,
        outputLines: [
          {
            type: 'error',
            text: 'صيغة الشرط غير مكتملة. اكتب: اذا_كان <الشرط> نفذ <الأمر>',
          },
        ],
      };
    }
    const condExpr = body.slice(0, thenIdx).trim();
    const restAfterExec = body.slice(thenIdx + 5).trim();
    const elseSplit = restAfterExec.split(/\s+والا\s+نفذ\s+|\s+وإلا\s+نفذ\s+/);
    const thenCmd = elseSplit[0]?.trim() ?? '';
    const elseCmd = elseSplit[1]?.trim() ?? '';

    const evalRes = evaluateArabicCondition(
      condExpr,
      params.state,
      params.role,
      nowMs
    );
    if (evalRes.error) {
      return {
        handled: true,
        stateChanged: false,
        outputLines: [{ type: 'error', text: evalRes.error }],
      };
    }

    if (evalRes.ok) {
      const innerRes = executeArabicCyberCommand({
        rawCommand: thenCmd,
        state: params.state,
        role: params.role,
        locationId: params.locationId,
        actorName: params.actorName,
        nowMs,
      });
      return {
        ...innerRes,
        outputLines: [
          { type: 'info', text: `[شرط متحقق: ${condExpr}] ← تنفيذ: ${thenCmd}` },
          ...innerRes.outputLines,
        ],
      };
    }

    if (elseCmd) {
      const elseRes = executeArabicCyberCommand({
        rawCommand: elseCmd,
        state: params.state,
        role: params.role,
        locationId: params.locationId,
        actorName: params.actorName,
        nowMs,
      });
      return {
        ...elseRes,
        outputLines: [
          { type: 'warning', text: `[الشرط غير متحقق: ${condExpr}] ← بديل: ${elseCmd}` },
          ...elseRes.outputLines,
        ],
      };
    }

    return {
      handled: true,
      stateChanged: false,
      outputLines: [
        { type: 'warning', text: `[الشرط غير متحقق: ${condExpr}] — لم يتم تنفيذ الأمر.` },
      ],
    };
  }

  const fnMatch = normalized.match(/^([^\s(]+)(?:\((.*)\)|\s+(.+))?$/);
  const cmdName = (fnMatch?.[1] ?? normalized).trim();
  const rawArgsStr = (fnMatch?.[2] ?? fnMatch?.[3] ?? '').trim();
  const args = extractArgs(rawArgsStr);

  const isPoliceLocked =
    params.role === 'police' && params.state.policeLockoutUntil > nowMs;
  const isHackerLocked =
    params.role === 'hacker' && params.state.hackerLockoutUntil > nowMs;

  const lockoutRemaining = isPoliceLocked
    ? formatRemainingSeconds(params.state.policeLockoutUntil, nowMs)
    : isHackerLocked
      ? formatRemainingSeconds(params.state.hackerLockoutUntil, nowMs)
      : null;

  const seizedDevice = params.locationId
    ? isSeizedHackerDevice(
        { role: params.role, locationId: params.locationId },
        params.state
      )
    : false;

  // 1) مساعدة
  if (cmdName === 'مساعدة' || cmdName === 'اوامر' || cmdName === 'الأوامر') {
    return {
      handled: true,
      stateChanged: false,
      outputLines: [
        { type: 'code', text: '--- الأوامر المبسطة السريعة ---' },
        { type: 'info', text: '• افحص_النظام — عرض حالة الأنظمة الـ 6 المستقلة' },
        { type: 'info', text: '• فحص_سجل — قراءة الأدلة وحالة الجهاز الحالي' },
        { type: 'info', text: '• بحث_ايبي("...") — بدء مواجهة الدائرة على هدف (يتطلب وجود الشرطة والهكر)' },
        { type: 'info', text: '• فك_تشفير("المفتاح") — فك تشفير أحد الأنظمة' },
        { type: 'info', text: '• استعادة("MDT_الشرطة") — تشغيل النظام بعد فك تشفيره' },
        { type: 'info', text: '• اذا_كان القفل_انتهى نفذ استعادة("الكهرباء") — تنفيذ شرطي' },
        ...(params.role === 'hacker' || params.role === 'admin'
          ? [
              {
                type: 'warning' as const,
                text: '• تعطيل("الهواتف") — إعادة اختراق نظام مستعاد',
              },
            ]
          : []),
      ],
    };
  }

  // 2) افحص_النظام
  if (cmdName === 'افحص_النظام') {
    const restoredCount = CYBER_SYSTEM_ORDER.filter(
      (id) => params.state.systems[id].status === 'restored'
    ).length;
    const lines: ArabicCommandExecutionResult['outputLines'] = [
      {
        type: 'code',
        text: `=== تقرير الأنظمة الـ 6 المستقلة (${restoredCount}/6 مستعاد) ===`,
      },
    ];
    for (const sysId of CYBER_SYSTEM_ORDER) {
      const sys = params.state.systems[sysId];
      const stateWord =
        sys.status === 'restored' ? 'مستعاد [ONLINE]' : 'مخترق [OFFLINE]';
      const lockWord = sys.decrypted
        ? 'مفكوك'
        : `مشفر (${sys.cipherDisplay})`;
      lines.push({
        type:
          sys.status === 'restored'
            ? 'success'
            : sys.decrypted
              ? 'warning'
              : 'error',
        text: `• ${sys.id}: ${stateWord} | ${lockWord}`,
      });
    }
    if (lockoutRemaining) {
      lines.push({
        type: 'error',
        text: `[تقييد مؤقت] متبقٍ ${lockoutRemaining} لرفع الحظر عن أوامرك الهجومية/التتبع.`,
      });
    }
    return { handled: true, stateChanged: false, outputLines: lines };
  }

  // 3) فحص_سجل — Strictly isolated when Police access a specific hacker device!
  if (cmdName === 'فحص_سجل') {
    const lines: ArabicCommandExecutionResult['outputLines'] = [
      { type: 'code', text: '=== السجل الأمني وأدلة التشفير ===' },
    ];

    if (seizedDevice && params.locationId) {
      const ownNode = params.state.hackerLocations.find(
        (l) => l.id === params.locationId
      );
      if (ownNode) {
        lines.push({
          type: 'warning',
          text: `• [جهاز مستهدف معزول] ${ownNode.hackerName} — IP: ${ownNode.ip} — (${ownNode.x}%, ${ownNode.y}%)`,
        });
        lines.push({
          type: 'info',
          text: `↳ ملاحظة الجهاز: ${ownNode.raidNote || 'لا توجد ملاحظات إضافية.'}`,
        });
      }
      lines.push({
        type: 'info',
        text: 'ملاحظة أمنية: هذا الجهاز معزول — لا يكشف مواقع أو عناوين أجهزة هكر أخرى.',
      });
    } else if (params.role === 'police') {
      const visibleLocs = getVisibleLocationsForSession(params.state, {
        role: params.role,
        locationId: params.locationId ?? '',
      });
      lines.push({
        type: 'info',
        text: `العقد المرئية الحالية (${visibleLocs.length}):`,
      });
      visibleLocs.forEach((loc) => {
        lines.push({
          type: loc.compromised ? 'success' : 'info',
          text: `• [${loc.role === 'police' ? 'محطة الشرطة' : 'هدف مكشوف'}] ${loc.hackerName} — IP: ${loc.ip}`,
        });
      });
      const hiddenCount = params.state.hackerLocations.filter(
        (l) => l.role !== 'police' && !l.compromised
      ).length;
      if (hiddenCount > 0) {
        lines.push({
          type: 'warning',
          text: `• توجد ${hiddenCount} إشارة/وكر مخفي على الخريطة — استخدم تبويب "المواجهة" لتضييق الدائرة وكشف الموقع بدقة.`,
        });
      }
    } else {
      // Hacker or Admin sees team nodes
      const teamLocs = getVisibleLocationsForSession(params.state, {
        role: params.role,
        locationId: params.locationId ?? '',
      });
      lines.push({
        type: 'info',
        text: `معرف الهجوم: ${params.state.attackId} | العقد المتاحة (${teamLocs.length}):`,
      });
      teamLocs.forEach((loc) => {
        lines.push({
          type: loc.compromised ? 'error' : 'warning',
          text: `• [${loc.role === 'police' ? 'جهاز أمني' : 'عقدة هكر'}] ${loc.hackerName} — IP: ${loc.ip}${
            loc.compromised ? ' (مكشوف/مسيطر عليه)' : ''
          }`,
        });
      });
    }

    lines.push({ type: 'code', text: '--- أدلة فك تشفير الأنظمة الـ 6 ---' });
    for (const sysId of CYBER_SYSTEM_ORDER) {
      const sys = params.state.systems[sysId];
      if (sys.status === 'restored') {
        lines.push({ type: 'success', text: `✓ ${sys.id}: تمت الاستعادة.` });
      } else if (sys.decrypted) {
        lines.push({
          type: 'success',
          text: `✓ ${sys.id}: مفكوك! نفذ: استعادة("${sys.id}")`,
        });
      } else {
        lines.push({
          type: 'info',
          text: `↳ ${sys.id} [${sys.clueTitle}]: ${sys.clueHint}`,
        });
      }
    }
    return { handled: true, stateChanged: false, outputLines: lines };
  }

  const blockedWhenLocked = new Set([
    'بحث_ايبي',
    'تتبع_ايبي',
    'فك_تشفير',
    'استعادة',
    'تعطيل',
    'اختراق',
    'تشويش',
  ]);
  if (lockoutRemaining && blockedWhenLocked.has(cmdName)) {
    return {
      handled: true,
      stateChanged: false,
      outputLines: [
        {
          type: 'error',
          text: `تم إيقاف هذا الأمر مؤقتاً! تبقّى ${lockoutRemaining} على انتهاء عقوبة خسارة المواجهة.`,
        },
      ],
    };
  }

  // 4) بحث_ايبي("...") -> Starts Circle Hunt with Dual Presence check
  if (cmdName === 'بحث_ايبي' || cmdName === 'تتبع_ايبي') {
    const targetIp = (args[0] ?? '').trim();
    const res = startCircleHunt({
      state: params.state,
      role: params.role,
      locationId: params.locationId ?? '',
      actorName: params.actorName,
      targetIp: targetIp || undefined,
      requireBothSides: true,
      nowMs,
    });

    if (!res.ok || !res.nextState) {
      return {
        handled: true,
        stateChanged: false,
        outputLines: [
          {
            type: 'error',
            text: res.reason ?? 'تعذر بدء مواجهة الدائرة.',
          },
        ],
      };
    }

    const hunt = res.nextState.activeHunt!;
    return {
      handled: true,
      stateChanged: true,
      nextState: res.nextState,
      openedBattleLocationId: hunt.targetLocationId,
      outputLines: [
        {
          type: 'success',
          text: `✓ تم رصد دائرة بحث بقطر ${hunt.circleRadiusPct}% لإشارة (${hunt.targetIp})!`,
        },
        {
          type: 'warning',
          text: 'انتقل الآن لتبويب "المواجهة" لخوض جولات المهاجم والمدافع لتضييق أو توسيع الدائرة!',
        },
      ],
    };
  }

  // 5) فك_تشفير("...")
  if (cmdName === 'فك_تشفير') {
    if (args.length === 0) {
      return {
        handled: true,
        stateChanged: false,
        outputLines: [
          {
            type: 'error',
            text: 'أدخل مفتاح التشفير، مثال: فك_تشفير("POL-409") — أو حل اللغز مباشرة من تبويب الأنظمة.',
          },
        ],
      };
    }

    let matchedSysId: CyberSystemId | null = null;
    const rawFirst = args[0].trim();
    const rawSecond = args[1]?.trim();

    if (rawSecond) {
      const targetSys = parseSystemIdInput(rawFirst);
      if (
        targetSys &&
        params.state.systems[targetSys].decryptKey.toUpperCase() ===
          rawSecond.toUpperCase()
      ) {
        matchedSysId = targetSys;
      }
    } else {
      const upperKey = rawFirst.toUpperCase();
      matchedSysId =
        CYBER_SYSTEM_ORDER.find(
          (id) => params.state.systems[id].decryptKey.toUpperCase() === upperKey
        ) ?? null;
    }

    if (!matchedSysId) {
      return {
        handled: true,
        stateChanged: false,
        outputLines: [
          {
            type: 'error',
            text: `مفتاح التشفير "${rawSecond ?? rawFirst}" غير صحيح. تحقق من الأدلة في فحص_سجل.`,
          },
        ],
      };
    }

    const sys = params.state.systems[matchedSysId];
    if (sys.decrypted) {
      return {
        handled: true,
        stateChanged: false,
        outputLines: [
          {
            type: 'info',
            text: `النظام ${sys.id} مفكوك مسبقاً. نفذ: استعادة("${sys.id}")`,
          },
        ],
      };
    }

    const nowIso = new Date(nowMs).toISOString();
    const nextState: CyberWarfareState = {
      ...params.state,
      systems: {
        ...params.state.systems,
        [matchedSysId]: {
          ...sys,
          decrypted: true,
        },
      },
      lastEventNotice: `تم فك تشفير ${sys.id} بنجاح بواسطة ${params.actorName}.`,
      updatedAt: nowIso,
    };

    return {
      handled: true,
      stateChanged: true,
      nextState,
      outputLines: [
        {
          type: 'success',
          text: `تم فك تشفير [${sys.id}] بنجاح! نفذ الآن: استعادة("${sys.id}")`,
        },
      ],
    };
  }

  // 6) استعادة("<النظام>")
  if (cmdName === 'استعادة') {
    const rawTarget = args[0] ?? '';
    const sysId = parseSystemIdInput(rawTarget);
    if (!sysId) {
      return {
        handled: true,
        stateChanged: false,
        outputLines: [
          {
            type: 'error',
            text: `اسم النظام غير معروف "${rawTarget}". الأنظمة المتاحة: ${CYBER_SYSTEM_ORDER.join(' ، ')}`,
          },
        ],
      };
    }

    const sys = params.state.systems[sysId];
    if (sys.status === 'restored') {
      return {
        handled: true,
        stateChanged: false,
        outputLines: [{ type: 'info', text: `النظام "${sysId}" مستعاد بالفعل.` }],
      };
    }
    if (!sys.decrypted) {
      return {
        handled: true,
        stateChanged: false,
        outputLines: [
          {
            type: 'warning',
            text: `النظام "${sysId}" ما زال مشفراً! حل لغزه من تبويب الأنظمة أو نفذ فك_تشفير أولاً.`,
          },
        ],
      };
    }

    const res = restoreSystemDirectly({
      state: params.state,
      systemId: sysId,
      actorName: params.actorName,
      nowMs,
    });

    if (!res.ok || !res.nextState) {
      return {
        handled: true,
        stateChanged: false,
        outputLines: [{ type: 'error', text: res.reason ?? 'تعذرت الاستعادة.' }],
      };
    }

    return {
      handled: true,
      stateChanged: true,
      nextState: res.nextState,
      unlockPhonesTriggered: res.unlockPhonesTriggered,
      outputLines: [
        {
          type: 'success',
          text: `✓ تم تشغيل واستعادة [${sys.label}] بنجاح تام!`,
        },
        ...(res.unlockPhonesTriggered
          ? [
              {
                type: 'success' as const,
                text: 'عادت الكهرباء وشبكة الهواتف — تم فك شاشة التهكير عن هواتف المواطنين!',
              },
            ]
          : []),
      ],
    };
  }

  // 7) تعطيل / اختراق / تشويش
  if (cmdName === 'تعطيل' || cmdName === 'اختراق' || cmdName === 'تشويش') {
    if (params.role === 'police') {
      return {
        handled: true,
        stateChanged: false,
        outputLines: [
          {
            type: 'error',
            text: 'أوامر التعطيل والاختراق مخصصة لوكر الهكر فقط.',
          },
        ],
      };
    }
    const rawTarget = args[0] ?? '';
    const sysId = parseSystemIdInput(rawTarget);
    if (!sysId) {
      return {
        handled: true,
        stateChanged: false,
        outputLines: [
          {
            type: 'error',
            text: `حدد النظام المستهدف: تعطيل("${CYBER_SYSTEM_ORDER.join('" أو "')}")`,
          },
        ],
      };
    }

    const res = sabotageSystemDirectly({
      state: params.state,
      systemId: sysId,
      actorName: params.actorName,
      nowMs,
    });

    if (!res.ok || !res.nextState) {
      return {
        handled: true,
        stateChanged: false,
        outputLines: [{ type: 'error', text: res.reason ?? 'تعذر التعطيل.' }],
      };
    }

    return {
      handled: true,
      stateChanged: true,
      nextState: res.nextState,
      outputLines: [
        {
          type: 'warning',
          text: `⚡ تم إعادة تعطيل وتشفير [${params.state.systems[sysId].label}] بنجاح!`,
        },
      ],
    };
  }

  return {
    handled: true,
    stateChanged: false,
    outputLines: [
      {
        type: 'error',
        text: `أمر غير معروف: "${cmdName}". اكتب مساعدة أو استخدم أزرار الألغاز الجاهزة.`,
      },
    ],
  };
}

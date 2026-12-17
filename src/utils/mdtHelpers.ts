import {
  Citizen,
  CitizenStatus,
  CriminalRecord,
  Department,
  HealthOfficer,
  HealthRank,
  OfficerDutyStatus,
  OfficerSpecialty,
  PoliceOfficer,
  PoliceRank,
  Warrant,
  ALL_SPECIALTIES,
  ALL_HEALTH_SPECIALTIES,
} from '../types/mdt';

export function generateId(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Generates a guaranteed unique 6-digit national ID string (100000 - 999999)
 */
export function generateUniqueNationalId(existingCitizens: Citizen[]): string {
  const existingSet = new Set(existingCitizens.map((c) => c.nationalId));
  let attempt = 0;
  while (attempt < 5000) {
    const num = Math.floor(100000 + Math.random() * 900000).toString();
    if (!existingSet.has(num)) {
      return num;
    }
    attempt++;
  }
  for (let n = 100000; n <= 999999; n++) {
    const str = n.toString();
    if (!existingSet.has(str)) return str;
  }
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Generates a distinct, readable 6-digit personal password for a citizen
 */
export function generateCitizenPassword(): string {
  const weak = new Set(['123456', '654321', '111111', '000000', '123123']);
  for (let i = 0; i < 50; i++) {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    if (!weak.has(code) && new Set(code.split('')).size > 2) {
      return code;
    }
  }
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export function computeCitizenGeneralStatus(
  citizenId: string,
  warrants: Warrant[],
  records: CriminalRecord[]
): CitizenStatus {
  const activeWarrants = warrants.filter((w) => w.citizenId === citizenId && w.status === 'نشط');
  if (activeWarrants.some((w) => w.requestingAgency === 'مطلوب للقضاء')) {
    return 'مطلوب للقضاء';
  }
  if (activeWarrants.some((w) => w.requestingAgency === 'مطلوب للشرطة')) {
    return 'مطلوب للشرطة';
  }
  const activeVerdicts = records.filter(
    (r) => r.citizenId === citizenId && r.type === 'verdict' && r.status === 'سارية'
  );
  if (activeVerdicts.length > 0) {
    return 'محكوم';
  }
  return 'سليم';
}

export function formatDateTime(iso: string): string {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    return new Intl.DateTimeFormat('ar-SA-u-nu-latn', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  } catch {
    return iso;
  }
}

export function formatTimeOnly(iso: string): string {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    return new Intl.DateTimeFormat('ar-SA-u-nu-latn', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  } catch {
    return '';
  }
}

export function formatCurrency(amount: number): string {
  return `$${Number(amount || 0).toLocaleString('en-US')}`;
}

export function getCitizenFullName(citizen?: Citizen | null): string {
  if (!citizen) return 'مواطن غير معروف';
  return `${citizen.firstName} ${citizen.secondName}`.trim();
}

export function isCitizenCurrentlyJailed(
  citizen?: Citizen | null,
  nowMs: number = Date.now()
): boolean {
  if (!citizen || !citizen.isJailed) return false;
  if (citizen.jailEndsAt && citizen.jailEndsAt.trim()) {
    const endMs = Date.parse(citizen.jailEndsAt);
    if (Number.isFinite(endMs) && nowMs >= endMs) {
      return false;
    }
  }
  return true;
}

export function formatRemainingJailCountdown(jailEndsAt?: string, nowMs: number = Date.now()): string {
  if (!jailEndsAt || !jailEndsAt.trim()) return 'مفتوح حتى الإفراج';
  const endMs = Date.parse(jailEndsAt);
  if (!Number.isFinite(endMs)) return 'مفتوح حتى الإفراج';
  const diffSec = Math.max(0, Math.floor((endMs - nowMs) / 1000));
  const hrs = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  return `${pad(mins)}:${pad(secs)}`;
}

export function formatCitizenDataForCopy(citizen: Citizen, cityName?: string): string {
  const fullName = getCitizenFullName(citizen);
  const jailed = isCitizenCurrentlyJailed(citizen);
  const jailText = jailed
    ? `مسجون (${citizen.jailReason?.trim() || 'بدون سبب محدد'}${
        citizen.jailDurationMinutes && citizen.jailDurationMinutes > 0
          ? ` — ${citizen.jailDurationMinutes} دقيقة`
          : ' — مفتوح حتى الإفراج'
      })`
    : 'غير مسجون';
  return [
    `بطاقة بيانات المواطن${cityName ? ` — ${cityName}` : ''}`,
    '────────────────────────',
    `الاسم الكامل: ${fullName}`,
    `الرقم الوطني: ${citizen.nationalId}`,
    `كلمة السر الموحدة: ${citizen.password?.trim() || 'غير محددة'}`,
    `رمز قفل الهاتف (PIN): ${citizen.phonePin?.trim() || 'غير مُعيّن'}`,
    `العمر: ${citizen.age} سنة`,
    `المحافظة: ${citizen.province}`,
    `الوظيفة: ${citizen.jobTitle?.trim() || 'مواطن / بدون وظيفة'}`,
    `الحالة العامة: ${citizen.generalStatus}`,
    `الرصيد البنكي: ${formatCurrency(citizen.balance ?? 0)}`,
    `حالة السجن: ${jailText}`,
  ].join('\n');
}

export function getConversationId(idA: string, idB: string): string {
  return [idA, idB].sort().join('__');
}

function escapeCsvCell(val: string | number | boolean): string {
  const str = String(val ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportRosterToCSV(
  roster: PoliceOfficer[],
  citizens: Citizen[],
  ranks: PoliceRank[],
  departments: Department[]
): string {
  const headers = [
    'Name',
    'NationalID',
    'Status',
    'Rank',
    'Position',
    'Department',
    'Unit',
    'Points',
    'Specialties',
    'Warning 1',
    'Warning 2',
    'Warning 3',
    'Comments',
  ];

  const rows = roster.map((officer) => {
    const citizen = citizens.find((c) => c.id === officer.citizenId);
    const rank = ranks.find((r) => r.id === officer.rankId);
    const dept = departments.find((d) => d.id === officer.departmentId);
    return [
      getCitizenFullName(citizen),
      citizen?.nationalId ?? '',
      officer.status,
      rank?.name ?? '',
      officer.position ?? '',
      dept?.code ?? '',
      officer.unit,
      officer.points,
      officer.specialties.join(' | '),
      officer.warnings.w1 ? 'Yes' : 'No',
      officer.warnings.w2 ? 'Yes' : 'No',
      officer.warnings.w3 ? 'Yes' : 'No',
      officer.comments ?? '',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return '\uFEFF' + [headers.join(','), ...rows].join('\n');
}

export function exportHealthRosterToCSV(
  roster: HealthOfficer[],
  citizens: Citizen[],
  ranks: HealthRank[],
  departments: Department[]
): string {
  const headers = [
    'Name',
    'NationalID',
    'Status',
    'Rank',
    'Position',
    'Department',
    'MedicalUnit',
    'Points',
    'Specialties',
    'Warning 1',
    'Warning 2',
    'Warning 3',
    'Comments',
  ];

  const rows = roster.map((officer) => {
    const citizen = citizens.find((c) => c.id === officer.citizenId);
    const rank = ranks.find((r) => r.id === officer.rankId);
    const dept = departments.find((d) => d.id === officer.departmentId);
    return [
      getCitizenFullName(citizen),
      citizen?.nationalId ?? '',
      officer.status,
      rank?.name ?? '',
      officer.position ?? '',
      dept?.code ?? '',
      officer.unit,
      officer.points,
      officer.specialties.join(' | '),
      officer.warnings.w1 ? 'Yes' : 'No',
      officer.warnings.w2 ? 'Yes' : 'No',
      officer.warnings.w3 ? 'Yes' : 'No',
      officer.comments ?? '',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return '\uFEFF' + [headers.join(','), ...rows].join('\n');
}

export function parseCsvLines(csvText: string): string[][] {
  const cleaned = csvText.replace(/^\uFEFF/, '').trim();
  if (!cleaned) return [];

  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i++) {
    const char = cleaned[i];
    const nextChar = cleaned[i + 1];

    if (inQuotes) {
      if (char === '"' && nextChar === '"') {
        currentCell += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentCell += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        currentRow.push(currentCell.trim());
        currentCell = '';
      } else if (char === '\r' && nextChar === '\n') {
        currentRow.push(currentCell.trim());
        rows.push(currentRow);
        currentRow = [];
        currentCell = '';
        i++;
      } else if (char === '\n' || char === '\r') {
        currentRow.push(currentCell.trim());
        rows.push(currentRow);
        currentRow = [];
        currentCell = '';
      } else {
        currentCell += char;
      }
    }
  }
  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell.trim());
    rows.push(currentRow);
  }
  return rows;
}

export function parseDutyStatus(raw: string): OfficerDutyStatus {
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'available' || normalized === 'متاح') return 'Available';
  if (normalized === 'busy' || normalized === 'مشغول') return 'Busy';
  if (normalized === 'off duty' || normalized === 'خارج الخدمة') return 'Off Duty';
  if (normalized === 'exception' || normalized === 'إجازة' || normalized === 'استثناء') return 'Exception';
  return 'Available';
}

export function parseSpecialties(raw: string): OfficerSpecialty[] {
  if (!raw) return [];
  const lower = raw.toLowerCase();
  return ALL_SPECIALTIES.filter((sp) => lower.includes(sp.toLowerCase()));
}

export function parseHealthSpecialties(raw: string): string[] {
  if (!raw) return [];
  const lower = raw.toLowerCase();
  return ALL_HEALTH_SPECIALTIES.filter((sp) => lower.includes(sp.toLowerCase()));
}

export function parseBooleanFlag(raw: string): boolean {
  const v = (raw || '').trim().toLowerCase();
  return v === 'yes' || v === 'true' || v === '1' || v === 'نعم' || v === '✓';
}

export function buildWelcomeCredentialsMessage(
  username: string,
  password: string,
  agencyLabel = 'ال MDT الحكومي'
): string {
  return `اهلا بك في نظام ${agencyLabel}

الرقم الوطني (اسم المستخدم) : ${username}
كلمة السر الموحدة : ${password}

ملاحظة : هذه البيانات هي نفسها لدخول الهاتف الذكي وبوابة العمل الحكومية — لا تشاركها مع الاخرين !`;
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

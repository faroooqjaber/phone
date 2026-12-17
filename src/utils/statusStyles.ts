import {
  CitizenStatus,
  EmergencyReportStatus,
  OfficerDutyStatus,
  RecordStatus,
  WarrantSeverity,
  WarrantStatus,
} from '../types/mdt';

export function getCitizenStatusStyle(status: CitizenStatus): string {
  switch (status) {
    case 'سليم':
      return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
    case 'مطلوب للشرطة':
      return 'text-blue-400 bg-blue-500/10 border-blue-500/30';
    case 'مطلوب للقضاء':
      return 'text-red-400 bg-red-500/10 border-red-500/30';
    case 'محكوم':
      return 'text-amber-400 bg-amber-500/10 border-amber-500/30';
  }
}

export function getRecordStatusStyle(status: RecordStatus): string {
  switch (status) {
    case 'مدفوعة':
    case 'منتهية':
      return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
    case 'غير مدفوعة':
      return 'text-red-400 bg-red-500/10 border-red-500/30';
    case 'سارية':
      return 'text-amber-400 bg-amber-500/10 border-amber-500/30';
  }
}

export function getSeverityStyle(severity: WarrantSeverity): string {
  switch (severity) {
    case 'منخفض':
      return 'text-slate-300 bg-slate-500/10 border-slate-500/30';
    case 'متوسط':
      return 'text-amber-300 bg-amber-500/10 border-amber-500/30';
    case 'عالي':
      return 'text-orange-400 bg-orange-500/10 border-orange-500/30';
    case 'خطير جداً':
      return 'text-red-400 bg-red-500/15 border-red-500/40';
  }
}

export function getWarrantStatusStyle(status: WarrantStatus): string {
  switch (status) {
    case 'نشط':
      return 'text-red-400 bg-red-500/10 border-red-500/30';
    case 'تم القبض':
      return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
    case 'ملغى':
      return 'text-slate-400 bg-slate-500/10 border-slate-600/40';
  }
}

export function getDutyStatusStyle(status: OfficerDutyStatus): string {
  switch (status) {
    case 'Available':
      return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
    case 'Busy':
      return 'text-amber-400 bg-amber-500/10 border-amber-500/30';
    case 'Off Duty':
      return 'text-slate-400 bg-slate-500/10 border-slate-600/40';
    case 'Exception':
      return 'text-violet-400 bg-violet-500/10 border-violet-500/30';
  }
}

export function getDutyStatusArabic(status: OfficerDutyStatus): string {
  switch (status) {
    case 'Available':
      return 'متاح (Available)';
    case 'Busy':
      return 'مشغول (Busy)';
    case 'Off Duty':
      return 'خارج الخدمة (Off Duty)';
    case 'Exception':
      return 'استثناء (Exception)';
  }
}

export function getEmergencyReportStatusStyle(status: EmergencyReportStatus): string {
  switch (status) {
    case 'قيد الانتظار':
      return 'text-amber-400 bg-amber-500/10 border-amber-500/30';
    case 'تم الاستلام':
      return 'text-blue-400 bg-blue-500/10 border-blue-500/30';
    case 'مغلق':
      return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
  }
}

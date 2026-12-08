import React from 'react';
import {
  Briefcase,
  Building2,
  Car,
  Gavel,
  HeartPulse,
  Shield,
  Skull,
  Sparkles,
  Store,
  Tv,
  UtensilsCrossed,
  Wrench,
} from 'lucide-react';
import {
  JobCardColor,
  JobCardIcon,
  JobDefinition,
  JobEntityType,
} from '../types/mdt';

export const JOB_ENTITY_TYPES: {
  id: JobEntityType;
  labelAr: string;
  labelEn: string;
}[] = [
  { id: 'job', labelAr: 'وظيفة', labelEn: 'Job' },
  { id: 'sector', labelAr: 'قطاع', labelEn: 'Sector' },
  { id: 'gang', labelAr: 'عصابة', labelEn: 'Gang' },
  { id: 'other', labelAr: 'أخرى', labelEn: 'Other' },
];

export const JOB_CARD_COLORS: Record<
  JobCardColor,
  {
    gradient: string;
    swatch: string;
    softBg: string;
    softText: string;
    labelAr: string;
  }
> = {
  indigo: {
    gradient: 'from-indigo-500 to-blue-600',
    swatch: 'bg-indigo-500',
    softBg: 'bg-indigo-500/12',
    softText: 'text-indigo-400',
    labelAr: 'نيلي',
  },
  emerald: {
    gradient: 'from-emerald-500 to-teal-600',
    swatch: 'bg-emerald-500',
    softBg: 'bg-emerald-500/12',
    softText: 'text-emerald-400',
    labelAr: 'زمردي',
  },
  rose: {
    gradient: 'from-rose-500 to-red-600',
    swatch: 'bg-rose-500',
    softBg: 'bg-rose-500/12',
    softText: 'text-rose-400',
    labelAr: 'أحمر',
  },
  amber: {
    gradient: 'from-amber-500 to-orange-600',
    swatch: 'bg-amber-500',
    softBg: 'bg-amber-500/12',
    softText: 'text-amber-400',
    labelAr: 'ذهبي',
  },
  sky: {
    gradient: 'from-sky-500 to-cyan-600',
    swatch: 'bg-sky-500',
    softBg: 'bg-sky-500/12',
    softText: 'text-sky-400',
    labelAr: 'سماوي',
  },
  purple: {
    gradient: 'from-purple-500 to-fuchsia-600',
    swatch: 'bg-purple-500',
    softBg: 'bg-purple-500/12',
    softText: 'text-purple-400',
    labelAr: 'بنفسجي',
  },
  orange: {
    gradient: 'from-orange-500 to-red-500',
    swatch: 'bg-orange-500',
    softBg: 'bg-orange-500/12',
    softText: 'text-orange-400',
    labelAr: 'برتقالي',
  },
  slate: {
    gradient: 'from-slate-600 to-slate-800',
    swatch: 'bg-slate-600',
    softBg: 'bg-slate-500/15',
    softText: 'text-slate-300',
    labelAr: 'داكن',
  },
};

export const JOB_CARD_ICON_OPTIONS: {
  id: JobCardIcon;
  labelAr: string;
}[] = [
  { id: 'briefcase', labelAr: 'وظيفة' },
  { id: 'shield', labelAr: 'أمن / شرطة' },
  { id: 'heart', labelAr: 'صحة / إسعاف' },
  { id: 'gavel', labelAr: 'قضاء' },
  { id: 'wrench', labelAr: 'ورشة / صيانة' },
  { id: 'utensils', labelAr: 'مطعم / كافيه' },
  { id: 'building', labelAr: 'شركة / حكومي' },
  { id: 'skull', labelAr: 'عصابة' },
  { id: 'tv', labelAr: 'إعلام' },
  { id: 'car', labelAr: 'نقل / سيارات' },
  { id: 'store', labelAr: 'متجر / تجارة' },
  { id: 'sparkles', labelAr: 'أخرى' },
];

export function renderJobCardIcon(icon: JobCardIcon, className = 'w-6 h-6') {
  switch (icon) {
    case 'shield':
      return <Shield className={className} />;
    case 'heart':
      return <HeartPulse className={className} />;
    case 'gavel':
      return <Gavel className={className} />;
    case 'wrench':
      return <Wrench className={className} />;
    case 'utensils':
      return <UtensilsCrossed className={className} />;
    case 'building':
      return <Building2 className={className} />;
    case 'skull':
      return <Skull className={className} />;
    case 'tv':
      return <Tv className={className} />;
    case 'car':
      return <Car className={className} />;
    case 'store':
      return <Store className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'briefcase':
    default:
      return <Briefcase className={className} />;
  }
}

export function getJobEntityTypeLabel(
  entityType: JobEntityType | undefined,
  lang: 'ar' | 'en' = 'ar'
): string {
  const found = JOB_ENTITY_TYPES.find((t) => t.id === (entityType ?? 'job'));
  if (!found) return lang === 'en' ? 'Job' : 'وظيفة';
  return lang === 'en' ? found.labelEn : found.labelAr;
}

export function resolveJobVisuals(job: JobDefinition): {
  entityType: JobEntityType;
  icon: JobCardIcon;
  color: JobCardColor;
} {
  const hay = `${job.id} ${job.name} ${job.sector ?? ''}`.toLowerCase();

  let entityType: JobEntityType = job.entityType ?? 'job';
  if (!job.entityType) {
    if (hay.includes('عصاب') || hay.includes('gang') || hay.includes('مافيا')) {
      entityType = 'gang';
    } else if (
      hay.includes('قطاع') ||
      hay.includes('شرط') ||
      hay.includes('قاض') ||
      hay.includes('صح') ||
      hay.includes('إسعاف')
    ) {
      entityType = 'sector';
    }
  }

  let icon: JobCardIcon = job.entityIcon ?? 'briefcase';
  if (!job.entityIcon) {
    if (hay.includes('عصاب') || hay.includes('gang') || hay.includes('مافيا')) icon = 'skull';
    else if (hay.includes('شرط') || hay.includes('أمن') || hay.includes('police')) icon = 'shield';
    else if (hay.includes('صح') || hay.includes('مسعف') || hay.includes('طبيب') || hay.includes('ems'))
      icon = 'heart';
    else if (hay.includes('قاض') || hay.includes('عدل') || hay.includes('محكم')) icon = 'gavel';
    else if (hay.includes('ميكان') || hay.includes('ورش') || hay.includes('كراج')) icon = 'wrench';
    else if (hay.includes('مطعم') || hay.includes('شيف') || hay.includes('كاف') || hay.includes('مقهى'))
      icon = 'utensils';
    else if (hay.includes('إعلام') || hay.includes('صحاف')) icon = 'tv';
    else if (hay.includes('تاجر') || hay.includes('متجر') || hay.includes('محل')) icon = 'store';
    else if (hay.includes('سيار') || hay.includes('نقل') || hay.includes('معرض')) icon = 'car';
    else if (hay.includes('شرك') || hay.includes('حكوم')) icon = 'building';
  }

  let color: JobCardColor = job.cardColor ?? 'indigo';
  if (!job.cardColor) {
    if (entityType === 'gang' || icon === 'skull') color = 'rose';
    else if (icon === 'shield') color = 'sky';
    else if (icon === 'heart') color = 'emerald';
    else if (icon === 'gavel' || icon === 'store') color = 'amber';
    else if (icon === 'wrench' || icon === 'utensils') color = 'orange';
    else if (icon === 'tv') color = 'purple';
  }

  return { entityType, icon, color };
}

export function resolveJobDiscordUrl(job: JobDefinition): string | null {
  const raw = job.discordChannelUrl?.trim();
  if (raw) {
    const normalized =
      raw.startsWith('http://') || raw.startsWith('https://') ? raw : `https://${raw}`;
    try {
      const parsed = new URL(normalized);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.toString();
      }
    } catch {
      return null;
    }
  }
  const ch = job.discordChannelId?.trim();
  if (ch) {
    const guild = job.discordGuildId?.trim() || '@me';
    return `https://discord.com/channels/${encodeURIComponent(guild)}/${encodeURIComponent(ch)}`;
  }
  return null;
}

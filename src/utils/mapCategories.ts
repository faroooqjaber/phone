import React from 'react';
import {
  Castle,
  CircleParking,
  Dices,
  Fuel,
  Gem,
  HeartPulse,
  Home,
  Landmark,
  Plane,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Ticket,
  Trophy,
  Waves,
  Zap,
} from 'lucide-react';
import { MapPinCategory } from '../types/mdt';

export interface MapCategoryMeta {
  id: MapPinCategory;
  labelAr: string;
  labelEn: string;
  hex: string;
  badgeBgClass: string;
  Icon: React.FC<{ className?: string }>;
}

export const MAP_PIN_CATEGORIES: MapCategoryMeta[] = [
  {
    id: 'bank',
    labelAr: 'بنك',
    labelEn: 'Bank',
    hex: '#10b981',
    badgeBgClass: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30',
    Icon: Landmark,
  },
  {
    id: 'casino',
    labelAr: 'كازينو',
    labelEn: 'Casino',
    hex: '#a855f7',
    badgeBgClass: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
    Icon: Dices,
  },
  {
    id: 'jewelry',
    labelAr: 'مجوهرات',
    labelEn: 'Jewelry',
    hex: '#ec4899',
    badgeBgClass: 'bg-pink-500/15 text-pink-400 border-pink-500/30',
    Icon: Gem,
  },
  {
    id: 'betting',
    labelAr: 'مراهنات',
    labelEn: 'Betting',
    hex: '#f59e0b',
    badgeBgClass: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    Icon: Ticket,
  },
  {
    id: 'hospital',
    labelAr: 'مستشفى',
    labelEn: 'Hospital',
    hex: '#ef4444',
    badgeBgClass: 'bg-red-500/15 text-red-400 border-red-500/30',
    Icon: HeartPulse,
  },
  {
    id: 'stadium',
    labelAr: 'ملعب',
    labelEn: 'Stadium',
    hex: '#22c55e',
    badgeBgClass: 'bg-green-500/15 text-green-400 border-green-500/30',
    Icon: Trophy,
  },
  {
    id: 'airport',
    labelAr: 'مطار',
    labelEn: 'Airport',
    hex: '#0ea5e9',
    badgeBgClass: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
    Icon: Plane,
  },
  {
    id: 'beach',
    labelAr: 'شاطئ',
    labelEn: 'Beach',
    hex: '#06b6d4',
    badgeBgClass: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
    Icon: Waves,
  },
  {
    id: 'mansion',
    labelAr: 'قصر',
    labelEn: 'Mansion',
    hex: '#eab308',
    badgeBgClass: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30',
    Icon: Castle,
  },
  {
    id: 'military',
    labelAr: 'منطقة عسكرية',
    labelEn: 'Military',
    hex: '#65a30d',
    badgeBgClass: 'bg-lime-500/15 text-lime-400 border-lime-500/30',
    Icon: ShieldAlert,
  },
  {
    id: 'gas_station',
    labelAr: 'محطة وقود',
    labelEn: 'Gas Station',
    hex: '#f97316',
    badgeBgClass: 'bg-orange-500/15 text-orange-400 border-orange-500/30',
    Icon: Fuel,
  },
  {
    id: 'residential',
    labelAr: 'مناطق سكنية',
    labelEn: 'Residential',
    hex: '#14b8a6',
    badgeBgClass: 'bg-teal-500/15 text-teal-400 border-teal-500/30',
    Icon: Home,
  },
  {
    id: 'parking',
    labelAr: 'مواقف',
    labelEn: 'Parking',
    hex: '#64748b',
    badgeBgClass: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
    Icon: CircleParking,
  },
  {
    id: 'police_station',
    labelAr: 'مركز شرطة',
    labelEn: 'Police Station',
    hex: '#2563eb',
    badgeBgClass: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
    Icon: ShieldCheck,
  },
  {
    id: 'ev_charging',
    labelAr: 'محطة شحن كهربائي',
    labelEn: 'EV Charging',
    hex: '#84cc16',
    badgeBgClass: 'bg-lime-500/15 text-lime-400 border-lime-500/30',
    Icon: Zap,
  },
  {
    id: 'courthouse',
    labelAr: 'محكمة',
    labelEn: 'Courthouse',
    hex: '#6366f1',
    badgeBgClass: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30',
    Icon: Scale,
  },
];

const CATEGORY_MAP = new Map<MapPinCategory, MapCategoryMeta>(
  MAP_PIN_CATEGORIES.map((c) => [c.id, c])
);

export function getMapCategoryMeta(category: MapPinCategory): MapCategoryMeta {
  return CATEGORY_MAP.get(category) ?? MAP_PIN_CATEGORIES[0];
}

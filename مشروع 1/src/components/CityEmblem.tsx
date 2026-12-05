import React, { useId } from 'react';
import { AgencyType } from '../types/mdt';

export type CityEmblemVariant = AgencyType | 'neutral' | 'mdt' | 'government';

interface CityEmblemProps {
  variant?: CityEmblemVariant;
  size?: number;
  className?: string;
}

export const CityEmblem: React.FC<CityEmblemProps> = ({
  variant = 'neutral',
  size = 44,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const normalizedVariant = variant === 'government' ? 'mdt' : variant;

  if (normalizedVariant === 'police') {
    // Official Police Emblem: Blue Shield with Star (preserved intact)
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        <path
          d="M32 5L54 13.5V30.5C54 44.5 44.2 55.3 32 59.5C19.8 55.3 10 44.5 10 30.5V13.5L32 5Z"
          fill="#1E3A8A"
          fillOpacity="0.45"
          stroke="#3B82F6"
          strokeWidth="2.5"
        />
        <path
          d="M32 11.5L47.5 17.6V30.4C47.5 40.9 40.5 49.2 32 52.8C23.5 49.2 16.5 40.9 16.5 30.4V17.6L32 11.5Z"
          stroke="#93C5FD"
          strokeOpacity="0.45"
          strokeWidth="1.25"
        />
        <path
          d="M32 20L35.4 27.1L43.2 28.2L37.5 33.7L38.9 41.5L32 37.8L25.1 41.5L26.5 33.7L20.8 28.2L28.6 27.1L32 20Z"
          fill="#93C5FD"
          fillOpacity="0.9"
        />
      </svg>
    );
  }

  if (normalizedVariant === 'justice') {
    // Official Justice / Judiciary Emblem: Scales of Justice in Judicial Gold & Bronze
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        {/* Judicial Seal Ring */}
        <circle
          cx="32"
          cy="32"
          r="27"
          fill="#78350F"
          fillOpacity="0.45"
          stroke="#F59E0B"
          strokeWidth="2.5"
        />
        <circle
          cx="32"
          cy="32"
          r="22.5"
          stroke="#FDE68A"
          strokeOpacity="0.35"
          strokeWidth="1.2"
        />
        {/* Central Pillar & Stepped Base */}
        <path
          d="M32 14V48"
          stroke="#FDE68A"
          strokeWidth="2.75"
          strokeLinecap="round"
        />
        <path
          d="M24 46.5H40M20.5 50.5H43.5"
          stroke="#F59E0B"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        {/* Top Finial */}
        <circle cx="32" cy="13.5" r="2.6" fill="#FDE68A" />
        {/* Balance Beam */}
        <path
          d="M15 21.5H49"
          stroke="#FDE68A"
          strokeWidth="2.75"
          strokeLinecap="round"
        />
        <circle cx="32" cy="21.5" r="2.4" fill="#F59E0B" stroke="#FDE68A" strokeWidth="1.2" />
        {/* Left Pan Chains & Dish */}
        <path
          d="M16.5 22L11.5 34.5M16.5 22L21.5 34.5"
          stroke="#FDE68A"
          strokeOpacity="0.9"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M10 34.5H23C22.2 38.8 19.6 41 16.5 41C13.4 41 10.8 38.8 10 34.5Z"
          fill="#F59E0B"
          fillOpacity="0.88"
          stroke="#FDE68A"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        {/* Right Pan Chains & Dish */}
        <path
          d="M47.5 22L42.5 34.5M47.5 22L52.5 34.5"
          stroke="#FDE68A"
          strokeOpacity="0.9"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M41 34.5H54C53.2 38.8 50.6 41 47.5 41C44.4 41 41.8 38.8 41 34.5Z"
          fill="#F59E0B"
          fillOpacity="0.88"
          stroke="#FDE68A"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (normalizedVariant === 'health') {
    // Official Health / EMS Emblem: Medical Cross & Heartbeat Pulse Seal in Emerald
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        <circle
          cx="32"
          cy="32"
          r="27"
          fill="#064E3B"
          fillOpacity="0.52"
          stroke="#10B981"
          strokeWidth="2.5"
        />
        <circle
          cx="32"
          cy="32"
          r="22.5"
          stroke="#A7F3D0"
          strokeOpacity="0.35"
          strokeWidth="1.2"
        />
        {/* Medical Cross */}
        <path
          d="M27.5 16.5H36.5C37.6 16.5 38.5 17.4 38.5 18.5V25.5H45.5C46.6 25.5 47.5 26.4 47.5 27.5V36.5C47.5 37.6 46.6 38.5 45.5 38.5H38.5V45.5C38.5 46.6 37.6 47.5 36.5 47.5H27.5C26.4 47.5 25.5 46.6 25.5 45.5V38.5H18.5C17.4 38.5 16.5 37.6 16.5 36.5V27.5C16.5 26.4 17.4 25.5 18.5 25.5H25.5V18.5C25.5 17.4 26.4 16.5 27.5 16.5Z"
          fill="#A7F3D0"
          fillOpacity="0.95"
          stroke="#ECFDF5"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* Crisp ECG Heartbeat Pulse Line */}
        <path
          d="M17.5 32H24L27.2 25.5L31.4 38.5L35.4 27.5L38.2 32H46.5"
          stroke="#064E3B"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (normalizedVariant === 'mdt') {
    const shieldGrad = `mdt-shield-${uid}`;
    const goldGrad = `mdt-gold-${uid}`;
    // Prestigious Unified Government MDT Crest (Police Blue + Justice Gold + Health Emerald)
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={shieldGrad} x1="12" y1="6" x2="52" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1E293B" />
            <stop offset="55%" stopColor="#0F172A" />
            <stop offset="100%" stopColor="#060B16" />
          </linearGradient>
          <linearGradient id={goldGrad} x1="14" y1="8" x2="50" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="50%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>
        </defs>

        {/* Outer Sovereign Crest Shield */}
        <path
          d="M32 4.5L55 12.5V30C55 44.6 44.8 55.6 32 59.8C19.2 55.6 9 44.6 9 30V12.5L32 4.5Z"
          fill={`url(#${shieldGrad})`}
          stroke={`url(#${goldGrad})`}
          strokeWidth="2.2"
        />
        {/* Inner Hairline Metallic Frame */}
        <path
          d="M32 8.8L50.5 15.4V29.8C50.5 41.6 42.4 50.8 32 54.6C21.6 50.8 13.5 41.6 13.5 29.8V15.4L32 8.8Z"
          stroke="#94A3B8"
          strokeOpacity="0.32"
          strokeWidth="1.1"
        />

        {/* Subtle Central Command Ring */}
        <circle
          cx="32"
          cy="30.5"
          r="13.5"
          fill="#0B1324"
          stroke="#F59E0B"
          strokeOpacity="0.5"
          strokeWidth="1.2"
        />

        {/* Top Sovereign Star */}
        <path
          d="M32 12L33.8 15.8L38 16.4L34.9 19.3L35.7 23.4L32 21.4L28.3 23.4L29.1 19.3L26 16.4L30.2 15.8L32 12Z"
          fill={`url(#${goldGrad})`}
        />

        {/* Unified Tri-Ministry Geometric Pillars Inside Ring */}
        {/* Left: Police Security Chevron */}
        <path
          d="M22.5 28L26.5 26V32.5C26.5 34.9 24.8 36.8 22.5 37.6C20.2 36.8 18.5 34.9 18.5 32.5V26L22.5 28Z"
          fill="#2563EB"
          fillOpacity="0.85"
          stroke="#93C5FD"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* Center: Judicial Scales Pillar */}
        <path
          d="M27.8 29.5H36.2M32 25.8V36.8M29.4 36.8H34.6"
          stroke="#FDE68A"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="32" cy="25.5" r="1.5" fill="#F59E0B" />
        {/* Right: Health / EMS Cross */}
        <path
          d="M41.5 26.8V34.8M37.5 30.8H45.5"
          stroke="#34D399"
          strokeWidth="2.8"
          strokeLinecap="round"
        />

        {/* Crisp Lower Monogram & Tri-Color Unity Ribbon */}
        <path d="M20.5 48.2H27" stroke="#3B82F6" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M28.8 49.4H35.2" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M37 48.2H43.5" stroke="#10B981" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (normalizedVariant === 'admin') {
    // Administrative Command Crest (Violet Octagon Seal)
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        <path
          d="M22 7H42L57 22V42L42 57H22L7 42V22L22 7Z"
          fill="#4C1D95"
          fillOpacity="0.48"
          stroke="#8B5CF6"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path
          d="M24 12.5H40L51.5 24V40L40 51.5H24L12.5 40V24L24 12.5Z"
          stroke="#DDD6FE"
          strokeOpacity="0.4"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d="M32 19L35.4 26.8L43.8 27.6L37.5 33.3L39.4 41.6L32 37.3L24.6 41.6L26.5 33.3L20.2 27.6L28.6 26.8L32 19Z"
          fill="#DDD6FE"
          fillOpacity="0.92"
        />
      </svg>
    );
  }

  // Neutral Civil Seal (for Citizen Civil ID Cards)
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle
        cx="32"
        cy="32"
        r="26"
        fill="#1E293B"
        fillOpacity="0.6"
        stroke="#64748B"
        strokeWidth="2.4"
      />
      <circle
        cx="32"
        cy="32"
        r="21"
        stroke="#CBD5E1"
        strokeOpacity="0.35"
        strokeWidth="1.2"
      />
      <path
        d="M32 19L35.1 26.2L42.8 27L37 32.2L38.7 39.8L32 35.9L25.3 39.8L27 32.2L21.2 27L28.9 26.2L32 19Z"
        fill="#CBD5E1"
        fillOpacity="0.9"
      />
      <path
        d="M22 45.5C25 47.4 28.4 48.5 32 48.5C35.6 48.5 39 47.4 42 45.5"
        stroke="#94A3B8"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
};

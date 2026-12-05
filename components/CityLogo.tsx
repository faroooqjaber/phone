import React, { useEffect, useState } from 'react';
import { CityEmblem, CityEmblemVariant } from './CityEmblem';

interface CityLogoProps {
  logoUrl?: string;
  cityName?: string;
  size?: number;
  fallbackVariant?: CityEmblemVariant;
  className?: string;
  roundedClass?: string;
}

export const CityLogo: React.FC<CityLogoProps> = ({
  logoUrl,
  cityName = 'شعار المدينة',
  size = 40,
  fallbackVariant = 'mdt',
  className = '',
  roundedClass = 'rounded-xl',
}) => {
  const cleanUrl = (logoUrl ?? '').trim();
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [cleanUrl]);

  if (!cleanUrl || imgFailed) {
    return (
      <CityEmblem
        variant={fallbackVariant}
        size={size}
        className={className}
      />
    );
  }

  return (
    <div
      style={{ width: size, height: size }}
      className={`inline-flex items-center justify-center overflow-hidden shrink-0 ${roundedClass} ${className}`}
    >
      <img
        src={cleanUrl}
        alt={`شعار ${cityName}`}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="w-full h-full object-contain"
      />
    </div>
  );
};

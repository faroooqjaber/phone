import React from 'react';

interface CitySkylineBackdropProps {
  className?: string;
}

export const CitySkylineBackdrop: React.FC<CitySkylineBackdropProps> = ({
  className = '',
}) => {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none absolute inset-0 overflow-hidden ${className}`}
    >
      {/* Ambient horizon glow */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(56,189,248,0.08),transparent_60%)]" />
      <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-slate-900/50 via-transparent to-transparent" />

      {/* Distant architectural city silhouette (low opacity) */}
      <svg
        viewBox="0 0 640 220"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-x-0 bottom-0 w-full h-full opacity-[0.14]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="idSkylineBack" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#94A3B8" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#0F172A" stopOpacity="0.1" />
          </linearGradient>
          <linearGradient id="idSkylineFront" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#64748B" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#070B14" stopOpacity="0.85" />
          </linearGradient>
        </defs>

        {/* Distant skyline towers */}
        <path
          d="M0 220V138H34V104L64 96V220H72V124H110V78H116V58H120V78H126V220H136V116H172V220H182V86H216V220H226V132H258V70H264V48H268V70H276V220H286V110H326V220H334V94L370 104V220H380V126H418V66H424V44H428V66H436V220H446V118H486V220H496V98H532V220H542V128H574V84L608 94V220H616V134H640V220H0Z"
          fill="url(#idSkylineBack)"
        />

        {/* Foreground urban silhouettes */}
        <path
          d="M0 220V164H44V142H78V220H90V154H134V220H148V134H184V220H198V158H244V136H282V220H296V162H344V220H358V140H398V220H412V156H456V130H498V220H512V152H558V220H570V144H610V220H620V166H640V220H0Z"
          fill="url(#idSkylineFront)"
        />
      </svg>

      {/* Soft protective readability vignette */}
      <div className="absolute inset-0 bg-gradient-to-l from-[#0A101D]/60 via-[#0A101D]/25 to-transparent" />
    </div>
  );
};

import React from 'react';

interface LogoProps {
  size?: number;
  darkBg?: boolean;
  showFullName?: boolean;
}

export const Logo3SI: React.FC<LogoProps> = ({ size = 42, darkBg = true, showFullName = false }) => {
  const textMain = darkBg ? 'text-white' : 'text-slate-900';
  const textSub = darkBg ? 'text-blue-200/80' : 'text-slate-500';

  return (
    <div className="flex items-center gap-3 select-none">
      <div
        className="relative shrink-0 flex items-center justify-center rounded-xl shadow-lg shadow-blue-950/20 ring-1 ring-white/15 overflow-hidden"
        style={{ width: size, height: size }}
      >
        <svg width={size} height={size} viewBox="0 0 64 64" className="block">
          <defs>
            <linearGradient id="steelBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0b172a" />
              <stop offset="55%" stopColor="#152c4e" />
              <stop offset="100%" stopColor="#1e4b84" />
            </linearGradient>
            <linearGradient id="steelBar" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f8fafc" />
              <stop offset="50%" stopColor="#cbd5e1" />
              <stop offset="100%" stopColor="#94a3b8" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" rx="13" fill="url(#steelBg)" />
          {/* Trois lames verticales / monogramme 3 stylisé */}
          <rect x="12" y="15" width="7" height="34" rx="2" fill="url(#steelBar)" />
          <rect x="22.5" y="15" width="7" height="34" rx="2" fill="url(#steelBar)" opacity="0.92" />
          <rect x="33" y="15" width="7" height="34" rx="2" fill="url(#steelBar)" opacity="0.85" />
          <rect x="45" y="15" width="6" height="34" rx="2" fill="#60a5fa" />
          <rect x="10" y="47" width="43" height="3" rx="1.5" fill="#93c5fd" opacity="0.85" />
        </svg>
      </div>
      <div className="leading-tight">
        <div className={`font-extrabold tracking-tight ${textMain}`} style={{ fontSize: showFullName ? '1.15rem' : size * 0.44 }}>
          3SI
          {!showFullName && size < 48 && <span className="ml-1.5 font-semibold text-[0.62em] tracking-wide opacity-90">Sghaeir</span>}
        </div>
        <div className={`${textSub} font-medium ${showFullName ? 'text-sm' : 'text-[10px]'} tracking-wide`}>
          Sghaeir Service Industriel
        </div>
      </div>
    </div>
  );
};

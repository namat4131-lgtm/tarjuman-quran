import React from 'react';

interface AlBayanLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Custom Calligraphic Emblem Logo for «البيان»
 * - Features the word «البيان» written in balanced, refined Arabic calligraphy inside the emblem itself
 * - Soothing Waka-inspired calm sage/emerald green palette (#1E4D40, #2E6F5E, #3B8A75, #76BFA8, #E6F4EE)
 * - Subtle Islamic geometric arch & soft octagonal frame without stars or visual clutter
 * - Clear and distinguishable across small, medium, and large sizes
 */
export const AlBayanLogo: React.FC<AlBayanLogoProps> = ({
  size = 'md',
  className = ''
}) => {
  const dimensions =
    size === 'sm'
      ? 'w-11 h-11'
      : size === 'lg'
      ? 'w-16 h-16'
      : 'w-14 h-14';

  return (
    <div
      data-testid="albayan-custom-logo"
      className={`relative inline-flex items-center justify-center select-none shrink-0 ${dimensions} ${className}`}
      aria-label="شعار البيان"
    >
      <svg
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full drop-shadow-sm"
        role="img"
      >
        <defs>
          {/* Calm Waka-inspired green gradient */}
          <linearGradient id="bayanWakaBg" x1="12" y1="10" x2="108" y2="110" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2E6F5E" />
            <stop offset="52%" stopColor="#245A4B" />
            <stop offset="100%" stopColor="#194236" />
          </linearGradient>

          {/* Soft inner sage-emerald sheen */}
          <linearGradient id="bayanInnerArch" x1="60" y1="16" x2="60" y2="104" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#3B8A75" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#1E4D40" stopOpacity="0.18" />
          </linearGradient>

          {/* Soft luminous mint-cream stroke & calligraphy accent */}
          <linearGradient id="bayanCalligraphyFill" x1="25" y1="36" x2="95" y2="86" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F4FBF8" />
            <stop offset="65%" stopColor="#DDF2EA" />
            <stop offset="100%" stopColor="#B8E2D2" />
          </linearGradient>

          <linearGradient id="bayanFrameStroke" x1="16" y1="16" x2="104" y2="104" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#8FD1BC" stopOpacity="0.75" />
            <stop offset="50%" stopColor="#52A78F" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#8FD1BC" stopOpacity="0.7" />
          </linearGradient>
        </defs>

        {/* Outer Soft Squircle / Cushion Base */}
        <rect
          x="6"
          y="6"
          width="108"
          height="108"
          rx="28"
          fill="url(#bayanWakaBg)"
        />

        {/* Subtle Soft Geometric Frame (Rounded Islamic Octagon/Arch contour — no sharp points or stars) */}
        <rect
          x="11.5"
          y="11.5"
          width="97"
          height="97"
          rx="23"
          stroke="url(#bayanFrameStroke)"
          strokeWidth="1.6"
        />

        {/* Delicate Mihrab Arch Silhouette framing the word «البيان» */}
        <path
          d="M24 94V52C24 31.5 40.2 19 60 19C79.8 19 96 31.5 96 52V94C96 96.2 94.2 98 92 98H28C25.8 98 24 96.2 24 94Z"
          fill="url(#bayanInnerArch)"
          stroke="#76BFA8"
          strokeOpacity="0.32"
          strokeWidth="1.2"
        />

        {/* Minimal Top & Bottom Balance Ornaments (Calm horizontal Kashida/Book rest lines) */}
        <path
          d="M45 28.5C50 26.5 54.8 25.5 60 25.5C65.2 25.5 70 26.5 75 28.5"
          stroke="#A6DEC9"
          strokeOpacity="0.55"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M34 87.5C42.5 90.2 51.2 91.5 60 91.5C68.8 91.5 77.5 90.2 86 87.5"
          stroke="#8FD1BC"
          strokeOpacity="0.65"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <circle cx="60" cy="91.5" r="2" fill="#BCE6D7" fillOpacity="0.85" />

        {/* Central Calligraphic Wordmark: «البيان» */}
        <text
          x="60"
          y="68"
          textAnchor="middle"
          direction="rtl"
          fill="url(#bayanCalligraphyFill)"
          style={{
            fontFamily: "'Amiri', 'Scheherazade New', 'Traditional Arabic', serif",
            fontSize: '36px',
            fontWeight: 700,
            letterSpacing: '0px'
          }}
        >
          البيان
        </text>
      </svg>
    </div>
  );
};

export default AlBayanLogo;

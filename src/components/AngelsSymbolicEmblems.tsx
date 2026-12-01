import React from 'react';

export type AngelEmblemKey =
  | 'revelation'
  | 'provision'
  | 'trumpet'
  | 'soul'
  | 'fire-keeper'
  | 'paradise-gate'
  | 'babylon-test'
  | 'throne-bearers'
  | 'throne-circling'
  | 'noble-scribes'
  | 'watchful-scribes'
  | 'grave-inquiry'
  | 'mountains'
  | 'mercy-light'
  | 'justice-warning'
  | 'guardian-shield'
  | 'soul-assistants'
  | 'paradise-greeting'
  | 'hell-guards'
  | 'clouds-rain'
  | 'womb-decree'
  | 'dhikr-seekers'
  | 'prayer-shifts'
  | 'salawat-messengers'
  | 'interceding-prayers'
  | 'friday-recorders'
  | 'badr-support';

/**
 * Abstract, calm Islamic geometric & nature-inspired SVG emblems for Angels.
 * Strictly NO human faces, NO anthropomorphic bodies, NO human-like wings, and NO star shapes.
 */
export const AngelSymbolicEmblem: React.FC<{
  emblemKey: AngelEmblemKey;
  accentHex?: string;
  className?: string;
}> = ({ emblemKey, accentHex = '#0284C7', className = 'w-10 h-10' }) => {
  const c = accentHex;
  switch (emblemKey) {
    case 'revelation':
      // Open Book + radiant ascending light arcs (Revelation / Wahy)
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="21" fill={c} fillOpacity="0.12" />
          <path d="M12 18C16 16 20.5 16.5 24 19.5C27.5 16.5 32 16 36 18V33C32 31 27.5 31.5 24 34.5C20.5 31.5 16 31 12 33V18Z" stroke={c} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M24 19.5V34.5" stroke={c} strokeWidth="2" />
          <path d="M18 12C20 10.3 22 9.5 24 9.5C26 9.5 28 10.3 30 12" stroke={c} strokeWidth="2" strokeLinecap="round" />
          <path d="M24 6V14" stroke={c} strokeWidth="2" strokeLinecap="round" strokeOpacity="0.7" />
        </svg>
      );
    case 'provision':
    case 'clouds-rain':
      // Soft cloud + gentle rain drops
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="21" fill={c} fillOpacity="0.12" />
          <path d="M15 27H33C36 27 38 24.8 38 22.2C38 19.7 36.1 17.7 33.7 17.5C32.8 13.7 29.3 11 25.2 11C20.5 11 16.8 14.6 16.5 19.2C13.9 19.5 12 21.6 12 24.1C12 25.8 13.3 27 15 27Z" stroke={c} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M18 32V36M24 31V37M30 32V36" stroke={c} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'trumpet':
      // Concentric acoustic light waves (The Trumpet / Sur)
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="21" fill={c} fillOpacity="0.12" />
          <circle cx="24" cy="24" r="4.5" fill={c} fillOpacity="0.85" />
          <circle cx="24" cy="24" r="9.5" stroke={c} strokeWidth="2" strokeOpacity="0.75" />
          <circle cx="24" cy="24" r="14.5" stroke={c} strokeWidth="1.8" strokeDasharray="4 3" strokeOpacity="0.65" />
        </svg>
      );
    case 'soul':
    case 'soul-assistants':
      // Hourglass / passage of time & return to Allah
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="21" fill={c} fillOpacity="0.12" />
          <path d="M15 11H33M15 37H33" stroke={c} strokeWidth="2.3" strokeLinecap="round" />
          <path d="M17 11V16C17 20 21.5 22.5 24 24C26.5 22.5 31 20 31 16V11" stroke={c} strokeWidth="2.1" strokeLinejoin="round" />
          <path d="M17 37V32C17 28 21.5 25.5 24 24C26.5 25.5 31 28 31 32V37" stroke={c} strokeWidth="2.1" strokeLinejoin="round" />
        </svg>
      );
    case 'fire-keeper':
    case 'hell-guards':
    case 'justice-warning':
      // Heavy geometric gate & warning seal
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="21" fill={c} fillOpacity="0.12" />
          <path d="M14 36V19C14 13.5 18.5 10 24 10C29.5 10 34 13.5 34 19V36" stroke={c} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M11 36H37" stroke={c} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M24 15V36M19 22H29M19 29H29" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeOpacity="0.75" />
        </svg>
      );
    case 'paradise-gate':
    case 'paradise-greeting':
      // Islamic Mihrab Garden Arch with peaceful crescent above
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="21" fill={c} fillOpacity="0.12" />
          <path d="M13 36V22C13 15.8 18 11.5 24 10C30 11.5 35 15.8 35 22V36" stroke={c} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M18 36V24C18 20.5 20.5 18 24 17C27.5 18 30 20.5 30 24V36" stroke={c} strokeWidth="1.8" strokeOpacity="0.75" />
          <path d="M10 36H38" stroke={c} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'throne-bearers':
    case 'throne-circling':
      // Noble octagonal Islamic geometric medallion (Arsh / Glory)
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="21" fill={c} fillOpacity="0.12" />
          <rect x="13" y="13" width="22" height="22" rx="3" stroke={c} strokeWidth="2" />
          <rect x="13" y="13" width="22" height="22" rx="3" transform="rotate(45 24 24)" stroke={c} strokeWidth="2" strokeOpacity="0.7" />
          <circle cx="24" cy="24" r="5" stroke={c} strokeWidth="2" />
        </svg>
      );
    case 'noble-scribes':
    case 'watchful-scribes':
    case 'friday-recorders':
      // Scroll & Qalam (Reed Pen)
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="21" fill={c} fillOpacity="0.12" />
          <rect x="13" y="11" width="22" height="26" rx="4" stroke={c} strokeWidth="2.1" />
          <path d="M18 18H30M18 24H30M18 30H25" stroke={c} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'mountains':
      // Twin mountain silhouettes with serene horizon
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="21" fill={c} fillOpacity="0.12" />
          <path d="M9 34L19 16L27 28L32 21L39 34H9Z" stroke={c} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M15.5 22.5L19 24.5L22.5 22" stroke={c} strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case 'guardian-shield':
    case 'badr-support':
      // Protective geometric shield
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="21" fill={c} fillOpacity="0.12" />
          <path d="M24 10L36 15V23.5C36 30.8 30.8 35.8 24 38.5C17.2 35.8 12 30.8 12 23.5V15L24 10Z" stroke={c} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M19 24L22.5 27.5L29.5 20.5" stroke={c} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'prayer-shifts':
      // Crescent & Sun horizon (Fajr & Asr)
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="21" fill={c} fillOpacity="0.12" />
          <path d="M10 31H38" stroke={c} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M15 31C15 26 19 22 24 22C29 22 33 26 33 31" stroke={c} strokeWidth="2.2" />
          <path d="M24 13V17M16 17L18.5 19.5M32 17L29.5 19.5" stroke={c} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'dhikr-seekers':
    case 'interceding-prayers':
    case 'salawat-messengers':
    case 'mercy-light':
      // Peaceful mosque dome + crescent emblem
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="21" fill={c} fillOpacity="0.12" />
          <path d="M12 35H36" stroke={c} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M15 35V25C15 19.5 19 16 24 14C29 16 33 19.5 33 25V35" stroke={c} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M25.5 9.5C23.6 9.8 22.3 11.2 22.3 12.8C22.3 14.5 23.6 15.8 25.5 16.1C24.5 15.3 24 14.1 24 12.8C24 11.5 24.5 10.3 25.5 9.5Z" fill={c} />
        </svg>
      );
    case 'babylon-test':
    case 'grave-inquiry':
    case 'womb-decree':
    default:
      // Balanced scales / Islamic arch medallion
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="21" fill={c} fillOpacity="0.12" />
          <circle cx="24" cy="24" r="12" stroke={c} strokeWidth="2" strokeOpacity="0.85" />
          <path d="M26.5 16C22.5 16.9 20 20.1 20 24C20 27.9 22.5 31.1 26.5 32C24.4 30.3 23.2 27.4 23.2 24C23.2 20.6 24.4 17.7 26.5 16Z" fill={c} />
        </svg>
      );
  }
};

/**
 * Geometric Islamic Crescent Medallion for Companions (strictly NO faces, NO stars)
 */
export const CompanionGeometricEmblem: React.FC<{
  gender: 'male' | 'female';
  isMother?: boolean;
  isTenPromised?: boolean;
  className?: string;
}> = ({ gender, isMother, isTenPromised, className = 'w-11 h-11' }) => {
  const accent = isMother ? '#9333EA' : gender === 'female' ? '#0D9488' : isTenPromised ? '#B45309' : '#0F766E';
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <circle cx="24" cy="24" r="21" fill={accent} fillOpacity="0.12" />
      <rect
        x="12"
        y="12"
        width="24"
        height="24"
        rx="5"
        stroke={accent}
        strokeWidth="1.6"
        strokeOpacity="0.45"
      />
      <rect
        x="12"
        y="12"
        width="24"
        height="24"
        rx="5"
        transform="rotate(45 24 24)"
        stroke={accent}
        strokeWidth="1.6"
        strokeOpacity="0.35"
      />
      <path
        d="M27.2 15.6C22.7 16.6 19.8 20 19.8 24C19.8 28 22.7 31.4 27.2 32.4C24.9 30.5 23.5 27.5 23.5 24C23.5 20.5 24.9 17.5 27.2 15.6Z"
        fill={accent}
      />
    </svg>
  );
};

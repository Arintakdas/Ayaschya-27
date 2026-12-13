import React from 'react';

interface GameIconProps {
  iconKey: string;
  className?: string;
}

/**
 * Original vector iconography for all 19 Ayaschya 27 games.
 * Zero third-party trademarks, logos, or characters.
 */
export function GameIcon({ iconKey, className = 'h-9 w-9' }: GameIconProps) {
  const common = {
    viewBox: '0 0 48 48',
    fill: 'none',
    xmlns: 'http://www.w3.org/2000/svg',
    className,
    'aria-hidden': true as const,
  };

  switch (iconKey) {
    case 'ludo':
      return (
        <svg {...common}>
          <rect x="6" y="6" width="36" height="36" rx="6" stroke="currentColor" strokeWidth="2.5" />
          <circle cx="16" cy="16" r="2.5" fill="currentColor" />
          <circle cx="32" cy="16" r="2.5" fill="currentColor" />
          <circle cx="24" cy="24" r="2.5" fill="currentColor" />
          <circle cx="16" cy="32" r="2.5" fill="currentColor" />
          <circle cx="32" cy="32" r="2.5" fill="currentColor" />
        </svg>
      );
    case 'pass-the-ball':
      return (
        <svg {...common}>
          <circle cx="24" cy="24" r="14" stroke="currentColor" strokeWidth="2.5" />
          <path d="M12 18C18 22 30 22 36 18M12 30C18 26 30 26 36 30" stroke="currentColor" strokeWidth="2" />
          <path d="M6 24H10M38 24H42" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'carrom':
      return (
        <svg {...common}>
          <rect x="6" y="6" width="36" height="36" rx="4" stroke="currentColor" strokeWidth="2.5" />
          <circle cx="11" cy="11" r="2" fill="currentColor" />
          <circle cx="37" cy="11" r="2" fill="currentColor" />
          <circle cx="11" cy="37" r="2" fill="currentColor" />
          <circle cx="37" cy="37" r="2" fill="currentColor" />
          <circle cx="24" cy="24" r="5" stroke="currentColor" strokeWidth="2.5" />
          <circle cx="24" cy="24" r="1.5" fill="currentColor" />
        </svg>
      );
    case 'treasure-hunt':
      return (
        <svg {...common}>
          <circle cx="24" cy="24" r="16" stroke="currentColor" strokeWidth="2.5" />
          <polygon points="24,12 29,24 24,36 19,24" stroke="currentColor" strokeWidth="2" />
          <circle cx="24" cy="24" r="2" fill="currentColor" />
        </svg>
      );
    case 'tech-quiz':
      return (
        <svg {...common}>
          <rect x="8" y="10" width="32" height="24" rx="4" stroke="currentColor" strokeWidth="2.5" />
          <path d="M18 38H30M24 34V38" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M21 19C21 17 22.5 16 24 16C25.5 16 27 17 27 18.5C27 20 24 21 24 23" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="24" cy="27" r="1.5" fill="currentColor" />
        </svg>
      );
    case 'uno':
      return (
        <svg {...common}>
          <rect x="11" y="8" width="18" height="28" rx="3" stroke="currentColor" strokeWidth="2.3" />
          <rect x="19" y="12" width="18" height="28" rx="3" fill="var(--color-card)" stroke="currentColor" strokeWidth="2.3" />
          <ellipse cx="28" cy="26" rx="5" ry="8" transform="rotate(20 28 26)" stroke="currentColor" strokeWidth="2" />
        </svg>
      );
    case 'decode':
      return (
        <svg {...common}>
          <rect x="6" y="8" width="36" height="32" rx="4" stroke="currentColor" strokeWidth="2.5" />
          <path d="M15 20L19 24L15 28M23 28H33" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'aptitude':
      return (
        <svg {...common}>
          <path d="M10 34L18 22L26 27L38 13" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M31 13H38V20" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M8 40H40" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'bgmi':
    case 'free-fire':
      return (
        <svg {...common}>
          <circle cx="24" cy="24" r="14" stroke="currentColor" strokeWidth="2.5" />
          <path d="M24 6V14M24 34V42M6 24H14M34 24H42" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="24" cy="24" r="3" fill="currentColor" />
        </svg>
      );
    case 'ball-in-the-bucket':
      return (
        <svg {...common}>
          <path d="M14 22H34L31 40H17L14 22Z" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="24" cy="12" r="5" stroke="currentColor" strokeWidth="2.5" />
        </svg>
      );
    case 'musical-chair':
      return (
        <svg {...common}>
          <path d="M14 14V38M30 24V38M14 24H30M14 31H30" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M35 10V20M35 10L41 12V18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <circle cx="33" cy="20" r="2" fill="currentColor" />
        </svg>
      );
    case 'arm-wrestling':
      return (
        <svg {...common}>
          <path d="M8 38H40" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M14 38L19 20L25 14L31 20L35 38" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="25" cy="14" r="3" fill="currentColor" />
        </svg>
      );
    case 'debate':
      return (
        <svg {...common}>
          <path d="M8 10H28V24H16L10 29V24H8V10Z" stroke="currentColor" strokeWidth="2.3" strokeLinejoin="round" />
          <path d="M22 28H40V38H36V42L31 38H22V28Z" stroke="currentColor" strokeWidth="2.3" strokeLinejoin="round" />
        </svg>
      );
    case 'fc-mobile':
      return (
        <svg {...common}>
          <rect x="12" y="6" width="24" height="36" rx="4" stroke="currentColor" strokeWidth="2.5" />
          <circle cx="24" cy="23" r="6" stroke="currentColor" strokeWidth="2" />
          <circle cx="24" cy="37" r="1.5" fill="currentColor" />
        </svg>
      );
    case 'rubiks-cube':
      return (
        <svg {...common}>
          <rect x="9" y="9" width="30" height="30" rx="3" stroke="currentColor" strokeWidth="2.5" />
          <path d="M19 9V39M29 9V39M9 19H39M9 29H39" stroke="currentColor" strokeWidth="2" />
        </svg>
      );
    case 'e-football':
      return (
        <svg {...common}>
          <circle cx="24" cy="24" r="16" stroke="currentColor" strokeWidth="2.5" />
          <polygon points="24,15 31,20 28,29 20,29 17,20" stroke="currentColor" strokeWidth="2" />
        </svg>
      );
    case 'table-tennis':
      return (
        <svg {...common}>
          <circle cx="21" cy="20" r="11" stroke="currentColor" strokeWidth="2.5" />
          <path d="M29 28L38 37" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
          <circle cx="36" cy="14" r="3" fill="currentColor" />
        </svg>
      );
    case 'chess':
      return (
        <svg {...common}>
          <path d="M14 40H34M17 36L19 20L15 14L20 10L24 14L28 10L33 14L29 20L31 36H17Z" stroke="currentColor" strokeWidth="2.3" strokeLinejoin="round" />
        </svg>
      );
    case 'card-games':
    default:
      return (
        <svg {...common}>
          <rect x="10" y="8" width="20" height="28" rx="3" stroke="currentColor" strokeWidth="2.3" />
          <path d="M20 16L25 22L20 28L15 22L20 16Z" fill="currentColor" />
          <path d="M30 14H36V40H18V36" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
}

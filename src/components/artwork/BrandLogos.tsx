import React from 'react';

export function AyaschyaLogo({ className = 'h-10 w-10' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <polygon
        points="32,3 58,18 58,46 32,61 6,46 6,18"
        fill="#0a1913"
        stroke="#39ff88"
        strokeWidth="2.5"
      />
      <polygon
        points="32,10 51,21 51,43 32,54 13,43 13,21"
        stroke="#b8d4c4"
        strokeOpacity="0.45"
        strokeWidth="1.2"
      />
      <path
        d="M20 43L32 16L44 43M24.5 34H39.5"
        stroke="#39ff88"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="16" r="2.5" fill="#dff5e8" />
    </svg>
  );
}

export function GcettsCrest({ className = 'h-10 w-10' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M12 10H52V32C52 45 42 54 32 58C22 54 12 45 12 32V10Z"
        fill="#0a1913"
        stroke="#b8d4c4"
        strokeWidth="2"
      />
      <path
        d="M20 22H44M20 30H44M20 38H44M28 16V46M36 16V46"
        stroke="#39ff88"
        strokeOpacity="0.7"
        strokeWidth="1.5"
      />
      <circle cx="32" cy="30" r="6" fill="#040c09" stroke="#39ff88" strokeWidth="2" />
    </svg>
  );
}

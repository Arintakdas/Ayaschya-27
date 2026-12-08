import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  className?: string;
}

export function Badge({ children, className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border border-[rgba(34,240,140,0.22)] bg-[#050A08]/75 px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#22F08C] backdrop-blur-sm ${className}`}
    >
      {children}
    </span>
  );
}

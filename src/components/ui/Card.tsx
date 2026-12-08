import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  brackets?: boolean;
}

export function Card({ children, className = '', brackets = false }: CardProps) {
  return (
    <div
      className={`relative rounded-[14px] border border-[rgba(34,240,140,0.18)] bg-[#050A08]/72 backdrop-blur-md transition-colors duration-200 ease-out hover:border-[rgba(34,240,140,0.45)] ${className}`}
    >
      {brackets && (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-2 top-2 h-2.5 w-2.5 border-l border-t border-[#22F08C]/45"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-2 top-2 h-2.5 w-2.5 border-r border-t border-[#22F08C]/45"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2 left-2 h-2.5 w-2.5 border-b border-l border-[#22F08C]/45"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2 right-2 h-2.5 w-2.5 border-b border-r border-[#22F08C]/45"
          />
        </>
      )}
      {children}
    </div>
  );
}

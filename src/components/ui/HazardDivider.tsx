import React from 'react';

export function HazardDivider({ label }: { label?: string }) {
  return (
    <div className="my-8" role="separator" aria-label={label || 'Section divider'}>
      <div className="hazard-stripe" />
      {label && (
        <div className="mx-auto max-w-7xl px-4 pt-2 sm:px-6 lg:px-8">
          <span className="font-mono text-[11px] uppercase tracking-[0.25em] text-glow">
            {'//'} {label}
          </span>
        </div>
      )}
    </div>
  );
}

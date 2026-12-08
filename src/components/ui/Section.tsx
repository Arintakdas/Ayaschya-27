import React from 'react';

interface SectionProps {
  id?: string;
  children: React.ReactNode;
  className?: string;
  label?: string;
  title?: string;
  subtitle?: string;
  coords?: string;
}

export function Section({
  id,
  children,
  className = '',
  label,
  title,
  subtitle,
  coords,
}: SectionProps) {
  return (
    <section
      id={id}
      className={`border-t border-[rgba(34,240,140,0.1)] bg-[#050A08]/45 py-16 sm:py-24 ${className}`}
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        {(label || title || coords) && (
          <div className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              {label && (
                <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#22F08C]">
                  {label}
                </p>
              )}
              {title && (
                <h2 className="mt-2 font-sans text-3xl font-bold tracking-tight text-[#F2F7F4] sm:text-4xl">
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#98ABA2]">
                  {subtitle}
                </p>
              )}
            </div>
            {coords && (
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#98ABA2]">
                {coords}
              </span>
            )}
          </div>
        )}
        {children}
      </div>
    </section>
  );
}

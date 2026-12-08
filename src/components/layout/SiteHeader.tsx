'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Menu, X, ExternalLink } from 'lucide-react';
import { AyaschyaLogo } from '@/components/artwork/BrandLogos';

interface SiteHeaderProps {
  texavisionUrl?: string;
}

export function SiteHeader({ texavisionUrl = 'https://texavision.co.in' }: SiteHeaderProps) {
  const [open, setOpen] = useState(false);

  const navItems = [
    { label: 'Home', href: '/' },
    { label: 'Events', href: '/events' },
    { label: 'About', href: '/about' },
    { label: 'Gallery', href: '/gallery' },
    { label: 'Contact', href: '/contact' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3">
          <AyaschyaLogo className="h-9 w-9" />
          <div className="leading-tight">
            <span className="block font-sans text-lg font-bold tracking-tight text-ink">
              AYASCHYA <span className="animate-flicker-27 text-glow">27</span>
            </span>
            <span className="block font-mono text-[10px] uppercase tracking-widest text-muted">
              GCETTS // TEXAVISION 2K27
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-6 font-mono text-xs uppercase tracking-wider lg:flex" aria-label="Primary Navigation">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-silver-green transition-colors hover:text-glow"
            >
              {item.label}
            </Link>
          ))}
          <a
            href={texavisionUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-silver-green transition-colors hover:text-glow"
          >
            Texavision <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <Link
            href="/student/login"
            className="rounded-md border border-glow bg-glow px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider text-[#040c09] shadow-[0_0_18px_rgba(57,255,136,0.35)] transition-transform hover:-translate-y-0.5"
          >
            Participate Now!
          </Link>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label="Toggle navigation menu"
            className="rounded-md border border-border bg-card p-2 text-ink"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-border bg-card px-4 py-4 lg:hidden">
          <nav className="flex flex-col gap-3 font-mono text-xs uppercase tracking-wider" aria-label="Mobile Navigation">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="py-1 text-silver-green hover:text-glow"
              >
                {item.label}
              </Link>
            ))}
            <a
              href={texavisionUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 py-1 text-silver-green hover:text-glow"
            >
              Texavision <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
            <Link
              href="/student/login"
              onClick={() => setOpen(false)}
              className="mt-2 rounded-md bg-glow px-4 py-2.5 text-center font-bold text-[#040c09]"
            >
              Participate Now!
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}

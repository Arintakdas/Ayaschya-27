import React from 'react';
import Link from 'next/link';
import { MapPin, Mail, Phone, Globe } from 'lucide-react';
import { AyaschyaLogo, GcettsCrest } from '@/components/artwork/BrandLogos';
import { normalizeImageUrl } from '@/lib/game-media';
import type { SiteSettingsMap } from '@/lib/site-data';

interface OrganizerEntry {
  id: string;
  name: string;
  roleTitle: string;
  className: string | null;
  phone: string | null;
  email: string | null;
}

interface SiteFooterProps {
  settings: SiteSettingsMap;
  organizers: {
    general: OrganizerEntry[];
    finance: OrganizerEntry[];
    games: OrganizerEntry[];
    cultural: OrganizerEntry[];
    classReps: OrganizerEntry[];
  };
}

export function SiteFooter({ settings }: SiteFooterProps) {

  return (
    <footer className="mt-16 border-t border-border bg-card text-ink">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Top 3 Columns */}
        <div className="grid gap-10 md:grid-cols-3">
          {/* Column 1: Logo + welcome + social icons */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <AyaschyaLogo className="h-10 w-10" />
              <div>
                <p className="font-sans text-lg font-bold tracking-tight">
                  {settings.site_title}
                </p>
                <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
                  {settings.fest_subtitle}
                </p>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-muted">
              Annual Techfest of {settings.college_name}. Organized by the{' '}
              {settings.committee_name}. Theme: {settings.fest_theme}.
            </p>
            <div className="flex flex-wrap gap-2 font-mono text-xs">
              <a
                href={settings.social_instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded border border-border px-2.5 py-1 text-silver-green hover:border-glow hover:text-glow"
              >
                IG
              </a>
              <a
                href={settings.social_facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded border border-border px-2.5 py-1 text-silver-green hover:border-glow hover:text-glow"
              >
                FB
              </a>
              <a
                href={settings.social_youtube}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded border border-border px-2.5 py-1 text-silver-green hover:border-glow hover:text-glow"
              >
                YT
              </a>
              <a
                href={settings.texavision_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded border border-border px-2.5 py-1 text-silver-green hover:border-glow hover:text-glow"
              >
                <Globe className="h-3 w-3" aria-hidden="true" /> Texavision
              </a>
            </div>
          </div>

          {/* Column 2: Useful Links */}
          <div>
            <h2 className="mb-4 font-mono text-xs font-bold uppercase tracking-widest text-glow">
              Useful Links
            </h2>
            <ul className="grid grid-cols-2 gap-2 font-mono text-xs text-silver-green">
              <li><Link href="/" className="hover:text-glow">Home</Link></li>
              <li><Link href="/events" className="hover:text-glow">Events</Link></li>
              <li><Link href="/team" className="hover:text-glow">Team</Link></li>
              <li><Link href="/about" className="hover:text-glow">About</Link></li>
              <li><Link href="/gallery" className="hover:text-glow">Gallery</Link></li>
              <li><Link href="/contact" className="hover:text-glow">Contact</Link></li>
              <li><Link href="/student/login" className="hover:text-glow">Student Portal</Link></li>
              <li><Link href="/admin/login" className="hover:text-glow">Admin Portal</Link></li>
              <li><Link href="/master/login" className="hover:text-glow">Master Vault</Link></li>
            </ul>
          </div>

          {/* Column 3: Contact Us */}
          <div>
            <h2 className="mb-4 font-mono text-xs font-bold uppercase tracking-widest text-glow">
              Contact Us
            </h2>
            <div className="space-y-3 text-xs text-muted">
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-glow" aria-hidden="true" />
                <span>{settings.college_address}</span>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0 text-glow" aria-hidden="true" />
                <a href={`mailto:${settings.contact_email}`} className="hover:text-glow">
                  {settings.contact_email}
                </a>
              </p>
              {settings.contact_phone && settings.contact_phone !== 'TBA' && (
                <p className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 shrink-0 text-glow" aria-hidden="true" />
                  <a href={`tel:${settings.contact_phone}`} className="font-mono text-[11px] hover:text-glow">
                    {settings.contact_phone}
                  </a>
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-8 flex flex-col items-start justify-between gap-4 border-t border-border pt-6 text-xs text-muted md:flex-row md:items-center">
          <div className="flex items-center gap-3">
            {normalizeImageUrl(settings.footer_gcetts_logo) ? (
              <img
                src={normalizeImageUrl(settings.footer_gcetts_logo)!}
                alt="GCETTS Logo"
                className="h-9 w-9 shrink-0 rounded object-contain"
              />
            ) : (
              <GcettsCrest className="h-9 w-9 shrink-0" />
            )}
            {normalizeImageUrl(settings.footer_texavision_logo) && (
              <img
                src={normalizeImageUrl(settings.footer_texavision_logo)!}
                alt="Texavision Logo"
                className="h-9 w-9 shrink-0 rounded object-contain"
              />
            )}
            {normalizeImageUrl(settings.footer_sawc_logo) && (
              <img
                src={normalizeImageUrl(settings.footer_sawc_logo)!}
                alt="SAWC Logo"
                className="h-9 w-9 shrink-0 rounded object-contain"
              />
            )}
            <div>
              <p className="font-medium text-ink">{settings.college_name}</p>
              <p>{settings.college_address}</p>
            </div>
          </div>
          <div className="flex flex-col items-start gap-1 md:items-end">
            <p>
              &copy; {settings.copyright_year} {settings.copyright_holder}. All rights reserved.
              {settings.credit_enabled === 'true' && settings.credit_text ? (
                <span className="ml-2 text-silver-green">&bull; {settings.credit_text}</span>
              ) : null}
            </p>
            <div className="flex gap-4 font-mono text-[11px]">
              <Link href="/privacy" className="hover:text-glow">Privacy Policy</Link>
              <Link href="/terms" className="hover:text-glow">Terms of Service</Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

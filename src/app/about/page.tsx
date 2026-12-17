import type { Metadata } from 'next';
import { Linkedin, Mail, MessageCircle, Phone } from 'lucide-react';
import { HazardDivider } from '@/components/ui/HazardDivider';
import { getOrganizersByWing, getSiteSettings } from '@/lib/site-data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'About & Organizers',
  description:
    "Meet the G.C.E.T.T.S Students' Activity & Welfare Committee 2K26-27 and Class Representatives behind Ayaschya 27.",
};

function OrganizerAvatar({ name, imageUrl }: { name: string; imageUrl: string | null }) {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={name}
        width={56}
        height={56}
        loading="lazy"
        referrerPolicy="no-referrer"
        className="h-14 w-14 shrink-0 rounded-full border border-[rgba(34,240,140,0.35)] object-cover"
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-[rgba(34,240,140,0.3)] bg-[#050A08] font-mono text-sm font-bold text-[#22F08C]"
    >
      {initials || 'GC'}
    </div>
  );
}

export default async function AboutPage() {
  const [settings, organizers] = await Promise.all([
    getSiteSettings(),
    getOrganizersByWing(),
  ]);

  const wings = [
    { title: 'General Wing', members: organizers.general },
    { title: 'Finance Wing', members: organizers.finance },
    { title: 'Games Wing', members: organizers.games },
    { title: 'Cultural Wing', members: organizers.cultural },
  ];

  return (
    <div className="py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-glow">
          {'//'} {settings.committee_name}
        </p>
        <h1 className="mt-2 font-sans text-3xl font-bold text-ink sm:text-5xl">
          About Ayaschya 27
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-relaxed text-silver-green">
          {settings.site_title} is the annual technical and gaming festival of{' '}
          {settings.college_name} ({settings.college_address}), presented under{' '}
          {settings.fest_subtitle}. All committee and class representative
          details and photos below are managed live from the Admin portal.
        </p>
      </div>

      <HazardDivider label="COMMITTEE 2K26-27 IN-CHARGES" />

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {wings.map((wing) => (
            <div key={wing.title} className="rounded-xl border border-border bg-card p-5 backdrop-blur-md">
              <h2 className="mb-4 font-mono text-xs font-bold uppercase tracking-widest text-glow">
                {wing.title}
              </h2>
              {wing.members.length === 0 ? (
                <p className="text-xs text-muted">To be assigned in Admin.</p>
              ) : (
                <div className="space-y-4">
                  {wing.members.map((m) => (
                    <div key={m.id} className="flex items-start gap-3 border-b border-border pb-3 last:border-b-0 last:pb-0">
                      <OrganizerAvatar name={m.name} imageUrl={m.imageUrl} />
                      <div className="min-w-0">
                        <p className="font-sans text-sm font-bold text-ink">{m.name}</p>
                        <p className="text-xs text-muted">{m.roleTitle}</p>
                        <div className="mt-2 flex flex-wrap gap-2 font-mono text-[11px]">
                          {m.phone && (
                            <a href={`tel:${m.phone}`} className="inline-flex items-center gap-1 text-silver-green hover:text-glow">
                              <Phone className="h-3 w-3" aria-hidden="true" /> Call
                            </a>
                          )}
                          {m.whatsapp && (
                            <a
                              href={`https://wa.me/${m.whatsapp.replace(/\D/g, '')}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-silver-green hover:text-glow"
                            >
                              <MessageCircle className="h-3 w-3" aria-hidden="true" /> WhatsApp
                            </a>
                          )}
                          {m.email && (
                            <a href={`mailto:${m.email}`} className="inline-flex items-center gap-1 text-silver-green hover:text-glow">
                              <Mail className="h-3 w-3" aria-hidden="true" /> Mail
                            </a>
                          )}
                          {m.linkedinUrl && (
                            <a
                              href={m.linkedinUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-silver-green hover:text-glow"
                            >
                              <Linkedin className="h-3 w-3" aria-hidden="true" /> LinkedIn
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <HazardDivider label="THE ORGANIZERS // CLASS REPRESENTATIVES" />

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="mb-6 font-sans text-2xl font-bold text-ink">
          The Organizers
        </h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {organizers.classReps.map((cr) => (
            <article key={cr.id} className="rounded-xl border border-border bg-card p-5 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <OrganizerAvatar name={cr.name} imageUrl={cr.imageUrl} />
                <div className="min-w-0">
                  <span className="inline-block rounded border border-glow/40 bg-bg px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-glow">
                    {cr.className || 'Class Rep'}
                  </span>
                  <h3 className="mt-1.5 truncate font-sans text-base font-bold text-ink">{cr.name}</h3>
                </div>
              </div>
              <p className="mt-2 text-xs text-muted">{cr.roleTitle}</p>
              <div className="mt-4 flex flex-wrap gap-2 font-mono text-xs">
                {cr.phone && (
                  <a
                    href={`tel:${cr.phone}`}
                    className="inline-flex items-center gap-1 rounded border border-border bg-bg px-2.5 py-1 text-silver-green hover:border-glow hover:text-glow"
                  >
                    <Phone className="h-3 w-3" aria-hidden="true" /> Call
                  </a>
                )}
                {cr.whatsapp && (
                  <a
                    href={`https://wa.me/${cr.whatsapp.replace(/\D/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded border border-border bg-bg px-2.5 py-1 text-silver-green hover:border-glow hover:text-glow"
                  >
                    <MessageCircle className="h-3 w-3" aria-hidden="true" /> WhatsApp
                  </a>
                )}
                {cr.email && (
                  <a
                    href={`mailto:${cr.email}`}
                    className="inline-flex items-center gap-1 rounded border border-border bg-bg px-2.5 py-1 text-silver-green hover:border-glow hover:text-glow"
                  >
                    <Mail className="h-3 w-3" aria-hidden="true" /> Mail
                  </a>
                )}
                {cr.linkedinUrl && (
                  <a
                    href={cr.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded border border-border bg-bg px-2.5 py-1 text-silver-green hover:border-glow hover:text-glow"
                  >
                    <Linkedin className="h-3 w-3" aria-hidden="true" /> LinkedIn
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

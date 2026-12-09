import type { Metadata } from 'next';
import { Mail, MapPin, Phone } from 'lucide-react';
import { HazardDivider } from '@/components/ui/HazardDivider';
import { getOrganizersByWing, getSiteSettings } from '@/lib/site-data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Contact the GCETTS Ayaschya 27 organizing committee and class representatives.',
};

export default async function ContactPage() {
  const [settings, organizers] = await Promise.all([
    getSiteSettings(),
    getOrganizersByWing(),
  ]);

  const wingContacts = [
    ...organizers.general,
    ...organizers.finance,
    ...organizers.games,
    ...organizers.cultural,
  ];

  return (
    <div className="py-10">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-glow">
          {'//'} COMM LINK
        </p>
        <h1 className="mt-2 font-sans text-3xl font-bold text-ink sm:text-5xl">
          Contact Us
        </h1>
        <p className="mt-3 text-sm text-muted">
          Reach the {settings.committee_name} or send an end-to-end encrypted
          message from the Student Portal.
        </p>
      </div>

      <HazardDivider label="HQ & WING CONTACTS" />

      <div className="mx-auto grid max-w-5xl gap-6 px-4 sm:px-6 md:grid-cols-2 lg:px-8">
        <div className="rounded-xl border border-border bg-card p-6 space-y-4">
          <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-glow">
            Campus Headquarters
          </h2>
          <p className="flex items-start gap-3 text-sm text-ink">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-glow" aria-hidden="true" />
            <span>
              <strong>{settings.college_name}</strong>
              <br />
              {settings.college_address}
            </span>
          </p>
          <p className="flex items-center gap-3 text-sm text-ink">
            <Mail className="h-4 w-4 shrink-0 text-glow" aria-hidden="true" />
            <a href={`mailto:${settings.contact_email}`} className="hover:text-glow">
              {settings.contact_email}
            </a>
          </p>
          <p className="flex items-center gap-3 text-sm text-ink">
            <Phone className="h-4 w-4 shrink-0 text-glow" aria-hidden="true" />
            <span>{settings.contact_phone}</span>
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-6 space-y-3">
          <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-glow">
            Committee Wing Contacts
          </h2>
          {wingContacts.map((person) => (
            <div key={person.id} className="border-b border-border pb-2.5 last:border-b-0">
              <p className="font-sans text-sm font-bold text-ink">{person.name}</p>
              <p className="text-xs text-muted">{person.roleTitle}</p>
              <div className="mt-1 flex flex-wrap gap-3 font-mono text-xs text-silver-green">
                {person.phone && <span>{person.phone}</span>}
                {person.email && <span>{person.email}</span>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

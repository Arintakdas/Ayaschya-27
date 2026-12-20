import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Code2, GraduationCap, Instagram, Linkedin, Shield } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { getDriveTeamPhotoMap, matchDriveTeamPhoto } from '@/lib/drive-team-photos';
import { getOrganizersByWing, getSiteSettings } from '@/lib/site-data';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Team — Student Welfare Committee, Organizers & Developers',
  description:
    'Meet the Ayaschya 27 Student Welfare Committee In-Charge, Organizers (Class Representatives), and Developers at GCETTS Serampore.',
};

interface MemberCardItem {
  id: string;
  name: string;
  roleTitle: string;
  className: string | null;
  phone: string | null;
  email: string | null;
  imageUrl: string | null;
  linkedinUrl: string | null;
  instagramUrl?: string | null;
  wingLabel?: string;
}

function MemberAvatar({ name, imageUrl }: { name: string; imageUrl: string | null }) {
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
        className="h-14 w-14 shrink-0 rounded-full border border-[rgba(34,240,140,0.4)] object-cover"
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-[rgba(34,240,140,0.25)] bg-[#050A08] font-mono text-sm font-bold text-[#22F08C]"
    >
      {initials || 'GC'}
    </div>
  );
}

function MemberGrid({
  items,
  badgeLabel,
}: {
  items: MemberCardItem[];
  badgeLabel: string;
}) {
  if (items.length === 0) {
    return (
      <p className="rounded-xl border border-[rgba(34,240,140,0.16)] bg-[#050A08]/60 p-4 font-mono text-xs text-[#98ABA2]">
        No entries published yet. Update the organizers tab in Google Sheets to populate this section.
      </p>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((person) => (
        <Card key={person.id} brackets className="bg-[#050A08]/65 p-5 backdrop-blur-md">
          <div className="flex items-center gap-3.5">
            <MemberAvatar name={person.name} imageUrl={person.imageUrl} />
            <div className="min-w-0">
              <span className="inline-block rounded border border-[rgba(34,240,140,0.3)] bg-[#050A08] px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#22F08C]">
                {person.wingLabel || person.className || badgeLabel}
              </span>
              <h3 className="mt-1.5 truncate font-sans text-lg font-bold text-[#F2F7F4]">
                {person.name}
              </h3>
              <p className="truncate font-mono text-xs text-[#C2D4CA]">{person.roleTitle}</p>
            </div>
          </div>
          <div className="mt-3.5 flex flex-wrap items-center gap-3 font-mono text-[11px] text-[#98ABA2]">
            {person.phone && <span>{person.phone}</span>}
            {person.email && (
              <a href={`mailto:${person.email}`} className="truncate hover:text-[#22F08C]">
                {person.email}
              </a>
            )}
            {person.linkedinUrl && (
              <a
                href={person.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded border border-[rgba(34,240,140,0.3)] px-2 py-0.5 text-[#22F08C] hover:bg-[#22F08C] hover:text-[#050A08]"
              >
                <Linkedin className="h-3 w-3" aria-hidden="true" /> LinkedIn
              </a>
            )}
            {person.instagramUrl && (
              <a
                href={person.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded border border-[rgba(34,240,140,0.3)] px-2 py-0.5 text-[#22F08C] hover:bg-[#22F08C] hover:text-[#050A08]"
              >
                <Instagram className="h-3 w-3" aria-hidden="true" /> Instagram
              </a>
            )}
          </div>
        </Card>
      ))}
    </div>
  );
}

export default async function TeamPage() {
  const [organizers, settings, driveMap] = await Promise.all([
    getOrganizersByWing(),
    getSiteSettings(),
    getDriveTeamPhotoMap(),
  ]);

  const fallbackDevelopers: MemberCardItem[] = [
    {
      id: 'dev-lead',
      name: 'Arintak Das',
      roleTitle: 'Lead Developer & Security Architect',
      className: 'Developer',
      phone: null,
      email: 'arintakdas@gmail.com',
      imageUrl: matchDriveTeamPhoto('Arintak Das', driveMap),
      linkedinUrl: 'https://in.linkedin.com/in/arintak-das-gcetts-india',
      instagramUrl: 'https://www.instagram.com/arintak_paradox/',
      wingLabel: 'Developer',
    },
    {
      id: 'dev-2',
      name: 'Anushka Saha',
      roleTitle: 'Developer',
      className: 'Developer',
      phone: null,
      email: 'anushkasaha880@gmail.com',
      imageUrl: matchDriveTeamPhoto('Anushka Saha', driveMap),
      linkedinUrl: 'https://in.linkedin.com/in/anushka-saha-36007229a',
      instagramUrl: null,
      wingLabel: 'Developer',
    },
  ];

  const developerCards =
    organizers.developers.length > 0 ? organizers.developers : fallbackDevelopers;

  const coordinatorsAndOrganizers = [
    ...organizers.general.map((p) => ({ ...p, wingLabel: 'General Wing' })),
    ...organizers.finance.map((p) => ({ ...p, wingLabel: 'Finance Wing' })),
    ...organizers.games.map((p) => ({ ...p, wingLabel: 'Games Wing' })),
    ...organizers.cultural.map((p) => ({ ...p, wingLabel: 'Cultural Wing' })),
  ];

  return (
    <div className="mx-auto max-w-[1280px] space-y-12 px-4 py-12 sm:px-6 lg:px-8">
      <header className="space-y-2 border-b border-[rgba(34,240,140,0.16)] pb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[#22F08C] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Back to Home
        </Link>
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#22F08C]">
          {'//'} COMMAND ROSTER // {settings.committee_name}
        </p>
        <h1 className="font-sans text-3xl font-bold tracking-tight text-[#F2F7F4] sm:text-4xl">
          Student Welfare Committee, Organizers &amp; Developers
        </h1>
        <p className="max-w-2xl text-sm text-[#98ABA2]">
          Live roster synced directly from the <code className="text-[#22F08C]">organizers</code>{' '}
          sheet for {settings.college_name}.
        </p>
      </header>

      {/* 1. Student Welfare Committee In-Charge (All Wings) */}
      <section aria-labelledby="team-coordinators" className="space-y-4">
        <div className="flex items-center gap-2.5">
          <Shield className="h-5 w-5 text-[#22F08C]" aria-hidden="true" />
          <h2 id="team-coordinators" className="font-sans text-2xl font-bold text-[#F2F7F4]">
            Student Welfare Committee In-Charge
          </h2>
        </div>
        <MemberGrid items={coordinatorsAndOrganizers} badgeLabel="Committee" />
      </section>

      {/* 2. Organizers (Class Representatives) */}
      <section aria-labelledby="team-crs" className="space-y-4">
        <div className="flex items-center gap-2.5">
          <GraduationCap className="h-5 w-5 text-[#22F08C]" aria-hidden="true" />
          <h2 id="team-crs" className="font-sans text-2xl font-bold text-[#F2F7F4]">
            Organizers (Class Representatives)
          </h2>
        </div>
        <MemberGrid items={organizers.classReps} badgeLabel="Organizer" />
      </section>

      {/* 3. Developers */}
      <section aria-labelledby="team-devs" className="space-y-4">
        <div className="flex items-center gap-2.5">
          <Code2 className="h-5 w-5 text-[#22F08C]" aria-hidden="true" />
          <h2 id="team-devs" className="font-sans text-2xl font-bold text-[#F2F7F4]">
            Developers
          </h2>
        </div>
        <MemberGrid items={developerCards} badgeLabel="Developer" />
      </section>
    </div>
  );
}

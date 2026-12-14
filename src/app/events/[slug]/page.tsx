import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Calendar, Clock, MapPin, Phone, Trophy, Users } from 'lucide-react';
import { csvDb } from '@/lib/db';
import { GameIcon } from '@/components/artwork/GameIcon';
import { HazardDivider } from '@/components/ui/HazardDivider';
import { getSiteSettings } from '@/lib/site-data';
import { getGameImagePath } from '@/lib/game-media';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const game = await csvDb.games.findBySlug(slug).catch(() => null);
  if (!game) {
    return { title: 'Event Not Found' };
  }
  return {
    title: `${game.name} — Event Details`,
    description: game.summary,
    alternates: { canonical: `/events/${game.slug}` },
  };
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [game, settings] = await Promise.all([
    csvDb.games.findBySlug(slug).catch(() => null),
    getSiteSettings(),
  ]);

  if (!game || !game.active) {
    notFound();
  }

  const regCount = await csvDb.registrations.countByGameId(game.id).catch(() => 0);
  const imgPath = getGameImagePath(game.slug, game.imageUrl);
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://ayaschya.gcetts.ac.in';

  const eventJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: `${game.name} — ${settings.site_title}`,
    description: game.summary,
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    eventStatus: 'https://schema.org/EventScheduled',
    location: {
      '@type': 'Place',
      name: game.venue || settings.college_name,
      address: settings.college_address,
    },
    organizer: {
      '@type': 'Organization',
      name: settings.committee_name,
      url: appUrl,
    },
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: appUrl },
      { '@type': 'ListItem', position: 2, name: 'Events', item: `${appUrl}/events` },
      {
        '@type': 'ListItem',
        position: 3,
        name: game.name,
        item: `${appUrl}/events/${game.slug}`,
      },
    ],
  };

  return (
    <div className="py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(eventJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-glow hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Back to Home
          </Link>
          <span className="text-border">|</span>
          <Link
            href="/events"
            className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-silver-green hover:text-glow hover:underline"
          >
            All Games and Activities
          </Link>
        </div>

        <div className="mt-6 overflow-hidden rounded-xl border border-border bg-card">
          {imgPath && (
            <div className="relative h-64 w-full overflow-hidden bg-bg sm:h-80">
              <img
                src={imgPath}
                alt={game.name}
                width={900}
                height={500}
                className="h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-card to-transparent"
              />
            </div>
          )}

          <div className="p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                {!imgPath && (
                  <div className="flex h-16 w-16 items-center justify-center rounded-xl border border-glow/40 bg-bg text-glow">
                    <GameIcon iconKey={game.iconKey} className="h-10 w-10" />
                  </div>
                )}
                <div>
                  <p className="font-mono text-xs uppercase tracking-widest text-glow">
                    {game.tagline}
                  </p>
                  <h1 className="mt-1 font-sans text-3xl font-bold uppercase text-ink sm:text-4xl">
                    {game.name}
                  </h1>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-bg px-3 py-1 font-mono text-xs text-silver-green">
                <Users className="h-3.5 w-3.5 text-glow" aria-hidden="true" />
                {regCount} Registered
              </span>
            </div>

            <div className="mt-6 grid gap-4 rounded-lg border border-border bg-bg p-4 font-mono text-xs sm:grid-cols-4">
              <div>
                <span className="flex items-center gap-1 text-[10px] uppercase text-muted">
                  <Calendar className="h-3 w-3 text-glow" aria-hidden="true" /> DATE
                </span>
                <span className="mt-1 block font-bold text-ink">{game.date || 'TBA'}</span>
              </div>
              <div>
                <span className="flex items-center gap-1 text-[10px] uppercase text-muted">
                  <Clock className="h-3 w-3 text-glow" aria-hidden="true" /> TIME
                </span>
                <span className="mt-1 block font-bold text-ink">{game.time || 'TBA'}</span>
              </div>
              <div>
                <span className="flex items-center gap-1 text-[10px] uppercase text-muted">
                  <MapPin className="h-3 w-3 text-glow" aria-hidden="true" /> PLACE
                </span>
                <span className="mt-1 block font-bold text-ink">{game.venue || 'TBA'}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase text-muted">TEAM SIZE</span>
                <span className="mt-1 block font-bold text-ink">
                  {game.minTeamSize === game.maxTeamSize
                    ? `${game.minTeamSize} Player${game.minTeamSize > 1 ? 's' : ''}`
                    : `${game.minTeamSize} - ${game.maxTeamSize} Players`}
                </span>
              </div>
            </div>

            <HazardDivider label="RULES & BRIEFING" />

            <div className="space-y-4 text-sm leading-relaxed text-silver-green">
              <p className="font-medium text-ink">{game.summary}</p>
              <p className="whitespace-pre-line">{game.details}</p>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-border bg-bg p-4">
                <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-glow">
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" /> Game Coordinators &amp; Contacts
                </span>
                <p className="mt-2 whitespace-pre-line font-mono text-xs text-ink">
                  {game.organizersInfo || 'To be announced by Admin Desk'}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-bg p-4">
                <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-glow">
                  <Trophy className="h-3.5 w-3.5" aria-hidden="true" /> Official Winner / Results
                </span>
                <p className="mt-2 whitespace-pre-line font-mono text-xs text-ink">
                  {game.winnerInfo || 'Results will be announced here after match completion'}
                </p>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
              <span className="font-mono text-xs text-muted">
                Entry Fee:{' '}
                <strong className="text-ink">
                  {game.entryFeePaise === 0 ? 'FREE / TBA' : `INR ${(game.entryFeePaise / 100).toFixed(2)}`}
                </strong>
              </span>
              <Link
                href={`/student?register=${game.slug}`}
                className="rounded-md bg-glow px-6 py-3 font-mono text-xs font-bold uppercase tracking-wider text-[#040c09] transition-transform duration-200 hover:-translate-y-0.5"
              >
                Register for {game.name}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

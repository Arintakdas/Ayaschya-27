import type { Metadata } from 'next';
import Link from 'next/link';
import { Calendar, Users } from 'lucide-react';
import { HazardDivider } from '@/components/ui/HazardDivider';
import { GameIcon } from '@/components/artwork/GameIcon';
import { getActiveGames } from '@/lib/site-data';
import { getGameImagePath } from '@/lib/game-media';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Games and Activities',
  description:
    'Explore all 19 games and technical competitions at Ayaschya 27, GCETTS Serampore under Texavision 2k27.',
};

export default async function EventsPage() {
  const games = await getActiveGames();

  return (
    <div className="py-12">
      <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
        <p className="font-mono text-xs uppercase tracking-[0.28em] text-glow">
          TEXAVISION 2K27 // AVENGERS: DOOMSDAY
        </p>
        <h1 className="mt-3 font-sans text-3xl font-bold tracking-tight text-ink sm:text-5xl">
          GAMES AND ACTIVITIES
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-muted">
          Venue, time, and date will be announced soon. Cards display TBA until
          confirmed by the Games Wing.
        </p>
      </div>

      <HazardDivider label="ALL ACTIVE EVENTS" />

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-7 md:grid-cols-2 lg:grid-cols-3">
          {games.map((game) => {
            const regCount = game._count?.registrations ?? 0;
            const dateLabel = game.date || 'TBA';
            const venueLabel = game.venue || 'TBA';
            const timeLabel = game.time || 'TBA';
            const imgPath = getGameImagePath(game.slug);

            return (
              <article
                key={game.id}
                className="group flex flex-col overflow-hidden rounded-lg border border-border bg-card transition-all duration-300 ease-out hover:-translate-y-1 hover:border-glow/60 hover:shadow-[0_14px_36px_rgba(4,12,9,0.55)]"
              >
                {/* 3:2 Banner Image (matches Ayaschya 26 news-card) */}
                <div className="relative aspect-[3/2] w-full overflow-hidden bg-bg">
                  {imgPath ? (
                    <img
                      src={imgPath}
                      alt={game.name}
                      width={600}
                      height={400}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_center,rgba(57,255,136,0.12),transparent_70%)] text-glow">
                      <GameIcon iconKey={game.iconKey} className="h-16 w-16 transition-transform duration-500 group-hover:scale-110" />
                    </div>
                  )}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-card to-transparent"
                  />
                </div>

                {/* Card Content */}
                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <ul className="mb-3 flex items-center gap-5 font-mono text-xs text-muted">
                      <li className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-glow" aria-hidden="true" />
                        <span>{dateLabel}</span>
                      </li>
                      <li className="inline-flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 text-glow" aria-hidden="true" />
                        <span>{regCount}</span>
                      </li>
                    </ul>

                    <h2 className="font-sans text-xl font-bold uppercase tracking-wide text-ink transition-colors duration-200 group-hover:text-glow">
                      <Link href={`/events/${game.slug}`} target="_blank" rel="noopener noreferrer">
                        {game.name}
                      </Link>
                    </h2>

                    <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-muted">
                      {game.summary}
                    </p>

                    <div className="mt-4 space-y-1 font-mono text-xs text-silver-green">
                      <p>
                        <strong className="text-ink">PLACE:</strong> {venueLabel}
                      </p>
                      <p>
                        <strong className="text-ink">TIME:</strong> {timeLabel}
                      </p>
                    </div>
                  </div>

                  <div className="mt-6">
                    <Link
                      href={`/events/${game.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block rounded border border-glow/50 bg-bg px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-glow transition-all duration-200 hover:bg-glow hover:text-[#040c09]"
                    >
                      MORE DETAILS...
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}

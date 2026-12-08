import Link from 'next/link';
import { ArrowRight, ShieldCheck, Terminal } from 'lucide-react';
import { DoomsdayClock } from '@/components/hero/DoomsdayClock';
import { TypingTerminal } from '@/components/hero/TypingTerminal';
import { HazardDivider } from '@/components/ui/HazardDivider';
import { GameIcon } from '@/components/artwork/GameIcon';
import { getActiveGames, getSiteSettings } from '@/lib/site-data';
import { getGameImagePath } from '@/lib/game-media';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [games, settings] = await Promise.all([
    getActiveGames(),
    getSiteSettings(),
  ]);

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden py-14 sm:py-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_75%_35%,rgba(57,255,136,0.12),transparent_52%),radial-gradient(circle_at_20%_70%,rgba(184,212,196,0.07),transparent_48%)]"
        />
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-glow/35 bg-card/80 px-3.5 py-1.5 font-mono text-xs uppercase tracking-widest text-glow">
              <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{settings.fest_subtitle} // {settings.fest_theme}</span>
            </div>

            <h1 className="sr-only">AYASCHYA 27</h1>
            <div className="max-w-xl">
              <img
                src="/asset/ayaschya27-title.png"
                alt="Presented by GCETTS — Ayaschya 27 Techfest"
                width={1006}
                height={456}
                className="h-auto w-full object-contain drop-shadow-[0_12px_28px_rgba(57,255,136,0.22)]"
              />
            </div>

            <p className="max-w-2xl text-base leading-relaxed text-silver-green sm:text-lg">
              The annual techfest of{' '}
              <strong className="text-ink">{settings.college_name}</strong>,
              presented by the {settings.committee_name}. Nineteen tactical,
              technical, and arena challenges.
            </p>

            <TypingTerminal />

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/student/login"
                className="inline-flex items-center gap-2 rounded-md bg-glow px-6 py-3 font-mono text-xs font-bold uppercase tracking-wider text-[#040c09] shadow-[0_0_24px_rgba(57,255,136,0.35)] transition-transform duration-200 hover:-translate-y-0.5"
              >
                Participate Now! <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/events"
                className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-6 py-3 font-mono text-xs font-bold uppercase tracking-wider text-ink transition-colors duration-200 hover:border-glow hover:text-glow"
              >
                Explore {games.length} Games
              </Link>
            </div>

            <div className="flex items-center gap-2 font-mono text-[11px] text-muted">
              <ShieldCheck className="h-4 w-4 text-glow" aria-hidden="true" />
              <span>Venue, time &amp; date announced soon (TBA) &bull; ML-DSA signed QR passes</span>
            </div>
          </div>

          <div className="flex justify-center lg:col-span-5">
            <DoomsdayClock />
          </div>
        </div>
      </section>

      <HazardDivider label="DOOMSDAY ARENA ROSTER" />

      {/* Games Strip with real asset imagery */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-glow">
              ACTIVE DEPLOYMENTS
            </p>
            <h2 className="mt-1 font-sans text-2xl font-bold text-ink sm:text-3xl">
              Games &amp; Activities ({games.length})
            </h2>
          </div>
          <Link
            href="/events"
            className="font-mono text-xs uppercase tracking-wider text-glow hover:underline"
          >
            View All Events &rarr;
          </Link>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {games.slice(0, 8).map((game) => {
            const imgPath = getGameImagePath(game.slug);
            return (
              <Link
                key={game.id}
                href={`/events/${game.slug}`}
                className="group overflow-hidden rounded-lg border border-border bg-card transition-all duration-300 ease-out hover:-translate-y-1 hover:border-glow/60 hover:shadow-[0_12px_28px_rgba(4,12,9,0.5)]"
              >
                <div className="relative aspect-[3/2] w-full overflow-hidden bg-bg">
                  {imgPath ? (
                    <img
                      src={imgPath}
                      alt={game.name}
                      width={450}
                      height={300}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-glow">
                      <GameIcon iconKey={game.iconKey} className="h-12 w-12" />
                    </div>
                  )}
                  <span className="absolute right-2.5 top-2.5 rounded bg-bg/85 px-2 py-0.5 font-mono text-[10px] uppercase text-silver-green backdrop-blur-sm">
                    {game.date || 'TBA'}
                  </span>
                </div>
                <div className="p-4">
                  <h3 className="font-sans text-base font-bold uppercase tracking-wide text-ink transition-colors group-hover:text-glow">
                    {game.name}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-muted">{game.tagline}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <HazardDivider label="READY FOR DEPLOYMENT" />

      {/* Participate Now Banner */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-xl border border-glow/35 bg-card p-8 md:flex-row md:items-center">
          <div className="space-y-2">
            <p className="font-mono text-xs uppercase tracking-widest text-glow">
              ENLISTMENT OPEN
            </p>
            <h2 className="font-sans text-2xl font-bold text-ink sm:text-3xl">
              Lock Your Slot in Ayaschya 27
            </h2>
            <p className="max-w-xl text-sm text-muted">
              Create your student bunker account, form squads, receive ML-DSA signed QR passes,
              and message organisers with end-to-end post-quantum encryption.
            </p>
          </div>
          <Link
            href="/student/login"
            className="shrink-0 rounded-md bg-glow px-6 py-3 font-mono text-xs font-bold uppercase tracking-wider text-[#040c09] transition-transform duration-200 hover:-translate-y-0.5"
          >
            Participate Now!
          </Link>
        </div>
      </section>
    </div>
  );
}

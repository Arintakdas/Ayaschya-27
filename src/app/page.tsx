import Link from 'next/link';
import { ArrowRight, Calendar, MapPin, ShieldCheck } from 'lucide-react';
import { DoomsdayClock } from '@/components/hero/DoomsdayClock';
import { TypingTerminal } from '@/components/hero/TypingTerminal';
import { EventsFilterGrid, type HomepageEventItem } from '@/components/home/EventsFilterGrid';
import { FaqAccordion } from '@/components/home/FaqAccordion';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Reveal } from '@/components/ui/Reveal';
import { Section } from '@/components/ui/Section';
import { CATEGORY_BY_SLUG, EVENTS_CATALOG } from '@/data/events';
import { getActiveGames, getSiteSettings } from '@/lib/site-data';
import { getGameImagePath } from '@/lib/game-media';

export const dynamic = 'force-dynamic';

const SCHEDULE_PHASES = [
  {
    phase: 'DAY 01 // OPENING & PRELIMS',
    date: 'TBA',
    items: [
      'On-campus QR check-in & contingent verification at Main Gate Desk',
      'Inaugural address by GCETTS Students\' Activity & Welfare Committee 2K26-27',
      'Decode, Aptitude, Tech Quiz Prelims, Chess & Carrom opening rounds',
    ],
  },
  {
    phase: 'DAY 02 // ARENA & BRACKETS',
    date: 'TBA',
    items: [
      'Free Fire, E-Football, FC Mobile & Table Tennis knockout stages',
      'Campus-wide Treasure Hunt & Parliamentary Debate',
      'Rubik\'s Cube WCA solves, Arm Wrestling, UNO & Card Games',
    ],
  },
  {
    phase: 'FINALE // PRIZE DISTRIBUTION',
    date: 'TBA',
    items: [
      'Tech Quiz & Coding Finals on the main stage',
      'Closing ceremony, championship trophies & Texavision 2k27 felicitation',
    ],
  },
];

const GALLERY_MASONRY = [
  { src: '/asset/DECODE.webp', title: 'Decode Arena', tall: true },
  { src: '/asset/CARROM.webp', title: 'Carrom Boards', tall: false },
  { src: '/asset/TECH%20QUIZ.webp', title: 'Tech Quiz Stage', tall: false },
  { src: '/asset/treasure.webp', title: 'Campus Treasure Hunt', tall: true },
  { src: '/asset/E-FOOTBALL.webp', title: 'E-Football Cup', tall: false },
  { src: '/asset/ARM.webp', title: 'Arm Wrestling', tall: false },
];

export default async function HomePage() {
  const [dbGames, settings] = await Promise.all([
    getActiveGames(),
    getSiteSettings(),
  ]);

  const dbBySlug = new Map(dbGames.map((g) => [g.slug, g]));

  const mergedEvents: HomepageEventItem[] = (
    dbGames.length > 0
      ? dbGames.map((g) => {
          const catalog = EVENTS_CATALOG.find((c) => c.slug === g.slug);
          return {
            slug: g.slug,
            name: g.name,
            category: CATEGORY_BY_SLUG[g.slug] ?? 'Technical',
            teamSize:
              g.minTeamSize === g.maxTeamSize
                ? g.minTeamSize === 1
                  ? 'Solo'
                  : `${g.minTeamSize} Players`
                : `${g.minTeamSize}-${g.maxTeamSize} Players`,
            prize: catalog?.prize ?? 'TBA',
            summary: catalog?.summary ?? g.summary,
            image: getGameImagePath(g.slug),
            iconKey: g.iconKey,
            date: g.date || 'TBA',
            venue: g.venue || 'TBA',
            registrationsCount: g._count?.registrations ?? 0,
          };
        })
      : EVENTS_CATALOG.map((c) => ({
          ...c,
          date: dbBySlug.get(c.slug)?.date || 'TBA',
          venue: dbBySlug.get(c.slug)?.venue || 'TBA',
          registrationsCount: 0,
        }))
  );

  return (
    <div>
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden py-10 sm:py-16">
        <div className="mx-auto grid max-w-[1280px] items-start gap-8 px-4 sm:px-6 md:grid-cols-12 md:gap-10 lg:px-8">
          <div className="space-y-6 md:col-span-7">
            <Badge>
              <span className="h-1.5 w-1.5 rounded-full bg-[#22F08C]" aria-hidden="true" />
              PRESENTED BY GCETTS // TEXAVISION 2K27
            </Badge>

            <h1 className="sr-only">
              Ayaschya 27 Techfest — Government College of Engineering &amp; Textile Technology, Serampore
            </h1>
            <div className="max-w-xl">
              <img
                src="/asset/ayaschya27-title.png"
                alt="Presented by GCETTS — Ayaschya 27 Techfest"
                width={1006}
                height={456}
                priority-hint="high"
                className="h-auto w-full object-contain drop-shadow-[0_10px_24px_rgba(34,240,140,0.18)]"
              />
            </div>

            <p className="max-w-2xl text-lg leading-relaxed text-[#C2D4CA]">
              The annual technical and gaming festival of{' '}
              <strong className="font-semibold text-[#F2F7F4]">{settings.college_name}</strong>,
              hosted by the {settings.committee_name}. {mergedEvents.length} competitions across coding,
              quizzes, esports, and campus sports at 12 William Carey Road, Serampore.
            </p>

            <TypingTerminal />

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Button href="/student/login" variant="primary">
                Participate Now <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button href="#events" variant="secondary">
                Explore {mergedEvents.length} Games
              </Button>
            </div>

            <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[#98ABA2]">
              <ShieldCheck className="h-4 w-4 text-[#22F08C]" aria-hidden="true" />
              <span>22.7525° N, 88.3426° E // ML-DSA SIGNED QR PASSES &amp; E2E PRIVACY</span>
            </p>
          </div>

          <div className="order-first flex justify-center md:order-last md:col-span-5 md:justify-end md:pt-4">
            <DoomsdayClock />
          </div>
        </div>
      </section>

      <div className="hazard-stripe" role="separator" aria-hidden="true" />

      {/* 2. STATS STRIP */}
      <section aria-label="Festival Highlights" className="bg-[#050A08]/55 py-10">
        <div className="mx-auto grid max-w-[1280px] gap-4 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          {[
            { label: 'COMPETITIONS', value: `${mergedEvents.length}`, sub: 'Technical, Gaming & Creative' },
            { label: 'PRIZE POOL', value: 'TBA', sub: 'Announced by Finance Wing' },
            { label: 'EXPECTED FOOTFALL', value: '1,500+', sub: 'Students across West Bengal' },
            { label: 'CAMPUS HQ', value: 'SERAMPORE', sub: '12 William Carey Road' },
          ].map((stat) => (
            <Card key={stat.label} brackets className="p-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#22F08C]">
                {stat.label}
              </p>
              <p className="mt-2 font-sans text-3xl font-bold tracking-tight text-[#F2F7F4]">
                {stat.value}
              </p>
              <p className="mt-1 text-sm text-[#98ABA2]">{stat.sub}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* 3. EVENTS GRID WITH FILTER TABS */}
      <Section
        id="events"
        label="COMPETITION ROSTER"
        title="Games & Activities"
        subtitle={`Browse all ${mergedEvents.length} competitions by category. Venue, match time, and prize breakdowns update live once published by the Games Wing.`}
        coords={`SECTOR 01 // ${mergedEvents.length} ARENAS`}
      >
        <Reveal>
          <EventsFilterGrid events={mergedEvents} />
        </Reveal>
      </Section>

      {/* 4. ABOUT SECTION */}
      <Section
        id="about"
        label="ORGANIZING COMMITTEE"
        title="Built by GCETTS Serampore"
        coords="EST. 1908 // 2K26-27"
      >
        <Reveal>
          <div className="grid gap-8 lg:grid-cols-12">
            <Card brackets className="p-8 lg:col-span-7">
              <p className="text-lg leading-relaxed text-[#C2D4CA]">
                Presented under <strong className="text-[#F2F7F4]">Texavision 2k27</strong>,
                Ayaschya 27 brings together engineers, coders, gamers, and debaters from
                colleges across West Bengal. Every event is coordinated by the{' '}
                <strong className="text-[#F2F7F4]">{settings.committee_name}</strong> across four
                dedicated wings: General, Finance, Games, and Cultural.
              </p>
              <div className="mt-6 flex flex-wrap gap-4">
                <Button href="/about" variant="secondary">
                  Meet the Committee &amp; CRs
                </Button>
                <Button href="/contact" variant="quiet">
                  Contact Wing Heads
                </Button>
              </div>
            </Card>

            <Card className="flex flex-col justify-between p-8 lg:col-span-5">
              <div className="space-y-4">
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#22F08C]">
                  CAMPUS COORDINATES
                </p>
                <p className="flex items-start gap-2.5 text-base text-[#F2F7F4]">
                  <MapPin className="mt-1 h-4 w-4 shrink-0 text-[#22F08C]" aria-hidden="true" />
                  <span>{settings.college_address}</span>
                </p>
                <p className="flex items-center gap-2.5 text-sm text-[#98ABA2]">
                  <Calendar className="h-4 w-4 shrink-0 text-[#22F08C]" aria-hidden="true" />
                  <span>Dates &amp; Room Allocations: TBA</span>
                </p>
              </div>
              <p className="mt-6 border-t border-[rgba(34,240,140,0.12)] pt-4 font-mono text-[11px] uppercase tracking-[0.16em] text-[#98ABA2]">
                FOUR WINGS // CLASS REPRESENTATIVES LIVE IN ADMIN
              </p>
            </Card>
          </div>
        </Reveal>
      </Section>

      {/* 5. SCHEDULE TIMELINE */}
      <Section
        id="schedule"
        label="DISPATCH TIMELINE"
        title="Schedule Overview"
        subtitle="Exact timings and lab/ground allocations are marked TBA until finalized by the organizing committee."
        coords="STATUS // STANDBY"
      >
        <Reveal>
          <div className="grid gap-6 lg:grid-cols-3">
            {SCHEDULE_PHASES.map((phase) => (
              <Card key={phase.phase} brackets className="p-6">
                <div className="flex items-center justify-between border-b border-[rgba(34,240,140,0.14)] pb-3">
                  <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#22F08C]">
                    {phase.phase}
                  </span>
                  <span className="font-mono text-[11px] text-[#98ABA2]">{phase.date}</span>
                </div>
                <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[#C2D4CA]">
                  {phase.items.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <span
                        className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#22F08C]"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>
        </Reveal>
      </Section>

      {/* 6. GALLERY (MASONRY, LAZY-LOADED) */}
      <Section
        id="gallery"
        label="ARENA ARCHIVES"
        title="Visual Gallery"
        subtitle="Snapshots and official artwork across coding labs, esports brackets, and campus grounds."
        coords="FEED // LAZY-LOADED"
      >
        <Reveal>
          <div className="columns-1 gap-6 space-y-6 sm:columns-2 lg:columns-3">
            {GALLERY_MASONRY.map((item) => (
              <figure
                key={item.title}
                className="group break-inside-avoid overflow-hidden rounded-[14px] border border-[rgba(34,240,140,0.18)] bg-[#050A08]/75"
              >
                <div className={item.tall ? 'aspect-[4/3]' : 'aspect-[3/2]'}>
                  <img
                    src={item.src}
                    alt={item.title}
                    width={600}
                    height={item.tall ? 450 : 400}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                  />
                </div>
                <figcaption className="flex items-center justify-between px-4 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-[#C2D4CA]">
                  <span>{item.title}</span>
                  <span className="text-[#22F08C]">AYASCHYA 27</span>
                </figcaption>
              </figure>
            ))}
          </div>
          <div className="mt-8 text-center">
            <Button href="/gallery" variant="secondary">
              Open Full Gallery
            </Button>
          </div>
        </Reveal>
      </Section>

      {/* 7. SPONSORS */}
      <Section
        id="sponsors"
        label="PARTNERSHIPS"
        title="Sponsors & Supporters"
        subtitle="Partner with GCETTS Serampore to reach 1,500+ engineering and textile technology students."
        coords="TIERS // 2K27"
      >
        <Reveal>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { tier: 'TITLE PARTNER', slot: 'Texavision 2k27' },
              { tier: 'POWERED BY', slot: 'Open Sponsorship Slot' },
              { tier: 'GAMING PARTNER', slot: 'Open Sponsorship Slot' },
              { tier: 'COMMUNITY PARTNER', slot: 'GCETTS Alumni & Clubs' },
            ].map((sp) => (
              <Card key={sp.tier} className="flex flex-col items-center justify-center p-8 text-center">
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#22F08C]">
                  {sp.tier}
                </span>
                <p className="mt-2 font-sans text-lg font-semibold text-[#F2F7F4]">{sp.slot}</p>
              </Card>
            ))}
          </div>
          <div className="mt-8 text-center">
            <Button href="/contact" variant="quiet">
              Inquire About Sponsorship
            </Button>
          </div>
        </Reveal>
      </Section>

      {/* 8. FAQ ACCORDION */}
      <Section
        id="faq"
        label="BRIEFING & SUPPORT"
        title="Frequently Asked Questions"
        coords="DPDP 2023 // VERIFIED"
      >
        <Reveal>
          <div className="mx-auto max-w-3xl">
            <FaqAccordion />
          </div>
        </Reveal>
      </Section>
    </div>
  );
}

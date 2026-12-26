import Link from 'next/link';
import { ArrowRight, Calendar, MapPin, ShieldCheck } from 'lucide-react';
import { DoomsdayClock } from '@/components/hero/DoomsdayClock';
import { TypingTerminal } from '@/components/hero/TypingTerminal';
import { LazyDoomsdayWatch } from '@/components/artwork/LazyDoomsdayWatch';
import { EventsFilterGrid, type HomepageEventItem } from '@/components/home/EventsFilterGrid';
import { FaqAccordion } from '@/components/home/FaqAccordion';
import { HomepageSoundPill } from '@/components/home/HomepageSoundPill';
import { WatchIntroSplash } from '@/components/home/WatchIntroSplash';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Reveal } from '@/components/ui/Reveal';
import { Section } from '@/components/ui/Section';
import { CATEGORY_BY_SLUG, EVENTS_CATALOG } from '@/data/events';
import { getActiveGames, getActiveSponsors, getSiteSettings } from '@/lib/site-data';
import { getDriveGalleryPhotos } from '@/lib/drive-gallery-photos';
import { getGameImagePath } from '@/lib/game-media';

export const revalidate = 60;

const GALLERY_MASONRY = [
  { src: '/asset/DECODE.webp', title: 'Decode Arena', tall: true },
  { src: '/asset/CARROM.webp', title: 'Carrom Boards', tall: false },
  { src: '/asset/TECH%20QUIZ.webp', title: 'Tech Quiz Stage', tall: false },
  { src: '/asset/treasure.webp', title: 'Campus Treasure Hunt', tall: true },
  { src: '/asset/E-FOOTBALL.webp', title: 'E-Football Cup', tall: false },
  { src: '/asset/Chess.webp', title: 'Swiss Rapid Chess', tall: false },
  { src: '/asset/Card.webp', title: 'Card Games Arena', tall: false },
  { src: '/asset/FREEFIRE.webp', title: 'Free Fire Squads', tall: false },
  { src: '/asset/ARM.webp', title: 'Arm Wrestling', tall: false },
];

export default async function HomePage() {
  const [dbGames, dbSponsors, settings, drivePhotos] = await Promise.all([
    getActiveGames(),
    getActiveSponsors(),
    getSiteSettings(),
    getDriveGalleryPhotos().catch(() => []),
  ]);

  const driveGalleryItems = drivePhotos.slice(0, 12).map((photo, idx) => ({
    id: photo.id,
    src: photo.thumbUrl,
    title: photo.title,
    tall: idx % 3 === 0,
    badge: 'DRIVE LIVE',
  }));

  const homepageGallery = [
    ...driveGalleryItems,
    ...GALLERY_MASONRY.slice(0, Math.max(0, 9 - driveGalleryItems.length)).map((item) => ({
      id: `static-${item.title}`,
      src: item.src,
      title: item.title,
      tall: item.tall,
      badge: 'AYASCHYA 27',
    })),
  ];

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
            image: getGameImagePath(g.slug, g.imageUrl),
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
      <WatchIntroSplash />
      <HomepageSoundPill />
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
                  <span>Single-Day TechFest (Schedule TBA)</span>
                </p>
              </div>
              <p className="mt-6 border-t border-[rgba(34,240,140,0.12)] pt-4 font-mono text-[11px] uppercase tracking-[0.16em] text-[#98ABA2]">
                FOUR WINGS // CLASS REPRESENTATIVES LIVE IN ADMIN
              </p>
            </Card>
          </div>
        </Reveal>
      </Section>

      {/* 5. GALLERY (MASONRY, LAZY-LOADED) */}
      <Section
        id="gallery"
        label="ARENA ARCHIVES"
        title="Visual Gallery"
        subtitle="Snapshots and official artwork across coding labs, esports brackets, and campus grounds."
        coords="FEED // LAZY-LOADED"
      >
        <Reveal>
          <div className="columns-1 gap-6 space-y-6 sm:columns-2 lg:columns-3">
            {homepageGallery.map((item) => (
              <figure
                key={item.id}
                className="group break-inside-avoid overflow-hidden rounded-[14px] border border-[rgba(34,240,140,0.18)] bg-[#050A08]/75"
              >
                <div className={item.tall ? 'aspect-[4/3]' : 'aspect-[3/2]'}>
                  <img
                    src={item.src}
                    alt={item.title}
                    width={600}
                    height={item.tall ? 450 : 400}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                  />
                </div>
                <figcaption className="flex items-center justify-between px-4 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-[#C2D4CA]">
                  <span>{item.title}</span>
                  <span className="text-[#22F08C]">{item.badge}</span>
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
            {(dbSponsors.length > 0
              ? dbSponsors
              : [
                  { id: 'def-1', tier: 'TITLE PARTNER', name: 'Texavision 2k27', logoUrl: null, websiteUrl: settings.texavision_url },
                  { id: 'def-2', tier: 'POWERED BY', name: 'Open Sponsorship Slot', logoUrl: null, websiteUrl: null },
                  { id: 'def-3', tier: 'GAMING PARTNER', name: 'Open Sponsorship Slot', logoUrl: null, websiteUrl: null },
                  { id: 'def-4', tier: 'COMMUNITY PARTNER', name: 'GCETTS Alumni & Clubs', logoUrl: null, websiteUrl: null },
                ]
            ).map((sp) => (
              <Card key={sp.id} brackets className="flex flex-col items-center justify-center p-7 text-center">
                {sp.logoUrl && (
                  <img
                    src={sp.logoUrl}
                    alt={sp.name}
                    width={120}
                    height={56}
                    loading="lazy"
                    className="mb-3 h-14 w-auto max-w-[140px] object-contain"
                  />
                )}
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#22F08C]">
                  {sp.tier}
                </span>
                {sp.websiteUrl ? (
                  <a
                    href={sp.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 font-sans text-lg font-semibold text-[#F2F7F4] hover:text-[#22F08C]"
                  >
                    {sp.name}
                  </a>
                ) : (
                  <p className="mt-2 font-sans text-lg font-semibold text-[#F2F7F4]">{sp.name}</p>
                )}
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

      {/* 8. PENDULUM CHRONOGRAPH COUNTDOWN (TRANSPARENT ON STORM BACKDROP, BEFORE FAQ) */}
      <section
        id="countdown"
        aria-label="The Doomsday Countdown"
        className="relative bg-transparent py-12 sm:py-16"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#22F08C]">
                TEMPORAL ENGINE // 25 JAN 2027
              </p>
              <h2 className="mt-2 font-sans text-3xl font-bold tracking-tight text-[#F2F7F4] sm:text-4xl">
                The Doomsday Countdown
              </h2>
              <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#98ABA2]">
                Drag horizontally on desktop or swipe left and right on mobile to inspect the emerald dial, knurled edge, and engraved 25·1·2027 case back.
              </p>
            </div>
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#98ABA2]">
              TEMPUS FUGIT // LIVE SYNC
            </span>
          </div>

          <Reveal>
            <div className="bg-transparent">
              <LazyDoomsdayWatch />
            </div>
          </Reveal>
        </div>
      </section>

      {/* 9. FAQ ACCORDION (RIGHT BEFORE CONTACT FOOTER) */}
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

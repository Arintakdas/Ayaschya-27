import type { Metadata } from 'next';
import { csvDb } from '@/lib/db';
import { getDriveGalleryPhotos } from '@/lib/drive-gallery-photos';
import { HazardDivider } from '@/components/ui/HazardDivider';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Gallery',
  description: 'Moments, arenas, and bunker archives from GCETTS Ayaschya and Texavision.',
};

const ASSET_SHOWCASE = [
  { title: 'Decode', category: 'Technical', imageUrl: '/asset/DECODE.webp' },
  { title: 'Tech Quiz', category: 'Technical', imageUrl: '/asset/TECH%20QUIZ.webp' },
  { title: 'Aptitude', category: 'Technical', imageUrl: '/asset/APTITUDE.webp' },
  { title: 'Carrom', category: 'Arena', imageUrl: '/asset/CARROM.webp' },
  { title: 'Treasure Hunt', category: 'Campus', imageUrl: '/asset/treasure.webp' },
  { title: 'E-Football', category: 'Esports', imageUrl: '/asset/E-FOOTBALL.webp' },
  { title: 'Arm Wrestling', category: 'Arena', imageUrl: '/asset/ARM.webp' },
  { title: 'Debate', category: 'Literary', imageUrl: '/asset/DEBATE.webp' },
  { title: "Rubik's Cube", category: 'Speedcubing', imageUrl: '/asset/RUBIK.webp' },
  { title: 'BGMI', category: 'Esports', imageUrl: '/asset/bgmi.webp' },
  { title: 'Chess', category: 'Strategy', imageUrl: '/asset/Chess.webp' },
  { title: 'Card Games', category: 'Arena', imageUrl: '/asset/Card.webp' },
  { title: 'Free Fire', category: 'Esports', imageUrl: '/asset/FREEFIRE.webp' },
  { title: 'Ludo', category: 'Arena', imageUrl: '/asset/LUDO.webp' },
  { title: 'Table Tennis', category: 'Sports', imageUrl: '/asset/TT.webp' },
];

export default async function GalleryPage() {
  const [items, drivePhotos] = await Promise.all([
    csvDb.gallery.listActive().catch(() => []),
    getDriveGalleryPhotos().catch(() => []),
  ]);

  const driveItems = drivePhotos.map((photo) => ({
    id: photo.id,
    title: photo.title,
    caption: 'Live Drive Archive // Ayaschya 27',
    category: photo.category,
    imageUrl: photo.imageUrl,
    altText: `${photo.title} — Ayaschya 27 gallery photo`,
  }));

  const fallbackShowcase = ASSET_SHOWCASE.map((a, idx) => ({
    id: `asset-${idx}`,
    title: a.title,
    caption: 'Ayaschya 27 Official Arena Showcase',
    category: a.category,
    imageUrl: a.imageUrl,
    altText: `${a.title} arena visual`,
  }));

  const displayItems = [
    ...driveItems,
    ...(items.length > 0 ? items : fallbackShowcase),
  ];

  return (
    <div className="py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-glow">
          ARCHIVE FEED
        </p>
        <h1 className="mt-2 font-sans text-3xl font-bold text-ink sm:text-5xl">
          Gallery
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-muted">
          Arena visuals and snapshots from GCETTS techfest. Additional photos can be added via the Admin portal.
        </p>
      </div>

      <HazardDivider label="VISUAL ARCHIVES" />

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {displayItems.map((item) => (
            <figure
              key={item.id}
              className="group overflow-hidden rounded-lg border border-border bg-card transition-all duration-300 hover:-translate-y-1 hover:border-glow/60"
            >
              <div className="aspect-[3/2] w-full overflow-hidden bg-bg">
                <img
                  src={item.imageUrl}
                  alt={item.altText}
                  width={640}
                  height={420}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />
              </div>
              <figcaption className="p-4">
                <span className="font-mono text-[10px] uppercase tracking-wider text-glow">
                  {item.category}
                </span>
                <h2 className="mt-1 font-sans text-lg font-bold text-ink">{item.title}</h2>
                <p className="mt-1 text-xs text-muted">{item.caption}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
    </div>
  );
}

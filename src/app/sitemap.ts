import type { MetadataRoute } from 'next';
import { csvDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://ayaschya.gcetts.ac.in';
  const staticRoutes = ['', '/events', '/about', '/gallery', '/contact', '/privacy', '/terms'].map(
    (route) => ({
      url: `${appUrl}${route}`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: route === '' ? 1 : 0.8,
    })
  );

  const games = await csvDb.games.listActive().catch(() => []);

  const gameRoutes = games.map((g) => ({
    url: `${appUrl}/events/${g.slug}`,
    lastModified: new Date(g.updatedAt),
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }));

  return [...staticRoutes, ...gameRoutes];
}

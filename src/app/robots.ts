import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://ayaschya.gcetts.ac.in';
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/student/', '/admin/', '/master/', '/api/'],
    },
    sitemap: `${appUrl}/sitemap.xml`,
  };
}

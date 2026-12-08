import type { Metadata } from 'next';
import { Space_Grotesk, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from '@/components/layout/ThemeProvider';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { getOrganizersByWing, getSiteSettings } from '@/lib/site-data';

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space-grotesk',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://ayaschya.gcetts.ac.in';

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: 'Ayaschya 27 | GCETTS Annual Techfest — Texavision 2k27',
    template: '%s | Ayaschya 27 — GCETTS',
  },
  description:
    'Ayaschya 27 is the annual techfest of Government College of Engineering & Textile Technology, Serampore (GCETTS), presented under Texavision 2k27. Theme: Avengers: Doomsday.',
  keywords: [
    'GCETTS techfest',
    'college techfest West Bengal',
    'Ayaschya 27',
    'Texavision 2k27',
    'Serampore engineering fest',
    'GCETTS',
  ],
  alternates: {
    canonical: '/',
    languages: {
      en: '/',
      bn: '/?lang=bn',
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: appUrl,
    siteName: 'Ayaschya 27',
    title: 'Ayaschya 27 | GCETTS Annual Techfest — Texavision 2k27',
    description:
      'Enter the Doomsday bunker at GCETTS Serampore. 19 tech & gaming arenas under Texavision 2k27.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Ayaschya 27 | GCETTS Annual Techfest',
    description: 'Avengers: Doomsday — Annual Techfest of GCETTS under Texavision 2k27.',
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [settings, organizers] = await Promise.all([
    getSiteSettings(),
    getOrganizersByWing(),
  ]);

  const orgJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'EducationalOrganization',
    name: settings.college_name,
    url: appUrl,
    address: {
      '@type': 'PostalAddress',
      streetAddress: '12 William Carey Road, Serampore',
      addressLocality: 'Hooghly',
      addressRegion: 'West Bengal',
      postalCode: '712201',
      addressCountry: 'IN',
    },
  };

  return (
    <html lang="en" className={`${spaceGrotesk.variable} ${jetbrainsMono.variable} dark`} suppressHydrationWarning>
      <body className="flex min-h-screen flex-col antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
        />
        <ThemeProvider>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-glow focus:px-4 focus:py-2 focus:font-mono focus:text-xs focus:font-bold focus:text-[#040c09]"
          >
            Skip to main content
          </a>
          <SiteHeader texavisionUrl={settings.texavision_url} />
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <SiteFooter settings={settings} organizers={organizers} />
        </ThemeProvider>
      </body>
    </html>
  );
}

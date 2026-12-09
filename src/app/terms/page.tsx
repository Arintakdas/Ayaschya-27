import type { Metadata } from 'next';
import { getSiteSettings } from '@/lib/site-data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Terms of Service',
  description: 'Participation rules, code of conduct, and payment terms for Ayaschya 27 at GCETTS.',
};

export default async function TermsPage() {
  const settings = await getSiteSettings();
  return (
    <article className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <p className="font-mono text-xs uppercase tracking-widest text-glow">
        {'//'} CODE OF CONDUCT &amp; TERMS
      </p>
      <h1 className="font-sans text-3xl font-bold text-ink sm:text-4xl">
        Terms of Service
      </h1>
      <div className="space-y-4 rounded-xl border border-border bg-card p-6 text-sm leading-relaxed text-silver-green">
        <p>
          Participation in {settings.site_title} ({settings.fest_subtitle}) is governed by the{' '}
          {settings.committee_name}. Valid college ID and an authentic ML-DSA-65 signed QR pass
          are required for campus check-in.
        </p>
        <p>
          <strong className="text-ink">Fair Play:</strong> Any tampering, emulator abuse,
          multi-accounting, or unsportsmanlike conduct results in immediate disqualification
          without refund.
        </p>
        <p>
          <strong className="text-ink">Payments &amp; Refunds:</strong> Entry fees are processed via
          Razorpay hosted checkout. Refunds above the committee threshold require dual Master
          launch-key approval under our 2-person rule.
        </p>
      </div>
    </article>
  );
}

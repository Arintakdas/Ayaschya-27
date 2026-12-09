import type { Metadata } from 'next';
import { getSiteSettings } from '@/lib/site-data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Privacy Policy (DPDP Act)',
  description: 'Data protection, privacy, and India DPDP Act 2023 compliance for Ayaschya 27.',
};

export default async function PrivacyPage() {
  const settings = await getSiteSettings();
  return (
    <article className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <p className="font-mono text-xs uppercase tracking-widest text-glow">
        {'//'} INDIA DPDP ACT 2023 COMPLIANCE
      </p>
      <h1 className="font-sans text-3xl font-bold text-ink sm:text-4xl">
        Privacy Policy
      </h1>
      <div className="space-y-4 rounded-xl border border-border bg-card p-6 text-sm leading-relaxed text-silver-green">
        <p>
          <strong className="text-ink">Data Fiduciary:</strong> {settings.committee_name},{' '}
          {settings.college_name}, {settings.college_address}.
        </p>
        <p>
          <strong className="text-ink">Purpose of Processing:</strong> We collect only your name,
          email, phone number, college, department, year, and event registrations to issue
          ML-DSA-65 signed event passes, coordinate teams, and process Razorpay entry fees.
          We never store card numbers or UPI PINs.
        </p>
        <p>
          <strong className="text-ink">End-to-End Encrypted Messages:</strong> Messages sent from the
          Student Portal to organisers are encrypted in your browser using hybrid ML-KEM-768 +
          X25519 + AES-256-GCM. The server stores ciphertext only; administrators cannot search,
          index, or recover your plaintext messages if organiser keys are lost.
        </p>
        <p>
          <strong className="text-ink">Your Rights (DPDP Act):</strong> Inside the Student Portal,
          you can export a machine-readable JSON copy of all personal data held about you, or
          request immediate account anonymization and deletion at any time.
        </p>
      </div>
    </article>
  );
}

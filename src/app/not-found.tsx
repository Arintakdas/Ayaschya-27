import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center justify-center px-4 py-24 text-center">
      <p className="font-mono text-xs uppercase tracking-widest text-glow">
        404 // SECTOR NOT FOUND
      </p>
      <h1 className="mt-3 font-sans text-4xl font-bold text-ink">
        Page Not Found
      </h1>
      <p className="mt-3 text-sm text-muted">
        The requested bunker coordinate does not exist in Ayaschya 27.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-md bg-glow px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-[#040c09]"
      >
        Return Home
      </Link>
    </div>
  );
}

import crypto from 'node:crypto';

export function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyOriginHeader(request: Request): boolean {
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  if (!origin) return true; // same-origin non-browser or curl with CSRF token
  if (!host) return false;
  try {
    const originUrl = new URL(origin);
    return originUrl.host === host;
  } catch {
    return false;
  }
}

export function verifyCsrfToken(sessionCsrf: string, providedCsrf: string | null): boolean {
  if (!providedCsrf) return false;
  return safeEqual(sessionCsrf, providedCsrf);
}

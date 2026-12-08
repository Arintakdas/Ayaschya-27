# SECURITY.md — Ayaschya 27 Security & Safety Checklist

Target grade: **A+** on securityheaders.com & SSL Labs, **100+** on Mozilla Observatory.

| Control | Status | Implementation |
|---|---|---|
| Strict Nonce-Based CSP (no inline scripts) | Implemented | `src/middleware.ts` (`script-src 'self' 'nonce-...' 'strict-dynamic'`, `object-src 'none'`, `frame-ancestors 'none'`) |
| HSTS Preload | Implemented | `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload` |
| X-Content-Type-Options / X-Frame-Options | Implemented | `nosniff`, `DENY` |
| Referrer-Policy / Permissions-Policy | Implemented | `strict-origin-when-cross-origin`, restricted camera/payment |
| COOP / CORP | Implemented | `same-origin` |
| Portal `noindex, no-store` | Implemented | `X-Robots-Tag: noindex, nofollow, noarchive` + `Cache-Control: no-store` on `/student/*`, `/admin/*`, `/master/*`, `/api/*` |
| Hybrid PQ Key Exchange at Edge (X25519MLKEM768) | Edge / TLS Config | Configured at Cloudflare / NGINX / Vercel edge TLS termination |
| FIPS 203 ML-KEM-768 & FIPS 204 ML-DSA-65 | Implemented | `@noble/post-quantum` (`src/lib/security/pq-crypto.ts`) |
| ML-DSA Signed QR Tickets | Implemented | `src/app/api/student/register/route.ts` & `src/app/api/admin/checkin/route.ts` |
| Hash-Chained, ML-DSA Signed Audit Log | Implemented | `src/lib/security/audit.ts` + `/api/master/audit/verify` |
| Browser E2E Encryption (ML-KEM-768 + X25519 + AES-256-GCM) | Implemented | `hybridEncryptMessage` in `src/lib/security/pq-crypto.ts`; server stores ciphertext only |
| Argon2id Password Hashing | Implemented | `src/lib/security/password.ts` (64 MiB, t=3, p=1) |
| Portal Session & Role Isolation | Implemented | Separate cookies (`ayaschya_student_sess`, `ayaschya_admin_sess`, `ayaschya_master_sess`), `httpOnly`, `Secure`, `SameSite=Lax`, short TTL |
| Admin TOTP MFA | Implemented | `otpauth` 6-digit TOTP in `/api/auth/admin/login` |
| Master Hardware Key (WebAuthn/FIDO2) | Implemented | `@simplewebauthn/server` + `@simplewebauthn/browser`; no shared password |
| Master 2-Person Rule | Implemented | `src/lib/security/two-person.ts` & `/api/master/approvals` |
| Master Recovery (Shamir 2-of-3) | Implemented | `src/lib/security/shamir.ts` over GF(256) |
| Razorpay Webhook HMAC-SHA256 | Implemented | `src/lib/security/razorpay.ts` (`timingSafeEqual`); no card/UPI stored |
| Rate Limiting, CSRF, Zod | Implemented | `rate-limit.ts`, `csrf.ts`, `validation.ts` |
| India DPDP Act 2023 | Implemented | Explicit consent, `/api/student/dpdp/export`, `/api/student/dpdp/delete`, `/privacy` |
| CI Security (npm audit, Dependabot, secret scan) | Implemented | `.github/workflows/ci.yml` & `.github/dependabot.yml` |

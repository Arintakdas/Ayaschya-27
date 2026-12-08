# STRIDE Threat Model — Ayaschya 27

## 1. Spoofing Identity
- **Threats**: Forged student/admin/master sessions; forged QR event passes; forged Razorpay webhooks.
- **Mitigations**:
  - Separate `httpOnly`/`Secure`/`SameSite=Lax` cookies per portal with HMAC-SHA256 hashed session tokens.
  - Admin requires Argon2id + TOTP MFA; Master requires WebAuthn/FIDO2 hardware security key (no password).
  - QR tickets signed with FIPS 204 ML-DSA-65; verified server-side on check-in.
  - Razorpay webhooks verified via HMAC-SHA256 with `crypto.timingSafeEqual`.

## 2. Tampering with Data
- **Threats**: Modifying audit logs to hide unauthorized payouts or role changes; tampering with game fees or registration state.
- **Mitigations**:
  - `AuditLog` is append-only, hash-chained (`prevHash -> entryHash` via SHA-256), and signed with ML-DSA-65.
  - `/api/master/audit/verify` recomputes the entire chain and verifies every ML-DSA-65 signature.
  - Strict `zod` schema validation on every API route; CSRF token + Origin verification on all mutations.

## 3. Repudiation
- **Threats**: Master operator denying they initiated or approved a payout or role change.
- **Mitigations**:
  - Every Master login, approval request, and approval decision records actor ID, WebAuthn credential ID, and timestamp in the ML-DSA signed audit log.
  - 2-person rule prevents self-approval (`requestedById !== approvedById`).

## 4. Information Disclosure
- **Threats**: Server/DB compromise exposing student-to-organiser messages; search engines indexing private portals; XSS leaking tokens.
- **Mitigations**:
  - E2E messages encrypted in-browser with hybrid ML-KEM-768 + X25519 + AES-256-GCM; server stores ciphertext only. (Admins cannot search or recover plaintext.)
  - Strict nonce-based CSP (`script-src 'self' 'nonce-...' 'strict-dynamic'`), `httpOnly` cookies, `X-Robots-Tag: noindex, nofollow`, `Cache-Control: no-store`.

## 5. Denial of Service
- **Threats**: Brute-force login/signup floods; 3D WebGL crashing low-power devices.
- **Mitigations**:
  - Sliding-window rate limiting on auth & signup endpoints (`src/lib/security/rate-limit.ts`).
  - Automatic static SVG fallback for the 3D Doomsday Clock on low-core devices or `prefers-reduced-motion`.

## 6. Elevation of Privilege
- **Threats**: Student accessing Admin/Master routes; Admin attempting payouts, refunds, or role changes.
- **Mitigations**:
  - Server-side `getPortalSession(Role.*)` checks on every portal page and API endpoint.
  - Admin portal has zero payout or role-management endpoints; those exist exclusively under `/api/master/*` behind WebAuthn + 2-person approval.

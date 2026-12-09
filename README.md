# Ayaschya 27 — GCETTS Annual Techfest Platform

Official web platform for **Ayaschya 27**, the annual techfest of **Government College of Engineering & Textile Technology, Serampore (GCETTS)** (`12 William Carey Road, Serampore, Hooghly, West Bengal 712201`), presented under **Texavision 2k27** by the **G.C.E.T.T.S Students' Activity & Welfare Committee 2K26-27**.  
Fest Theme: **Avengers: Doomsday** (stormy dark-green sky, glowing emerald accents, bunker-terminal UI).

---

## Phase 1 — Architecture & Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| Framework | Next.js 15 (App Router, TypeScript) | SSR public pages, SEO routes, isolated portal routes & APIs |
| Styling | Tailwind CSS + `Space Grotesk` / `JetBrains Mono` | Dark-only stormy green theme, hazard dividers, WCAG 2.2 AA |
| Database | RFC 4180 CSV Engine (`data/*.csv`) | Zero-dependency atomic CSV tables with per-table write locks |
| Post-Quantum Crypto | `@noble/post-quantum` (ML-KEM-768, ML-DSA-65), `@noble/curves` (X25519) | E2E browser encryption, signed QR passes, signed audit chain |
| Authentication | `argon2` (Argon2id), `otpauth` (TOTP), `@simplewebauthn/server` (FIDO2) | Separate cookies & auth tiers per portal |
| Payments | Razorpay Hosted Checkout + HMAC-SHA256 webhook | PCI-free payment verification |
| Testing | Vitest + Playwright | Unit security tests & E2E smoke checks |

---

## Phase 2 — Complete Project File Structure

```text
Ayaschya/
├── .github/
│   ├── dependabot.yml                 # Automated weekly dependency security updates
│   └── workflows/
│       └── ci.yml                     # CI: seed, typecheck, lint, Vitest, npm audit
├── data/                              # CSV database tables (pre-seeded & runtime)
│   ├── approvals.csv                  # Master 2-person rule approval queue
│   ├── audit_log.csv                  # Append-only hash-chained, ML-DSA signed log
│   ├── dpdp_requests.csv              # India DPDP Act export/deletion audit records
│   ├── encrypted_messages.csv         # E2E ciphertext-only student->organiser messages
│   ├── gallery.csv                    # Admin-managed gallery entries
│   ├── games.csv                      # 19 seeded games (venue/time/date TBA by default)
│   ├── organizers.csv                 # Committee wings & Class Representatives
│   ├── registrations.csv              # Student registrations + ML-DSA signed QR codes
│   ├── sessions.csv                   # Isolated portal sessions (hashed tokens + CSRF)
│   ├── settings.csv                   # Editable site, address, copyright & E2E settings
│   ├── transactions.csv               # Razorpay payment & refund ledger
│   ├── users.csv                      # Student, Admin, and Master operator accounts
│   └── webauthn_credentials.csv       # FIDO2 hardware keys for Master Vault
├── public/
│   └── asset/                         # Optimized WebP game banners & hero/sky assets
│       ├── ayaschya27-title.png       # Transparent metallic Ayaschya 27 title banner
│       ├── doomsday-hero.png          # Boxless floating 3D-tilt hero sentinel
│       ├── storm-bg.jpg               # Stormy dark-green sky background
│       └── *.webp                     # 18 compressed WebP game & arena visuals
├── scripts/
│   └── seed-csv.ts                    # Seeds data/*.csv with 19 games & defaults
├── src/
│   ├── middleware.ts                  # Nonce CSP, HSTS preload, COOP/CORP, portal noindex/no-store
│   ├── app/
│   │   ├── globals.css                # Dark stormy green tokens, GPU-composited sky, hazard stripes
│   │   ├── layout.tsx                 # Fonts, global SEO metadata, EducationalOrganization JSON-LD
│   │   ├── not-found.tsx              # Custom 404 bunker coordinate page
│   │   ├── opengraph-image.tsx        # Dynamic 1200x630 Open Graph / Twitter card
│   │   ├── robots.ts                  # Disallows /student/, /admin/, /master/, /api/
│   │   ├── sitemap.ts                 # Dynamic XML sitemap including all active games
│   │   ├── page.tsx                   # Home: hero title, typing terminal, 3D-tilt sentinel, games
│   │   ├── events/
│   │   │   ├── page.tsx               # 3-column Games & Activities grid (TBA until set)
│   │   │   └── [slug]/page.tsx        # Event detail page with Event & BreadcrumbList JSON-LD
│   │   ├── about/page.tsx             # Committee 2K26-27 wings & Class Representative cards
│   │   ├── gallery/page.tsx           # Official arena visual archive
│   │   ├── contact/page.tsx           # DB-driven campus & wing contacts
│   │   ├── privacy/page.tsx           # India DPDP Act 2023 privacy notice
│   │   ├── terms/page.tsx             # Participation & refund terms
│   │   ├── student/
│   │   │   ├── login/page.tsx         # Shared Doomsday Games shell + Student login/signup
│   │   │   └── page.tsx               # Student dashboard: register, QR pass, E2E msg, DPDP
│   │   ├── admin/
│   │   │   ├── login/page.tsx         # Shared Doomsday Games shell + Admin MFA login
│   │   │   └── page.tsx               # Admin console: QR check-in, game & footer settings
│   │   ├── master/
│   │   │   ├── login/page.tsx         # Launch-Key Vault: WebAuthn FIDO2 + Shamir 2-of-3 recovery
│   │   │   └── page.tsx               # Master console: 2-person approvals & audit chain verifier
│   │   └── api/
│   │       ├── auth/
│   │       │   ├── logout/route.ts
│   │       │   ├── student/{login,signup,verify}/route.ts
│   │       │   ├── admin/login/route.ts
│   │       │   └── master/{shamir-recover,webauthn/options,webauthn/verify}/route.ts
│   │       ├── student/{register,messages,dpdp/export,dpdp/delete}/route.ts
│   │       ├── admin/{checkin,games,settings}/route.ts
│   │       ├── master/{approvals,audit/verify}/route.ts
│   │       └── payments/razorpay/webhook/route.ts
│   ├── components/
│   │   ├── artwork/{BrandLogos,GameIcon}.tsx
│   │   ├── auth/{LoginShell,StudentAuthForm,AdminAuthForm,MasterVaultForm}.tsx
│   │   ├── hero/{DoomsdayClock,TypingTerminal}.tsx
│   │   ├── layout/{SiteHeader,SiteFooter,ThemeProvider}.tsx
│   │   ├── portals/{StudentPortalClient,AdminPortalClient,MasterPortalClient}.tsx
│   │   └── ui/HazardDivider.tsx
│   └── lib/
│       ├── csv-db.ts                  # RFC 4180 CSV parser/serializer & Vercel /tmp fallback
│       ├── db.ts                      # Typed repository over data/*.csv
│       ├── game-media.ts              # Game slug -> optimized /asset/*.webp mapping
│       ├── site-data.ts               # Server data loaders for settings, games, organizers
│       ├── types.ts                   # Domain enums and record interfaces
│       └── security/
│           ├── audit.ts               # Hash-chained + ML-DSA-65 signed audit log
│           ├── csrf.ts                # Origin/Host & constant-time CSRF verification
│           ├── password.ts            # Argon2id hashing & verification
│           ├── pq-crypto.ts           # ML-KEM-768, ML-DSA-65, X25519 + AES-256-GCM
│           ├── rate-limit.ts          # Sliding-window endpoint rate limiter
│           ├── razorpay.ts            # HMAC-SHA256 webhook & payment verification
│           ├── session.ts             # Isolated per-portal httpOnly cookie sessions
│           ├── shamir.ts              # GF(256) Shamir 2-of-3 secret sharing
│           ├── two-person.ts          # Master 2-person approval rule enforcement
│           ├── validation.ts          # Zod schemas for all API payloads
│           └── webauthn-challenge.ts  # Ephemeral FIDO2 challenge store
├── tests/
│   ├── unit/security.test.ts          # 13 Vitest tests (Auth, PQ E2E, 2-person, Shamir, CSV)
│   └── e2e/public-and-portals.spec.ts # Playwright smoke tests
├── .env.example                       # Environment variable template
├── .gitignore                         # Excludes node_modules, .next, .env, raw asset/
├── docker-compose.yml                 # Single-container web service with ./data volume
├── Dockerfile                         # Multi-stage Node 22 Alpine standalone image
├── next.config.ts                     # Standalone output, AVIF/WebP config
├── package.json
├── playwright.config.ts
├── SECURITY.md                        # Security controls & header checklist
├── STRIDE_THREAT_MODEL.md             # Threat model across all 6 STRIDE categories
├── tsconfig.json
├── vercel.json                        # Vercel build & data/** serverless bundle config
└── vitest.config.ts
```

---

## Phase 3 — Three Portals & Security Controls

1. **Student Portal (`/student`, `/student/login`)**
   - Argon2id signup/login with explicit India DPDP Act 2023 consent.
   - Event registration generating **ML-DSA-65 signed** QR ticket codes.
   - Browser-side **hybrid ML-KEM-768 + X25519 + AES-256-GCM** encrypted messages to organisers (server stores ciphertext only; admins cannot search or recover plaintext).
   - Self-service DPDP JSON export (`/api/student/dpdp/export`) and account deletion (`/api/student/dpdp/delete`).
2. **Admin Portal (`/admin`, `/admin/login`)**
   - Password + 6-digit TOTP MFA (`otpauth`).
   - Game schedule/venue/time/date CRUD, ML-DSA QR ticket verification check-in, and footer/address/copyright/contact editing.
   - Zero payout or role-management controls.
3. **Master Launch-Key Vault (`/master`, `/master/login`)**
   - Hardware security key (**WebAuthn / FIDO2**) required — zero shared passwords.
   - **2-Person Rule**: payouts, refunds above threshold, and role changes require a distinct second `MASTER` approver.
   - **Shamir 2-of-3** recovery key reconstruction over GF(256).
   - Full **SHA-256 hash-chained + ML-DSA-65 signed** audit log integrity verifier.

---

## Phase 4 — Local Development Setup

```bash
# 1. Install dependencies
npm install --legacy-peer-deps

# 2. Configure environment
cp .env.example .env

# 3. Seed CSV database (19 games, settings, organizers)
npm run db:seed

# 4. Run development server
npm run dev
```

Open `http://localhost:3000`.

---

## Phase 5 — Deploy to Vercel

1. Push this repository to GitHub (`https://github.com/Arintakdas/Ayaschya-27.git`).
2. Import the repository in **Vercel Dashboard** (`https://vercel.com/new`) — `vercel.json` is pre-configured to bundle `data/**` with the Next.js server functions (`installCommand: "npm install --legacy-peer-deps"`).
3. Add the environment variables from `.env.example` in **Vercel -> Project Settings -> Environment Variables**:
   - `NEXT_PUBLIC_APP_URL` (your `https://...vercel.app` or custom domain)
   - `WEBAUTHN_RP_ID` (your domain hostname, e.g. `ayaschya.gcetts.ac.in`)
   - `WEBAUTHN_ORIGIN` (your `https://...` URL)
   - `SESSION_SECRET`, `CSRF_SECRET` (64-char random hex)
   - `MLDSA_SIGNING_SEED` (64-char random hex)
   - `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
4. Or deploy directly from your terminal with Vercel CLI:
   ```bash
   npx vercel --prod
   ```

> **Note on Vercel Serverless Storage**: Because Vercel's deployment filesystem is read-only, `src/lib/csv-db.ts` automatically copies bundled `data/*.csv` into `/tmp/ayaschya-data` on Vercel (`VERCEL=1`). For persistent cross-invocation writes in production on a VPS/VM, use the Docker deployment below.

---

## Phase 6 — Deploy with Docker (Persistent `./data` CSV Volume)

```bash
cp .env.example .env
docker compose up --build -d
```

The `./data` directory is mounted into `/app/data` so all registrations, audit logs, and admin edits persist across container restarts.

---

## Phase 7 — Configuring Email & Replacing Payment QR

- **Email (Resend or Nodemailer SMTP)**:
  - Set `RESEND_API_KEY` **or** `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `EMAIL_FROM` in `.env` (or Vercel Environment Variables).
  - Confirmation emails are queued with 3 retries, logged in `data/email_logs.csv`, and protected by an `idempotencyKey` on each payment so double-clicks never send duplicate emails. Failed deliveries can be re-triggered from the Admin Payment Desk (`Resend email`).
- **Online Payment QR (`/public/payment-qr.png`)**:
  - Replace `public/payment-qr.png` directly in the repo, or upload a new PNG from **Admin Portal → Payment QR Settings**.
- **Google Sheets Database (Optional Cloud Persistence for Vercel)**:
  - **Option A (Google Sheets API v4)**: Set `GOOGLE_SHEETS_SPREADSHEET_ID`, `GOOGLE_SERVICE_ACCOUNT_EMAIL`, and `GOOGLE_PRIVATE_KEY` in Vercel Environment Variables and share your Google Sheet with the service account email.
  - **Option B (Google Apps Script)**: Open **Extensions → Apps Script** in your Google Sheet, paste `scripts/google-apps-script.gs`, deploy as a Web App, and set `GOOGLE_SHEETS_WEBAPP_URL` + `GOOGLE_SHEETS_WEBAPP_SECRET`.

---

## Phase 8 — Testing & Verification

```bash
npm run typecheck   # TypeScript strict check
npm run lint        # Next.js ESLint check
npm test            # Vitest security, PQ crypto, Shamir, 2-person & CSV suite
npm run build       # Production Next.js build
npm run test:e2e    # Playwright end-to-end smoke checks
```

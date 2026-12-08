# Ayaschya 27 — GCETTS Annual Techfest (Texavision 2k27)

Annual techfest platform for **Government College of Engineering & Textile Technology, Serampore** (`12 William Carey Road, Serampore, Hooghly, West Bengal 712201`), presented under **Texavision 2k27** by the **G.C.E.T.T.S Students' Activity & Welfare Committee 2K26-27**. Theme: **Avengers: Doomsday**.

## Stack
- **Framework**: Next.js 15 (App Router, TypeScript)
- **Database**: CSV-file database (`data/*.csv` via RFC 4180 engine in `src/lib/csv-db.ts` & `src/lib/db.ts`) — zero external database server required
- **Styling & 3D**: Tailwind CSS, `@react-three/fiber`, `three`
- **Post-Quantum & Auth**: `@noble/post-quantum` (ML-KEM-768, ML-DSA-65), `@noble/curves` (X25519), `argon2`, `otpauth`, `@simplewebauthn/server`
- **Testing**: Vitest + Playwright

## Quick Start (Local)
1. Copy environment variables:
   ```bash
   cp .env.example .env
   ```
2. Install dependencies and seed the CSV tables (`data/*.csv` with 19 games, settings, and organizers):
   ```bash
   npm install --legacy-peer-deps
   npm run db:seed
   ```
3. Run development server:
   ```bash
   npm run dev
   ```

## Deployment
### Docker (persistent `./data` CSV volume)
```bash
docker compose up --build -d
```

### Vercel
Configure environment variables from `.env.example` and enable hybrid PQ key exchange (`X25519MLKEM768`) at the edge.

## Verification
```bash
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
```

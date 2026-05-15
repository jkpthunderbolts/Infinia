# Decisions Log — Case 1: Campus Lost & Found

## Stack

| Choice | Why |
|--------|-----|
| **Next.js 16 (App Router)** | Single repo for UI + API; fast to deploy on Vercel; great mobile performance. |
| **Prisma + SQLite** | Zero-config local dev; judges can run `npm run dev` immediately. For production, point `DATABASE_URL` at Neon/Postgres (same schema). |
| **Tailwind CSS v4** | Rapid, consistent styling; dark feed aesthetic inspired by social apps. |
| **Images via URL / base64** | Seed uses Picsum URLs; uploads stored as data URLs in DB for prototype simplicity (no Cloudinary account required). |

## Authentication

**Email + password with HTTP-only JWT cookie** (7-day session).

- **Why not OAuth?** Case asks for a sensible approach or justification for skipping. For a 1-day prototype, college SSO integration is out of scope; email/password is familiar and demo-friendly.
- **Why not anonymous posts?** Claim/confirm flow needs identity so posters know who to trust and duplicate claims are attributable.
- **Demo account:** `aisha@college.edu` / `demo1234` (from seed).

## Matching logic

Weighted score (0–100%) comparing a **LOST** post to **FOUND** posts (and vice versa):

1. **Category match** (+35%) — Wallet vs Wallet, etc.
2. **Title keyword overlap** (+ up to 25%)
3. **Description overlap** (+ up to 20%)
4. **Location wording** (+ up to 15%) — token overlap on place names
5. **Event date proximity** (+ up to 15%) — same day scores highest

Matches below **25%** are hidden. Shown after posting and on item detail pages.

## Claim & confirm UX

1. Non-poster taps **Submit claim** with a proof message.
2. Item status → `CLAIM_PENDING`; poster sees all pending claims.
3. Poster **Approve** → that claim wins, item `RESOLVED`, other pending claims auto-**Rejected** (handles two people claiming the same item).
4. Poster **Decline** → only that claim rejected; if no pending claims remain, item returns to `OPEN`.

## Deployment notes

- **Vercel:** Set `DATABASE_URL` to a hosted Postgres URL; run migrations + seed once. SQLite file DB does not persist on serverless.
- **Render:** Can use SQLite with persistent disk or Postgres.

## Stretch goals (not implemented)

- Email/push notifications on match
- Perceptual image hash similarity
- WhatsApp share links

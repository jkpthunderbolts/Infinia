# FoundU — Campus Lost & Found Portal

**Case 1 · Full-Stack App Development** — A student-friendly lost & found app with smart matching and a claim/confirm flow.

![Stack](https://img.shields.io/badge/Next.js-16-black) ![Prisma](https://img.shields.io/badge/Prisma-SQLite-2D3748)

## Live demo

> Deploy to Vercel and add your URL here after `vercel deploy`.

## Features

- Post **Lost** or **Found** items with photo, description, location, and date
- Instagram-style **card feed** with filters and search
- **Match suggestions** when opposite-type posts look similar
- **Claim flow**: student claims → poster approves or declines (handles multiple claimants)
- **15 seeded items** + demo login for judges

## Quick start

```bash
npm install
npx prisma db push
npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

**Demo login:** `aisha@college.edu` / `demo1234`

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run db:seed` | Reset & seed sample data |

## Walkthrough (for video)

1. Sign in as Aisha (`aisha@college.edu` / `demo1234`)
2. Post a **Lost** wallet — see **match %** with an existing Found post
3. Open the matched Found item → **Submit claim**
4. Sign in as Rohan → open your Found post → **Approve** claim → item marked returned

## Repo structure

```
src/app/api/     # REST API (auth, items, claims)
src/lib/         # Prisma, auth, matching engine
prisma/          # Schema + seed
DECISIONS.md     # Stack, auth, matching rationale
```

## Author

GitHub: [@jkpthunderbolts](https://github.com/jkpthunderbolts)

## License

MIT

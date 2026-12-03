# 🎄 Coinstash Xmas Party 2026

The party app for the Coinstash Christmas party: **Thu 11 Dec 2026, 10:00am AEST**.

Staff log in with their `@coinstash.com.au` email to:

- 🎁 **Secret Santa** (live now): see who you're buying for, read their wishlist and tick off "gift bought"
- 🏆 **Award voting**: Whale of the Year, Paper Hands, Gas Fee Award… *(coming)*
- 🧠 **Coinstash Quiz**: live, host-run, big-screen mode *(coming)*
- 📸 **Photo Bingo**, timed **Drops** and a **Sats leaderboard** *(coming)*

## Stack

| | |
|---|---|
| Framework | Next.js 16 (App Router, Cache Components), TypeScript |
| Styling | Tailwind CSS v4 + Framer Motion |
| Backend | Supabase (Postgres, Auth, RLS) |
| Hosting | Vercel |

## Local development

```bash
cp .env.example .env.local   # fill in the publishable key from Supabase → Settings → API
npm install
npm run dev
```

## How access is enforced

- **Staff only:** a trigger on `auth.users` rejects any email that isn't `@coinstash.com.au`. The sign-up form checks too, but the database is the source of truth.
- **Admin:** `josh@coinstash.com.au` is made admin on sign-up. Users can't change their own `role` (enforced with column-level grants).
- **Email confirmation is off:** Supabase's built-in mailer only delivers to org members. Because of that, the admin page lists every sign-up so the admin can spot anyone who shouldn't be there, and locked-out staff ask the admin for a temporary password (`admin_set_password()`) instead of using an email reset.
- **Secret Santa privacy:** row-level security means you can only read *your own* pairing. Admins run the draw via `run_santa_draw()` but can't see who has whom.
- **The draw:** shuffles everyone who opted in into one single loop (A→B→C→…→A). Nobody draws themselves, and with 3+ people nobody ends up in a two-person swap.

## Database

Migrations live in `supabase/migrations/`. After changing the schema, regenerate types:

```bash
npx supabase gen types typescript --project-id yfcoczniutsvfntehwqj > src/types/database.ts
```

## Branching

- `main`: production (auto-deploys on Vercel)
- `develop`: staging/preview
- `feature/*`, `fix/*`, `chore/*`: PR into `develop`

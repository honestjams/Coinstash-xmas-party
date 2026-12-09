# 🎄 Coinstash Xmas Party 2026

The party app for the Coinstash Christmas party: **Thu 11 Dec 2026, 10:00am AEST**.

Staff log in with their `@coinstash.com.au` email to:

- 🎁 **Secret Santa** (live now): see who you're buying for, read their wishlist and tick off "gift bought"
- 🏆 **The Stashies** (award voting): MVP of 2026, Slack Legend, Snack Bandit, the "This Is Fine" Award… one vote per award, revealed one by one on the big screen
- 🧠 **Coinstash Quiz**: live and host-run. Everyone answers on their phone, the question shows on the big screen, and faster right answers score more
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
- **Every sign-up needs approval:** new accounts start as `pending` and only see a waiting screen. Row-level security hides everything else from them, including other profiles, settings, Santa, votes and the quiz. The admin approves or rejects them in **Admin → People**. Rejecting or deleting removes the account and, by default, adds the email to `blocked_emails` so it can't sign up again.
- **Email confirmation is off:** Supabase's built-in mailer only delivers to org members, so the approval step is what keeps strangers out. Locked-out staff ask the admin for a temporary password (`admin_set_password()`) instead of using an email reset.
- **Secret Santa privacy:** row-level security means you can only read *your own* pairing. Admins run the draw via `run_santa_draw()` but can't see who has whom.
- **The draw:** shuffles everyone who opted in into one single loop (A→B→C→…→A). Nobody draws themselves, and with 3+ people nobody ends up in a two-person swap.

## Running the day

| What | Where |
| --- | --- |
| Approve sign-ups, reset passwords, delete/block | `/admin` (People) |
| Santa draw, budget and note | `/admin/santa` |
| Open/close voting, reveal winners | `/admin/awards` |
| Host the quiz, add/edit questions | `/admin/quiz` |
| Drops schedule, settle guesses, give/take Sats, remove photos | `/admin/game` |
| Big screen: Sats leaderboard | `/screen/leaderboard` |
| Big screen: award ceremony | `/screen/awards` |
| Big screen: live quiz | `/screen/quiz` |

Open the big-screen pages on a laptop plugged into the TV, logged in as any approved account. They update by themselves.

- **Awards:** votes are secret, even from the admin, until each award is revealed. Revealing an award closes voting. Ties produce joint winners. "Reset reveals" is there for a rehearsal.
- **Quiz:** answers are hidden from players until the host reveals them. A player's first tap is final. Correct answers score 500–1,000 points depending on speed. "Reset quiz" wipes every answer and score.

### Game day: Sats and drops

Everything people do earns Sats, shown on `/leaderboard`. Quiz points count as 1 Sat per 10 points.

| Time (AEST) | Drop | How it pays |
| --- | --- | --- |
| 10:00–13:00 | 🧱 Genesis Block | +100 for checking in |
| 10:00–16:30 | 📸 Photo Bingo | 50 per square, 200 per line, bonuses for first line / full card |
| 10:00–16:30 | 🕵️ Secret Missions | Each person gets 3; a named witness confirms before Sats pay |
| 10:30–11:30 | 🔮 Price Oracle | Guess BTC (AUD) at 4pm. **Admin settles after 4pm** with the real price |
| 11:30–12:30 | 🧠 Seed Phrase Recall | 30s to memorise 12 words; 50 per word, +400 for all 12 |
| 12:30–14:00 | 🪂 Airdrop or Rug? | One click: 10% whale +1,500, 50% +500, 40% rugged −300 |
| 14:30–15:00 | 💎 Diamond Hands | Run in the room; admin gives Sats from the Game tab |
| 15:00–15:45 | 🍬 Guess the Market Cap | Guess the lollies in the jar. **Admin settles** with the real count |
| 16:00–16:30 | 🎄 HODL Check | Run in the room; admin gives Sats from the Game tab |

Guessing drops pay 1,000 / 600 / 400 to the three closest guesses and 50 to everyone else who entered. Settling again with a corrected answer replaces the payouts.

Drops open and close on their own. On the Game tab, **Open now** and **Close now** shift a drop's times, and **Edit times** sets them exactly. Bingo photos go to a private bucket and are only visible to approved staff. Removing a photo also takes back the Sats for that square.

## Database

Migrations live in `supabase/migrations/`. After changing the schema, regenerate types:

```bash
npx supabase gen types typescript --project-id yfcoczniutsvfntehwqj > src/types/database.ts
```

## Branching

- `main`: production (auto-deploys on Vercel)
- `develop`: staging/preview
- `feature/*`, `fix/*`, `chore/*`: PR into `develop`

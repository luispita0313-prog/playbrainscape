# PLAYBRAINSCAPE

A daily puzzle hub built with React, TypeScript, Tailwind CSS, React Router, Supabase, and Drizzle ORM. Guest progress and daily game state are stored in the browser.

## Routes

- `/` — daily game hub, archive, streak, and guest sign-in information
- `/orbit` — 8 × 8 Star Battle
- `/alibi` — four-suspect deduction case
- `/leap` — seven-round daily free-text game with rarity scoring

Solved games provide spoiler-free 1200 × 630 landscape and 1080 × 1350 portrait PNG share cards, with live previews and clipboard/download actions.

## Development

```bash
npm ci
npm run dev
npm run typecheck
npm run build
npm run preview
```

Copy `.env.example` to `.env.local` for optional Supabase configuration:

```bash
cp .env.example .env.local
```

## Supabase

The games use built-in fallback puzzles when Supabase is not configured or a daily row is not seeded. To enable Supabase reads and Leap score submissions, set:

```text
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

The public anon key is intended for browser use; configure appropriate Row Level Security policies on the Supabase tables. Drizzle definitions for `daily_puzzles`, `daily_alibi_mysteries`, `daily_leap_puzzles`, and `leap_submissions` are in `drizzle/schema.ts`. The idempotent Leap seed statement in `drizzle/seed-leap-7days.ts` inserts seven free-text prompts for round indexes `0` through `6`; execute the exported `seedLeapSevenDays` SQL with the configured Drizzle database connection. Leap stores normalized answers in `leap_submissions` and scores each answer from earlier submissions to that round, with daily local scoring when Supabase is unavailable.

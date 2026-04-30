# Show Up Fitness

> _(formerly Lazy Fitness Planner — same product, more positive name)_

A brutally honest, no-judgment AI fitness app. Tell it your real schedule, real energy, and real equipment (none is fine). Get a weekly plan you'll actually follow.

> **Status:** Session 1 of N — landing, auth, onboarding, dashboard, and the `generate-plan` Edge Function are live. Active workout screen, post-workout feedback, reshuffle, progress charts, and achievements are stubbed for the next session.

## Stack

- React 18 + Vite + TypeScript + Tailwind v3
- Supabase (Postgres + Auth + Edge Functions, Deno runtime)
- Anthropic Claude API (`claude-sonnet-4-20250514`)
- Framer Motion, Lucide React, React Router v6, react-hot-toast, date-fns

## Local setup

```bash
cd lazy-fitness-planner
npm install
cp .env.example .env   # then fill in your Supabase project URL + anon key
npm run dev
```

## Supabase setup

1. Create a Supabase project.
2. Run the migration: paste `supabase/migrations/001_initial_schema.sql` into the SQL editor, or `supabase db push` if you have the CLI linked.
3. Set the Anthropic key as an Edge Function secret:
   ```bash
   supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
   ```
4. Deploy the function:
   ```bash
   supabase functions deploy generate-plan
   ```
5. Copy your project URL + anon key into `.env` as `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

## What works today

- `/` — landing page
- `/login` — email/password + Google OAuth
- `/onboarding` — 7-step wizard, saves profile + generates first weekly plan
- `/dashboard` — view this week's plan, regenerate, see streak/XP/progress

## What's stubbed

- `/workout/:dayId` — active workout screen
- `/workout/:dayId/done` — post-workout feedback
- `/dashboard/history` — progress charts
- `/check-in` — daily energy log
- `/achievements` — badge collection
- `/profile` — settings
- Edge Functions `reshuffle-plan` and `post-workout-feedback`

## Notes

- The app's tone is the product. Every piece of copy should sound like a slightly sarcastic, supportive friend — never a drill sergeant, never a robot, never a medical professional.
- Skip-and-reshuffle (next session) is the #1 differentiator.
- Workout names should be creative and slightly funny — never "Day 3: Chest & Triceps."

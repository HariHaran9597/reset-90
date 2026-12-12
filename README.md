# Reset 90

A 90-day glow-up and social reset app. Today has three pillars (**Body · Social · Glow**) plus a 30-second night check-in. Social reps come in four levels (initiate, connect, invite, create) and the attempt counts. There's an 🆘 reset button for spirals, a heavy-day mode, five weekly commitments with a Sunday retro, a hobby of the month, people cards, a selfie ladder, progress photos with skin ratings, a reward shop and a sealed Day-90 letter. One reminder a day at 6 PM. Five daily tasks: gym, social rep, skin + hair, went to office (Mon–Fri), night check-in. Career lives in a separate tracker on purpose.

No build step. Plain HTML/JS, deployed as a static site on Vercel.

## How it connects to Project Rebirth
Same Supabase project and the same login. Gym and protein tick themselves from Rebirth's `public.logs`. A Claude scheduled task reads both apps every Sunday morning and writes the weekly report.

## Files
- `index.html` — the whole app
- `config.js` — Supabase URL, public key, your user id, the public reminder key, optional `rebirthUrl`
- `sw.js`, `manifest.webmanifest`, `icons/` — installable app + offline support
- `lib/supabase.js` — Supabase client (vendored, same as Rebirth)
- `supabase/schema.sql` — `public.reset_logs` table, row-level security, private `reset-photos` bucket (already applied)

## Deploy
1. Vercel: Add New → Project → import `reset-90` → Framework preset "Other" → Deploy. No build command.
2. Supabase → Authentication → URL Configuration: add the new Vercel URL to Redirect URLs (only matters for email links).
3. On Android: open the Vercel URL in Chrome → menu (⋮) → **Install app**. Sign in with your Rebirth email and password.

## Data
One row per document in `public.reset_logs`: `settings`, `people`, `d-YYYY-MM-DD` per day, `w-<monday>` per week. Photos and voice notes live in the private `reset-photos` bucket under your user id. Each edit is saved on the phone first and synced when online.

## Reminders
`supabase/functions/reset90-remind` (deployed) is called by pg_cron at 03:00, 12:30 and 17:00 UTC (8:30 AM, 6 PM, 10:30 PM IST). It checks what's done today and sends a web push to the subscriptions saved in the `push` document. Turn them on in **You → Settings** after installing the app.

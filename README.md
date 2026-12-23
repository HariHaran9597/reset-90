# Rebuild (formerly Reset 90)

90 **active** days of body, social and glow. The day count moves only when something real gets done, so a gap never costs anything.

- **Top panel:** Day X / 90, finish date, today's %, streak + best, level, this week's %, last 14 days. Nothing fails or turns red.
- **Today:** one suggested action, then gym, social rep, skin + hair and an optional check-in. "Already did something" logs in one tap. Side-quest dice and shop open when the list is done, or on a free day.
- **Week:** 5 commitments, weekend plan, bonus quests, Sunday retro (grade only with 4+ active days).
- **Social:** group visit steps, hobby, people, social reps. **Glow:** progress photos, style, selfie ladder.
- **You**: character sheet, targets, shop, letter, wins, 90-day plan, settings.

Plain HTML/JS on Vercel, data in Supabase (`public.reset_logs`, private `reset-photos` bucket). No build step. No login: anyone with the link can open it, so keep this repo private.

One reminder at 6 PM IST (`supabase/functions/reset90-remind`, pg_cron). It drops to every 3 days during a quiet spell and skips days when the main things are done.

Career and masters live in separate trackers on purpose.

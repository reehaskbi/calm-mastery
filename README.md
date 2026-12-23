# NeuroLens

A personal system for emotional regulation (impatience, raised voice, sulking), clearer thinking and reading people, run in 41-day cycles over about six months. About 10 minutes a day.

## Run it

```powershell
node server.js
```

Then open http://localhost:5173.

## Screens

Four tabs, plus Settings (gear, top right). Every screen has its own address (`#/today`, `#/reset`, `#/sadhana/pranayama`, `#/toolkit/habit-lab`, `#/library`...), so browser Back and Forward work.

- **Today**: a 3-step routine.
  1. *Morning anchor* (5-10 min): one tap starts pranayama, meditation or the mala.
  2. *Today's one focus*: a ready-made intention. Writing your own is optional.
  3. *Night wind-down* (1-2 min): a 1-minute breath and a one-tap check-in (Calm / Mixed / Tough). Three good things, Why x 3 and the full reflection are optional and collapsed.
- **Reset**: tap Impatient, Voice rising / angry, Stressed / overwhelmed or Hurt / withdrawing and a 30-second physiological sigh starts at once. Finishing logs a handled trigger; stopping early logs nothing. "Still upset?" opens step-by-step guidance with a timer.
- **Sadhana**: any practice lights up the day on the 41-day grid.
  - *Mala*: a japa counter (108, 54, 27 or 21 beads) with a full-screen, eyes-closed tap pad, sound, vibration, keyboard and optional earbud control.
  - *Pranayama*: a paced guide for Nadi Shodhana, Bhramari, Sama Vritti and slow deep breathing. Gentle mode removes breath holds.
  - *Meditate*: a 5-41 minute timer with a sankalpa (intention), three styles and optional bells.
  - Techniques and cautions follow the books in `Yoga and Pranayama/`, cited in the app.
- **Insights > Progress**: scores worked out from what you do, the 41-day grid, recovery time, weekly reviews, and an optional one-tap log of moments you handled well.
- **Insights > Toolkit**: the practice labs below, Observe (body-language cues), People and the Library.
- **Settings**: calendar reminders (.ics), backup export/import, storage protection, install, erase.

### How scores work

- **Calm score** (0-100): each day earns morning anchor 50, night wind-down 20 and recovery 30 (in full if nothing set you off). Shown as the average of the last 7 days; days without practice count as 0.
- **Recovery** (0-100): back to calm within 10 minutes scores 100, falling evenly to 0 at 60 minutes. Average of the last 7 days.
- **Streak**: any practice, reset or night check-in keeps it going.

- **Practice labs** (opened from Insights > Toolkit; ideas from the reference books turned into practices, in our own words):
  - **Habit Lab** (*Atomic Habits*): identity, four-laws habit builder and breaker, votes, never-miss-twice, Habits Scorecard.
  - **Emotion Lab** (*Emotions Revealed*): "when did I notice?" replay on every trigger, hot-trigger map with weekly re-rating, face-reading drill.
  - **Stoplight + Say it well** (*Emotional Intelligence*, *The 7 Habits*, *Nonviolent Communication*): six-step impulse plan in the step-by-step reset; a script builder (fact, feeling, why, request) with a coach that flags blame words, plus a track record of how prepared conversations went.
  - **First things first** (*The 7 Habits*, *Type A Behavior*): delay sorter (act now / schedule / let it run / let go) with a follow-up asking whether waiting cost anything, and weekly big rocks by role.
  - **Mood & mindset** (*Master Your Emotions*, *The 7 Habits*, *Emotional Intelligence*): pull a mood lever with a before/after rating so you learn which work for you, Worry sort (Circle of Concern vs Influence, with next steps), reactive → proactive sentence rewrite, Three good things (also in the Night wind-down), and quick guides for defensiveness, worry, resentment, jealousy, procrastination and more.
  - **Relationship bank** (*The 7 Habits*, *How to Win Friends*): a daily connection drill, per-person deposits and withdrawals on each person's page (with a repair suggestion after a withdrawal), people sorted by balance, and a four-question listening check after important conversations.
  - **EQ profile** (*Emotional Intelligence*): a weekly 1–5 self-rating on Goleman's five areas (in the weekly review or from Insights), shown next to what your own logs say, with the lowest area linked to the module that trains it.
  - **Decision check** (*Thinking, Fast and Slow*): gut answer first, then tap the bias traps that apply (each gives a corrective question), a premortem, the decision and a prediction with your confidence; later you record how it turned out and see your calibration.
  - **Influence shield** (*The Psychology of Persuasion*): before saying yes, name the pressures (each with a defusing question) and decide on the merits; a week later, glad or regret, so you learn which pressures catch you; a one-tap "spot it" log; and honest ways to use the same principles.
  - **Renewal** (*The 7 Habits*, *Stillness Is the Key*): an evening check-in in Reflection for body, mind, heart and spirit (Sadhana counts as spirit automatically), one rotating stillness question, a 4-week grid and your least-renewed area.
  - **Body language trainer** (*What Every BODY Is Saying*, *The Dictionary of Body Language*): Read the scene (short scenarios to practise baseline, cluster and context, including "can't tell yet"), Spot it (today's cue with a counter), and a daily practice for your own signals.

## Programme

- Days 1–21 (internal): voice & breath → patience & delegation → trigger deconstruction.
- Days 22–41 (external): reading people → integration.
- Cycles 2+ (months 2–6): synthesis and pattern mastery.

## Files

- `app/content.js`: all programme content and research sources. Edit or translate this file without touching the code.
- `app/app.js`: storage, routes, Today, Insights, Toolkit, scores and shared logic.
- `app/reset.js`: the Reset tab and the focused breath player.
- `app/settings.js`: the Settings drawer.
- `app/sadhana.js`: the Sadhana tab (mala, pranayama, meditation, sound, haptics, wake lock).
- `app/styles.css`, `app/index.html`, `app/manifest.json`, `app/sw.js`: UI shell, installable-app manifest, offline support.
- `server.js`: tiny local server, no dependencies.

## Data and privacy

Everything is stored in the browser's localStorage on the device you use. Nothing is sent anywhere. Use **Settings → Export backup** regularly. Clearing browser data erases it.

## Using it on your phone

Data lives per device, so pick the one device you'll use daily (your phone is best for Reset).
To install it on a phone as an app with offline support, it needs to be served over HTTPS, for example by deploying the `app/` folder to a free static host (GitHub Pages, Netlify or Cloudflare Pages). Data still stays on the phone.

## Live site (GitHub Pages)

https://neurolens.mhaanvia.tech/ (domain on Hostinger, CNAME `neurolens` → `reehaskbi.github.io`) is served by GitHub Pages from the `gh-pages` branch, which holds only the contents of `app/`.
After committing changes to `main`, publish them with:

```bash
git subtree split --prefix app -b gh-pages-tmp && git push -f origin gh-pages-tmp:gh-pages && git branch -D gh-pages-tmp
```

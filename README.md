# NeuroLens

A personal system for emotional regulation (impatience, raised voice, sulking), clearer thinking and reading people, run in 41-day cycles over about six months. About 6 minutes a day.

## Run it

```powershell
node server.js
```

Then open http://localhost:5173.

## Screens

- **Today**: daily principle (with research source), this week's drill, physiological-sigh breathing timer, one focus for the day, one body-language cue to watch for (from Day 22), posture set, your if-then plans, and a weekly-review prompt when due.
- **Capture**: three parts.
  - *Trigger*: tap the moment you feel triggered. Guided steps for that kind of trigger, your if-then plan, emotion labelling, and a timer that measures your recovery time. Also one-tap "handled it well" wins.
  - *Observe*: log what you noticed in someone (cues, facts, two possible meanings, a prediction), then later mark which meaning was right.
  - *People*: each person's baseline, what sets them off, what helps, their most frequent cues and your read accuracy for them.
- **Sadhana**: three practices. Any of them lights up the day on the 41-day grid and counts toward the streak.
  - *Mala*: a japa counter (108, 54, 27 or 21 beads). Full-screen mode turns the whole screen into a tap pad you can use with your eyes closed, and keeps the screen awake. Each bead gives a soft wooden click (Web Audio) plus a vibration on Android or a haptic tick on iPhones with iOS 18 or later. A bell marks the guru bead. Space or Enter counts a bead and Backspace undoes one. An optional earbud play/pause or next press also counts a bead (beta). Web apps can't read the volume buttons.
  - *Pranayama*: a paced guide for Nadi Shodhana (with left/right nostril indicators), Bhramari (with a hum-along drone), Sama Vritti and slow deep breathing, with selectable ratios and rounds. Gentle mode removes breath holds. Finishing a session also ticks off the morning breathing step.
  - *Meditate*: a 5–41 minute timer with a sankalpa (intention) and three styles. Singing-bowl strikes mark the start and end, with optional bells every 5 or 10 minutes.
  - After each session you rate your stillness from 1 to 10. Progress then compares triggers, recovery time and nightly calm scores on days with practice against days without.
  - The techniques and cautions follow the books in `Yoga and Pranayama/` (Common Yoga Protocol, *Light on Pranayama*, the Yoga Sutra and others), cited in the app. The **Capture › Trigger** screen has a one-tap "Hum it down" button that starts Bhramari.
- **Night**: someone you observed (fact, first read, two alternatives), your emotional moment and how you handled it, optional "Why × 3", five 1–5 ratings, one insight.
- **Library**: how the system works, the 6-month journey, a body-language cue checklist, the emotional toolkit and key ideas from the reference books.
- **Progress**: 6-month journey, 41-day grid ("never miss twice"), recovery-time trend against a 10-minute goal, triggers, wins, read accuracy, weekly ratings, weekly reviews, all-cycles summary, calendar reminders, backup export/import.
- **Weekly review**: summary of the last 7 days against the week before, your top two triggers and an if-then plan for each. Also shows this week's big rocks.
- **Practice labs** (opened from Insights; ideas from the reference books turned into practices, in our own words):
  - **Habit Lab** (*Atomic Habits*): identity, four-laws habit builder and breaker, votes, never-miss-twice, Habits Scorecard.
  - **Emotion Lab** (*Emotions Revealed*): "when did I notice?" replay on every trigger, hot-trigger map with weekly re-rating, face-reading drill.
  - **Stoplight + Say it well** (*Emotional Intelligence*, *The 7 Habits*, *Nonviolent Communication*): six-step impulse plan on the Trigger screen; a script builder (fact, feeling, why, request) with a coach that flags blame words, plus a track record of how prepared conversations went.
  - **First things first** (*The 7 Habits*, *Type A Behavior*): delay sorter (act now / schedule / let it run / let go) with a follow-up asking whether waiting cost anything, and weekly big rocks by role.
  - **Mood & mindset** (*Master Your Emotions*, *The 7 Habits*, *Emotional Intelligence*): pull a mood lever with a before/after rating so you learn which work for you, Worry sort (Circle of Concern vs Influence, with next steps), reactive → proactive sentence rewrite, Three good things (also on the Night screen), and quick guides for defensiveness, worry, resentment, jealousy, procrastination and more.
  - **Relationship bank** (*The 7 Habits*, *How to Win Friends*): a daily connection drill on Home, per-person deposits and withdrawals on each person's page (with a repair suggestion after a withdrawal), people sorted by balance, and a four-question listening check after important conversations.
  - **EQ profile** (*Emotional Intelligence*): a weekly 1–5 self-rating on Goleman's five areas (in the weekly review or from Insights), shown next to what your own logs say, with the lowest area linked to the module that trains it.
  - **Decision check** (*Thinking, Fast and Slow*): gut answer first, then tap the bias traps that apply (each gives a corrective question), a premortem, the decision and a prediction with your confidence; later you record how it turned out and see your calibration.
  - **Influence shield** (*The Psychology of Persuasion*): before saying yes, name the pressures (each with a defusing question) and decide on the merits; a week later, glad or regret, so you learn which pressures catch you; a one-tap "spot it" log; and honest ways to use the same principles.
  - **Renewal** (*The 7 Habits*, *Stillness Is the Key*): an evening check-in on the Night screen for body, mind, heart and spirit (Sadhana counts as spirit automatically), one rotating stillness question, a 4-week grid and your least-renewed area.
  - **Body language trainer** (*What Every BODY Is Saying*, *The Dictionary of Body Language*): Read the scene (short scenarios to practise baseline, cluster and context, including "can't tell yet"), Spot it (today's cue with a counter), and a daily practice for your own signals.

## Programme

- Days 1–21 (internal): voice & breath → patience & delegation → trigger deconstruction.
- Days 22–41 (external): reading people → integration.
- Cycles 2+ (months 2–6): synthesis and pattern mastery.

## Files

- `app/content.js`: all programme content and research sources. Edit or translate this file without touching the code.
- `app/app.js`: app logic.
- `app/sadhana.js`: the Sadhana tab (mala, pranayama, meditation, sound, haptics, wake lock).
- `app/styles.css`, `app/index.html`, `app/manifest.json`, `app/sw.js`: UI shell, installable-app manifest, offline support.
- `server.js`: tiny local server, no dependencies.

## Data and privacy

Everything is stored in the browser's localStorage on the device you use. Nothing is sent anywhere. Use **Progress → Export backup** regularly. Clearing browser data erases it.

## Using it on your phone

Data lives per device, so pick the one device you'll use daily (your phone is best for the Trigger button).
To install it on a phone as an app with offline support, it needs to be served over HTTPS, for example by deploying the `app/` folder to a free static host (GitHub Pages, Netlify or Cloudflare Pages). Data still stays on the phone.

## Live site (GitHub Pages)

https://neurolens.mhaanvia.tech/ (domain on Hostinger, CNAME `neurolens` → `reehaskbi.github.io`) is served by GitHub Pages from the `gh-pages` branch, which holds only the contents of `app/`.
After committing changes to `main`, publish them with:

```bash
git subtree split --prefix app -b gh-pages-tmp && git push -f origin gh-pages-tmp:gh-pages && git branch -D gh-pages-tmp
```

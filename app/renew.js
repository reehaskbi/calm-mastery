"use strict";
// ---------- Renewal check-in (Phase 10 of the psychology modules) ----------
// Translated into practice, not quoted:
//  · Covey, The 7 Habits (Habit 7, sharpen the saw): renew yourself regularly in four dimensions: body,
//    mind, heart (social/emotional) and spirit. Neglecting renewal dulls every other habit.
//  · Holiday, Stillness is the Key: stillness of mind (limit inputs, slow down, journal), of spirit
//    (let go of ego, know what is enough, be present) and of body (sleep, walk, routine, solitude).
// A 20-second evening check-in on the Night screen: which dimensions did you renew today (Sadhana practice
// ticks spirit automatically), plus one rotating stillness question. Data lives in state.renew.

const DIMS = [
  { key: "body", name: "Body", emoji: "🏃", ideas: "a walk, exercise, enough sleep, real food, time outdoors" },
  { key: "mind", name: "Mind", emoji: "📖", ideas: "reading, learning, journaling, planning, fewer screens and news" },
  { key: "heart", name: "Heart", emoji: "❤", ideas: "real time with someone, a kindness, listening, a deposit in someone's bank" },
  { key: "spirit", name: "Spirit", emoji: "🪷", ideas: "meditation, japa, prayer, nature, silence, reflecting on your values" },
];
const STILL_PROMPTS = [
  "What did I let go of today?",
  "Where did I have enough today, without needing more?",
  "Which input (news, scrolling, noise) could I cut tomorrow?",
  "When was I fully present today?",
  "What did I say no to, and what did that protect?",
  "What did I do slowly and well today?",
  "Who did I really listen to today?",
  "What did I do just for its own sake, not to achieve anything?",
  "What would I do tomorrow if I had nothing to prove?",
  "What was I anxious about that turned out fine?",
  "Where did my ego get in the way today?",
  "What gave me energy today, and what drained it?",
];

function RN() {
  if (!state.renew || typeof state.renew !== "object") state.renew = {};
  if (!state.renew.days || typeof state.renew.days !== "object") state.renew.days = {};
  return state.renew;
}
const promptFor = k => STILL_PROMPTS[Math.floor(parseKey(k).getTime() / 86400000) % STILL_PROMPTS.length];
function renewDay(k) {
  const d = RN().days[k] || {}, auto = typeof sadhanaOn === "function" && sadhanaOn(k);
  return { body: !!d.body, mind: !!d.mind, heart: !!d.heart, spirit: !!d.spirit || auto, auto, note: d.note || "" };
}
const renewCount = k => { const d = renewDay(k); return DIMS.filter(x => d[x.key]).length; };
// Share of the last n days each dimension was renewed, among days with any check-in.
function renewStats(days = 14, k = todayKey()) {
  const list = Array.from({ length: days }, (_, i) => addDays(k, -i)), logged = list.filter(d => renewCount(d) > 0);
  const per = Object.fromEntries(DIMS.map(x => [x.key, logged.filter(d => renewDay(d)[x.key]).length]));
  const low = logged.length ? DIMS.reduce((b, x) => per[x.key] < per[b.key] ? x : b) : null;
  return { days: logged.length, per, low, full: logged.filter(d => renewCount(d) === 4).length };
}

// ---------- Night screen card ----------
function renewNightCard(k) {
  const d = renewDay(k);
  return `<div class="card">
    <h2>Sharpen the saw</h2>
    <p class="hint">Which parts of you did you renew today? Saves as you tap.</p>
    <div class="renew-row">${DIMS.map(x => `<button class="renew-dim ${d[x.key] ? "on" : ""}" data-action="n:dim" data-k="${k}" data-d="${x.key}" aria-pressed="${d[x.key]}" ${x.key === "spirit" && d.auto ? `title="Sadhana practice counted"` : ""}><span>${x.emoji}</span>${x.name}</button>`).join("")}</div>
    ${d.auto ? `<p class="src" style="margin:6px 0 0">🪷 Spirit counted from today's Sadhana.</p>` : ""}
    <label class="field" style="margin-top:12px"><span>${esc(promptFor(k))}</span><small>Optional, one line. A moment of stillness before sleep.</small>
      <input type="text" class="renew-note" data-k="${k}" value="${esc(d.note)}"></label>
  </div>`;
}

// ---------- Insights card ----------
function renewInsightCard() {
  const s = renewStats();
  return `<div class="card">
    <h2>Renewal</h2>
    <p class="hint">Body, mind, heart and spirit over the last 14 days.</p>
    ${s.days ? `<ul class="eq-bars">${DIMS.map(x => `<li><span>${x.emoji} ${x.name}</span><i><b style="width:${Math.round(100 * s.per[x.key] / 14)}%"></b></i><span><b>${s.per[x.key]}</b>/14</span></li>`).join("")}</ul>
      <p class="hint" style="margin:10px 0 0">Least renewed: <b>${s.low.emoji} ${s.low.name}</b>. Try ${esc(s.low.ideas.split(", ").slice(0, 2).join(" or "))} this week.</p>`
    : `<p class="hint" style="margin:0">Check in on the Night screen to see your balance here.</p>`}
    <button class="btn block" data-action="n:open" style="margin-top:12px">Open Renewal</button>
  </div>`;
}

// ---------- screen ----------
function renderRenew() {
  const k = todayKey(), s = renewStats(28), list = Array.from({ length: 28 }, (_, i) => addDays(k, i - 27));
  const notes = Object.entries(RN().days).filter(([, d]) => d.note).sort((a, b) => a[0] < b[0] ? 1 : -1).slice(0, 7);
  view.innerHTML = `
    <button class="btn" data-action="goto" data-tab="progress" style="margin-bottom:12px">‹ Insights</button>
    ${renewNightCard(k)}
    <div class="card">
      <h2>Last 4 weeks</h2>
      <table class="renew-grid"><tr><td></td>${list.map(d => `<td class="${d === k ? "today" : ""}">${parseKey(d).getDate()}</td>`).join("")}</tr>
        ${DIMS.map(x => `<tr><td>${x.emoji}</td>${list.map(d => `<td><i class="${renewDay(d)[x.key] ? "on" : ""}"></i></td>`).join("")}</tr>`).join("")}</table>
      <p class="hint" style="margin:10px 0 0">${s.days ? `${s.full} day${s.full === 1 ? "" : "s"} with all four. Balance matters more than intensity: a little in each, most days.` : "No check-ins yet."}</p>
    </div>
    ${notes.length ? `<div class="card"><h2>Your stillness notes</h2><ul class="list">${notes.map(([d, n]) => `<li><span><small class="src">${fmtDate(d)} · ${esc(promptFor(d))}</small><br>${esc(n.note)}</span></li>`).join("")}</ul></div>` : ""}
    ${fold("nIdeas", "Ways to renew each part", `<ul class="steps">${DIMS.map(x => `<li><b>${x.emoji} ${x.name}:</b> ${esc(x.ideas)}.</li>`).join("")}</ul>
      <p class="hint">Stillness isn't doing nothing: it's slowing down enough to think clearly, notice what's enough, and act from calm rather than from hurry. It's also the ground that patience grows in.</p>
      <p class="src">Stephen R. Covey (1989). The 7 Habits of Highly Effective People · Ryan Holiday (2019). Stillness Is the Key. Ideas summarised in our own words.</p>`)}`;
}

// ---------- actions ----------
view.addEventListener("click", ev => {
  const el = ev.target.closest("[data-action]"); if (!el) return;
  const a = el.dataset.action; if (!a.startsWith("n:")) return;
  switch (a.slice(2)) {
    case "open": go("renew"); break;
    case "dim": {
      const k = el.dataset.k, key = el.dataset.d, day = RN().days[k] || (RN().days[k] = {}), now = renewDay(k);
      if (key === "spirit" && now.auto) { toast("Counted from today's Sadhana"); return; }
      day[key] = !now[key]; save();
      // Update in place: the Night screen has unsaved text boxes a full re-render would clear.
      el.classList.toggle("on", day[key]); el.setAttribute("aria-pressed", String(day[key]));
      if (renewCount(k) === 4) toast("All four renewed today");
      break;
    }
  }
});
view.addEventListener("input", ev => {
  const t = ev.target; if (!t.classList || !t.classList.contains("renew-note")) return;
  const day = RN().days[t.dataset.k] || (RN().days[t.dataset.k] = {}); day.note = t.value; save();
});

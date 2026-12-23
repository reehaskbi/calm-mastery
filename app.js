// NeuroLens: the full personal system.
// All data stays in this browser's localStorage on this device. Use Settings > Export to back up.

const KEY = "calm-mastery.v1"; // storage key kept from v1 so existing data loads
const CYCLE = 41;

// ---------- storage ----------
function fresh() {
  return {
    version: 2, startDate: null, days: {}, triggers: [], active: null,
    observations: [], people: [], wins: [], reviews: {}, plans: {},
    reminders: { morning: "07:30", night: "21:30" },
    sadhana: { sessions: [], mala: null, settings: {} },
    growth: { identity: null, habits: [], log: {}, scorecard: [] },
    emo: { triggers: [], quiz: [] },
    talk: { scripts: [] },
    prio: { delays: [], roles: [], weeks: {} },
    mood: { shifts: [], worries: [], rewrites: [], good: {} },
    rel: { tx: [], drills: {}, listen: [] },
    eqp: { ratings: {} },
    dec: { items: [] },
    infl: { checks: [], spots: [] },
    renew: { days: {} },
    body: { quiz: [], spots: [], self: {} },
  };
}
// Accepts v1 or v2 data and fills in anything missing. Returns null for anything that isn't a backup.
function migrate(s) {
  if (!s || typeof s !== "object" || !s.days || !Array.isArray(s.triggers)) return null;
  if (s.version !== 1 && s.version !== 2) return null;
  const f = fresh();
  for (const k of Object.keys(f)) if (s[k] === undefined) s[k] = f[k];
  s.version = 2;
  return s;
}
function load() {
  try { const s = migrate(JSON.parse(localStorage.getItem(KEY))); if (s) return s; } catch (e) { /* fresh state */ }
  return fresh();
}
let state = load();
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch (e) { toast("Couldn't save: storage is full or blocked"); }
}

// ---------- dates (local time, YYYY-MM-DD) ----------
function keyOf(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function parseKey(k) { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); }
function todayKey() { return keyOf(new Date()); }
function addDays(k, n) { const d = parseKey(k); d.setDate(d.getDate() + n); return keyOf(d); }
function diffDays(a, b) { return Math.round((parseKey(b) - parseKey(a)) / 86400000); }
function dayNumber(k = todayKey()) { return state.startDate ? diffDays(state.startDate, k) + 1 : 0; }
function cycleInfo(k = todayKey()) {
  const n = dayNumber(k);
  return { n, cycle: Math.floor((n - 1) / CYCLE) + 1, day: ((n - 1) % CYCLE) + 1 };
}
function cycleStartKey(cycle = cycleInfo().cycle) { return addDays(state.startDate, (cycle - 1) * CYCLE); }
function phaseFor(day, cycle) {
  if (cycle >= 2) return SYNTHESIS;
  return PHASES.find(p => day >= p.from && day <= p.to) || PHASES[PHASES.length - 1];
}
function currentPhase() { const { day, cycle } = cycleInfo(); return phaseFor(day, cycle); }
function journeyStage(n) { return JOURNEY.find(j => n >= j.from && n <= j.to) || JOURNEY[JOURNEY.length - 1]; }

function dayData(k) {
  if (!state.days[k]) state.days[k] = { morning: {}, night: null };
  if (!state.days[k].morning) state.days[k].morning = {};
  return state.days[k];
}
// The morning anchor is any Sadhana practice (older data: the morning breath). The night is a check-in, a breath or a reflection.
function morningDone(k) { const d = state.days[k]; return !!(d && d.morning && d.morning.breath) || sadhanaOn(k); }
function nightDone(k) { const n = state.days[k] && state.days[k].night; return !!(n && (n.mood || n.breath || n.savedAt)); }
// Any practice, a short breath or a finished reset counts as having practised.
function practisedOn(k) {
  return morningDone(k) || nightDone(k) || !!(state.days[k] && state.days[k].sighs) || state.triggers.some(t => t.date === k && t.via === "reset");
}
function dayStatus(k) {
  if (morningDone(k) && nightDone(k)) return "full";
  if (practisedOn(k)) return "partial";
  return k < todayKey() ? "missed" : "future";
}
function streak() {
  let k = todayKey();
  if (dayStatus(k) === "future") k = addDays(k, -1); // today not started yet doesn't break the streak
  let s = 0;
  while (state.startDate && k >= state.startDate && ["full", "partial"].includes(dayStatus(k))) { s++; k = addDays(k, -1); }
  return s;
}
const inRange = (from, to) => x => x.date >= from && x.date <= to;
function triggersOn(k) { return state.triggers.filter(t => t.date === k); }
function avg(a) { return a.length ? a.reduce((x, y) => x + y, 0) / a.length : null; }
function personName(o) {
  const p = o.personId && state.people.find(x => x.id === o.personId);
  return p ? p.name : (o.personName || "Someone");
}
function lastReviewKey() { const ks = Object.keys(state.reviews).sort(); return ks.length ? ks[ks.length - 1] : null; }
function reviewDue() {
  if (dayNumber() < 7) return false;
  const last = lastReviewKey();
  return !last || diffDays(last, todayKey()) >= 7;
}
function readAccuracy(list) {
  const checked = list.filter(o => o.outcome && o.outcome !== "unknown");
  const right = checked.filter(o => o.outcome === "a" || o.outcome === "b").length;
  return { checked: checked.length, right, pct: checked.length ? Math.round((right / checked.length) * 100) : null };
}

// ---------- helpers ----------
const $ = s => document.querySelector(s);
const view = $("#view");
function esc(s) { return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function fmtClock(ms) {
  const t = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  return (h ? h + ":" + String(m).padStart(2, "0") : String(m).padStart(2, "0")) + ":" + String(s).padStart(2, "0");
}
function fmtMin(m) { if (m == null) return "–"; if (m < 1) return `${Math.round(m * 60)} s`; return m < 60 ? `${Math.round(m)} min` : `${(m / 60).toFixed(1)} h`; }
function fmtDate(k) { return parseKey(k).toLocaleDateString(undefined, { day: "numeric", month: "short" }); }
function srcList(keys) { return keys.map(k => `<p class="src">${esc(SOURCES[k])}</p>`).join(""); }
function toast(msg) {
  document.querySelectorAll(".toast").forEach(x => x.remove()); // one at a time
  const t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 1800);
}
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function val(id) { const el = document.getElementById(id); return el ? el.value.trim() : ""; }
function download(name, text, type) {
  const blob = new Blob([text], { type });
  const u = URL.createObjectURL(blob), link = document.createElement("a");
  link.href = u; link.download = name; document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
}
const disclaimer = () => `<p class="disclaimer">${esc(CRISIS_TEXT)} <a href="https://findahelpline.com" target="_blank" rel="noopener noreferrer">Find a helpline in your country</a> (findahelpline.com). In India, call Tele-MANAS on <a href="tel:14416">14416</a>, free, 24/7.</p>`;
const notStarted = () => `<div class="card"><p>Start the programme on Today first.</p><button class="btn primary" data-action="goto" data-tab="today">Go to Today</button></div>`;

// ---------- navigation state ----------
// `tab` is the screen being shown. The four bottom tabs are today, reset, sadhana and progress (Insights);
// every other screen belongs to one of them (see NAV_OF).
let tab = "today", captureMode = "trigger", personId = null, nightDate = null;

// ---------- URL hash routes ----------
// Every screen has an address (#/today, #/sadhana/pranayama, #/toolkit/habit-lab…), so the browser's
// Back and Forward buttons work and any screen can be bookmarked. render() keeps the address in step.
const LAB_ROUTES = {
  habits: "habit-lab", emotions: "emotion-lab", talk: "say-it-well", prio: "first-things-first", mood: "mood", rel: "relationships",
  eq: "eq-profile", decide: "decision-check", shield: "influence-shield", renew: "renewal", body: "body-language",
};
const NAV_OF = { today: "today", night: "today", reset: "reset", sadhana: "sadhana" }; // anything else is Insights
const OLD_LINKS = { trigger: "reset", capture: "reset", observe: "toolkit/observe", people: "toolkit/people", night: "today", progress: "insights",
  mala: "sadhana/mala", pranayama: "sadhana/pranayama", meditate: "sadhana/meditate", home: "today" }; // installed app shortcuts and old bookmarks
function routeOf() {
  switch (tab) {
    case "night": return "today/reflection";
    case "capture": return captureMode === "observe" ? "toolkit/observe" : captureMode === "people" ? "toolkit/people" + (personId ? "/" + personId : "") : "reset/guided";
    case "sadhana": return "sadhana/" + (sMode === "meditation" ? "meditate" : sMode);
    case "progress": return "insights";
    case "review": return "insights/review" + (reviewKey ? "/" + reviewKey : "");
    default: return LAB_ROUTES[tab] ? "toolkit/" + LAB_ROUTES[tab] : tab; // today, reset, toolkit, library
  }
}
// Points the navigation state at an address. Unknown addresses open Today.
function applyRoute(hash) {
  let r = String(hash || "").replace(/^#\/?/, "").replace(/\/+$/, "");
  if (Object.hasOwn(OLD_LINKS, r)) r = OLD_LINKS[r];
  const [a, b, c] = r.split("/");
  let next = "today";
  if (a === "today" && b === "reflection") next = "night";
  else if (a === "reset") { next = "reset"; if (b === "guided") { next = "capture"; captureMode = "trigger"; } }
  else if (a === "sadhana") { next = "sadhana"; const m = b === "meditate" ? "meditation" : b === "pranayama" ? b : "mala"; if (m !== sMode && pace && pace.timer) pStop(true); sMode = m; }
  else if (a === "insights") { next = "progress"; if (b === "review") { next = "review"; reviewKey = c && state.reviews[c] ? c : null; } }
  else if (a === "library") next = "library";
  else if (a === "toolkit") {
    next = "toolkit";
    if (b === "observe" || b === "people") { next = "capture"; captureMode = b; personId = b === "people" && state.people.some(p => p.id === c) ? c : null; }
    else { const lab = Object.keys(LAB_ROUTES).find(x => LAB_ROUTES[x] === b); if (lab) next = lab; }
  }
  leaveFor(next); tab = next;
}
const scrolls = {}; // last scroll position of each address, restored on Back
let shownRoute = null, routing = false;
function syncRoute() {
  const r = routeOf(), n = (history.state && history.state.n) || 0;
  if (r === shownRoute && location.hash === "#/" + r) return;
  if (shownRoute === null || routing) history.replaceState({ n }, "", "#/" + r);
  else history.pushState({ n: n + 1 }, "", "#/" + r);
  shownRoute = r;
}
function onHash() {
  if (location.hash === "#/" + shownRoute) return;
  const back = !!history.state; // entries made by the app carry a state; typed or shortcut addresses don't
  playerClose(); drawerClose(); ambClose();
  routing = true;
  try { applyRoute(location.hash); render(); } finally { routing = false; }
  window.scrollTo(0, back ? scrolls[shownRoute] || 0 : 0);
}
window.addEventListener("popstate", onHash);
window.addEventListener("hashchange", onHash);
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
// Called once every script has loaded (end of sadhana.js).
function boot() { applyRoute(location.hash); render(); }

// ---------- header ----------
function renderHeader() {
  const b = $("#activeBanner"), sb = sadhanaBannerHTML(), badge = $("#streakBadge");
  if (!state.startDate) { $("#dayLabel").textContent = "Not started"; badge.textContent = ""; }
  else {
    const { cycle, day, n } = cycleInfo(), s = streak();
    $("#dayLabel").innerHTML = n < 1 ? `Starts ${esc(state.startDate)}` : `Day ${day} of ${CYCLE}<span class="wide"> · Cycle ${cycle} · ${esc(phaseFor(day, cycle).name)}</span>`;
    badge.textContent = `🔥 ${s}`; badge.setAttribute("aria-label", `${s}-day streak`);
  }
  if (state.active && !(tab === "capture" && captureMode === "trigger") && tab !== "reset") {
    b.hidden = false;
    b.innerHTML = `${(TRIGGER_TYPES[state.active.type] || TRIGGER_TYPES.other).emoji} Guided reset · <span id="bannerClock">${fmtClock(Date.now() - state.active.start)}</span> · tap to open`;
    b.dataset.to = "trigger";
  } else if (sb) { b.hidden = false; b.innerHTML = sb; b.dataset.to = "sadhana"; }
  else b.hidden = true;
}

// ---------- TODAY: the 3-step daily routine ----------
function renderWelcome() {
  view.innerHTML = `
    <div class="card welcome">
      <h2>Welcome to NeuroLens</h2>
      <p>A calmer day in three small steps.</p>
      <ol class="w-steps">
        <li><b>Morning anchor</b><span>5–10 min of breathing, meditation or mala</span></li>
        <li><b>One focus</b><span>A single intention to carry through the day</span></li>
        <li><b>Night wind-down</b><span>A 1-minute breath and one tap</span></li>
      </ol>
      <p class="hint">Triggered in between? Tap <b>Reset</b> for a guided 30-second breath. Progress tracks itself and stays on this device.</p>
      <button class="btn primary block big" data-action="start">Start Day 1 today</button>
    </div>
    ${disclaimer()}`;
}

// The focus for a day: the one they set, otherwise the phase's suggestion for that day.
function focusFor(k) {
  const m = state.days[k] && state.days[k].morning, { n, day, cycle } = cycleInfo(k), list = phaseFor(day, cycle).focuses;
  return (m && (m.focus || m.focusPick)) || list[(n - 1) % list.length];
}

function renderToday() {
  if (!state.startDate) return renderWelcome();
  const k = todayKey(), { n, day, cycle } = cycleInfo();
  if (n < 1) { view.innerHTML = `<div class="card"><h2>Your programme starts on ${esc(state.startDate)}</h2></div>`; return; }
  const p = phaseFor(day, cycle), m = (state.days[k] && state.days[k].morning) || {}, night = (state.days[k] && state.days[k].night) || {};
  const s1 = morningDone(k), s2 = !!m.focus, s3 = nightDone(k), focus = focusFor(k);
  const pr = PRINCIPLES[(n - 1) % PRINCIPLES.length];
  const hs = activeHabits(), ticked = hs.filter(h => habitDone(h.id, k)).length;
  const sd = sadhanaTotals(k, k);
  const doneBits = [sd.beads && `📿 ${sd.beads} beads`, sd.pMin && `🌬 ${sd.pMin} min`, sd.mMin && `🪷 ${sd.mMin} min`].filter(Boolean).join(" · ");
  const tick = on => `<span class="st-dot ${on ? "on" : ""}" aria-hidden="true">${on ? "✓" : ""}</span>`;

  view.innerHTML = `
    ${todayHero(k, [s1, s2, s3])}
    <section class="card step ${s1 ? "done" : ""}">
      <div class="st-h">${tick(s1)}<div><small>Step 1 · 5–10 min</small><h2>Morning anchor</h2></div></div>
      ${s1 && doneBits ? `<p class="hint">Done: ${doneBits}</p>` : ""}
      <div class="anchor-row">
        <button class="anchor" data-action="s:anchor" data-m="pranayama"><span aria-hidden="true">🌬</span><b>Pranayama</b><small>${anchorMin("pranayama")} min</small></button>
        <button class="anchor" data-action="s:anchor" data-m="meditation"><span aria-hidden="true">🪷</span><b>Meditation</b><small>${anchorMin("meditation")} min</small></button>
        <button class="anchor" data-action="s:anchor" data-m="mala"><span aria-hidden="true">📿</span><b>Mala</b><small>${SET().beadsPerMala} beads</small></button>
      </div>
    </section>

    <section class="card step ${s2 ? "done" : ""}">
      <div class="st-h">${tick(s2)}<div><small>Step 2 · Today's one focus</small></div></div>
      <p class="focus-line">${esc(focus)}</p>
      <div class="row">${s2 ? "" : `<button class="btn primary" data-action="focusSet">I'll practise this</button>`}<button class="btn" data-action="focusNext">Show another</button></div>
      ${subFold("tFocus", "Why, and write my own", `
        <p>${esc(pr.text)}</p><p class="src">${esc(SOURCES[pr.src])}</p>
        <p><b>This week (${esc(p.name)}):</b> ${esc(p.assignment)}</p>
        <input type="text" id="customFocus" placeholder="My own focus (optional)" aria-label="My own focus" value="${m.focus && !p.focuses.includes(m.focus) ? esc(m.focus) : ""}">`)}
    </section>

    <section class="card step ${s3 ? "done" : ""}">
      <div class="st-h">${tick(s3)}<div><small>Step 3 · 1–2 min</small><h2>Night wind-down</h2></div></div>
      <button class="btn ${!night.breath && new Date().getHours() >= 17 ? "primary" : ""} block" data-action="nightBreath">${night.breath ? "✓ Breath done · again" : "Start 1-minute breath"}</button>
      <p class="hint" style="margin:14px 0 8px">How was today?</p>
      ${moodChips(k)}
      ${subFold("tReflect", "Reflect more (optional)", `
        ${goodThingsCard(k)}
        <button class="btn block" data-action="goto" data-tab="night">Why × 3 and full reflection</button>`)}
    </section>

    ${hs.length ? fold("tHabits", `My habits (${ticked}/${hs.length})`, habitsHomeCard()) : ""}
    ${reviewDue() ? `<button class="btn block" data-action="goto" data-tab="review" style="margin-bottom:12px">Weekly review is ready · 5 min</button>` : ""}
    ${statStrip()}`;
}

// ---------- evening check-in ----------
const MOODS = { calm: { label: "Calm", emoji: "🙂" }, mixed: { label: "Mixed", emoji: "😐" }, tough: { label: "Tough", emoji: "😣" } };
// attr "bp" is used inside the breath player, which handles its own clicks.
function moodChips(k, attr) {
  const cur = state.days[k] && state.days[k].night && state.days[k].night.mood;
  return `<div class="moods" role="group" aria-label="How was today?">${Object.entries(MOODS).map(([v, x]) =>
    `<button class="mood ${cur === v ? "selected" : ""}" ${attr === "bp" ? `data-bp="mood"` : `data-action="mood" data-k="${k}"`} data-v="${v}" aria-pressed="${cur === v}"><span aria-hidden="true">${x.emoji}</span>${x.label}</button>`).join("")}</div>`;
}
function setMood(k, v) { const d = dayData(k); d.night = { ...(d.night || {}), mood: v, moodAt: Date.now() }; save(); }

// ---------- automatic scores ----------
// Recovery, 0-100: back to calm within 10 minutes scores 100, falling evenly to 0 at 60 minutes.
const recoveryPts = min => Math.max(0, Math.min(100, 100 - (min - 10) * 2));
function recoveryScore(to = todayKey(), days = 7) {
  const v = avg(state.triggers.filter(inRange(addDays(to, -(days - 1)), to)).filter(t => t.minutes != null).map(t => recoveryPts(t.minutes)));
  return v == null ? null : Math.round(v);
}
// Calm score for one day, 0-100, from what was done: morning anchor 50, night wind-down 20,
// recovery 30 (in full when nothing set you off). A day with no activity scores 0.
function dayCalm(k) {
  if (!practisedOn(k)) return 0;
  const rec = recoveryScore(k, 1);
  return Math.round((morningDone(k) ? 50 : 0) + (nightDone(k) ? 20 : 0) + 0.3 * (rec == null ? 100 : rec));
}
// Average over the days since the programme started. Today only counts once something is done.
function calmOver(from, to) {
  if (!state.startDate) return null;
  const tk = todayKey(), out = [];
  for (let k = from < state.startDate ? state.startDate : from; k <= to && k <= tk; k = addDays(k, 1)) if (k < tk || practisedOn(k)) out.push(dayCalm(k));
  return avg(out);
}
function statStrip() {
  const k = todayKey(), calm = calmOver(addDays(k, -6), k), rec = recoveryScore();
  return `<button class="stats3" data-action="goto" data-tab="progress" aria-label="Open Insights">
    <span><b>${calm == null ? "–" : Math.round(calm)}</b>Calm score</span><span class="hot"><b>${streak()}</b>Day streak</span><span><b>${rec == null ? "–" : rec}</b>Recovery</span></button>`;
}

// ---------- Today header: the one thing to do next ----------
const ICON = { play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="none"/>' };
const svgI = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
const LOTUS = `<svg class="lotus" viewBox="0 0 120 80" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
  <path d="M60 70C52 58 50 44 60 22c10 22 8 36 0 48z"/><path d="M60 70C46 66 36 54 34 36c14 4 22 16 26 34z"/><path d="M60 70c14-4 24-16 26-34-14 4-22 16-26 34z"/>
  <path d="M60 70C42 72 26 64 18 50c16-2 30 6 42 20z"/><path d="M60 70c18 2 34-6 42-20-16-2-30 6-42 20z"/></g></svg>`;
function todayHero(k, steps) {
  const d = state.days[k] || {}, evening = new Date().getHours() >= 18;
  const rec = evening && !steps[2] ? { title: "Close the Day", text: "One slow minute, then one tap.", meta: "1 min · Calming breath", act: `data-action="nightBreath"` }
    : !d.sighs && !steps[0] ? { title: "Release Tension", text: "Two inhales, one long exhale.", meta: "30 s · Physiological sigh", act: `data-action="heroBreath"` }
    : !steps[0] ? { title: "Inner Calm", text: "Sit, soften and follow the breath.", meta: `${anchorMin("meditation")} min · Meditation`, act: `data-action="s:anchor" data-m="meditation"` }
    : { title: "Release Tension", text: "A short breath, any time you need one.", meta: "30 s · Physiological sigh", act: `data-action="heroBreath"` };
  const n = steps.filter(Boolean).length;
  const missed = dayNumber() > 1 && dayStatus(addDays(k, -1)) === "missed" && !n;
  return `<section class="home-top">
      <div class="glow"></div>
      <div class="ht-prog" role="img" aria-label="${n} of 3 steps done today">${steps.map(s => `<i class="${s ? "on" : ""}"></i>`).join("")}<span>${n === 3 ? "All done today" : `${n} of 3 today`}</span></div>
      <div class="hero-row">${LOTUS}<div class="rec">
        <h2>${rec.title}</h2><p>${rec.text}</p><div class="meta">${rec.meta}</div></div></div>
      <button class="play" ${rec.act}>${svgI("play")} Play now</button>
      ${missed ? `<p class="ht-note">Missed yesterday? That's fine. Just don't miss twice.</p>` : ""}
    </section>`;
}

// ---------- CAPTURE ----------
// Guided step-by-step reset, plus Observe and People (both opened from the Toolkit).
function renderCapture() {
  if (captureMode === "trigger") { view.innerHTML = `<button class="btn back" data-action="goto" data-tab="reset">‹ Reset</button>` + triggerHTML(); return; }
  const back = `<button class="btn back" data-action="goto" data-tab="toolkit">‹ Insights</button>`;
  if (!state.startDate) { view.innerHTML = back + notStarted(); return; }
  if (captureMode === "people" && personId) { view.innerHTML = personHTML(); return; }
  view.innerHTML = back + `<div class="seg">${[["observe", "👁 Observe"], ["people", "👥 People"]].map(([m, l]) =>
    `<button class="${captureMode === m ? "active" : ""}" data-action="mode" data-m="${m}">${l}</button>`).join("")}</div>` + (captureMode === "people" ? peopleHTML() : observeHTML());
}

function triggerHTML() {
  const a = state.active;
    const t = TRIGGER_TYPES[a.type] || TRIGGER_TYPES.other, plan = state.plans[a.type];
    return `
      <div class="card">
        <span class="tag warn">${t.emoji} ${esc(t.label)}</span>
        <p class="hint" style="margin-top:8px">Time since trigger</p>
        <div class="timer" id="elapsed">${fmtClock(Date.now() - a.start)}</div>
      </div>
      ${plan ? `<div class="card accent-card"><span class="tag">Your plan</span><p style="margin:8px 0 0">${esc(plan)}</p></div>` : ""}
      <div class="card">
        <h2>Do this now</h2>
        <ol class="steps">${t.steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol>
        ${t.timeboxMin ? (a.timeboxEnd
          ? `<p>Timebox: <b id="timebox">${fmtClock(a.timeboxEnd - Date.now())}</b> left, then re-engage.</p>`
          : `<button class="btn block" data-action="timebox">Start ${t.timeboxMin}-minute timebox</button>`) : ""}
        <details class="srcs"><summary>Research</summary>${srcList(t.src)}</details>
      </div>
      ${a.type === "urgency" ? (a.quadrant ? `<div class="card"><span class="tag">${PRIO_Q[a.quadrant].emoji} ${esc(PRIO_Q[a.quadrant].name)}</span><p style="margin:8px 0 0">${esc(PRIO_Q[a.quadrant].advice)}</p></div>` : delaySortCTA()) : ""}
      <div class="card">
        <h2>Hum it down</h2>
        <p class="hint">Five rounds of Bhramari, the humming-bee breath (about a minute). It eases anger and relaxes a tight voice. The timer keeps running.</p>
        <button class="btn block" data-action="s:bhramari">🐝 Start Bhramari now</button>
      </div>
      <div class="card">
        <h2>Name the feeling</h2>
        <p class="hint">Tap any that fit. The more precise the word, the more it helps.</p>
        <div class="chips">${EMOTIONS.map(e => `<button class="chip ${a.emotions.includes(e) ? "selected" : ""}" data-action="emotion" data-e="${esc(e)}">${esc(e)}</button>`).join("")}</div>
        <label class="field" style="margin-top:12px"><span>What happened? (optional, a few words)</span>
          <input type="text" id="activeNote" value="${esc(a.note)}" placeholder="e.g. report late again"></label>
        <label class="field"><span>Unmet expectation (optional)</span><small>"I expected ___ and got ___."</small>
          <input type="text" id="activeExpect" value="${esc(a.expectation)}"></label>
      </div>
      ${stoplightHTML(a)}
      ${emoReplayHTML(a)}
      <button class="btn calm-btn block" data-action="calm">I'm back to calm</button>
      <p style="text-align:center"><button class="btn" data-action="cancelActive" style="margin-top:10px">Logged by mistake, discard</button></p>`;
}

function observeHTML() {
  const open = state.observations.filter(o => !o.outcome).slice(-8).reverse();
  const recent = state.observations.filter(o => o.outcome).slice(-6).reverse();
  const OUT = { a: "A was right", b: "B was right", other: "Something else", unknown: "Can't tell" };
  return `
    <div class="card">
      <h2>Observe someone</h2>
      <p class="hint">Record what you saw, then two possible meanings. Check later which was right; that feedback is what sharpens your judgement.</p>
      <label class="field"><span>Who</span>
        <select id="o_person" class="btn" style="width:100%">
          <option value="">Someone (not saved as a person)</option>
          ${state.people.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join("")}
          <option value="__new">+ New person…</option>
        </select>
        <input type="text" id="o_newName" placeholder="Their name" style="margin-top:6px" hidden></label>
      <label class="field"><span>Situation</span><input type="text" id="o_context" placeholder="e.g. team meeting"></label>
      <label class="field"><span>Compared with their normal</span>
        <div class="chips" data-group="baseline">${["Change from their normal", "Normal for them", "Don't know their normal yet"].map(v =>
          `<button class="chip" data-action="obsPick" data-v="${esc(v)}">${esc(v)}</button>`).join("")}</div></label>
      <label class="field"><span>Cues you noticed</span><small>Tap all that apply. Look for clusters, not single cues.</small></label>
      ${CUE_GROUPS.map(g => `<details class="cue-group"><summary>${esc(g.area)} <span class="src">${g.cues.length} cues</span><b class="cue-n"></b></summary><div class="chips">${g.cues.map(c =>
        `<button class="chip" data-action="obsCue" data-id="${c.id}" aria-pressed="false" title="${esc(c.meaning)}">${esc(c.short)}</button>`).join("")}</div></details>`).join("")}
      <label class="field" style="margin-top:12px"><span>What you saw or heard (facts only)</span>
        <textarea id="o_fact" placeholder="What a camera would have recorded"></textarea></label>
      <label class="field"><span>Two possible meanings</span>
        <input type="text" id="o_alt1" placeholder="A." style="margin-bottom:6px">
        <input type="text" id="o_alt2" placeholder="B."></label>
      <label class="field"><span>Prediction (optional)</span><small>What do you think they'll do or say next?</small>
        <input type="text" id="o_predict"></label>
      <button class="btn primary block" data-action="saveObs">Save observation</button>
      <details class="srcs"><summary>Why this works</summary><p>${esc(CUE_CAUTION)}</p>${srcList(["bond2006", "tetlock2015", "kahneman2011"])}</details>
    </div>
    <div class="card">
      <h2>Reads to check (${state.observations.filter(o => !o.outcome).length})</h2>
      <p class="hint">Once you know more, mark which meaning turned out right.</p>
      ${open.length ? open.map(o => `
        <div class="obs">
          <div><b>${esc(personName(o))}</b> <span class="src">· ${fmtDate(o.date)}${o.context ? " · " + esc(o.context) : ""}</span></div>
          ${o.fact ? `<p>${esc(o.fact)}</p>` : ""}
          ${o.cues.length ? `<p class="src">${o.cues.map(c => CUES[c] ? esc(CUES[c].short) : "").join(" · ")}</p>` : ""}
          <p>A. ${esc(o.alt1 || "–")}<br>B. ${esc(o.alt2 || "–")}${o.predict ? `<br><i>Predicted:</i> ${esc(o.predict)}` : ""}</p>
          <div class="row">${Object.entries(OUT).map(([v, l]) => `<button class="chip" data-action="outcome" data-id="${o.id}" data-v="${v}">${l}</button>`).join("")}
            <button class="x" data-action="delObs" data-id="${o.id}" aria-label="Delete">×</button></div>
        </div>`).join("") : `<p class="hint">Nothing waiting to be checked.</p>`}
    </div>
    ${recent.length ? `<div class="card"><h2>Recently checked</h2><ul class="list">${recent.map(o =>
      `<li><span>${esc(personName(o))}: ${esc(o.outcome === "a" ? o.alt1 : o.outcome === "b" ? o.alt2 : (o.fact || o.context || ""))}</span><span class="tag ${o.outcome === "a" || o.outcome === "b" ? "" : "warn"}">${OUT[o.outcome]}</span></li>`).join("")}</ul></div>` : ""}`;
}

function peopleHTML() {
  return `
    <div class="card">
      <h2>People you're learning to read</h2>
      <p class="hint">Keep a short note of each person's normal behaviour (their baseline). Only changes from it tell you something.</p>
      ${state.people.length ? `<ul class="list">${state.people.map(p => {
        const n = state.observations.filter(o => o.personId === p.id).length;
        return `<li class="clickable" data-action="openPerson" data-id="${p.id}"><span><b>${esc(p.name)}</b>${p.rel ? ` <span class="src">· ${esc(p.rel)}</span>` : ""}</span><span class="src">${n} obs. ›</span></li>`;
      }).join("")}</ul>` : `<p class="hint">No one added yet.</p>`}
      ${state.people.length ? `<button class="btn block" data-action="r:open" style="margin-top:10px">🤝 Relationship bank</button>` : ""}
    </div>
    <div class="card">
      <h2>Add a person</h2>
      <input type="text" id="p_name" placeholder="Name" aria-label="Name" style="margin-bottom:6px">
      <input type="text" id="p_rel" placeholder="Relationship, e.g. manager" aria-label="Relationship">
      <button class="btn block" style="margin-top:8px" data-action="addPerson">Add</button>
    </div>`;
}

function personHTML() {
  const p = state.people.find(x => x.id === personId);
  if (!p) { personId = null; return peopleHTML(); }
  const obs = state.observations.filter(o => o.personId === p.id);
  const cueCount = {};
  obs.forEach(o => o.cues.forEach(c => { cueCount[c] = (cueCount[c] || 0) + 1; }));
  const topCues = Object.entries(cueCount).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const acc = readAccuracy(obs);
  return `
    <button class="btn back" data-action="closePerson">‹ All people</button>
    <div class="card">
      <h2>${esc(p.name)}</h2>
      ${p.rel ? `<p class="hint">${esc(p.rel)}</p>` : ""}
      <label class="field"><span>Their normal (baseline)</span><small>Voice, pace, posture, eye contact, usual mood when relaxed.</small>
        <textarea id="pp_baseline">${esc(p.baseline)}</textarea></label>
      <label class="field"><span>What tends to stress or set them off</span>
        <textarea id="pp_triggers">${esc(p.triggers)}</textarea></label>
      <label class="field"><span>What helps with them</span><small>How they like to be approached, what calms things down.</small>
        <textarea id="pp_helps">${esc(p.helps)}</textarea></label>
      <button class="btn primary block" data-action="savePerson">Save notes</button>
    </div>
    ${relPersonCard(p)}
    <div class="card">
      <h2>Patterns</h2>
      <div class="stats" style="grid-template-columns:1fr 1fr">
        <div class="stat"><b>${obs.length}</b><span>Observations</span></div>
        <div class="stat"><b>${acc.pct == null ? "–" : acc.pct + "%"}</b><span>Reads right (${acc.right}/${acc.checked})</span></div>
      </div>
      ${topCues.length ? `<p class="hint" style="margin:10px 0 4px">Cues you see most often:</p><div class="chips">${topCues.map(([c, n]) =>
        `<span class="chip static">${esc(CUES[c] ? CUES[c].short : c)} × ${n}</span>`).join("")}</div>` : ""}
    </div>
    ${obs.length ? `<div class="card"><h2>History</h2><ul class="list">${obs.slice().reverse().map(o =>
      `<li><span>${fmtDate(o.date)} · ${esc(o.fact || o.context || "(no notes)")}</span></li>`).join("")}</ul></div>` : ""}
    <p style="text-align:center"><button class="btn" data-action="delPerson" style="color:var(--warn)">Remove ${esc(p.name)}</button></p>`;
}

// ---------- FULL REFLECTION (optional, opened from the Night wind-down) ----------
let nightPicks = { scores: {} };
const anchors = (lo = "1 = Rarely", hi = "5 = Consistently") => `<div class="anchors"><span>${lo}</span><span>${hi}</span></div>`;
function renderNight() {
  if (!state.startDate) { view.innerHTML = notStarted(); return; }
  const k = nightDate || todayKey();
  const n = (state.days[k] && state.days[k].night) || {};
  nightPicks = { scores: { ...(n.scores || {}) }, handled: n.handled || null, driver: n.driver || null };
  const trig = triggersOn(k), obs = state.observations.filter(o => o.date === k);
  const pick = (g, v) => `<button type="button" class="chip ${nightPicks[g] === v ? "selected" : ""}" data-action="pick" data-g="${g}" data-v="${esc(v)}">${esc(v)}</button>`;
  view.innerHTML = `
    <button class="btn back" data-action="goto" data-tab="today">‹ Today</button>
    <div class="card">
      <div class="row" style="justify-content:space-between;flex-wrap:nowrap">
        <h2 style="margin:0">Reflection</h2>
        <input type="date" id="nightDate" aria-label="Date" value="${k}" min="${state.startDate}" max="${todayKey()}" style="width:auto">
      </div>
      <p class="hint" style="margin:8px 0 12px">Everything here is optional. Open only what helps tonight.</p>
      ${moodChips(k)}
    </div>
    ${fold("nWhy", "Why × 3", `
      <label class="field"><span>One moment your emotions spiked</span><textarea id="f_spike">${esc(n.spike)}</textarea></label>
      ${trig.length ? `<p class="src">Logged today: ${trig.map(t => esc(t.note || (TRIGGER_TYPES[t.type] || TRIGGER_TYPES.other).label)).join(", ")}</p>` : ""}
      <div class="field"><span>How I handled it</span><div class="chips">${["Calmly", "Partly", "Reacted"].map(v => pick("handled", v)).join("")}</div></div>
      <p class="hint">Why did it bother me? Why does that matter? And why does that?</p>
      ${[1, 2, 3].map(i => `<input type="text" id="f_why${i}" value="${esc(n["why" + i])}" placeholder="Why ${i}" aria-label="Why ${i}" style="margin-bottom:6px">`).join("")}
      <div class="field" style="margin-top:8px"><span>The core driver was mostly</span><div class="chips">${DRIVERS.map(v => pick("driver", v)).join("")}</div></div>`)}
    ${fold("nGood", "Three good things", goodThingsCard(k))}
    ${fold("nObs", "Someone I observed", `
      ${obs.length ? `<p class="src">From Observe: ${obs.map(o => esc(personName(o) + (o.fact ? ": " + o.fact : ""))).join(" · ")}</p>` : ""}
      <label class="field"><span>What happened (facts only)</span><textarea id="f_fact">${esc(n.fact)}</textarea></label>
      <label class="field"><span>My first read</span><small>Your fast gut assumption about what it meant.</small><textarea id="f_assumption">${esc(n.assumption)}</textarea></label>
      <div class="field"><span>Two other explanations</span><small>Especially innocent ones.</small>
        <input type="text" id="f_alt1" value="${esc(n.alt1)}" placeholder="1." aria-label="Explanation 1" style="margin-bottom:6px">
        <input type="text" id="f_alt2" value="${esc(n.alt2)}" placeholder="2." aria-label="Explanation 2"></div>
      <details class="srcs"><summary>Why this works</summary>${srcList(["kahneman2011", "decastro2002", "ross1977"])}</details>`)}
    ${fold("nRenew", "Body, mind, heart, spirit", renewNightCard(k))}
    ${fold("nRate", "Rate today", `<p class="hint">Not needed for your scores; useful if you like tracking your own view.</p>
      ${EQ_SCORES.map(s => `<div class="field"><span>${esc(s.label)}</span><small>${esc(s.q)}</small>
        <div class="score" role="group" aria-label="${esc(s.label)}, 1 = Rarely to 5 = Consistently">${[1, 2, 3, 4, 5].map(v => `<button type="button" class="${nightPicks.scores[s.key] === v ? "selected" : ""}" data-action="score" data-key="${s.key}" data-v="${v}">${v}</button>`).join("")}</div>${anchors()}</div>`).join("")}`)}
    <div class="card">
      <label class="field"><span>One insight (optional)</span><textarea id="f_insight">${esc(n.insight)}</textarea></label>
      <button class="btn primary block" data-action="saveNight">Save reflection</button>
      <details class="srcs"><summary>Research</summary>${srcList(["pennebaker1997"])}</details>
    </div>`;
}

// ---------- LIBRARY ----------
function renderLibrary() {
  const n = state.startDate ? dayNumber() : 0;
  const cur = n > 0 ? journeyStage(n) : null;
  view.innerHTML = `
    <button class="btn back" data-action="back">‹ Back</button>
    <div class="card">
      <h2>Library</h2>
      <p class="hint" style="margin:0">Your music, and the ideas behind every part of the app, in one place.</p>
    </div>
    ${musicLibHTML()}
    <details class="card acc" open><summary>How the system works</summary>
      ${LAYERS.map(l => `<p><b>${esc(l.name)}.</b> ${esc(l.text)}</p>`).join("")}
      <p><b>The daily loop.</b> Morning: one anchor practice and one focus. During the day: tap Reset when something sets you off. Night: a 1-minute breath and one tap. Weekly: find patterns and plan responses.</p>
    </details>
    <details class="card acc"><summary>Your 6-month journey</summary>
      ${JOURNEY.map(j => `<div class="stage ${cur === j ? "current" : ""}"><b>Days ${j.from}–${j.to === PROGRAMME_DAYS ? "180" : j.to}: ${esc(j.name)}</b>${cur === j ? ` <span class="tag">You are here</span>` : ""}<p>${esc(j.text)}</p></div>`).join("")}
      <p class="hint">${esc(JOURNEY_NOTE)}</p>${srcList(["lally2010"])}
      <p><b>Cycle 1 phases:</b></p>
      <ul class="steps">${PHASES.map(p => `<li><b>Days ${p.from}–${p.to}, ${esc(p.name)}</b> (${esc(p.stage.toLowerCase())}): ${esc(p.assignment)}</li>`).join("")}
        <li><b>Cycles 2+, ${esc(SYNTHESIS.name)}:</b> ${esc(SYNTHESIS.assignment)}</li></ul>
    </details>
    <details class="card acc"><summary>Body-language cue checklist</summary>
      <p class="caution">${esc(CUE_CAUTION)}</p>
      ${CUE_GROUPS.map(g => `<h3>${esc(g.area)}</h3><ul class="steps">${g.cues.map(c => `<li>${esc(c.meaning)}</li>`).join("")}</ul>`).join("")}
      ${srcList(["bond2006"])}
    </details>
    <details class="card acc"><summary>Emotional toolkit</summary>
      ${Object.values(TRIGGER_TYPES).map(t => `<h3>${t.emoji} ${esc(t.label)}</h3><ol class="steps">${t.steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol>`).join("")}
      <h3>Say it without blame</h3>
      <p>"When I saw <i>[fact]</i>, I felt <i>[feeling]</i>, because I need <i>[need]</i>. Would you be willing to <i>[specific request]</i>?"</p>
      ${srcList(["rosenberg2003", "friedman1974", "samhsa2019"])}
    </details>
    <details class="card acc"><summary>Yoga, pranayama &amp; japa</summary>
      <p>Classical practice trains the same skills as the rest of the programme: slow breathing calms the body, a long humming exhale steadies the voice, and holding one point of attention (a mantra, the breath) is the opposite of being swept along by a trigger.</p>
      <p class="caution">${esc(SADHANA_CAUTION)}</p>
      ${Object.values(PRANAYAMA).map(x => `<h3>${esc(x.name)} <span class="src">· ${esc(x.alt)}</span></h3><p>${esc(x.why)}</p><ol class="steps">${x.steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol>`).join("")}
      <h3>Meditation</h3>
      ${Object.values(MEDITATION_STYLES).map(m => `<p><b>${esc(m.name)}.</b> ${esc(m.text)}</p>`).join("")}
      <h3>Japa</h3>
      <ul class="steps">${JAPA_NOTES.map(n => `<li>${esc(n)}</li>`).join("")}</ul>
      <h3>Holding a mala</h3>
      <ol class="steps">${MALA_HOW.map(n => `<li>${esc(n)}</li>`).join("")}</ol>
      ${srcList(["cyp", "iyengarLoP", "sutra", "sivananda", "mandlik", "mayo", "nccih2016", "evans", "bernardi2001", "goyal2014", "pramanik2010", "telles2014"])}
      <button class="btn block" data-action="goto" data-tab="sadhana">Open Sadhana</button>
    </details>
    <details class="card acc"><summary>Books</summary>
      ${PILLARS.map(p => `<h3>${p.emoji} ${esc(p.name)}</h3>${p.books.map(b => `
        <div class="book"><b>${esc(b.title)}</b> <span class="src">· ${esc(b.author)}</span>
          <ul>${b.ideas.map(i => `<li>${esc(i)}</li>`).join("")}</ul>
          <p class="src">In the app: ${esc(b.inApp)}</p></div>`).join("")}`).join("")}
    </details>
    <details class="card acc"><summary>All research sources</summary>${srcList(Object.keys(SOURCES))}</details>
    ${disclaimer()}`;
}

// ---------- INSIGHTS ----------
const insSeg = on => `<div class="page-h"><h1>Insights</h1></div><div class="seg">${[["progress", "Progress"], ["toolkit", "Toolkit"]].map(([t, l]) =>
  `<button class="${on === t ? "active" : ""}" data-action="goto" data-tab="${t}" ${on === t ? 'aria-current="page"' : ""}>${l}</button>`).join("")}</div>`;

function insightsTop(tk) {
  const now = calmOver(addDays(tk, -6), tk), prev = calmOver(addDays(tk, -13), addDays(tk, -7));
  const v = now == null ? 0 : Math.round(now), ch = now != null && prev != null ? v - Math.round(prev) : null, rec = recoveryScore();
  // Arc from 180° to 0°, radius 135, centred at (165,170).
  const ang = Math.PI * (1 - v / 100), x = 165 + 135 * Math.cos(ang), y = 170 - 135 * Math.sin(ang);
  return `
    <div class="gauge">
      <svg viewBox="0 0 330 180" aria-hidden="true">
        <defs><linearGradient id="ga" x1="0" x2="1"><stop offset="0" stop-color="#7a3414"/><stop offset=".55" stop-color="#ff7a2f"/><stop offset="1" stop-color="#ffd2a8"/></linearGradient></defs>
        <path d="M30 170 A135 135 0 0 1 300 170" fill="none" stroke="#2a221e" stroke-width="30" stroke-linecap="round"/>
        ${v ? `<path d="M30 170 A135 135 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}" fill="none" stroke="url(#ga)" stroke-width="30" stroke-linecap="round"/>
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="12" fill="#fff"/>` : ""}
      </svg>
      <div class="gscore"><b>${now == null ? "–" : v}<span>/100</span></b><br>${ch ? `<span class="trend">${ch > 0 ? "↗ +" : "↘ −"}${Math.abs(ch)} points from last week</span>` : ""}</div>
    </div>
    <div class="ins-copy"><h3>Calm score · last 7 days</h3><p>${now == null ? "Do one practice and your score appears here." : "Tracked from what you do. Nothing to rate."}</p></div>
    <div class="stats" style="margin-bottom:12px">
      <div class="stat"><b>${streak()}</b><span>Day streak</span></div>
      <div class="stat"><b>${rec == null ? "–" : rec}</b><span>Recovery score</span></div>
      <div class="stat"><b>${state.triggers.filter(inRange(addDays(tk, -6), tk)).length}</b><span>Handled, 7 days</span></div>
    </div>
    ${fold("iHow", "How scores are worked out", `
      <p><b>Calm score.</b> Each day earns up to 100: morning anchor 50, night wind-down 20, and recovery 30 (in full if nothing set you off). The score is the average of the last 7 days; a day with no practice counts as 0.</p>
      <p><b>Recovery.</b> Every reset is timed. Back to calm within 10 minutes scores 100, falling to 0 at 60 minutes. The score is the average of the last 7 days.</p>
      <p><b>Streak.</b> Any practice, reset or night check-in keeps it going.</p>`)}`;
}

function renderProgress() {
  if (!state.startDate) { view.innerHTML = insSeg("progress") + notStarted(); return; }
  const { cycle, n } = cycleInfo();
  const cStart = cycleStartKey(), tk = todayKey();
  const keys = Array.from({ length: CYCLE }, (_, i) => addDays(cStart, i)), cEnd = keys[CYCLE - 1];
  const statuses = keys.map(dayStatus);
  const completed = statuses.filter(s => s === "full" || s === "partial").length, full = statuses.filter(s => s === "full").length;
  const stage = journeyStage(n);
  const recByDay = keys.map(k => avg(triggersOn(k).map(t => t.minutes)));
  const cycleTrig = state.triggers.filter(inRange(cStart, cEnd));
  const firstWeek = avg(cycleTrig.filter(t => diffDays(cStart, t.date) < 7).map(t => t.minutes));
  const last7 = avg(cycleTrig.filter(t => diffDays(t.date, tk) < 7).map(t => t.minutes));
  const counts = Object.keys(TRIGGER_TYPES).map(k => [k, cycleTrig.filter(t => t.type === k).length]), maxC = Math.max(1, ...counts.map(c => c[1]));
  const cycleWins = state.wins.filter(inRange(cStart, cEnd));
  const winCounts = Object.keys(WINS).map(k => [k, cycleWins.filter(w => w.type === k).length]);
  const weeks = Array.from({ length: 6 }, (_, w) => {
    const wk = keys.slice(w * 7, w * 7 + 7).map(k => state.days[k] && state.days[k].night).filter(Boolean);
    return EQ_SCORES.map(s => avg(wk.map(x => x.scores && x.scores[s.key]).filter(Boolean)));
  });
  const rated = weeks.some(w => w.some(v => v != null));
  const reviews = Object.keys(state.reviews).sort().reverse();

  view.innerHTML = `
    ${insSeg("progress")}
    ${insightsTop(tk)}
    ${reviewDue() ? `<div class="card accent-card"><h2>Weekly review is ready</h2><p class="hint">Five minutes: your top triggers, and a calm plan for each.</p>
      <button class="btn primary block" data-action="goto" data-tab="review">Do weekly review</button></div>` : ""}
    <div class="card">
      <h2>Cycle ${cycle} · Day ${cycleInfo().day} of ${CYCLE}</h2>
      <p class="hint">${completed} days practised, ${full} full days.</p>
      <div class="grid41">${keys.map((k, i) => `<div class="cell ${statuses[i]} ${k === tk ? "today" : ""} ${sadhanaOn(k) ? "lotus" : ""}" title="${k}">${i + 1}</div>`).join("")}</div>
      <div class="legend"><span><i style="background:#efe4dc"></i>Morning + night</span><span><i style="background:#5b4d46"></i>Partial</span><span><i style="background:var(--warn-soft)"></i>Missed</span><span><i class="lg-dot"></i>Sadhana</span></div>
    </div>
    <div class="card">
      <h2>Recovery time</h2>
      <p class="hint">Minutes from trigger to calm. Goal: under 10.</p>
      <div class="stats" style="grid-template-columns:1fr 1fr">
        <div class="stat"><b>${fmtMin(firstWeek)}</b><span>First week of cycle</span></div>
        <div class="stat"><b>${fmtMin(last7)}</b><span>Last 7 days</span></div>
      </div>
      ${cycleTrig.length ? recoveryChart(recByDay) : `<p class="hint" style="margin:12px 0 0">Your resets will appear here.</p>`}
    </div>
    ${sadhanaProgressCard(keys)}
    ${fold("iWins", `I handled something well (${cycleWins.length})`, `
      <p class="hint">Stayed calm without needing a reset? Tap to note it. Optional: it doesn't change your scores. Numbers are for this cycle.</p>
      <div class="win-grid">${winCounts.map(([key, c]) => `<button class="win-btn" data-action="win" data-w="${key}"><span aria-hidden="true">${WINS[key].emoji}</span>${esc(WINS[key].label)}${c ? `<b class="win-n" aria-label="${c} this cycle">${c}</b>` : ""}</button>`).join("")}</div>
      ${state.wins.some(w => w.date === tk) ? `<p class="hint" style="margin-top:12px"><button class="linkbtn" data-action="undoWin">Undo last</button></p>` : ""}`)}
    ${fold("iTrig", `Triggers this cycle (${cycleTrig.length})`,
      counts.map(([k, c]) => `<div class="bar-row"><span>${TRIGGER_TYPES[k].emoji} ${esc(TRIGGER_TYPES[k].label)}</span><div class="bar" style="width:${(c / maxC) * 100}%;opacity:${c ? 1 : .15}"></div><b>${c}</b></div>`).join(""))}
    ${fold("iJourney", "Six-month journey", `
      <p class="hint">Day ${n} of about ${PROGRAMME_DAYS} · Month ${Math.min(6, Math.ceil(n / 30.5))} of 6 · <b>${esc(stage.name)}</b></p>
      <div class="pbar"><i style="width:${Math.min(100, (n / PROGRAMME_DAYS) * 100)}%"></i></div>
      <p class="hint" style="margin:10px 0 0">${esc(stage.text)}</p>${cycle > 1 ? cyclesTable(cycle) : ""}`)}
    ${fold("iReviews", `Weekly reviews (${reviews.length})`, `
      ${reviews.length ? `<ul class="list">${reviews.map(r => `<li class="clickable" data-action="openReview" data-k="${r}"><span>Week ending ${fmtDate(r)}</span><span class="src">view ›</span></li>`).join("")}</ul>` : `<p class="hint">Your first review becomes available after 7 days.</p>`}
      <button class="btn block" style="margin-top:8px" data-action="goto" data-tab="review">Do a review now</button>`)}
    ${rated ? fold("iRated", "My own ratings by week", `<p class="hint">Average of your optional ratings. 1 = Rarely, 5 = Consistently.</p>
      <div class="table-wrap"><table class="ratings">
        <tr><th>Wk</th>${EQ_SCORES.map(s => `<th>${esc(s.label)}</th>`).join("")}</tr>
        ${weeks.map((w, i) => `<tr><td>${i + 1}</td>${w.map(v => `<td>${v == null ? "–" : v.toFixed(1)}</td>`).join("")}</tr>`).join("")}
      </table></div>`) : ""}
    ${disclaimer()}`;
}

// ---------- TOOLKIT: labs, Observe, People and the Library, one tap away but out of the daily routine ----------
const TOOLS = [
  ["Understand myself", [["h:open", "🌱", "Habit Lab", "Small habits, one identity"], ["e:open", "🎭", "Emotion Lab", "Hot triggers and faces"], ["m:open", "🌤", "Mood & mindset", "Shift a mood, sort a worry"],
    ["q:open", "📊", "EQ profile", "Five areas, once a week"], ["n:open", "🌿", "Renewal", "Body, mind, heart, spirit"]]],
  ["Talk and decide", [["t:open", "💬", "Say it well", "Prepare a hard conversation"], ["d:open", "⚖️", "Decision check", "Catch bias before you choose"], ["i:open", "🛡", "Influence shield", "Before you say yes"], ["p:open", "⏱", "First things first", "Sort delays, plan big rocks"]]],
  ["Read people", [["observe", "👁", "Observe", "25 body-language cues"], ["people", "👥", "People", "Each person's normal"], ["r:open", "🤝", "Relationship bank", "Small deposits of trust"], ["b:open", "🧍", "Body language trainer", "Read the scene"]]],
];
function renderToolkit() {
  const cues = CUE_GROUPS.reduce((a, g) => a + g.cues.length, 0);
  view.innerHTML = `
    ${insSeg("toolkit")}
    <p class="hint center" style="margin:0 0 14px">Optional. Explore when you have time.</p>
    <button class="tool-row card" data-action="goto" data-tab="library"><span aria-hidden="true">📖</span><span><b>Library</b><small>Ideas, books, cues and your music</small></span><i aria-hidden="true">›</i></button>
    ${TOOLS.map(([title, rows]) => `<h3 class="section-h">${title}</h3><div class="card tool-list">${rows.map(([act, em, name, sub]) =>
      `<button class="tool-row" ${act === "observe" || act === "people" ? `data-action="goto" data-tab="capture" data-m="${act}"` : `data-action="${act}"`}><span aria-hidden="true">${em}</span><span><b>${esc(name)}</b><small>${esc(act === "observe" ? cues + " body-language cues" : sub)}</small></span><i aria-hidden="true">›</i></button>`).join("")}</div>`).join("")}
    ${state.startDate ? fold("tkStats", "Toolkit statistics", `<div class="nested">${eqInsightCard()}${habitsInsightCard()}${emotionInsightCard()}${talkInsightCard()}${prioInsightCard()}${moodInsightCard()}${relInsightCard()}${decInsightCard()}${shieldInsightCard()}${renewInsightCard()}${bodyInsightCard()}${readingCard()}</div>`) : ""}`;
}
function readingCard() {
  const acc = readAccuracy(state.observations);
  return `<div class="card"><h2>Reading people</h2><div class="stats">
      <div class="stat"><b>${state.observations.length}</b><span>Observations</span></div>
      <div class="stat"><b>${state.people.length}</b><span>People tracked</span></div>
      <div class="stat"><b>${acc.pct == null ? "–" : acc.pct + "%"}</b><span>Reads right (${acc.right}/${acc.checked})</span></div></div></div>`;
}

function cyclesTable(current) {
  const rows = Array.from({ length: current }, (_, i) => {
    const c = i + 1, s = cycleStartKey(c), e = addDays(s, CYCLE - 1);
    const ks = Array.from({ length: CYCLE }, (_, j) => addDays(s, j)).filter(k => k <= todayKey());
    const done = ks.filter(k => ["full", "partial"].includes(dayStatus(k))).length;
    const tr = state.triggers.filter(inRange(s, e));
    return `<tr><td>${c}</td><td>${done}/${CYCLE}</td><td>${tr.length}</td><td>${fmtMin(avg(tr.map(t => t.minutes)))}</td><td>${state.wins.filter(inRange(s, e)).length}</td></tr>`;
  }).join("");
  return `<h3>All cycles</h3><div class="table-wrap"><table class="ratings">
    <tr><th>Cycle</th><th>Days</th><th>Triggers</th><th>Recovery</th><th>Wins</th></tr>${rows}</table></div>`;
}

function recoveryChart(vals) {
  const W = 410, H = 150, pad = 24, bw = (W - pad) / CYCLE;
  const max = Math.max(15, ...vals.filter(v => v != null));
  const y = v => H - 16 - (v / max) * (H - 30);
  const bars = vals.map((v, i) => v == null ? "" :
    `<rect x="${pad + i * bw + 1}" y="${y(v)}" width="${bw - 2}" height="${(v / max) * (H - 30)}" rx="2" fill="${v <= 10 ? "var(--good)" : "var(--accent)"}"><title>Day ${i + 1}: ${fmtMin(v)}</title></rect>`).join("");
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Recovery minutes per day">
    <line x1="${pad}" y1="${H - 16}" x2="${W}" y2="${H - 16}" stroke="var(--line)"/>
    <line x1="${pad}" y1="${y(10)}" x2="${W}" y2="${y(10)}" stroke="var(--good)" stroke-dasharray="4 4"/>
    <text x="0" y="14">${Math.round(max)}m</text><text x="0" y="${y(10) + 3}">10m</text><text x="0" y="${H - 16}">0</text>
    ${bars}
    <text x="${pad}" y="${H - 2}">Day 1</text><text x="${W - 30}" y="${H - 2}">Day 41</text>
  </svg>`;
}

function icsText(morning, night) {
  const start = todayKey().replace(/-/g, "");
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const link = location.href.split("#")[0];
  const icsEsc = s => s.replace(/[\\,;]/g, m => "\\" + m);
  const ev = (id, time, title, desc) => [
    "BEGIN:VEVENT", `UID:${id}-${start}@neurolens`, `DTSTAMP:${stamp}`,
    `DTSTART:${start}T${time.replace(":", "")}00`, "DURATION:PT5M", "RRULE:FREQ=DAILY;COUNT=183",
    `SUMMARY:${icsEsc(title)}`, `DESCRIPTION:${icsEsc(desc + " " + link)}`, `URL:${link}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${icsEsc(title)}`, "TRIGGER:PT0M", "END:VALARM", "END:VEVENT",
  ].join("\r\n");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//NeuroLens//EN", "CALSCALE:GREGORIAN",
    ev("morning", morning, "NeuroLens: morning anchor (5-10 min)", "Pranayama, meditation or mala. Then one focus for the day."),
    ev("night", night, "NeuroLens: night wind-down (2 min)", "A 1-minute breath, then one tap."),
    "END:VCALENDAR", ""].join("\r\n");
}

// ---------- WEEKLY REVIEW ----------
let reviewKey = null; // when set, show a saved review read-only
function weekSummary(end) {
  const from = addDays(end, -6), pFrom = addDays(end, -13), pTo = addDays(end, -7);
  const tr = state.triggers.filter(inRange(from, end)), ptr = state.triggers.filter(inRange(pFrom, pTo));
  const byType = Object.keys(TRIGGER_TYPES).map(t => [t, tr.filter(x => x.type === t)]).filter(x => x[1].length).sort((a, b) => b[1].length - a[1].length);
  const emo = {};
  tr.forEach(t => (t.emotions || []).forEach(e => { emo[e] = (emo[e] || 0) + 1; }));
  const nights = Array.from({ length: 7 }, (_, i) => addDays(from, i)).map(k => state.days[k] && state.days[k].night).filter(Boolean);
  const pnights = Array.from({ length: 7 }, (_, i) => addDays(pFrom, i)).map(k => state.days[k] && state.days[k].night).filter(Boolean);
  const scoreAvg = list => Object.fromEntries(EQ_SCORES.map(s => [s.key, avg(list.map(x => x.scores && x.scores[s.key]).filter(Boolean))]));
  const drivers = {};
  nights.forEach(x => { if (x.driver) drivers[x.driver] = (drivers[x.driver] || 0) + 1; });
  return {
    from, end,
    practised: Array.from({ length: 7 }, (_, i) => addDays(from, i)).filter(k => k >= state.startDate && ["full", "partial"].includes(dayStatus(k))).length,
    triggers: tr.length, prevTriggers: ptr.length,
    recovery: avg(tr.map(t => t.minutes)), prevRecovery: avg(ptr.map(t => t.minutes)),
    top: byType.slice(0, 2).map(([t, l]) => ({ type: t, count: l.length })),
    emotions: Object.entries(emo).sort((a, b) => b[1] - a[1]).slice(0, 3).map(e => e[0]),
    drivers: Object.entries(drivers).sort((a, b) => b[1] - a[1]).slice(0, 2).map(e => e[0]),
    wins: state.wins.filter(inRange(from, end)).length,
    observations: state.observations.filter(inRange(from, end)).length,
    sadhanaDays: Array.from({ length: 7 }, (_, i) => addDays(from, i)).filter(sadhanaOn).length,
    habitVotes: habitVotes(from, end), prevHabitVotes: habitVotes(pFrom, pTo),
    calm: calmOver(from, end), prevCalm: calmOver(pFrom, pTo),
    scores: scoreAvg(nights), prevScores: scoreAvg(pnights),
    insights: nights.map(x => x.insight).filter(Boolean),
  };
}
function trend(a, b, lowerIsBetter) {
  if (a == null || b == null || a === b) return "";
  const better = lowerIsBetter ? a < b : a > b;
  return ` <span class="${better ? "up" : "down"}">${a < b ? "↓" : "↑"}</span>`;
}
function summaryHTML(s) {
  return `
    <div class="stats">
      <div class="stat"><b>${s.practised}/7</b><span>Days practised</span></div>
      <div class="stat"><b>${s.triggers}${trend(s.triggers, s.prevTriggers, true)}</b><span>Triggers (prev ${s.prevTriggers})</span></div>
      <div class="stat"><b>${fmtMin(s.recovery)}${trend(s.recovery, s.prevRecovery, true)}</b><span>Avg recovery</span></div>
    </div>
    <div class="stats" style="margin-top:8px">
      <div class="stat"><b>${s.wins}</b><span>Wins</span></div>
      <div class="stat"><b>${s.observations}</b><span>Observations</span></div>
      <div class="stat"><b>${s.top.length ? TRIGGER_TYPES[s.top[0].type].emoji : "–"}</b><span>Top trigger</span></div>
    </div>
    ${s.calm != null ? `<p class="hint" style="margin:10px 0 0">Calm score <b>${Math.round(s.calm)}/100</b>${trend(s.calm, s.prevCalm, false)}</p>` : ""}
    ${Object.values(s.scores || {}).some(v => v != null) ? `<table class="ratings" style="margin-top:10px"><tr>${EQ_SCORES.map(x => `<th>${esc(x.label)}</th>`).join("")}</tr>
      <tr>${EQ_SCORES.map(x => `<td>${s.scores[x.key] == null ? "–" : s.scores[x.key].toFixed(1)}${trend(s.scores[x.key], s.prevScores[x.key], false)}</td>`).join("")}</tr></table>` : ""}
    ${s.sadhanaDays != null ? `<p class="hint" style="margin:10px 0 0">🪷 Sadhana on <b>${s.sadhanaDays}/7</b> days</p>` : ""}
    ${s.habitVotes ? `<p class="hint" style="margin:4px 0 0">🗳 <b>${s.habitVotes}</b> habit vote${s.habitVotes === 1 ? "" : "s"} for your identity${trend(s.habitVotes, s.prevHabitVotes, false)}</p>` : ""}
    ${s.emotions.length ? `<p class="hint" style="margin:10px 0 0">Feelings you named most: <b>${esc(s.emotions.join(", "))}</b></p>` : ""}
    ${s.drivers.length ? `<p class="hint" style="margin:4px 0 0">Core drivers: <b>${esc(s.drivers.join(", "))}</b></p>` : ""}
    ${s.insights.length ? `<p class="hint" style="margin:10px 0 4px">Your insights this week:</p><ul class="steps">${s.insights.map(i => `<li>${esc(i)}</li>`).join("")}</ul>` : ""}`;
}

function renderReview() {
  if (!state.startDate) { view.innerHTML = notStarted(); return; }
  if (reviewKey && state.reviews[reviewKey]) {
    const r = state.reviews[reviewKey];
    view.innerHTML = `
      <button class="btn back" data-action="goto" data-tab="progress">‹ Insights</button>
      <div class="card"><h2>Week ending ${fmtDate(reviewKey)}</h2>${summaryHTML(r.summary)}</div>
      <div class="card">
        ${r.self ? `<p><b>Pattern in myself:</b> ${esc(r.self)}</p>` : ""}
        ${r.others ? `<p><b>Pattern in others:</b> ${esc(r.others)}</p>` : ""}
        ${Object.entries(r.plans || {}).map(([t, v]) => `<p><b>${TRIGGER_TYPES[t] ? TRIGGER_TYPES[t].emoji + " " + esc(TRIGGER_TYPES[t].label) : esc(t)} plan:</b> ${esc(v)}</p>`).join("")}
        ${r.next ? `<p><b>Focus for the next week:</b> ${esc(r.next)}</p>` : ""}
      </div>`;
    return;
  }
  const tk = todayKey(), s = weekSummary(tk), last = lastReviewKey(), prev = last && state.reviews[last];
  const planTypes = s.top.length ? s.top.map(t => t.type) : ["urgency", "voice"];
  view.innerHTML = `
    <button class="btn back" data-action="goto" data-tab="progress">‹ Insights</button>
    <div class="card">
      <h2>Weekly review</h2>
      <p class="hint">${fmtDate(s.from)} – ${fmtDate(s.end)}. About 5 minutes.</p>
      ${summaryHTML(s)}
    </div>
    ${prev && prev.next ? `<div class="card"><span class="tag">Last week you planned</span><p style="margin:8px 0 0">${esc(prev.next)}</p></div>` : ""}
    <div class="card">
      <h2>Patterns</h2>
      <label class="field"><span>What pattern do you notice in yourself?</span><small>When, with whom, and about what do you get triggered?</small>
        <textarea id="r_self"></textarea></label>
      <label class="field"><span>What pattern do you notice in others?</span><small>Anything you've learned about how people around you react.</small>
        <textarea id="r_others"></textarea></label>
    </div>
    <div class="card">
      <h2>Plan your calm response</h2>
      <p class="hint">${s.top.length ? "Your top triggers this week." : "No triggers logged this week; plan for the two most common ones."} Write one if-then plan for each. You'll see it each time you finish a Reset.</p>
      ${planTypes.map(t => `<label class="field"><span>${TRIGGER_TYPES[t].emoji} ${esc(TRIGGER_TYPES[t].label)}${s.top.find(x => x.type === t) ? ` (${s.top.find(x => x.type === t).count}×)` : ""}</span>
        <input type="text" id="plan_${t}" data-plan="${t}" value="${esc(state.plans[t])}" placeholder="If ___, then I will ___."></label>`).join("")}
      ${srcList(["gollwitzer1999"])}
    </div>
    ${eqReviewCard()}
    ${rocksReviewCard()}
    <div class="card">
      <label class="field"><span>Next week I will focus on…</span><input type="text" id="r_next"></label>
      <button class="btn primary block" data-action="saveReview">Save review</button>
    </div>`;
}

// ---------- rendering ----------
const SCREENS = {
  today: () => renderToday(), reset: () => renderReset(), sadhana: () => renderSadhana(), progress: () => renderProgress(), toolkit: () => renderToolkit(),
  capture: () => renderCapture(), night: () => renderNight(), library: () => renderLibrary(), review: () => renderReview(),
  habits: () => renderHabits(), emotions: () => renderEmotions(), talk: () => renderTalk(), prio: () => renderPrio(), mood: () => renderMood(), rel: () => renderRel(),
  eq: () => renderEQ(), decide: () => renderDecide(), shield: () => renderShield(), renew: () => renderRenew(), body: () => renderBody(),
};
function render() {
  if (shownRoute) scrolls[shownRoute] = window.scrollY; // where we were, in case they come Back
  if (tab === "capture" && captureMode === "trigger" && !state.active) tab = "reset"; // nothing to guide
  const inReset = (tab === "capture" && captureMode === "trigger") || ((tab === "talk" || tab === "prio") && state.active);
  const nav = inReset ? "reset" : NAV_OF[tab] || "progress";
  document.querySelectorAll(".tabs button").forEach(b => {
    const on = b.dataset.tab === nav;
    b.classList.toggle("active", on);
    if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
  });
  SCREENS[tab]();
  renderHeader();
  syncRoute();
  drawerPaint();
}
function leaveFor(t) {
  if (t !== "sadhana") sadhanaLeave();
  if (t !== "night") nightDate = null;
  if (t !== "review") reviewKey = null;
}
function go(t) {
  leaveFor(t); tab = t; render(); window.scrollTo(0, 0);
}
function goBack() { if (history.state && history.state.n > 0) history.back(); else go("toolkit"); }

document.querySelector(".tabs").addEventListener("click", e => { const b = e.target.closest("button"); if (b) go(b.dataset.tab); });
$("#activeBanner").addEventListener("click", e => {
  if (e.currentTarget.dataset.to === "sadhana") { sMode = "meditation"; go("sadhana"); return; }
  captureMode = "trigger"; go("capture");
});
// A <label> around a set of buttons would press the first one when its text is tapped: stop that.
document.addEventListener("click", e => {
  const l = e.target.closest("label.field");
  if (l && l.control && l.control.tagName === "BUTTON" && !e.target.closest("button, a")) e.preventDefault();
});

view.addEventListener("click", onAppClick);
function onAppClick(e) {
  const el = e.target.closest("[data-action]"); if (!el) return;
  const a = el.dataset.action;
  const k = todayKey();
  switch (a) {
    case "start": state.startDate = k; save(); checkStorage(true); render(); break;
    case "persist": checkStorage(true).then(() => toast(storageSafe ? "Protected. The browser will keep your data." : "The browser declined for now. Installing the app usually allows it.")); break;
    case "install":
      if (!installPrompt) return;
      installPrompt.prompt();
      installPrompt.userChoice.finally(() => { installPrompt = null; render(); });
      break;
    case "goto":
      if (el.dataset.m) { captureMode = el.dataset.m; personId = null; }
      go(el.dataset.tab); break;
    case "back": goBack(); break;

    // Today
    case "heroBreath": playerStart("sigh", { from: "today" }); break;
    case "nightBreath": playerStart("calm", { from: "night" }); break;
    case "reset30": playerStart("sigh", { from: "reset", type: el.dataset.type }); break;
    case "focusSet": dayData(k).morning.focus = focusFor(k); save(); render(); break;
    case "focusNext": {
      const m = dayData(k).morning, list = currentPhase().focuses, next = list[(list.indexOf(focusFor(k)) + 1) % list.length];
      m.focusPick = next; if (m.focus) m.focus = next;
      save(); render(); break;
    }
    case "mood": {
      setMood(el.dataset.k, el.dataset.v);
      // On the reflection screen, update in place so unsaved text isn't cleared.
      if (tab === "night") el.parentElement.querySelectorAll(".mood").forEach(b => { b.classList.toggle("selected", b === el); b.setAttribute("aria-pressed", b === el); });
      else render();
      toast("Saved"); break;
    }

    // Capture: trigger
    case "mode": captureMode = el.dataset.m; personId = null; render(); window.scrollTo(0, 0); break;
    case "emotion": {
      const em = el.dataset.e, list = state.active.emotions;
      state.active.emotions = list.includes(em) ? list.filter(x => x !== em) : [...list, em];
      save(); el.classList.toggle("selected"); break;
    }
    case "timebox":
      state.active.timeboxEnd = Date.now() + TRIGGER_TYPES[state.active.type].timeboxMin * 60000; save(); render(); break;
    case "calm": {
      const act = state.active, end = Date.now();
      state.triggers.push({ id: act.id, type: act.type, date: keyOf(new Date(act.start)), start: act.start, end,
        minutes: Math.round((end - act.start) / 6000) / 10, emotions: act.emotions, note: act.note, expectation: act.expectation || "", noticed: act.noticed || null, fit: act.fit || null,
        stop: act.stop || null, quadrant: act.quadrant || null });
      state.active = null; save(); toast("Logged. Well done coming back."); go("reset"); break;
    }
    case "cancelActive":
      if (confirm("Discard this trigger without logging it?")) { state.active = null; save(); render(); }
      break;
    case "logPast": {
      const min = parseFloat($("#pastMin").value);
      if (!(min >= 0)) { toast("Enter minutes to calm"); return; }
      const now = Date.now();
      state.triggers.push({ id: uid(), type: $("#pastType").value, date: k, start: now - min * 60000, end: now,
        minutes: min, emotions: [], note: val("pastNote"), manual: true });
      save(); toast("Added"); render(); break;
    }
    case "delTrigger":
      if (confirm("Delete this trigger entry?")) { state.triggers = state.triggers.filter(t => t.id !== el.dataset.id); save(); render(); }
      break;
    case "win":
      state.wins.push({ id: uid(), type: el.dataset.w, date: k, at: Date.now() });
      save(); if (navigator.vibrate) navigator.vibrate(60); toast(`${WINS[el.dataset.w].emoji} Nice. Logged.`); render(); break;
    case "undoWin": {
      const i = state.wins.map(w => w.date).lastIndexOf(k);
      if (i >= 0) { state.wins.splice(i, 1); save(); render(); }
      break;
    }

    // Capture: observe
    case "obsPick":
      el.parentElement.querySelectorAll(".chip").forEach(c => c.classList.toggle("selected", c === el && !c.classList.contains("selected")));
      break;
    case "obsCue": {
      el.setAttribute("aria-pressed", el.classList.toggle("selected"));
      const g = el.closest(".cue-group"), n = g.querySelectorAll(".chip.selected").length;
      g.querySelector(".cue-n").textContent = n ? `${n} selected` : ""; break;
    }
    case "saveObs": {
      let pid = $("#o_person").value, pname = "";
      if (pid === "__new") {
        pname = val("o_newName");
        if (!pname) { toast("Enter their name"); return; }
        pid = uid(); state.people.push({ id: pid, name: pname, rel: "", baseline: "", triggers: "", helps: "" });
      }
      const baselineEl = view.querySelector('[data-group="baseline"] .chip.selected');
      const cues = [...view.querySelectorAll('[data-action="obsCue"].selected')].map(c => c.dataset.id);
      const o = { id: uid(), date: k, at: Date.now(), personId: pid || null, personName: pname, context: val("o_context"),
        baseline: baselineEl ? baselineEl.dataset.v : "", cues, fact: val("o_fact"), alt1: val("o_alt1"), alt2: val("o_alt2"),
        predict: val("o_predict"), outcome: null };
      if (!o.fact && !cues.length && !o.context) { toast("Add what you saw or tap a cue"); return; }
      state.observations.push(o); save(); toast("Observation saved"); render(); window.scrollTo(0, 0); break;
    }
    case "outcome": {
      const o = state.observations.find(x => x.id === el.dataset.id);
      if (o) { o.outcome = el.dataset.v; o.checkedAt = Date.now(); save(); toast("Checked"); render(); }
      break;
    }
    case "delObs":
      if (confirm("Delete this observation?")) { state.observations = state.observations.filter(o => o.id !== el.dataset.id); save(); render(); }
      break;

    // Capture: people
    case "addPerson": {
      const name = val("p_name");
      if (!name) { toast("Enter a name"); return; }
      state.people.push({ id: uid(), name, rel: val("p_rel"), baseline: "", triggers: "", helps: "" });
      save(); render(); break;
    }
    case "openPerson": personId = el.dataset.id; render(); window.scrollTo(0, 0); break;
    case "closePerson": personId = null; render(); break;
    case "savePerson": {
      const p = state.people.find(x => x.id === personId);
      if (p) { p.baseline = val("pp_baseline"); p.triggers = val("pp_triggers"); p.helps = val("pp_helps"); save(); toast("Saved"); }
      break;
    }
    case "delPerson": {
      const p = state.people.find(x => x.id === personId);
      if (p && confirm(`Remove ${p.name}? Their observations stay in your log.`)) {
        state.observations.forEach(o => { if (o.personId === p.id) { o.personName = p.name; o.personId = null; } });
        state.people = state.people.filter(x => x.id !== p.id); personId = null; save(); render();
      }
      break;
    }

    // Night
    case "score":
      nightPicks.scores[el.dataset.key] = +el.dataset.v;
      el.parentElement.querySelectorAll("button").forEach(b => b.classList.toggle("selected", b === el));
      break;
    case "pick": {
      const g = el.dataset.g, on = nightPicks[g] !== el.dataset.v;
      nightPicks[g] = on ? el.dataset.v : null;
      el.parentElement.querySelectorAll(".chip").forEach(c => c.classList.toggle("selected", on && c === el));
      break;
    }
    case "saveNight": {
      const nk = nightDate || k;
      const nd = dayData(nk);
      nd.night = {
        ...(nd.night || {}), // keeps the check-in and breath
        fact: val("f_fact"), assumption: val("f_assumption"), alt1: val("f_alt1"), alt2: val("f_alt2"),
        spike: val("f_spike"), handled: nightPicks.handled, why1: val("f_why1"), why2: val("f_why2"), why3: val("f_why3"),
        driver: nightPicks.driver, insight: val("f_insight"), scores: { ...nightPicks.scores }, savedAt: Date.now(),
      };
      save(); toast("Reflection saved"); render(); break;
    }

    // Progress & review
    case "openReview": reviewKey = el.dataset.k; go("review"); break;
    case "saveReview": {
      const plans = {};
      view.querySelectorAll("[data-plan]").forEach(i => { const v = i.value.trim(); if (v) { plans[i.dataset.plan] = v; state.plans[i.dataset.plan] = v; } });
      state.reviews[k] = { summary: weekSummary(k), self: val("r_self"), others: val("r_others"), next: val("r_next"), plans, savedAt: Date.now() };
      save(); toast("Review saved"); go("progress"); break;
    }
    case "reminders": {
      const m = $("#remMorning").value || "07:30", n = $("#remNight").value || "21:30";
      state.reminders = { morning: m, night: n }; save();
      download("neurolens-reminders.ics", icsText(m, n), "text/calendar");
      toast("Open the file to add it to your calendar"); break;
    }
    case "export":
      download(`neurolens-backup-${k}.json`, JSON.stringify(state, null, 2), "application/json"); break;
    case "reset":
      if (confirm("Erase ALL your data on this device? This cannot be undone. Export a backup first if you want to keep it.")) {
        state = fresh(); save(); drawerClose(); go("today");
      }
      break;
  }
}

view.addEventListener("input", e => {
  const id = e.target.id;
  if (id === "customFocus") {
    const v = e.target.value.trim(), d = dayData(todayKey());
    d.morning.focus = v || null; save();
  }
  if (id === "activeNote" && state.active) { state.active.note = e.target.value; save(); }
  if (id === "activeExpect" && state.active) { state.active.expectation = e.target.value; save(); }
});
view.addEventListener("change", onAppChange);
function onAppChange(e) {
  const id = e.target.id;
  if (id === "customFocus") render();
  if (id === "o_person") { const n = $("#o_newName"); n.hidden = e.target.value !== "__new"; if (!n.hidden) n.focus(); }
  if (id === "nightDate" && e.target.value) { nightDate = e.target.value; render(); }
  if (id === "startDate" && e.target.value) { state.startDate = e.target.value; save(); render(); toast("Start date updated"); }
  if (id === "importFile" && e.target.files[0]) {
    e.target.files[0].text().then(txt => {
      const s = migrate(JSON.parse(txt));
      if (!s) throw new Error("bad");
      if (!confirm("Replace the data on this device with this backup?")) return;
      state = s; save(); render(); toast("Backup restored");
    }).catch(() => toast("That file is not a valid backup"));
    e.target.value = ""; // so the same file can be chosen again
  }
}

// ---------- live clocks ----------
setInterval(() => {
  const a = state.active; if (!a) return;
  const el = $("#elapsed"); if (el) el.textContent = fmtClock(Date.now() - a.start);
  const bc = $("#bannerClock"); if (bc) bc.textContent = fmtClock(Date.now() - a.start);
  const tb = $("#timebox");
  if (tb && a.timeboxEnd) {
    const left = a.timeboxEnd - Date.now();
    tb.textContent = left > 0 ? fmtClock(left) : "Time's up, re-engage now";
    if (left <= 0 && !a.timeboxAlerted) { a.timeboxAlerted = true; save(); if (navigator.vibrate) navigator.vibrate([300, 150, 300]); }
  }
}, 1000);

// Re-render when the app comes back to the foreground (the date may have changed).
// Only when the date changed, so unsaved typing is never wiped.
let renderedDate = todayKey();
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && todayKey() !== renderedDate && !playerOpen() && !sadhanaBusy()) { renderedDate = todayKey(); render(); }
});

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

// ---------- PWA: install button and protected storage ----------
// All data lives only on this device, so ask the browser not to clear it under storage pressure.
// Chrome decides silently; Firefox shows a prompt, so outside the installed app we only ask on a tap.
let installPrompt = null, storageSafe = null;
const isStandalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const canPersist = () => !!(navigator.storage && navigator.storage.persist);
async function checkStorage(ask) {
  if (!canPersist()) return;
  try { storageSafe = await navigator.storage.persisted(); if (!storageSafe && ask) storageSafe = await navigator.storage.persist(); } catch (e) { /* unsupported */ }
  drawerPaint();
}
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); installPrompt = e; drawerPaint(); });
window.addEventListener("appinstalled", () => { installPrompt = null; toast("NeuroLens installed"); checkStorage(true); });
function pwaHTML() {
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const storage = !canPersist() ? "" : storageSafe
    ? `<p class="hint" style="margin:10px 0 0">✓ <b>Protected:</b> the browser won't clear this data on its own.</p>`
    : `<p class="hint" style="margin:10px 0 6px">Not yet protected: if the device runs low on space, the browser may clear it.</p>
       <button class="btn" data-action="persist">🔒 Protect my data</button>`;
  const install = isStandalone() ? "" : installPrompt
    ? `<button class="btn primary block" data-action="install" style="margin-top:10px">📲 Install NeuroLens</button>`
    : ios ? `<p class="hint" style="margin:10px 0 0">To install: tap <b>Share</b>, then <b>Add to Home Screen</b>. Installed, it works offline and Safari keeps your data.</p>` : "";
  return storage + install;
}
// boot() runs at the end of sadhana.js, once every script has loaded.

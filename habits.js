"use strict";
// ---------- Identity & Habit Lab (Phase 1 of the psychology modules) ----------
// From James Clear, Atomic Habits: change who you are, not just what you do. Every completed habit is a
// "vote" for the identity you chose. Habits are built with the four laws (obvious, attractive, easy,
// satisfying) and broken with their inversions. Data lives in state.growth, on this device only.

const HABIT_IDENTITIES = [
  "I am someone who stays calm under pressure.",
  "I am someone who responds instead of reacting.",
  "I am a patient listener.",
  "I am someone who keeps small promises to myself.",
  "I am someone who makes people feel valued.",
];
// Starter habits, tied to what NeuroLens trains. Each fills the builder's fields; everything stays editable.
const HABIT_STARTERS = [
  { kind: "build", name: "Pause before replying", when: "whenever someone says something that stings", where: "at work and at home",
    stack: "After I feel the sting,", tiny: "Breathe out slowly once before I speak", reward: "Notice that I stayed in charge" },
  { kind: "build", name: "Morning calm breath", when: "7:30 am", where: "by my bed",
    stack: "After I switch off the alarm,", tiny: "Do 3 physiological sighs", reward: "Tick it on the Home screen" },
  { kind: "build", name: "One sincere appreciation", when: "before lunch", where: "at work",
    stack: "After my first meeting,", tiny: "Thank one person for something specific", reward: "See their reaction" },
  { kind: "build", name: "Ask one genuine question", when: "in my first conversation of the day", where: "anywhere",
    stack: "After I greet someone,", tiny: "Ask one question about them and listen to the answer", reward: "Learn one new thing about them" },
  { kind: "build", name: "Two minutes of japa", when: "6:30 pm", where: "my quiet corner",
    stack: "After I get home and change,", tiny: "Count one round of 27 beads", reward: "Enjoy the quiet" },
  { kind: "break", name: "Replying while angry", cue: "Keep the message app closed while the calm-down timer runs",
    reframe: "Waiting 10 minutes protects my reputation and the relationship", friction: "Write the reply as a draft, never send it straight away",
    partner: "" },
  { kind: "break", name: "Interrupting people", cue: "Notice the urge to jump in as a signal, not an instruction",
    reframe: "Letting people finish makes them listen to me more", friction: "Hold a pen or touch my thumb and finger until they stop",
    partner: "" },
  { kind: "break", name: "Scrolling in bed", cue: "Charge the phone outside the bedroom",
    reframe: "Better sleep makes tomorrow's patience easier", friction: "Log out of the app that pulls me in most",
    partner: "" },
];

function G() {
  if (!state.growth) state.growth = {};
  const g = state.growth;
  if (!Array.isArray(g.habits)) g.habits = [];
  if (!g.log || typeof g.log !== "object") g.log = {};
  if (!Array.isArray(g.scorecard)) g.scorecard = [];
  if (g.identity === undefined) g.identity = null;
  return g;
}
const activeHabits = () => G().habits.filter(h => h.active !== false);
const habitDone = (id, k) => !!(G().log[k] && G().log[k][id]);
function habitStreak(h, k = todayKey()) {
  let d = habitDone(h.id, k) ? k : addDays(k, -1), n = 0;
  while (d >= h.created && habitDone(h.id, d)) { n++; d = addDays(d, -1); }
  return n;
}
// Never miss twice: 1 = missed yesterday, 2 = missed the last two days.
function habitMisses(h, k = todayKey()) {
  const y = addDays(k, -1), y2 = addDays(k, -2);
  if (y < h.created || habitDone(h.id, y)) return 0;
  return y2 >= h.created && !habitDone(h.id, y2) ? 2 : 1;
}
function habitVotes(from, to) {
  let n = 0;
  for (const [k, day] of Object.entries(G().log)) if (k >= from && k <= to) n += Object.values(day).filter(Boolean).length;
  return n;
}
// Goldilocks rule: done on 12 of the last 14 days (and at least 14 days old) → offer to step it up.
function habitReady(h, k = todayKey()) {
  if (diffDays(h.created, k) < 14) return false;
  let n = 0; for (let i = 0; i < 14; i++) if (habitDone(h.id, addDays(k, -i))) n++;
  return n >= 12;
}
function identityShort() {
  const s = (G().identity && G().identity.statement) || "";
  return s.replace(/^I am (someone who |a |an )?/i, "").replace(/\.$/, "");
}

// ---------- Home card ----------
function habitsHomeCard() {
  if (!state.startDate) return "";
  const g = G(), hs = activeHabits(), k = todayKey();
  if (!g.identity && !hs.length) return `<div class="card hab-cta">
      <h2>Who are you becoming?</h2>
      <p class="hint">Pick one identity and one tiny habit that proves it. Two minutes to set up; every tick is a vote for the person you want to be.</p>
      <button class="btn primary block" data-action="h:open">Set up my identity &amp; first habit</button>
    </div>`;
  const votes = hs.filter(h => habitDone(h.id, k)).length;
  return `<div class="card hab-card">
    <div class="hab-head"><div>${g.identity ? `<small>I am becoming</small><b>${esc(identityShort())}</b>` : `<b>Your habits</b>`}</div>
      <span class="pchip">${votes}/${hs.length} today</span></div>
    ${hs.length ? `<ul class="hab-list">${hs.map(h => {
      const done = habitDone(h.id, k), miss = habitMisses(h, k), st = habitStreak(h, k);
      return `<li class="${done ? "done" : ""}">
        <button class="hab-tick" data-action="h:tick" data-id="${h.id}" aria-pressed="${done}" aria-label="${done ? "Undo" : "Done"}: ${esc(h.name)}">${done ? "✓" : ""}</button>
        <span><b>${h.kind === "break" ? "Avoid: " : ""}${esc(h.name)}</b>
        <small>${done ? (st > 1 ? `${st}-day streak` : "Vote cast") : miss === 1 ? `<em class="warn">Missed yesterday. Never miss twice: just do the 2-minute version.</em>` : miss === 2 ? `<em class="warn">Two days missed. Restart small today; that's all it takes.</em>` : esc(h.kind === "break" ? (h.friction || "") : (h.tiny || ""))}</small></span></li>`;
    }).join("")}</ul>` : `<p class="hint" style="margin:8px 0 0">No habits yet.</p>`}
    <button class="linkbtn" data-action="h:open" style="margin-top:8px">Open Habit Lab ›</button>
  </div>`;
}

// ---------- Insights card ----------
function habitsInsightCard() {
  const g = G(), hs = activeHabits(), k = todayKey();
  const week = habitVotes(addDays(k, -6), k), prev = habitVotes(addDays(k, -13), addDays(k, -7)), total = habitVotes("0000", "9999");
  return `<div class="card">
    <h2>Identity &amp; habits</h2>
    <p class="hint">${g.identity ? `“${esc(g.identity.statement)}”` : "No identity chosen yet."}</p>
    <div class="stats">
      <div class="stat"><b>${week}${trend(week, prev, false)}</b><span>Votes this week</span></div>
      <div class="stat"><b>${total}</b><span>Votes in total</span></div>
      <div class="stat"><b>${hs.length}</b><span>Active habits</span></div>
    </div>
    <button class="btn block" data-action="h:open" style="margin-top:12px">Open Habit Lab</button>
  </div>`;
}

// ---------- Habit Lab ----------
let hEdit = null; // the habit being created or edited (a draft object)
function renderHabits() {
  const g = G(), k = todayKey(), hs = g.habits;
  const idText = g.identity ? g.identity.statement : "";
  const week = habitVotes(addDays(k, -6), k);
  view.innerHTML = `
    <button class="btn" data-action="goto" data-tab="progress" style="margin-bottom:12px">‹ Insights</button>
    <div class="card">
      <h2>Identity</h2>
      <p class="hint">Start with who you want to be, not what you want to get. Each habit you complete is a vote for this person.</p>
      <input type="text" id="hIdentity" value="${esc(idText)}" placeholder="I am someone who stays calm under pressure.">
      <div class="chips" style="margin-top:8px">${HABIT_IDENTITIES.map((x, i) => `<button class="chip" data-action="h:idpick" data-i="${i}">${esc(x.replace(/^I am (someone who )?/, "").replace(/\.$/, ""))}</button>`).join("")}</div>
      <button class="btn primary" data-action="h:idsave" style="margin-top:10px">Save identity</button>
      ${g.identity ? `<p class="hint" style="margin:10px 0 0"><b>${week}</b> vote${week === 1 ? "" : "s"} for this identity in the last 7 days.</p>` : ""}
    </div>

    ${hEdit ? habitFormHTML() : `
    <div class="card">
      <h2>Your habits</h2>
      ${hs.length ? `<ul class="hab-rows">${hs.map(habitRowHTML).join("")}</ul>` : `<p class="hint">No habits yet. Start with one; small is the point.</p>`}
      ${activeHabits().length >= 3 ? `<p class="hint" style="margin:8px 0 0">You have ${activeHabits().length} active habits. Clear's advice: master one before adding more.</p>` : ""}
      <div class="row" style="margin-top:12px"><button class="btn primary" data-action="h:new" data-kind="build" style="flex:1">＋ Build a habit</button><button class="btn" data-action="h:new" data-kind="break" style="flex:1">－ Break a habit</button></div>
    </div>`}

    ${fold("hScore", "Habits Scorecard", scorecardHTML())}
    ${fold("hLaws", "How habits work (the four laws)", `
      <p class="hint">Every habit runs the same loop: cue → craving → response → reward. To build one, make each step work for you; to break one, turn each step against it.</p>
      <table class="ratings laws"><tr><th></th><th>Build</th><th>Break</th></tr>
        <tr><td>Cue</td><td>Make it obvious</td><td>Make it invisible</td></tr>
        <tr><td>Craving</td><td>Make it attractive</td><td>Make it unattractive</td></tr>
        <tr><td>Response</td><td>Make it easy</td><td>Make it difficult</td></tr>
        <tr><td>Reward</td><td>Make it satisfying</td><td>Make it unsatisfying</td></tr></table>
      <ul class="steps" style="margin-top:10px">
        <li><b>Two-minute rule:</b> any new habit should take under two minutes to start.</li>
        <li><b>Never miss twice:</b> one miss is an accident; two is the start of a new habit.</li>
        <li><b>Repetitions, not days:</b> what makes a habit automatic is how many times you do it.</li>
        <li><b>Goldilocks rule:</b> when it gets easy, step it up a little; boredom ends more habits than failure.</li>
      </ul>
      <p class="src">James Clear (2018). Atomic Habits.</p>`)}`;
}
function habitRowHTML(h) {
  const k = todayKey(), st = habitStreak(h, k), off = h.active === false;
  const dots = Array.from({ length: 7 }, (_, i) => addDays(k, i - 6)).map(d => `<i class="${d < h.created ? "pre" : habitDone(h.id, d) ? "on" : ""}" title="${d}"></i>`).join("");
  return `<li class="${off ? "off" : ""}">
    <div class="hab-row-top"><b>${h.kind === "break" ? "Avoid: " : ""}${esc(h.name)}</b><span class="hab-dots">${dots}</span></div>
    <small>${h.kind === "break" ? esc(h.friction || h.cue || "") : `${h.stack ? esc(h.stack) + " " : ""}${esc(h.tiny || "")}`}</small>
    <div class="row hab-meta"><span class="src">${off ? "Paused" : st ? `${st}-day streak` : "No streak yet"}${h.level > 1 ? ` · level ${h.level}` : ""}</span>
      ${!off && habitReady(h) ? `<button class="chip" data-action="h:levelup" data-id="${h.id}">It's easy now: step it up</button>` : ""}
      <span style="flex:1"></span>
      <button class="linkbtn" data-action="h:edit" data-id="${h.id}">Edit</button>
      <button class="linkbtn" data-action="h:pause" data-id="${h.id}">${off ? "Resume" : "Pause"}</button>
      <button class="x" data-action="h:del" data-id="${h.id}" aria-label="Delete ${esc(h.name)}">×</button></div>
  </li>`;
}
function habitFormHTML() {
  const h = hEdit, b = h.kind !== "break", f = (id, label, hint, ph) => `<label class="field"><span>${label}</span>${hint ? `<small>${hint}</small>` : ""}
    <input type="text" id="hf_${id}" value="${esc(h[id] || "")}" placeholder="${esc(ph)}"></label>`;
  const starters = HABIT_STARTERS.map((s, i) => [s, i]).filter(([s]) => s.kind === h.kind);
  return `<div class="card hab-form">
    <div class="seg" style="margin-bottom:12px">${[["build", "Build a habit"], ["break", "Break a habit"]].map(([v, l]) => `<button class="${h.kind === v ? "active" : ""}" data-action="h:kind" data-kind="${v}">${l}</button>`).join("")}</div>
    ${!h.id ? `<p class="hint" style="margin:0 0 6px">Start from an example, or write your own:</p>
      <div class="chips" style="margin-bottom:12px">${starters.map(([s, i]) => `<button class="chip" data-action="h:starter" data-i="${i}">${esc(s.name)}</button>`).join("")}</div>` : ""}
    ${f("name", b ? "The habit" : "The habit to break", "", b ? "Pause before replying" : "Replying while angry")}
    ${b ? `
      <p class="law">1 · Make it obvious</p>
      ${f("when", "When", "A time or a situation.", "7:30 am / whenever someone criticises me")}
      ${f("where", "Where", "", "at my desk")}
      ${f("stack", "Habit stack", "Tie it to something you already do: “After ___,”", "After I pour my morning tea,")}
      <p class="law">2 · Make it attractive</p>
      ${f("reward", "Reward or something you enjoy with it", "Pair it with something you like, or note the good feeling.", "Notice that I stayed in charge")}
      <p class="law">3 · Make it easy</p>
      ${f("tiny", "Two-minute version", "The smallest version that still counts. Start here.", "Breathe out slowly once before I speak")}
      <p class="law">4 · Make it satisfying</p>
      <p class="hint" style="margin:0 0 12px">Tick it on Home the moment it's done: each tick is a vote for your identity, and the streak keeps the chain going.</p>`
    : `
      <p class="law">1 · Make it invisible</p>
      ${f("cue", "Remove or spot the cue", "What sets it off, and how can you see it less?", "Charge the phone outside the bedroom")}
      <p class="law">2 · Make it unattractive</p>
      ${f("reframe", "Reframe it", "What do you gain by not doing it?", "Waiting protects the relationship")}
      <p class="law">3 · Make it difficult</p>
      ${f("friction", "Add friction", "One extra step between you and the habit.", "Write a draft, never send straight away")}
      <p class="law">4 · Make it unsatisfying</p>
      ${f("partner", "Accountability partner (optional)", "Someone who'll ask you how it went.", "A friend's name")}
      <p class="hint" style="margin:0 0 12px">Each day you avoid it, tick it on Home: that is a vote too.</p>`}
    <div class="row"><button class="btn primary" data-action="h:save" style="flex:1">${h.id ? "Save changes" : "Add habit"}</button><button class="btn" data-action="h:cancel">Cancel</button></div>
  </div>`;
}
const HFIELDS = ["name", "when", "where", "stack", "reward", "tiny", "cue", "reframe", "friction", "partner"];
function readHabitForm() { if (hEdit) HFIELDS.forEach(id => { const el = document.getElementById("hf_" + id); if (el) hEdit[id] = el.value.trim(); }); }
function scorecardHTML() {
  const sc = G().scorecard;
  return `<p class="hint">List what you already do in a normal day, then mark each: <b>+</b> helps the person you want to be, <b>–</b> works against it, <b>=</b> neutral. No judgement: just notice.</p>
    ${sc.length ? `<ul class="list score-list">${sc.map(x => `<li><span>${esc(x.text)}</span><span class="row nowrap">${["+", "=", "–"].map(m => `<button class="chip ${x.mark === m ? "selected" : ""}" data-action="h:mark" data-id="${x.id}" data-m="${m}">${m}</button>`).join("")}<button class="x" data-action="h:scdel" data-id="${x.id}" aria-label="Remove">×</button></span></li>`).join("")}</ul>` : ""}
    <div class="row" style="margin-top:8px"><input type="text" id="hScoreText" placeholder="e.g. Check phone first thing in the morning" style="flex:1"><button class="btn" data-action="h:scadd">Add</button></div>
    ${sc.length ? `<p class="hint" style="margin:10px 0 0">${sc.filter(x => x.mark === "+").length} help · ${sc.filter(x => x.mark === "–").length} work against · ${sc.filter(x => x.mark === "=").length} neutral. A “–” is a good candidate for “Break a habit”.</p>` : ""}`;
}

// ---------- actions ----------
view.addEventListener("click", e => {
  const el = e.target.closest("[data-action]"); if (!el) return;
  const a = el.dataset.action; if (!a.startsWith("h:")) return;
  const g = G(), k = todayKey(), id = el.dataset.id, h = id && g.habits.find(x => x.id === id);
  switch (a.slice(2)) {
    case "open": hEdit = !g.habits.length && g.identity ? { kind: "build" } : null; go("habits"); break;
    case "tick": {
      if (!h) return;
      const day = g.log[k] || (g.log[k] = {});
      if (day[h.id]) delete day[h.id]; else { day[h.id] = true; if (navigator.vibrate) navigator.vibrate(30);
        toast(g.identity ? `+1 vote: ${identityShort()}` : `${h.name}: done`); }
      save(); render(); break;
    }
    case "idpick": { const i = document.getElementById("hIdentity"); if (i) i.value = HABIT_IDENTITIES[+el.dataset.i]; break; }
    case "idsave": {
      const v = val("hIdentity"); if (!v) { toast("Write one line first"); return; }
      g.identity = { statement: v, created: (g.identity && g.identity.created) || k };
      if (!g.habits.length) hEdit = { kind: "build" }; // next step: the first habit
      save(); toast("Identity saved"); render(); break;
    }
    case "new": hEdit = { kind: el.dataset.kind || "build" }; render(); break;
    case "kind": readHabitForm(); hEdit.kind = el.dataset.kind; render(); break;
    case "starter": { const s = HABIT_STARTERS[+el.dataset.i]; hEdit = { ...hEdit, ...s }; render(); break; }
    case "edit": hEdit = { ...h }; render(); window.scrollTo(0, 0); break;
    case "cancel": hEdit = null; render(); break;
    case "save": {
      readHabitForm();
      if (!hEdit.name) { toast("Give the habit a name"); return; }
      if (hEdit.id) Object.assign(g.habits.find(x => x.id === hEdit.id), hEdit);
      else g.habits.push({ ...hEdit, id: uid(), created: k, active: true, level: 1 });
      hEdit = null; save(); toast("Habit saved. Tick it on Home when it's done."); render(); break;
    }
    case "pause": h.active = h.active === false; save(); render(); break;
    case "del": if (confirm(`Delete “${h.name}” and its history?`)) { g.habits = g.habits.filter(x => x !== h); Object.values(g.log).forEach(d => delete d[h.id]); save(); render(); } break;
    case "levelup": hEdit = { ...h, level: (h.level || 1) + 1 }; toast("Make the two-minute version a little harder, then save"); render(); window.scrollTo(0, 0); break;
    case "scadd": { const t = val("hScoreText"); if (!t) return; g.scorecard.push({ id: uid(), text: t, mark: null }); save(); render(); break; }
    case "mark": { const x = g.scorecard.find(s => s.id === id); if (x) { x.mark = x.mark === el.dataset.m ? null : el.dataset.m; save(); render(); } break; }
    case "scdel": g.scorecard = g.scorecard.filter(s => s.id !== id); save(); render(); break;
  }
});
view.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.id === "hScoreText") { e.preventDefault(); view.querySelector('[data-action="h:scadd"]').click(); } });

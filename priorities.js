"use strict";
// ---------- First things first: Urgent vs Important (Phase 4 of the psychology modules) ----------
// Translated into practice, not quoted:
//  · Covey, The 7 Habits (Habit 3): sort by urgent vs important; give the week to what is important but not
//    urgent, planned by your roles (Habit 7's renewal is the "Myself" role).
//  · Friedman & Rosenman, Type A Behavior: hurry sickness: feeling everything is urgent and others too slow.
//  · The "will this matter in 7 days?" check already in the Trigger flow.
// Two tools: the Delay sorter (for the moment impatience hits, with a follow-up that tests whether waiting
// really cost anything) and Big rocks (one important, non-urgent goal per role each week, reviewed Sunday).
// Data lives in state.prio, on this device only.

const PRIO_Q = {
  q1: { name: "Urgent and important", short: "Act now, calmly", emoji: "🔴",
    advice: "This one is real. Act today, but calmly: one specific question with a time, no blame. “What would help this get done by 4 pm?”" },
  q2: { name: "Important, not urgent", short: "Schedule it", emoji: "🟢",
    advice: "It matters, but not this minute. Agree a check-in time and let them work until then. Chasing it now only adds pressure." },
  q3: { name: "Feels urgent, not important", short: "Let it run at their pace", emoji: "🟡",
    advice: "The urgency is yours, not the situation's. Let it move at their speed, or hand it back once with a clear deadline, then step away." },
  q4: { name: "Neither", short: "Let it go", emoji: "⚪",
    advice: "This one is noise. Let it go and put the energy into something that matters to you." },
};
const PRIO_ASK = [
  ["deadline", "Is there a real deadline or cost today if it waits?", "Not just a feeling that it should be done by now."],
  ["important", "Does it affect an important goal, or someone you care about?", ""],
  ["matter7", "Will this matter in 7 days?", "If not, it's “scheduled”, not “urgent”."],
];
const PRIO_CHECKS = [["later", "Later today", 0], ["tomorrow", "Tomorrow", 1], ["3days", "In 3 days", 3], ["week", "Next week", 7]];
const ROLE_SUGGEST = ["Myself", "Partner", "Parent", "Son / daughter", "Friend", "Manager", "Team member", "Learner"];

function PR() {
  if (!state.prio || typeof state.prio !== "object") state.prio = {};
  const p = state.prio;
  if (!Array.isArray(p.delays)) p.delays = [];
  if (!Array.isArray(p.roles)) p.roles = [];
  if (!p.weeks || typeof p.weeks !== "object") p.weeks = {};
  return p;
}
// Monday of the week containing k.
function weekOf(k) { const day = parseKey(k).getDay(); return addDays(k, -((day + 6) % 7)); }
function quadrant(d) {
  const urgent = d.deadline === true, important = d.important === true || d.matter7 === true;
  return urgent ? (important ? "q1" : "q3") : (important ? "q2" : "q4");
}
// A delay's follow-up is due from the day after it was sorted, once its check-in date (if any) has come.
const delayDue = (d, k = todayKey()) => !d.outcome && d.date < k && (!d.check || d.check <= k);
function delayStats(days = 60, k = todayKey()) {
  const from = addDays(k, -(days - 1)), rows = PR().delays.filter(d => d.date >= from && d.outcome);
  const fine = rows.filter(d => d.outcome === "fine").length;
  return { n: rows.length, fine, pct: rows.length ? Math.round(100 * fine / rows.length) : null,
    sorted: PR().delays.filter(d => d.date >= from).length };
}
function weekRocks(wk) { const p = PR(); return (p.weeks[wk] && p.weeks[wk].rocks) || []; }

// ---------- card on the live Trigger screen (impatience only) ----------
function delaySortCTA() {
  return `<div class="card accent-card">
    <span class="tag">Urgent or important?</span>
    <p style="margin:8px 0 10px">Three quick questions tell you whether to act now, schedule it, or let it run at their pace.</p>
    <button class="btn block" data-action="p:sortNow">⏱ Sort this delay</button>
  </div>`;
}

// ---------- Insights card ----------
function prioInsightCard() {
  const s = delayStats(), wk = weekOf(todayKey()), rocks = weekRocks(wk), done = rocks.filter(r => r.done).length;
  return `<div class="card">
    <h2>First things first</h2>
    <p class="hint">Urgent isn't the same as important.</p>
    <div class="stats">
      <div class="stat"><b>${s.sorted}</b><span>Delays sorted (60 days)</span></div>
      <div class="stat"><b>${s.pct == null ? "–" : s.pct + "%"}</b><span>Turned out fine to wait</span></div>
      <div class="stat"><b>${rocks.length ? `${done}/${rocks.length}` : "–"}</b><span>Big rocks this week</span></div>
    </div>
    <button class="btn block" data-action="p:open" style="margin-top:12px">Open First things first</button>
  </div>`;
}

// ---------- weekly review card ----------
function rocksReviewCard() {
  const k = todayKey(), wk = weekOf(k), rocks = weekRocks(wk), s = delayStats(7);
  return `<div class="card">
    <h2>Big rocks</h2>
    ${rocks.length ? `<p class="hint" style="margin:0 0 6px">This week: <b>${rocks.filter(r => r.done).length} of ${rocks.length}</b> done.</p>
      <ul class="steps">${rocks.map(r => `<li>${r.done ? "✓" : "○"} <b>${esc(r.role)}:</b> ${esc(r.text)}</li>`).join("")}</ul>`
      : `<p class="hint" style="margin:0">No big rocks planned this week.</p>`}
    ${s.n ? `<p class="hint" style="margin:8px 0 0">${s.fine} of ${s.n} delays you sorted this week turned out fine to wait.</p>` : ""}
    <button class="btn block" data-action="p:plan" style="margin-top:10px">Plan next week's big rocks</button>
  </div>`;
}

// ---------- screen ----------
let pDraft = null, pWeek = null;
function renderPrio() {
  const p = PR(), k = todayKey(), wk = pWeek || weekOf(k), rocks = weekRocks(wk);
  const due = p.delays.filter(d => delayDue(d, k)), recent = p.delays.filter(d => d.outcome).slice(-5).reverse(), s = delayStats();
  const back = state.active ? `<button class="btn" data-action="goto" data-tab="capture" data-m="trigger" style="margin-bottom:12px">‹ Back to reset</button>`
    : `<button class="btn back" data-action="goto" data-tab="toolkit">‹ Insights</button>`;
  view.innerHTML = `${back}
    ${pDraft ? sorterHTML() : `
    <div class="card">
      <h2>Delay sorter</h2>
      <p class="hint">Impatient because something isn't done yet? Sort it before you chase it. It takes 15 seconds.</p>
      <button class="btn primary block" data-action="p:new">⏱ Sort a delay</button>
      ${s.n ? `<p class="hint" style="margin:10px 0 0"><b>${s.fine} of ${s.n}</b> delays you sorted turned out fine to wait. Remember that number the next time it feels urgent.</p>` : ""}
    </div>`}

    ${due.length ? `<div class="card"><h2>Looking back</h2><p class="hint">Did waiting actually cost anything?</p><ul class="hab-rows">${due.map(d => `<li>
      <div class="hab-row-top"><b>${PRIO_Q[d.q].emoji} ${esc(d.what)}</b><span class="src">${fmtDate(d.date)}</span></div>
      <div class="chips" style="margin-top:6px"><button class="chip" data-action="p:out" data-id="${d.id}" data-v="fine">It was fine</button><button class="chip" data-action="p:out" data-id="${d.id}" data-v="cost">It cost something</button><button class="x" data-action="p:del" data-id="${d.id}" aria-label="Delete">×</button></div></li>`).join("")}</ul></div>` : ""}

    <div class="card">
      <div class="hab-head"><div><small>Week of ${fmtDate(wk)}</small><b>Big rocks</b></div>
        <span class="row nowrap"><button class="linkbtn" data-action="p:wk" data-d="-7">‹ prev</button>${wk < weekOf(k) || wk === weekOf(k) ? `<button class="linkbtn" data-action="p:wk" data-d="7" style="margin-left:10px">next ›</button>` : ""}</span></div>
      <p class="hint" style="margin-top:8px">One important, non-urgent goal for each role in your life. These are what urgent things push out, so they go in first.</p>
      ${p.roles.length ? `<ul class="hab-list">${p.roles.map(role => { const r = rocks.find(x => x.role === role) || {}; return `<li class="${r.done ? "done" : ""}">
          <button class="hab-tick" data-action="p:rockTick" data-role="${esc(role)}" ${r.text ? "" : "disabled"} aria-pressed="${!!r.done}" aria-label="Done: ${esc(role)}">${r.done ? "✓" : ""}</button>
          <span style="flex:1"><b>${esc(role)}</b><input type="text" class="rock-in" data-role="${esc(role)}" value="${esc(r.text || "")}" placeholder="${role === "Myself" ? "e.g. three 20-minute walks (body, mind, heart, spirit)" : "One thing that would really matter this week"}"></span></li>`; }).join("")}</ul>`
      : `<p class="hint">Start by adding your roles.</p>`}
      <details class="srcs" ${p.roles.length ? "" : "open"}><summary>Edit roles</summary>
        <div class="chips" style="margin-top:8px">${ROLE_SUGGEST.map(r => `<button class="chip ${p.roles.includes(r) ? "selected" : ""}" data-action="p:role" data-v="${esc(r)}">${esc(r)}</button>`).join("")}</div>
        <div class="row" style="margin-top:8px"><input type="text" id="p_role" placeholder="Another role" style="flex:1"><button class="btn" data-action="p:roleAdd">Add</button></div>
        <p class="hint" style="margin:6px 0 0">Seven at most; fewer is better.</p></details>
    </div>

    ${recent.length ? `<div class="card"><h2>Recent delays</h2><ul class="list">${recent.map(d => `<li><span>${PRIO_Q[d.q].emoji} ${esc(d.what)}</span><span class="src nowrap">${d.outcome === "fine" ? "fine to wait" : "cost something"}</span></li>`).join("")}</ul></div>` : ""}

    ${fold("pMatrix", "The urgent / important matrix", `
      <table class="ratings laws"><tr><th></th><th>Urgent</th><th>Not urgent</th></tr>
        <tr><td>Important</td><td>🔴 Crises and real deadlines: act</td><td>🟢 Planning, relationships, health, learning: <b>schedule</b></td></tr>
        <tr><td>Not important</td><td>🟡 Interruptions, other people's pace: <b>let it run</b></td><td>⚪ Busywork: drop</td></tr></table>
      <p class="hint" style="margin-top:10px">Effective people spend more time in 🟢 and less in 🔴, because the green work prevents the red. Hurry sickness is the opposite: treating 🟡 as 🔴, and getting angry at people for not doing the same.</p>
      <p class="src">Stephen R. Covey (1989). The 7 Habits of Highly Effective People · Friedman &amp; Rosenman (1974). Type A Behavior and Your Heart. Ideas summarised in our own words.</p>`)}`;
}
function sorterHTML() {
  const d = pDraft, answered = PRIO_ASK.every(([key]) => typeof d[key] === "boolean"), q = answered && quadrant(d);
  return `<div class="card hab-form">
    <h2>Sort this delay</h2>
    <label class="field"><span>What are you waiting on?</span><input type="text" id="p_what" value="${esc(d.what || "")}" placeholder="Ravi hasn't sent the figures"></label>
    ${PRIO_ASK.map(([key, qn, hint]) => `<p class="law" style="text-transform:none;letter-spacing:0;font-size:14px">${qn}</p>${hint ? `<p class="hint" style="margin:-2px 0 6px">${hint}</p>` : ""}
      <div class="seg wrap">${[[true, "Yes"], [false, "No"]].map(([v, l]) => `<button class="${d[key] === v ? "active" : ""}" data-action="p:ans" data-k="${key}" data-v="${v}">${l}</button>`).join("")}</div>`).join("")}
    ${q ? `<div class="prio-result ${q}"><b>${PRIO_Q[q].emoji} ${PRIO_Q[q].name}: ${PRIO_Q[q].short}</b><p>${esc(PRIO_Q[q].advice)}</p></div>
      ${q !== "q4" ? `<p class="law">When will you check on it?</p><div class="chips">${PRIO_CHECKS.map(([v, l]) => `<button class="chip ${d.checkIn === v ? "selected" : ""}" data-action="p:check" data-v="${v}">${l}</button>`).join("")}</div>` : ""}
      <div class="row" style="margin-top:12px"><button class="btn primary" data-action="p:save" style="flex:1">Save</button><button class="btn" data-action="p:cancel">Cancel</button></div>`
    : `<div class="row" style="margin-top:12px"><button class="btn" data-action="p:cancel">Cancel</button></div>`}
  </div>`;
}

// ---------- actions ----------
view.addEventListener("click", ev => {
  const el = ev.target.closest("[data-action]"); if (!el) return;
  const a = el.dataset.action; if (!a.startsWith("p:")) return;
  const p = PR(), k = todayKey();
  const readWhat = () => { const w = document.getElementById("p_what"); if (w && pDraft) pDraft.what = w.value.trim(); };
  switch (a.slice(2)) {
    case "open": pDraft = null; pWeek = null; go("prio"); break;
    case "plan": pDraft = null; pWeek = addDays(weekOf(k), 7); go("prio"); break;
    case "sortNow": pDraft = { what: (state.active && state.active.note) || "", fromTrigger: state.active ? state.active.id : null }; pWeek = null; go("prio"); window.scrollTo(0, 0); break;
    case "new": pDraft = { what: "" }; render(); break;
    case "new0": pDraft = { what: "" }; pWeek = null; go("prio"); break;
    case "ans": readWhat(); pDraft[el.dataset.k] = el.dataset.v === "true"; render(); break;
    case "check": readWhat(); pDraft.checkIn = pDraft.checkIn === el.dataset.v ? null : el.dataset.v; render(); break;
    case "cancel": pDraft = null; render(); break;
    case "save": {
      readWhat();
      if (!pDraft.what) { toast("Say what you're waiting on"); return; }
      const q = quadrant(pDraft), c = PRIO_CHECKS.find(x => x[0] === pDraft.checkIn);
      p.delays.push({ id: uid(), date: k, what: pDraft.what, deadline: pDraft.deadline, important: pDraft.important, matter7: pDraft.matter7, q,
        check: c ? addDays(k, c[2]) : null, triggerId: pDraft.fromTrigger || null, outcome: q === "q4" ? "fine" : null });
      if (state.active && state.active.id === pDraft.fromTrigger) state.active.quadrant = q;
      pDraft = null; save(); toast(q === "q1" ? "Act calmly. One clear question." : q === "q4" ? "Let go. Logged." : "Saved. You'll be asked later whether waiting cost anything.");
      if (state.active) { captureMode = "trigger"; go("capture"); } else render(); break;
    }
    case "out": { const d = p.delays.find(x => x.id === el.dataset.id); if (d) { d.outcome = el.dataset.v; save(); toast(d.outcome === "fine" ? "Another one that didn't need chasing." : "Good to know. Next time, raise it earlier and calmly."); render(); } break; }
    case "del": p.delays = p.delays.filter(x => x.id !== el.dataset.id); save(); render(); break;
    case "wk": pWeek = addDays(pWeek || weekOf(k), +el.dataset.d); render(); break;
    case "role": {
      const v = el.dataset.v, i = p.roles.indexOf(v);
      if (i >= 0) p.roles.splice(i, 1); else if (p.roles.length >= 7) { toast("Seven roles at most"); return; } else p.roles.push(v);
      save(); render(); break;
    }
    case "roleAdd": { const v = val("p_role"); if (!v || p.roles.includes(v)) return; if (p.roles.length >= 7) { toast("Seven roles at most"); return; } p.roles.push(v); save(); render(); break; }
    case "rockTick": {
      const wk = pWeek || weekOf(k), w = p.weeks[wk]; const r = w && w.rocks.find(x => x.role === el.dataset.role); if (!r) return;
      r.done = !r.done; save(); if (r.done) toast("Big rock done. That's the week well spent."); render(); break;
    }
  }
});
view.addEventListener("input", ev => {
  const el = ev.target; if (!el.classList || !el.classList.contains("rock-in")) return;
  const p = PR(), wk = pWeek || weekOf(todayKey()), w = p.weeks[wk] || (p.weeks[wk] = { rocks: [] });
  let r = w.rocks.find(x => x.role === el.dataset.role);
  if (!r) { r = { role: el.dataset.role, text: "", done: false }; w.rocks.push(r); }
  r.text = el.value.trim(); if (!r.text) w.rocks = w.rocks.filter(x => x !== r);
  save();
  const tick = el.closest("li") && el.closest("li").querySelector(".hab-tick"); if (tick) tick.disabled = !r.text;
});

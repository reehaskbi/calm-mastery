"use strict";
// ---------- Weekly EQ profile (Phase 7 of the psychology modules) ----------
// Translated into practice, not quoted: Goleman, Emotional Intelligence, organises EQ into five areas:
// knowing your emotions, managing them, motivating yourself, recognising emotions in others, and handling
// relationships. Each week you rate yourself 1–5 on each (in the weekly review or here), and the app sets
// your rating beside what your own logs show, then points your lowest area at the module that trains it.
// Data lives in state.eqp, on this device only.

const EQ_DOMAINS = [
  { key: "aware", name: "Self-awareness", emoji: "🔍", q: "How well did I notice my feelings while they were happening?",
    tip: "Catch feelings earlier: answer the replay question on every trigger, and name one feeling at lunch each day.", open: "e:open", openLabel: "Emotion Lab" },
  { key: "manage", name: "Managing emotions", emoji: "🌊", q: "When upset, how well did I calm down and choose my response?",
    tip: "Use the Stoplight before you reply, cool off away from the trigger, and don't feed the anger by replaying it.", open: "m:open", openLabel: "Mood & mindset" },
  { key: "motivate", name: "Self-motivation", emoji: "🔥", q: "How well did I keep going on what matters, despite setbacks or delay?",
    tip: "Shrink the next step to two minutes, read setbacks as temporary, and protect one big rock this week.", open: "h:open", openLabel: "Habit Lab" },
  { key: "empathy", name: "Empathy", emoji: "👁", q: "How well did I read and understand how others felt?",
    tip: "Listen to understand, reflect back their feeling, and log one observation a day.", open: "r:open", openLabel: "Relationship bank" },
  { key: "social", name: "Relationships", emoji: "🤝", q: "How well did I handle conflict, feedback and connection?",
    tip: "Prepare hard conversations with Say it well, and make one deposit a day with someone who matters.", open: "t:open", openLabel: "Say it well" },
];

function EQP() {
  if (!state.eqp || typeof state.eqp !== "object") state.eqp = {};
  if (!state.eqp.ratings || typeof state.eqp.ratings !== "object") state.eqp.ratings = {};
  return state.eqp;
}
// Most recent complete rating (all five areas) on or before k, and the one before that.
function eqLatest(k = todayKey()) {
  const rows = Object.entries(EQP().ratings).filter(([d, r]) => d <= k && EQ_DOMAINS.every(x => r[x.key])).sort((a, b) => a[0] < b[0] ? 1 : -1);
  return { cur: rows[0] ? { date: rows[0][0], ...rows[0][1] } : null, prev: rows[1] ? { date: rows[1][0], ...rows[1][1] } : null, all: rows };
}
const eqDue = (k = todayKey()) => { const c = eqLatest(k).cur; return !c || diffDays(c.date, k) >= 6; };

// What your logs say about each area over the 7 days ending k (null when there's nothing to go on).
function eqEvidence(key, k = todayKey()) {
  const from = addDays(k, -6), inWeek = x => x.date >= from && x.date <= k;
  switch (key) {
    case "aware": { const a = typeof attentiveness === "function" ? attentiveness(7, k) : { n: 0 }; return a.n ? `${a.pct}% of triggers noticed before acting` : null; }
    case "manage": {
      const t = state.triggers.filter(inWeek); if (!t.length) return null;
      const m = t.reduce((s, x) => s + (x.minutes || 0), 0) / t.length;
      return `${t.length} trigger${t.length === 1 ? "" : "s"}, back to calm in ${m < 60 ? Math.round(m) + " min" : (m / 60).toFixed(1) + " h"} on average`;
    }
    case "motivate": {
      const v = typeof habitVotes === "function" ? habitVotes(from, k) : 0;
      const rocks = typeof weekRocks === "function" ? weekRocks(weekOf(k)) : [];
      const parts = []; if (v) parts.push(`${v} habit vote${v === 1 ? "" : "s"}`); if (rocks.length) parts.push(`${rocks.filter(r => r.done).length}/${rocks.length} big rocks`);
      return parts.length ? parts.join(", ") : null;
    }
    case "empathy": {
      const o = state.observations.filter(inWeek).length, l = state.rel && Array.isArray(state.rel.listen) ? state.rel.listen.filter(inWeek) : [];
      const parts = []; if (o) parts.push(`${o} observation${o === 1 ? "" : "s"}`); if (l.length) parts.push(`listening ${(l.reduce((s, x) => s + x.score, 0) / l.length).toFixed(1)}/4`);
      return parts.length ? parts.join(", ") : null;
    }
    case "social": {
      const tx = state.rel && Array.isArray(state.rel.tx) ? state.rel.tx.filter(inWeek) : [];
      const sc = state.talk && Array.isArray(state.talk.scripts) ? state.talk.scripts.filter(s => s.outcome && (s.outcomeDate || s.date) >= from && (s.outcomeDate || s.date) <= k && s.outcome !== "unused") : [];
      const parts = []; if (tx.length) parts.push(`${tx.filter(t => t.kind === "dep").length} deposits, ${tx.filter(t => t.kind === "wd").length} withdrawals`);
      if (sc.length) parts.push(`${sc.filter(s => s.outcome === "well").length}/${sc.length} prepared talks went well`);
      return parts.length ? parts.join(", ") : null;
    }
  }
  return null;
}

// ---------- rating rows (used in the weekly review and on the EQ screen) ----------
function eqRateHTML(k = todayKey()) {
  const r = EQP().ratings[k] || {};
  return EQ_DOMAINS.map(d => `<label class="field"><span>${d.emoji} ${esc(d.name)}</span><small>${esc(d.q)}</small>
    <div class="score">${[1, 2, 3, 4, 5].map(v => `<button type="button" class="${r[d.key] === v ? "selected" : ""}" data-action="q:rate" data-key="${d.key}" data-v="${v}" data-k="${k}">${v}</button>`).join("")}</div>
    ${eqEvidence(d.key, k) ? `<small class="src">Your logs: ${esc(eqEvidence(d.key, k))}</small>` : ""}</label>`).join("");
}
function eqReviewCard() {
  return `<div class="card">
    <h2>EQ profile</h2>
    <p class="hint">Rate your week in the five areas of emotional intelligence (1–5). Your logs are shown under each, as a reality check.</p>
    ${eqRateHTML()}
  </div>`;
}
function eqBarsHTML(cur, prev) {
  return `<ul class="eq-bars">${EQ_DOMAINS.map(d => { const v = cur[d.key], p = prev && prev[d.key]; return `<li>
    <span>${d.emoji} ${esc(d.name)}</span><i><b style="width:${v * 20}%"></b></i><span class="nowrap"><b>${v}</b>${p ? trend(v, p, false) : ""}</span></li>`; }).join("")}</ul>`;
}
function eqFocus(cur) {
  // Ties go to the earlier area in the list (self-awareness first, as the foundation).
  return { low: EQ_DOMAINS.reduce((b, d) => cur[d.key] < cur[b.key] ? d : b),
    high: EQ_DOMAINS.reduce((b, d) => cur[d.key] > cur[b.key] ? d : b) };
}

// ---------- Insights card ----------
function eqInsightCard() {
  const { cur, prev } = eqLatest();
  if (!cur) return `<div class="card"><h2>EQ profile</h2>
    <p class="hint">Rate yourself once a week on the five areas of emotional intelligence and see where to focus next. Two minutes.</p>
    <button class="btn primary block" data-action="q:open">Rate this week</button></div>`;
  const f = eqFocus(cur);
  return `<div class="card">
    <h2>EQ profile</h2>
    <p class="hint">Week of ${fmtDate(cur.date)}${prev ? `, compared with ${fmtDate(prev.date)}` : ""}.</p>
    ${eqBarsHTML(cur, prev)}
    <p class="hint" style="margin:10px 0 0">Strongest: <b>${esc(f.high.name)}</b>. Focus next: <b>${esc(f.low.name)}</b>. ${esc(f.low.tip)}</p>
    <div class="row" style="margin-top:12px"><button class="btn" data-action="${f.low.open}" style="flex:1">Train it: ${esc(f.low.openLabel)}</button>
      <button class="btn ${eqDue() ? "primary" : ""}" data-action="q:open">${eqDue() ? "Rate this week" : "History"}</button></div>
  </div>`;
}

// ---------- screen ----------
function renderEQ() {
  const { all } = eqLatest(), hist = all.slice(0, 8).reverse();
  view.innerHTML = `
    <button class="btn" data-action="goto" data-tab="progress" style="margin-bottom:12px">‹ Insights</button>
    <div class="card">
      <h2>This week's EQ profile</h2>
      <p class="hint">Be honest rather than kind: the profile is only useful if it's accurate. Saves as you tap.</p>
      ${eqRateHTML()}
    </div>
    ${hist.length > 1 ? `<div class="card"><h2>Over time</h2>
      <table class="ratings"><tr><th></th>${hist.map(([d]) => `<th>${fmtDate(d)}</th>`).join("")}</tr>
      ${EQ_DOMAINS.map(d => `<tr><td style="text-align:left">${d.emoji}</td>${hist.map(([, r]) => `<td>${r[d.key]}</td>`).join("")}</tr>`).join("")}</table>
      <p class="src" style="margin-top:6px">${EQ_DOMAINS.map(d => `${d.emoji} ${esc(d.name)}`).join(" · ")}</p></div>` : ""}
    ${fold("qHow", "The five areas of emotional intelligence", `<ul class="steps">${EQ_DOMAINS.map(d => `<li><b>${d.emoji} ${esc(d.name)}:</b> ${esc(d.tip)}</li>`).join("")}</ul>
      <p class="hint">EQ isn't fixed: each area is a set of habits, and habits respond to practice. Self-awareness comes first, because you can't manage a feeling you haven't noticed.</p>
      <p class="src">Daniel Goleman (1995). Emotional Intelligence, building on Salovey &amp; Mayer (1990). Ideas summarised in our own words.</p>`)}`;
}

// ---------- actions ----------
view.addEventListener("click", ev => {
  const el = ev.target.closest("[data-action]"); if (!el) return;
  const a = el.dataset.action; if (!a.startsWith("q:")) return;
  switch (a.slice(2)) {
    case "open": go("eq"); break;
    case "rate": {
      const r = EQP().ratings, k = el.dataset.k, day = r[k] || (r[k] = {}), wasDone = EQ_DOMAINS.every(d => day[d.key]);
      day[el.dataset.key] = +el.dataset.v; save();
      // Update in place: the weekly review has unsaved text boxes a full re-render would clear.
      el.parentElement.querySelectorAll("button").forEach(b => b.classList.toggle("selected", b === el));
      if (!wasDone && EQ_DOMAINS.every(d => day[d.key])) toast("EQ profile saved for this week");
      break;
    }
  }
});

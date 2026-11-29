"use strict";
// ---------- Decision Check (Phase 8 of the psychology modules) ----------
// Translated into practice, not quoted: Kahneman, Thinking, Fast and Slow. Fast, confident System 1 answers
// come first; System 2 can check them, but only if prompted. Before an important decision you write your gut
// answer and confidence, run the bias checks that apply, imagine it has failed (the premortem, which Kahneman
// recommends from Gary Klein), then write a prediction you'll check later. Over time the app shows how well
// your confidence matches reality (calibration, as in Tetlock's forecasting research).
// Data lives in state.dec, on this device only.

const BIASES = [
  { key: "unseen", name: "What I'm not seeing", q: "Is my story built only on what's in front of me? What information is missing, and who could tell me?" },
  { key: "anchor", name: "Anchoring", q: "Is a first number, offer or opinion pulling my judgement? What would I think if I'd never heard it?" },
  { key: "vivid", name: "A vivid example", q: "Am I judging by one recent or dramatic case? How often does this really happen?" },
  { key: "outside", name: "The outside view", q: "How do situations like this usually turn out for most people? Start there, then adjust." },
  { key: "plan", name: "Planning optimism", q: "How long and how much did similar things actually take last time? Add that buffer." },
  { key: "loss", name: "Fear of losing", q: "Am I avoiding a loss more than I'd chase an equal gain? How would it look framed the other way?" },
  { key: "halo", name: "Halo effect", q: "Am I judging the whole person or idea by one impressive (or annoying) trait?" },
  { key: "mood", name: "Deciding while upset", q: "Am I angry, anxious or rushed right now? If so, can this wait until I'm calm?" },
  { key: "confirm", name: "Seeking agreement", q: "Have I looked for evidence that I'm wrong, or only for support?" },
];
const CONF = [50, 60, 70, 80, 90, 100];

function DC() {
  if (!state.dec || typeof state.dec !== "object") state.dec = {};
  if (!Array.isArray(state.dec.items)) state.dec.items = [];
  return state.dec;
}
const decDue = (d, k = todayKey()) => !d.outcome && d.reviewOn && d.reviewOn <= k;
// Calibration: for each confidence level used, how often the prediction came true.
function calibration() {
  const rows = DC().items.filter(d => d.outcome && d.outcome !== "unclear" && d.conf);
  const by = {};
  rows.forEach(d => { const b = by[d.conf] || (by[d.conf] = { n: 0, hit: 0 }); b.n++; if (d.outcome === "right") b.hit++; else if (d.outcome === "partly") b.hit += 0.5; });
  const levels = Object.entries(by).map(([c, b]) => ({ conf: +c, n: b.n, pct: Math.round(100 * b.hit / b.n) })).sort((a, b) => a.conf - b.conf);
  const n = rows.length, avgConf = n ? rows.reduce((s, d) => s + d.conf, 0) / n : null;
  const hit = n ? 100 * rows.reduce((s, d) => s + (d.outcome === "right" ? 1 : d.outcome === "partly" ? 0.5 : 0), 0) / n : null;
  return { n, levels, avgConf, hit, gap: n ? Math.round(avgConf - hit) : null };
}

// ---------- Insights card ----------
function decInsightCard() {
  const c = calibration(), items = DC().items, due = items.filter(d => decDue(d)).length;
  return `<div class="card">
    <h2>Decision check</h2>
    <p class="hint">Slow down the decisions that matter.</p>
    <div class="stats">
      <div class="stat"><b>${items.length}</b><span>Decisions checked</span></div>
      <div class="stat"><b>${c.n ? Math.round(c.hit) + "%" : "–"}</b><span>Predictions right${c.n ? ` (${c.n})` : ""}</span></div>
      <div class="stat"><b>${c.gap == null ? "–" : c.gap > 0 ? "+" + c.gap : c.gap}</b><span>Over-confidence (points)</span></div>
    </div>
    <button class="btn block ${due ? "primary" : ""}" data-action="d:open" style="margin-top:12px">${due ? `Check ${due} outcome${due === 1 ? "" : "s"}` : "Open Decision check"}</button>
  </div>`;
}

// ---------- screen ----------
let dDraft = null;
function renderDecide() {
  const d = DC(), k = todayKey(), due = d.items.filter(x => decDue(x, k)), open = d.items.filter(x => !x.outcome && !decDue(x, k)).slice().reverse();
  const done = d.items.filter(x => x.outcome).slice(-6).reverse(), c = calibration();
  view.innerHTML = `
    <button class="btn" data-action="goto" data-tab="progress" style="margin-bottom:12px">‹ Insights</button>
    ${dDraft ? decFormHTML() : `
    <div class="card">
      <h2>Decision check</h2>
      <p class="hint">Your first answer arrives fast and feels certain. For decisions that matter (hiring, money, a hard conversation, judging someone's motives), run this five-minute check first.</p>
      <button class="btn primary block" data-action="d:new">＋ Check a decision</button>
    </div>`}

    ${due.length ? `<div class="card"><h2>How did it turn out?</h2><ul class="hab-rows">${due.map(x => `<li>
      <div class="hab-row-top"><b>${esc(x.title)}</b><span class="pchip">${x.conf}% sure</span></div>
      <small>You predicted: ${esc(x.expect)}</small>
      <div class="chips" style="margin-top:8px">${[["right", "It happened"], ["partly", "Partly"], ["wrong", "It didn't"], ["unclear", "Can't tell"]].map(([v, l]) => `<button class="chip" data-action="d:out" data-id="${x.id}" data-v="${v}">${l}</button>`).join("")}</div></li>`).join("")}</ul></div>` : ""}

    ${c.n ? `<div class="card"><h2>Your calibration</h2>
      <p class="hint">When you say you're 80% sure, you should be right about 80% of the time.</p>
      <ul class="eq-bars">${c.levels.map(l => `<li><span>${l.conf}% sure <span class="src">(${l.n})</span></span><i><b style="width:${l.pct}%"></b></i><span><b>${l.pct}%</b></span></li>`).join("")}</ul>
      <p class="hint" style="margin:10px 0 0">${c.gap > 10 ? `On average you're <b>${c.gap} points more confident</b> than your results justify. Slow down most when you feel sure.` : c.gap < -10 ? `You're <b>${-c.gap} points less confident</b> than your results justify. Trust your checked judgement a little more.` : "Your confidence matches your results well. Keep checking."}</p></div>` : ""}

    ${open.length ? `<div class="card"><h2>Waiting to check</h2><ul class="list">${open.map(x => `<li><span>${esc(x.title)}</span><span class="src nowrap">${x.reviewOn ? "check " + fmtDate(x.reviewOn) : ""} <button class="x" data-action="d:del" data-id="${x.id}" aria-label="Delete">×</button></span></li>`).join("")}</ul></div>` : ""}
    ${done.length ? `<div class="card"><h2>Recent results</h2><ul class="list">${done.map(x => `<li><span>${esc(x.title)}</span><span class="src nowrap">${x.conf}% sure · ${({ right: "✓ right", partly: "½ partly", wrong: "✗ wrong", unclear: "?" })[x.outcome]}</span></li>`).join("")}</ul></div>` : ""}

    ${fold("dHow", "Fast and slow thinking", `<ul class="steps">
      <li><b>System 1</b> is fast, automatic and always on. It's usually right about the familiar, and confidently wrong about the unfamiliar.</li>
      <li><b>System 2</b> is slow and effortful. It can check System 1, but it's lazy: it only steps in when prompted.</li>
      <li><b>Confidence is a feeling, not evidence.</b> A coherent story feels true even when it rests on very little.</li>
      <li><b>The premortem:</b> imagining the decision has already failed makes it safe to voice doubts you'd otherwise suppress.</li>
      <li><b>Keeping score</b> is the only way to learn how much your confidence is worth.</li></ul>
      <p class="src">Daniel Kahneman (2011). Thinking, Fast and Slow · Tetlock &amp; Gardner (2015). Superforecasting. Ideas summarised in our own words.</p>`)}`;
}
function decFormHTML() {
  const x = dDraft, f = (id, label, hint, ph, area) => `<label class="field"><span>${label}</span>${hint ? `<small>${hint}</small>` : ""}
    ${area ? `<textarea id="dc_${id}" placeholder="${esc(ph)}">${esc(x[id] || "")}</textarea>` : `<input type="text" id="dc_${id}" value="${esc(x[id] || "")}" placeholder="${esc(ph)}">`}</label>`;
  return `<div class="card hab-form">
    <h2>Check a decision</h2>
    ${f("title", "The decision", "", "Whether to give the project to Arun")}
    <p class="law">1 · Fast answer (System 1)</p>
    ${f("gut", "My gut says…", "Write it before you think further.", "Yes, he's clearly the most capable")}
    <p class="law">2 · Slow check (System 2)</p>
    <p class="hint" style="margin:0 0 6px">Tap the traps that might apply here:</p>
    <div class="chips">${BIASES.map(b => `<button class="chip ${x.biases.includes(b.key) ? "selected" : ""}" data-action="d:bias" data-b="${b.key}">${esc(b.name)}</button>`).join("")}</div>
    ${x.biases.length ? `<ul class="talk-tips" style="color:var(--ink)">${BIASES.filter(b => x.biases.includes(b.key)).map(b => `<li><b>${esc(b.name)}:</b> ${esc(b.q)}</li>`).join("")}</ul>` : ""}
    ${x.biases.includes("mood") ? `<div class="prio-result q3"><b>Pause first</b><p>Decisions made while upset mostly confirm the feeling. If it can wait, come back after a Stoplight or a night's sleep.</p></div>` : ""}
    ${f("premortem", "Premortem", "It's a year from now and this went badly. What most likely went wrong?", "He was overloaded and the client noticed", true)}
    <p class="law">3 · Decide and predict</p>
    ${f("decision", "My decision", "", "Give it to Arun, with a check-in after two weeks")}
    ${f("expect", "What I expect to happen", "Concrete enough to check later.", "First milestone delivered on time")}
    <p class="hint" style="margin:0 0 6px">How sure are you?</p>
    <div class="chips">${CONF.map(c => `<button class="chip ${x.conf === c ? "selected" : ""}" data-action="d:conf" data-v="${c}">${c}%</button>`).join("")}</div>
    <p class="hint" style="margin:12px 0 6px">When can you check?</p>
    <div class="chips">${[[7, "In a week"], [14, "2 weeks"], [30, "A month"], [90, "3 months"]].map(([n, l]) => `<button class="chip ${x.days === n ? "selected" : ""}" data-action="d:days" data-v="${n}">${l}</button>`).join("")}</div>
    <div class="row" style="margin-top:14px"><button class="btn primary" data-action="d:save" style="flex:1">Save decision</button><button class="btn" data-action="d:cancel">Cancel</button></div>
  </div>`;
}
const DFIELDS = ["title", "gut", "premortem", "decision", "expect"];
function readDec() { if (dDraft) DFIELDS.forEach(id => { const el = document.getElementById("dc_" + id); if (el) dDraft[id] = el.value.trim(); }); }

// ---------- actions ----------
view.addEventListener("click", ev => {
  const el = ev.target.closest("[data-action]"); if (!el) return;
  const a = el.dataset.action; if (!a.startsWith("d:")) return;
  const d = DC(), k = todayKey();
  switch (a.slice(2)) {
    case "open": go("decide"); break;
    case "new": dDraft = { biases: [], conf: null, days: 14 }; render(); break;
    case "bias": { readDec(); const b = el.dataset.b, i = dDraft.biases.indexOf(b); if (i >= 0) dDraft.biases.splice(i, 1); else dDraft.biases.push(b); render(); break; }
    case "conf": readDec(); dDraft.conf = +el.dataset.v; render(); break;
    case "days": readDec(); dDraft.days = +el.dataset.v; render(); break;
    case "cancel": dDraft = null; render(); break;
    case "save": {
      readDec();
      if (!dDraft.title || !dDraft.decision) { toast("Add the decision and what you decided"); return; }
      if (dDraft.expect && !dDraft.conf) { toast("How sure are you of the prediction?"); return; }
      d.items.push({ id: uid(), date: k, title: dDraft.title, gut: dDraft.gut || "", biases: dDraft.biases, premortem: dDraft.premortem || "", decision: dDraft.decision,
        expect: dDraft.expect || "", conf: dDraft.expect ? dDraft.conf : null, reviewOn: dDraft.expect ? addDays(k, dDraft.days || 14) : null, outcome: dDraft.expect ? null : "unclear" });
      dDraft = null; save(); toast("Saved. You'll be asked how it turned out."); render(); break;
    }
    case "out": { const x = d.items.find(i => i.id === el.dataset.id); if (x) { x.outcome = el.dataset.v; x.outcomeDate = k; save(); render(); } break; }
    case "del": d.items = d.items.filter(i => i.id !== el.dataset.id); save(); render(); break;
  }
});

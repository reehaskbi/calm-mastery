"use strict";
// ---------- Relationship Bank (Phase 6 of the psychology modules) ----------
// Translated into practice, not quoted:
//  · Covey, The 7 Habits: the emotional bank account. Trust rises with deposits (understanding the person,
//    small kindnesses, kept promises, clear expectations, integrity, sincere apology) and falls with
//    withdrawals. Habit 5: seek first to understand; listen to understand, not to reply.
//  · Carnegie, How to Win Friends and Influence People: people respond to genuine interest, their name,
//    sincere appreciation, being listened to, and not being criticised or argued with; admit mistakes fast.
// Three tools: a daily connection drill, a per-person bank (one-tap deposits and withdrawals, with repair
// suggestions), and a 30-second listening check after important conversations.
// Data lives in state.rel, on this device only.

const DEPOSITS = {
  understand: { label: "Took time to understand them", emoji: "👂" },
  little: { label: "A small kindness or courtesy", emoji: "🌼" },
  promise: { label: "Kept a promise", emoji: "🤝" },
  clear: { label: "Made expectations clear", emoji: "🧭" },
  appreciate: { label: "Sincere, specific appreciation", emoji: "🙏" },
  apology: { label: "Apologised sincerely", emoji: "🕊" },
  loyal: { label: "Spoke well of them when absent", emoji: "🛡" },
};
const WITHDRAWALS = {
  voice: { label: "Raised my voice / snapped", emoji: "🔊", repair: "Apologise for the tone, not just the words, and say what you'll do next time." },
  broke: { label: "Broke a promise or was late", emoji: "⌛", repair: "Own it without excuses and offer a new, realistic commitment." },
  criticise: { label: "Criticised or blamed", emoji: "👉", repair: "Acknowledge it and share one thing they do well. Next time, use Say it well." },
  interrupt: { label: "Interrupted / didn't listen", emoji: "✋", repair: "Go back: “I cut you off earlier. I'd like to hear the rest.”" },
  unclear: { label: "Expected without saying", emoji: "❔", repair: "Say the expectation out loud now, and ask if it works for them." },
  behind: { label: "Spoke badly of them behind their back", emoji: "🗯", repair: "Stop it there. Next time, speak as if they could hear you." },
  ignore: { label: "Ignored or dismissed them", emoji: "🙈", repair: "Give them five minutes of full attention today." },
};
// Daily drills, after Carnegie's principles (our wording).
const DRILLS = [
  { t: "Use three people's names today", d: "A person's name is the sweetest sound to them. Use it when you greet and thank." },
  { t: "Ask one person a question about them, and really listen", d: "Be interested rather than trying to be interesting." },
  { t: "Give one sincere, specific appreciation", d: "Not flattery: name exactly what they did and why it helped." },
  { t: "No criticising, condemning or complaining today", d: "When the urge comes, swap it for a question or say nothing." },
  { t: "Smile and greet people first", d: "Warmth is contagious, and it starts with you." },
  { t: "Talk about what interests the other person", d: "Find out what they care about and ask about it." },
  { t: "Admit one mistake quickly and plainly", d: "“I was wrong about that” disarms more than any argument." },
  { t: "Ask instead of instructing", d: "“Could you…?” or “What do you think about…?” instead of orders." },
  { t: "Let someone else be right in a small disagreement", d: "You can't win an argument; even when you win, you lose goodwill." },
  { t: "Make one person feel important, sincerely", d: "Ask their opinion, credit their idea, or remember a detail they told you." },
  { t: "Before giving feedback, start with something they did well", d: "Then raise the issue gently, and mention your own mistakes first." },
  { t: "Let someone save face", d: "Correct in private, never in front of others; give them an easy way out." },
  { t: "Listen 80%, talk 20% in one conversation", d: "Encourage them to talk about themselves, and stay curious." },
  { t: "Show respect for an opinion you disagree with", d: "Never say “you're wrong”. Try “I see it differently; tell me more about yours.”" },
];
const LISTEN_Q = [
  ["finish", "I let them finish without interrupting"],
  ["reflect", "I reflected back what they said and felt"],
  ["noautobio", "I didn't jump in to judge, advise or explain them to themselves"],
  ["less", "I talked less than half the time"],
];

function RL() {
  if (!state.rel || typeof state.rel !== "object") state.rel = {};
  const r = state.rel;
  if (!Array.isArray(r.tx)) r.tx = [];
  if (!r.drills || typeof r.drills !== "object") r.drills = {};
  if (!Array.isArray(r.listen)) r.listen = [];
  return r;
}
function drillFor(k) {
  const r = RL(), day = r.drills[k];
  if (day && Number.isInteger(day.i)) return day.i;
  return Math.floor(parseKey(k).getTime() / 86400000) % DRILLS.length;
}
function bank(personId, days = 90, k = todayKey()) {
  const from = addDays(k, -(days - 1)), tx = RL().tx.filter(t => t.personId === personId && t.date >= from);
  const dep = tx.filter(t => t.kind === "dep").length, wd = tx.filter(t => t.kind === "wd").length;
  const lastDep = RL().tx.filter(t => t.personId === personId && t.kind === "dep").map(t => t.date).sort().pop() || null;
  return { dep, wd, net: dep - wd, lastDep };
}
const needsDeposit = (p, k = todayKey()) => { const b = bank(p.id); return !b.lastDep || diffDays(b.lastDep, k) >= 14; };
function listenAvg(days = 30, k = todayKey()) {
  const from = addDays(k, -(days - 1)), rows = RL().listen.filter(x => x.date >= from);
  return rows.length ? { n: rows.length, avg: rows.reduce((a, x) => a + x.score, 0) / rows.length } : { n: 0, avg: null };
}

// ---------- Home card: today's drill ----------
function relHomeCard() {
  if (!state.startDate) return "";
  const k = todayKey(), d = DRILLS[drillFor(k)], done = !!(RL().drills[k] && RL().drills[k].done);
  return `<div class="card hab-card">
    <div class="hab-head"><div><small>Today's connection drill</small><b>${esc(d.t)}</b></div>
      <button class="hab-tick" data-action="r:drill" aria-pressed="${done}" aria-label="${done ? "Undo" : "Done"}">${done ? "✓" : ""}</button></div>
    <p class="hint" style="margin:6px 0 0">${esc(d.d)}</p>
  </div>`;
}

// ---------- People › person card ----------
function relPersonCard(p) {
  const b = bank(p.id), tx = RL().tx.filter(t => t.personId === p.id).slice(-6).reverse(), lastWd = tx.find(t => t.kind === "wd");
  return `<div class="card">
    <h2>Relationship bank</h2>
    <p class="hint">Trust works like a bank account: small deposits build a reserve that carries you through the withdrawals. Last 90 days:</p>
    <div class="stats" style="grid-template-columns:1fr 1fr 1fr">
      <div class="stat"><b>${b.dep}</b><span>Deposits</span></div><div class="stat"><b>${b.wd}</b><span>Withdrawals</span></div>
      <div class="stat"><b class="${b.net < 0 ? "neg" : ""}">${b.net > 0 ? "+" : ""}${b.net}</b><span>Balance</span></div>
    </div>
    ${needsDeposit(p) ? `<p class="hint" style="margin:10px 0 0">No deposit with ${esc(p.name)} for ${b.lastDep ? "two weeks" : "a while"}. One small one today?</p>` : ""}
    <p class="law">Add a deposit</p>
    <div class="chips">${Object.entries(DEPOSITS).map(([key, x]) => `<button class="chip" data-action="r:tx" data-kind="dep" data-type="${key}" data-id="${p.id}">${x.emoji} ${esc(x.label)}</button>`).join("")}</div>
    <p class="law">Log a withdrawal (honesty helps you repair)</p>
    <div class="chips">${Object.entries(WITHDRAWALS).map(([key, x]) => `<button class="chip" data-action="r:tx" data-kind="wd" data-type="${key}" data-id="${p.id}">${x.emoji} ${esc(x.label)}</button>`).join("")}</div>
    ${lastWd && lastWd.date >= addDays(todayKey(), -2) && !RL().tx.slice(RL().tx.indexOf(lastWd) + 1).some(t => t.personId === p.id && t.kind === "dep") ? `<div class="prio-result q3"><b>Repair it</b><p>${esc(WITHDRAWALS[lastWd.type].repair)}</p>
      <button class="btn block" data-action="r:say" data-id="${p.id}" style="margin-top:8px">💬 Prepare what to say</button></div>` : ""}
    ${tx.length ? `<ul class="list" style="margin-top:10px">${tx.map(t => { const x = (t.kind === "dep" ? DEPOSITS : WITHDRAWALS)[t.type]; return `<li><span>${x.emoji} ${esc(x.label)}</span><span class="nowrap src">${fmtDate(t.date)} <button class="x" data-action="r:del" data-tx="${t.id}" aria-label="Delete">×</button></span></li>`; }).join("")}</ul>` : ""}
  </div>`;
}

// ---------- Insights card ----------
function relInsightCard() {
  const k = todayKey(), r = RL(), from = addDays(k, -29), tx = r.tx.filter(t => t.date >= from);
  const drillDays = Object.entries(r.drills).filter(([d, x]) => d >= from && x.done).length, la = listenAvg();
  return `<div class="card">
    <h2>Relationship bank</h2>
    <p class="hint">Trust, built in small deposits.</p>
    <div class="stats">
      <div class="stat"><b>${tx.filter(t => t.kind === "dep").length}:${tx.filter(t => t.kind === "wd").length}</b><span>Deposits : withdrawals (30 days)</span></div>
      <div class="stat"><b>${drillDays}</b><span>Connection drills done (30 days)</span></div>
      <div class="stat"><b>${la.avg == null ? "–" : la.avg.toFixed(1) + "/4"}</b><span>Listening check</span></div>
    </div>
    <button class="btn block" data-action="r:open" style="margin-top:12px">Open Relationship bank</button>
  </div>`;
}

// ---------- screen ----------
let rListen = null;
function renderRel() {
  const r = RL(), k = todayKey(), d = DRILLS[drillFor(k)], done = !!(r.drills[k] && r.drills[k].done), la = listenAvg(), prev = listenAvg(30, addDays(k, -30));
  const ppl = state.people.map(p => ({ p, b: bank(p.id) })).sort((a, b) => a.b.net - b.b.net || (a.b.lastDep || "").localeCompare(b.b.lastDep || ""));
  const streak = (() => { let n = 0, x = done ? k : addDays(k, -1); while (r.drills[x] && r.drills[x].done) { n++; x = addDays(x, -1); } return n; })();
  view.innerHTML = `
    <button class="btn" data-action="goto" data-tab="progress" style="margin-bottom:12px">‹ Insights</button>

    <div class="card">
      <h2>Today's connection drill</h2>
      <p style="margin:0"><b>${esc(d.t)}</b></p>
      <p class="hint" style="margin:6px 0 10px">${esc(d.d)}</p>
      <div class="row"><button class="btn ${done ? "" : "primary"}" data-action="r:drill" style="flex:1">${done ? "✓ Done today (undo)" : "Done"}</button>${done ? "" : `<button class="btn" data-action="r:another">Another one</button>`}</div>
      ${streak > 1 ? `<p class="src" style="margin:8px 0 0">${streak}-day streak</p>` : ""}
    </div>

    <div class="card">
      <h2>Your people</h2>
      ${ppl.length ? `<p class="hint">Lowest balance first. Tap someone to add a deposit.</p><ul class="list">${ppl.map(({ p, b }) => `<li class="clickable" data-action="r:person" data-id="${p.id}">
        <span><b>${esc(p.name)}</b>${needsDeposit(p) ? ` <span class="src">· due a deposit</span>` : ""}</span>
        <span class="nowrap"><b class="${b.net < 0 ? "neg" : ""}">${b.net > 0 ? "+" : ""}${b.net}</b> <span class="src">${b.dep}↑ ${b.wd}↓ ›</span></span></li>`).join("")}</ul>`
      : `<p class="hint">Add the people who matter most in <b>Capture › People</b>: partner, family, manager, team.</p>`}
      <button class="btn block" data-action="r:people" style="margin-top:10px">👥 Open People</button>
    </div>

    <div class="card">
      <h2>Listening check</h2>
      ${rListen ? listenFormHTML() : `
      <p class="hint">Right after an important conversation, four yes/no questions. Thirty seconds.</p>
      <button class="btn primary block" data-action="r:listen">Check my listening</button>
      ${la.n ? `<p class="hint" style="margin:10px 0 0">Average <b>${la.avg.toFixed(1)} / 4</b> over ${la.n} conversation${la.n === 1 ? "" : "s"} (30 days)${prev.n ? trend(+la.avg.toFixed(1), +prev.avg.toFixed(1), false) : ""}.</p>` : ""}`}
    </div>

    ${fold("rIdeas", "Deposits that build trust", `<ul class="steps">
      <li><b>Understand the person:</b> what matters to them, not what would matter to you.</li>
      <li><b>Little things:</b> small courtesies and kindnesses are big deposits; small unkindnesses are big withdrawals.</li>
      <li><b>Keep commitments:</b> a broken promise is one of the largest withdrawals.</li>
      <li><b>Clarify expectations:</b> most conflict comes from expectations nobody said out loud.</li>
      <li><b>Integrity:</b> be loyal to people who aren't in the room.</li>
      <li><b>Apologise sincerely</b> when you make a withdrawal, without “but”.</li></ul>`)}
    ${fold("rCarnegie", "How people respond to you", `<ul class="steps">
      <li>Genuine interest in others wins more than trying to impress them.</li>
      <li>Their name, said warmly, matters to them more than we think.</li>
      <li>Honest, specific appreciation motivates; criticism makes people defend themselves.</li>
      <li>You can't win an argument. Respect the other view, and admit your mistakes quickly.</li>
      <li>Ask questions instead of giving orders, and let people save face.</li></ul>
      <p class="src">Stephen R. Covey (1989). The 7 Habits of Highly Effective People · Dale Carnegie (1936). How to Win Friends and Influence People. Ideas summarised in our own words.</p>`)}`;
}
function listenFormHTML() {
  const l = rListen;
  return `<label class="field"><span>With whom? (optional)</span>
      <select id="r_lwho" class="btn" style="width:100%"><option value="">Someone</option>${state.people.map(p => `<option value="${p.id}" ${l.personId === p.id ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select></label>
    ${LISTEN_Q.map(([key, q]) => `<p class="hint" style="margin:10px 0 6px">${q}</p>
      <div class="seg wrap">${[[true, "Yes"], [false, "Not really"]].map(([v, t]) => `<button class="${l[key] === v ? "active" : ""}" data-action="r:lq" data-k="${key}" data-v="${v}">${t}</button>`).join("")}</div>`).join("")}
    <div class="row" style="margin-top:12px">${LISTEN_Q.every(([key]) => typeof l[key] === "boolean") ? `<button class="btn primary" data-action="r:lsave" style="flex:1">Save</button>` : ""}<button class="btn" data-action="r:lcancel">Cancel</button></div>`;
}

// ---------- actions ----------
view.addEventListener("click", ev => {
  const el = ev.target.closest("[data-action]"); if (!el) return;
  const a = el.dataset.action; if (!a.startsWith("r:")) return;
  const r = RL(), k = todayKey();
  const readWho = () => { const s = document.getElementById("r_lwho"); if (s && rListen) rListen.personId = s.value || null; };
  switch (a.slice(2)) {
    case "open": rListen = null; go("rel"); break;
    case "drill": {
      const day = r.drills[k] || (r.drills[k] = { i: drillFor(k), done: false });
      day.done = !day.done; save(); if (day.done) { if (navigator.vibrate) navigator.vibrate(30); toast("Deposit made. Nice."); } render(); break;
    }
    case "another": { const day = r.drills[k] || (r.drills[k] = { i: drillFor(k), done: false }); day.i = (day.i + 1 + Math.floor(Math.random() * (DRILLS.length - 1))) % DRILLS.length; save(); render(); break; }
    case "tx": {
      const kind = el.dataset.kind;
      r.tx.push({ id: uid(), date: k, at: Date.now(), personId: el.dataset.id, kind, type: el.dataset.type });
      save(); toast(kind === "dep" ? "Deposit added" : "Logged. Repairing it is a deposit too."); render(); break;
    }
    case "del": r.tx = r.tx.filter(t => t.id !== el.dataset.tx); save(); render(); break;
    case "say": { const p = state.people.find(x => x.id === el.dataset.id); tDraft = talkFresh(); if (p) tDraft.who = p.name; go("talk"); window.scrollTo(0, 0); break; }
    case "person": captureMode = "people"; personId = el.dataset.id; go("capture"); window.scrollTo(0, 0); break;
    case "people": captureMode = "people"; personId = null; go("capture"); break;
    case "listen": rListen = {}; render(); break;
    case "lq": readWho(); rListen[el.dataset.k] = el.dataset.v === "true"; render(); break;
    case "lcancel": rListen = null; render(); break;
    case "lsave": {
      readWho(); const score = LISTEN_Q.filter(([key]) => rListen[key]).length;
      r.listen.push({ id: uid(), date: k, personId: rListen.personId || null, score, ...Object.fromEntries(LISTEN_Q.map(([key]) => [key, rListen[key]])) });
      if (rListen.personId && score >= 3) r.tx.push({ id: uid(), date: k, at: Date.now(), personId: rListen.personId, kind: "dep", type: "understand" });
      rListen = null; save(); toast(score === 4 ? "4/4. That's real listening." : `${score}/4. Pick one to focus on next time.`); render(); break;
    }
  }
});

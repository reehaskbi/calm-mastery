"use strict";
// ---------- Focused breath player + Reset tab ----------
// The player is a full-screen guide that starts the moment it opens. It is used by Reset (30-second
// physiological sigh), by "Play now" on Today, and by the Night wind-down (1 minute).
// Finishing a breath logs it automatically; closing early logs nothing.

const BREATHS = {
  sigh: { name: "Physiological sigh", sec: 30, rounds: 3, unit: "Sigh",
    steps: [["Inhale", 3, 0.88, "in"], ["Inhale again", 1, 1, "in"], ["Long exhale", 6, 0.55, "out"]] },
  calm: { name: "Calming breath", sec: 60, rounds: 6, unit: "Breath",
    steps: [["Inhale", 4, 1, "in"], ["Slow exhale", 6, 0.55, "out"]] },
};

// The states offered on Reset, in order. Keys are TRIGGER_TYPES.
const RESET_STATES = [
  ["urgency", "Impatient"], ["voice", "Voice rising / angry"], ["stress", "Stressed / overwhelmed"], ["sulking", "Hurt / withdrawing"],
];

let player = null; // { kind, ctx, start, idx, tick, done, trigId, from }
const playerOpen = () => !!player;

// ctx: { from: "reset", type } | { from: "today" } | { from: "night" }
function playerStart(kind, ctx) {
  if (player) clearInterval(player.tick);
  const back = player ? player.back : document.activeElement;
  player = { kind, ctx, start: Date.now(), idx: -1, done: false, back, trigId: ctx.trigId || null, trigStart: ctx.trigStart || Date.now() };
  Snd.unlock(); wakeOn();
  let el = $("#player");
  if (!el) {
    el = document.createElement("div"); el.id = "player"; el.className = "bp";
    el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true");
    el.addEventListener("click", onPlayerClick);
    document.body.appendChild(el);
  }
  setInert(true);
  const B = BREATHS[kind];
  el.setAttribute("aria-label", `${B.name}, ${B.sec} seconds`);
  el.innerHTML = `
    <div class="bp-top"><span>${esc(B.name)} · ${B.sec === 60 ? "1 min" : B.sec + " s"}</span>
      <button class="icon-btn" data-bp="close" aria-label="Stop and close">✕</button></div>
    <div class="bp-mid">
      <div class="bp-wrap"><div class="bp-circle" id="bpCircle"></div><div class="bp-label" id="bpLabel" aria-live="polite"></div></div>
      <div class="bp-count" id="bpCount"></div>
    </div>
    <div class="bp-foot"><div class="bp-bar"><i id="bpBar"></i></div><div class="bp-left" id="bpLeft"></div></div>`;
  el.querySelector("[data-bp=close]").focus({ preventScroll: true });
  playerTick();
  player.tick = setInterval(playerTick, 100);
}
// Driven by the clock, not by counting timeouts, so it always lasts exactly as long as it says.
function playerTick() {
  if (!player || player.done) return;
  const B = BREATHS[player.kind], t = (Date.now() - player.start) / 1000;
  if (t >= B.sec) return playerFinish();
  const roundSec = B.steps.reduce((a, s) => a + s[1], 0), round = Math.floor(t / roundSec);
  let r = t - round * roundSec, i = 0;
  while (r >= B.steps[i][1]) { r -= B.steps[i][1]; i++; }
  const idx = round * B.steps.length + i;
  if (idx !== player.idx) {
    player.idx = idx;
    const [label, sec, scale, cue] = B.steps[i], c = $("#bpCircle");
    void c.offsetWidth;
    c.style.transitionDuration = (sec - r) + "s"; c.style.transform = `scale(${scale})`;
    $("#bpLabel").textContent = label;
    $("#bpCount").textContent = `${B.unit} ${round + 1} of ${B.rounds}`;
    if (SET().pSound) Snd.cue(cue);
    buzz(15);
  }
  $("#bpBar").style.width = (t / B.sec) * 100 + "%";
  $("#bpLeft").textContent = `${Math.ceil(B.sec - t)} s left`;
}
function playerFinish() {
  const p = player, k = todayKey();
  clearInterval(p.tick); p.done = true; wakeOff();
  if (SET().pSound) Snd.bowl(262, 4, 0.16);
  buzz([80, 60, 80]);
  let body;
  if (p.ctx.from === "reset") {
    logReset(p);
    const plan = state.plans[p.ctx.type], rec = recoveryScore();
    body = `<div class="bp-ok">✓</div><h2>Handled</h2>
      <p>Logged automatically. Recovery score: <b>${rec}</b>/100</p>
      ${plan ? `<p class="bp-plan"><small>Your plan</small>${esc(plan)}</p>` : `<p class="bp-plan"><small>Next</small>${esc(TRIGGER_TYPES[p.ctx.type].next)}</p>`}
      <button class="btn primary block big" data-bp="close">Done</button>
      <button class="btn block" data-bp="again">Another 30 seconds</button>
      <button class="linkbtn" data-bp="deeper">Still upset? Go step by step</button>`;
  } else if (p.ctx.from === "night") {
    const d = dayData(k); d.night = { ...(d.night || {}), breath: true }; save();
    body = `<div class="bp-ok">✓</div><h2>How was today?</h2><p>One tap and you're done.</p>
      ${moodChips(k, "bp")}
      <button class="linkbtn" data-bp="close">Skip</button>`;
  } else {
    const d = dayData(k); d.sighs = (d.sighs || 0) + 1; save();
    body = `<div class="bp-ok">✓</div><h2>Nicely done</h2><p>That counts towards today's streak.</p>
      <button class="btn primary block big" data-bp="close">Done</button>
      <button class="btn block" data-bp="again">Another 30 seconds</button>`;
  }
  const el = $("#player");
  el.innerHTML = `<div class="bp-top"><span></span><button class="icon-btn" data-bp="close" aria-label="Close">✕</button></div><div class="bp-done" role="status">${body}</div>`;
  const first = el.querySelector(".bp-done button"); if (first) first.focus({ preventScroll: true });
  render();
}
// A finished reset is one handled trigger. Extra rounds extend the same entry instead of adding another.
function logReset(p) {
  const end = Date.now(), minutes = Math.round((end - p.trigStart) / 6000) / 10;
  const old = p.trigId && state.triggers.find(t => t.id === p.trigId);
  if (old) { old.end = end; old.minutes = minutes; }
  else {
    p.trigId = uid();
    state.triggers.push({ id: p.trigId, type: p.ctx.type, date: keyOf(new Date(p.trigStart)), start: p.trigStart, end, minutes, emotions: [], note: "", handled: true, via: "reset" });
  }
  save();
}
function playerClose() {
  if (!player) return;
  const p = player; player = null;
  clearInterval(p.tick);
  if (!med) wakeOff();
  const el = $("#player"); if (el) el.remove();
  setInert(false);
  if (!p.done) toast("Stopped. Nothing was logged.");
  if (p.back && p.back.isConnected) p.back.focus({ preventScroll: true });
}
function onPlayerClick(e) {
  const el = e.target.closest("[data-bp]"); if (!el || !player) return;
  const p = player;
  switch (el.dataset.bp) {
    case "close": playerClose(); break;
    case "again": playerStart(p.kind, { ...p.ctx, trigId: p.trigId, trigStart: p.trigStart }); break;
    case "mood": setMood(todayKey(), el.dataset.v); playerClose(); render(); break;
    case "deeper": { // reopen this entry as a live, guided reset; it is logged again when they're back to calm
      state.triggers = state.triggers.filter(t => t.id !== p.trigId);
      state.active = { id: p.trigId, type: p.ctx.type, start: p.trigStart, emotions: [], note: "", expectation: "", timeboxEnd: null };
      save(); playerClose(); captureMode = "trigger"; go("capture"); break;
    }
  }
}
// While a full-screen layer is open, nothing behind it can be focused or read out.
function setInert(on) { document.querySelectorAll(".topbar, #activeBanner, #view, .tabs").forEach(x => { x.inert = on; }); }
document.addEventListener("keydown", e => { if (e.key === "Escape" && player) playerClose(); });

// ---------- Reset tab ----------
function renderReset() {
  const k = todayKey(), today = triggersOn(k), wins = state.wins.filter(w => w.date === k), rec = recoveryScore();
  view.innerHTML = `
    <div class="page-h"><h1>Reset</h1><p>Tap what you feel. A 30-second breath starts at once.</p></div>
    ${state.active ? `<div class="card accent-card"><b>Guided reset in progress</b>
      <button class="btn primary block" style="margin-top:10px" data-action="goto" data-tab="capture" data-m="trigger">Continue</button></div>` : ""}
    <div class="reset-grid">${RESET_STATES.map(([type, label]) =>
      `<button class="reset-btn" data-action="reset30" data-type="${type}"><span aria-hidden="true">${TRIGGER_TYPES[type].emoji}</span><b>${label}</b></button>`).join("")}</div>
    <p class="hint center" style="margin:12px 0 18px">${today.length ? `Handled today: <b>${today.length}</b>` : "Nothing to fill in. It logs itself."}${rec != null ? ` · Recovery score <b>${rec}</b>` : ""}</p>
    ${fold("rMore", "More ways to settle", `
      <button class="btn block" data-action="s:bhramari">🐝 Hum it down (Bhramari)</button>
      <button class="btn block" style="margin-top:8px" data-action="t:open">💬 Prepare a hard conversation</button>
      <button class="btn block" style="margin-top:8px" data-action="p:new0">⏱ Sort a delay before chasing it</button>`)}
    ${fold("rWins", `I handled something well${wins.length ? ` (${wins.length} today)` : ""}`, `
      <div class="win-grid">${Object.entries(WINS).map(([key, w]) => `<button class="win-btn" data-action="win" data-w="${key}"><span aria-hidden="true">${w.emoji}</span>${esc(w.label)}</button>`).join("")}</div>
      ${wins.length ? `<p class="hint" style="margin:10px 0 0"><button class="linkbtn" data-action="undoWin">Undo last</button></p>` : ""}`)}
    ${fold("rPast", `Today's log (${today.length})`, `
      ${today.length ? `<ul class="list">${today.slice().reverse().map(t => { const T = TRIGGER_TYPES[t.type] || TRIGGER_TYPES.other; return `
        <li><span>${T.emoji} ${esc(t.note || T.label)}${t.emotions && t.emotions.length ? ` <span class="src">· ${esc(t.emotions.join(", "))}</span>` : ""}</span>
        <span class="nowrap"><b>${fmtMin(t.minutes)}</b> <button class="x" data-action="delTrigger" data-id="${t.id}" aria-label="Delete entry">×</button></span></li>`; }).join("")}</ul>` : `<p class="hint">Nothing logged yet today.</p>`}
      <h3>Add one from earlier</h3>
      <div class="row">
        <select id="pastType" class="btn" aria-label="What you felt" style="flex:1">${Object.entries(TRIGGER_TYPES).map(([key, t]) => `<option value="${key}">${esc(t.label)}</option>`).join("")}</select>
        <input type="text" id="pastMin" inputmode="decimal" placeholder="Min to calm" aria-label="Minutes until calm" style="width:120px">
      </div>
      <input type="text" id="pastNote" placeholder="What happened? (optional)" aria-label="What happened" style="margin-top:8px">
      <button class="btn block" style="margin-top:8px" data-action="logPast">Add</button>`)}
    ${disclaimer()}`;
}

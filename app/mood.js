"use strict";
// ---------- Circle of Influence & Mood Levers (Phase 5 of the psychology modules) ----------
// Translated into practice, not quoted:
//  · Covey, The 7 Habits (Habit 1): put energy into your Circle of Influence, not your Circle of Concern;
//    reactive language ("he makes me…", "I have to…") hands your choice to someone else.
//  · Meurisse, Master Your Emotions: emotions respond to levers you control (body, breath, thoughts, words,
//    surroundings, music, sleep); feelings can be welcomed and let go; positive emotions can be conditioned
//    by daily practice such as gratitude; practical guides for common negative emotions.
//  · Goleman, Emotional Intelligence: hope and optimism: read setbacks as temporary, specific and changeable.
// Four tools: Shift my state (lever + before/after rating, so you learn which levers work for you), Worry
// sort, Reactive → proactive rewrite, and Three good things (also on the Night screen).
// Data lives in state.mood, on this device only.

const LEVERS = {
  body: { label: "Move", emoji: "🚶", time: "2–5 min", steps: ["Stand up, shoulders back, chin level.", "Walk briskly for a few minutes, or do 15 squats.", "Notice the change in your energy before you sit down."] },
  breath: { label: "Breathe", emoji: "🌬", time: "1–2 min", steps: ["Three physiological sighs: two short inhales through the nose, one long, slow exhale.", "Or five rounds of Bhramari (humming bee)."], bhramari: true },
  thoughts: { label: "Reframe", emoji: "🧭", time: "2 min", steps: ["Write the thought that's bringing you down in one line.", "Temporary: “This is how it is right now, not forever.”", "Specific: “This is one area, not my whole life.”", "Changeable: “What part of this can I influence?”"] },
  words: { label: "Change the words", emoji: "🗣", time: "1 min", steps: ["Notice the words you're using in your head: “disaster”, “always”, “I can't”.", "Turn the volume down: “disaster” → “setback”, “furious” → “annoyed”.", "Say one calm, true sentence out loud."] },
  place: { label: "Change the place", emoji: "🪟", time: "3–5 min", steps: ["Step outside or into another room.", "Open a window, get some daylight.", "Tidy one small surface."] },
  music: { label: "Music", emoji: "🎵", time: "3–5 min", steps: ["Play one track that reliably lifts you, or a soundscape from the header.", "Just listen; don't do anything else for one song."] },
  letgo: { label: "Let it go", emoji: "🍃", time: "2 min", steps: ["Welcome the feeling instead of fighting it: “It's okay that I feel this.”", "Find where it sits in your body and breathe into that spot.", "Ask yourself: “Could I let this go, just for now?” If not yet, that's fine; ask again in a minute."] },
  rest: { label: "Rest", emoji: "😴", time: "10–20 min", steps: ["If you're tired, almost everything feels worse than it is.", "Take a 10–20 minute rest, or plan an earlier night.", "Decide nothing important until you've slept."] },
};
const REACTIVE = [
  [/\b((?:my |the |this |that |his |her |our |their )?\w+)\s+(?:really\s+|always\s+)?makes?\s+me\s+(?:so\s+|really\s+|feel\s+)*(\w+)/i, (m, who, f) => {
    const w = who.toLowerCase();
    return `I feel ${f} about what ${["it", "this", "that"].includes(w) ? "happened" : w === "i" ? "I" : w + " did"}, and I choose how I respond`;
  }],
  [/\bthere'?s nothing I can do\b/i, () => "let me look at what I can do"],
  [/\bI have to\b/i, () => "I choose to"],
  [/\bI must\b/i, () => "I choose to"],
  [/\bI can'?t ([^,.;!?]+)/i, (m, x) => `I haven't found a way to ${x.trim()} yet`],
  [/\bthat'?s (?:just )?(?:the way|how) I am\b/i, () => "I can choose a different approach"],
  [/\bI'?m (?:so |just )?(?:stuck|helpless|powerless)\b/i, () => "I'm finding this hard, and I can take one small step"],
];
const PLAYBOOKS = [
  { name: "Defensive", emoji: "🛡", signal: "Something touched a sore spot or a belief about yourself.",
    moves: ["Pause and ask: “Is any part of this true?”", "Thank them for the feedback before you answer.", "Answer the content, not the tone."] },
  { name: "Stressed or worried", emoji: "🌀", signal: "Your mind is trying to solve something it can't solve right now.",
    moves: ["Put each worry through the Worry sort.", "Take one tiny step on what you can influence.", "Give the rest a worry time later today, not all day."] },
  { name: "What will people think?", emoji: "👀", signal: "A need for approval is running the show.",
    moves: ["Ask: “Will this matter to them in a week?” Usually they're thinking about themselves.", "Act on your values, not your guess about their opinion.", "Do one small thing today you'd normally hold back on."] },
  { name: "Resentful", emoji: "🪨", signal: "An old hurt you keep replaying, or an expectation that was never said out loud.",
    moves: ["Write the unspoken expectation in one line.", "Decide: say it (use Say it well), or let it go. Replaying it is neither.", "Resentment mostly hurts the one carrying it."] },
  { name: "Jealous", emoji: "🌱", signal: "It points to something you want for yourself.",
    moves: ["Name exactly what you want that they have.", "Turn it into a goal or a big rock for this week.", "Compare yourself with who you were last month, not with them."] },
  { name: "Putting things off", emoji: "⏳", signal: "Usually fear of doing it badly, or the task feels too big.",
    moves: ["Make the first step two minutes long, and start it now.", "Decide when and where you'll do the rest.", "Done imperfectly beats planned perfectly."] },
  { name: "Low motivation", emoji: "🔋", signal: "Tiredness, or losing sight of why it matters.",
    moves: ["Check sleep, food and movement first.", "Write one line on why this matters to you.", "Action creates motivation, not the other way round: start small."] },
];

function MD() {
  if (!state.mood || typeof state.mood !== "object") state.mood = {};
  const m = state.mood;
  if (!Array.isArray(m.shifts)) m.shifts = [];
  if (!Array.isArray(m.worries)) m.worries = [];
  if (!Array.isArray(m.rewrites)) m.rewrites = [];
  if (!m.good || typeof m.good !== "object") m.good = {};
  return m;
}
function proactive(text) {
  let out = text, hits = 0;
  for (const [re, fn] of REACTIVE) { if (re.test(out)) { out = out.replace(re, (...a) => fn(...a)); hits++; } }
  return { out, hits };
}
// Average mood lift per lever (needs at least 2 uses).
function leverStats() {
  const by = {};
  MD().shifts.forEach(s => { if (s.after == null) return; (by[s.lever] = by[s.lever] || []).push(s.after - s.before); });
  return Object.entries(by).filter(([, v]) => v.length >= 2).map(([l, v]) => ({ lever: l, n: v.length, lift: v.reduce((a, b) => a + b, 0) / v.length })).sort((a, b) => b.lift - a.lift);
}
const goodCount = k => (MD().good[k] || []).filter(s => s && s.trim()).length;
function goodStreak(k = todayKey()) {
  let d = goodCount(k) ? k : addDays(k, -1), n = 0;
  while (goodCount(d) && n < 1000) { n++; d = addDays(d, -1); }
  return n;
}

// ---------- Night screen card ----------
function goodThingsCard(k) {
  const g = MD().good[k] || [];
  return `<div class="card">
    <h2>Three good things</h2>
    <p class="hint">Three things that went well today, however small, and if you like, why. Done daily, it trains your attention to notice what's good. Saves as you type.</p>
    ${[0, 1, 2].map(i => `<input type="text" class="good-in" data-k="${k}" data-i="${i}" value="${esc(g[i] || "")}" placeholder="${["A colleague thanked me for the report", "I kept my voice calm in the meeting", "Good tea in the evening sun"][i]}" style="margin-bottom:6px">`).join("")}
    ${goodStreak() > 1 ? `<p class="src" style="margin:4px 0 0">${goodStreak()}-day streak</p>` : ""}
  </div>`;
}

// ---------- Insights card ----------
function moodInsightCard() {
  const m = MD(), best = leverStats()[0], open = m.worries.filter(w => w.circle !== "concern" && !w.done).length;
  return `<div class="card">
    <h2>Mood &amp; mindset</h2>
    <p class="hint">Steer your state; spend energy where it counts.</p>
    <div class="stats">
      <div class="stat"><b>${best ? `${LEVERS[best.lever].emoji} +${best.lift.toFixed(1)}` : "–"}</b><span>${best ? `Your best lever: ${esc(LEVERS[best.lever].label)}` : "Best lever (try a few)"}</span></div>
      <div class="stat"><b>${goodStreak()}</b><span>Three-good-things streak</span></div>
      <div class="stat"><b>${open}</b><span>Next steps open</span></div>
    </div>
    <button class="btn block" data-action="m:open" style="margin-top:12px">Open Mood &amp; mindset</button>
  </div>`;
}

// ---------- screen ----------
let mShift = null, mWorry = null, mRewrite = "";
function renderMood() {
  const m = MD(), k = todayKey(), ls = leverStats(), open = m.worries.filter(w => w.circle !== "concern" && !w.done).slice().reverse();
  const conc = m.worries.filter(w => w.date >= addDays(k, -29)), inf = conc.filter(w => w.circle !== "concern").length;
  const rw = proactive(mRewrite);
  view.innerHTML = `
    <button class="btn" data-action="goto" data-tab="progress" style="margin-bottom:12px">‹ Insights</button>

    <div class="card">
      <h2>Shift my state</h2>
      ${mShift ? shiftHTML() : `
      <p class="hint">Your mood responds to things you control. Rate how you feel, pull one lever, rate again; over time you learn which levers work for <i>you</i>.</p>
      <div class="lever-grid">${Object.entries(LEVERS).map(([key, l]) => `<button class="lever" data-action="m:lever" data-l="${key}"><span>${l.emoji}</span>${esc(l.label)}<small>${l.time}</small></button>`).join("")}</div>
      ${ls.length ? `<p class="hint" style="margin:12px 0 0">What works for you: ${ls.slice(0, 3).map(x => `<b>${LEVERS[x.lever].emoji} ${esc(LEVERS[x.lever].label)}</b> ${x.lift >= 0 ? "+" : ""}${x.lift.toFixed(1)}`).join(" · ")} <span class="src">(average lift on a 1–10 scale)</span></p>` : ""}`}
    </div>

    <div class="card">
      <h2>Worry sort</h2>
      ${mWorry ? worryHTML() : `
      <p class="hint">Some worries sit in your <b>Circle of Concern</b> (you care, but can't change them); others are in your <b>Circle of Influence</b> (you can act). Energy spent on the first only shrinks the second.</p>
      <button class="btn primary block" data-action="m:worry">＋ Sort a worry</button>
      ${conc.length ? `<p class="hint" style="margin:10px 0 0">Last 30 days: <b>${inf}</b> of ${conc.length} worries had something you could do.</p>` : ""}`}
      ${open.length ? `<ul class="hab-list" style="margin-top:12px">${open.map(w => `<li><button class="hab-tick" data-action="m:wdone" data-id="${w.id}" aria-label="Done: ${esc(w.step)}"></button>
        <span><b>${esc(w.step)}</b><small>${esc(w.text)}${w.when ? ` · ${esc(w.when)}` : ""}</small></span></li>`).join("")}</ul>` : ""}
    </div>

    <div class="card">
      <h2>Reactive → proactive</h2>
      <p class="hint">“He makes me angry” gives him the controls. Type a sentence you've caught yourself saying; the app suggests a version that keeps the choice with you.</p>
      <input type="text" id="m_rw" value="${esc(mRewrite)}" placeholder="I have to finish this, he makes me so angry">
      <div id="m_rw_out">${rewriteOutHTML(rw)}</div>
      ${m.rewrites.length ? `<p class="src" style="margin-top:8px">${m.rewrites.length} sentence${m.rewrites.length === 1 ? "" : "s"} rewritten so far. Today's practice: catch one more.</p>` : ""}
    </div>

    ${goodThingsCard(k)}

    ${fold("mPlay", "When you feel… (quick guides)", `<ul class="emo-fams">${PLAYBOOKS.map(p => `<li><b>${p.emoji} ${esc(p.name)}</b>
      <small><b>What it's telling you:</b> ${esc(p.signal)}</small><ul class="steps" style="margin:6px 0 0">${p.moves.map(x => `<li>${esc(x)}</li>`).join("")}</ul></li>`).join("")}</ul>`)}
    ${fold("mHow", "The ideas behind this", `<ul class="steps">
      <li><b>Feelings follow interpretation:</b> the same event feels different depending on the story you tell about it. Change the story and the feeling follows.</li>
      <li><b>You are not your emotions:</b> you notice them, so you're bigger than them. Welcomed feelings pass faster than fought ones.</li>
      <li><b>Your body is a lever:</b> movement, breath, sleep, light and sound all shift mood within minutes.</li>
      <li><b>Optimism is a habit of explanation:</b> reading setbacks as temporary, specific and changeable keeps you trying.</li>
      <li><b>Proactive people work in their Circle of Influence,</b> and it grows. Reactive people focus on what they can't change, and theirs shrinks.</li></ul>
      <p class="src">Stephen R. Covey (1989). The 7 Habits of Highly Effective People · Thibaut Meurisse (2018). Master Your Emotions · Daniel Goleman (1995). Emotional Intelligence. Ideas summarised in our own words.</p>`)}`;
}
function shiftHTML() {
  const s = mShift, l = LEVERS[s.lever], rate = (key) => `<div class="chips">${Array.from({ length: 10 }, (_, i) => `<button class="chip ${s[key] === i + 1 ? "selected" : ""}" data-action="m:rate" data-k="${key}" data-v="${i + 1}">${i + 1}</button>`).join("")}</div>`;
  return `<p class="law">${l.emoji} ${esc(l.label)} · ${l.time}</p>
    <p class="hint" style="margin:0 0 6px">1 · How do you feel right now? (1 = awful, 10 = great)</p>${rate("before")}
    ${s.before ? `<p class="hint" style="margin:12px 0 6px">2 · Do this:</p><ol class="steps">${l.steps.map(x => `<li>${esc(x)}</li>`).join("")}</ol>
      ${l.bhramari ? `<button class="btn block" data-action="s:bhramari" style="margin-bottom:8px">🐝 Start Bhramari</button>` : ""}
      <p class="hint" style="margin:12px 0 6px">3 · And now?</p>${rate("after")}` : ""}
    <div class="row" style="margin-top:12px">${s.before && s.after ? `<button class="btn primary" data-action="m:shiftSave" style="flex:1">Save</button>` : ""}<button class="btn" data-action="m:shiftCancel">Cancel</button></div>`;
}
function worryHTML() {
  const w = mWorry;
  return `<label class="field"><span>What's on your mind?</span><input type="text" id="m_wtext" value="${esc(w.text || "")}" placeholder="Whether the project will be approved"></label>
    <p class="hint" style="margin:0 0 6px">Can you do anything about it?</p>
    <div class="seg wrap">${[["influence", "Yes"], ["partly", "Partly"], ["concern", "No"]].map(([v, l]) => `<button class="${w.circle === v ? "active" : ""}" data-action="m:circle" data-v="${v}">${l}</button>`).join("")}</div>
    ${w.circle === "concern" ? `<div class="prio-result q2"><b>Circle of Concern</b><p>You care, and that's fine, but you can't change it. Say to yourself: “I've noticed this, and I'm putting it down.” Then pick one thing today that <i>is</i> yours to act on.</p></div>`
      : w.circle ? `<label class="field" style="margin-top:12px"><span>${w.circle === "partly" ? "Which part is yours? The smallest next step on it:" : "The smallest next step:"}</span>
        <input type="text" id="m_wstep" value="${esc(w.step || "")}" placeholder="Email Priya to ask what the committee needs"></label>
        <label class="field"><span>When?</span><input type="text" id="m_wwhen" value="${esc(w.when || "")}" placeholder="Tomorrow, 10 am"></label>` : ""}
    <div class="row" style="margin-top:12px">${w.circle ? `<button class="btn primary" data-action="m:wsave" style="flex:1">${w.circle === "concern" ? "Put it down" : "Save step"}</button>` : ""}<button class="btn" data-action="m:wcancel">Cancel</button></div>`;
}
function rewriteOutHTML(rw) {
  if (!mRewrite.trim()) return "";
  return rw.hits ? `<div class="talk-preview"><small>Proactive version</small><p>${esc(rw.out)}</p></div>
      <button class="btn block" data-action="m:rwsave" style="margin-top:8px">Keep this one</button>`
    : `<p class="talk-ok">✓ No reactive phrases found. That sentence already keeps the choice with you.</p>`;
}
function readWorry() { if (!mWorry) return; [["text", "m_wtext"], ["step", "m_wstep"], ["when", "m_wwhen"]].forEach(([k, id]) => { const el = document.getElementById(id); if (el) mWorry[k] = el.value.trim(); }); }

// ---------- actions ----------
view.addEventListener("click", ev => {
  const el = ev.target.closest("[data-action]"); if (!el) return;
  const a = el.dataset.action; if (!a.startsWith("m:")) return;
  const m = MD(), k = todayKey();
  switch (a.slice(2)) {
    case "open": go("mood"); break;
    case "lever": mShift = { lever: el.dataset.l, before: null, after: null }; render(); break;
    case "rate": if (mShift) { mShift[el.dataset.k] = +el.dataset.v; render(); } break;
    case "shiftSave": {
      m.shifts.push({ id: uid(), date: k, at: Date.now(), lever: mShift.lever, before: mShift.before, after: mShift.after });
      const d = mShift.after - mShift.before; mShift = null; save();
      toast(d > 0 ? `+${d}. Remember this lever.` : d === 0 ? "Steady. Try a different lever next time." : "Noted. Not every lever suits every mood."); render(); break;
    }
    case "shiftCancel": mShift = null; render(); break;
    case "worry": mWorry = { text: "" }; render(); break;
    case "circle": readWorry(); mWorry.circle = el.dataset.v; render(); break;
    case "wcancel": mWorry = null; render(); break;
    case "wsave": {
      readWorry();
      if (!mWorry.text) { toast("Write the worry first"); return; }
      if (mWorry.circle !== "concern" && !mWorry.step) { toast("Add one small next step"); return; }
      m.worries.push({ id: uid(), date: k, text: mWorry.text, circle: mWorry.circle, step: mWorry.circle === "concern" ? "" : mWorry.step, when: mWorry.when || "", done: false });
      toast(mWorry.circle === "concern" ? "Put down. Energy back where you can use it." : "Step saved. Tick it when it's done."); mWorry = null; save(); render(); break;
    }
    case "wdone": { const w = m.worries.find(x => x.id === el.dataset.id); if (w) { w.done = true; w.doneDate = k; save(); toast("Done. Your circle of influence just grew a little."); render(); } break; }
    case "rwsave": { const rw = proactive(mRewrite); if (!rw.hits) return; m.rewrites.push({ date: k, from: mRewrite, to: rw.out }); mRewrite = ""; save(); toast("Kept. Try saying it out loud once."); render(); break; }
  }
});
view.addEventListener("input", ev => {
  const t = ev.target;
  if (t.id === "m_rw") { mRewrite = t.value; const o = document.getElementById("m_rw_out"); if (o) o.innerHTML = rewriteOutHTML(proactive(mRewrite)); }
  else if (t.classList && t.classList.contains("good-in")) {
    const g = MD().good, k = t.dataset.k, arr = g[k] || (g[k] = ["", "", ""]);
    arr[+t.dataset.i] = t.value; if (!arr.some(s => s.trim())) delete g[k]; save();
  }
});

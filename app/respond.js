"use strict";
// ---------- Stoplight + Say it well (Phase 3 of the psychology modules) ----------
// Translated into practice, not quoted:
//  · Goleman, Emotional Intelligence: the six-step "stoplight" for impulse control (stop and calm; say the
//    problem and feeling; set a positive goal; think of several solutions; think ahead to consequences; go
//    with the best plan), the "XYZ" complaint and the artful critique (specific, about the act, with a fix).
//  · Covey, The 7 Habits: seek first to understand, then to be understood; listen to understand rather than
//    to reply (catch yourself judging, probing, advising or interpreting too soon).
//  · Rosenberg, Nonviolent Communication: observation without judgement, a real feeling word, a doable request.
// The Stoplight lives on the live Trigger screen; Say it well is its own screen (also usable before any
// difficult conversation). Data lives in state.talk, on this device only.

const STOP_GOALS = ["Get it done", "Be understood", "Keep the relationship", "Understand them", "Protect my time"];
const STOP_OPTIONS = ["Raise it later, calmly", "Ask a question first", "Say it now, calmly", "Hand it back with a clear deadline", "Let it go"];
const TALK_OUTCOMES = [["well", "Went well"], ["mixed", "Mixed"], ["badly", "Didn't go well"], ["unused", "Didn't use it"]];
// Words that describe what we think someone did to us, not what we feel (Rosenberg's distinction).
const JUDGEMENT_FEELINGS = ["disrespected", "ignored", "betrayed", "manipulated", "attacked", "used", "unappreciated", "criticised", "criticized", "rejected", "let down", "abandoned", "cheated"];

function TK() {
  if (!state.talk || typeof state.talk !== "object") state.talk = {};
  if (!Array.isArray(state.talk.scripts)) state.talk.scripts = [];
  return state.talk;
}
function stopOf(a) {
  if (!a.stop || typeof a.stop !== "object") a.stop = {};
  const s = a.stop;
  if (!Array.isArray(s.options)) s.options = ["", "", ""];
  return s;
}

// ---------- Stoplight card on the live Trigger screen ----------
function stoplightHTML(a) {
  const s = stopOf(a), filled = s.options.map((o, i) => [o, i]).filter(([o]) => o.trim());
  return `<div class="card stoplight">
    <h2>Stoplight</h2>
    <p class="hint" style="margin:0 0 10px">Once the first wave has passed, plan your response instead of reacting.</p>
    <div class="sl-step"><span class="sl-dot red"></span><div><b>Stop and calm down</b><small>The steps above. Don't decide anything while your body is still at full alert.</small></div></div>
    <div class="sl-step"><span class="sl-dot amber"></span><div><b>Think it through</b>
      <small>Your feeling and what happened go in “Name the feeling” above. Then:</small>
      <p class="law">What do I want from this?</p>
      <div class="chips">${STOP_GOALS.map(g => `<button class="chip ${s.goal === g ? "selected" : ""}" data-action="t:goal" data-v="${esc(g)}">${esc(g)}</button>`).join("")}</div>
      <p class="law">Three possible responses</p>
      ${s.options.map((o, i) => `<input type="text" id="st_opt${i}" value="${esc(o)}" placeholder="Option ${i + 1}" style="margin-bottom:6px">`).join("")}
      <div class="chips">${STOP_OPTIONS.map(o => `<button class="chip" data-action="t:optadd" data-v="${esc(o)}">＋ ${esc(o)}</button>`).join("")}</div>
      ${filled.length ? `<p class="law">Which works best for your goal?</p>
        <div class="chips">${filled.map(([o, i]) => `<button class="chip ${s.pick === i ? "selected" : ""}" data-action="t:pick" data-i="${i}">${esc(o)}</button>`).join("")}</div>
        <label class="field" style="margin-top:8px"><span>If I do that, what probably happens next?</span>
          <input type="text" id="st_next" value="${esc(s.next || "")}" placeholder="They'll explain the delay and we agree a new date"></label>` : ""}
    </div></div>
    <div class="sl-step"><span class="sl-dot green"></span><div><b>Go with the best plan</b>
      <small>If it means talking to them, prepare the words first. It takes a minute and keeps your voice level.</small>
      <button class="btn block" data-action="t:fromTrigger" style="margin-top:8px">💬 Write what I'll say</button></div></div>
  </div>`;
}

// ---------- the coach: gentle checks on the draft ----------
function talkTips(d) {
  const tips = [], all = [d.x, d.w, d.z].join(" "), y = (d.y || "").toLowerCase();
  if (/\b(always|never|every time|constantly)\b/i.test(all)) tips.push("“Always” and “never” start a debate about the exceptions. Describe this one time.");
  if (/\byou(?:'re| are)\s+(?:so\s+|such an?\s+|being\s+|just\s+)?(lazy|careless|selfish|rude|useless|hopeless|unreliable|irresponsible|thoughtless|stupid|incompetent|impossible|ridiculous|disrespectful)\b/i.test(all))
    tips.push("That's a label for the person. Describe what they did instead; people can change an action, not an identity.");
  if (/\bwhy (?:did|do|didn't|don't|can't|won't|would|are|aren't) you\b/i.test(all)) tips.push("“Why did you…?” sounds like an accusation. Try “What happened with…?” or “Help me understand…”.");
  if (/\bshould(?:n't|\s+not)?\s+have\b/i.test(all)) tips.push("“Should have” judges the past. Ask for what you'd like next time.");
  if (/\bI feel (?:that|like|as if)\b/i.test(d.y || "")) tips.push("“I feel that…” is a thought, not a feeling. Use one feeling word: frustrated, worried, hurt…");
  const judged = JUDGEMENT_FEELINGS.filter(w => y.includes(w));
  if (judged.length) tips.push(`“${judged[0]}” describes what you think they did. What do you feel underneath it: hurt, frustrated, worried, embarrassed?`);
  if (/!|\b[A-Z]{4,}\b/.test(all + " " + (d.y || ""))) tips.push("Exclamation marks and capitals read as shouting. Calm, plain words carry more weight.");
  if (d.z && /^\s*(?:stop|don't|do not|never|quit)\b/i.test(d.z)) tips.push("Ask for what you want them to do, not what to stop. It's easier to say yes to.");
  if (d.x && d.y && !d.z) tips.push("Add a request, so they know what would help.");
  return tips;
}
function talkText(d) {
  const lines = [];
  if (d.opener) lines.push(`Before I share my side, can you tell me how you see it?`);
  const clean = v => (v || "").trim().replace(/[\s.!?]+$/, "");
  const x = clean(d.x), y = clean(d.y), z = clean(d.z), w = clean(d.w);
  if (x || y) lines.push(`${x ? `When ${lc1(x)}` : ""}${x && y ? ", " : ""}${y ? `${x ? "I felt" : "I feel"} ${lc1(y)}` : ""}.`.replace(/^,\s*/, ""));
  if (w) lines.push(`It matters to me because ${lc1(w)}.`);
  if (z) lines.push(`Would you be willing to ${lc1(z)}?`);
  return lines.join(" ").replace(/^when/, "When");
}
// Lower-case the first word only when it's an ordinary word, so names ("Ravi") and "I" keep their capitals.
const LC_WORDS = new Set(["the", "a", "an", "my", "our", "your", "his", "her", "their", "its", "it", "this", "that", "these", "those", "you", "we", "they", "he", "she", "someone", "somebody", "everyone", "nobody", "there", "after", "before", "during", "let", "please", "send", "tell", "give", "call", "come", "check", "ask", "be", "keep", "make", "take", "share", "talk", "agree", "frustrated", "worried", "hurt", "disappointed", "anxious", "overwhelmed", "confused", "embarrassed", "angry", "sad", "upset", "annoyed", "impatient", "stressed", "rushed", "resentful", "defensive", "jealous", "ignored", "disrespected"]);
const lc1 = s => { const w = (s.match(/^[A-Za-z']+/) || [""])[0]; return w && LC_WORDS.has(w.toLowerCase()) ? s[0].toLowerCase() + s.slice(1) : s; };

// ---------- Say it well screen ----------
let tDraft = null;
function talkFresh() { return { who: "", x: "", y: "", w: "", z: "", opener: true, triggerId: null }; }
function renderTalk() {
  const t = TK(), d = tDraft || (tDraft = talkFresh()), tips = talkTips(d), text = talkText(d);
  const open = t.scripts.filter(s => !s.outcome).slice().reverse(), done = t.scripts.filter(s => s.outcome);
  const well = done.filter(s => s.outcome === "well").length, used = done.filter(s => s.outcome !== "unused").length;
  const back = state.active ? `<button class="btn" data-action="goto" data-tab="capture" style="margin-bottom:12px">‹ Back to the trigger</button>`
    : `<button class="btn" data-action="goto" data-tab="progress" style="margin-bottom:12px">‹ Insights</button>`;
  view.innerHTML = `${back}
    <div class="card hab-form">
      <h2>Say it well</h2>
      <p class="hint">Prepare what you'll say while you're calm. Facts, one feeling, one clear request: hard to argue with, easy to say yes to.</p>
      <label class="field"><span>Who is it for? (optional)</span><input type="text" id="tw_who" list="tw_people" value="${esc(d.who)}" placeholder="Their name">
        <datalist id="tw_people">${state.people.map(p => `<option value="${esc(p.name)}">`).join("")}</datalist></label>
      <label class="check"><input type="checkbox" id="tw_opener" ${d.opener ? "checked" : ""}> Start by understanding them first</label>
      <p class="law">1 · What happened</p>
      <label class="field"><small>Only what a camera would record. No judgement, no “always”.</small>
        <input type="text" id="tw_x" value="${esc(d.x)}" placeholder="the report came in two days after the date we agreed"></label>
      <p class="law">2 · How I felt</p>
      <label class="field"><small>One or two real feeling words.</small>
        <input type="text" id="tw_y" value="${esc(d.y)}" placeholder="frustrated and a bit worried"></label>
      <div class="chips" style="margin:-4px 0 10px">${["frustrated", "worried", "hurt", "disappointed", "anxious", "overwhelmed", "confused", "embarrassed"].map(f => `<button class="chip" data-action="t:feel" data-v="${f}">${f}</button>`).join("")}</div>
      <p class="law">3 · Why it matters (optional)</p>
      <label class="field"><small>The impact or need behind it. Useful at work.</small>
        <input type="text" id="tw_w" value="${esc(d.w)}" placeholder="the client is waiting on it and I promised a date"></label>
      <p class="law">4 · What I'd like</p>
      <label class="field"><small>One specific, doable request.</small>
        <input type="text" id="tw_z" value="${esc(d.z)}" placeholder="let me know a day ahead if a date is going to slip"></label>
      <div id="tw_live">${talkLiveHTML(text, tips)}</div>
      <div class="row" style="margin-top:12px"><button class="btn primary" data-action="t:save" style="flex:1">Save to use</button>
        <button class="btn" data-action="t:copy">Copy</button><button class="btn" data-action="t:clear">Clear</button></div>
    </div>

    ${open.length ? `<div class="card"><h2>Ready to use</h2><ul class="hab-rows">${open.map(s => `<li>
      <div class="hab-row-top"><b>${esc(s.who || "Prepared")}</b><span class="src">${fmtDate(s.date)}</span></div>
      <small>${esc(s.text)}</small>
      <p class="hint" style="margin:8px 0 4px">How did it go?</p>
      <div class="chips">${TALK_OUTCOMES.map(([v, l]) => `<button class="chip" data-action="t:outcome" data-id="${s.id}" data-v="${v}">${l}</button>`).join("")}
        <button class="x" data-action="t:del" data-id="${s.id}" aria-label="Delete">×</button></div></li>`).join("")}</ul></div>` : ""}

    ${done.length ? `<div class="card"><h2>Your track record</h2>
      <p class="hint" style="margin:0"><b>${well}</b> of ${used} prepared conversation${used === 1 ? "" : "s"} went well. Preparing in calm is what lets you stay calm in the room.</p></div>` : ""}

    ${fold("tListen", "While they talk: listen to understand", `
      <p class="hint">Most of us listen while preparing our reply. Notice when you slip into one of these, and come back:</p>
      <ul class="steps"><li><b>Judging:</b> agreeing or disagreeing in your head.</li><li><b>Probing:</b> asking questions from your own agenda.</li>
        <li><b>Advising:</b> jumping to a fix before they feel heard.</li><li><b>Interpreting:</b> explaining their motives back to them.</li></ul>
      <p class="hint">Instead, reflect both the content and the feeling: <i>“So the deadline moved because of the other project, and you're feeling stretched. Is that right?”</i> When they feel understood, they're ready to hear you.</p>`)}
    ${fold("tCritique", "Feedback at work: the artful critique", `<ul class="steps">
      <li><b>Be specific:</b> what was done well, what wasn't, and the effect.</li>
      <li><b>Offer a way forward:</b> a critique without a fix only frustrates.</li>
      <li><b>Do it in person and in private,</b> soon after, not saved up.</li>
      <li><b>Be sensitive:</b> criticise the work, never the person.</li></ul>
      <p class="src">Daniel Goleman (1995). Emotional Intelligence · Stephen R. Covey (1989). The 7 Habits of Highly Effective People · Marshall Rosenberg (2003). Nonviolent Communication. Ideas summarised in our own words.</p>`)}`;
}
function talkLiveHTML(text, tips) {
  return `${text ? `<div class="talk-preview"><small>What you'll say</small><p>${esc(text)}</p></div>` : ""}
    ${tips.length ? `<ul class="talk-tips">${tips.map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : text ? `<p class="talk-ok">✓ Clear, calm and specific.</p>` : ""}`;
}
function readTalk() {
  if (!tDraft) return;
  ["who", "x", "y", "w", "z"].forEach(k => { const el = document.getElementById("tw_" + k); if (el) tDraft[k] = el.value; });
  const o = document.getElementById("tw_opener"); if (o) tDraft.opener = o.checked;
}

// ---------- Insights card ----------
function talkInsightCard() {
  const t = TK(), done = t.scripts.filter(s => s.outcome && s.outcome !== "unused"), well = done.filter(s => s.outcome === "well").length;
  const k = todayKey(), from = addDays(k, -29);
  const planned = state.triggers.filter(x => x.date >= from && x.stop && (x.stop.goal || x.stop.pick != null)).length;
  return `<div class="card">
    <h2>Respond, don't react</h2>
    <p class="hint">Stoplight plans and prepared conversations.</p>
    <div class="stats">
      <div class="stat"><b>${planned}</b><span>Triggers planned through (30 days)</span></div>
      <div class="stat"><b>${t.scripts.length}</b><span>Conversations prepared</span></div>
      <div class="stat"><b>${done.length ? Math.round(100 * well / done.length) + "%" : "–"}</b><span>Went well</span></div>
    </div>
    <button class="btn block" data-action="t:open" style="margin-top:12px">Open Say it well</button>
  </div>`;
}

// ---------- actions ----------
view.addEventListener("click", ev => {
  const el = ev.target.closest("[data-action]"); if (!el) return;
  const a = el.dataset.action; if (!a.startsWith("t:")) return;
  const t = TK(), act = state.active;
  switch (a.slice(2)) {
    case "open": tDraft = tDraft || talkFresh(); go("talk"); break;
    case "goal": if (act) { const s = stopOf(act); s.goal = s.goal === el.dataset.v ? null : el.dataset.v; save(); render(); } break;
    case "optadd": if (act) { const s = stopOf(act), i = s.options.findIndex(o => !o.trim()); if (i < 0) { toast("All three filled; edit one"); return; } s.options[i] = el.dataset.v; save(); render(); } break;
    case "pick": if (act) { const s = stopOf(act); s.pick = s.pick === +el.dataset.i ? null : +el.dataset.i; save(); render(); } break;
    case "fromTrigger": {
      if (!act) return;
      const d = talkFresh();
      d.x = act.note || ""; d.y = (act.emotions || []).map(e => e.toLowerCase()).join(" and "); d.triggerId = act.id;
      tDraft = d; go("talk"); window.scrollTo(0, 0); break;
    }
    case "feel": {
      readTalk(); const v = el.dataset.v, cur = tDraft.y.trim();
      tDraft.y = cur.toLowerCase().includes(v) ? cur : cur ? `${cur} and ${v}` : v; render(); break;
    }
    case "save": {
      readTalk(); const text = talkText(tDraft);
      if (!tDraft.x.trim() || !tDraft.z.trim()) { toast("Add what happened and what you'd like"); return; }
      t.scripts.push({ id: uid(), date: todayKey(), who: tDraft.who.trim(), x: tDraft.x.trim(), y: tDraft.y.trim(), w: tDraft.w.trim(), z: tDraft.z.trim(), opener: tDraft.opener, text, triggerId: tDraft.triggerId, outcome: null });
      tDraft = talkFresh(); save(); toast("Saved. Come back afterwards and say how it went."); render(); break;
    }
    case "copy": {
      readTalk(); const text = talkText(tDraft); if (!text) return;
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => toast("Copied"), () => toast("Couldn't copy"));
      break;
    }
    case "clear": tDraft = talkFresh(); render(); break;
    case "outcome": { const s = t.scripts.find(x => x.id === el.dataset.id); if (s) { s.outcome = el.dataset.v; s.outcomeDate = todayKey(); save(); toast(s.outcome === "well" ? "Well done. That's the skill working." : "Noted. Each one teaches you something."); render(); } break; }
    case "del": t.scripts = t.scripts.filter(x => x.id !== el.dataset.id); save(); render(); break;
  }
});
view.addEventListener("input", ev => {
  const id = ev.target.id || "";
  if (state.active && /^st_opt\d$/.test(id)) { stopOf(state.active).options[+id.slice(6)] = ev.target.value; save(); }
  else if (state.active && id === "st_next") { stopOf(state.active).next = ev.target.value; save(); }
  else if (tDraft && /^tw_/.test(id)) { readTalk(); const live = document.getElementById("tw_live"); if (live) live.innerHTML = talkLiveHTML(talkText(tDraft), talkTips(tDraft)); }
});
view.addEventListener("change", ev => { if (ev.target.id === "tw_opener" && tDraft) { readTalk(); const live = document.getElementById("tw_live"); if (live) live.innerHTML = talkLiveHTML(talkText(tDraft), talkTips(tDraft)); } });

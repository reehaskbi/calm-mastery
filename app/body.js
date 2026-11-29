"use strict";
// ---------- Body Language Trainer (Phase 11 of the psychology modules) ----------
// Translated into practice, not quoted: Joe Navarro (What Every BODY Is Saying; The Dictionary of Body
// Language). Most nonverbals signal comfort or discomfort, not truth or lies; read changes from a person's
// baseline, in clusters, in context. Your own body sends signals too. Builds on the cue checklist, the
// morning cue and the Observe log that already exist. Three tools:
//  1. Read the scene: short scenarios to practise reading cue clusters in context, including when the right
//     answer is "can't tell yet".
//  2. Spot it: today's cue (your morning pick, or a rotating one) with a tap counter.
//  3. Your own signals: a daily presence practice for your own body language.
// Data lives in state.body, on this device only.

const BODY_SCENES = [
  { s: "In a meeting, a colleague who usually sits relaxed presses her lips together and rubs her neck the moment the budget comes up.",
    o: ["She's lying about the budget", "The budget topic makes her uncomfortable", "She's bored", "She agrees with the plan"], a: 1,
    why: "A change from her baseline, two cues together (lip press + neck touch), tied to one topic: discomfort. It doesn't tell you why, and it isn't a sign of lying." },
  { s: "A man you've just met at a party has his arms crossed. The room is chilly, and he's laughing easily at the conversation.",
    o: ["He's defensive", "He dislikes you", "Probably cold or simply comfortable", "He wants to leave"], a: 2,
    why: "Context first: a cold room and easy laughter. Crossed arms on their own mean little." },
  { s: "Your manager keeps smiling and nodding, but her feet and knees have turned toward the door.",
    o: ["She's fully engaged", "She may want to wrap up; offer to finish", "She's angry with you", "Can't tell anything"], a: 1,
    why: "Feet are less consciously controlled than faces. Turning toward an exit often means wanting to leave, even while the face stays polite." },
  { s: "While you present your proposal, the client leans in, his feet bounce, and he asks detailed questions.",
    o: ["He's anxious", "He's hiding something", "Interest and engagement", "He's impatient"], a: 2,
    why: "Leaning in, happy feet and engaged questions form a comfort-and-interest cluster." },
  { s: "Your friend says “I'm fine”, but her voice drops, her answers get shorter, and she stops matching your posture.",
    o: ["She's fine", "Something hurt or bothered her; check in gently", "She's tired of you", "She's lying to manipulate you"], a: 1,
    why: "Words say one thing, voice and rapport say another. Don't accuse; give her an easy opening: “You went quiet. Did something I said land badly?”" },
  { s: "Asked why he left his last job, a candidate rubs his forehead and blinks faster.",
    o: ["He's lying", "The topic is stressful for him; ask an open follow-up", "He has a headache", "He's very confident"], a: 1,
    why: "Self-soothing and faster blinking signal stress, which honest people feel too. Ask an open question and listen, rather than concluding." },
  { s: "Someone you've just met makes little eye contact, whatever the topic.",
    o: ["They're dishonest", "They dislike you", "Can't tell yet: this may simply be their normal", "They're hiding something"], a: 2,
    why: "With no baseline, a constant behaviour tells you nothing; it may be their personality or culture. Only changes are informative." },
  { s: "Your partner's legs are bouncing under the table; they suddenly freeze when you mention the weekend plans.",
    o: ["They love the plans", "Something about the plans caught their attention or worried them", "They're bored", "Nothing; legs just stop"], a: 1,
    why: "A sudden freeze is an alert response: something got their attention. Ask about the plans calmly." },
  { s: "After hearing your offer, the other side leans back and steeples their fingers.",
    o: ["They feel confident about their position", "They're about to give in", "They're anxious", "They didn't hear it"], a: 0,
    why: "Steepling is a high-confidence display. Expect them to hold firm, and prepare accordingly." },
  { s: "Before you've raised the topic, a team member says, “To be honest, I would never miss a deadline.”",
    o: ["Nothing to note", "Something about deadlines is on their mind; ask calmly", "They've definitely missed one", "They're showing off"], a: 1,
    why: "Defending before being accused is a verbal cue worth noticing. It's a reason to ask, not proof." },
  { s: "When an old colleague spots you, her eyebrows flash up, she smiles with her eyes crinkling, and she walks straight over.",
    o: ["Polite but not pleased", "Genuinely glad to see you", "She wants something", "Can't tell"], a: 1,
    why: "An eyebrow flash, a smile that reaches the eyes and moving towards you form a genuine-warmth cluster." },
  { s: "In a tense conversation, someone suddenly puts a laptop between you and pulls their chair back.",
    o: ["They want more distance or a barrier right now", "They're about to take notes", "They're cold", "They agree"], a: 0,
    why: "A sudden barrier plus increased distance, mid-tension, is a classic discomfort cluster. Lower the temperature: slow down, soften your voice." },
];
const SELF = [
  ["Greet with an eyebrow flash and a real smile", "It signals “I'm glad to see you” before you say a word."],
  ["Keep your hands visible", "On the table or relaxed at your sides. Hidden hands read as holding back."],
  ["Face people fully when they speak", "Turn your chest and feet towards them. It says “you have my attention.”"],
  ["Keep your feet still and grounded when it gets tense", "Feet flat on the floor calm you and look composed."],
  ["Slow your gestures down", "Slow, open movements read as calm and confident."],
  ["Catch your own neck or face touching", "It's your stress showing. When you notice it, breathe out slowly."],
  ["Nod slowly while listening", "Slow nods invite people to keep talking; fast ones say “hurry up.”"],
  ["Match the other person's pace for the first minute", "Then lead gently towards calmer if needed."],
  ["Drop your shoulders and unclench your jaw, every hour", "Tension you hold shows on the outside, and feeds back inside."],
  ["Lower your voice and pitch slightly in tense moments", "A lower, slower voice calms both of you."],
];

function BD() {
  if (!state.body || typeof state.body !== "object") state.body = {};
  const b = state.body;
  if (!Array.isArray(b.quiz)) b.quiz = [];
  if (!Array.isArray(b.spots)) b.spots = [];
  if (!b.self || typeof b.self !== "object") b.self = {};
  return b;
}
const dayIndex = k => Math.floor(parseKey(k).getTime() / 86400000);
function cueToday(k = todayKey()) {
  const picked = state.days && state.days[k] && state.days[k].morning && state.days[k].morning.cue;
  if (picked && CUES[picked]) return { id: picked, picked: true };
  const all = Object.keys(CUES); return { id: all[dayIndex(k) % all.length], picked: false };
}
const selfToday = k => SELF[(dayIndex(k) * 7) % SELF.length];
const spotsOn = (k, cue) => BD().spots.filter(s => s.date === k && (!cue || s.cue === cue)).length;

// ---------- Insights card ----------
function bodyInsightCard() {
  const b = BD(), k = todayKey(), from = addDays(k, -29), last = b.quiz[b.quiz.length - 1];
  const spots = b.spots.filter(s => s.date >= from).length, selfDays = Object.keys(b.self).filter(d => d >= from && b.self[d]).length;
  return `<div class="card">
    <h2>Body language trainer</h2>
    <p class="hint">Read others in context; mind your own signals.</p>
    <div class="stats">
      <div class="stat"><b>${last ? `${last.score}/${last.of}` : "–"}</b><span>Last scene drill</span></div>
      <div class="stat"><b>${spots}</b><span>Cues spotted (30 days)</span></div>
      <div class="stat"><b>${selfDays}</b><span>Presence practice days (30)</span></div>
    </div>
    <button class="btn block" data-action="b:open" style="margin-top:12px">Open trainer</button>
  </div>`;
}

// ---------- screen ----------
let bq = null;
function renderBody() {
  const b = BD(), k = todayKey(), c = cueToday(k), cue = CUES[c.id], n = spotsOn(k, c.id), [st, sd] = selfToday(k), sdone = !!b.self[k];
  view.innerHTML = `
    <button class="btn" data-action="goto" data-tab="progress" style="margin-bottom:12px">‹ Insights</button>
    <div class="card">
      <h2>Spot it</h2>
      <p class="hint" style="margin:0 0 4px">${c.picked ? "Your cue for today (from this morning):" : "Today's cue:"}</p>
      <p style="margin:0"><b>${esc(cue.short)}</b></p>
      <p class="hint" style="margin:6px 0 10px">${esc(cue.meaning)}</p>
      <div class="row"><button class="btn primary" data-action="b:spot" style="flex:1">👁 I spotted it${n ? ` (${n})` : ""}</button>
        <button class="btn" data-action="goto" data-tab="capture">Log details</button></div>
      <p class="src" style="margin:8px 0 0">Then ask: is this a change from their normal? Are there other cues with it? What's the context?</p>
    </div>

    ${bq ? sceneHTML() : `
    <div class="card">
      <h2>Read the scene</h2>
      <p class="hint">Short real-life scenes. Pick the most reasonable read: sometimes that's “can't tell yet”. Five scenes, about two minutes.</p>
      ${b.quiz.length ? `<p class="hint" style="margin:0 0 10px">Recent: ${b.quiz.slice(-7).map(x => `<b>${x.score}/${x.of}</b>`).join(" · ")}</p>` : ""}
      <button class="btn primary block" data-action="b:quiz">Start</button>
    </div>`}

    <div class="card">
      <h2>Your own signals</h2>
      <p class="hint" style="margin:0 0 4px">Today's presence practice:</p>
      <p style="margin:0"><b>${esc(st)}</b></p>
      <p class="hint" style="margin:6px 0 10px">${esc(sd)}</p>
      <button class="btn block ${sdone ? "" : "primary"}" data-action="b:self">${sdone ? "✓ Practised today (undo)" : "I practised it"}</button>
    </div>

    ${fold("bRules", "Reading people well: the rules", `<ul class="steps">
      <li><b>Baseline first:</b> learn how someone is when relaxed. Only changes from that tell you something.</li>
      <li><b>Clusters, not single cues:</b> look for two or three signals pointing the same way.</li>
      <li><b>Context:</b> a cold room, a tight chair or a long day explains a lot.</li>
      <li><b>Comfort vs discomfort:</b> most body language tells you how someone feels right now, not whether they're honest.</li>
      <li><b>The feet are honest:</b> legs and feet are less consciously controlled than the face.</li>
      <li><b>A read is a question, not a verdict:</b> use it to ask better, not to accuse.</li></ul>
      <p class="src">Joe Navarro. What Every BODY Is Saying; The Dictionary of Body Language. Ideas summarised in our own words.</p>`)}`;
}
function sceneHTML() {
  if (bq.i >= bq.qs.length) return `<div class="card">
    <h2>Read the scene: ${bq.score}/${bq.qs.length}</h2>
    <p class="hint">${bq.score === bq.qs.length ? "Excellent. Now do it live: baseline, cluster, context." : "Each explanation is the lesson: the habit to build is baseline, cluster, context, then ask."}</p>
    <div class="row"><button class="btn primary" data-action="b:quiz" style="flex:1">Go again</button><button class="btn" data-action="b:qdone">Done</button></div></div>`;
  const q = bq.qs[bq.i], p = bq.picked;
  return `<div class="card">
    <p class="src" style="margin:0">Scene ${bq.i + 1} of ${bq.qs.length}</p>
    <p class="emo-face">${esc(q.s)}</p>
    <div class="emo-opts one">${q.o.map((o, i) => `<button class="btn ${p != null ? (i === q.a ? "ok" : i === p ? "bad" : "") : ""}" data-action="b:pick" data-i="${i}" ${p != null ? "disabled" : ""}>${esc(o)}</button>`).join("")}</div>
    ${p != null ? `<p class="hint" style="margin:12px 0 10px">${p === q.a ? "✓ Good read. " : "Not quite. "}${esc(q.why)}</p>
      <button class="btn primary block" data-action="b:next">${bq.i + 1 < bq.qs.length ? "Next" : "See score"}</button>` : ""}
  </div>`;
}
const shuffled = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------- actions ----------
view.addEventListener("click", ev => {
  const el = ev.target.closest("[data-action]"); if (!el) return;
  const a = el.dataset.action; if (!a.startsWith("b:")) return;
  const b = BD(), k = todayKey();
  switch (a.slice(2)) {
    case "open": bq = null; go("body"); break;
    case "spot": b.spots.push({ date: k, cue: cueToday(k).id }); save(); if (navigator.vibrate) navigator.vibrate(20); toast("Spotted. Baseline, cluster, context?"); render(); break;
    case "self": b.self[k] = !b.self[k]; if (!b.self[k]) delete b.self[k]; save(); render(); break;
    case "quiz": bq = { qs: shuffled(BODY_SCENES).slice(0, 5), i: 0, score: 0, picked: null }; render(); break;
    case "pick": if (bq.picked == null) { bq.picked = +el.dataset.i; if (bq.picked === bq.qs[bq.i].a) bq.score++; render(); } break;
    case "next":
      bq.i++; bq.picked = null;
      if (bq.i >= bq.qs.length) { b.quiz.push({ date: k, score: bq.score, of: bq.qs.length }); if (b.quiz.length > 60) b.quiz.splice(0, b.quiz.length - 60); save(); }
      render(); break;
    case "qdone": bq = null; render(); break;
  }
});

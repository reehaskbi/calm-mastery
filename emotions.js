"use strict";
// ---------- Emotion Lab (Phase 2 of the psychology modules) ----------
// From Paul Ekman, Emotions Revealed (2003), translated into practice, not quoted:
//  1. Attentiveness: notice the emotion before you act on it. Every Trigger log now asks when you noticed.
//  2. Hot-trigger map: name your strongest personal triggers, prepare a reappraisal, re-rate them weekly.
//     Ekman's view: triggers can usually be weakened (rarely erased) by knowing them well.
//  3. Read the face: a short recognition drill on the universal expressions.
// Data lives in state.emo, on this device only.

const EMO_FAMILIES = {
  anger: { label: "Anger", emoji: "🔥", theme: "Something blocks what you want, or someone seems to be harming you or someone you care about.",
    use: "Energy to remove an obstacle or stop harm.", body: "Jaw and fists tighten, heat in the face, leaning forward, voice rising.",
    move: "Name the obstacle, not the person. Lower and slow your voice before you speak." },
  fear: { label: "Fear", emoji: "⚡", theme: "A threat of harm, to your body, status, plans or relationships.",
    use: "Prepares you to avoid or escape harm.", body: "Breath held or fast, cold hands, wanting to freeze or leave.",
    move: "Name the specific threat, then ask how likely and how bad it really is." },
  sadness: { label: "Sadness", emoji: "🌧", theme: "A loss: of a person, an opportunity, approval, or something you expected.",
    use: "Slows you down to absorb a loss and signals others to help.", body: "Heaviness, low energy, throat tight, wanting to withdraw.",
    move: "Say what you lost. Reach out to one person instead of going silent." },
  disgust: { label: "Disgust", emoji: "🤢", theme: "Something offensive, physically or morally (including people's behaviour).",
    use: "Pushes away what could contaminate or harm you.", body: "Pulling back, nose wrinkling, wanting distance.",
    move: "Separate the act from the person. Is it truly wrong, or just not your way?" },
  contempt: { label: "Contempt", emoji: "🙄", theme: "Feeling above someone: that they are less capable or less worthy.",
    use: "Marks a status difference; it rarely helps a relationship.", body: "A one-sided smirk, eye-roll, a cold, superior tone.",
    move: "Find one thing this person does better than you. Contempt corrodes trust fast." },
  surprise: { label: "Surprise", emoji: "😮", theme: "Something sudden and unexpected.",
    use: "Stops everything for a second so you can focus.", body: "A quick jolt; the briefest emotion, it turns into another one.",
    move: "Notice which emotion follows the surprise; that is the one to manage." },
  enjoyment: { label: "Enjoyment", emoji: "☀", theme: "Many kinds: amusement, relief, pride, gratitude, awe, calm contentment.",
    use: "Draws you back to what is good for you and bonds you with others.", body: "Lightness, warmth, relaxed face and shoulders.",
    move: "Savour it for a few seconds and share it; pleasant emotions grow when noticed." },
};
// Expression descriptions for the recognition drill (the classic facial signals, described in plain words).
const EMO_FACES = [
  { f: "anger", d: "Brows pulled down and together, eyes staring hard, lips pressed into a thin line.", why: "Lowered, drawn-together brows with a hard stare and tight lips: the blocking, pushing-forward look of anger." },
  { f: "anger", d: "Brows down, lower eyelids tense, mouth open and squared as if shouting.", why: "A squared mouth with lowered brows is anger at high intensity." },
  { f: "fear", d: "Brows raised and pulled together, upper eyelids lifted high, lips stretched back toward the ears.", why: "Fear raises the brows like surprise but also draws them together, and stretches the lips sideways." },
  { f: "fear", d: "Eyes wide with the whites showing above the iris, brows lifted and straightened, mouth slightly open and tense.", why: "Wide eyes plus tense, horizontally stretched lips separate fear from surprise." },
  { f: "sadness", d: "Inner corners of the brows angled upward, upper eyelids drooping, mouth corners pulled down.", why: "The raised inner brow corners are one of the most reliable signs of sadness, and hard to fake." },
  { f: "sadness", d: "Gaze lowered, lips slightly pushed up in the middle by the chin, a loss of muscle tone in the face.", why: "Dropped gaze and chin push with low facial tone signals sadness." },
  { f: "disgust", d: "Nose wrinkled, upper lip raised, cheeks pushed up.", why: "The nose wrinkle and raised upper lip are the core of disgust." },
  { f: "contempt", d: "One corner of the mouth tightened and slightly raised; the face is otherwise neutral.", why: "Contempt is the one expression that is one-sided: a single tightened lip corner." },
  { f: "surprise", d: "Brows raised in a curve, eyes wide open, jaw dropped loosely; the face is relaxed, not tense.", why: "Surprise is fear's cousin, but the brows are curved and not drawn together, and the mouth is loose." },
  { f: "enjoyment", d: "Lip corners pulled up, cheeks raised, crow's-feet wrinkles at the outer corners of the eyes.", why: "Genuine enjoyment involves the eyes: raised cheeks and crow's feet, not just the mouth." },
  { f: "enjoyment", d: "Broad smile but the eyes are unchanged: no cheek lift, no crinkles.", why: "A trick question: this is a social or polite smile. Of the options, enjoyment is closest, but the eyes say it isn't felt." },
];
const NOTICED = [["before", "Before I acted"], ["during", "While acting"], ["after", "Only afterwards"]];
const FIT = [["fit", "Fitted the situation"], ["strong", "Too strong"], ["wrong", "Wrong emotion"]];

function EM() {
  if (!state.emo || typeof state.emo !== "object") state.emo = {};
  const e = state.emo;
  if (!Array.isArray(e.triggers)) e.triggers = [];
  if (!Array.isArray(e.quiz)) e.quiz = [];
  return e;
}
// Attentiveness over a window of Trigger logs: share noticed before acting.
function attentiveness(days = 30, k = todayKey()) {
  const from = addDays(k, -(days - 1));
  const rows = state.triggers.filter(t => t.noticed && t.date >= from && t.date <= k);
  const c = { before: 0, during: 0, after: 0, fit: 0, strong: 0, wrong: 0 };
  rows.forEach(t => { c[t.noticed]++; if (t.fit) c[t.fit]++; });
  return { n: rows.length, ...c, pct: rows.length ? Math.round(100 * c.before / rows.length) : null };
}
const htLatest = t => t.ratings.length ? t.ratings[t.ratings.length - 1].v : t.strength;
const htDue = (t, k = todayKey()) => diffDays(t.ratings.length ? t.ratings[t.ratings.length - 1].date : t.created, k) >= 7;

// ---------- the two questions added to the live Trigger screen ----------
function emoReplayHTML(a) {
  const seg = (key, opts) => `<div class="seg wrap">${opts.map(([v, l]) => `<button class="${a[key] === v ? "active" : ""}" data-action="e:replay" data-k="${key}" data-v="${v}">${l}</button>`).join("")}</div>`;
  return `<div class="card">
    <h2>Replay it (10 seconds)</h2>
    <p class="hint" style="margin:0 0 8px">When did you realise you were emotional?</p>${seg("noticed", NOTICED)}
    <p class="hint" style="margin:12px 0 8px">Looking back, your reaction…</p>${seg("fit", FIT)}
    <p class="src" style="margin-top:8px">The skill is catching the impulse before the action. “Afterwards” is still progress: it's where everyone starts.</p>
  </div>`;
}

// ---------- Insights card ----------
function emotionInsightCard() {
  const a = attentiveness(), e = EM(), last = e.quiz[e.quiz.length - 1];
  return `<div class="card">
    <h2>Emotion Lab</h2>
    <p class="hint">Catch the feeling before it acts for you.</p>
    <div class="stats">
      <div class="stat"><b>${a.pct == null ? "–" : a.pct + "%"}</b><span>Noticed before acting (30 days)</span></div>
      <div class="stat"><b>${e.triggers.length}</b><span>Hot triggers mapped</span></div>
      <div class="stat"><b>${last ? `${last.score}/${last.of}` : "–"}</b><span>Last face drill</span></div>
    </div>
    <button class="btn block" data-action="e:open" style="margin-top:12px">Open Emotion Lab</button>
  </div>`;
}

// ---------- Emotion Lab screen ----------
let htEdit = null, qz = null;
function renderEmotions() {
  const e = EM(), a = attentiveness(), a14 = attentiveness(14), p14 = attentiveness(14, addDays(todayKey(), -14));
  view.innerHTML = `
    <button class="btn back" data-action="goto" data-tab="toolkit">‹ Insights</button>

    <div class="card">
      <h2>Attentiveness</h2>
      <p class="hint">Every emotion runs the same track: <b>trigger → fast automatic appraisal → impulse → action</b>. You can't stop the first three, but you can learn to notice the impulse in time to choose the action. Each Trigger you log now asks when you noticed.</p>
      ${a.n ? `<div class="emo-bar" role="img" aria-label="Noticed before ${a.before}, while acting ${a.during}, afterwards ${a.after}">
          <i class="b" style="flex:${a.before}"></i><i class="d" style="flex:${a.during}"></i><i class="a" style="flex:${a.after}"></i></div>
        <p class="hint" style="margin:6px 0 0"><span class="dot b"></span> Before ${a.before} · <span class="dot d"></span> While acting ${a.during} · <span class="dot a"></span> Afterwards ${a.after} <span class="src">(last 30 days)</span></p>
        ${a14.pct != null ? `<p style="margin:10px 0 0"><b>${a14.pct}%</b> caught before acting in the last 14 days${p14.pct != null ? trend(a14.pct, p14.pct, false) + ` <span class="src">vs ${p14.pct}% before</span>` : ""}</p>` : ""}
        ${a.strong + a.wrong ? `<p class="hint" style="margin:6px 0 0">${a.strong} reaction${a.strong === 1 ? " was" : "s were"} too strong and ${a.wrong} the wrong emotion: good candidates for the trigger map below.</p>` : ""}`
      : `<p class="hint" style="margin:0">No data yet. Next time something sets you off, open <b>Reset</b>, go step by step, and answer the two replay questions.</p>`}
    </div>

    ${htEdit ? htFormHTML() : `
    <div class="card">
      <h2>Your hot triggers</h2>
      <p class="hint">Some situations set you off faster and harder than they would most people. Map the strongest few, prepare a calmer way to read each one in advance, and re-rate them every week. Most weaken with this kind of attention; a few only soften. Both count.</p>
      ${e.triggers.length ? `<ul class="hab-rows">${e.triggers.map(htRowHTML).join("")}</ul>` : ""}
      <button class="btn primary block" data-action="e:new" style="margin-top:10px">＋ Map a trigger</button>
    </div>`}

    ${qz ? quizHTML() : `
    <div class="card">
      <h2>Read the face</h2>
      <p class="hint">Seven expressions look much the same in every culture. Recognising them quickly, in others and in the mirror, sharpens both observation and self-awareness. Five questions, about a minute.</p>
      ${e.quiz.length ? `<p class="hint" style="margin:0 0 10px">Recent: ${e.quiz.slice(-7).map(x => `<b>${x.score}/${x.of}</b>`).join(" · ")}</p>` : ""}
      <button class="btn primary block" data-action="e:quiz">Start face drill</button>
    </div>`}

    ${fold("eFam", "The seven emotion families", `<ul class="emo-fams">${Object.values(EMO_FAMILIES).map(f => `<li>
      <b>${f.emoji} ${f.label}</b><small><b>Usual trigger:</b> ${esc(f.theme)}</small><small><b>What it's for:</b> ${esc(f.use)}</small>
      <small><b>First signs in you:</b> ${esc(f.body)}</small><small><b>Constructive move:</b> ${esc(f.move)}</small></li>`).join("")}</ul>`)}
    ${fold("eHow", "How emotions work (the ideas behind this lab)", `<ul class="steps">
      <li><b>Automatic appraisal:</b> emotions start before you're aware of them, which is why you can't simply decide not to feel.</li>
      <li><b>The refractory period:</b> for a while after an emotion starts, you only take in information that confirms it. Don't make decisions inside it; wait it out, then decide.</li>
      <li><b>Attentiveness:</b> the realistic goal is not to stop emotions but to notice them early enough to choose what you do.</li>
      <li><b>Triggers can be weakened:</b> knowing a trigger, its origin and a prepared reappraisal makes it fire less often and less hard.</li>
      <li><b>Every emotion has a use:</b> even anger. The aim is fit: the right emotion, at the right strength, shown in a way that helps.</li>
    </ul><p class="src">Paul Ekman (2003). Emotions Revealed. Ideas summarised in our own words.</p>`)}`;
}
function htRowHTML(t) {
  const f = EMO_FAMILIES[t.family] || EMO_FAMILIES.anger, now = htLatest(t), due = htDue(t);
  return `<li>
    <div class="hab-row-top"><b>${f.emoji} ${esc(t.text)}</b><span class="pchip">${t.strength}${now !== t.strength ? ` → ${now}` : ""}/10</span></div>
    ${t.reappraisal ? `<small>Calmer read: ${esc(t.reappraisal)}</small>` : ""}
    ${due ? `<div class="ht-rate"><small>A week has passed. How strong is it now? 1 = Barely, 10 = Overwhelming</small><div class="chips">${Array.from({ length: 10 }, (_, i) => `<button class="chip" data-action="e:rate" data-id="${t.id}" data-v="${i + 1}">${i + 1}</button>`).join("")}</div></div>` : ""}
    <div class="row hab-meta"><span class="src">${f.label}${t.ratings.length ? ` · re-rated ${t.ratings.length}×` : ""}${now < t.strength ? ` · <b>${t.strength - now} weaker</b>` : ""}</span><span style="flex:1"></span>
      <button class="linkbtn" data-action="e:edit" data-id="${t.id}">Edit</button>
      <button class="x" data-action="e:del" data-id="${t.id}" aria-label="Delete ${esc(t.text)}">×</button></div>
  </li>`;
}
function htFormHTML() {
  const t = htEdit, f = EMO_FAMILIES[t.family];
  return `<div class="card hab-form">
    <h2>${t.id ? "Edit trigger" : "Map a trigger"}</h2>
    <label class="field"><span>The situation</span><small>Be specific: who, what, when.</small>
      <input type="text" id="ht_text" value="${esc(t.text || "")}" placeholder="Someone ignores a deadline"></label>
    <p class="law">Which emotion does it set off?</p>
    <div class="chips">${Object.entries(EMO_FAMILIES).filter(([k]) => k !== "enjoyment" && k !== "surprise").map(([k, x]) => `<button class="chip ${t.family === k ? "selected" : ""}" data-action="e:fam" data-f="${k}">${x.emoji} ${x.label}</button>`).join("")}</div>
    ${f ? `<p class="hint" style="margin:8px 0 0">${esc(f.theme)}</p>` : ""}
    <p class="law">How strong is it right now? (1 = Barely, 10 = Overwhelming)</p>
    <div class="chips">${Array.from({ length: 10 }, (_, i) => `<button class="chip ${t.strength === i + 1 ? "selected" : ""}" data-action="e:str" data-v="${i + 1}">${i + 1}</button>`).join("")}</div>
    <label class="field" style="margin-top:12px"><span>Where might it come from? (optional)</span><small>An old experience, a family pattern, a value it touches.</small>
      <input type="text" id="ht_origin" value="${esc(t.origin || "")}" placeholder="Being let down at my first job"></label>
    <label class="field"><span>A calmer way to read it</span><small>Prepared now, while you're calm, so it's ready when it fires.</small>
      <input type="text" id="ht_reappraisal" value="${esc(t.reappraisal || "")}" placeholder="They're overloaded, not rude"></label>
    <div class="row"><button class="btn primary" data-action="e:save" style="flex:1">${t.id ? "Save changes" : "Add to my map"}</button><button class="btn" data-action="e:cancel">Cancel</button></div>
  </div>`;
}
function readHtForm() { if (htEdit) ["text", "origin", "reappraisal"].forEach(id => { const el = document.getElementById("ht_" + id); if (el) htEdit[id] = el.value.trim(); }); }

// ---------- face drill ----------
const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function newQuiz() {
  const qs = shuffle(EMO_FACES).slice(0, 5).map(q => ({ ...q, opts: shuffle([q.f, ...shuffle(Object.keys(EMO_FAMILIES).filter(k => k !== q.f)).slice(0, 3)]) }));
  return { qs, i: 0, score: 0, picked: null };
}
function quizHTML() {
  if (qz.i >= qz.qs.length) return `<div class="card">
    <h2>Face drill: ${qz.score}/${qz.qs.length}</h2>
    <p class="hint">${qz.score === qz.qs.length ? "Perfect. Now try it live: in your next conversation, watch for one of these for a split second." : "Each miss is useful: re-read the explanation, then look for that signal in people around you today."}</p>
    <div class="row"><button class="btn primary" data-action="e:quiz" style="flex:1">Go again</button><button class="btn" data-action="e:qdone">Done</button></div></div>`;
  const q = qz.qs[qz.i], p = qz.picked;
  return `<div class="card">
    <p class="src" style="margin:0">Question ${qz.i + 1} of ${qz.qs.length}</p>
    <h2 style="margin-top:4px">Which emotion?</h2>
    <p class="emo-face">“${esc(q.d)}”</p>
    <div class="emo-opts">${q.opts.map(o => `<button class="btn ${p ? (o === q.f ? "ok" : o === p ? "bad" : "") : ""}" data-action="e:pick" data-f="${o}" ${p ? "disabled" : ""}>${EMO_FAMILIES[o].emoji} ${EMO_FAMILIES[o].label}</button>`).join("")}</div>
    ${p ? `<p class="hint" style="margin:12px 0 10px">${p === q.f ? "✓ Right. " : "Not quite. "}${esc(q.why)}</p>
      <button class="btn primary block" data-action="e:next">${qz.i + 1 < qz.qs.length ? "Next" : "See score"}</button>` : ""}
  </div>`;
}

// ---------- actions ----------
view.addEventListener("click", ev => {
  const el = ev.target.closest("[data-action]"); if (!el) return;
  const a = el.dataset.action; if (!a.startsWith("e:")) return;
  const e = EM(), k = todayKey(), t = el.dataset.id && e.triggers.find(x => x.id === el.dataset.id);
  switch (a.slice(2)) {
    case "open": htEdit = null; qz = null; go("emotions"); break;
    case "replay": if (state.active) { const key = el.dataset.k; state.active[key] = state.active[key] === el.dataset.v ? null : el.dataset.v; save(); render(); } break;
    case "new": htEdit = { family: "anger" }; render(); break;
    case "edit": htEdit = { ...t }; render(); window.scrollTo(0, 0); break;
    case "fam": readHtForm(); htEdit.family = el.dataset.f; render(); break;
    case "str": readHtForm(); htEdit.strength = +el.dataset.v; render(); break;
    case "cancel": htEdit = null; render(); break;
    case "save": {
      readHtForm();
      if (!htEdit.text) { toast("Describe the situation first"); return; }
      if (!htEdit.strength) { toast("Rate how strong it is"); return; }
      if (htEdit.id) Object.assign(e.triggers.find(x => x.id === htEdit.id), htEdit);
      else e.triggers.push({ ...htEdit, id: uid(), created: k, ratings: [] });
      htEdit = null; save(); toast("Mapped. You'll be asked to re-rate it in a week."); render(); break;
    }
    case "rate": if (t) { t.ratings.push({ date: k, v: +el.dataset.v }); save(); toast(+el.dataset.v < t.strength ? "Weaker than when you started. That's the work paying off." : "Noted. Keep using the calmer read."); render(); } break;
    case "del": if (t && confirm(`Remove “${t.text}” from your map?`)) { e.triggers = e.triggers.filter(x => x !== t); save(); render(); } break;
    case "quiz": qz = newQuiz(); render(); break;
    case "pick": if (!qz.picked) { qz.picked = el.dataset.f; if (qz.picked === qz.qs[qz.i].f) qz.score++; render(); } break;
    case "next":
      qz.i++; qz.picked = null;
      if (qz.i >= qz.qs.length) { e.quiz.push({ date: k, score: qz.score, of: qz.qs.length }); if (e.quiz.length > 60) e.quiz.splice(0, e.quiz.length - 60); save(); }
      render(); break;
    case "qdone": qz = null; render(); break;
  }
});

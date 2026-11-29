"use strict";
// ---------- Influence Shield (Phase 9 of the psychology modules) ----------
// Translated into practice, not quoted: Cialdini, The Psychology of Persuasion. A few automatic shortcuts
// (return a favour, stay consistent, follow the crowd, say yes to people we like, defer to authority, want
// what's scarce) usually serve us well, and are exactly what pressure tactics exploit. Three tools:
//  1. Before I say yes: name the request, spot the pressures, and ask the one question that defuses each.
//     A week later the app asks whether you're glad, so you learn which pressures catch you.
//  2. Spot it: a one-tap log of techniques you notice in ads, sales and meetings, to train recognition.
//  3. Persuade with integrity: the same principles used honestly, for when you need to ask for something.
// Data lives in state.infl, on this device only.

const PRESSURES = {
  favour: { name: "A favour first", emoji: "🎁", tell: "They gave you something (a gift, a concession, a free sample) just before asking.",
    defuse: "Accept the gift as a gift. Would I say yes if they hadn't given me anything?" },
  consistent: { name: "Small yes, then bigger", emoji: "🪜", tell: "You agreed to something small, and now the ask has grown.",
    defuse: "Knowing what I know now, would I agree to this if I were starting fresh?" },
  crowd: { name: "Everyone's doing it", emoji: "👥", tell: "Popularity, reviews, “most people choose…”, a queue.",
    defuse: "Are those people like me, and do they know something I don't, or are they just following too?" },
  liking: { name: "I like them", emoji: "😊", tell: "Charm, compliments, things in common, a friend of a friend.",
    defuse: "Separate the person from the offer: would I want this from someone I didn't like?" },
  authority: { name: "An expert says so", emoji: "🎓", tell: "Titles, uniforms, confident tone, “doctors recommend”.",
    defuse: "Is this person a real expert on this specific thing, and do they gain from my yes?" },
  scarce: { name: "Only now, only few", emoji: "⏳", tell: "Deadlines, “last few”, “offer ends today”, competition for it.",
    defuse: "Why do I want it: to use it, or just not to miss it? Would I want it if there were plenty?" },
  unity: { name: "One of us", emoji: "🫂", tell: "“As family…”, “people like us…”, shared identity used to ask.",
    defuse: "Is the shared identity real and relevant here, or just being used to rush me?" },
};
const HONEST = [
  ["Give first, without strings", "Help people before you need anything. Genuine generosity builds goodwill; a gift used as a hook destroys it."],
  ["Ask for a small, real first step", "Then build on it, but only towards something you'd say aloud at the start."],
  ["Show what others honestly do", "Real examples from people like them, never invented numbers."],
  ["Find genuine common ground", "Mention what you truly share, and give sincere compliments only."],
  ["Show your credentials, and your limits", "Say what you know, and admit what you don't. That makes the rest believable."],
  ["Name real deadlines only", "If something truly is limited, say so. Never manufacture urgency."],
];

function IF() {
  if (!state.infl || typeof state.infl !== "object") state.infl = {};
  const s = state.infl;
  if (!Array.isArray(s.checks)) s.checks = [];
  if (!Array.isArray(s.spots)) s.spots = [];
  return s;
}
const checkDue = (c, k = todayKey()) => c.choice && c.choice !== "no" && !c.glad && diffDays(c.date, k) >= 7;
// Which pressures were present when you later regretted a yes.
function regretPressures() {
  const by = {};
  IF().checks.filter(c => c.glad === "no").forEach(c => c.pressures.forEach(p => { by[p] = (by[p] || 0) + 1; }));
  return Object.entries(by).sort((a, b) => b[1] - a[1]);
}

// ---------- Insights card ----------
function shieldInsightCard() {
  const s = IF(), k = todayKey(), from = addDays(k, -29), spots = s.spots.filter(x => x.date >= from).length;
  const paused = s.checks.filter(c => c.date >= from).length, due = s.checks.filter(c => checkDue(c, k)).length, rp = regretPressures()[0];
  return `<div class="card">
    <h2>Influence shield</h2>
    <p class="hint">Notice the pressure before you say yes.</p>
    <div class="stats">
      <div class="stat"><b>${paused}</b><span>Asks checked (30 days)</span></div>
      <div class="stat"><b>${spots}</b><span>Techniques spotted (30 days)</span></div>
      <div class="stat"><b>${rp ? PRESSURES[rp[0]].emoji : "–"}</b><span>${rp ? `Catches you most: ${esc(PRESSURES[rp[0]].name)}` : "Your weak spot (needs data)"}</span></div>
    </div>
    <button class="btn block ${due ? "primary" : ""}" data-action="i:open" style="margin-top:12px">${due ? `${due} follow-up${due === 1 ? "" : "s"} waiting` : "Open Influence shield"}</button>
  </div>`;
}

// ---------- screen ----------
let iDraft = null;
function renderShield() {
  const s = IF(), k = todayKey(), due = s.checks.filter(c => checkDue(c, k)), from = addDays(k, -29);
  const spotCount = Object.fromEntries(Object.keys(PRESSURES).map(p => [p, s.spots.filter(x => x.p === p && x.date >= from).length]));
  const todaySpots = s.spots.filter(x => x.date === k).length, rp = regretPressures();
  view.innerHTML = `
    <button class="btn" data-action="goto" data-tab="progress" style="margin-bottom:12px">‹ Insights</button>
    ${iDraft ? checkFormHTML() : `
    <div class="card">
      <h2>Before I say yes</h2>
      <p class="hint">Someone wants a yes: a purchase, a favour, a commitment, an extra task. Take one minute to see what's pushing you.</p>
      <button class="btn primary block" data-action="i:new">🛡 Check this request</button>
      ${rp.length ? `<p class="hint" style="margin:10px 0 0">The pressures behind yeses you later regretted: ${rp.slice(0, 3).map(([p, n]) => `<b>${PRESSURES[p].emoji} ${esc(PRESSURES[p].name)}</b> ×${n}`).join(" · ")}</p>` : ""}
    </div>`}

    ${due.length ? `<div class="card"><h2>A week later</h2><p class="hint">Are you glad about these choices?</p><ul class="hab-rows">${due.map(c => `<li>
      <div class="hab-row-top"><b>${esc(c.what)}</b><span class="src">${c.choice === "yes" ? "said yes" : "waited"} · ${fmtDate(c.date)}</span></div>
      <div class="chips" style="margin-top:6px"><button class="chip" data-action="i:glad" data-id="${c.id}" data-v="yes">Glad</button><button class="chip" data-action="i:glad" data-id="${c.id}" data-v="no">I regret it</button></div></li>`).join("")}</ul></div>` : ""}

    <div class="card">
      <h2>Spot it</h2>
      <p class="hint">Train your eye: each time you notice one of these in an ad, a sales pitch or a meeting, tap it. ${todaySpots ? `<b>${todaySpots}</b> spotted today.` : "Try to spot one today."}</p>
      <div class="lever-grid">${Object.entries(PRESSURES).map(([key, p]) => `<button class="lever" data-action="i:spot" data-p="${key}" title="${esc(p.tell)}"><span>${p.emoji}</span>${esc(p.name)}<small>${spotCount[key] ? spotCount[key] + " in 30 days" : "&nbsp;"}</small></button>`).join("")}</div>
    </div>

    ${fold("iSigns", "The seven pressures and how to defuse them", `<ul class="emo-fams">${Object.values(PRESSURES).map(p => `<li><b>${p.emoji} ${esc(p.name)}</b>
      <small><b>The tell:</b> ${esc(p.tell)}</small><small><b>Ask yourself:</b> ${esc(p.defuse)}</small></li>`).join("")}</ul>`)}
    ${fold("iHonest", "Persuade with integrity", `<p class="hint">The same principles work when you need something, used honestly. The test: would you be comfortable if they knew exactly what you were doing?</p>
      <ul class="steps">${HONEST.map(([t, d]) => `<li><b>${esc(t)}:</b> ${esc(d)}</li>`).join("")}</ul>
      <p class="src">Robert B. Cialdini. Influence: The Psychology of Persuasion. Ideas summarised in our own words.</p>`)}`;
}
function checkFormHTML() {
  const c = iDraft;
  return `<div class="card hab-form">
    <h2>Check this request</h2>
    <label class="field"><span>What are they asking for?</span><input type="text" id="i_what" value="${esc(c.what || "")}" placeholder="Upgrade to the annual plan today"></label>
    <p class="law">Which pressures do you notice?</p>
    <div class="chips">${Object.entries(PRESSURES).map(([key, p]) => `<button class="chip ${c.pressures.includes(key) ? "selected" : ""}" data-action="i:press" data-p="${key}">${p.emoji} ${esc(p.name)}</button>`).join("")}</div>
    ${c.pressures.length ? `<ul class="talk-tips" style="color:var(--ink)">${c.pressures.map(p => `<li><b>${esc(PRESSURES[p].name)}:</b> ${esc(PRESSURES[p].defuse)}</li>`).join("")}</ul>` : ""}
    <p class="law">With the pressure removed, do you still want it?</p>
    <div class="seg wrap">${[["yes", "Yes, on its merits"], ["wait", "Sleep on it"], ["no", "No"]].map(([v, l]) => `<button class="${c.choice === v ? "active" : ""}" data-action="i:choice" data-v="${v}">${l}</button>`).join("")}</div>
    ${c.choice === "wait" ? `<p class="hint" style="margin:8px 0 0">Say: “I'll let you know tomorrow.” A genuine offer survives a night's sleep.</p>` : c.choice === "no" ? `<p class="hint" style="margin:8px 0 0">Say it kindly and briefly: “Thanks, but it's not right for me.” No reasons needed.</p>` : ""}
    <div class="row" style="margin-top:12px">${c.choice ? `<button class="btn primary" data-action="i:save" style="flex:1">Save</button>` : ""}<button class="btn" data-action="i:cancel">Cancel</button></div>
  </div>`;
}

// ---------- actions ----------
view.addEventListener("click", ev => {
  const el = ev.target.closest("[data-action]"); if (!el) return;
  const a = el.dataset.action; if (!a.startsWith("i:")) return;
  const s = IF(), k = todayKey();
  const readWhat = () => { const w = document.getElementById("i_what"); if (w && iDraft) iDraft.what = w.value.trim(); };
  switch (a.slice(2)) {
    case "open": go("shield"); break;
    case "new": iDraft = { what: "", pressures: [], choice: null }; render(); break;
    case "press": { readWhat(); const p = el.dataset.p, i = iDraft.pressures.indexOf(p); if (i >= 0) iDraft.pressures.splice(i, 1); else iDraft.pressures.push(p); render(); break; }
    case "choice": readWhat(); iDraft.choice = el.dataset.v; render(); break;
    case "cancel": iDraft = null; render(); break;
    case "save": {
      readWhat(); if (!iDraft.what) { toast("Say what they're asking for"); return; }
      s.checks.push({ id: uid(), date: k, what: iDraft.what, pressures: iDraft.pressures, choice: iDraft.choice, glad: null });
      iDraft.pressures.forEach(p => s.spots.push({ date: k, p }));
      toast(iDraft.choice === "no" ? "A clear no. Well held." : iDraft.choice === "wait" ? "Good. Decide tomorrow, calmly." : "Saved. You'll be asked in a week if you're glad.");
      iDraft = null; save(); render(); break;
    }
    case "glad": { const c = s.checks.find(x => x.id === el.dataset.id); if (c) { c.glad = el.dataset.v; save(); render(); } break; }
    case "spot": s.spots.push({ date: k, p: el.dataset.p }); save(); toast(`${PRESSURES[el.dataset.p].emoji} Spotted`); render(); break;
  }
});

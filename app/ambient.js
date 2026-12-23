"use strict";
// ---------- Global ambient soundscape ----------
// A quiet background atmosphere that keeps playing across every tab. Everything is synthesised with
// Web Audio, except Om Chant, which plays the user's own recording. It shares the app's audio context (Snd, in sadhana.js) but has its own
// volume, so it sits under the mala, breath and meditation sounds instead of competing with them.

const AMB_KEY = "neurolens.ambient";
const AMB = {
  off: { name: "Off", short: "Ambient", icon: "🔇", desc: "Pure silence" },
  tanpura: { name: "Om Chant", short: "Om", icon: "ॐ", desc: "From your music library — tap to add a recording" },
  bowls: { name: "Monastery Bowls & Chimes", short: "Bowls", icon: "🔔", desc: "Low hum, slow singing-bowl swells, distant chimes" },
  rain: { name: "Gentle Mountain Rain", short: "Rain", icon: "🌧", desc: "Soft, steady rain with the harsh highs filtered out" },
  forest: { name: "Forest Wind & Stream", short: "Forest", icon: "🌿", desc: "Wind in the trees, flowing water, the odd bird" },
};
let amb = { mode: "off", vol: 35, muted: false };
try { Object.assign(amb, JSON.parse(localStorage.getItem(AMB_KEY) || "{}")); } catch (e) { /* bad JSON */ }
if (!AMB[amb.mode]) amb.mode = "off";
amb.vol = Math.min(100, Math.max(5, +amb.vol || 35));
let ambScene = null, ambMaster = null, ambBufs = null, ambWaiting = false;

function ambSave() { localStorage.setItem(AMB_KEY, JSON.stringify(amb)); }
function ambLevel() { return amb.muted || amb.mode === "off" ? 0 : Math.pow(amb.vol / 100, 1.6) * 0.9; }

// Noise beds, made once: white, pink and brown (8 s loops).
function ambNoise(c) {
  if (ambBufs) return ambBufs;
  const n = c.sampleRate * 8, mk = () => c.createBuffer(1, n, c.sampleRate);
  const w = mk(), p = mk(), br = mk(), wd = w.getChannelData(0), pd = p.getChannelData(0), bd = br.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
  for (let i = 0; i < n; i++) {
    const x = Math.random() * 2 - 1;
    wd[i] = x;
    b0 = 0.99886 * b0 + x * 0.0555179; b1 = 0.99332 * b1 + x * 0.0750759; b2 = 0.969 * b2 + x * 0.153852;
    b3 = 0.8665 * b3 + x * 0.3104856; b4 = 0.55 * b4 + x * 0.5329522; b5 = -0.7616 * b5 - x * 0.016898;
    pd[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + x * 0.5362) * 0.11; b6 = x * 0.115926;
    last = (last + 0.02 * x) / 1.02; bd[i] = last * 3.5;
  }
  // Smooth the loop seam.
  [wd, pd, bd].forEach(d => { for (let i = 0; i < 2000; i++) { const k = i / 2000; d[i] = d[i] * k + d[n - 2000 + i] * (1 - k); } });
  return (ambBufs = { white: w, pink: p, brown: br });
}

// Small helpers for building a scene. Every node/timer is recorded so the scene can be torn down.
function ambKit(c, bus) {
  const S = { nodes: [], timers: [], bus };
  S.osc = (f, type = "sine") => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.start(); S.nodes.push(o); return o; };
  S.gain = (v, to) => { const g = c.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  S.filt = (type, f, q = 0.7, to) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (to) b.connect(to); return b; };
  S.noise = (kind) => { const s = c.createBufferSource(); s.buffer = ambNoise(c)[kind]; s.loop = true; s.loopStart = Math.random() * 4; s.start(0, Math.random() * 6); S.nodes.push(s); return s; };
  S.lfo = (rate, depth, param) => { const o = S.osc(rate), g = S.gain(depth); o.connect(g); g.connect(param); return o; };
  S.pan = (v, to) => { if (!c.createStereoPanner) return to; const p = c.createStereoPanner(); p.pan.value = v; p.connect(to); return p; };
  // A repeating event at a random interval (ms); runs until the scene stops.
  S.every = (min, max, fn) => { const tick = () => { if (S.dead) return; fn(); S.timers.push(setTimeout(tick, min + Math.random() * (max - min))); }; S.timers.push(setTimeout(tick, 400 + Math.random() * min)); };
  return S;
}

const SCENES = {
  // Low monastery hum, slow singing-bowl swells and an occasional wind chime.
  bowls(c, bus) {
    const S = ambKit(c, bus);
    const hum = S.gain(0.95, S.filt("lowpass", 600, 0.5, bus));
    [[98, 0.14], [147, 0.05], [196, 0.04]].forEach(([f, l]) => [0, 0.003].forEach(dt => { const o = S.osc(f * (1 + dt)); o.connect(S.gain(l * 0.5, hum)); }));
    S.lfo(0.05, 0.12, hum.gain);
    const bowl = () => {
      const t = c.currentTime + 0.05, f0 = [174.6, 196, 220, 261.6][Math.floor(Math.random() * 4)], out = S.pan(Math.random() * 0.8 - 0.4, bus);
      [[1, 1, 11], [2.76, 0.45, 8], [5.4, 0.2, 5], [8.9, 0.08, 3]].forEach(([r, l, D]) => [0, 0.004].forEach(dt => {
        const o = c.createOscillator(), g = c.createGain();
        o.frequency.value = f0 * r * (1 + dt);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.085 * l, t + 0.9); g.gain.exponentialRampToValueAtTime(0.0001, t + D);
        o.connect(g); g.connect(out); o.start(t); o.stop(t + D + 0.1);
      }));
    };
    const chime = () => {
      const notes = [1046.5, 1174.7, 1318.5, 1568, 1760], k = 2 + Math.floor(Math.random() * 3), out = S.pan(Math.random() * 1.2 - 0.6, bus);
      for (let i = 0; i < k; i++) {
        const t = c.currentTime + 0.05 + i * (0.25 + Math.random() * 0.6), f = notes[Math.floor(Math.random() * notes.length)];
        [[1, 1], [2.4, 0.3]].forEach(([r, l]) => {
          const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * r;
          g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.018 * l, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 4);
          o.connect(g); g.connect(out); o.start(t); o.stop(t + 4.1);
        });
      }
    };
    S.every(8000, 14000, bowl);
    S.every(14000, 26000, chime);
    return S;
  },

  // Steady filtered rain, a soft low body underneath and scattered drops.
  rain(c, bus) {
    const S = ambKit(c, bus);
    const wash = S.gain(0.5, S.filt("lowpass", 2600, 0.5, bus));
    S.noise("pink").connect(S.filt("highpass", 280, 0.5, wash));
    S.lfo(0.045, 0.08, wash.gain);
    const body = S.gain(0.35, S.filt("lowpass", 420, 0.5, bus));
    S.noise("brown").connect(body);
    const dropBuf = c.createBuffer(1, Math.floor(c.sampleRate * 0.03), c.sampleRate), dd = dropBuf.getChannelData(0);
    for (let i = 0; i < dd.length; i++) dd[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / dd.length, 4);
    S.every(450, 650, () => {
      for (let i = 0; i < 7; i++) {
        const t = c.currentTime + Math.random() * 0.5, s = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain();
        s.buffer = dropBuf; bp.type = "bandpass"; bp.frequency.value = 1200 + Math.random() * 2600; bp.Q.value = 2.5;
        g.gain.value = 0.015 + Math.random() * 0.05;
        s.connect(bp); bp.connect(g); g.connect(S.pan(Math.random() * 1.6 - 0.8, bus)); s.start(t);
      }
    });
    return S;
  },

  // Wind moving through trees, a burbling stream and a distant bird now and then.
  forest(c, bus) {
    const S = ambKit(c, bus);
    const windBp = S.filt("bandpass", 420, 0.6), wind = S.gain(0.4, bus);
    windBp.connect(wind); S.noise("brown").connect(windBp);
    S.lfo(0.035, 220, windBp.frequency); S.lfo(0.06, 0.18, wind.gain);
    const streamBp = S.filt("bandpass", 900, 1.1), stream = S.gain(0.3, S.filt("lowpass", 2600, 0.5, bus));
    streamBp.connect(stream); S.noise("white").connect(streamBp);
    const sparkleBp = S.filt("bandpass", 2300, 2.2), sparkle = S.gain(0.05, bus);
    sparkleBp.connect(sparkle); S.noise("white").connect(sparkleBp);
    S.every(110, 180, () => { // the gurgle: the stream's resonance wanders quickly
      const t = c.currentTime;
      streamBp.frequency.setTargetAtTime(600 + Math.random() * 1000, t, 0.06);
      sparkleBp.frequency.setTargetAtTime(1800 + Math.random() * 1400, t, 0.05);
    });
    S.every(15000, 32000, () => {
      const out = S.pan(Math.random() * 1.6 - 0.8, bus), n = 2 + Math.floor(Math.random() * 3), base = 2800 + Math.random() * 900;
      for (let i = 0; i < n; i++) {
        const t = c.currentTime + 0.05 + i * 0.22, o = c.createOscillator(), g = c.createGain();
        o.frequency.setValueAtTime(base, t); o.frequency.exponentialRampToValueAtTime(base * 1.35, t + 0.06); o.frequency.exponentialRampToValueAtTime(base * 1.05, t + 0.13);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.012, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
        o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.2);
      }
    });
    return S;
  },
};

// ---------- My music: the user's own tracks (kept only in this browser, never uploaded) ----------
// "Om Chant" plays a track from the app's music library; there is no built-in Om. Tracks are added
// from the Library tab or the Ambient panel and live in this device's IndexedDB, never on a server.
let ambTracks = [], ambOwnOm = null; // ambOwnOm: the track Om Chant plays
const AMB_DB = {
  open() { return new Promise((res, rej) => { const r = indexedDB.open("neurolens-media", 1); r.onupgradeneeded = () => r.result.createObjectStore("files"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
  async get(k) { const db = await this.open(); return new Promise(res => { const q = db.transaction("files").objectStore("files").get(k); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); }); },
  async set(k, v) { const db = await this.open(); return new Promise((res, rej) => { const tx = db.transaction("files", "readwrite"), st = tx.objectStore("files"); if (v == null) st.delete(k); else st.put(v, k); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); },
  async all(prefix) { const db = await this.open(); return new Promise(res => { const out = [], q = db.transaction("files").objectStore("files").openCursor(IDBKeyRange.bound(prefix, prefix + "￿"));
    q.onsuccess = () => { const c = q.result; if (c) { out.push(c.value); c.continue(); } else res(out); }; q.onerror = () => res(out); }); },
};
function ambSync() { ambOwnOm = ambTracks.find(t => t.id === amb.track) || ambTracks[0] || null; }
async function ambLoadTracks() {
  const old = await AMB_DB.get("om"); // a recording saved by the earlier single-file version
  if (old && old.blob) {
    const id = "t" + Date.now().toString(36);
    await AMB_DB.set("trk:" + id, { id, name: old.name, blob: old.blob, added: Date.now() }); await AMB_DB.set("om", null);
    amb.track = id; ambSave();
  }
  ambTracks = (await AMB_DB.all("trk:")).sort((x, y) => x.added - y.added);
  ambSync();
}
if (window.indexedDB) ambLoadTracks().then(() => {
  if (amb.mode === "tanpura" && ambOwnOm && Snd.ctx && Snd.ctx.state === "running") ambRestart();
  ambPaint();
}).catch(() => {});
function ambRestart() { if (ambScene) { ambStopScene(ambScene); ambScene = null; } ambApply(); }
function ownOmScene(c, bus) {
  const tr = ambOwnOm, S = ambKit(c, bus), url = URL.createObjectURL(tr.blob), a = new Audio(), posKey = "neurolens.pos." + tr.id;
  a.src = url; a.loop = true; a.preload = "auto"; a.setAttribute("playsinline", "");
  const src = c.createMediaElementSource(a);
  src.connect(S.gain(0.35, bus)); // recordings are mastered loud: trim to sit with the other soundscapes
  const pos = +localStorage.getItem(posKey) || 0; // carry on where it left off
  a.addEventListener("loadedmetadata", () => { if (pos && pos < a.duration - 10) a.currentTime = pos; }, { once: true });
  a.play().catch(() => {});
  S.timers.push(setInterval(() => { if (!a.paused) localStorage.setItem(posKey, Math.floor(a.currentTime)); }, 5000));
  S.nodes.push({ stop() { a.pause(); src.disconnect(); a.removeAttribute("src"); a.load(); URL.revokeObjectURL(url); } });
  S.audio = a; S.track = tr.id;
  return S;
}
// Add one or more audio files to the library. play: start the first one as Om Chant.
function ambAdd(play) {
  let f = document.getElementById("ambFile");
  if (!f) {
    f = document.createElement("input"); f.type = "file"; f.accept = "audio/*"; f.multiple = true; f.id = "ambFile"; f.hidden = true;
    f.addEventListener("change", async () => {
      const files = [...(f.files || [])], start = f.dataset.play === "1"; f.value = ""; if (!files.length) return;
      let first = null;
      try {
        for (const file of files) {
          const t = { id: "t" + uid(), name: file.name, blob: file, added: Date.now() };
          await AMB_DB.set("trk:" + t.id, t); ambTracks.push(t); first = first || t;
        }
      } catch (e) { toast("Couldn't save that file on this device (storage full?)"); }
      if (!first) return;
      toast(`${files.length === 1 ? `“${first.name}”` : files.length + " tracks"} added to your music`);
      if (start) ambSelect(first.id); else { ambSync(); ambPaint(); }
    });
    document.body.appendChild(f);
  }
  f.dataset.play = play ? "1" : "";
  f.click();
}
function ambSelect(id) {
  amb.track = id; amb.mode = "tanpura"; amb.muted = false; ambSave(); ambSync();
  Snd.unlock(); ambRestart();
}
async function ambDelete(id) {
  const t = ambTracks.find(x => x.id === id); if (!t) return;
  if (!confirm(`Remove “${t.name}” from your music on this device?`)) return;
  await AMB_DB.set("trk:" + id, null).catch(() => {});
  ambTracks = ambTracks.filter(x => x.id !== id); localStorage.removeItem("neurolens.pos." + id);
  const wasPlaying = ambScene && ambScene.track === id;
  ambSync();
  if (wasPlaying) { if (!ambOwnOm) { amb.mode = "off"; ambSave(); } ambRestart(); } else ambPaint();
}
// The "My music" card on the Library tab.
function musicLibHTML() {
  const playing = amb.mode === "tanpura" && ambScene && ambScene.track;
  return `<div class="card" id="musicLib">
    <h2>🎵 My music</h2>
    <p class="hint">Add your own recordings: an Om chant, bowls, music. They're saved on this device only, never uploaded, and play as the <b>Om Chant</b> ambient sound.</p>
    ${ambTracks.length ? `<ul class="list music">${ambTracks.map(t => { const on = playing === t.id; return `<li class="${on ? "on" : ""}">
      <span>${on ? "🔊" : "♪"} ${esc(t.name)} <span class="src">· ${(t.blob.size / 1048576).toFixed(1)} MB</span></span>
      <span class="row nowrap"><button class="btn sm" data-amb="${on ? "stoptrack" : "track"}" data-id="${t.id}">${on ? "Stop" : "Play"}</button>
      <button class="x" data-amb="deltrack" data-id="${t.id}" aria-label="Remove ${esc(t.name)}">×</button></span></li>`; }).join("")}</ul>`
      : `<p class="hint" style="margin:0 0 10px">No music yet.</p>`}
    <button class="btn block" data-amb="add">＋ Add music</button>
  </div>`;
}

function ambStopScene(S, fade = 1.2) {
  if (!S) return;
  S.dead = true; S.timers.forEach(clearTimeout);
  const c = Snd.ctx, t = c.currentTime;
  S.bus.gain.cancelScheduledValues(t); S.bus.gain.setTargetAtTime(0, t, fade / 4);
  setTimeout(() => { S.nodes.forEach(n => { try { n.stop(); } catch (e) { /* stopped */ } }); S.bus.disconnect(); }, fade * 1000 + 300);
}

// Start or switch the scene and set the level. Needs a user gesture the first time (browser autoplay rules).
function ambApply() {
  if (amb.mode === "off" || (amb.mode === "tanpura" && !ambOwnOm)) { ambStopScene(ambScene); ambScene = null; ambPaint(); return; }
  const c = Snd.unlock(); if (!c) return;
  if (c.state !== "running") { ambWaiting = true; ambPaint(); return; }
  ambWaiting = false;
  if (!ambMaster) { ambMaster = c.createGain(); ambMaster.gain.value = 0; ambMaster.connect(c.destination); }
  ambMaster.gain.setTargetAtTime(ambLevel(), c.currentTime, 0.08);
  if (!ambScene || ambScene.mode !== amb.mode) {
    ambStopScene(ambScene);
    const bus = c.createGain(); bus.gain.value = 0; bus.connect(ambMaster);
    ambScene = (amb.mode === "tanpura" ? ownOmScene : SCENES[amb.mode])(c, bus); ambScene.mode = amb.mode;
    bus.gain.setTargetAtTime(1, c.currentTime, 0.6); // ~2 s fade in
  }
  ambPaint();
}
// Browsers only allow audio after a tap: resume a saved soundscape on the first one.
["pointerdown", "keydown"].forEach(ev => document.addEventListener(ev, () => {
  if (amb.mode !== "off" && !ambScene && (amb.mode !== "tanpura" || ambOwnOm)) { const c = Snd.unlock(); if (c) c.resume().then(ambApply); }
}, true));

// ---------- header control + panel ----------
const AMB_ICON = {
  wave: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h2M7 8v8M11 5v14M15 9v6M19 11v2"/></svg>',
  on: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
  off: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>',
};
function ambBtnHTML() {
  const on = amb.mode !== "off";
  return `<span class="amb-wrap">
    <button class="amb-btn ${on ? "on" : ""} ${on && (amb.muted || ambWaiting || (amb.mode === "tanpura" && !ambOwnOm)) ? "dim" : ""}" data-amb="open" aria-label="Ambient sound: ${esc(AMB[amb.mode].name)}">${AMB_ICON.wave}<span>${on ? AMB[amb.mode].short : "Ambient"}</span></button>
    ${on ? `<button class="amb-mute" data-amb="mute" aria-label="${amb.muted ? "Unmute" : "Mute"} ambient sound">${amb.muted ? AMB_ICON.off : AMB_ICON.on}</button>` : ""}
  </span>`;
}
function ambPanelHTML() {
  return `<div class="amb-scrim" data-amb="close"></div>
  <div class="amb-panel" role="dialog" aria-modal="true" aria-label="Ambient sound">
    <div class="amb-h"><b>Ambient sound</b><button data-amb="close" aria-label="Close">✕</button></div>
    ${Object.entries(AMB).map(([k, x]) => `<button class="amb-opt ${amb.mode === k ? "sel" : ""}" data-amb="mode" data-m="${k}">
      <i>${x.icon}</i><span><b>${x.name}</b><small>${k === "tanpura" && ambOwnOm ? `From your music: ${esc(ambOwnOm.name)}` : x.desc}</small></span>${amb.mode === k ? "<em>✓</em>" : ""}</button>
      ${k === "tanpura" && (amb.mode === "tanpura" || ambTracks.length) ? `<div class="amb-own">
        ${ambTracks.map(t => `<button class="amb-trk ${ambOwnOm && t.id === ambOwnOm.id ? "sel" : ""}" data-amb="track" data-id="${t.id}">${ambOwnOm && t.id === ambOwnOm.id ? "▶" : "♪"} ${esc(t.name)}</button>`).join("")}
        <div class="amb-own-row"><button data-amb="add" data-play="1">＋ Add music…</button><button data-amb="lib">Music library</button></div>
        <small>Your tracks stay on this device and are never uploaded.</small></div>` : ""}`).join("")}
    <label class="amb-vol"><span>Volume</span><input type="range" id="ambVol" min="5" max="100" step="5" value="${amb.vol}" aria-label="Ambient volume"><b id="ambVolLbl">${amb.vol}%</b></label>
    ${amb.mode !== "off" ? `<button class="amb-silence ${amb.muted ? "" : "go"}" data-amb="mute">${amb.muted ? `${AMB_ICON.on} Unmute` : `${AMB_ICON.off} Silence now`}</button>` : ""}
    ${ambWaiting ? `<p class="amb-note">Tap anywhere to start the sound (browsers need a tap first).</p>` : ""}
    <p class="amb-note">Plays softly under the mala, breath and meditation sounds and keeps going as you move between tabs.</p>
  </div>`;
}
function ambPaint() {
  document.querySelectorAll(".amb-wrap").forEach(w => { w.outerHTML = ambBtnHTML(); });
  const slot = document.getElementById("ambSlot"); if (slot && !slot.firstElementChild) slot.innerHTML = ambBtnHTML();
  const p = document.getElementById("ambPop"); if (p) p.innerHTML = ambPanelHTML();
  const m = document.getElementById("musicLib"); if (m) m.outerHTML = musicLibHTML();
}
function ambOpen() {
  let p = document.getElementById("ambPop");
  if (!p) { p = document.createElement("div"); p.id = "ambPop"; document.body.appendChild(p); }
  p.innerHTML = ambPanelHTML(); setInert(true);
  p.querySelector(".amb-h button").focus({ preventScroll: true });
}
function ambClose() {
  const p = document.getElementById("ambPop"); if (!p) return;
  p.remove(); setInert(false);
  const b = document.querySelector(".amb-btn"); if (b) b.focus({ preventScroll: true }); // the button is redrawn while the panel is open
}

document.addEventListener("click", e => {
  const el = e.target.closest("[data-amb]"); if (!el) return;
  e.stopPropagation();
  switch (el.dataset.amb) {
    case "open": ambOpen(); break;
    case "add": ambAdd(el.dataset.play === "1"); break;
    case "track": ambSelect(el.dataset.id); break;
    case "stoptrack": amb.mode = "off"; ambSave(); ambApply(); break;
    case "deltrack": ambDelete(el.dataset.id); break;
    case "lib": ambClose(); go("library"); { const m = document.getElementById("musicLib"); if (m) m.scrollIntoView({ block: "start" }); } break;
    case "close": ambClose(); break;
    case "mute": amb.muted = !amb.muted; ambSave(); Snd.unlock(); ambApply(); break;
    case "mode":
      if (el.dataset.m === "tanpura" && !ambOwnOm) { ambAdd(true); break; }
      amb.mode = el.dataset.m; amb.muted = false; ambSave(); ambApply(); break;
  }
}, true);
document.addEventListener("input", e => {
  if (e.target.id !== "ambVol") return;
  amb.vol = +e.target.value; ambSave();
  const l = document.getElementById("ambVolLbl"); if (l) l.textContent = amb.vol + "%";
  if (ambMaster && Snd.ctx) ambMaster.gain.setTargetAtTime(ambLevel(), Snd.ctx.currentTime, 0.05);
});
document.addEventListener("keydown", e => { if (e.key === "Escape" && document.getElementById("ambPop")) ambClose(); });

ambPaint();

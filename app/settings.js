"use strict";
// ---------- Settings drawer (gear button in the header) ----------
// Daily reminders, your data, install and storage protection. Its buttons use the same
// data-action handlers as the main view (see onAppClick / onAppChange in app.js).

let drawerBack = null;
const drawerOpen = () => !!$("#drawer");

function drawerPaint() {
  const b = $("#drawerBody"); if (!b) return;
  b.innerHTML = `${remindersCard()}${dataCard()}${disclaimer()}`;
}
function drawerShow() {
  if (drawerOpen()) return;
  drawerBack = document.activeElement;
  const el = document.createElement("div"); el.id = "drawer";
  el.innerHTML = `<div class="dr-scrim" data-dr="close"></div>
    <aside class="dr-panel" role="dialog" aria-modal="true" aria-labelledby="drTitle">
      <div class="dr-h"><h2 id="drTitle">Settings</h2><button class="icon-btn" data-dr="close" aria-label="Close settings">✕</button></div>
      <div id="drawerBody"></div>
    </aside>`;
  document.body.appendChild(el);
  setInert(true);
  el.addEventListener("click", e => { if (e.target.closest("[data-dr=close]")) drawerClose(); else onAppClick(e); });
  el.addEventListener("change", onAppChange);
  drawerPaint();
  el.querySelector(".icon-btn").focus();
}
function drawerClose() {
  const el = $("#drawer"); if (!el) return;
  el.remove(); setInert(false);
  if (drawerBack && drawerBack.isConnected) drawerBack.focus();
}
$("#settingsBtn").addEventListener("click", drawerShow);
document.addEventListener("keydown", e => { if (e.key === "Escape" && drawerOpen()) drawerClose(); });

function remindersCard() {
  const r = state.reminders;
  return `<div class="card">
    <h2>Daily reminders</h2>
    <p class="hint">Adds a morning and a night reminder to your calendar for 6 months.</p>
    <div class="row">
      <label class="field" style="flex:1"><span>Morning</span><input type="time" id="remMorning" value="${esc(r.morning)}"></label>
      <label class="field" style="flex:1"><span>Night</span><input type="time" id="remNight" value="${esc(r.night)}"></label>
    </div>
    <button class="btn block" data-action="reminders">Download calendar file (.ics)</button>
  </div>`;
}
function dataCard() {
  return `<div class="card">
    <h2>Your data</h2>
    <p class="hint">Stored only in this browser, on this device. Export regularly as a backup.</p>
    <div class="row">
      <button class="btn" data-action="export">Export backup</button>
      <label class="btn file-btn">Import backup<input type="file" id="importFile" accept="application/json,.json"></label>
    </div>
    ${pwaHTML()}
    ${state.startDate ? `<label class="field" style="margin-top:14px"><span>Programme start date</span>
      <input type="date" id="startDate" value="${state.startDate}" max="${todayKey()}"></label>` : ""}
    <button class="btn" data-action="reset" style="margin-top:8px;color:var(--warn)">Erase all data</button>
  </div>`;
}

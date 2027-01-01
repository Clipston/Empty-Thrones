// The cards, all of them, and the rules in as few words as they fit.
import ET from "../../js/engine.js";
import { cardEl, emblem, inspect, statIcon } from "./cards.js";

const { INFO, COPIES, FACTIONS } = ET, MOVES = ["Strike", "Shield", "Gather"];
const rich = s => s.replace(/\{g\}/g, `<i aria-label="gold">${statIcon("gold")}</i>`);
const el = html => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const order = (a, b) => !!INFO[b].start - !!INFO[a].start || INFO[a].throne - INFO[b].throne || MOVES.indexOf(INFO[a].move) - MOVES.indexOf(INFO[b].move);
function shelves(app) {
  const d = el(`<div class="v-shelves"></div>`);
  for (const f of FACTIONS) {
    const s = el(`<section class="v-shelf" aria-label="${f}"><h2>${emblem(f.toLowerCase())}${f}</h2><div class="v-cards"></div></section>`);
    for (const n of Object.keys(INFO).filter(c => INFO[c].fac === f).sort(order)) { const b = cardEl(n, { button: true, caption: true }), k = COPIES[n]; b.removeAttribute("aria-pressed"); b.onclick = () => { app.audio.play("page"); inspect(n, app); }; const w = el(`<div class="v-card"></div>`); w.append(b); if (!INFO[n].start && k > 1) w.append(el(`<span>×${k}</span>`)); s.lastElementChild.append(w); }
    d.append(s);
  }
  return d;
}
function rules() {
  const d = el(`<div class="v-rules"><p class="v-goal">Be the last lord standing, or play a Throne and meet its goal.</p><div class="v-row"></div>
    <ol><li><b>Play</b> <span>${rich("One card, or several of one faction. Everyone turns theirs over at once.")}</span></li><li><b>Pay</b> <span>${rich("The price in the card’s corner. Can’t pay for any card? Your hand is lost, and the round with it.")}</span></li><li><b>Buy</b> <span>${rich(`One card for ${ET.BUY} {g}, or don’t.`)}</span></li><li><b>Draw</b> <span>${rich(`Back up to ${ET.HAND} cards.`)}</span></li></ol>
    <p>${rich("Two winners at once: most {g} takes it.")}</p></div>`);
  d.querySelector(".v-row").append(...["The Conqueror's Throne", "The Castle Throne", "The Chest Throne"].map(n => cardEl(n, { caption: true }))); return d;
}
export const openRules = app => { app.audio.play("page"); const d = el(`<div class="v-rulebox"></div>`); d.append(rules(), el(`<button type="button" class="btn" data-close="ok" autofocus>Close</button>`)); return app.modal(d, { cls: "sheet v-rulesheet" }); };
export const screens = {
  codex(root, app, params = {}) {
    app.scene.set("quiet"); let tab = params.tab === "rules" ? "rules" : "cards";
    const d = el(`<div class="v-codex"><header><button type="button" class="mn-round" data-do="back" aria-label="Back"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div class="v-tabs" role="tablist"><button type="button" role="tab" data-tab="cards">Cards</button><button type="button" role="tab" data-tab="rules">Rules</button></div></header><div class="v-page"></div></div>`);
    const draw = () => { for (const b of d.querySelectorAll("[data-tab]")) b.setAttribute("aria-selected", b.dataset.tab === tab); d.querySelector(".v-page").replaceChildren(tab === "rules" ? rules() : shelves(app)); d.querySelector(".v-page").scrollTop = 0; };
    d.onclick = e => { const b = e.target.closest("[data-tab],[data-do]"); if (!b) return; app.audio.play("page"); if (b.dataset.do) return app.go(params.back || "title"); tab = b.dataset.tab; draw(); };
    const key = e => { if (e.key === "Escape" && !document.querySelector("#modal")) app.go(params.back || "title"); }; addEventListener("keydown", key); root.append(d); draw(); return () => removeEventListener("keydown", key);
  },
};

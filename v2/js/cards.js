// The cards of the new versions: the printed design (frame, leather, round emblems, parchment) with the name and every effect on the card,
// large enough to read in the hand. Faces are live text over v2/img (made by tools/cards-v2.py). Nothing about a card is said elsewhere.
import ET from "../../js/engine.js";
import { cardLabel, cardText, moveIcon, facIcon, statIcon, FAN } from "../../js/cards.js";
export { cardLabel, cardText, moveIcon, facIcon, statIcon, FAN };

const { INFO } = ET, IMG = new URL("../img/", import.meta.url).href;
export const RATIO = 669 / 440;
export const img = n => `${IMG}${n}.webp`;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const still = () => document.documentElement.classList.contains("still") || matchMedia("(prefers-reduced-motion:reduce)").matches;
export const emblem = (n, cls = "") => `<img class="em ${cls}" src="${img(n)}" alt="" draggable="false">`;
export const ICON = { h: `<i class="kh">${statIcon("heart")}</i>`, g: `<i class="kg">${statIcon("gold")}</i>`, S: emblem("move-strike"), D: emblem("move-shield"), G: emblem("move-gather") };

// What each card does, as printed here. {h} heart, {g} gold, {S} Strike, {D} Shield, {G} Gather. tests/v2.test.mjs plays every line against the engine.
const HIT = "Others lose 1 {h}", BLOCK = "Blocks every {S}", TAKE = "Gain 2 {g}";
export const FACE = {
  "Strike": [HIT], "Shield": [BLOCK], "Gather": [TAKE],
  "Assassin": [HIT, "{D} can’t block it", TAKE],
  "Battle Standard": [BLOCK, "Your {S} hit for 1 more {h}"],
  "Plunder": [TAKE, "With {S}: 1 more {g}"],
  "The Conqueror's Throne": [TAKE, "!Deal one lord 2 damage"],
  "Levy": [HIT, "With another card: 2 {g}"],
  "The Castle Throne": [HIT, "!End 3 {h} ahead of everyone"],
  "Infirmary": [BLOCK, "Gain 2 {h}"],
  "Harvest": [TAKE, "With {S} or another {G}: 1 {h}"],
  "Hired Blades": ["With another {S}: others lose 10 {h}", "Alone: nothing"],
  "Toll Gate": [BLOCK, "Gain 3 {g}", "Discard a card"],
  "The Chest Throne": [BLOCK, "!End with 15 {g}"],
  "War Loan": [TAKE, "With another {G}: 3 more {g}"],
};
export const rich = t => esc(t).replace(/(\S+) \{([hg])\}/g, `<span class="nb">$1 {$2}</span>`).replace(/\{([SDG])\}:/g, `<span class="nb">{$1}:</span>`).replace(/\{(\w)\}/g, (m, k) => ICON[k] || m);
const shortName = n => n.replace(/^The /, "");
const line = t => t[0] === "!" ? `<p class="win"><b>Win</b> ${rich(t.slice(1))}</p>` : `<p>${rich(t)}</p>`;
function faceHtml(name) {
  const c = INFO[name], f = c.fac.toLowerCase(), m = c.move.toLowerCase(), n = shortName(name);
  return `<span class="kc-obj f-${f} m-${m}${c.throne ? " throne" : ""}"><img class="kc-bg" src="${img("face-" + f)}" alt="" draggable="false">
    ${emblem(c.throne ? "throne-" + f : f, "kc-fac")}${emblem("move-" + m, "kc-move")}${c.pc ? emblem("cost-" + c.pc, "kc-cost") : ""}
    <span class="kc-sheet${FACE[name].length < 2 ? " one" : ""}"><b class="kc-name${n.length > 13 ? " long" : ""}">${esc(n).replace("&#39;", "’")}</b>${FACE[name].map(line).join("")}</span>${c.oneUse ? `<span class="kc-once">One use</span>` : ""}</span>`;
}
function shell(cls, { button } = {}) { const e = document.createElement(button ? "button" : "div"); e.className = "kc " + cls; if (button) e.type = "button"; else e.setAttribute("role", "img"); return e; }

// A card. { button, selected, mini }: `mini` is for cards too small to read (under about 96px wide): just the emblems, large, and the name.
// Its width is the CSS variable --card-w (default 120px); everything on it scales with that.
export function cardEl(name, o = {}) {
  if (!INFO[name]) return backEl(null, o);
  const e = shell("kc-face" + (o.mini ? " mini" : ""), o); e.dataset.card = name; e.setAttribute("aria-label", cardLabel(name)); e.innerHTML = faceHtml(name);
  if (o.button) setCard(e, { selected: !!o.selected }); return e;
}
export function setCard(e, { selected, disabled } = {}) {
  if (selected != null) { e.classList.toggle("selected", !!selected); if (e.localName === "button") e.setAttribute("aria-pressed", String(!!selected)); }
  if (disabled != null) { e.classList.toggle("disabled", !!disabled); disabled ? e.setAttribute("aria-disabled", "true") : e.removeAttribute("aria-disabled"); }
  return e;
}
// A back. fac null: plain and dark, gives nothing away. Otherwise a faction deck's back
export function backEl(fac, o = {}) {
  const e = shell("kc-back" + (fac ? "" : " plain"), o); if (fac) { e.dataset.back = fac; e.setAttribute("aria-label", fac + " deck"); } else e.setAttribute("aria-label", "A card, face down");
  e.innerHTML = `<span class="kc-obj">${fac ? `<img class="kc-bg" src="${new URL(`../../cards/back-${fac.toLowerCase()}.webp`, import.meta.url).href}" alt="" draggable="false">` : `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 34 5 15l11 8 8-14 8 14 11-8-3 19zM8.500 39h31" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linejoin="round"/></svg>`}</span>`;
  return e;
}
// turn a back over into `name`, in place (or a face into a back with name null). Resolves when it lies flat
export async function flip(el, name, ms = 320) {
  const turn = async (to, ease) => { if (still() || ms < 20) return; const a = el.firstElementChild.animate([{ transform: to ? "none" : "perspective(700px) rotateY(-90deg)" }, { transform: to ? "perspective(700px) rotateY(90deg)" : "none" }], { duration: ms / 2, easing: ease, fill: "forwards" }); await Promise.race([a.finished.catch(() => {}), new Promise(r => setTimeout(r, ms))]); return a; };
  await turn(true, "ease-in"); const next = name ? cardEl(name, { mini: el.classList.contains("mini") }) : backEl(null);
  el.className = [...next.classList, ...[...el.classList].filter(c => !/^(kc|mini|plain)/.test(c))].join(" "); el.innerHTML = next.innerHTML; name ? el.dataset.card = name : delete el.dataset.card; delete el.dataset.back; el.setAttribute("aria-label", next.getAttribute("aria-label"));
  await turn(false, "ease-out"); return el;
}
// a closer look: the card alone, as large as the screen allows
export function inspect(name, app) { const e = cardEl(name); e.style.setProperty("--card-w", "min(320px,76vw,58vh)"); const d = document.createElement("div"); d.className = "kc-look"; d.append(e); d.insertAdjacentHTML("beforeend", `<button class="btn" data-close="ok">Close</button>`); return app.modal(d, { cls: "kc-lookbox" }); }
export function attachInspect() {}
export function preload() { for (const n of ["face-helmet", "face-castle", "face-chest", "helmet", "castle", "chest", "throne-helmet", "throne-castle", "throne-chest", "move-strike", "move-shield", "move-gather", "cost-1", "cost-2"]) { const i = new Image(); i.src = img(n); } }

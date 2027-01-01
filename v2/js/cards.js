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
const HEART = "M12 21C5.500 16 2 12.200 2 8a5.200 5.200 0 0 1 10-2.200A5.200 5.200 0 0 1 22 8c0 4.200-3.500 8-10 13z";
const mark = (body, cls = "") => `<i class="${cls}"><svg viewBox="0 0 24 24" aria-hidden="true">${body}</svg></i>`;
export const ICON = { h: `<i class="kh">${statIcon("heart")}</i>`, g: `<i class="kg">${statIcon("gold")}</i>`, S: emblem("move-strike"), D: emblem("move-shield"), G: emblem("move-gather"),
  x: mark(`<path fill="currentColor" d="${HEART}"/><path d="M12.500 3.500 9 9l5.500 3L11 21.500" fill="none" stroke="#ecdcc0" stroke-width="2.600" stroke-linejoin="bevel"/>`, "kh"),
  W: mark(`<path fill="currentColor" d="M4 18 2 6.500l6 4.300L12 4l4 6.800 6-4.300L20 18zM4.500 19.500h15V22h-15z"/>`, "kw"),
  F: mark(`<path fill="currentColor" d="M12.500 1.500c1 4.500 6.500 6.500 6.500 13A7 7 0 0 1 5 15c0-3.200 1.700-5 3-7.200.6 1.500 1.200 2.400 2.200 2.900C9.800 7 10.500 4 12.500 1.500z"/>`, "kf") };

// What each card does: the printed wording, with the move's own rule first and symbols for the words that repeat.
// {S} Strike, {D} Shield, {G} Gather, {x} a heart lost (damage), {h} a heart gained or held, {g} gold.
// "(…" is a smaller aside; "?when|then" is a condition and what it gives; "!…" is how a Throne wins. tests/v2.test.mjs plays every line against the engine.
const HIT = "Each other player loses 1 {x}", BLOCK = "You lose no {h} this turn", TAKE = "Gain 2 {g}";
export const FACE = {
  "Strike": [HIT, "(unless they play a {D}"], "Shield": [BLOCK, "(except from cards you can’t block"], "Gather": [TAKE],
  "Assassin": [HIT, "A {D} can’t block this", TAKE],
  "Battle Standard": [BLOCK, "Each of your {S} deals 1 additional {x}"],
  "Plunder": [TAKE, "?If played with a {S}|Gain 1 additional {g}"],
  "The Conqueror's Throne": [TAKE, "!If you dealt 2 {x} to a player, you win"],
  "Levy": [HIT, "?If played with another card|Gain 2 {g}"],
  "The Castle Throne": [HIT, "!If you have 3 more {h} than each other player, you win"],
  "Infirmary": [BLOCK, "Gain 2 {h}"],
  "Harvest": [TAKE, "?If played with a {S} or another {G}|Gain 1 {h}"],
  "Hired Blades": ["?If played with another {S}|Each other player loses 10 {x}", "?Without another {S}|No damage"],
  "Toll Gate": [BLOCK, "Gain 3 {g}", "Discard a card from your hand if you are able to"],
  "The Chest Throne": [BLOCK, "!If you have 15+ {g}, you win"],
  "War Loan": [TAKE, "?If played with another {G}|Gain 3 additional {g}"],
};
export const rich = t => esc(t).replace(/(\S+) \{([hgx])\}([,.]?)/g, `<span class="nb">$1 {$2}$3</span>`).replace(/\{([SDG])\}:/g, `<span class="nb">{$1}:</span>`).replace(/\{(\w)\}/g, (m, k) => ICON[k] || m);
const shortName = n => n.replace(/^The /, "");
const line = t => { const [a, b] = t.slice(1).split("|");
  return t[0] === "!" ? `<p class="win"><small>${ICON.W}At end of turn</small>${rich(a)}</p>` : t[0] === "?" ? `<p class="when"><small>${rich(a)}</small>${rich(b)}</p>` : t[0] === "(" ? `<p class="aside">${rich(a)}</p>` : `<p>${rich(t)}</p>`; };
function faceHtml(name) {
  const c = INFO[name], f = c.fac.toLowerCase(), m = c.move.toLowerCase(), n = shortName(name);
  return `<span class="kc-obj f-${f} m-${m}${c.throne ? " throne" : ""}"><img class="kc-bg" src="${img("face-" + f)}" alt="" draggable="false">
    ${emblem(c.throne ? "throne-" + f : f, "kc-fac")}${emblem("move-" + m, "kc-move")}${emblem("cost-" + c.pc, "kc-cost")}
    <span class="kc-sheet${c.start ? " first" : ""}"><b class="kc-name${n.length > 15 ? " long" : ""}">${esc(n).replace("&#39;", "’")}</b><span class="kc-text">${FACE[name].map(line).join("")}</span>${c.oneUse ? `<span class="kc-once">${ICON.F}After played:<br>Remove from the game</span>` : c.start ? `<span class="kc-once start">Starting card</span>` : ""}</span></span>`;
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
// press and hold (or right-click) any card inside `root` for that closer look; the press then doesn't count as a tap. Returns how to stop
export function holdToInspect(root, app) {
  let t = 0, at = null, held = false; const stop = () => { clearTimeout(t); at = null; }, face = e => e.target.closest?.(".kc-face[data-card]");
  const look = name => { stop(); held = true; app.haptic?.(); inspect(name, app); }, on = {
    pointerdown: e => { held = false; stop(); const c = face(e); if (!c || e.button) return; at = [e.clientX, e.clientY]; t = setTimeout(() => look(c.dataset.card), 420); },
    pointermove: e => { if (at && Math.hypot(e.clientX - at[0], e.clientY - at[1]) > 10) stop(); }, pointercancel: stop,
    click: e => { if (held) { held = false; e.stopPropagation(); e.preventDefault(); } },
    contextmenu: e => { const c = face(e); if (!c) return; e.preventDefault(); if (!held) look(c.dataset.card); } };
  const up = () => { stop(); setTimeout(() => held = false, 60); }; addEventListener("pointerup", up, true);   // it may be let go over the closer look
  for (const k in on) root.addEventListener(k, on[k], true); return () => { stop(); removeEventListener("pointerup", up, true); for (const k in on) root.removeEventListener(k, on[k], true); };
}
export function preload() { for (const n of ["face-helmet", "face-castle", "face-chest", "helmet", "castle", "chest", "throne-helmet", "throne-castle", "throne-chest", "move-strike", "move-shield", "move-gather", "cost-0", "cost-1", "cost-2"]) { const i = new Image(); i.src = img(n); } }

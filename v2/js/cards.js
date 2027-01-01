// The cards of the new versions are the printed cards, as in the classic game (js/cards.js, cards/*.webp).
// What is added here: the round emblems cut out of them, for use beside words, and press-and-hold on any card in an area.
import { inspect, statIcon } from "../../js/cards.js";
export * from "../../js/cards.js";

const IMG = new URL("../img/", import.meta.url).href;
export const RATIO = 669 / 440;
export const img = n => `${IMG}${n}.webp`;
export const emblem = (n, cls = "") => `<img class="em ${cls}" src="${img(n)}" alt="" draggable="false">`;
// press and hold, or right-click, any face inside `root` for a closer look; the press then doesn't count as a tap. Returns how to stop
export function holdToInspect(root, app) {
  let t = 0, at = null, held = false; const stop = () => { clearTimeout(t); at = null; }, face = e => e.target.closest?.(".card-face[data-card]");
  const look = name => { stop(); held = true; app.haptic?.(18); inspect(name, app); }, on = {
    pointerdown: e => { held = false; stop(); const c = face(e); if (!c || e.button) return; at = [e.clientX, e.clientY]; t = setTimeout(() => look(c.dataset.card), 420); },
    pointermove: e => { if (at && Math.hypot(e.clientX - at[0], e.clientY - at[1]) > 10) stop(); }, pointercancel: stop,
    click: e => { if (held) { held = false; e.stopPropagation(); e.preventDefault(); } },
    contextmenu: e => { const c = face(e); if (!c) return; e.preventDefault(); if (!held) look(c.dataset.card); } };
  const up = () => { stop(); setTimeout(() => held = false, 60); };
  const key = e => { if (e.key !== "i" && e.key !== "I" || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return; const c = document.activeElement?.closest?.(".card-face[data-card]"); if (c && root.contains(c)) { e.preventDefault(); inspect(c.dataset.card, app); } };
  // the finger may come up over the closer look: that click is not for it
  const eat = e => { if (held) { e.stopPropagation(); e.preventDefault(); held = false; } };
  addEventListener("pointerup", up, true); addEventListener("click", eat, true); document.addEventListener("keydown", key);
  for (const k in on) root.addEventListener(k, on[k], true);
  return () => { stop(); removeEventListener("pointerup", up, true); removeEventListener("click", eat, true); document.removeEventListener("keydown", key); for (const k in on) root.removeEventListener(k, on[k], true); };
}

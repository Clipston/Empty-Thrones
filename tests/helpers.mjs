// Shared by the tests: a table set up by hand, and one round played on it.
import ET from "../js/engine.js";
export const NAMES = ["Ada", "Bram", "Cole", "Dara", "Edda", "Finn"];

// a random number generator of the tests' own, so choices never touch the engine's
export const lcg = seed => { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32); };

// table({h, g, hand, deck, disc, out}, …): one lord per argument
export function table(...lords) {
  const g = ET.newGame(NAMES.slice(0, lords.length), { seed: 1, allBots: true });
  lords.forEach((l, i) => {
    const p = g.players[i];
    if (l.h != null) p.h = l.h;
    if (l.g != null) p.g = l.g;
    for (const k of ["hand", "deck", "disc"]) if (l[k]) p[k] = l[k].slice();
    if (l.out) { p.alive = false; p.h = 0; }
  });
  return g;
}
// round({play: [cards], keep: [cards], h, g, picks}, …): each lord holds play + keep and plays `play`. Stops before the buying.
export function round(...lords) {
  const g = table(...lords.map(l => ({ ...l, hand: [...(l.play || ["Gather"]), ...(l.keep || [])] })));
  const plays = lords.map(l => ({ idxs: (l.play || ["Gather"]).map((_, i) => i), picks: l.picks || {} }));
  g.players.forEach((p, i) => { if (!p.alive) return; const c = ET.legalPlay(p, plays[i].idxs); if (!c.ok) throw new Error("the test's own play isn't legal: " + c.why); });
  ET.resolveCards(g, plays);
  return g;
}
export const row = (g, i) => g.reveal.rows.find(r => r.id === i);
export const events = (g, type, seat) => g.reveal.events.filter(e => e.type === type && (seat == null || (e.seat ?? e.from) === seat));

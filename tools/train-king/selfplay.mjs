// node selfplay.mjs OUT GAMES SEED WEIGHTS|none WORLDS
import fs from "node:fs";
import ET from "../../js/engine.js";
import { install, inside as I } from "../../js/ai.js";
const [out, games, seed, weights, worlds] = [process.argv[2], +process.argv[3], +process.argv[4], process.argv[5], +process.argv[6] || 40];
install(ET);
if (weights && weights !== "none") I.setNet(Array.from(new Float32Array(fs.readFileSync(weights).buffer.slice(0)))); else I.setNet(null);
const KP = Object.keys(I.PERSONAS);
const cfg = { ...I.KING, worlds, ms: 1e9 };
I.LEVELS.king.play = ((k) => (v, p) => k(v, p, { ...cfg, T: v.T || 0.02 }))(I.LEVELS.king.play);
I.LEVELS.king.buy = ((k) => (v, p) => k(v, p, { ...cfg, T: 0.02 }))(I.LEVELS.king.buy);
const pickN = () => { const r = Math.random(); return r < .15 ? 2 : r < .35 ? 3 : r < .8 ? 4 : 5; };
const idx = [], val = [], heads = [];   // heads: nMine, nFoes, then per foe n ; label
const recs = [];
let I16 = new Int16Array(4e7), F = new Float32Array(4e7), at = 0; const H = []; // H: flat ints
function snap(view, bought) {
  const start = at; const add = (i, v) => { I16[at] = i; F[at++] = v; };
  let top = 0; for (const r of view.rivals) top = Math.max(top, r.h);
  I.mineStatic(add, I.tally(view.me.hand.map(c => I.NAMES[c])), view.me.deck, view.me.disc, view.me.g, bought);
  I.mineLive(add, view.me.h, top, view.rivals.length);
  const lens = [at - start];
  for (const r of view.rivals) { const s = at; I.foeStatic(add, r); add(I.O_H + Math.min(6, r.h), 1); lens.push(at - s); }
  return { seat: view.seat, start, lens };
}
let t0 = Date.now(), rounds = 0;
const labels = [];
for (let k = 0; k < games && at < 3.9e7; k++) {
  const n = pickN();
  const start = Math.random() < 0.15 ? Array.from({ length: n }, () => ({ h: 2 + Math.floor(Math.random() * 5), g: Math.floor(Math.random() * 8) })) : undefined;
  const g = ET.newGame(Array.from({ length: n }, (_, i) => "L" + i), { seed: seed * 1e6 + k, allBots: true, start });
  for (const p of g.players) { const r = Math.random(); p.ai = { level: weights === "none" ? "knight" : r < .55 ? "king" : r < .92 ? "knight" : "squire", persona: Math.random() < .5 ? "none" : KP[Math.floor(Math.random() * KP.length)] }; }
  const mine = [];
  while (g.phase !== "over" && g.round < 60) {
    const plays = []; for (const p of ET.alive(g)) plays[p.id] = ET.hooks.play(g, p);
    ET.resolveCards(g, plays);
    if (g.phase === "over") break;
    for (const p of ET.alive(g)) mine.push(snap(I.buildView(g, p), false));
    ET.buyAll(g);
    for (const p of ET.alive(g)) mine.push(snap(I.buildView(g, p), true));
    ET.endRound(g); rounds++;
  }
  for (const s of mine) { const y = g.winner ? (g.winner.ids.includes(s.seat) ? 1 / g.winner.ids.length : 0) : 0; H.push(s.start, s.lens.length, ...s.lens, Math.round(y * 60)); labels.push(1); }
}
fs.writeFileSync(out + ".i", Buffer.from(I16.buffer, 0, at * 2)); fs.writeFileSync(out + ".v", Buffer.from(F.buffer, 0, at * 4)); fs.writeFileSync(out + ".h", Buffer.from(Int32Array.from(H).buffer));
console.log(out, "samples", labels.length, "games", games, "rounds/game", (rounds / games).toFixed(1), ((Date.now() - t0) / 1000).toFixed(0) + "s");

// How hard are The Long Walk and One Night in the Kitchens? A knight-level lord plays seat 0 many times over; this prints how often it wins.
//   node tools/campaign-odds-walk.mjs                     The Long Walk and the kitchens (single tables, then whole nights)
//   node tools/campaign-odds-walk.mjs --games 2000        more games, steadier numbers
//   node tools/campaign-odds-walk.mjs --only odile --help 2
//   node tools/campaign-odds-walk.mjs --try bench king 5 4     battle, level, your hearts, theirs (one for all, or 4,3)
//   node tools/campaign-odds-walk.mjs --night 5,1 --levels squire,squire,squire,knight,squire,knight --them 3,3,3,3,2,2
// The Vacant Seat has its own: tools/campaign-odds.mjs.
import { Worker, isMainThread, parentPort } from "node:worker_threads";
import os from "node:os";
import ET from "../js/engine.js";
import { install } from "../js/ai.js";
import { ROSTER } from "../js/roster.js";
import { SAGAS, NIGHT, setup, sealsWon } from "../js/campaign.js";
install(ET);

const find = id => SAGAS.walk.by[id] || SAGAS.kitchen.by[id];
function game(b, s, seed) {
  const g = ET.newGame(["You", ...b.rivals.map(r => ROSTER[r].name)], { seed, start: s.start });
  // seat 0 is marked as a person, so that squires go as easy on it as they would on the player
  g.players.forEach((p, i) => { p.human = i === 0; p.ai = i ? { level: s.level, persona: ROSTER[b.rivals[i - 1]].persona } : { level: "knight", persona: "plain" }; });
  while (g.phase !== "over" && g.round < 300) {
    const plays = []; for (const p of g.players) if (p.alive) plays[p.id] = ET.hooks.play(g, p);
    ET.resolveCards(g, plays); if (g.phase === "over") break;
    ET.buyAll(g, p => ET.hooks.buy(g, p)); ET.endRound(g);
  }
  return g;
}
const seedOf = (i, k = 0) => Math.imul(i + 1, 1000003) + 17 + k * 7919;
function odds({ id, s, n, from }) {
  const b = find(id); let wins = 0, hearts = 0, goal = 0, rounds = 0;
  for (let i = from; i < from + n; i++) { const g = game(b, s, seedOf(i)); if (!g.winner?.ids.includes(0)) continue; const k = sealsWon(b, g); wins++; hearts += k >> 1 & 1; goal += k >> 2 & 1; rounds += g.round; }
  return { n, wins, hearts, goal, rounds };
}
// whole nights: the hearts left at one table, and a few more, are the start of the next
function nights({ n, from, night, levels, them }) {
  const B = SAGAS.kitchen.battles, r = { n, reach: B.map(() => 0), won: B.map(() => 0), h: B.map(() => 0) };
  for (let i = from; i < from + n; i++) for (let k = 0, h = night.hearts; k < B.length; k++) {
    const s = setup(B[k], { run: { at: k, h }, help: {} }); if (levels) s.level = levels[k]; if (them) s.start.forEach((x, j) => { if (j) x.h = them[k]; });
    r.reach[k]++; r.h[k] += h; const g = game(B[k], s, seedOf(i, k)); if (!g.winner?.ids.includes(0)) break; r.won[k]++; h = Math.min(night.most, Math.max(0, g.players[0].h) + night.more);
  }
  return r;
}
if (!isMainThread) parentPort.on("message", j => parentPort.postMessage({ i: j.i, r: j.night ? nights(j) : odds(j) }));
else {
  const a = process.argv.slice(2), opt = (k, d) => a.includes(k) ? a[a.indexOf(k) + 1] : d, games = +opt("--games", 400), only = opt("--only", ""), help = +opt("--help", 0), rows = [];
  const pair = opt("--night", "") ? opt("--night").split(",").map(Number) : null, night = pair ? { hearts: pair[0], more: pair[1], most: pair[2] || 9 } : NIGHT, levels = opt("--levels", "").split(",").filter(Boolean), them = opt("--them", "").split(",").filter(Boolean).map(Number);
  if (a.includes("--try")) {
    const [id, level, you, them = "3"] = a.slice(a.indexOf("--try") + 1), b = find(id), t = them.split(",").map(Number);
    rows.push({ id, s: { level, start: [{ h: +you, g: 3 }, ...b.rivals.map((_, i) => ({ h: t[i] ?? t[0], g: 3 }))] } });
  } else {
    if (!pair) for (const b of SAGAS.walk.battles) if (b.id.includes(only)) rows.push({ id: b.id, s: setup(b, { help: {} }, help) });
    if (!only || only === "night") rows.push({ night, levels: levels.length ? levels : null, them: them.length ? them : null });
  }
  // small lots, so that all the cores are busy to the end
  const jobs = [], LOT = 25; rows.forEach((r, row) => { for (let f = 0; f < games; f += LOT) jobs.push({ ...r, row, from: f, n: Math.min(LOT, games - f), i: jobs.length }); });
  const sum = (x, y) => { if (!x) return y; for (const k in y) x[k] = Array.isArray(y[k]) ? y[k].map((v, i) => v + x[k][i]) : x[k] + y[k]; return x; }, out = [];
  await new Promise(done => {
    let next = 0, left = jobs.length;
    for (let k = 0; k < Math.min(jobs.length, os.availableParallelism()); k++) {
      const w = new Worker(new URL(import.meta.url)), feed = () => next < jobs.length ? w.postMessage(jobs[next++]) : w.terminate();
      w.on("message", ({ i, r }) => { out[jobs[i].row] = sum(out[jobs[i].row], r); feed(); if (!--left) done(); }); w.on("error", e => { console.error(e); process.exit(1); }); feed();
    }
  });
  const say = x => ((100 * x).toFixed(0) + "%").padStart(5);
  if (rows.some(r => r.s)) console.log("battle    level   you  rivals' hearts       win  | of the wins: 3+ hearts, own goal, mean round");
  rows.forEach((r, i) => { const o = out[i]; if (r.s) console.log(r.id.padEnd(10) + r.s.level.padEnd(8) + String(r.s.start[0].h).padEnd(5) + r.s.start.slice(1).map(x => x.h).join(" ").padEnd(19) + say(o.wins / o.n) + "  | " + say(o.hearts / o.wins) + "  " + say(o.goal / o.wins) + "  " + (o.rounds / o.wins).toFixed(1).padStart(5)); });
  const N = rows.findIndex(r => r.night);
  if (N >= 0) { const o = out[N]; console.log(`\nA night in the kitchens, ${night.hearts} hearts to begin with and ${night.more} more at each table: the jam is won ${say(o.won.at(-1) / o.n).trim()} of nights\ntable     level   hearts   wins when there   nights that got past`); SAGAS.kitchen.battles.forEach((b, k) => console.log(b.id.padEnd(10) + (rows[N].levels?.[k] || b.level).padEnd(9) + (o.h[k] / o.reach[k]).toFixed(1).padEnd(9) + say(o.won[k] / o.reach[k]).padEnd(18) + say(o.won[k] / o.n))); }
}

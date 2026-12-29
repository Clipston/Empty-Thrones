// How hard is each campaign battle? A knight-level lord plays seat 0 many times over; this prints how often it wins.
//   node tools/campaign-odds.mjs                       every battle, 1000 games each (300 against kings)
//   node tools/campaign-odds.mjs --games 3000          more games, steadier numbers
//   node tools/campaign-odds.mjs --only stone --help 2 one hall or battle, with 2 extra hearts of help
//   node tools/campaign-odds.mjs --try regent king 7,6 3,3     a set-up that isn't in the campaign yet:
//        battle, level, your hearts,gold, then the rivals' (one pair for all, or one each: 5,3 3,3 3,3)
// The set-ups are the `tiers` in js/campaign.js. Tier 1, 2, 3: the hall is the first, second or third the player takes on.
import { Worker, isMainThread, parentPort } from "node:worker_threads";
import os from "node:os";
import ET from "../js/engine.js";
import { ROSTER } from "../js/roster.js";
import { BATTLES, setup, sealsFor } from "../js/campaign.js";
try { (await import("../js/ai.js")).install(ET); } catch (e) { if (isMainThread) console.log("js/ai.js didn't load, using the playtest's bots:", e.message); }

const play = (g, p) => (ET.hooks.play || ET.botChoose)(g, p), buy = (g, p) => (ET.hooks.buy || ET.botBuyPick)(g, p);
function game(b, s, seed) {
  const g = ET.newGame(["You", ...b.rivals.map(r => ROSTER[r].name)], { seed, start: s.start });
  // seat 0 is marked as a person, so that squires go as easy on it as they would on the player
  g.players.forEach((p, i) => { p.human = i === 0; p.ai = i ? { level: s.level, persona: ROSTER[b.rivals[i - 1]].persona } : { level: "knight", persona: "plain" }; });
  while (g.phase !== "over" && g.round < 300) {
    const plays = []; for (const p of g.players) if (p.alive) plays[p.id] = play(g, p);
    ET.resolveCards(g, plays); if (g.phase === "over") break;
    ET.buyAll(g, p => buy(g, p)); ET.endRound(g);
  }
  return g;
}
function odds({ id, s, n }) {
  const b = BATTLES.find(b => b.id === id), rounds = []; let wins = 0, hearts = 0, goal = 0, throne = 0;
  for (let i = 0; i < n; i++) {
    const g = game(b, s, Math.imul(i + 1, 1000003) + 17); if (!g.winner?.ids.includes(0)) continue;
    const k = sealsFor(b, g); wins++; hearts += k >> 1 & 1; goal += k >> 2 & 1; throne += !!g.winner.card; rounds.push(g.round);
  }
  rounds.sort((x, y) => x - y);
  return { win: wins / n, hearts: hearts / wins, goal: goal / wins, throne: throne / wins, median: rounds[rounds.length >> 1] };
}

if (!isMainThread) parentPort.on("message", j => parentPort.postMessage({ i: j.i, r: odds(j) }));
else {
  const a = process.argv.slice(2), opt = (k, d) => a.includes(k) ? a[a.indexOf(k) + 1] : d, pair = t => t.split(",").map(Number);
  const games = +opt("--games", 0), only = opt("--only", ""), help = +opt("--help", 0); let jobs = [];
  if (a.includes("--try")) {
    const [id, level, you, ...them] = a.slice(a.indexOf("--try") + 1).filter((x, i, l) => !x.startsWith("--") && !l[i - 1]?.startsWith("--")), b = BATTLES.find(b => b.id === id), at = i => pair(them[i] || them[0] || "3,3");
    jobs = [{ id, tier: "-", s: { level, start: [pair(you), ...b.rivals.map((_, i) => at(i))].map(([h, g]) => ({ h, g })) } }];
  } else for (const t of [0, 1, 2]) for (const b of BATTLES) if (b.id.includes(only) && b.tiers[t] && b.region !== "regent") jobs.push({ id: b.id, tier: t + 1, s: setup(b, t, help) });
  if (!a.includes("--try") && "regent".includes(only)) jobs.push({ id: "regent", tier: "-", s: setup(BATTLES.at(-1), 0, help) });
  jobs.forEach((j, i) => { j.i = i; j.n = games || (j.s.level === "king" ? 300 : 1000); });
  const out = [], say = x => (100 * x).toFixed(0).padStart(4) + "%", pr = o => `${o.h}/${o.g}`;
  const row = (j, r) => { const [me, ...rv] = j.s.start.map(pr), same = new Set(rv).size === 1; return j.id.padEnd(8) + String(j.tier).padEnd(5) + j.s.level.padEnd(8) + me.padEnd(5) + (same ? `${rv.length} × ${rv[0]}` : rv.join(" ")).padEnd(25) + say(r.win) + "  |" + say(r.hearts) + say(r.goal).padStart(7) + say(r.throne).padStart(7) + String(r.median).padStart(6); };
  console.log("battle  tier level   you  rivals (hearts/gold)      win   | of the wins: 3+ hearts, own goal, a Throne, median round");
  let shown = 0; const show = () => { for (; out[shown]; shown++) console.log(row(jobs[shown], out[shown])); };   // in order, as they finish
  await new Promise(done => {
    let next = 0, left = jobs.length;
    for (let k = 0; k < Math.min(jobs.length, os.availableParallelism()); k++) {
      const w = new Worker(new URL(import.meta.url)), feed = () => next < jobs.length ? w.postMessage(jobs[next++]) : w.terminate();
      w.on("message", ({ i, r }) => { out[i] = r; show(); feed(); if (!--left) done(); }); w.on("error", e => { console.error(e); process.exit(1); }); feed();
    }
  });
}

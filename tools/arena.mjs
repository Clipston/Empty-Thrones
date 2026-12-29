// Plays bots against each other and prints how often each wins.
//   node tools/arena.mjs                         the standard tables: levels, then personas
//   node tools/arena.mjs 2000                    the same with 2000 games a table
//   node tools/arena.mjs 1000 king knight:brute playtest squire      one table of your own (level or level:persona)
// Seats rotate from game to game. A shared win counts as a share. "playtest" is the bot from the playtest page.
import ET from "../js/engine.js";
import { install, inside } from "../js/ai.js";

install(ET);
export function playGame(seats, { seed, start } = {}) {
  const g = ET.newGame(seats.map((_, i) => "Lord " + (i + 1)), { seed: seed ?? Math.floor(Math.random() * 2 ** 32), allBots: true, start });
  g.players.forEach((p, i) => { if (seats[i] !== "playtest") { const [level, persona] = seats[i].split(":"); p.ai = { level, persona }; } });
  while (g.phase !== "over" && g.round < 300) {
    const plays = []; for (const p of ET.alive(g)) plays[p.id] = ET.hooks.play(g, p);
    ET.resolve(g, plays);
  }
  return g;
}
export function table(seats, games) {
  const wins = seats.map(() => 0), how = {}; let rounds = 0, stuck = 0, longest = 0, long = 0;
  for (let k = 0; k < games; k++) {
    const order = seats.map((_, i) => (i + k) % seats.length), g = playGame(order.map(i => seats[i]));
    rounds += g.round; longest = Math.max(longest, g.round); if (g.round > 60) long++; if (!g.winner) { stuck++; continue; }
    for (const id of g.winner.ids) wins[order[id]] += 1 / g.winner.ids.length;
    const h = g.winner.card || (g.winner.tie ? "tie" : "last standing"); how[h] = (how[h] || 0) + 1;
  }
  return { wins: wins.map(w => w / games), rounds: rounds / games, how, stuck, longest, long };
}
const pct = x => (100 * x).toFixed(1) + "%";
function show(title, seats, games) {
  const t = table(seats, games);
  console.log(`\n${title}  (${games} games, ${t.rounds.toFixed(1)} rounds each, longest ${t.longest}, ${t.long} over 60${t.stuck ? `, ${t.stuck} unfinished` : ""}, ±${pct(1 / Math.sqrt(games) * 0.87)})`);
  const by = {}; seats.forEach((s, i) => (by[s] ||= []).push(t.wins[i]));
  for (const s in by) console.log(`  ${s.padEnd(18)} ${pct(by[s].reduce((a, b) => a + b) / by[s].length)}${by[s].length > 1 ? ` each (${by[s].length} seats)` : ""}`);
  console.log("  won by: " + Object.entries(t.how).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${pct(n / games)}`).join(", "));
  return t;
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop())) {
  const games = +process.argv[2] || 600, own = process.argv.slice(3);
  if (own.length) show(own.join(", "), own, games);
  else {
    for (const a of ["squire", "knight", "king"]) show(`${a} against 3 knights`, [a, "knight", "knight", "knight"], games);
    show("knight against 3 playtest bots", ["knight", "playtest", "playtest", "playtest"], games);
    show("king against 3 playtest bots", ["king", "playtest", "playtest", "playtest"], games);
    show("king against 1 playtest bot", ["king", "playtest"], games);
    show("king, knight and squire", ["king", "knight", "squire"], games);
    // each persona takes one seat among three plain bots of the same level
    for (const level of ["squire", "knight", "king"]) {
      console.log(`\npersonas: one ${level} of each kind against 3 plain ${level}s (25% is even, ${games} games each)`);
      for (const p of Object.keys(inside.PERSONAS)) console.log(`  ${p.padEnd(12)} ${pct(table([`${level}:${p}`, level, level, level], games).wins[0])}`);
    }
  }
}

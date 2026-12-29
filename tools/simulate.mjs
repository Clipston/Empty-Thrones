// node tools/simulate.mjs [games] [lords]     how games end when the playtest's bots play each other
import ET from "../js/engine.js";
const games = Math.floor(+(process.argv[2] ?? 5000)), lords = Math.floor(+(process.argv[3] ?? 4));
if (!(games > 0) || !(lords >= 2 && lords <= 6)) { console.error("usage: node tools/simulate.mjs [games] [lords 2-6]"); process.exit(1); }

const ways = {}, built = {}, played = {}, lengths = []; let ties = 0, endless = 0;
const add = (o, k, n) => { o[k] = (o[k] || 0) + n; };
for (let i = 1; i <= games; i++) {
  const g = ET.newGame(Array.from({ length: lords }, (_, k) => "Lord " + (k + 1)), { seed: i * 7919 + lords, allBots: true });
  while (g.phase !== "over" && g.round < 500) {
    const plays = []; for (const p of g.players) if (p.alive) plays[p.id] = ET.botChoose(g, p);
    ET.resolve(g, plays);
  }
  // what each lord was building when the game ended (a lord who was knocked out still has their cards)
  const facs = g.players.map(p => ET.mainFac(p) || "Nothing bought"); for (const f of facs) add(played, f, 1);
  if (g.phase !== "over") { endless++; continue; }
  const w = g.winner; lengths.push(g.round); if (w.tie) ties++;
  add(ways, w.card || (/most gold/.test(w.how) ? "Most gold when the last lords fell" : "Last lord standing"), 1);
  for (const id of w.ids) add(built, facs[id], 1 / w.ids.length);   // a shared win is split
}
const pc = (n, of) => (of ? 100 * n / of : 0).toFixed(1) + "%", over = lengths.length;
const table = (head, rows) => { const w = head.map((h, c) => Math.max(h.length, ...rows.map(r => String(r[c]).length)));
  const line = r => r.map((x, c) => c ? String(x).padStart(w[c]) : String(x).padEnd(w[c])).join("   ").trimEnd(); console.log([line(head), w.map(n => "-".repeat(n)).join("   "), ...rows.map(line)].join("\n") + "\n"); };
const by = o => Object.entries(o).sort((a, b) => b[1] - a[1]);

console.log(`${games} games, ${lords} lords\n`);
table(["Way of winning", "Games", "Share"], by(ways).map(([k, n]) => [k, n, pc(n, over)]));
table(["Faction built", "Lords", "Wins", "Win rate"], by(played).map(([k, n]) => [k, n, +(built[k] || 0).toFixed(1), pc(built[k] || 0, n)]));
lengths.sort((a, b) => a - b); const at = q => lengths[Math.min(over - 1, Math.floor(q * over))];
console.log(`An even win rate is ${pc(1, lords)}. Shared wins: ${ties} (${pc(ties, over)}), split between the winners.`);
console.log(`Rounds: ${(lengths.reduce((a, b) => a + b, 0) / over).toFixed(1)} on average, ${at(0.5)} in the middle game, 9 in 10 done by round ${at(0.9)}, longest ${lengths.at(-1)}.`);
if (endless) console.log(`Not finished after 500 rounds: ${endless}.`);

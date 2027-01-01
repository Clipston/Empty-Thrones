// Every card against its printed words, by a second set of rules written only from the card faces.
// One lord plays every possible hand of up to 4 cards of one faction against every simple answer, then thousands of random
// tables. The engine, and the words the battle screen shows before you play (describe), must agree with the cards.
import test from "node:test";
import assert from "node:assert/strict";
import ET from "../js/engine.js";
import { describe } from "../js/describe.js";
import { table, lcg } from "./helpers.mjs";

// faction, move, cost: as printed
const F = { Strike: "HS1", Shield: "CD0", Gather: "TG0", Assassin: "HS2", "Battle Standard": "HD0", Plunder: "HG0", "The Conqueror's Throne": "HG0", Levy: "CS1", "The Castle Throne": "CS1",
  Infirmary: "CD0", Harvest: "CG0", "Hired Blades": "TS1", "Toll Gate": "TD0", "The Chest Throne": "TD0", "War Loan": "TG0" };
const ALL = Object.keys(F), is = m => c => F[c][1] === m, n = (cards, m) => cards.filter(is(m)).length;
const total = a => a.reduce((t, x) => t + x, 0), pays = cards => total(cards.map(c => +F[c][2]));

// what one play gives its own lord
function gains(cards) {
  let gold = 2 * n(cards, "G"), hearts = 0;
  cards.forEach((c, i) => {
    const others = cards.filter((_, j) => j !== i);   // "another" is any card but this one
    if (c === "Assassin") gold += 2;
    if (c === "Plunder" && others.some(is("S"))) gold += 1;
    if (c === "Levy" && others.length) gold += 2;
    if (c === "Infirmary") hearts += 2;
    if (c === "Harvest" && (others.some(is("S")) || others.some(is("G")))) hearts += 1;
    if (c === "Toll Gate") gold += 3;
    if (c === "War Loan" && others.some(is("G"))) gold += 3;
  });
  return { gold, hearts };
}
// damage of each Strike in a play, and whether a Shield stops it
const blows = cards => cards.flatMap((c, i) => {
  if (!is("S")(c)) return [];
  const paired = cards.some((d, j) => j !== i && is("S")(d)), std = cards.filter(d => d === "Battle Standard").length;
  if (c === "Hired Blades") return paired ? [{ n: 10 + std }] : [];
  return [{ n: 1 + std, sure: c === "Assassin" }];
});
function check(lords, note) {
  const g = table(...lords.map(l => ({ ...l, hand: [...l.play, ...(l.keep || [])] })));
  ET.resolveCards(g, lords.map(l => ({ idxs: l.play.map((_, i) => i), picks: {} })));
  const dealt = lords.map((a, i) => lords.map((b, j) => i === j ? 0 : total(blows(a.play).filter(x => x.sure || !n(b.play, "D")).map(x => x.n))));
  const end = lords.map((l, i) => ({ h: Math.max(0, l.h - total(dealt.map(d => d[i])) + gains(l.play).hearts), g: l.g - pays(l.play) + gains(l.play).gold }));
  const why = () => note + " " + JSON.stringify(lords);
  assert.deepEqual(g.players.map(p => ({ h: p.h, g: p.g })), end, why());
  const up = end.map((e, i) => i).filter(i => end[i].h > 0), wins = up.filter(i => {
    const p = lords[i].play, rest = up.filter(j => j !== i);
    return !rest.length || p.includes("The Conqueror's Throne") && dealt[i].some(d => d >= 2) || p.includes("The Chest Throne") && end[i].g >= 15
      || p.includes("The Castle Throne") && rest.every(j => end[i].h >= end[j].h + 3);
  });
  const claim = wins.length ? wins : up.length ? [] : lords.map((_, i) => i), most = Math.max(...claim.map(i => end[i].g));
  assert.deepEqual([...(g.winner?.ids || [])].sort(), claim.filter(i => end[i].g === most), why());
  // where the cards went: one-use cards out of the game, the rest to the discard pile, Toll Gate's discards from the hand
  const once = c => ["Assassin", "Infirmary", "War Loan"].includes(c), keep = lords.map(l => (l.keep || []).length);
  assert.deepEqual([...g.gone].sort(), lords.flatMap(l => l.play.filter(once)).sort(), why());
  lords.forEach((l, i) => {
    const drop = Math.min(keep[i], l.play.filter(c => c === "Toll Gate").length);
    assert.equal(g.players[i].hand.length, keep[i] - drop, why()); assert.equal(g.players[i].disc.length, l.play.filter(c => !once(c)).length + drop, why());
  });
}
// every play of up to 4 cards of one faction, copies included
const plays = [];
for (const f of "HCT") { const own = ALL.filter(c => F[c][0] === f), add = (p, from) => { if (p.length) plays.push(p); if (p.length < 4) for (let k = from; k < own.length; k++) add([...p, own[k]], k); }; add([], 0); }

test("faction, move and cost are what is printed", () => {
  const fac = { H: "Helmet", C: "Castle", T: "Chest" }, move = { S: "Strike", D: "Shield", G: "Gather" };
  assert.deepEqual(Object.keys(ET.INFO).sort(), [...ALL].sort());
  for (const c of ALL) assert.deepEqual([ET.INFO[c].fac, ET.INFO[c].move, ET.INFO[c].pc], [fac[F[c][0]], move[F[c][1]], +F[c][2]], c);
});
test("every play of up to 4 cards does what its cards say, whoever answers it", () => {
  for (const play of plays) for (const rest of [[["Gather"], ["Shield"]], [["Strike"], ["Assassin", "Battle Standard"]], [["Infirmary"], ["Hired Blades", "Hired Blades"]]])
    check([{ h: 20, g: 9, play, keep: ["Strike", "Shield"] }, ...rest.map(p => ({ h: 20, g: 9, play: p }))], "every play");
});
test("random tables: 2 to 6 lords, any legal plays, any hearts and gold", () => {
  const r = lcg(7), pick = a => a[Math.floor(r() * a.length)];
  for (let k = 0; k < 20000; k++) check(Array.from({ length: 2 + Math.floor(r() * 5) }, () => { const play = pick(plays); return { h: 1 + Math.floor(r() * 8), g: pays(play) + Math.floor(r() * 14), play, keep: Array.from({ length: Math.floor(r() * 3) }, () => pick(ALL)) }; }), "random");
});
test("the words before you play promise only what the play does", () => {
  for (const play of plays) for (const left of [0, 1, 2]) {
    const me = { h: 4, g: 9 }, d = describe(play, me, [{ h: 3 }, { h: 2 }], left), x = gains(play), hit = blows(play), says = [...d.good, ...d.bad, ...d.throne, ...d.after].join(" "), at = play.join(" + ") + ": " + says;
    assert.deepEqual([d.cost, d.gold, d.heal, d.total, d.sure], [pays(play), x.gold, x.hearts, total(hit.map(b => b.n)), total(hit.filter(b => b.sure).map(b => b.n))], at);
    assert.equal(d.shield, n(play, "D") > 0, at); assert.equal(d.drops, Math.min(left, play.filter(c => c === "Toll Gate").length), at);
    // a condition is either said to be met or said not to be, never both
    for (const [c, met] of [["Levy", play.length > 1], ["Plunder", n(play, "S") > 0], ["War Loan", n(play, "G") > 1], ["Harvest", n(play, "S") > 0 || n(play, "G") > 1], ["Hired Blades", n(play, "S") > 1], ["Battle Standard", n(play, "S") > 0]])
      assert.deepEqual([d.good.some(t => t.includes(`from ${c}`)), d.bad.some(t => t.startsWith(c))], play.includes(c) ? [met, !met] : [false, false], at);
    assert.equal(says.includes("damage to any lord and you win"), play.includes("The Conqueror's Throne") && d.total >= 2, at);
    assert.equal(/Survive this round and you win/.test(says), play.includes("The Chest Throne") && 9 - d.cost + d.gold >= 15, at);
  }
});

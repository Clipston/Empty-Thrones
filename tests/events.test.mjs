// reveal.events tells the whole story: playing it back gives every row's hearts and gold.
import test from "node:test";
import assert from "node:assert/strict";
import ET from "../js/engine.js";
import { NAMES } from "./helpers.mjs";

const KEYS = { pay: "seat,n", stuck: "seat,cards", fizzle: "seat,card", block: "from,to,card", hit: "from,to,card,n,pierce", gold: "seat,n,card,base", heal: "seat,n,card", discard: "seat,card,by", knockout: "seat", remove: "seat,card", win: "seats,how,card,tie" };

function check(before, g, seen) {
  const { events, rows } = g.reveal, live = before.players.filter(p => p.alive).map(p => p.id);
  assert.deepEqual(rows.map(r => r.id), live, "one row for each lord who was in");
  const h = {}, gold = {}, out = new Set(), taken = {};
  for (const id of live) { h[id] = before.players[id].h; gold[id] = before.players[id].g; taken[id] = 0; }
  const cardsOf = id => rows.find(r => r.id === id).cards;
  for (const e of events) {
    seen[e.type] = (seen[e.type] || 0) + 1;
    assert.equal(Object.keys(e).join(), "type," + KEYS[e.type], e.type + " fields");
    for (const k of ["seat", "from", "to"]) if (k in e) assert.ok(live.includes(e[k]), `${e.type} names a lord who was in`);
    if (e.type === "pay") { gold[e.seat] -= e.n; assert.ok(gold[e.seat] >= 0, "nobody pays what they don't have"); }
    if (e.type === "gold") { assert.ok(e.n > 0); gold[e.seat] += e.n; }
    if (e.type === "heal") { assert.ok(e.n > 0); h[e.seat] += e.n; }
    if (e.type === "hit") { assert.ok(e.n > 0 && e.from !== e.to); assert.equal(e.pierce, cardsOf(e.to).some(c => ET.INFO[c].move === "Shield")); h[e.to] -= e.n; taken[e.to] += e.n; }
    if (["hit", "block", "fizzle"].includes(e.type)) assert.ok(cardsOf(e.from ?? e.seat).includes(e.card));
    if (e.type === "knockout") out.add(e.seat);
  }
  for (const r of rows) {
    assert.equal(r.h0, before.players[r.id].h); assert.equal(r.g0, before.players[r.id].g);
    assert.equal(Math.max(0, h[r.id]), r.h1, `${r.name}'s hearts`);
    assert.equal(Math.max(0, gold[r.id]), r.g1, `${r.name}'s gold`);
    assert.equal(taken[r.id], r.taken);
    assert.equal(out.has(r.id), r.out); assert.equal(r.out, r.h1 === 0);
    assert.equal(events.filter(e => e.type === "remove" && e.seat === r.id).length, r.cards.filter(c => ET.INFO[c].oneUse).length);
  }
  const wins = events.filter(e => e.type === "win");
  assert.equal(wins.length, g.winner ? 1 : 0);
  if (g.winner) { assert.equal(events.at(-1), wins[0]); assert.deepEqual([wins[0].seats, wins[0].how, wins[0].card, wins[0].tie], [g.winner.ids, g.winner.how, g.winner.card || null, g.winner.tie]); }
  // the order the screens rely on
  const order = Object.fromEntries([["pay", 0], ["stuck", 0], ["fizzle", 1], ["block", 1], ["hit", 1], ["gold", 2], ["heal", 2], ["discard", 3], ["knockout", 4], ["remove", 5], ["win", 6]]);
  events.reduce((at, e) => { assert.ok(order[e.type] >= at, "events in order"); return order[e.type]; }, 0);
}
// every card a lord starts with or a deck held is still somewhere
const count = g => g.players.reduce((n, p) => n + ET.owned(p).length, 0) + g.gone.length + ET.FACTIONS.reduce((n, f) => n + g.decks[f].length, 0);

test("events add up to every row's hearts and gold, over 4,000 games", () => {
  const seen = {};
  for (let s = 1; s <= 4000; s++) {
    const n = 2 + s % 5, g = ET.newGame(NAMES.slice(0, n), { seed: s, allBots: true }), all = 39 + 3 * n;
    for (let t = 0; t < 300 && g.phase !== "over"; t++) {
      const plays = [];
      // half the games by the bots, half by picking any legal play
      for (const p of g.players) if (p.alive) { const sets = ET.legalSets(p); plays[p.id] = s % 2 ? ET.botChoose(g, p) : { idxs: sets.length ? sets[(s * 31 + t * 17 + p.id * 7) % sets.length] : [], picks: {} }; }
      const before = structuredClone(g);
      ET.resolveCards(g, plays);
      check(before, g, seen);
      if (g.phase === "buy") { ET.buyAll(g); ET.endRound(g); }
      assert.equal(count(g), all, "no card appears or disappears");
    }
  }
  for (const k in KEYS) assert.ok(seen[k] > 0, `these games never had a "${k}" event`);
});

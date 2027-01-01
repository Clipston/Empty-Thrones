// The new versions: every line printed on the cards, played against the engine; the lesson's script; and the faces.
import test from "node:test";
import assert from "node:assert/strict";
import ET from "../js/engine.js";
import { round, row } from "./helpers.mjs";
import { readFileSync } from "node:fs";
import { ROSTER } from "../v2/js/roster.js";
import * as P from "../v2/js/portraits.js";

const me = (play, { h = 5, g = 5, keep = [], picks, foe = {} } = {}) => { const s = round({ play, keep, h, g, picks }, { play: ["Gather"], h: 30, g: 3, ...foe }, { play: ["Gather"], h: 30, g: 3 }), a = row(s, 0), b = row(s, 1), c = row(s, 2), cost = play.reduce((t, n) => t + ET.playCost(n), 0);
  return { s, gold: a.g1 - a.g0 + cost, hearts: a.h1 - a.h0, hit: b.h0 - b.h1, hitAll: b.h0 - b.h1 === c.h0 - c.h1, won: !!s.winner && s.winner.ids.includes(0) }; };
const S = "Strike", D = "Shield", G = "Gather", printed = JSON.parse(readFileSync(new URL("../tools/cards-print.json", import.meta.url)));
const safe = card => round({ play: [card], h: 3, g: 5 }, { play: [S], h: 3, g: 5 }, { play: [S, S], h: 3, g: 5 }).players[0].h >= 3;

test("what is printed on the cards is the engine's text, and no line breaks a thought", () => {
  assert.deepEqual(Object.keys(printed).sort(), Object.keys(ET.INFO).sort());
  for (const [n, lines] of Object.entries(printed)) {
    const c = ET.INFO[n], words = [c.text || "Starting card.", c.oneUse && "After played: Remove from the game."].filter(Boolean).join(" "); assert.equal(lines.join(" "), words, n);
    // a sentence always starts on a line of its own, and so does what follows a "played" condition
    for (const l of lines) { assert.doesNotMatch(l, /\. \S/, `${n}: "${l}" holds the end of one sentence and the start of the next`); assert.doesNotMatch(l, /played[^:]*: \S/, `${n}: "${l}"`); }
  }
});
test("the cards do what is printed on them", () => {
  for (const n in printed) {
    const r = me([n], { picks: {} }), m = ET.INFO[n].move; assert.equal(r.hit, m === S && n !== "Hired Blades" ? 1 : 0, n); if (r.hit) assert.ok(r.hitAll, n);
    assert.equal(safe(n), m === D, n + " blocks"); if (!ET.INFO[n].throne) assert.ok(!r.won, n);
  }
  assert.ok(me([D], { h: 3, foe: { play: ["Assassin"], g: 9 } }).hearts < 0, "a Shield doesn't stop a card you can't block");
  assert.equal(me(["Assassin"], { foe: { play: [D] } }).hit, 1, "a Shield can't block the Assassin"); assert.equal(me([S], { foe: { play: [D] } }).hit, 0);
  assert.equal(me(["Battle Standard", S]).hit, 2); assert.equal(me(["Battle Standard", S, S]).hit, 4);
  assert.equal(me(["Plunder", S]).gold, 3); assert.equal(me(["Plunder", "Battle Standard"]).gold, 2);
  assert.equal(me(["Levy", D]).gold, 2); assert.equal(me(["Levy"]).gold, 0);
  assert.equal(me(["Infirmary"]).hearts, 2);
  assert.equal(me(["Harvest"]).hearts, 0); assert.equal(me(["Harvest", "Levy"]).hearts, 1); assert.equal(me(["Harvest", "Harvest"]).hearts, 2); assert.equal(me(["Harvest", D]).hearts, 0);
  assert.equal(me(["Hired Blades"]).hit, 0); assert.equal(me(["Hired Blades", "Hired Blades"]).hit, 20, "each of two");
  assert.equal(me(["Toll Gate"]).gold, 3); assert.equal(me(["Toll Gate"], { keep: [S, G], picks: { "Toll Gate#discard": [0] } }).s.players[0].hand.length, 1, "Toll Gate discards a card");
  assert.equal(me(["War Loan"]).gold, 2); assert.equal(me(["War Loan", G]).gold, 7); assert.equal(me(["War Loan", "Toll Gate"]).gold, 5);
  // the Thrones, met and just missed
  const T = "The Conqueror's Throne"; assert.ok(me([T, S, S]).won); assert.ok(!me([T, S]).won);
  assert.ok(round({ play: ["The Castle Throne"], h: 5, g: 5 }, { play: [D], h: 2 }, { play: [D], h: 2 }).winner); assert.ok(!round({ play: ["The Castle Throne"], h: 4, g: 5 }, { play: [D], h: 2 }, { play: [D], h: 2 }).winner);
  assert.ok(me(["The Chest Throne"], { g: 15 }).won); assert.ok(!me(["The Chest Throne"], { g: 14 }).won);
  // one use
  for (const n in printed) { const s = me([n]).s; assert.equal(s.players[0].disc.includes(n), !ET.INFO[n].oneUse, n + " stays or goes"); }
});

test("every lord and crest has a face in every mood", () => {
  for (const id in ROSTER) for (const mood of ["calm", "smug", "hurt", "angry", "out"]) for (const crop of ["face", "bust"]) { const s = P.portrait(id, { mood, crop }); assert.match(s, /^<svg/); assert.doesNotMatch(s, /NaN|undefined/, id + mood); }
  for (const id in ROSTER) assert.ok(P.BACK[id], id);
  for (const c of ["stag", "raven", "lion", "wolf", "boar", "swan"]) assert.match(P.crest(c), /^<svg/);
});

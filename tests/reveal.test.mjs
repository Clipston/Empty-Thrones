// What the reveal says about a round, against what happened in it.
import test from "node:test";
import assert from "node:assert/strict";
import { plan, partner } from "../js/reveal.js";
import { round } from "./helpers.mjs";
const eq = assert.equal;

test("the card that set off an 'If played with' bonus is named, and nothing is named when there was none", () => {
  eq(partner(["Plunder"], "Plunder"), null); eq(partner(["Plunder", "Battle Standard"], "Plunder"), null); eq(partner(["Plunder", "Plunder"], "Plunder"), null); eq(partner(["Plunder", "Assassin"], "Plunder"), "Assassin");
  eq(partner(["Levy"], "Levy"), null); eq(partner(["Levy", "Shield"], "Levy"), "Shield"); eq(partner(["Levy", "Levy"], "Levy"), "Levy");
  eq(partner(["War Loan", "Toll Gate"], "War Loan"), null); eq(partner(["War Loan", "Gather"], "War Loan"), "Gather");
  eq(partner(["Harvest", "Shield"], "Harvest"), null); eq(partner(["Harvest", "The Castle Throne"], "Harvest"), "The Castle Throne"); eq(partner(["Harvest", "Harvest"], "Harvest"), "Harvest");
  eq(partner(["Hired Blades", "Gather"], "Hired Blades"), null); eq(partner(["Assassin"], "Assassin"), undefined, "a card without an 'if'");
});
test("a bonus is named exactly when the rules gave it", () => {
  for (const [card, mates] of [["Plunder", ["Strike", "Assassin", "Battle Standard", "Plunder"]], ["Levy", ["Shield", "Harvest", "Levy"]], ["War Loan", ["Gather", "Toll Gate", "Hired Blades", "War Loan"]], ["Harvest", ["Shield", "Levy", "Harvest", "Infirmary"]]])
    for (const play of [[card], ...mates.map(m => [card, m])]) {
      const g = round({ g: 9, play }, { play: ["Shield"] }), got = g.reveal.events.some(e => e.seat === 0 && e.card === card && (e.type === "heal" || e.type === "gold" && !e.base));
      eq(partner(play, card) !== null, got, play.join(" + "));
    }
});
test("a shared Throne win names everyone who won, after a skip too", () => {
  const g = round({ g: 15, play: ["The Chest Throne"] }, { g: 13, h: 9, play: ["The Conqueror's Throne", "Assassin", "Battle Standard"] }, { h: 9 }); eq(g.winner.tie, true);
  assert.deepEqual(plan(g.reveal).win.seats, [0, 1]);
});

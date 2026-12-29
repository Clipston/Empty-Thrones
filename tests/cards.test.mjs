// Each card's rule, from what is printed on it.
import test from "node:test";
import assert from "node:assert/strict";
import ET from "../js/engine.js";
import { table, round, row, events } from "./helpers.mjs";
const eq = assert.equal, same = assert.deepEqual;
const hearts = g => g.players.map(p => p.h), gold = g => g.players.map(p => p.g);
const won = (g, ids, card) => { eq(g.phase, "over"); same(g.winner.ids, ids); eq(g.winner.card ?? null, card ?? null); };
const goesOn = g => { eq(g.phase, "buy"); eq(g.winner, null); };
// lords start each case with 3 hearts and 3 gold unless it says otherwise

test("a new game: 3 hearts, 3 gold, one Strike, Shield and Gather; 13 cards in each faction deck", () => {
  for (let n = 2; n <= 6; n++) {
    const g = ET.newGame(Array(n).fill("x"), { seed: n });
    for (const p of g.players) { same([p.h, p.g, p.hand, p.deck, p.disc], [3, 3, ["Strike", "Shield", "Gather"], [], []]); eq(p.rivals.length, n - 1); }
    for (const f of ET.FACTIONS) { eq(g.decks[f].length, 13); assert.ok(g.decks[f].every(c => ET.INFO[c].fac === f)); eq(g.decks[f].filter(c => ET.INFO[c].throne).length, 1); }
  }
  const g = ET.newGame(["a", "b"], { seed: 1, start: [{ h: 5 }, { g: 0 }] });
  same([hearts(g), gold(g)], [[5, 3], [3, 0]]);
});

test("Strike: each other player who didn't play a Shield loses 1 heart", () => {
  const g = round({ play: ["Strike"] }, { play: ["Gather"] }, { play: ["Shield"] }, { play: ["Strike"] });
  same(hearts(g), [2, 1, 3, 2]);
  same(gold(g), [2, 5, 3, 2]);   // 1 gold to play a Strike
  eq(events(g, "block").length, 2);
});
test("Shield: you lose no hearts, however many Strike", () => {
  const g = round({ play: ["Shield"] }, { play: ["Strike"] }, { play: ["Strike"] }, { play: ["Strike"] });
  eq(g.players[0].h, 3); eq(row(g, 0).taken, 0);
});
test("Gather: gain 2 gold", () => { const g = round({ play: ["Gather"] }, { play: ["Shield"] }); same(gold(g), [5, 3]); });
test("a Strike doesn't hit the lord who played it, or a lord who is already out", () => {
  const g = round({ play: ["Strike"] }, { out: true }, { play: ["Gather"] });
  same(hearts(g), [3, 0, 2]); eq(events(g, "hit").length, 1); same(g.reveal.rows.map(r => r.id), [0, 2]);
});

test("what you may play: one card, or any number of one faction that you can pay for", () => {
  const p = table({ g: 3, hand: ["Strike", "Assassin", "Plunder", "Gather"] }, {}).players[0], ok = i => ET.legalPlay(p, i).ok;
  assert.ok(ok([0]) && ok([3]) && ok([0, 2]) && ok([0, 1, 2]));
  assert.ok(!ok([0, 3]), "two factions"); assert.ok(!ok([]), "nothing"); assert.ok(!ok([0, 0]), "the same card twice"); assert.ok(!ok([4]) && !ok([-1]), "a card that isn't there");
  p.g = 2; assert.ok(ok([1]) && !ok([0, 1]), "costs are added up"); p.g = 0; assert.ok(!ok([0]) && ok([2]) && ok([3]));
  same(ET.legalSets(p), [[2], [3]]);
});
test("you pay before you gain: gold from the same turn can't pay for the play", () => {
  const p = table({ g: 1, hand: ["Assassin", "Plunder"] }, {}).players[0];
  assert.ok(!ET.legalPlay(p, [0]).ok); assert.ok(!ET.legalPlay(p, [0, 1]).ok);
});
test("a play that isn't allowed does nothing, and the cards stay in hand", () => {
  const g = table({ g: 0, hand: ["Strike", "Shield", "Gather"] }, { hand: ["Gather"] });
  ET.resolveCards(g, [{ idxs: [0] }, { idxs: [0] }]);
  same(g.players[0].hand, ["Strike", "Shield", "Gather"]); same(hearts(g), [3, 3]); same(row(g, 0).cards, []);
});
test("can't afford anything: the hand is discarded, and you sit the round out", () => {
  const g = table({ g: 0, hand: ["Strike", "Assassin", "Levy"], deck: ["Gather", "Shield", "Plunder"] }, { hand: ["Strike", "Shield", "Gather"] });
  same(ET.legalSets(g.players[0]), []);
  ET.resolveCards(g, [{ idxs: [] }, { idxs: [0] }]);
  same(g.players[0].disc, ["Strike", "Assassin", "Levy"]); same(events(g, "stuck")[0].cards, ["Strike", "Assassin", "Levy"]);
  eq(g.players[0].h, 2, "and Strikes still land");
  ET.buyAll(g); ET.endRound(g);
  same(g.players[0].hand, ["Gather", "Shield", "Plunder"]);
});

test("two Strikes in one play each take a heart", () => {
  const g = round({ play: ["Strike", "Strike"] }, {}, { play: ["Shield"] });
  same(hearts(g), [3, 1, 3]); eq(events(g, "hit").length, 2); eq(events(g, "block").length, 2); eq(g.players[0].g, 1);
});

test("Assassin: 2 gold, goes through a Shield, leaves the game", () => {
  const g = round({ play: ["Assassin"] }, { play: ["Shield"] }, {});
  same(hearts(g), [3, 2, 2]); eq(g.players[0].g, 3, "pays 2, gains 2"); same(g.gone, ["Assassin"]); same(g.players[0].disc, []);
  same(events(g, "hit").map(e => [e.to, e.n, e.pierce]), [[1, 1, true], [2, 1, false]]); eq(events(g, "block").length, 0);
});
test("Assassin with a Strike: the Shield stops only the Strike", () => {
  const g = round({ play: ["Assassin", "Strike"] }, { play: ["Shield"] }, {});
  same(hearts(g), [3, 2, 1]);
});

test("Battle Standard alone is a Shield: it blocks and deals nothing", () => {
  const g = round({ play: ["Battle Standard"] }, { play: ["Strike"] }); same(hearts(g), [3, 3]);
});
test("Battle Standard: +1 damage on each of your Strikes, and you're still shielded", () => {
  same(hearts(round({ play: ["Battle Standard", "Strike"] }, {}, { play: ["Strike"] })), [3, 0, 1]);   // the lord in the middle loses 2 to this Strike and 1 to the other
  const g = round({ play: ["Battle Standard", "Strike", "Strike"] }, { h: 9 }, { h: 9, play: ["Shield"] });
  same(hearts(g), [3, 5, 9]); same(events(g, "hit").map(e => e.n), [2, 2]);
});
test("Battle Standard: the bonus goes through a Shield with an Assassin", () => {
  const g = round({ play: ["Battle Standard", "Assassin", "Strike"] }, { h: 9, play: ["Shield"] }, { h: 9 });
  same(hearts(g), [3, 7, 5]);
});
test("two Battle Standards: +2 on each Strike", () => {
  same(hearts(round({ play: ["Battle Standard", "Battle Standard", "Strike"] }, { h: 9 })), [3, 6]);
});
test("Battle Standard helps only the lord who played it", () => {
  same(hearts(round({ h: 9, play: ["Battle Standard", "Strike"] }, { h: 9, play: ["Strike"] }, { h: 9 })), [9, 7, 6]);
});

test("Plunder: 2 gold; 1 more with a Strike", () => {
  eq(round({ play: ["Plunder"] }, {}).players[0].g, 5);
  eq(round({ play: ["Plunder", "Strike"] }, {}).players[0].g, 5, "pays 1, gains 3");
  eq(round({ play: ["Plunder", "Plunder"] }, {}).players[0].g, 7);
  eq(round({ play: ["Plunder", "Plunder", "Strike"] }, {}).players[0].g, 8);
  eq(round({ play: ["Plunder", "Battle Standard"] }, {}).players[0].g, 5, "a Shield isn't a Strike");
  eq(round({ play: ["Plunder"] }, { play: ["Strike"] }).players[0].g, 5, "another lord's Strike doesn't count");
});

test("Levy: a Strike; 2 gold with another card", () => {
  let g = round({ play: ["Levy"] }, {}); same([hearts(g), gold(g)], [[3, 2], [2, 5]]);
  eq(round({ play: ["Levy", "Shield"] }, {}).players[0].g, 4, "pays 1, gains 2");
  g = round({ play: ["Levy", "Levy"] }, {}); same([hearts(g), g.players[0].g], [[3, 1], 5]);
  eq(round({ play: ["Levy"] }, { play: ["Shield"] }).players[1].h, 3, "a Shield blocks it");
});

test("Harvest: 2 gold; 1 heart with a Strike or another Gather", () => {
  const at = (...play) => { const p = round({ play }, { play: ["Shield"] }).players[0]; return [p.h, p.g]; };
  same(at("Harvest"), [3, 5]);
  same(at("Harvest", "Shield"), [3, 5]);
  same(at("Harvest", "Levy"), [4, 6]);
  same(at("Harvest", "Harvest"), [5, 7]);
  same(at("Harvest", "Harvest", "Levy"), [5, 8]);
});

test("Infirmary: 2 hearts, a Shield, no discard, then it leaves the game", () => {
  const g = round({ play: ["Infirmary"], keep: ["Strike", "Gather"], picks: { "Infirmary#discard": [1] } }, { play: ["Strike"] });
  eq(g.players[0].h, 5, "there's no cap on hearts"); same(g.players[0].hand, ["Strike", "Gather"]); same(g.players[0].disc, []); same(g.gone, ["Infirmary"]);
  same(events(g, "discard"), []);
});
test("two Infirmaries: 4 hearts, and the hand stays whole", () => {
  const g = round({ play: ["Infirmary", "Infirmary"], keep: ["Strike", "Gather", "Shield"] }, {});
  eq(g.players[0].h, 7); same(g.players[0].hand, ["Strike", "Gather", "Shield"]); same(g.gone, ["Infirmary", "Infirmary"]);
});
test("the words on the cards: If played with, and the faction names", () => {
  const t = c => ET.INFO[c].text;
  eq(t("Plunder"), "If played with a Strike: Gain 1 additional gold."); eq(t("Levy"), "If played with another card: Gain 2 additional gold.");
  eq(t("Harvest"), "If played with a Strike or another Gather: Gain 1 heart."); eq(t("War Loan"), "If played with another Gather: Gain 3 additional gold.");
  eq(t("Hired Blades"), "If played with another Strike: +9 additional damage. If played without another Strike: No damage."); eq(t("Infirmary"), "Gain 2 hearts.");
  same(ET.FACTIONS, ["Helmet", "Castle", "Chest"]); for (const c in ET.INFO) assert.ok(!/^With|\b(Iron|Stone)\b/.test(t(c) + c), c);
});

test("Toll Gate: a Shield, 3 gold, and a discard that isn't optional", () => {
  const go = picks => round({ play: ["Toll Gate"], keep: ["Strike", "Gather"], picks }, { play: ["Strike"] });
  const g = go({ [ET.discardKey("Toll Gate")]: [1] });
  same([g.players[0].h, g.players[0].g, g.players[0].hand, g.players[0].disc], [3, 6, ["Strike"], ["Gather", "Toll Gate"]]); same(g.gone, []);
  for (const picks of [{}, { "Toll Gate#discard": [7] }, { "Toll Gate#discard": [""] }]) same(go(picks).players[0].hand, ["Gather"], "no good pick: the first card goes");
  const alone = round({ play: ["Toll Gate"] }, {}).players[0]; same([alone.g, alone.disc], [6, ["Toll Gate"]]);
});
test("two Toll Gates that both pick the same card still discard two", () => {
  const g = round({ play: ["Toll Gate", "Toll Gate"], keep: ["Strike", "Shield"], picks: { "Toll Gate#discard": [1], "Toll Gate#discard#2": [1] } }, {});
  same(g.players[0].hand, []); eq(g.players[0].g, 9);
});

test("War Loan: 2 gold; 3 more with another Gather; leaves the game either way", () => {
  let g = round({ play: ["War Loan"] }, {}); eq(g.players[0].g, 5); same(g.gone, ["War Loan"]);
  g = round({ play: ["War Loan", "Gather"] }, {}); eq(g.players[0].g, 10); same(g.gone, ["War Loan"]); same(g.players[0].disc, ["Gather"]);
  eq(round({ play: ["War Loan", "War Loan"] }, {}).players[0].g, 13);
  eq(round({ play: ["War Loan", "Toll Gate"] }, {}).players[0].g, 8, "a Shield isn't a Gather");
});

test("Hired Blades alone: no damage, and it still costs 1", () => {
  const g = round({ play: ["Hired Blades"] }, {}); same([hearts(g), g.players[0].g], [[3, 3], 2]); eq(events(g, "fizzle").length, 1); eq(events(g, "hit").length, 0);
  same(hearts(round({ play: ["Hired Blades", "Gather"] }, {})), [3, 3], "a Gather isn't another Strike");
});
test("two Hired Blades: 10 damage each, but a Shield still blocks them", () => {
  const g = round({ play: ["Hired Blades", "Hired Blades"] }, { h: 25 }, { play: ["Shield"] });
  same(hearts(g), [3, 5, 3]); same(events(g, "hit").map(e => e.n), [10, 10]);
});

test("The Conqueror's Throne: 2 damage to one player wins", () => {
  won(round({ play: ["The Conqueror's Throne", "Strike", "Strike"] }, { h: 5 }, { play: ["Shield"] }), [0], "The Conqueror's Throne");
  won(round({ play: ["The Conqueror's Throne", "Battle Standard", "Assassin"] }, { h: 5, play: ["Shield"] }, { h: 5, play: ["Shield"] }), [0], "The Conqueror's Throne");
});
test("The Conqueror's Throne just missed: 1 damage each to two players, or 2 blocked", () => {
  const g = round({ play: ["The Conqueror's Throne", "Strike"] }, { h: 5 }, { h: 5 }); goesOn(g); eq(g.players[0].g, 4, "it's still a Gather");
  goesOn(round({ play: ["The Conqueror's Throne", "Strike", "Strike"] }, { play: ["Shield"] }));
  goesOn(round({ play: ["The Conqueror's Throne"] }, { h: 5 }, { h: 9, play: ["Strike", "Strike"] }));
});
test("The Conqueror's Throne: damage counts even if the player heals it back", () => {
  won(round({ play: ["The Conqueror's Throne", "Assassin", "Battle Standard"] }, { h: 3, play: ["Infirmary"] }), [0], "The Conqueror's Throne");
});
test("The Castle Throne: 3 more hearts than each other player, at the end of the turn", () => {
  won(round({ h: 5, play: ["The Castle Throne"] }, { h: 3 }), [0], "The Castle Throne");   // its own Strike makes the third
  won(round({ h: 4, play: ["The Castle Throne", "Infirmary"] }, { h: 3, play: ["Shield"] }, { h: 3, play: ["Strike"] }), [0], "The Castle Throne");
  goesOn(round({ h: 5, play: ["The Castle Throne"] }, { h: 3, play: ["Shield"] }));
  goesOn(round({ h: 5, play: ["The Castle Throne"] }, { h: 2 }, { h: 3, play: ["Shield"] }));
  goesOn(round({ h: 5, play: ["The Castle Throne"] }, { h: 3, play: ["Strike"] }));
  won(round({ h: 3, play: ["The Castle Throne", "Infirmary"] }, { h: 9, out: true }, { h: 3 }), [0], "The Castle Throne");   // a lord who's out isn't counted
});
test("The Chest Throne: 15 gold at the end of the turn wins, 14 doesn't", () => {
  won(round({ g: 15, play: ["The Chest Throne"] }, {}), [0], "The Chest Throne");
  goesOn(round({ g: 14, play: ["The Chest Throne"] }, {}));
  won(round({ g: 13, play: ["The Chest Throne", "Gather"] }, {}), [0], "The Chest Throne");
  goesOn(round({ g: 14, play: ["The Chest Throne", "Hired Blades"] }, {}));
  goesOn(round({ g: 20, play: ["Gather"], keep: ["The Chest Throne"] }, {}));   // it has to be played
});
test("a lord knocked out this turn can't win with a Throne", () => {
  const g = round({ g: 20, h: 1, play: ["The Chest Throne"] }, { play: ["Assassin"] }, { play: ["Shield"] });
  eq(g.players[0].alive, false); goesOn(g);
});

test("a heal saves a lord from a hit: hearts change all at once", () => {
  const g = round({ h: 1, play: ["Infirmary"] }, { play: ["Assassin", "Strike"] }, { play: ["Assassin"] });
  same([g.players[0].h, g.players[0].alive, row(g, 0).taken, row(g, 0).out], [1, true, 2, false]); eq(events(g, "knockout").length, 0);
  eq(round({ h: 1, play: ["Harvest", "Levy"] }, { play: ["Strike"] }).players[0].h, 1);
});
test("knocked out at 0 hearts; hearts never go below 0; the round goes on for the rest", () => {
  const g = round({ play: ["Strike", "Strike"] }, { h: 1 }, { play: ["Shield"] });
  same([g.players[1].h, g.players[1].alive], [0, false]); same(events(g, "knockout").map(e => e.seat), [1]); goesOn(g); same(g.buyOrder, [0, 2]);
});
test("the last lord standing wins", () => {
  const g = round({ play: ["Strike"] }, { h: 1 }); won(g, [0], null); eq(g.winner.tie, false); assert.match(g.winner.how, /last lord standing/);
});
test("when the last lords fall together, the most gold wins; the same gold shares it", () => {
  let g = round({ h: 1, g: 6, play: ["Strike"] }, { h: 1, g: 4, play: ["Strike"] }); won(g, [0], null); eq(g.winner.tie, false);
  g = round({ h: 1, play: ["Strike"] }, { h: 1, play: ["Strike"] }); won(g, [0, 1], null); eq(g.winner.tie, true);
  g = round({ h: 1, g: 9, play: ["Strike"] }, { out: true, g: 50 }, { h: 1, g: 4, play: ["Strike"] }); won(g, [0], null);   // only those who fell now
});
test("two Throne winners: more gold wins, equal gold shares the win", () => {
  let g = round({ g: 15, play: ["The Chest Throne"] }, { g: 5, h: 9, play: ["The Conqueror's Throne", "Assassin", "Battle Standard"] }, { h: 9 });
  won(g, [0], "The Chest Throne");
  g = round({ g: 15, play: ["The Chest Throne"] }, { g: 16, h: 9, play: ["The Conqueror's Throne", "Assassin", "Battle Standard"] }, { h: 9 });   // ends on 18
  won(g, [1], "The Conqueror's Throne"); eq(g.winner.tie, false);
  g = round({ g: 15, play: ["The Chest Throne"] }, { g: 13, h: 9, play: ["The Conqueror's Throne", "Assassin", "Battle Standard"] }, { h: 9 });   // 13 - 2 + 2 + 2
  won(g, [0, 1], "The Chest Throne"); eq(g.winner.tie, true); same(events(g, "win")[0].seats, [0, 1]);
});

const buying = (...lords) => round(...lords.map(l => ({ play: ["Shield"], ...l })));
test("buying: 2 gold for the top card of a face-down deck, into your hand, once a round", () => {
  const g = buying({ g: 5, keep: ["Strike", "Gather"] }, { g: 5 }), top = g.decks.Castle[0], p = g.players[0];
  assert.ok(ET.canBuy(g, p)); eq(ET.canBuy(g, g.players[1]), false, "one lord at a time inside the engine");
  eq(ET.buy(g, p, "Castle"), top); same([p.g, p.hand, g.decks.Castle.length], [3, ["Strike", "Gather", top], 12]);
  eq(ET.buy(g, p, "Castle"), null, "only one"); eq(p.g, 3);
  same(g.buyLog, [{ name: "Ada", id: 0, fac: "Castle", card: top, paid: 2 }]);
});
test("buying: not with less than 2 gold, and not from an empty deck", () => {
  eq(ET.canBuy(...(g => [g, g.players[0]])(buying({ g: 1 }, {}))), false);
  const g = buying({ g: 5 }, {}); g.decks.Chest = [];
  assert.ok(!ET.canBuy(g, g.players[0], "Chest") && ET.canBuy(g, g.players[0], "Helmet")); eq(ET.buy(g, g.players[0], "Chest"), null); eq(g.players[0].g, 5);
  g.decks.Helmet = []; g.decks.Castle = []; eq(ET.canBuy(g, g.players[0]), false);
});
test("buying together: everyone who wants a card gets one; passing costs nothing", () => {
  const g = buying({ g: 5 }, { g: 5 }, { g: 1 }); g.players.forEach(p => { p.human = true; });
  const [first, second] = g.decks.Helmet;
  ET.buyAll(g, p => "Helmet"); same(g.buyLog.map(b => [b.id, b.card]), [[0, first], [1, second]]); same(gold(g), [3, 3, 1]); eq(g.phase, "buy", "the round ends when the session says so");
  const h = buying({ g: 5 }, { g: 5 }); h.players.forEach(p => { p.human = true; }); ET.buyAll(h, () => null); same([h.buyLog, gold(h)], [[], [5, 5]]);
});
test("drawing: up to 3 cards at the end of the round, from the top of your deck", () => {
  const g = round({ play: ["Strike"], keep: ["Shield"] }, {}); g.players[0].deck = ["Levy", "Harvest", "Plunder"];
  ET.buyAll(g, () => null); g.players[0].hand = ["Shield"]; ET.endRound(g);
  same([g.players[0].hand, g.players[0].deck, g.round, g.phase], [["Shield", "Levy", "Harvest"], ["Plunder"], 2, "choose"]);
});
test("a card you bought counts towards the 3, and a fuller hand draws nothing", () => {
  const p = table({ hand: ["Strike", "Shield", "Gather", "Levy"], deck: ["Plunder"] }, {}).players[0]; ET.drawUp(p);
  same([p.hand.length, p.deck], [4, ["Plunder"]]);
});
test("an empty deck: the discard pile is shuffled into a new one, only when it's needed", () => {
  const p = table({ hand: ["Strike"], deck: ["Levy"], disc: ["Shield", "Gather", "Plunder"] }, {}).players[0]; ET.drawUp(p);
  eq(p.hand[1], "Levy", "the rest of the deck comes first"); eq(p.hand.length, 3); eq(p.disc.length, 0);
  same([...p.hand.slice(2), ...p.deck].sort(), ["Gather", "Plunder", "Shield"]);
  const q = table({ hand: ["Strike", "Shield"], deck: ["Levy"], disc: ["Gather"] }, {}).players[0]; ET.drawUp(q); same([q.deck, q.disc], [[], ["Gather"]]);
  const r = table({ hand: ["Strike"], deck: [], disc: [] }, {}).players[0]; ET.drawUp(r); same(r.hand, ["Strike"], "nothing left to draw");
});
test("cards that leave the game never come back", () => {
  for (const [card, one] of ET.CARDS.map(c => [c[0], c[4]])) {
    const g = round({ g: 9, play: [card] }, { h: 30, play: ["Gather"] }, { h: 30, play: ["Gather"] });
    eq(g.gone.includes(card), one, card); eq(g.players[0].disc.includes(card), !one, card);
  }
  same(ET.CARDS.filter(c => c[4]).map(c => c[0]), ["Assassin", "Infirmary", "War Loan"]);
});

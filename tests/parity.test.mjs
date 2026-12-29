// js/engine.js must play exactly as the playtest's own engine did, but for what was changed on purpose (v132):
//   Infirmary no longer makes you discard; new faction and Throne names; "If played with" on the cards.
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import NEW from "../js/engine.js";
import { NAMES, lcg } from "./helpers.mjs";
const OLD = createRequire(import.meta.url)("./fixtures/playtest-engine.cjs");

delete OLD.DISCARD.Infirmary;   // the rule that changed: from here on both engines play it the new way
const RENAMED = [["The Stone Throne", "The Castle Throne"], ["The Golden Throne", "The Chest Throne"], ['"Iron"', '"Helmet"'], ['"Stone"', '"Castle"'], ['"Gold"', '"Chest"']];
const now = o => JSON.parse(RENAMED.reduce((s, [a, b]) => s.replaceAll(a, b), JSON.stringify(o)));
const TEXT = /^(If played w|With)|^Gain 2 hearts/;   // the cards whose wording changed; tests/cards.test.mjs has their texts

const GAMES = +process.env.PARITY_GAMES || 400;   // for each number of lords and each way of playing
// what the video game added, and nothing else
const same = g => { const { reveal, winner, ...rest } = g; const { events, ...rv } = reveal || {}; const { card, ...w } = winner || {}; return { ...rest, reveal: reveal && rv, winner: winner && w }; };
const agree = (a, b, what) => { const x = same(a), y = now({ ...same(b), v: a.v }); if (JSON.stringify(x) !== JSON.stringify(y)) assert.deepStrictEqual(x, y, what); };

// any play at all, legal or not, with any discard picks
function wild(p, r) {
  const n = Math.floor(r() * 4), idxs = [], picks = {};
  const legal = NEW.legalSets(p);
  if (legal.length && r() < 0.9) idxs.push(...legal[Math.floor(r() * legal.length)]);
  else for (let i = 0; i < n; i++) idxs.push(Math.floor(r() * 5) - (r() < 0.1 ? 1 : 0));
  for (const c in NEW.DISCARD) for (const k of [1, 2]) if (r() < 0.7) picks[NEW.discardKey(c, k)] = [r() < 0.1 ? "" : Math.floor(r() * 4) - (r() < 0.1 ? 1 : 0)];
  return { idxs, picks };
}
const bots = (E, g) => { const plays = []; for (const p of g.players) if (p.alive) plays[p.id] = E.botChoose(g, p); return plays; };

test("the cards and numbers are the playtest's, wording and names aside", () => {
  const words = o => JSON.parse(JSON.stringify(now(o), (k, v) => typeof v === "string" && TEXT.test(v) ? "(reworded)" : v));
  for (const k of ["CARDS", "INFO", "BASE", "COPIES", "SHOP", "START", "DISCARD", "BOOST", "UNBLOCKABLE", "START_HEARTS", "START_GOLD", "BUY", "HAND", "COIN_GOAL", "STONE_LEAD", "WARLORD_DMG"])
    assert.deepStrictEqual(words(NEW[k]), words(OLD[k]), k);
});

for (let n = 2; n <= 6; n++) for (const way of ["bots", "wild", "in steps"])
  test(`${n} lords, ${way}: ${GAMES} games match the playtest, round by round`, () => {
    let over = 0;
    for (let seed = 1; seed <= GAMES; seed++) {
      const names = NAMES.slice(0, n), s = seed * 7919 + n;
      const what = () => `seed ${s}, ${n} lords, round ${b.round}`;
      const a = NEW.newGame(names, { seed: s, allBots: true }), r = lcg(s ^ 0x5bd1e995);
      const b = OLD.newGame(names, { seed: s, allBots: true });
      agree(a, b, what());
      for (let t = 0; t < 300 && b.phase !== "over"; t++) {
        // the two engines each have their own random numbers, started from the same seed: any slip shows as a different state
        let pa, pb;
        if (way === "wild") { pa = []; for (const p of a.players) if (p.alive) pa[p.id] = wild(p, r); pb = structuredClone(pa); }
        else { pa = bots(NEW, a); pb = bots(OLD, b); assert.deepStrictEqual(pa, pb, "bots chose differently: " + what()); }
        if (way === "in steps") { NEW.resolveCards(a, pa); if (a.phase === "buy") { NEW.buyAll(a); NEW.endRound(a); } }   // as the sessions do it
        else NEW.resolve(a, pa);
        OLD.resolve(b, pb);
        agree(a, b, what());
      }
      if (b.phase === "over") over++;
    }
    assert.ok(over > GAMES * 0.9, `only ${over} of ${GAMES} games ended`);
  });

import test from "node:test";
import assert from "node:assert/strict";
import ET from "../js/engine.js";
import { install, inside as I } from "../js/ai.js";

const LEVELS = Object.keys(I.LEVELS), PERSONAS = [undefined, ...Object.keys(I.PERSONAS)];
const dice = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const newGame = (n, seed, ai, opts = {}) => { const g = ET.newGame(Array.from({ length: n }, (_, i) => "L" + i), { seed, allBots: true, ...opts }); g.players.forEach((p, i) => { p.ai = ai(i); }); return g; };
const KING = { ...I.KING }, cleanUp = () => { I.setRandom(null); Object.assign(I.KING, KING); };
install(ET);

test("every play and buy is legal, for every level and persona, and g is never changed", () => {
  I.KING.worlds = 24;
  const roll = dice(7); let plays = 0, buys = 0;
  for (let k = 0; k < 420; k++) {
    const level = LEVELS[k % 3], start = k % 4 ? undefined : Array.from({ length: 5 }, () => ({ h: 1 + Math.floor(roll() * 7), g: Math.floor(roll() * 16) }));
    const g = newGame(2 + k % 4, k, i => ({ level, persona: PERSONAS[(k + i) % PERSONAS.length] }), { start });
    while (g.phase !== "over" && g.round < 40) {
      const chosen = [], before = JSON.stringify(g);
      for (const p of ET.alive(g)) {
        const c = ET.hooks.play(g, p), sets = ET.legalSets(p); chosen[p.id] = c; plays++;
        if (!sets.length) assert.deepEqual(c.idxs, []); else assert.ok(ET.legalPlay(p, c.idxs).ok, `${level} played ${c.idxs.map(i => p.hand[i])} with ${p.g} gold`);
        const left = p.hand.length - c.idxs.length, used = Object.values(c.picks).map(x => x[0]);
        assert.ok(used.every(i => Number.isInteger(i) && i >= 0 && i < left) && new Set(used).size === used.length, "discards come from what's left in hand");
        assert.equal(used.length, Math.min(left, c.idxs.filter(i => p.hand[i] in ET.DISCARD).length), "a discard is named whenever one is due");
      }
      assert.equal(JSON.stringify(g), before);
      ET.resolveCards(g, chosen);
      if (g.phase === "over") break;
      ET.buyAll(g); buys += g.buyLog.length;
      assert.ok(g.players.every(p => p.g >= 0 && g.buyLog.filter(b => b.id === p.id).length <= 1));
      ET.endRound(g);
    }
  }
  cleanUp();
  assert.ok(plays > 5000 && buys > 3000, `${plays} plays, ${buys} buys`);
});

test("odd positions: big hands, empty decks, no gold, unknown level or persona", () => {
  const roll = dice(11);
  for (let k = 0; k < 3000; k++) {
    const g = newGame(2 + k % 4, k, () => ({ level: ["squire", "knight", "king", "duke"][k % 4], persona: ["brute", "nobody"][k % 2] }));
    g.round = 1 + k % 9;
    for (const f of ET.FACTIONS) g.decks[f].length = Math.floor(roll() * 14);
    for (const p of g.players) { const some = n => Array.from({ length: n }, () => I.NAMES[Math.floor(roll() * 15)]); p.h = 1 + Math.floor(roll() * 9); p.g = Math.floor(roll() * 20); p.hand = some(Math.floor(roll() * 6)); p.deck = some(Math.floor(roll() * 5)); p.disc = some(Math.floor(roll() * 5)); }
    const plays = g.players.map(p => { const c = ET.hooks.play(g, p); if (c.idxs.length) assert.ok(ET.legalPlay(p, c.idxs).ok); else assert.equal(ET.legalSets(p).length, 0); return c; });
    ET.resolve(g, plays);
  }
});

test("lords without p.ai play as the playtest's bots", () => {
  const run = hooked => { ET.hooks.play = null; ET.hooks.buy = null; if (hooked) install(ET); const g = ET.newGame(["a", "b", "c"], { seed: 5, allBots: true }), log = [];
    while (g.phase !== "over") { const pl = []; for (const p of ET.alive(g)) pl[p.id] = (ET.hooks.play || ET.botChoose)(g, p); ET.resolve(g, pl); log.push(g.reveal.rows.map(r => [r.cards, r.g1])); } return log; };
  const a = run(false), b = run(true); assert.deepEqual(a, b);
});

// ---------- honesty ----------
// run fn while everything lord p can't see is replaced by nonsense, then put it back
function blindfold(g, p, fn, nonsense) {
  const kept = [], swap = (o, k, v) => { kept.push([o, k, o[k]]); o[k] = v; };
  for (const f of ET.FACTIONS) swap(g.decks, f, nonsense(g.decks[f]));
  for (const q of g.players) if (q !== p) { swap(q, "hand", nonsense(q.hand)); swap(q, "deck", nonsense(q.deck)); if (q.ai) swap(q, "ai", { level: "secret", persona: "secret" }); }
  swap(p, "deck", p.deck.slice().reverse().sort(() => Math.random() - 0.5));   // it knows its own cards, not their order
  if (g.phase === "buy") swap(g, "buyLog", g.buyLog.map(b => ({ ...b, card: "?" })));
  try { return fn(); } finally { for (const [o, k, v] of kept.reverse()) o[k] = v; }
}
const garbage = a => a.map(() => "a hidden card");
test("honest: hidden cards replaced by nonsense change neither what a lord sees nor what it does", () => {
  I.KING.ms = 1e9; I.KING.worlds = 32;   // no clock, so that both runs think equally long
  let looks = 0;
  try {
    for (let k = 0; k < 150; k++) {
      // the same game twice from the same seeds: in the second, each lord decides blindfolded
      const open = [], games = [false, true].map(blind => {
        const n = 2 + k % 4, g = newGame(n, 900 + k, i => ({ level: LEVELS[(k + i) % 3], persona: PERSONAS[(k * 3 + i) % PERSONAS.length] })), log = [];
        I.setRandom(dice(k));
        const ask = (p, hook) => { const fn = () => [JSON.stringify(I.buildView(g, p)), hook(g, p)]; const [v, c] = blind ? blindfold(g, p, fn, garbage) : fn(); log.push(v, JSON.stringify(c)); return c; };
        while (g.phase !== "over" && g.round < 25) {
          const pl = []; for (const p of ET.alive(g)) pl[p.id] = ask(p, ET.hooks.play);
          ET.resolveCards(g, pl); if (g.phase === "over") break;
          for (; g.buyPos < g.buyOrder.length; g.buyPos++) { const p = g.players[g.buyOrder[g.buyPos]]; let f; while ((f = ask(p, ET.hooks.buy))) ET.buy(g, p, f); }
          ET.endRound(g);
        }
        return log;
      });
      looks += games[0].length / 2; assert.deepEqual(games[1], games[0]);
    }
  } finally { cleanUp(); }
  assert.ok(looks > 2000, `${looks} decisions`);
});
test("honest: dealing the hidden cards again leaves the view as it was, even when a game is picked up half way", () => {
  const mix = a => a.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]); let seen = 0;
  for (let k = 0; k < 120; k++) {
    const g = newGame(4, k, () => ({ level: "knight" }));
    for (let r = 0; r < 2 + k % 8 && g.phase !== "over"; r++) { const pl = []; for (const p of ET.alive(g)) pl[p.id] = ET.hooks.play(g, p); ET.resolve(g, pl); }
    if (g.phase === "over") continue;
    const p = ET.alive(g)[0], again = structuredClone(g), me = again.players[p.id];
    for (const q of again.players) if (q !== me) {   // hand and deck change places; bought cards change places with their faction's deck
      const all = mix(q.hand.concat(q.deck)).map(c => { if (ET.INFO[c].start) return c; const d = again.decks[ET.INFO[c].fac]; if (!d.length) return c; const i = Math.floor(Math.random() * d.length), x = d[i]; d[i] = c; return x; });
      q.hand = all.slice(0, q.hand.length); q.deck = all.slice(q.hand.length);
    }
    for (const f of ET.FACTIONS) again.decks[f] = mix(again.decks[f]);
    me.deck = mix(me.deck);
    assert.deepEqual(I.buildView(again, me), I.buildView(structuredClone(g), p)); seen++;
  }
  assert.ok(seen > 60);
});
test("counting cards agrees with the truth", () => {
  let right = 0, all = 0;
  for (let k = 0; k < 60; k++) {
    const g = newGame(4, 50 + k, () => ({ level: "knight" }));
    while (g.phase !== "over" && g.round < 20) {
      const pl = []; for (const p of ET.alive(g)) pl[p.id] = ET.hooks.play(g, p);
      const v = I.buildView(g, ET.alive(g)[0]);
      for (const l of v.rivals) { const q = g.players[l.id]; assert.equal(l.sure.reduce((a, b) => a + b) + l.drawn, q.hand.length); assert.equal(l.pool.reduce((a, b) => a + b) - l.drawn, q.deck.length);
        l.sure.forEach((n, c) => { if (n && c < I.NAMES.length) { all += n; right += Math.min(n, q.hand.filter(x => x === I.NAMES[c]).length); } }); }
      ET.resolve(g, pl);
    }
  }
  assert.ok(right / all > 0.93, `${right} of ${all} cards placed in a hand were there`);
});

// ---------- the rules as the king pictures them ----------
test("the king's quick reckoning of a round matches the engine", () => {
  I.setNet(new Array(I.PARAMS).fill(0));   // rates every unfinished game 0.5
  const roll = dice(3), d = n => Math.floor(roll() * n); let won = 0;
  try {
    for (let k = 0; k < 12000; k++) {
      const g = newGame(2 + k % 4, k, () => null);
      for (const p of g.players) { p.h = 1 + d(6); p.g = d(18); p.hand = Array.from({ length: 1 + d(3) }, () => I.NAMES[d(15)]); }
      const pick = g.players.map(p => { const o = I.options({ me: { h: p.h, g: p.g, hand: p.hand.map(c => I.ID[c]) } }); return o[d(o.length)]; });
      if (!pick.every(Boolean)) continue;
      const [me, ...rest] = g.players, gold = o => o.play.gain - o.play.pay; pick[0].sums = new Float32Array(I.MH);
      const foes = rest.map((p, i) => ({ h: p.h, left: 0, play: pick[i + 1].play, gold: p.g + gold(pick[i + 1]), sums: new Float32Array(I.OH) }));
      const g1 = me.g + gold(pick[0]), v = I.outcome(pick[0], me, foes, foes.length);
      ET.resolveCards(g, pick.map(I.toPlay)); if (g.winner) won++;
      assert.equal(v, g.winner ? (g.winner.ids.includes(0) ? 1 / g.winner.ids.length : 0) : me.alive ? 0.5 : 0);
      assert.equal(me.g, g1); rest.forEach((p, i) => { assert.equal(foes[i].left, p.h); assert.equal(foes[i].gold, p.g); });
    }
  } finally { I.learned(); }
  assert.ok(won > 500);
});

// ---------- manners and wits ----------
const at = (level, hand, me = {}, others = [{}, {}, {}], round = 6) => {
  const g = newGame(others.length + 1, 1, () => ({ level })); g.round = round; const p = g.players[0];
  Object.assign(p, { hand, deck: [], disc: [], h: 3, g: 5 }, me); others.forEach((o, i) => Object.assign(g.players[i + 1], o)); return [g, p];
};
const often = (n, fn) => { let t = 0; for (let i = 0; i < n; i++) if (fn()) t++; return t / n; };
const plays = ([g, p], card) => often(200, () => ET.hooks.play(g, p).idxs.some(i => p.hand[i] === card));
test("squires go easy on a person at first", t => {
  let hits = 0, twice = 0, out = 0;
  for (let k = 0; k < 600; k++) {
    const g = newGame(4, k, i => i ? { level: "squire", persona: PERSONAS[(k + i) % PERSONAS.length] } : null); g.players[0].human = true;
    for (let r = 1; r <= 4 && g.phase !== "over"; r++) {
      const pl = [{ idxs: [ET.INFO[g.players[0].hand[0]].pc > g.players[0].g ? 1 : 0], picks: {} }]; let lost = 0;   // plays whatever comes first
      for (const p of ET.alive(g)) if (p.id) pl[p.id] = ET.hooks.play(g, p);
      const h = g.players[0].h; ET.resolveCards(g, pl); lost = h - g.players[0].h; hits += lost;
      assert.ok(r > 1 || !lost, "no Strikes on the first round"); if (!g.players[0].alive) out++; if (lost > 1) twice++;
      if (g.phase === "over" || out && !g.players[0].alive) break;
      ET.buyAll(g, () => null); ET.endRound(g);
    }
  }
  t.diagnostic(`600 four-round openings against 3 squires: ${hits} hearts lost, ${twice} times two at once, out ${out} times`);
  assert.ok(hits / 600 < 1 && twice < 60 && out < 12);
});
test("nobody plays a lone Hired Blades with something better in hand; nobody misses a sure Chest Throne", () => {
  for (const level of LEVELS) {
    const [g, p] = at(level, ["Hired Blades", "Gather", "Shield"]);
    assert.ok(often(200, () => String(ET.hooks.play(g, p).idxs) === "0") <= (level === "king" ? 0.03 : 0), level);
    assert.ok(plays(at(level, ["The Chest Throne", "Strike", "Gather"], { g: 14, h: 3 }), "The Chest Throne") > 0.8, level);
  }
});
test("lords are not predictable: a king's opening isn't always the same", () => {
  const seen = new Set(); for (let k = 0; k < 200; k++) { const g = newGame(4, k, () => ({ level: "king" })); seen.add(String(ET.hooks.play(g, g.players[0]).idxs)); }
  assert.ok(seen.size >= 2, [...seen].join(" | "));
});

test("games end: patience runs out", t => {
  let longest = 0;
  for (let k = 0; k < 2400; k++) {
    const level = k % 2 ? "knight" : "squire", g = newGame(k % 4 < 2 ? 2 : 4, k, i => ({ level, persona: k % 3 ? undefined : PERSONAS[(k + i) % PERSONAS.length] }));
    while (g.phase !== "over" && g.round < 200) { const pl = []; for (const p of ET.alive(g)) pl[p.id] = ET.hooks.play(g, p); ET.resolve(g, pl); }
    longest = Math.max(longest, g.round);
  }
  t.diagnostic(`longest of 2,400 games: ${longest} rounds`); assert.ok(longest <= 75);
  // two lords with a pile of hearts and gold, late on
  for (const level of LEVELS) for (let k = 0; k < 12; k++) {
    const g = newGame(2, k, () => ({ level }), { start: [{ h: 9, g: 100 }, { h: 9, g: 100 }] }); g.round = 60;
    while (g.phase !== "over" && g.round < 140) { const pl = []; for (const p of ET.alive(g)) pl[p.id] = ET.hooks.play(g, p); ET.resolve(g, pl); }
    assert.equal(g.phase, "over", level);
  }
});

test("speed: a round of five kings", t => {
  const run = games => { let ms = 0, rounds = 0, worst = 0; for (let k = 0; k < games; k++) { const g = newGame(5, k, () => ({ level: "king" })); while (g.phase !== "over" && g.round < 30) { const t0 = performance.now(), pl = []; for (const p of ET.alive(g)) pl[p.id] = ET.hooks.play(g, p); ET.resolveCards(g, pl); if (g.phase === "buy") ET.buyAll(g); const d = performance.now() - t0; if (ET.alive(g).length >= 4) { ms += d; rounds++; worst = Math.max(worst, d); } if (g.phase === "buy") ET.endRound(g); } } return [ms / rounds, worst]; };
  const [mean, worst] = run(12); t.diagnostic(`${mean.toFixed(1)} ms a round on average, ${worst.toFixed(1)} ms at worst`);
  assert.ok(mean < 60, `${mean} ms a round`);
});

test("honest: what someone buys this round stays unknown until everyone has bought, the first purchase too", () => {
  for (const level of LEVELS) for (let k = 0; k < 30; k++) {
    const views = [null, ...ET.FACTIONS].map(f => {
      const g = newGame(3, k, () => ({ level })); g.players[0].human = true;
      ET.resolveCards(g, g.players.map(p => ({ idxs: [p.hand.indexOf("Gather")], picks: {} })));
      if (f) ET.buy(g, g.players[0], f);
      return I.buildView(g, g.players[1]);
    });
    // the pile it came from is public in the engine's count; which lord took it is not
    for (const v of views) { assert.equal(v.lords[0].first, -1); delete v.decks; }
    for (const v of views) assert.deepEqual(v, views[0]);
  }
});
test("a king never lets a sure win go, however late it is", t => {
  t.after(cleanUp); I.KING.worlds = 24;
  for (const round of [2, 26, 39, 60]) for (const persona of PERSONAS) for (let k = 0; k < 12; k++) {
    const g = newGame(3, k, () => ({ level: "king", persona })), p = g.players[1]; I.setRandom(dice(k + 1));
    g.round = round; p.g = 15; p.hand = ["The Chest Throne", "Strike", "Levy"]; p.disc = ["Shield", "Gather"]; g.decks.Chest = g.decks.Chest.filter(c => c !== "The Chest Throne"); g.decks.Castle.splice(g.decks.Castle.indexOf("Levy"), 1);
    const c = ET.hooks.play(g, p); assert.ok(c.idxs.map(i => p.hand[i]).includes("The Chest Throne"), `round ${round}, ${persona}`);
  }
});
test("squires go easy on everyone who shares the screen, not only the first", t => {
  t.after(cleanUp); I.setRandom(dice(5));
  for (let k = 0; k < 400; k++) {
    const g = newGame(4, k, () => ({ level: "squire" })); g.round = 3 + k % 2; g.players[0].human = g.players[1].human = true; g.players[1].h = 1;
    for (const p of g.players.slice(2)) assert.ok(!ET.hooks.play(g, p).idxs.some(i => p.hand[i] === "Strike"), "a Strike at a last heart in round " + g.round);
  }
});

// The rival lords' minds: three levels (squire, knight, king) and a temperament (persona) on top of any level.
//
// How it stays honest: every decision is made from a *view* (buildView), a plain object holding only what that lord
// could know at the table: its own cards, everyone's hearts, gold, discard piles and card counts, what has been
// played, and which faction decks cards were bought from. Nothing after buildView ever sees `g`.
// tests/ai.test.mjs replaces every hidden card with nonsense and checks that no decision changes.
//
//   squire  sees the obvious plays and makes ordinary mistakes; goes easy on a person in the first rounds
//   knight  the playtest's bot, rewritten to work from a view
//   king    deals out many possible hands for its rivals, plays the round against each, and rates where that leaves it
//           with a small value network trained by self-play (the weights are at the end of this file)
import CORE from "./engine.js";

// ---------- cards as numbers ----------
const NAMES = CORE.CARDS.map(c => c[0]), N = NAMES.length;                 // 15 cards
const ID = Object.fromEntries(NAMES.map((n, i) => [n, i]));
const FACS = CORE.FACTIONS;                                               // Helmet, Castle, Chest
const FAC = NAMES.map(n => FACS.indexOf(CORE.INFO[n].fac));
const MOVE = NAMES.map(n => CORE.INFO[n].move);
const PC = NAMES.map(n => CORE.INFO[n].pc);
const ONE_USE = NAMES.map(n => CORE.INFO[n].oneUse);
const IS_START = NAMES.map(n => CORE.INFO[n].start);
const IS_THRONE = NAMES.map(n => CORE.INFO[n].throne);
const COPIES = NAMES.map(n => CORE.COPIES[n] || 0);
const DECK_SIZE = FACS.map((_, f) => COPIES.reduce((t, k, c) => t + (FAC[c] === f ? k : 0), 0));
const SHIELD = ID["Shield"], STANDARD = ID["Battle Standard"], BLADES = ID["Hired Blades"],
  LOAN = ID["War Loan"], INFIRMARY = ID["Infirmary"], CONQ = ID["The Conqueror's Throne"], STONE = ID["The Castle Throne"], GOLDEN = ID["The Chest Throne"];
const TOK = N;                 // N + f: "a card from faction f's deck, not seen yet"
const SLOTS = N + 3;
const { HAND, BUY, COIN_GOAL, STONE_LEAD, WARLORD_DMG } = CORE;

let rand = Math.random;        // our own dice: the engine's are never touched
const setRandom = fn => { rand = fn || Math.random; };
const pickIndex = w => { let t = 0; for (const x of w) t += x; let r = rand() * t; for (let i = 0; i < w.length; i++) { r -= w[i]; if (r <= 0) return i; } return w.length - 1; };
const bell = () => (rand() + rand() + rand() - 1.5) * 2;   // about -2..2, mostly near 0
const softmax = (vals, T) => { const m = Math.max(...vals); return vals.map(v => Math.exp((v - m) / T)); };
const tally = (list, size = N) => { const a = new Array(size).fill(0); for (const c of list) { const i = ID[c]; if (i != null) a[i]++; } return a; };
const total = a => { let t = 0; for (let i = 0; i < a.length; i++) t += a[i]; return t; };

// What a set of cards does when played together. Nothing on the cards depends on what the others play,
// apart from Shields stopping the damage that can be blocked, so each set needs working out only once.
const PLAYS = new Array(4096);
const keyOf = cards => { const s = cards.length > 1 ? cards.slice().sort((a, b) => a - b) : cards; return s[0] | ((s.length > 1 ? s[1] : 15) << 4) | ((s.length > 2 ? s[2] : 15) << 8); };
const NOTHING = { cards: [], n: 0, pay: 0, gain: 0, heal: 0, soft: 0, sure: 0, all: 0, strikes: 0, gathers: 0, shield: false, conq: false, stone: false, golden: false, discards: 0 };
function describe(cards) {
  const n = cards.length, strikes = cards.filter(c => MOVE[c] === "Strike"), gathers = cards.filter(c => MOVE[c] === "Gather").length, has = c => cards.includes(c);
  const names = cards.map(c => NAMES[c]);
  let shared = 0, soft = 0, sure = 0, gain = 0, heal = 0, pay = 0, discards = 0;
  const boost = c => CORE.BOOST[NAMES[c]] && (!CORE.BOOST_IF[NAMES[c]] || CORE.BOOST_IF[NAMES[c]]([], names)) ? CORE.BOOST[NAMES[c]] : 0;
  for (const c of cards) { pay += PC[c]; if (MOVE[c] !== "Strike") shared += boost(c); if (NAMES[c] in CORE.DISCARD) discards++; }
  for (const c of strikes) {
    if (CORE.NO_DMG_ALONE[NAMES[c]] && strikes.length < 2) continue;
    const d = 1 + shared + boost(c);
    if (CORE.UNBLOCKABLE[NAMES[c]]) sure += d; else soft += d;
  }
  for (const c of cards) {
    if (MOVE[c] === "Gather") gain += 2;
    switch (NAMES[c]) {
      case "Infirmary": heal += 2; break;
      case "Harvest": if (strikes.length || gathers >= 2) heal += 1; break;
      case "Levy": if (n >= 2) gain += 2; break;
      case "Assassin": gain += 2; break;
      case "Plunder": if (strikes.length) gain += 1; break;
      case "War Loan": if (gathers >= 2) gain += 3; break;
      case "Toll Gate": gain += 3; break;
    }
  }
  return { cards, n, pay, gain, heal, soft, sure, all: soft + sure, strikes: strikes.length, gathers, shield: cards.some(c => MOVE[c] === "Shield"),
    conq: has(CONQ), stone: has(STONE), golden: has(GOLDEN), discards, ironStrikes: strikes.filter(c => FAC[c] === 0).length,
    golds: cards.filter(c => FAC[c] === 2).length, once: cards.filter(c => ONE_USE[c]).length };
}
const playOf = cards => { const k = keyOf(cards); return PLAYS[k] || (PLAYS[k] = describe(cards.slice().sort((a, b) => a - b))); };

// ---------- what the table has seen ----------
// Counting cards, as a careful lord would. For each lord: `sure` = in hand (known cards, or unseen buys by faction),
// `pool` = the last reshuffled discard pile, of which `drawn` cards are in hand and the rest are the deck.
// Everything here comes from the reveal, the buy log, discard piles and counts.
const memories = new WeakMap();
const blank = () => new Array(SLOTS).fill(0);

// public counts; while lords are buying, purchases already made this round are not shown (buying is simultaneous)
function publicCounts(g, q) {
  let hand = q.hand.length, gold = q.g;
  if (g.phase === "buy") for (const b of g.buyLog) if (b.id === q.id) { hand--; gold += b.paid; }
  return { hand, deck: q.deck.length, gold };
}
// nothing remembered (a game picked up half way): start from what the table shows
function fresh(g, q) {
  const n = publicCounts(g, q), disc = tally(q.disc), sure = blank(), pool = blank();
  let left = n.hand + n.deck;
  if (g.round === 1 && g.phase === "choose" && !n.deck && !q.disc.length && n.hand === CORE.START.length) { for (const c of CORE.START) sure[ID[c]]++; return { sure, pool, drawn: 0, disc, bought: [0, 0, 0] }; }
  for (let c = 0; c < N && left; c++) if (IS_START[c] && !disc[c]) { pool[c]++; left--; }
  const bought = [0, 0, 0]; let f = q.fac ? FACS.indexOf(q.fac) : -1;
  for (let c = 0; c < N; c++) if (!IS_START[c]) bought[FAC[c]] += disc[c];
  if (f < 0) f = bought.indexOf(Math.max(...bought));
  pool[TOK + f] += left; bought[f] += left;
  return settle({ sure, pool, drawn: n.hand, disc, bought });
}
// once the whole pool is drawn, it is all in hand
function settle(l) {
  if (l.drawn && l.drawn >= total(l.pool)) { for (let i = 0; i < SLOTS; i++) { l.sure[i] += l.pool[i]; l.pool[i] = 0; } l.drawn = 0; }
  return l;
}
function leavesHand(l, c) {
  const t = TOK + FAC[c], n = total(l.pool);
  if (l.sure[c]) { l.sure[c]--; return true; }
  const share = l.drawn && n ? l.drawn / n : 0;
  const a = l.pool[c] * share, b = IS_START[c] ? 0 : l.sure[t] * COPIES[c] / DECK_SIZE[FAC[c]], d = IS_START[c] ? 0 : l.pool[t] * share * COPIES[c] / DECK_SIZE[FAC[c]];
  if (!a && !b && !d) return false;
  if (a >= b && a >= d) { l.pool[c]--; l.drawn--; } else if (b >= d) l.sure[t]--; else { l.pool[t]--; l.drawn--; }
  return true;
}
function seeReveal(m, g) {
  if (!g.reveal || g.reveal.round !== m.round) return false;
  let ok = true;
  for (const row of g.reveal.rows) { const l = m.lords[row.id]; if (!l) return false; for (const n of row.cards) { const c = ID[n]; ok = leavesHand(l, c) && ok; if (!ONE_USE[c]) l.disc[c]++; } }
  for (const e of g.reveal.events) {
    if (e.type === "discard") { ok = leavesHand(m.lords[e.seat], ID[e.card]) && ok; m.lords[e.seat].disc[ID[e.card]]++; }
    if (e.type === "stuck") for (const n of e.cards) { ok = leavesHand(m.lords[e.seat], ID[n]) && ok; m.lords[e.seat].disc[ID[n]]++; }
  }
  return ok;
}
function seeBuysAndDraw(m, g) {
  for (const b of g.buyLog) { const l = m.lords[b.id], f = FACS.indexOf(b.fac); l.sure[TOK + f]++; l.bought[f]++; }
  for (const q of g.players) {
    const l = m.lords[q.id]; if (!q.alive) continue;
    settle(l);
    let hand = total(l.sure) + l.drawn, deck = total(l.pool) - l.drawn;
    while (hand < HAND) {
      if (!deck) { settle(l); if (!total(l.disc)) break; for (let c = 0; c < N; c++) { l.pool[c] = l.disc[c]; l.disc[c] = 0; } deck = total(l.pool); }
      l.drawn++; deck--; hand++;
    }
    settle(l);
  }
}
function remember(g) {
  let m = memories.get(g);
  if (!m) memories.set(g, m = { round: 0, phase: "", lords: [] });
  if (m.round === g.round && m.phase === g.phase) return m;
  let ok = m.round > 0;
  if (ok && m.phase === "choose" && (g.phase === "buy" ? g.round === m.round : g.round === m.round + 1)) { ok = seeReveal(m, g); m.phase = "buy"; }
  if (ok && m.phase === "buy" && g.phase === "choose" && g.round === m.round + 1) { seeBuysAndDraw(m, g); m.phase = "choose"; m.round++; }
  if (m.round !== g.round || m.phase !== g.phase) ok = false;
  m.round = g.round; m.phase = g.phase;
  for (const q of g.players) {   // where the count has gone wrong, start again from the table
    const l = m.lords[q.id], n = publicCounts(g, q), d = tally(q.disc);
    if (!q.alive && l) continue;
    if (!ok || !l || total(l.sure) + l.drawn !== n.hand || total(l.pool) - l.drawn !== n.deck || d.some((k, c) => k !== l.disc[c])) {
      const f = fresh(g, q); if (l && total(l.bought)) f.bought = l.bought; m.lords[q.id] = f;
    }
  }
  return m;
}

// Everything lord p may know, and nothing else. Decisions below take only this.
function buildView(g, p) {
  const m = remember(g), unseen = COPIES.slice();
  for (const n of g.gone) unseen[ID[n]]--;
  for (const n of p.hand) unseen[ID[n]]--;
  for (const n of p.deck) unseen[ID[n]]--;   // a lord knows which cards it owns, not their order: only tallies are kept
  const lords = g.players.map(q => {
    const l = m.lords[q.id], n = publicCounts(g, q), disc = tally(q.disc), mine = q.id === p.id;
    for (let c = 0; c < N; c++) unseen[c] -= disc[c] + (mine ? 0 : l.sure[c] + l.pool[c]);
    return { id: q.id, alive: q.alive, human: !!q.human, h: q.h, g: n.gold, handN: n.hand, deckN: n.deck, disc, sure: l.sure.slice(), pool: l.pool.slice(), drawn: l.drawn,
      bought: l.bought.slice(), /* a first purchase made this very round isn't on the table yet */ first: q.fac && (total(l.bought) || g.phase !== "buy" || !g.buyLog.some(b => b.id === q.id)) ? FACS.indexOf(q.fac) : -1, es: q.es, esh: q.esh, ega: q.ega, eub: q.eub };
  });
  for (let c = 0; c < N; c++) if (unseen[c] < 0) unseen[c] = 0;
  return { round: g.round, phase: g.phase, seat: p.id, me: { h: p.h, g: p.g, hand: p.hand.map(n => ID[n]), deck: tally(p.deck), disc: tally(p.disc) },
    lords, rivals: lords.filter(l => l.alive && l.id !== p.id && (!p.rivals || p.rivals.includes(l.id))), unseen, decks: FACS.map(f => g.decks[f].length) };
}

// ---------- the lord's own options ----------
// each different set of cards it can pay for, and for Toll Gate, each different discard
function options(view) {
  const hand = view.me.hand, k = Math.min(hand.length, 8), seen = new Set(), out = [];
  for (let m = 1; m < 1 << k; m++) {
    const idxs = [], cards = [], rest = []; let pay = 0, ok = true;
    for (let i = 0; i < hand.length; i++) if (m >> i & 1) { idxs.push(i); cards.push(hand[i]); pay += PC[hand[i]]; if (FAC[hand[i]] !== FAC[cards[0]]) ok = false; } else rest.push(hand[i]);
    if (!ok || pay > view.me.g) continue;
    const key = cards.slice().sort((a, b) => a - b).join();
    if (seen.has(key)) continue; seen.add(key);
    const play = cards.length <= 3 ? playOf(cards) : describe(cards), base = { idxs, cards, play, rest };
    if (!play.discards || !rest.length) out.push({ ...base, drop: [] });
    else if (play.discards >= rest.length) out.push({ ...base, drop: rest.map((_, i) => i) });
    else { const did = new Set(); for (let i = 0; i < rest.length; i++) { if (did.has(rest[i])) continue; did.add(rest[i]); const drop = [i]; for (let j = 0; drop.length < play.discards; j++) if (j !== i) drop.push(j); out.push({ ...base, drop }); } }
  }
  return out;
}
function toPlay(o) {
  const picks = {}, seen = {}; let k = 0;
  for (const c of o.cards) if (NAMES[c] in CORE.DISCARD) { seen[c] = (seen[c] || 0) + 1; if (k < o.drop.length) picks[CORE.discardKey(NAMES[c], seen[c])] = [o.drop[k++]]; }
  return { idxs: o.idxs, picks };
}

// ---------- the playtest's judgement ----------
// A few games would never end: two lords left behind their Shields, piling up hearts and gold. So patience runs out. Nearly every
// game is over by round 25; from then on, a little more each round, lords would rather Strike than Shield or heal.
const restless = round => Math.min(4, Math.max(0, round - 25) / 9);
const itch = p => 7 * Math.min(2, p.all) - 6 * (p.shield ? 1 : 0) - 3 * p.heal;   // times restless(), in the same units as judge()

// evaluate() and stratAdj() from the engine, on numbers. Knights play by it, and kings expect it of their rivals.
// w = what this lord knows of itself and its rivals: see situation()
function judge(play, w) {
  const { h, g } = w, hv = 1.4 + 4 / Math.max(1, h), Rs = w.rivals;
  let v = 0;
  if (play.all) {
    let pOut = 1, pWar = 0;
    for (let i = 0; i < Rs.length; i++) {
      const r = Rs[i], open = 1 - r.esh, shut = r.esh;
      v += (open * Math.min(play.all, r.h) + shut * Math.min(play.sure, r.h)) * 1.2;
      const ko = (play.all >= r.h ? open : 0) + (play.sure >= r.h ? shut : 0);
      v += ko * 7; pOut *= ko;
      const war = (play.all >= WARLORD_DMG ? open : 0) + (play.sure >= WARLORD_DMG ? shut : 0); if (war > pWar) pWar = war;
    }
    if (Rs.length) v += 300 * pOut;
    if (play.conq) { if (pWar >= 1) return 1e6; v += 400 * pWar; }
  }
  const gold = play.gain - play.pay;
  v -= 0.6 * play.once; v += 0.3 * Math.min(play.discards, w.handN - play.n);
  const incoming = play.shield ? w.eub : w.es;
  if (play.golden && g + gold >= COIN_GOAL && incoming < h) return 1e6;
  if (play.stone && Rs.length) { const mine = h + play.heal - incoming; let ok = true; for (const r of Rs) if (mine < r.h - play.sure + STONE_LEAD) ok = false; if (ok) v += 500; }
  v += gold * (w.golden ? 1.4 : w.bought < 4 ? 1.6 : w.bought < 8 ? 1.2 : 0.9) + play.heal * hv * (w.stone ? 1.3 : 0.8) - incoming * hv;
  if (incoming >= h) v -= 25;
  // how the playtest's lords like to play
  if (play.shield) v += 3;
  if (w.fac === 0 && play.ironStrikes) {
    if (play.ironStrikes < w.ironStrikes) v -= 4;
    if (play.ironStrikes === 1 && !play.cards.includes(STANDARD)) v -= 6;
    if (play.ironStrikes >= 2) v += 6 + 2 * (play.ironStrikes - 2);
  }
  if (w.fac === 2 && play.golds >= 2) v += 1.5 * (play.golds - 1);
  if (play.gathers < 2 && play.cards.includes(LOAN)) v -= 4;
  if (w.hasShield && h > 2 && play.cards.includes(INFIRMARY)) v -= 5;
  if (w.late) v += w.late * itch(play);
  return v;
}
// owned = tally of the lord's cards (unseen ones may be counted under their faction)
function situation(hand, h, g, owned, rivals, first, round) {
  let bought = 0, best = -1, most = 0; const per = [0, 0, 0];
  for (let c = 0; c < SLOTS; c++) if (owned[c] && !(c < N && IS_START[c])) { bought += owned[c]; if (c >= N) per[c - N] += owned[c]; else if (!IS_THRONE[c]) per[FAC[c]] += owned[c]; }
  for (let f = 0; f < 3; f++) if (per[f] > most) { most = per[f]; best = f; }
  let es = 0, eub = 0, irons = 0, hasShield = false;
  for (const r of rivals) { es += r.es; eub += r.eub; }
  for (const c of hand) { if (FAC[c] === 0 && MOVE[c] === "Strike") irons++; if (c === SHIELD) hasShield = true; }
  return { h, g, handN: hand.length, rivals, es, eub, bought, per, fac: best < 0 ? first : best, golden: !!owned[GOLDEN], stone: !!owned[STONE], ironStrikes: irons, hasShield, late: restless(round) };
}
const ownTally = view => { const a = blank(); for (const c of view.me.hand) a[c]++; for (let c = 0; c < N; c++) a[c] += view.me.deck[c] + view.me.disc[c]; return a; };
const mySituation = view => situation(view.me.hand, view.me.h, view.me.g, ownTally(view), view.rivals, view.lords[view.seat].first, view.round);
// a lone Hired Blades does nothing: not if there's anything else to play
const sensible = opts => { const ok = opts.filter(o => o.play.strikes >= 2 || !o.cards.includes(BLADES)); return ok.length ? ok : opts; };
// what to give up: a starting card of another faction first, a Throne last
const junk = (c, w) => (IS_THRONE[c] ? 99 : IS_START[c] ? (FAC[c] === w.fac ? 5 : 1) : 10) + (PC[c] > w.g + 2 ? -3 : 0);
const dropCost = (o, w) => { let t = 0; for (const i of o.drop) t += junk(o.rest[i], w); return t; };
// for each set of cards, only the discard that hurts least
function bestDrops(opts, w) {
  const by = new Map();
  for (const o of opts) { const k = o.idxs.join(), b = by.get(k); if (!b || dropCost(o, w) < dropCost(b, w)) by.set(k, o); }
  return [...by.values()];
}
const BEATS = FACS.map(f => FACS.indexOf(CORE.BEATS[f]));
// what each rival is building, from the buys everyone saw and the cards it has shown
const building = r => { let b = r.first, most = 0; for (let f = 0; f < 3; f++) if (r.bought[f] > most) { most = r.bought[f]; b = f; } return b; };

// ---------- temperaments ----------
// Leanings added to any level. fac: the faction it favours, buy: how strongly. strike/shield/coin/heal: how much more it
// likes that than a cool head would. big: likes several cards at once. throne: how hard it works for its Throne.
// wit: how often a knight of this temper stops to think like a king. It makes up for what the leanings cost, so that the
// everyday tempers win about equally often, and bosses somewhat more. hoard: how often it would rather keep its coin than buy.
// slip: how careless a squire of this temper is (1 = as any squire), again to keep them even.
const PERSONAS = {
  brute:     { fac: 0, buy: 1.3, strike: 4.0, shield: -1.0, coin: 0, heal: 0, big: 0.2, throne: 0, wit: 0.17, slip: 0.6 },
  warden:    { fac: 1, buy: 1.5, strike: -0.2, shield: 0.8, coin: 0, heal: 1.2, big: 0, throne: 0, wit: 0.16, slip: 1.6 },
  miser:     { fac: 2, buy: 1.2, strike: -0.8, shield: 0, coin: 0.5, heal: 0, big: 0.3, throne: 0, wit: 0, hoard: 0.25 },
  conqueror: { fac: 0, buy: 1.7, strike: 3.0, shield: -0.5, coin: 0, heal: 0, big: 0.8, throne: 1, wit: 0.28, slip: 0.5 },
  saint:     { fac: 1, buy: 2.0, strike: 0, shield: 0.6, coin: 0, heal: 1.8, big: 0, throne: 1, wit: 0.3, slip: 1.4 },
  magnate:   { fac: 2, buy: 2.0, strike: -0.8, shield: 0.3, coin: 0.6, heal: 0, big: 0.4, throne: 1, wit: 0.1 },
  schemer:   { fac: -1, buy: 1.8, strike: 0, shield: 0, coin: 0, heal: 0, big: 0, throne: 0, wit: 0.25 },
};
const PLAIN = { fac: -1, buy: 0, strike: 0, shield: 0, coin: 0, heal: 0, big: 0, throne: 0, wit: 0 };
const personaOf = ai => PERSONAS[ai && ai.persona] || PLAIN;
const THRONES = [CONQ, STONE, GOLDEN];
function leaning(per, o, view) {
  const p = o.play;
  let v = per.strike * Math.min(2, p.all) + (p.shield ? per.shield : 0) + per.coin * (p.gain - p.pay) + per.heal * Math.min(2, p.heal) + per.big * (p.n - 1);
  if (per.throne) {
    const t = THRONES[per.fac];
    if (o.drop.some(i => o.rest[i] === t)) v -= 6;
    if (o.rest.includes(t) && o.drop.every(i => o.rest[i] !== t)) {   // the Throne waits in hand: keep what will win with it
      if (t === CONQ && o.rest.some(c => FAC[c] === 0 && (c === STANDARD || MOVE[c] === "Strike"))) v += 0.8;
      if (t === GOLDEN) v += 0.15 * (p.gain - p.pay);
    }
  }
  return v;
}
// the lord a schemer watches: the person at the table, or whoever is doing best
function mark(view) {
  const ppl = view.rivals.filter(r => r.human);
  return (ppl.length ? ppl : view.rivals).slice().sort((a, b) => (b.h * 2 + b.g) - (a.h * 2 + a.g))[0] || null;
}
// the faction this lord would like to buy, in "likes" per faction
function tastes(per, view) {
  const v = [0, 0, 0];
  if (per === PERSONAS.schemer) { const m = mark(view), b = m ? building(m) : -1; if (b >= 0) for (let f = 0; f < 3; f++) if (BEATS[f] === b) v[f] += per.buy; }
  else if (per.fac >= 0) v[per.fac] += per.buy;
  return v;
}

// ---------- knight ----------
function knightPlay(view, per, T = 0.6) {
  const w = mySituation(view), opts = bestDrops(sensible(options(view)), w);
  if (!opts.length) return { idxs: [], picks: {} };
  const vals = opts.map(o => { const j = judge(o.play, w); return j >= 1e5 ? j : j + leaning(per, o, view); });
  const mx = Math.max(...vals);
  return toPlay(opts[mx >= 1e5 ? vals.indexOf(mx) : pickIndex(softmax(vals, T))]);
}
function knightBuy(view, per, skip = 0.05) {
  const open = [0, 1, 2].filter(f => view.decks[f] > 0), me = view.me;
  if (!open.length || me.g < BUY) return null;
  if (me.hand.includes(GOLDEN) && me.g >= COIN_GOAL - 6) return null;
  const w = mySituation(view), held = w.fac === 0 ? me.hand.filter(c => FAC[c] === 0 && MOVE[c] === "Strike") : [];
  if (held.length >= 2 && me.g - BUY < held.reduce((t, c) => t + PC[c], 0)) return null;
  if (rand() < skip + (per.hoard || 0)) return null;
  const like = tastes(per, view), built = w.fac >= 0 ? w.per[w.fac] : 0;
  const score = open.map(f => {
    let v = rand() * 0.6 + 1.2 * like[f];
    for (const r of view.rivals) { const b = building(r); if (b < 0) continue; if (BEATS[f] === b) v += 1; if (BEATS[b] === f) v -= 1; if (b === f) v -= 0.4; }
    if (f === w.fac) v += built >= 2 ? 3 : 0.8 * built;
    return v;
  });
  return FACS[open[score.indexOf(Math.max(...score))]];
}

// ---------- squire ----------
// Knows what the cards say and likes a shiny play, but doesn't count cards, forgets to look up at the table,
// and only sometimes thinks of playing cards together.
function squirePlay(view, per) {
  const w = mySituation(view), me = view.me;
  let opts = bestDrops(sensible(options(view)), w);
  if (!opts.length) return { idxs: [], picks: {} };
  const people = view.rivals.filter(r => r.human);
  if (people.length && view.round <= 4) {
    // Go easy at first. Bots choose apart, so at most one of them may Strike in an early round (its turn goes round the table),
    // none on the first two, and never for a big hit or a last heart.
    const bots = view.lords.filter(l => l.alive && !l.human).map(l => l.id), turn = bots[view.round % bots.length] === view.seat;
    const kind = sensible(bestDrops(options(view), w).filter(o => !o.play.all || (view.round > 2 && turn && o.play.all < Math.min(2, ...people.map(r => r.h)))));
    if (kind.length) opts = kind;
    else { const least = Math.min(...opts.map(o => o.play.all)); opts = opts.filter(o => o.play.all === least); }   // nothing but Strikes in hand
  }
  // a win on the table is never missed when it can't go wrong on its own cards
  const sure = opts.find(o => o.play.golden && me.g + o.play.gain - o.play.pay >= COIN_GOAL) || opts.find(o => o.play.sure && view.rivals.length && view.rivals.every(r => r.h <= o.play.sure));
  if (sure && rand() < 0.85) return toPlay(sure);
  if (rand() < 0.45 * (per.slip || 1)) { const one = opts.filter(o => o.play.n === 1); if (one.length) opts = one; }   // didn't think of playing two together
  const vals = opts.map(o => {
    const p = o.play; let v = 1.1 * (p.gain - p.pay) + 1.3 * Math.min(p.all, 3) + p.heal * (me.h <= 2 ? 2.5 : 1);
    if (p.shield) v += me.h <= 1 ? 4 : me.h === 2 ? 2.2 : 0.8;
    if (p.cards.includes(LOAN) && p.gathers < 2) v -= 2.5;
    if (p.cards.includes(INFIRMARY) && me.h >= 4) v -= 1.5;
    if (p.conq && p.all >= WARLORD_DMG) v += 4;
    else if (p.stone && view.rivals.every(r => me.h + p.heal >= r.h + STONE_LEAD)) v += 6;
    else if (p.conq && p.n === 1 || p.stone && p.n === 1) v -= 1;
    return v + 0.7 * leaning(per, o, view) + w.late * itch(p);
  });
  const T = 1.8 * (per.slip || 1), odds = softmax(vals, T), mx = Math.max(...vals);
  return toPlay(opts[pickIndex(odds.map((x, i) => mx - vals[i] > 4 ? 0 : x))]);   // mistakes, but no nonsense
}
function squireBuy(view, per) {
  const open = [0, 1, 2].filter(f => view.decks[f] > 0);
  if (!open.length || view.me.g < BUY) return null;
  if (view.me.hand.includes(GOLDEN) && view.me.g >= COIN_GOAL - 5) return null;
  if (rand() < (view.me.g <= 3 ? 0.3 : 0.15)) return null;   // keeps its coin now and then
  const like = tastes(per, view), first = view.lords[view.seat].first;
  return FACS[open[pickIndex(open.map(f => Math.exp(1.0 * like[f] + (f === first ? 0.8 : 0))))]];
}

// ---------- king ----------
// The value network: how likely is this lord to win from here? Two inputs are read side by side, the lord's own state and
// each rival's public state (the same weights for every rival, added up), then one more layer.
const MH = 32, OH = 16, TH = 32;
const HB = 7, GB = 10, LB = 8;   // hearts 0..6+, gold in bands, lead -3..+4
const goldBand = g => g < 5 ? g : g < 7 ? 5 : g < 10 ? 6 : g < 13 ? 7 : g < 15 ? 8 : 9;
const M_HAND = 0, M_DECK = N, M_DISC = 2 * N, M_H = 3 * N, M_G = M_H + HB, M_LEAD = M_G + GB, M_FOES = M_LEAD + LB, M_BOUGHT = M_FOES + 5, M_HANDN = M_BOUGHT + 1, M_DECKN = M_HANDN + 4, M_GLIN = M_DECKN + 1, M_HLIN = M_GLIN + 1, MI = M_HLIN + 1;
const O_SURE = 0, O_DRAWN = SLOTS, O_DECK = 2 * SLOTS, O_DISC = 3 * SLOTS, O_H = O_DISC + N, O_G = O_H + HB, O_HANDN = O_G + GB, O_DECKN = O_HANDN + 1, O_ES = O_DECKN + 1, O_ESH = O_ES + 1, O_EUB = O_ESH + 1, O_GLIN = O_EUB + 1, O_ONE = O_GLIN + 1, OI = O_ONE + 1;
const SIZES = { wm: MI * MH, bm: MH, wo: OI * OH, bo: OH, wt: (MH + OH) * TH, bt: TH, wv: TH, bv: 1 };
const PARAMS = Object.values(SIZES).reduce((a, b) => a + b, 0);
let net = null;
function setNet(flat) { if (!flat) { net = null; return; } net = {}; let at = 0; for (const k in SIZES) { net[k] = Float32Array.from(flat.slice(at, at + SIZES[k])); at += SIZES[k]; } }
// features go through `add(index, value)`, so training and play use one description
function mineStatic(add, hand, deck, disc, gold, bought) {
  let hn = 0, dn = 0;
  for (let c = 0; c < N; c++) { if (hand[c]) { add(M_HAND + c, hand[c]); hn += hand[c]; } if (deck[c]) { add(M_DECK + c, deck[c]); dn += deck[c]; } if (disc[c]) add(M_DISC + c, disc[c]); }
  add(M_G + goldBand(gold), 1); add(M_GLIN, gold / 10); add(M_HANDN + Math.min(3, hn), 1); add(M_DECKN, dn / 5); if (bought) add(M_BOUGHT, 1);
}
function mineLive(add, h, topRival, foes) { add(M_H + Math.min(6, h), 1); add(M_HLIN, h / 5); add(M_LEAD + Math.max(0, Math.min(7, h - topRival + 3)), 1); add(M_FOES + Math.min(4, foes), 1); }
function foeStatic(add, l) {
  const n = total(l.pool), s = n ? l.drawn / n : 0;
  for (let c = 0; c < SLOTS; c++) { if (l.sure[c]) add(O_SURE + c, l.sure[c]); if (l.pool[c]) { if (s) add(O_DRAWN + c, l.pool[c] * s); if (s < 1) add(O_DECK + c, l.pool[c] * (1 - s)); } }
  for (let c = 0; c < N; c++) if (l.disc[c]) add(O_DISC + c, l.disc[c]);
  add(O_G + goldBand(l.g), 1); add(O_GLIN, l.g / 10); add(O_HANDN, (total(l.sure) + l.drawn) / 3); add(O_DECKN, (n - l.drawn) / 5);
  add(O_ES, l.es); add(O_ESH, l.esh); add(O_EUB, l.eub); add(O_ONE, 1);
}
let acc = null; const addMine = (i, v) => { const w = net.wm, a = acc; for (let k = 0, j = i * MH; k < MH; k++, j++) a[k] += w[j] * v; };
const addFoe = (i, v) => { const w = net.wo, a = acc; for (let k = 0, j = i * OH; k < OH; k++, j++) a[k] += w[j] * v; };
const mid = new Float32Array(MH + OH), tmpM = new Float32Array(MH), tmpO = new Float32Array(OH);
// mine: the lord's own sums so far; foes: [{ sums, h }] for those still in
function rate(mine, h, foes, nf) {
  let top = 0; for (let i = 0; i < nf; i++) if (foes[i].left > top) top = foes[i].left;
  tmpM.set(mine); acc = tmpM; mineLive(addMine, h, top, countIn(foes, nf));
  for (let k = 0; k < MH; k++) mid[k] = tmpM[k] > 0 ? tmpM[k] : 0;
  for (let k = 0; k < OH; k++) mid[MH + k] = 0;
  for (let i = 0; i < nf; i++) {
    const f = foes[i]; if (f.left <= 0) continue;
    const j = (O_H + Math.min(6, f.left)) * OH, w = net.wo, s = f.sums;
    for (let k = 0; k < OH; k++) { const x = s[k] + w[j + k]; if (x > 0) mid[MH + k] += x; }
  }
  let out = net.bv[0]; const wt = net.wt, bt = net.bt, wv = net.wv;
  for (let t = 0, j = 0; t < TH; t++) { let x = bt[t]; for (let k = 0; k < MH + OH; k++, j++) x += wt[j] * mid[k]; if (x > 0) out += wv[t] * x; }
  return 1 / (1 + Math.exp(-out));
}
const countIn = (foes, nf) => { let n = 0; for (let i = 0; i < nf; i++) if (foes[i].left > 0) n++; return n; };
const mineSums = (hand, deck, disc, gold, bought) => { const a = Float32Array.from(net.bm); acc = a; mineStatic(addMine, hand, deck, disc, gold, bought); return a; };
const foeSums = (l, a) => { a.set(net.bo); acc = a; foeStatic(addFoe, l); return a; };

// deal a rival one hand it could be holding, given what's been seen. `left` = unseen cards still to deal, used up as we go
function deal(l, left, hand, from) {
  hand.length = 0; from.length = 0;
  for (let s = 0; s < SLOTS; s++) for (let k = l.sure[s]; k > 0; k--) { hand.push(s < N ? s : unseenCard(s - N, left)); from.push(s); }
  if (l.drawn) {
    const pool = l.pool.slice(); let n = total(pool);
    for (let k = 0; k < l.drawn; k++) { let r = Math.floor(rand() * n), s = 0; while (r >= pool[s]) r -= pool[s++]; pool[s]--; n--; hand.push(s < N ? s : unseenCard(s - N, left)); from.push(SLOTS + s); }
  }
}
function unseenCard(f, left) {
  let n = 0; for (let c = 0; c < N; c++) if (FAC[c] === f) n += left[c];
  if (!n) return f === 0 ? STANDARD : f === 1 ? ID["Harvest"] : ID["Toll Gate"];
  let r = Math.floor(rand() * n);
  for (let c = 0; c < N; c++) if (FAC[c] === f) { if (r < left[c]) { left[c]--; return c; } r -= left[c]; }
}
const sums2 = [], cards2 = [];
// what a rival would do with that hand: mostly the playtest's judgement, sometimes a whim
function guess(l, hand, w, whim, mood) {
  const n = Math.min(hand.length, 3); let m = 0, best = -1e9, pairOK = false;
  for (let b = 1; b < 1 << n; b++) {
    let first = -1, ok = true, pay = 0; const cs = [];
    for (let i = 0; i < n; i++) if (b >> i & 1) { const c = hand[i]; if (first < 0) first = FAC[c]; else if (FAC[c] !== first) ok = false; pay += PC[c]; cs.push(c); }
    if (!ok || pay > l.g) continue;
    const p = playOf(cs), lone = p.strikes < 2 && cs.includes(BLADES); if (!lone) pairOK = true;
    const v = lone ? -1e8 : judge(p, w) + (p.all ? mood[0] : 0) + (p.shield ? mood[1] : 0); cards2[m] = b; sums2[m++] = v; if (v > best) best = v;
  }
  if (!m) return -1;
  if (rand() < whim) { for (let t = 0; t < 4; t++) { const i = Math.floor(rand() * m); if (!pairOK || sums2[i] > -1e7) return cards2[i]; } }
  let t = 0; for (let i = 0; i < m; i++) t += sums2[i] = Math.exp((sums2[i] - best) / 0.6);
  let r = rand() * t; for (let i = 0; i < m; i++) { r -= sums2[i]; if (r <= 0) return cards2[i]; }
  return cards2[m - 1];
}

// Before each decision a king wonders how the table feels (fiercer or warier than usual, by up to about twice `moods`), all together
// and each rival alone, and how often they'll do something odd (`whim`). It keeps the king's play from being the same every
// time, and from leaning on one idea of its rivals. Lords who have kept on Striking, or Shielding, are expected to go on.
const KING = { worlds: 160, whim: 0.25, T: 0.012, moods: 2.5, ms: 30 };
const habit = (rate, usual) => Math.max(0, rate - usual) * 10;
// How the round would go with option o against these plays: 1 for a win, 0 for a loss or a knockout, a share for a tie, else the network's rating
function outcome(o, me, foes, nf) {
  const p = o.play; let hit = 0, conq = false;
  for (let i = 0; i < nf; i++) hit += p.shield ? foes[i].play.sure : foes[i].play.all;
  const h = Math.max(0, me.h - hit + p.heal), g = me.g + p.gain - p.pay;
  let up = 0, top = 0;
  for (let i = 0; i < nf; i++) {
    const f = foes[i], q = f.play, mine = q.shield ? p.sure : p.all; let in_ = mine;
    if (mine >= WARLORD_DMG) conq = true;
    for (let j = 0; j < nf; j++) if (j !== i) in_ += q.shield ? foes[j].play.sure : foes[j].play.all;
    f.left = Math.max(0, f.h - in_ + q.heal); if (f.left > 0) { up++; if (f.left > top) top = f.left; }
  }
  // wins: ties go to the most gold, then are shared
  let best = -1, n = 0, mineIn = false;
  const claim = (gold, me_) => { if (gold > best) { best = gold; n = 1; mineIn = me_; } else if (gold === best) { n++; if (me_) mineIn = true; } };
  if (!up && !h) { claim(g, true); for (let i = 0; i < nf; i++) claim(foes[i].gold, false); return mineIn ? 1 / n : 0; }
  if (h > 0 && (!up || (p.conq && conq) || (p.golden && g >= COIN_GOAL) || (p.stone && h >= top + STONE_LEAD))) claim(g, true);
  for (let i = 0; i < nf; i++) {
    const f = foes[i], q = f.play; if (f.left <= 0) continue;
    let win = up === 1 && !h || (q.golden && f.gold >= COIN_GOAL);
    if (!win && q.conq) { if ((p.shield ? q.sure : q.all) >= WARLORD_DMG) win = true; else for (let j = 0; j < nf; j++) if (j !== i && (foes[j].play.shield ? q.sure : q.all) >= WARLORD_DMG) win = true; }
    if (!win && q.stone) { let t = h; for (let j = 0; j < nf; j++) if (j !== i && foes[j].left > t) t = foes[j].left; win = f.left >= t + STONE_LEAD; }
    if (win) claim(f.gold, false);
  }
  if (n) return mineIn ? 1 / n : 0;
  return h > 0 ? rate(o.sums, h, foes, nf) : 0;
}
function kingValues(view, opts, cfg = KING) {
  const me = view.me, nf = view.rivals.length;
  for (const o of opts) {
    const hand = tally([]), disc = me.disc.slice();
    o.rest.forEach((c, i) => { if (o.drop.includes(i)) disc[c]++; else hand[c]++; });
    for (const c of o.cards) if (!ONE_USE[c]) disc[c]++;
    o.sums = mineSums(hand, me.deck, disc, me.g + o.play.gain - o.play.pay, false); o.value = 0;
  }
  // each rival as it sees the table
  const table = [bell() * cfg.moods, bell() * cfg.moods], whim = rand() * cfg.whim;
  const mine = view.lords[view.seat], foes = view.rivals.map(l => ({ l, h: l.h, left: 0, gold: 0, play: NOTHING, sums: new Float32Array(OH), hand: [], from: [], mood: [table[0] + bell() * cfg.moods / 2 + habit(l.es, 0.6), table[1] + bell() * cfg.moods / 2 + habit(l.esh, 0.75)],
    rivals: [...view.rivals.filter(x => x !== l), mine], owned: l.sure.map((k, i) => k + l.pool[i] + (i < N ? l.disc[i] : 0)) }));
  const t0 = performance.now(); let done = 0;
  for (; done < cfg.worlds; done++) {
    if (done >= 24 && !(done & 7) && performance.now() - t0 > cfg.ms) break;   // on a slow phone, fewer worlds
    const left = view.unseen.slice();
    for (const f of foes) {
      const l = f.l; deal(l, left, f.hand, f.from);
      const b = guess(l, f.hand, situation(f.hand, l.h, l.g, f.owned, f.rivals, l.first, view.round), whim, f.mood);
      const cs = []; let sure = l.sure, pool = l.pool, drawn = l.drawn, disc = l.disc.slice();
      if (l.sure.length) { sure = sure.slice(); pool = pool.slice(); }
      const gone = i => { const s = f.from[i]; if (s >= SLOTS) { pool[s - SLOTS]--; drawn--; } else sure[s]--; };
      if (b < 0) f.hand.forEach((c, i) => { gone(i); disc[c]++; });
      else for (let i = 0; i < f.hand.length; i++) if (b >> i & 1) { const c = f.hand[i]; cs.push(c); gone(i); if (!ONE_USE[c]) disc[c]++; }
      f.play = b < 0 ? NOTHING : playOf(cs); f.gold = l.g + f.play.gain - f.play.pay;
      if (f.play.discards && b >= 0) { let k = f.play.discards; for (let i = 0; i < f.hand.length && k; i++) if (!(b >> i & 1)) { gone(i); disc[f.hand[i]]++; k--; } }
      const s = f.play.strikes ? 1 : 0;
      foeSums({ sure, pool, drawn, disc, g: f.gold, es: 0.7 * l.es + 0.3 * s, esh: 0.7 * l.esh + (f.play.shield ? 0.3 : 0), eub: 0.7 * l.eub + (f.play.sure ? 0.3 : 0) }, f.sums);
    }
    for (const o of opts) o.value += outcome(o, me, foes, nf);
  }
  for (const o of opts) o.value /= done;
  return done;
}
function kingPlay(view, per, cfg = KING) {
  const opts = options(view);
  if (!opts.length) return { idxs: [], picks: {} };
  if (opts.length === 1) return toPlay(opts[0]);
  if (!net) return knightPlay(view, per, 0.3);
  kingValues(view, opts, cfg);
  const won = opts.find(o => o.value === 1); if (won) return toPlay(won);   // a win in every world it pictured: no leaning or impatience talks it out of that
  const late = restless(view.round), vals = opts.map(o => o.value + 0.008 * leaning(per, o, view) + 0.012 * late * itch(o.play));
  const mx = Math.max(...vals), best = opts[vals.indexOf(mx)];
  if (best.value > 0.98) return toPlay(best);   // it has won: no games now
  return toPlay(opts[pickIndex(softmax(vals, cfg.T).map((x, i) => mx - vals[i] > 0.05 ? 0 : x))]);
}
function kingBuyValues(view) {
  const me = view.me, foes = view.rivals.map(l => ({ left: l.h, sums: foeSums(l, new Float32Array(OH)) })), out = [];
  const hand = blank().slice(0, N); for (const c of me.hand) hand[c]++;
  const val = gold => rate(mineSums(hand, me.deck, me.disc, gold, true), me.h, foes, foes.length);
  out.push({ f: -1, value: val(me.g) });
  for (let f = 0; f < 3; f++) if (view.decks[f]) {
    let n = 0, v = 0; for (let c = 0; c < N; c++) if (FAC[c] === f && view.unseen[c]) { hand[c]++; v += view.unseen[c] * val(me.g - BUY); hand[c]--; n += view.unseen[c]; }
    if (n) out.push({ f, value: v / n });
  }
  return out;
}
function kingBuy(view, per, cfg = KING) {
  if (view.me.g < BUY) return null;
  if (!net) return knightBuy(view, per);
  const like = tastes(per, view), opts = kingBuyValues(view);
  const o = opts[pickIndex(softmax(opts.map(o => o.value + (o.f >= 0 ? 0.03 * like[o.f] : 0)), cfg.T))];
  return o.f < 0 ? null : FACS[o.f];
}

// ---------- in play ----------
const LEVELS = { squire: { play: squirePlay, buy: squireBuy }, knight: {
    play: (view, per) => rand() < per.wit ? kingPlay(view, per) : knightPlay(view, per), buy: (view, per) => rand() < per.wit ? kingBuy(view, per) : knightBuy(view, per) }, king: { play: kingPlay, buy: kingBuy } };
const levelOf = ai => LEVELS[ai.level] || LEVELS.knight;
export function choosePlay(g, p) { return levelOf(p.ai).play(buildView(g, p), personaOf(p.ai)); }
export function chooseBuy(g, p) { return levelOf(p.ai).buy(buildView(g, p), personaOf(p.ai)); }
export function install(ET) {
  ET.hooks.play = (g, p) => p.ai ? choosePlay(g, p) : ET.botChoose(g, p);
  ET.hooks.buy = (g, p) => !p.ai ? ET.botBuyPick(g, p) : ET.canBuy(g, p) ? chooseBuy(g, p) : null;
}

// ---------- the king's experience ----------
const WEIGHTS = "0.037366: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 0.0034927:xkEKBdHygQUFgyi49ADZFhsKqev9Rgk92QT5E+AoqsA= 0.026135:BvwGAAL+A/wA9wX59wEB+gn/+v7sBgQH/PH7DfgI/PYBAAMCAv3yAAQG5gAJ+vMG9fPW6CIHBBQZ4gvvBPbn9voBCuwCFf4DDcsPGen68AUQ9O/gA+js6//qCBEW4wELEO4nBQ8Q4urO9vEEBroEAdf57eUAA/8nDgr6CAvy6QsK/APqCRMl//woCvYP2QXw+QvD+O4OEP0e8BAB8BIVC+8GEBYgCsq7DVgZ4xUDGRQUCQQC8eP0CwXn/sLGFQTyERAa3gYC1tQiGgcFGvsIO+cPBg+iXv0G9wMXPA/+B+7u3PwIBQrW9wX7Ewz+9PP5BfD87hn67gQM6PwqA/H0D+0DBuP1ECQCABUB7RgE/xIRBRgJ7ff99BDh48z1+A+1AgD+AQX6A/L98QAJ//n7C/wAAA7yBP0JCPXv8wH6BP0FBwoN++8OCv0B7vwA9wkD6vXh4+EBDBQE3/XvDOjm4QTwB+oRA/z68+sKHBQD+xgE+e/8FwLeBd73ARoFAf4QDvAM9SQJ/u/f1O8b/gUFG9oL9OP4ABMiBAcK7Az39/3/9w0K9w0Z9wcdFvUMCvUK+QQCIgEcDPf49/vo7NPeCPoK6PUNHQTi/iIJ3hIQCvoLCBkX4ewGCweu1s/ZBwzUGCghERQI99kYDxv9BPUdOvwVMwyYYff6DiskHwzzE/EM5gP89O7t/fvr7P4aAPflDu8DAQnyBxDzBwkYHQYGBgbhEe0H+Av+DvnfDwbcCwkCExPf5/T97AsX7foRCBny/gL5/PT4+P36CvQIAwf59v/79gL+AAEPA/35Bfr9/gH8CgUS//IL/AP/+Qj06wH8FAf9BAYaBRcQBdvyJd0D1hD4//MDAv8MCfcBF/vqAQz8APbvCAD09vP4Bwb36gD4D+r18xX97/n9y9sS+PgLEusD/uP8Aw8M/wsBAhfw/wL8DQsDDB0pKhMmHP4P/v4H5u/tPgkyD/cB6Q765OH65/kG//kJCv3iChUG7xQfCvEC+hIV6fcB/QnO5NjuEgfdGQEoCAwGA8MRBhkGCwkPKeQUGfqBTAYDAwsXIgrwF/wA6BwBFdzVA/7Ett4nBgsKCwcF/+X9AQ0AAgz/Fgb+/+4IDfsBBQPtCQ7G+Ab+CfUN/AsA7AIG8QD1A/wNBBDoAwYEBvcABwT6A/j5AgoDBQID9wr+/vkAAfoHB/X7Bv4D//4IAP0FBQgE/wr/DvoDFPn9/QP5Af//Ad4ODOUBCAv0DOoE/O8NA/EHCgn0BAT/+/vrCAPiA/36BQ/58wH7C/j56Aj+7PoAAO/9CPz6FewCAeX6/xgLAAf7AA/wAwD4HwD6Aw0YBA0cHvwFAgMK+uwVCfsPHwoTBgUBEO4AFPsA7gP8Avv2/xr88h0IDQYDARQS9Pj/+wbe7+ACAA7aGvUoBAcFAtkUABX9CQEDGuYNM/OwPgYdDwv9Igv1I/zo1Af+3fT54v/u+8Py/u73/gUG/AgG/Pr9Cvv5AQADCL7v8ucA4+cKpu/M8wAApOzv+gr99eYHBqP29wL7B+4FFQb7+P33+ggE+gED/PkDCBn6/gAA/wj7BhAMAewIEhQOBOweAQsO/RkMEfT8AhwKBBAOKgUbIOkmD/T4BxYY+fjr+//09dka5fHe7ejf++P17vv49PcC/+/tBe4E6/r6BPP9BPbt6QznBvD98fME7Pj5B/8A7Qnh/QUO5QXx/fj/9///AwAS7AEECA0IBf0L9wYA/AMDFsUOCPsKFgTzDP8O//oGBxPiEBjyGBUFABsQEwoNCRkN1hEQ+hUCERkbEykALBMZ+gwGGA0k/CA1FiFLECQbKAIODvYYGd0wGfD7/wQC/vn6+P8G8PoL+Qz8Cv8J9wT3/AUABwLyCPkHBPMMEgAFC//0Bfzx6QoNHwwKDgYKBAELCQAR9woDFPgA8fcN7PYcu+/UAST5+QsdAfkaEAMyCAHaB/0aCPwQBAcL//8GA/cFAfX5+Pj3AvH7 0.0023181:MwvpHPXTADDs7oHvsNrMzg== 0.015842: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 0.0063825:eki8WRG3FPwX+cDJIGD3VX/JPgn36Q3mA1UNCDDi+8A= 0.0069656:HzDeEiQyLRrn28SB5zzwMCHRRB5N0mA05yIb7BFHKuU= 0.00060061:gQ==";
function unpack(s) {   // [scale as text]:[base64 of signed bytes], one part per layer
  const flat = []; for (const part of s.split(" ")) { const [k, b] = part.split(":"), raw = atob(b); for (let i = 0; i < raw.length; i++) flat.push(((raw.charCodeAt(i) << 24) >> 24) * k); }
  return flat;
}
const learned = () => setNet(WEIGHTS ? unpack(WEIGHTS) : null);
learned();

// for the tests, the arena and training
export const inside = { NAMES, ID, FACS, PERSONAS, LEVELS, KING, SIZES, PARAMS, MI, OI, MH, OH, TH, O_H, buildView, options, toPlay, playOf, outcome, setRandom, setNet, learned,
  mineStatic, mineLive, foeStatic, kingValues, kingBuyValues, mineSums, foeSums, rate, tally, remember, judge, situation, hasNet: () => !!net };

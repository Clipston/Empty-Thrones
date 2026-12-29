// Empty Thrones: rules engine and the playtest's bots, ported from the playtest page (v131).
// Changed since the playtest: Infirmary no longer makes you discard; the factions are Helmet, Castle and Chest (they were
// Iron, Stone and Gold), and two Thrones are named after them; "With" on a card reads "If played with".
// What was added for the video game:
//   - resolveCards(): resolve() without the buying, so the UI can show each step
//   - reveal.events: what happened, in order, as data for the animations
//   - newGame(names, { start }): starting hearts and gold per seat (campaign handicaps)
//   - hooks: lets js/ai.js pick for bots
const VERSION = 132;   // saved games from an older version start fresh
// name, faction, move, play cost, one use, text, throne
const CARDS = [
  // starting cards: every lord has one of each, and each belongs to a faction
  ["Strike", "Helmet", "Strike", 1, false, ""],
  ["Shield", "Castle", "Shield", 0, false, ""],
  ["Gather", "Chest", "Gather", 0, false, ""],
  // one card per faction and move, in copies (see COPIES); each faction's cards and Throne make its own face-down deck
  ["Assassin", "Helmet", "Strike", 2, true, "Gain 2 additional gold. Players can't block this."],
  ["Battle Standard", "Helmet", "Shield", 0, false, "Each of your Strikes deals +1 additional damage."],
  ["Plunder", "Helmet", "Gather", 0, false, "If played with a Strike: Gain 1 additional gold."],
  ["The Conqueror's Throne", "Helmet", "Gather", 0, false, "At end of turn: If you dealt 2 damage to a player, you win.", true],
  ["Levy", "Castle", "Strike", 1, false, "If played with another card: Gain 2 additional gold."],
  ["The Castle Throne", "Castle", "Strike", 1, false, "At end of turn: If you have 3 more hearts than each other player, you win.", true],
  ["Infirmary", "Castle", "Shield", 0, true, "Gain 2 hearts."],
  ["Harvest", "Castle", "Gather", 0, false, "If played with a Strike or another Gather: Gain 1 heart."],
  ["Hired Blades", "Chest", "Strike", 1, false, "If played with another Strike: +9 additional damage. If played without another Strike: No damage."],
  ["Toll Gate", "Chest", "Shield", 0, false, "Discard a card from your hand if you are able to. Gain 3 additional gold."],
  ["The Chest Throne", "Chest", "Shield", 0, false, "At end of turn: If you have 15+ gold, you win.", true],
  ["War Loan", "Chest", "Gather", 0, true, "If played with another Gather: Gain 3 additional gold."],
];
const START = ["Strike", "Shield", "Gather"];
const INFO = {};
for (const [name, fac, move, pc, one, text, throne] of CARDS) INFO[name] = { name, fac, move, pc, oneUse: !!one, text, throne: !!throne, start: START.includes(name) };
const FACTIONS = ["Helmet", "Castle", "Chest"];
const BASE = { Strike: "Each other player who didn't play a Shield loses 1 heart.", Shield: "You lose no hearts this turn, except from cards you can't block.", Gather: "Gain 2 gold." };
// copies of each card, plus the faction's Throne: 13 cards per faction deck
const COPIES = { "Assassin": 4, "Battle Standard": 4, "Plunder": 4, "The Conqueror's Throne": 1, "Levy": 4, "The Castle Throne": 1, "Infirmary": 4, "Harvest": 4,
  "Hired Blades": 4, "Toll Gate": 4, "The Chest Throne": 1, "War Loan": 4 };
// extra buys this turn
const BUYS = {};   // cards that give extra buys (none right now)
const BUYS_IF = {};   // conditions on extra buys (none right now)
const extraBuysFor = cards => sum(cards.map(c => BUYS[c] && (!BUYS_IF[c] || BUYS_IF[c](cards)) ? BUYS[c] : 0));
const SHOP = [];
for (const name in COPIES) for (let k = 0; k < COPIES[name]; k++) SHOP.push(name);
// "You may discard 1": what has to be true for it ("" = nothing)
// "Discard a card from your hand if you are able to": required whenever you have a card left in hand
const discardKey = (c, n) => c + "#discard" + (n > 1 ? "#" + n : "");   // the nth copy of a card in one play
const DISCARD = { "Toll Gate": "" };
const UNBLOCKABLE = { "Assassin": true };   // players can't block it
const UNBLOCKABLE_VS_STRIKE = {};   // cards that players who played a Strike can't block (none since v131)
const DOUBLE = {};   // "Double all damage you would take this turn" (none since v131)
const BOOST = { "Battle Standard": 1, "Hired Blades": 9 };   // extra damage on your Strike
// boosts that only count if your discard pile (as the cards are revealed) holds the right card
const NO_DMG_ALONE = { "Hired Blades": true };   // a Strike that deals no damage without another Strike in the same play
const BOOST_IF = { "Hired Blades": (disc, cards) => cards.filter(c => INFO[c].move === "Strike").length >= 2 };   // with another Strike in the same play
// Strikes that hit only one rival, chosen when you play them (picks["<card>#target"] = [rival id]; if none, the first rival)
const ONE_TARGET = {};   // none right now
const START_HEARTS = 3, START_GOLD = 3;   // however many lords play; there's no heart cap
const BUY = 2, HAND = 3, COIN_GOAL = 15, STONE_LEAD = 3, WARLORD_DMG = 2;
const cost = () => BUY;   // every card costs 2 gold to buy
const playCost = c => INFO[c].pc;

let rng = Math.random;
const rnd = n => Math.floor(rng() * n);
// online play: every device reseeds before resolving a round, so they all get the same result
const reseed = n => { let s = n >>> 0; rng = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sum = a => a.reduce((t, x) => t + x, 0);
const poss = p => p.name === "You" ? "Your" : p.name + "'s";

function newGame(names, opts = {}) {
  if (opts.seed != null) { let s = opts.seed >>> 0; rng = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); } else rng = Math.random;
  // three face-down decks, one per faction: its cards and its Throne, shuffled
  const decks = {};
  for (const f of FACTIONS) decks[f] = shuffle(SHOP.filter(c => INFO[c].fac === f));
  const g = { v: VERSION, round: 1, phase: "choose", players: [], gone: [], decks, reveal: null, winner: null, buyLog: [] };
  const n = names.length;
  names.forEach((name, id) => {
    const st = (opts.start && opts.start[id]) || {};
    // your rivals: every other lord
    const rivals = names.map((_, j) => j).filter(j => j !== id);
    g.players.push({ id, name, human: id === 0 && !opts.allBots, h: st.h ?? START_HEARTS, g: st.g ?? START_GOLD, deck: [], hand: START.slice(), disc: [], alive: true, rivals, es: 0.4, esh: 0.3, ega: 0.4, eub: 0 });
  });
  return g;
}
const alive = g => g.players.filter(p => p.alive);
const owned = p => p.deck.concat(p.hand, p.disc);
// your rivals still in the game
const rivalsOf = (g, p, live = alive(g)) => live.filter(q => p.rivals.includes(q.id));
function drawUp(p) {
  while (p.hand.length < HAND) {
    if (!p.deck.length) { if (!p.disc.length) break; p.deck = shuffle(p.disc); p.disc = []; }
    p.hand.push(p.deck.shift());
  }
}

// 1 card, or any number of cards of one faction (the same move more than once is fine), if you can pay for them all
function legalPlay(p, idxs) {
  if (!idxs.length) return { ok: false, why: "Pick a card to play." };
  if (new Set(idxs).size !== idxs.length || idxs.some(i => i < 0 || i >= p.hand.length)) return { ok: false, why: "Pick cards from your hand." };
  const cards = idxs.map(i => p.hand[i]);
  const pay = sum(cards.map(playCost));
  if (pay > p.g) return { ok: false, why: `You need ${pay} gold to play ${cards.filter(c => playCost(c)).join(" + ")}, and you have ${p.g}.` };
  if (cards.length === 1) return { ok: true, cards };
  if (new Set(cards.map(c => INFO[c].fac)).size > 1) return { ok: false, why: "Cards played together must be the same faction." };
  return { ok: true, cards };
}
function legalSets(p) {
  const out = [], k = Math.min(p.hand.length, 8);
  for (let m = 1; m < 1 << k; m++) { const s = []; for (let i = 0; i < k; i++) if (m & (1 << i)) s.push(i); out.push(s); }
  return out.filter(s => legalPlay(p, s).ok);
}

function resolve(g, plays) {
  resolveCards(g, plays);
  return g.phase === "buy" ? runBuys(g) : g;
}
// everything up to the buying: pay, moves and card text, knockouts, Thrones.
// g.reveal.events lists what happened, in the order to show it:
//   pay {seat, n} · stuck {seat, cards} · hit {from, to, card, n, pierce} · block {from, to, card} · fizzle {seat, card}
//   gold {seat, n, card, base} · heal {seat, n, card} · discard {seat, card, by} · knockout {seat} · remove {seat, card}
//   win {seats, how, card, tie}
function resolveCards(g, plays) {
  const events = [], ev = (type, o) => events.push({ type, ...o });
  const live = alive(g), P = {};
  // cards look at hearts and gold as they were at the start of the turn
  const snap = { h: {}, g: {} };
  for (const p of live) { snap.h[p.id] = p.h; snap.g[p.id] = p.g; }
  for (const p of live) {
    const pl = plays[p.id] || { idxs: [] };
    const chk = legalPlay(p, pl.idxs || []);
    const stuck = !chk.ok && !legalSets(p).length;
    const cards = chk.ok ? chk.cards : [];
    const used = new Set(chk.ok ? pl.idxs : []);
    P[p.id] = { cards, picks: pl.picks || {}, notes: [], hits: [], h0: p.h, g0: p.g };
    p.hand = p.hand.filter((_, i) => !used.has(i));
    // you pay to play before anything else happens
    const pay = sum(cards.map(playCost));
    if (pay) { p.g -= pay; P[p.id].notes.push(`paid ${pay} gold to play`); ev("pay", { seat: p.id, n: pay }); }
    // nothing you can play: discard your hand and sit the round out
    if (stuck) { P[p.id].notes.push(`couldn't play anything, so discarded ${p.hand.length ? "the hand" : "nothing"}`); ev("stuck", { seat: p.id, cards: p.hand.slice() }); p.disc.push(...p.hand); p.hand = []; }
  }
  const disc0 = {};   // discard piles as the cards are revealed
  for (const p of live) disc0[p.id] = p.disc.slice();
  const R = {}, moves = {}, has = {};
  for (const p of live) {
    R[p.id] = rivalsOf(g, p, live);
    moves[p.id] = new Set(P[p.id].cards.map(c => INFO[c].move));
    has[p.id] = c => P[p.id].cards.includes(c);
  }
  const played = (q, m) => moves[q.id].has(m);
  const doubled = new Set(live.filter(p => P[p.id].cards.some(c => DOUBLE[c])).map(p => p.id));
  const shielded = new Set(live.filter(p => played(p, "Shield")).map(p => p.id));
  // lead: how many more hearts you have than your rival with the most (at the start of the turn)
  const lead = p => R[p.id].length ? Math.max(0, snap.h[p.id] - Math.max(...R[p.id].map(r => snap.h[r.id]))) : 0;
  const dh = {}, dg = {}, heal = {}, blocks = {}, hits = {}, dmg = {}, hurt = new Set();
  for (const p of live) { dh[p.id] = 0; dg[p.id] = 0; heal[p.id] = 0; blocks[p.id] = 0; hits[p.id] = []; dmg[p.id] = {}; }

  // Strikes: each Strike makes each rival who didn't play a Shield lose hearts (an Unblockable one goes through Shields).
  // Bonus damage on a Shield or Gather (Battle Standard) adds to each of your Strikes; a Strike's own bonus (Hired Blades), only to itself.
  const boostOK = (p, c) => BOOST[c] && (!BOOST_IF[c] || BOOST_IF[c](disc0[p.id], P[p.id].cards));
  for (const p of live) {
    const strikes = P[p.id].cards.filter(c => INFO[c].move === "Strike");
    if (!strikes.length) continue;
    const shared = sum(P[p.id].cards.filter(c => INFO[c].move !== "Strike" && boostOK(p, c)).map(c => BOOST[c]));
    P[p.id].unbl = strikes.some(c => UNBLOCKABLE[c]);
    for (const strike of strikes) {
      if (NO_DMG_ALONE[strike] && strikes.length < 2) { ev("fizzle", { seat: p.id, card: strike }); continue; }   // Hired Blades without another Strike: no damage
      const unbl = !!UNBLOCKABLE[strike], d = 1 + shared + (boostOK(p, strike) ? BOOST[strike] : 0);
      let targets = R[p.id];
      if (ONE_TARGET[strike]) { const t = (P[p.id].picks[strike + "#target"] || [])[0]; targets = [targets.find(r => r.id === t) || targets[0]].filter(Boolean); }
      for (const r of targets) {
        if (shielded.has(r.id) && !unbl && !(UNBLOCKABLE_VS_STRIKE[strike] && played(r, "Strike"))) { blocks[r.id]++; P[r.id].hits.push(`blocked ${poss(p)} ${strike}`); ev("block", { from: p.id, to: r.id, card: strike }); continue; }
        const dr = doubled.has(r.id) ? 2 * d : d;   // double damage counts as damage dealt (for The Conqueror's Throne too)
        dh[r.id] -= dr; hurt.add(r.id); if (!hits[p.id].includes(r)) hits[p.id].push(r); dmg[p.id][r.id] = (dmg[p.id][r.id] || 0) + dr;
        ev("hit", { from: p.id, to: r.id, card: strike, n: dr, pierce: shielded.has(r.id) });
        P[r.id].hits.push(`${poss(p)} ${strike}${shielded.has(r.id) ? " (can't be blocked)" : ""} −${dr} heart${dr > 1 ? "s" : ""}${dr > d ? " (twice the damage)" : ""}`);
      }
    }
  }
  // gold and heals
  for (const p of live) {
    const me = p.id, Rs = R[me], x = P[me];
    const strike = played(p, "Strike"), gather = played(p, "Gather"), shield = played(p, "Shield");
    const nHit = hits[me].length, lost = Rs.filter(r => hurt.has(r.id)).length;
    const cnt = m => Rs.filter(r => played(r, m)).length;
    for (const c of x.cards) {
      if (INFO[c].move === "Gather") { dg[me] += 2; ev("gold", { seat: me, n: 2, card: c, base: true }); }
      const g1 = dg[me], h1 = heal[me];
      switch (c) {
        case "Infirmary": heal[me] += 2; break;
        case "Harvest": if (strike || x.cards.filter(c => INFO[c].move === "Gather").length >= 2) heal[me] += 1; break;   // with a Strike or another Gather
        case "Levy": if (x.cards.length >= 2) dg[me] += 2; break;   // with another card in the same play
        case "Assassin": dg[me] += 2; break;
        case "Plunder": if (strike) dg[me] += 1; break;
        case "War Loan": if (x.cards.filter(c => INFO[c].move === "Gather").length >= 2) dg[me] += 3; break;   // with another Gather in the same play
        case "Toll Gate": dg[me] += 3; break;
      }
      if (dg[me] > g1) ev("gold", { seat: me, n: dg[me] - g1, card: c, base: false });
      if (heal[me] > h1) ev("heal", { seat: me, n: heal[me] - h1, card: c });
    }
  }
  // hearts and gold change, all at once (no heart cap; gold never below 0)
  for (const p of live) {
    p.h = Math.max(0, p.h + dh[p.id] + heal[p.id]);
    p.g = Math.max(0, p.g + dg[p.id]);
    if (heal[p.id]) P[p.id].notes.push(`healed ${heal[p.id]}`);
    p.es = 0.7 * p.es + 0.3 * (played(p, "Strike") ? 1 : 0);
    p.esh = 0.7 * p.esh + 0.3 * (played(p, "Shield") ? 1 : 0);
    p.ega = 0.7 * p.ega + 0.3 * (played(p, "Gather") ? 1 : 0);
    p.eub = 0.7 * p.eub + 0.3 * (P[p.id].unbl ? 1 : 0);
  }
  // "Discard a card from your hand if you are able to": from what's left in your hand; if no card was picked, the first one goes
  for (const p of live) {
    const x = P[p.id], out = new Set(), disc = [], seen = {};
    for (const c of x.cards) if (c in DISCARD) {
      seen[c] = (seen[c] || 0) + 1;
      if (DISCARD[c] === "strike" && !played(p, "Strike")) continue;
      if (DISCARD[c] === "hit" && !hits[p.id].length) continue;
      const v = (x.picks[discardKey(c, seen[c])] || [])[0];
      const i = +v;
      let k = v !== "" && v != null && Number.isInteger(i) && i >= 0 && i < p.hand.length && !out.has(i) ? i : -1;
      if (k < 0) k = p.hand.findIndex((_, j) => !out.has(j));   // not able: nothing left to discard
      if (k >= 0) { out.add(k); disc.push(p.hand[k]); x.notes.push(`${c}: discarded ${p.hand[k]}`); ev("discard", { seat: p.id, card: p.hand[k], by: c }); }
    }
    p.hand = p.hand.filter((_, i) => !out.has(i)); p.disc.push(...disc);
  }
  const kod = live.filter(p => p.h === 0);
  for (const p of kod) { p.alive = false; P[p.id].notes.push("was knocked out"); ev("knockout", { seat: p.id }); }
  const standing = alive(g);
  // winning: last lord standing (every rival knocked out), or a Throne's goal at the end of the turn you play it (lords still in only)
  const winners = [];
  for (const p of standing) {
    if (p.rivals.length && p.rivals.every(id => !g.players[id].alive)) winners.push({ p, how: "was the last lord standing", card: null });
    for (const c of P[p.id].cards) {
      if (c === "The Castle Throne") { const rv = rivalsOf(g, p, standing); if (rv.length && rv.every(r => p.h >= r.h + STONE_LEAD)) winners.push({ p, how: `had ${STONE_LEAD} more hearts than each rival with The Castle Throne`, card: c }); }
      if (c === "The Conqueror's Throne" && R[p.id].some(r => (dmg[p.id][r.id] || 0) >= WARLORD_DMG)) winners.push({ p, how: `dealt ${WARLORD_DMG} damage to a rival with The Conqueror's Throne`, card: c });
      if (c === "The Chest Throne" && p.g >= COIN_GOAL) winners.push({ p, how: `had ${p.g} gold with The Chest Throne`, card: c });
    }
  }
  // played cards go on your discard pile; cards that say "After played: Remove from the game." leave the game
  for (const p of live) for (const c of P[p.id].cards) { (INFO[c].oneUse ? g.gone : p.disc).push(c); if (INFO[c].oneUse) ev("remove", { seat: p.id, card: c }); }
  g.reveal = { round: g.round, events, rows: live.map(p => ({ id: p.id, name: p.name, cards: P[p.id].cards, h0: P[p.id].h0, h1: p.h, taken: Math.max(0, -dh[p.id]), g0: P[p.id].g0, g1: p.g, notes: P[p.id].notes, hits: P[p.id].hits, out: !p.alive })) };
  // ties: more gold wins; the same gold is a tie, and those lords share the win
  const byGold = list => { const best = Math.max(...list.map(w => w.p.g)), top = list.filter(w => w.p.g === best), ids = [...new Set(top.map(w => w.p.id))];
    return { id: ids[0], ids, how: top[0].how, card: top[0].card || null, tie: ids.length > 1 }; };
  let win = null;
  if (winners.length) win = byGold(winners);
  else if (standing.length === 1) win = { id: standing[0].id, ids: [standing[0].id], how: "was the last lord standing", tie: false };
  else if (!standing.length) win = byGold(kod.map(p => ({ p, how: "had the most gold when the last lords fell together" })));
  if (win) { ev("win", { seats: win.ids, how: win.how, card: win.card || null, tie: win.tie }); g.winner = win; g.phase = "over"; return g; }
  // buying: each lord may buy; there's no buying order (the decks are face down, so it makes no difference)
  g.phase = "buy"; g.buyLog = [];
  const ord = g.players.filter(p => p.alive).map(p => p.id);
  g.buyOrder = ord; g.buyPos = 0;
  for (const p of standing) p.buysLeft = 1 + extraBuysFor(P[p.id].cards);
  return g;
}
// buying: pay 2 gold for the top card of one faction's face-down deck; it goes into your hand
const myBuy = (g, p) => g.phase === "buy" && g.buyOrder[g.buyPos] === p.id;
function canBuy(g, p, fac) {
  if (!myBuy(g, p) || (p.buysLeft || 0) < 1 || p.g < BUY) return false;
  return fac ? g.decks[fac].length > 0 : FACTIONS.some(f => g.decks[f].length);
}
function buy(g, p, fac) {
  if (!canBuy(g, p, fac)) return null;
  const card = g.decks[fac].shift();
  p.g -= BUY; p.buysLeft--;
  p.hand.push(card);
  if (!p.fac) p.fac = fac;
  g.buyLog.push({ name: p.name, id: p.id, fac, card, paid: BUY });
  return card;
}
function passBuy(g, p) { if (myBuy(g, p)) { g.buyPos++; runBuys(g); } }
// bots buy on their turn; stops at the human's turn, or ends the round
function runBuys(g) {
  while (g.phase === "buy" && g.buyPos < g.buyOrder.length) {
    const p = g.players[g.buyOrder[g.buyPos]];
    if (p.human) { if (canBuy(g, p)) return g; g.buyPos++; continue; }
    let fac;
    while ((fac = (hooks.buy || botBuyPick)(g, p))) buy(g, p, fac);
    g.buyPos++;
  }
  if (g.phase === "buy") endRound(g);
  return g;
}
// everyone's buys at once, without ending the round: pick(p) gives a human's deck (or null); bots pick for themselves
function buyAll(g, pick) {
  while (g.phase === "buy" && g.buyPos < g.buyOrder.length) {
    const p = g.players[g.buyOrder[g.buyPos]];
    if (p.human) { const f = pick ? pick(p) : null; if (f) buy(g, p, f); }
    else { let f; while ((f = (hooks.buy || botBuyPick)(g, p))) if (!buy(g, p, f)) break; }
    g.buyPos++;
  }
  return g;
}
function endRound(g) {
  for (const p of alive(g)) { drawUp(p); p.buysLeft = 0; }
  g.round++; g.phase = "choose";
  return g;
}

// ---------- bots ----------
let OFF_FAC_STICK = 0.95;   // chance a bot still refuses other factions when none of its own is showing
// ---------- faction choice ----------
// The triangle: each faction beats one other. A bot leans to the faction that beats what its rivals are building,
// away from the one that beats it, and stays with a faction once it has built it up.
const BEATS = { Castle: "Helmet", Chest: "Castle", Helmet: "Chest" };
function mainFac(q) {   // the faction a lord is building: the one it owns most faction cards of
  const n = {}; for (const c of owned(q)) if (!INFO[c].start && !INFO[c].throne) n[INFO[c].fac] = (n[INFO[c].fac] || 0) + 1;
  const best = Object.keys(n).sort((a, b) => n[b] - n[a])[0];
  return best || q.fac || null;
}
const facOf = p => mainFac(p);
function pickFaction(g, p, open) {
  const mine = mainFac(p), built = mine ? owned(p).filter(c => !INFO[c].start && INFO[c].fac === mine).length : 0;
  const rv = rivalsOf(g, p).map(mainFac).filter(Boolean);
  const score = {};
  for (const f of open) {
    let v = rng() * 0.6;
    for (const r of rv) { if (BEATS[f] === r) v += 1; if (BEATS[r] === f) v -= 1; if (r === f) v -= 0.4; }
    if (f === mine) v += built >= 2 ? 3 : 0.8 * built;   // after two cards of a faction, commit to it
    score[f] = v;
  }
  return open.slice().sort((a, b) => score[b] - score[a])[0];
}
function botBuyPick(g, p) {
  if (!canBuy(g, p)) return null;
  if (p.basic) return basicBuyPick(g, p);
  // buy almost every time; hold back only to win with the Chest Throne in hand, or to pay for Strikes held for a volley
  if (p.hand.includes("The Chest Throne") && p.g >= COIN_GOAL - 6) return null;
  const held = facOf(p) === "Helmet" ? p.hand.filter(c => INFO[c].fac === "Helmet" && INFO[c].move === "Strike") : [];
  if (held.length >= 2 && p.g - BUY < sum(held.map(playCost))) return null;
  if (rng() < 0.05) return null;
  const open = FACTIONS.filter(f => g.decks[f].length);
  if (!open.length) return null;
  return pickFaction(g, p, open);
}
function basicBuyPick(g, p) {   // the earlier bot, kept for comparisons
  if (owned(p).includes("The Chest Throne") && p.g < COIN_GOAL + 2 && rng() < 0.6) return null;   // saving for the Chest Throne
  // buy most turns, but now and then skip; sometimes keep a gold back to play cards
  if (rng() < 0.1 || (p.g - BUY < 1 && rng() < 0.4)) return null;
  const open = FACTIONS.filter(f => g.decks[f].length);
  // mostly stick to its faction; otherwise pick one, leaning away from factions its rivals took
  if (p.fac && open.includes(p.fac) && rng() < OFF_FAC_STICK) return p.fac;
  const rv = rivalsOf(g, p);
  const w = open.map(f => 1 + rng() - 0.6 * rv.filter(r => r.fac === f).length);
  return open[w.indexOf(Math.max(...w))];
}
// what a bot gives up first: a starting card of another faction, then its own; never a Throne or a faction card
const junkScore = (p, c) => INFO[c].throne ? 99 : INFO[c].start ? (INFO[c].fac === (p.basic ? p.fac : facOf(p)) ? 5 : 1) : 10;
function botPicks(g, p, idxs) {
  const picks = {}, cards = idxs.map(i => p.hand[i]);
  const rest = p.hand.filter((_, i) => !idxs.includes(i));
  const used = new Set();
  // a one-rival Strike goes at the rival most likely to be open, then the one with fewest hearts
  for (const c of cards) if (ONE_TARGET[c]) {
    const Rs = rivalsOf(g, p);
    if (Rs.length) picks[c + "#target"] = [Rs.slice().sort((a, b) => (a.esh - b.esh) || (a.h - b.h))[0].id];
  }
  const seen = {};
  for (const c of cards) if (c in DISCARD) {
    seen[c] = (seen[c] || 0) + 1;
    let i = -1, s = Infinity;   // the discard is required, so always pick the least useful card
    rest.forEach((x, j) => { if (used.has(j)) return; const t = junkScore(p, x) + (playCost(x) > p.g + 2 ? -3 : 0); if (t < s) { s = t; i = j; } });
    if (i >= 0) { picks[discardKey(c, seen[c])] = [i]; used.add(i); }
  }
  return picks;
}
function evaluate(g, p, idxs) {
  const cards = idxs.map(i => p.hand[i]), has = c => cards.includes(c);
  const mv = new Set(cards.map(c => INFO[c].move));
  const strikes = cards.filter(c => INFO[c].move === "Strike"), strike = strikes[0], shield = mv.has("Shield"), gather = mv.has("Gather");
  const live = alive(g), Rs = rivalsOf(g, p, live);
  const picks = botPicks(g, p, idxs);
  const lead = Rs.length ? Math.max(0, p.h - Math.max(...Rs.map(r => r.h))) : 0;
  const hv = 1.4 + 4 / Math.max(1, p.h);   // a heart is worth more when you're low
  const ownsStone = owned(p).includes("The Castle Throne");
  let v = 0, gold = -sum(cards.map(playCost)), heal = 0, eHit = 0;
  const bOK = c => BOOST[c] && (!BOOST_IF[c] || BOOST_IF[c](p.disc, cards));
  const shared = sum(cards.filter(c => INFO[c].move !== "Strike" && bOK(c)).map(c => BOOST[c]));
  const sd = strikes.filter(c => !(NO_DMG_ALONE[c] && strikes.length < 2)).map(c => ({ d: 1 + shared + (bOK(c) ? BOOST[c] : 0), unbl: !!UNBLOCKABLE[c], vs: !!UNBLOCKABLE_VS_STRIKE[c] }));
  const dVsStrike = sum(sd.filter(x => x.vs && !x.unbl).map(x => x.d));
  const dAll = sum(sd.map(x => x.d)), dSure = sum(sd.filter(x => x.unbl).map(x => x.d));   // if they're open / if they Shield
  const unbl = sd.some(x => x.unbl);
  if (sd.length) {
    let pOut = 1, pWar = 0;
    for (const r of Rs) {
      const open = 1 - r.esh, dS = dSure + (r.es >= 0.5 ? dVsStrike : 0), hitP = dS ? 1 : open; eHit += hitP;   // Levy: a rival who Strikes can't block it
      v += (open * Math.min(dAll, r.h) + (1 - open) * Math.min(dS, r.h)) * 1.2;
      const ko = open * (dAll >= r.h) + (1 - open) * (dS >= r.h);
      v += ko * 7; pOut *= ko;
      pWar = Math.max(pWar, open * (dAll >= WARLORD_DMG) + (1 - open) * (dS >= WARLORD_DMG));
    }
    // knocking out every rival still in wins if they're your last ones
    if (Rs.length && p.rivals.filter(id => g.players[id].alive).length === Rs.length) v += 300 * pOut;
    if (has("The Conqueror's Throne") && Rs.length) { if (pWar >= 1) return 1e6; v += 400 * pWar; }
  }
  for (const c of cards) {
    if (INFO[c].move === "Gather") gold += 2;
    if (INFO[c].oneUse) v -= 0.6;   // it's gone after this turn
    switch (c) {
      case "Infirmary": heal += 2; break;
      case "Harvest": if (strikes.length || cards.filter(c => INFO[c].move === "Gather").length >= 2) heal += 1; break;
      case "War Loan": if (cards.filter(c => INFO[c].move === "Gather").length >= 2) gold += 3; break;
      case "Toll Gate": gold += 3; break;
      case "Assassin": gold += 2; break;
      case "Plunder": if (strikes.length) gold += 1; break;
    }
  }
  for (const k in picks) if (k.includes("#discard")) v += 0.3;
  // what's coming at you: Strikes if you don't Shield, only Unblockable ones if you do
  const incoming = (shield ? sum(Rs.map(r => r.eub)) : sum(Rs.map(r => r.es))) * (cards.some(c => DOUBLE[c]) ? 2 : 1);
  if (has("Levy") && cards.length >= 2) gold += 2 * cards.filter(c => c === "Levy").length;   // Levy: +2 with another card
  const extraBuys = extraBuysFor(cards);   // War Loan: a second buy is worth it only with the gold for it
  if (extraBuys && p.g + gold >= 2 * BUY && FACTIONS.some(f => g.decks[f].length)) v += 1.5 * Math.min(extraBuys, Math.floor((p.g + gold) / BUY) - 1);
  if (cards.includes("The Chest Throne") && p.g + gold >= COIN_GOAL && incoming < p.h) return 1e6;
  if (cards.includes("The Castle Throne")) {
    const mine = p.h + heal - incoming, ok = Rs.length && Rs.every(r => mine >= r.h - dSure + STONE_LEAD);
    if (ok) v += 500;
  }
  // gold is worth more while the deck is still mostly starting cards: it buys the cards that make a deck
  const bought = owned(p).filter(c => !INFO[c].start).length;
  const gv = owned(p).includes("The Chest Throne") ? 1.4 : bought < 4 ? 1.6 : bought < 8 ? 1.2 : 0.9;
  v += gold * gv + heal * hv * (ownsStone ? 1.3 : 0.8);
  v -= incoming * hv;
  if (incoming >= p.h) v -= 25;
  return v;
}
// ---------- strategy ----------
const isStrike = c => INFO[c].move === "Strike", isShield = c => INFO[c].move === "Shield";
// Hired Blades only with another Strike (its +9 needs one), when there's anything else to play
const stratAllowed = (p, cards) => cards.filter(isStrike).length >= 2 || !cards.includes("Hired Blades");
function stratAdj(g, p, idxs) {
  const cards = idxs.map(i => p.hand[i]), fac = facOf(p);
  let v = 0;
  if (cards.some(isShield)) v += 3;                                   // a Shield is one of the best moves: play one often
  if (fac === "Helmet") {                                               // Helmet: hold Strikes and play them all at once
    const ironStrike = c => INFO[c].fac === "Helmet" && isStrike(c);
    const inHand = p.hand.filter(ironStrike).length, played = cards.filter(ironStrike).length;
    if (played && played < inHand) v -= 4;
    if (played === 1 && !cards.includes("Battle Standard")) v -= 6;
    if (played >= 2) v += 6 + 2 * (played - 2);
  }
  if (fac === "Chest") {                                               // Chest: put Chest cards together; hold Hired Blades for a pair
    const golds = cards.filter(c => INFO[c].fac === "Chest").length;
    if (golds >= 2) v += 1.5 * (golds - 1);
  }
  if (cards.includes("War Loan") && cards.filter(c => INFO[c].move === "Gather").length < 2) v -= 4;   // Chest: save War Loan for a turn with another Gather          // Castle: Levy with a Shield punishes every Strike
  if (cards.includes("Infirmary")) {                                  // Castle: block with the basic Shield; save Infirmary for low hearts, or no basic Shield
    const basicShield = p.hand.includes("Shield"), low = p.h <= 2;
    if (basicShield && !low) v -= 5;
  }
  return v;
}
const STRAT_T = 0.6;   // the bot picks its best play more often than the earlier bot did
function botChoose(g, p) {
  if (p.basic) return basicChoose(g, p);
  let sets = legalSets(p);
  if (!sets.length) return { idxs: [], picks: {} };
  const ok = sets.filter(s => stratAllowed(p, s.map(i => p.hand[i])));
  if (ok.length) sets = ok;
  const vals = sets.map(s => { const e = evaluate(g, p, s); return e >= 1e5 ? e : e + stratAdj(g, p, s); });
  const mx = Math.max(...vals);
  let pick = sets[vals.indexOf(mx)];
  if (mx < 1e5) { const w = vals.map(v => Math.exp((v - mx) / STRAT_T)); let r = rng() * sum(w); for (let i = 0; i < sets.length; i++) { r -= w[i]; if (r <= 0) { pick = sets[i]; break; } } }
  return { idxs: pick, picks: botPicks(g, p, pick) };
}
function basicChoose(g, p) {   // the earlier bot, kept for comparisons
  const sets = legalSets(p);
  if (!sets.length) return { idxs: [], picks: {} };
  const vals = sets.map(s => evaluate(g, p, s));
  const mx = Math.max(...vals);
  let pick = sets[vals.indexOf(mx)];
  if (mx < 1e5) { const w = vals.map(v => Math.exp(v - mx)); let r = rng() * sum(w); for (let i = 0; i < sets.length; i++) { r -= w[i]; if (r <= 0) { pick = sets[i]; break; } } }
  return { idxs: pick, picks: botPicks(g, p, pick) };
}

const hooks = { buy: null, play: null };   // (g, p) => faction or null; (g, p) => { idxs, picks }
const ET = { hooks, resolveCards, buyAll, mainFac, BEATS, stratAllowed, VERSION, reseed, setOffFac: v => { OFF_FAC_STICK = v; }, CARDS, INFO, FACTIONS, BASE, SHOP, COPIES, BUYS, START, DISCARD, UNBLOCKABLE, UNBLOCKABLE_VS_STRIKE, DOUBLE, BOOST, BOOST_IF, NO_DMG_ALONE, ONE_TARGET, discardKey,
  START_HEARTS, START_GOLD, BUY, HAND, COIN_GOAL, STONE_LEAD, WARLORD_DMG, cost, playCost,
  newGame, legalPlay, legalSets, rivalsOf, resolve, buy, passBuy, runBuys, canBuy, endRound, drawUp, botChoose, botBuyPick, botPicks, evaluate, owned, alive };
export { ET };
export default ET;

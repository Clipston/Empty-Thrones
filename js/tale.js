// What every lord did in a game, kept while it is played: the end tells it (js/table.js), and a Throne is only announced in full the first time it is seen with a lord.
//   follow(session)          call when a game starts or resumes, before the battle screen hears it; gives the tale, also as session.tale
//   meet(tale, seat, card)   true the first time this card is seen with this lord
//   howWon(w, seat, name)    one sentence: how the game was won
import { store } from "./store.js";

const count = x => Number.isInteger(x) && x >= 0 ? x : 0;
// damage dealt, Strikes blocked, gold earned (not what they began with), cards bought; by: who knocked them out, in round `out`
const blank = () => ({ damage: 0, blocks: 0, earned: 0, bought: 0, out: 0, by: [] });
const KEY = { online: "tale-online", tutorial: null }, keyOf = s => s.mode in KEY ? KEY[s.mode] : "tale";   // a saved game may be waiting while you play online
const nameOf = s => JSON.stringify([s.mode, s.cur?.game ?? null, s.g.players.map(p => p.name)]);

export function tell(tale, reveal) {
  if (!reveal || reveal.round <= tale.last) return tale; tale.last = reveal.round; tale.rounds++;
  const L = tale.lords, ev = reveal.events || [];
  for (const e of ev) {
    if (e.type === "hit") L[e.from].damage += e.n; else if (e.type === "block") L[e.to].blocks++; else if (e.type === "gold") L[e.seat].earned += e.n;
    else if (e.type === "knockout") { L[e.seat].out = reveal.round; L[e.seat].by = [...new Set(ev.filter(h => h.type === "hit" && h.to === e.seat && h.n).map(h => h.from))]; }
  }
  return tale;
}
export function sell(tale, log, round) { if (round <= tale.sold) return tale; tale.sold = round; for (const b of log || []) tale.lords[b.id].bought++; return tale; }
export function meet(tale, seat, card) { const k = seat + ":" + card; if (tale.met.includes(k)) return false; tale.met.push(k); return true; }

export function follow(session) {
  const key = keyOf(session), tale = session.tale = { lords: [], rounds: 0, last: 0, sold: 0, met: [] }; let begun = false;
  // a game picked up after a reload goes on from what was told before it
  const begin = () => {
    if (begun || !session.g) return; begun = true; tale.lords = session.g.players.map(blank);
    const seen = session.g.reveal, old = key && seen ? store.get(key) : null;
    if (old?.key === nameOf(session) && old.round <= session.g.round && Array.isArray(old.tale?.lords) && old.tale.lords.length === tale.lords.length) {
      const t = old.tale; tale.lords = t.lords.map(l => ({ ...Object.fromEntries(Object.keys(blank()).map(k => [k, count(l?.[k])])), by: Array.isArray(l?.by) ? l.by.filter(i => tale.lords[i]) : [] }));
      for (const k of ["rounds", "last", "sold"]) tale[k] = count(t[k]); if (Array.isArray(t.met)) tale.met = t.met.map(String);
    }
    if (seen) tell(tale, seen);   // online, the reload may have come after this reveal
  };
  begin();
  session.on(e => {
    begin(); if (e.type === "resync" && e.fresh) Object.assign(tale, { lords: session.g.players.map(blank), rounds: 0, last: 0, sold: 0, met: [] });   // the lesson lays the table afresh
    if (e.type === "reveal") tell(tale, e.reveal); if (e.type === "bought") sell(tale, e.log, session.g.round);
    if (!key) return;
    // saved in step with app.save(), so that a resumed round is never told twice
    if (["choose", "spectate", "draw"].includes(e.type)) store.set(key, { key: nameOf(session), round: session.g.round, tale }); if (e.type === "over") store.set(key, null);
  });
  return tale;
}

/** w: g.winner · seat: whose screen (-1: nobody's) · name(i) */
export function howWon(w, seat, name) {
  const ids = w.ids?.length ? w.ids : [w.id], how = String(w.how || "won"), you = ids.includes(seat);
  if (/fell together/.test(how)) return ids.length > 1 ? "The last lords fell together, with the same gold." : `The last lords fell together, and ${you ? "you" : name(ids[0])} had the most gold.`;
  if (ids.length > 1) return `${ids.length > 2 ? (you ? "You all" : "They all") : you ? `You and ${name(ids.find(i => i !== seat))}` : "They both"} won in the same round, with the same gold.`;
  const text = how.replaceAll("'", "’"); return you ? `You ${text.replace(/^was\b/, "were")}.` : `${name(ids[0])} ${text}.`;
}

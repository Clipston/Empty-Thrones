// What a reveal holds, sorted into the beats the table shows it in (js/table.js gives the order, js/clash.js draws it).
import ET from "./engine.js";

const INFO = ET.INFO;

// ---------- what happened, sorted into beats ----------
// strikes: one group per attacker; a volley is one Strike card going out to its targets
export function plan(reveal) {
  const ev = reveal.events || [], of = t => ev.filter(e => e.type === t), rows = reveal.rows || [];
  const groups = [];
  for (const e of ev) {
    if (e.type !== "hit" && e.type !== "block" && e.type !== "fizzle") continue;
    const from = e.type === "fizzle" ? e.seat : e.from;
    let g = groups.find(x => x.from === from);
    if (!g) groups.push(g = { from, volleys: [] });
    let v = g.volleys[g.volleys.length - 1];
    if (!v || v.card !== e.card || e.type === "fizzle" || v.shots.some(s => s.to === e.to)) {
      const nth = g.volleys.filter(x => x.card === e.card).length;   // two copies of one card: which of them this is
      g.volleys.push(v = { card: e.card, nth, shots: [], fizzle: e.type === "fizzle" });
    }
    if (e.type !== "fizzle") v.shots.push({ to: e.to, n: e.type === "hit" ? e.n : 0, pierce: !!e.pierce });
  }
  for (const g of groups) {
    const T = new Map();
    for (const v of g.volleys) for (const s of v.shots) { const t = T.get(s.to) || { to: s.to, n: 0, pierce: false }; t.n += s.n; t.pierce ||= s.pierce; T.set(s.to, t); }
    g.targets = [...T.values()];
    g.pierce = g.volleys.find(v => v.shots.some(s => s.pierce))?.card || null;
  }
  const gold = [];
  for (const e of of("gold")) {
    let x = gold.find(y => y.seat === e.seat); if (!x) gold.push(x = { seat: e.seat, base: 0, bonus: [], total: 0, cards: [] });
    x.total += e.n; if (e.base) { x.base += e.n; x.cards.push(e.card); } else x.bonus.push({ n: e.n, card: e.card });
  }
  const taken = {}; for (const e of of("hit")) taken[e.to] = (taken[e.to] || 0) + e.n;
  const heal = [];
  for (const e of of("heal")) {
    let x = heal.find(y => y.seat === e.seat);
    if (!x) { const r = rows.find(r => r.id === e.seat) || {}; heal.push(x = { seat: e.seat, n: 0, cards: [], deadly: (r.h0 ?? 9) - (taken[e.seat] || 0) <= 0, saved: !r.out }); }
    x.n += e.n; x.cards.push({ card: e.card, n: e.n });
  }
  for (const x of heal) x.saved = x.deadly && x.saved;
  return {
    rows, groups, gold, heal, taken, pay: of("pay"), stuck: of("stuck"), discard: of("discard"), remove: of("remove"),
    out: of("knockout").map(e => e.seat), win: of("win")[0] || null,
    shields: rows.filter(r => r.cards.some(c => INFO[c]?.move === "Shield")).map(r => r.id),
    thrones: rows.flatMap(r => r.cards.filter(c => INFO[c]?.throne).map(card => ({ seat: r.id, card }))),
  };
}

// how far a Throne's goal got: n of need
export function goal(p, seat, card) {
  const me = p.rows.find(r => r.id === seat); if (!me) return null;
  if (card === "The Chest Throne") return { n: me.g1, need: ET.COIN_GOAL, met: !me.out && me.g1 >= ET.COIN_GOAL };
  if (card === "The Castle Throne") {
    const rv = p.rows.filter(r => r.id !== seat && !r.out), n = rv.length ? me.h1 - Math.max(...rv.map(r => r.h1)) : 0;
    return { n, need: ET.STONE_LEAD, met: !me.out && rv.length > 0 && n >= ET.STONE_LEAD };
  }
  if (card === "The Conqueror's Throne") {
    const best = (p.groups.find(g => g.from === seat)?.targets || []).reduce((b, t) => t.n > (b?.n || 0) ? t : b, null);
    return { n: best?.n || 0, to: best?.to, need: ET.WARLORD_DMG, met: !me.out && (best?.n || 0) >= ET.WARLORD_DMG };
  }
  return null;
}

// "If played with …": the other card in this play that set a card's bonus off; null if there was none, undefined if the card asks for none.
// A Strike or a Gather is any card with that symbol, so the tags name the card: "+1 heart: Harvest, with Levy"
const NEEDS = { Levy: () => true, Plunder: c => INFO[c].move === "Strike", "War Loan": c => INFO[c].move === "Gather", Harvest: c => INFO[c].move !== "Shield", "Hired Blades": c => INFO[c].move === "Strike" };
export function partner(cards, card) { if (!NEEDS[card]) return undefined; const k = cards.indexOf(card); return cards.find((c, i) => i !== k && NEEDS[card](c)) ?? null; }

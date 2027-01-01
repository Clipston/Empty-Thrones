// How tense the table is for one lord, 0 … 1: the music climbs with it (v2/js/audio.js). Three things count: your hearts running out, you close to winning, a rival close to winning.
// Only what everyone can see, plus, unless `secret` is false, your own cards: music must never give away a card.
import ET from "../../js/engine.js";

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const HUNCH = .55;      // a goal is this alarming while its Throne hasn't been seen with that lord
/** how near this lord is to winning, by whichever way is nearest */
export function nearness(players, p, own = false) {
  const rivals = players.filter(q => q !== p && q.h > 0); if (!(p.h > 0) || !rivals.length) return 0;
  const has = c => p.disc.includes(c) || own && (p.hand.includes(c) || p.deck.includes(c)), known = c => has(c) ? 1 : HUNCH, most = Math.max(...rivals.map(q => q.h));
  return Math.max(
    clamp((p.g - 6) / (ET.COIN_GOAL - 6)) * known("The Chest Throne"),
    clamp((p.h - most) / ET.STONE_LEAD) ** 1.3 * known("The Castle Throne"),
    has("The Conqueror's Throne") ? .5 : 0,      // two damage can come any round
    clamp((3 - most) / 2) * .8);                 // the last ones standing are on their last hearts
}
/** g: the game · seat: whose ears (-1: nobody's) · shown(p) -> { h, g }: the numbers on screen, which lag behind the game while a round is shown */
export function tension(g, seat, { secret = true, shown = p => p } = {}) {
  const all = g.players.map(p => { const s = shown(p); return { ...p, h: p.alive ? s.h ?? p.h : 0, g: s.g ?? p.g }; }), me = all[seat]?.h > 0 ? all[seat] : null, live = all.filter(p => p.h > 0);
  const parts = {
    hearts: !me ? 0 : me.h <= 1 ? .72 : me.h === 2 ? .3 : 0,
    mine: me ? .75 * nearness(all, me, secret) : 0,
    theirs: .75 * Math.max(0, ...live.filter(p => p !== me).map(p => nearness(all, p))),
    duel: live.length === 2 && all.length > 2 ? .2 : 0,
    late: Math.min(.2, ((g.round || 1) - 1) * .018),
  };
  return 1 - Object.values(parts).reduce((calm, x) => calm * (1 - x), 1);
}

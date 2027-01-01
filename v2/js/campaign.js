// The campaigns of the new versions: The Vacant Seat (the classic thirteen battles), The Long Walk, and One Night in the Kitchens.
// Battles differ only in who sits at the table, how well they play, and starting hearts. The rules never change. What people say is in story.js.
import { store } from "../../js/store.js";
import { LocalSession } from "../../js/session.js";
import { BATTLES, REGIONS, TITLES as SEAT_TITLES, setup as seatSetup, sealsFor } from "../../js/campaign.js";
import { bark } from "../../js/barks.js";
import { ROSTER, short } from "./roster.js";
import { SEAT, WALK, KITCHEN } from "./story.js";

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const el = html => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; };
// typed plainly, printed properly
const said = s => esc(String(s).replace(/(^|\s)'/g, "$1‘").replace(/'/g, "’"));
const wait = ms => new Promise(r => setTimeout(r, ms));
const HELP_MAX = 3, HELP_AFTER = 2;   // after two losses at one battle, up to 3 extra hearts are offered

// ---------- the three campaigns ----------
// A battle: id · name · rivals · goal (the third seal) · mood (the hall behind the table) · needs: any one of these opens it
//   level, you, them: how well they play, and hearts at the start (them: one number for all, or one each). Gold is 3 for everybody. Tuned with tools/campaign-odds-v2.mjs.
const walk = [
  { id: "ferry",    name: "The Ferry Landing",  rivals: ["wenna"],                                     goal: { rounds: 9 },   mood: "stone", needs: [],                     level: "squire", you: 3, them: 3 },
  { id: "inn",      name: "The Half Moon",      rivals: ["quill", "osric"],                            goal: { throne: true }, mood: "gold",  needs: ["ferry"],              level: "squire", you: 5, them: 3 },
  { id: "geese",    name: "Goose Common",       rivals: ["tansy"],                                     goal: { hearts: 5 },   mood: "iron",  needs: ["inn"],                level: "knight", you: 5, them: 3 },
  { id: "mill",     name: "The Mill",           rivals: ["garrick", "aldric"],                         goal: { rounds: 9 },   mood: "iron",  needs: ["inn"],                level: "knight", you: 6, them: 3 },
  { id: "causeway", name: "The Causeway",       rivals: ["anselm", "wenna"],                           goal: { throne: true }, mood: "stone", needs: ["geese", "mill"],      level: "knight", you: 6, them: 3 },
  { id: "light",    name: "The Lighthouse",     rivals: ["isolde", "quill"],                           goal: { gold: 5 },     mood: "gold",  needs: ["causeway"],           level: "knight", you: 5, them: 2 },
  { id: "market",   name: "The Herring Market", rivals: ["osric", "tansy"],                            goal: { rounds: 9 },   mood: "gold",  needs: ["causeway"],           level: "knight", you: 6, them: [3, 2] },
  { id: "border",   name: "The Border Post",    rivals: ["rook", "elspeth"],                           goal: { hearts: 6 },   mood: "iron",  needs: ["light", "market"],    level: "knight", you: 6, them: 3 },
  { id: "odile",    name: "The Summer House",   rivals: ["odile", "rook"], boss: true,                 goal: { throne: true }, mood: "regent", needs: ["border"],            level: "knight", you: 4, them: [4, 3] },
  { id: "orchard",  name: "The Plum Wall",      rivals: ["morwen", "hob"],                             goal: { gold: 6 },     mood: "stone", needs: ["odile"],              level: "knight", you: 7, them: 3 },
  { id: "table",    name: "The Long Table",     rivals: ["wenna", "rook", "quill", "anselm", "tansy"], goal: { rounds: 10 },  mood: "table", needs: ["orchard"],            level: "knight", you: 8, them: 3 },
  { id: "bench",    name: "The Bench",          rivals: ["monarch"], boss: true, last: true,           goal: { throne: true }, mood: "regent", needs: ["table"],             level: "king",   you: 7, them: 3 },
];
// everybody in the kitchens is up too late, and has 2 hearts
const kitchen = [
  { id: "coal",     name: "The Coal Hole",      rivals: ["tansy"],                                     mood: "iron",  level: "squire", them: 2 },
  { id: "cellar",   name: "The Wine Cellar",    rivals: ["garrick", "osric"],                          mood: "gold",  level: "squire", them: 2 },
  { id: "scullery", name: "The Scullery",       rivals: ["elspeth", "isolde"],                         mood: "stone", level: "squire", them: 2 },
  { id: "hearth",   name: "The Great Hearth",   rivals: ["hob"],                                       mood: "iron",  level: "squire", them: 2 },
  { id: "larder",   name: "The Cold Larder",    rivals: ["rook", "morwen"],                            mood: "stone", level: "squire", them: 2 },
  { id: "jam",      name: "The Jam Cupboard",   rivals: ["monarch"], boss: true, last: true,                   mood: "regent", level: "knight", them: 3, goal: { throne: true } },
];
// the night in the kitchens: hearts at the first table, and what is added to those you have left at each later one
export const NIGHT = { hearts: 5, more: 1, most: 9 };
const SEAT_MOOD = b => b.region;
export const SAGAS = {
  seat: { id: "seat", key: "campaign", name: "The Vacant Seat", tab: "Vacant Seat", story: SEAT, battles: BATTLES.map(b => ({ ...b, mood: SEAT_MOOD(b), last: b.id === "regent" })) },
  walk: { id: "walk", key: "campaign.walk", name: "The Long Walk", tab: "Long Walk", story: WALK, battles: walk },
  kitchen: { id: "kitchen", key: "campaign.kitchen", name: "One Night in the Kitchens", tab: "Kitchens", story: KITCHEN, battles: kitchen, night: true },
};
for (const s of Object.values(SAGAS)) { s.by = Object.fromEntries(s.battles.map(b => [b.id, b])); for (const b of s.battles) { b.saga = s.id; Object.assign(b, { ...s.story[b.id] }, s.id === "seat" && b.boss ? { before: b.before, scene: b.scene } : {}); } }

// ---------- progress ----------
// won: { id: seal bits } (1 won · 2 with 3+ hearts · 4 the battle's own goal) · help: extra hearts · seen: talks already heard
// The Vacant Seat shares its save with the classic game. order: its halls in the order they were taken on.
// run (the kitchens only): { at, h } which table tonight, and with how many hearts. It is kept between visits.
const BLANK_SAVE = { won: {}, order: [], losses: {}, help: {}, seen: {}, endings: {}, title: null };
export const load = id => { const s = SAGAS[id], p = { ...BLANK_SAVE, here: id === "seat" ? "regent" : s.battles[0].id, ...store.get(s.key, {}) }; for (const k of ["won", "losses", "help", "seen", "endings"]) p[k] ||= {}; return p; };
const save = (id, p) => store.set(SAGAS[id].key, p);
export const current = () => { const t = store.get("campaign.tab", "seat"); return SAGAS[t] ? t : "seat"; };
const keys = p => Object.keys(REGIONS).filter(r => p.won[r + "4"]);
const count = (s, p) => s.battles.filter(b => p.won[b.id]).length;
const bits = n => (n & 1) + (n >> 1 & 1) + (n >> 2 & 1);
const sealsOf = (s, p) => s.battles.reduce((t, b) => t + (s.night && !b.last ? 0 : bits(p.won[b.id] || 0)), 0);
const sealsIn = s => s.night ? 3 : s.battles.length * 3;
const sealsNow = () => Object.values(SAGAS).reduce((t, s) => t + sealsOf(s, load(s.id)), 0);
export const progress = (id = current()) => ({ done: count(SAGAS[id], load(id)), total: SAGAS[id].battles.length });
const prev = b => SAGAS.seat.by[b.region + (+b.id.at(-1) - 1)];
export function isOpen(p, b) {
  if (b.saga === "kitchen") return SAGAS.kitchen.battles.indexOf(b) === (p.run?.at || 0);
  if (b.saga === "walk") return !b.needs.length || !!p.won[b.id] || b.needs.some(n => p.won[n]);
  return b.region === "regent" ? keys(p).length === 3 : b.id.endsWith("1") || !!p.won[b.id] || !!p.won[prev(b).id];
}
const tierOf = (p, b) => { if (b.region === "regent") return 0; const i = p.order.indexOf(b.region); return i >= 0 ? i : Math.min(2, p.order.length); };
// how a battle starts: { level, start: [{h,g} for you, then each rival], tier, help }
export function setup(b, p, help) {
  if (b.saga === "seat") { const tier = tierOf(p, b), h = Math.min(HELP_MAX, help ?? p.help[b.id] ?? 0); return { ...seatSetup(b, tier, h), tier, help: h }; }
  const night = b.saga === "kitchen", first = night && !p.run?.at, h = night && !first ? 0 : Math.min(HELP_MAX, help ?? p.help[night ? "night" : b.id] ?? 0);
  const you = night ? (first ? NIGHT.hearts : p.run.h) : b.you;
  return { level: b.level, start: [{ h: you + h, g: 3 }, ...b.rivals.map((_, i) => ({ h: Array.isArray(b.them) ? b.them[i] : b.them, g: 3 }))], tier: 0, help: h };
}
export const sealsWon = (b, g) => sealsFor({ ...b, goal: b.goal || { throne: true } }, g);
// what opened with this win and hasn't been won yet, nearest first
export function nextUp(p, b) {
  const s = SAGAS[b.saga];
  if (s.night) return p.run ? [s.battles[p.run.at]] : [];
  if (b.last) return [];
  if (s.id === "walk") { const on = s.battles.filter(x => !p.won[x.id] && x.needs.includes(b.id)); return on.length ? on : s.battles.filter(x => !p.won[x.id] && isOpen(p, x)).slice(0, 1); }
  if (!b.boss) { const n = s.by[b.region + (+b.id.at(-1) + 1)]; return p.won[n.id] ? [] : [n]; }
  return keys(p).length === 3 ? [s.by.regent].filter(x => !p.won[x.id]) : s.battles.filter(x => x.region !== "regent" && isOpen(p, x) && !p.won[x.id] && !p.order.includes(x.region));
}
// a battle is over: what it earned, kept at once, so that closing the page before going on loses nothing
export function earn(saga, id, r) {
  const s = SAGAS[saga], b = s.by[id], p = load(saga), g = r.session.g, w = r.winner || g.winner, had = worn().map(t => t.id);
  const win = r.won ?? !!w?.ids?.includes(0), before = p.won[id] || 0, out = { saga, id, win, tie: !!w?.tie && !!w?.ids?.includes(0), winner: w, before, earned: 0, hearts: Math.max(0, g.players[0].h) };
  const lossKey = s.night ? "night" : id;
  if (win) {
    if (saga === "seat" && b.region !== "regent" && !p.order.includes(b.region)) p.order.push(b.region);
    out.earned = sealsWon(b, g); p.won[id] = before | out.earned; p.losses[lossKey] = 0; out.first = !before;
  } else p.losses[lossKey] = (p.losses[lossKey] || 0) + 1;
  if (s.night) {
    const at = s.battles.indexOf(b);
    p.run = win && !b.last ? { at: at + 1, h: Math.min(NIGHT.most, out.hearts + NIGHT.more) } : null; out.more = NIGHT.more;
    if (win && b.last) p.losses.night = 0;
  }
  p.here = id; save(saga, p); if (!s.night || p.run) store.set("campaign.tab", saga);
  out.titles = worn().filter(t => !had.includes(t.id)); if (out.titles.length) store.set("campaign.title", out.titles.at(-1).id); return out;
}

// titles: something to wear after your name. They do nothing else. The classic ones first, by the classic save
const when = (saga, test) => () => test(load(saga));
const HOW = { heardof: "Win a battle", upright: "Beat Corvane", step: "Beat Thessaly", paid: "Beat Vael", keys: "All three keys", monarch: "Win, and sit", leaver: "Win, and don’t sit", sealed: "All 39 seals" };
export const TITLES = [
  ...SEAT_TITLES.map(t => ({ id: t.id, text: t.text, how: HOW[t.id] || "", saga: "seat", got: when("seat", p => t.got(p)) })),
  { id: "ferried", text: "Who Paid the Ferry", how: "Beat Wenna", saga: "walk", got: when("walk", p => p.won.ferry) },
  { id: "goosed", text: "Approved by Geese", how: "Beat Tansy", saga: "walk", got: when("walk", p => p.won.geese) },
  { id: "bedtime", text: "Up Past Bedtime", how: "Beat Odile", saga: "walk", got: when("walk", p => p.won.odile) },
  { id: "again", text: "Who Dealt Again", how: "Win, and stay", saga: "walk", got: when("walk", p => p.endings.again) },
  { id: "home", text: "Lighter of the Last Lamp", how: "Win, and go home", saga: "walk", got: when("walk", p => p.endings.home) },
  { id: "walked", text: "Sixty-One Villages", how: "All 36 seals", saga: "walk", got: when("walk", p => sealsOf(SAGAS.walk, p) === 36) },
  { id: "pim", text: "Known to Pim", how: "Beat Hob", saga: "kitchen", got: when("kitchen", p => p.won.hearth) },
  { id: "jam", text: "Never in the Pantry", how: "Win the jam", saga: "kitchen", got: when("kitchen", p => p.won.jam) },
];
const worn = () => TITLES.filter(t => t.got());
// the one the player chose; or else the newest earned here; or else what the classic game would say
export const title = (p = load("seat")) => { const all = worn(), by = id => all.find(t => t.id === id); return (by(p.title) || by(store.get("campaign.title")) || all.filter(t => t.saga === "seat" && t.id !== "sealed").pop()).text; };

// ---------- the drawing ----------
// The pen, the scenery and the four halls are the classic map's own (js/campaign.js), so that all three sheets come from one hand.
const INK = "#3b2413";
function rand(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
let rn = rand(7);
const jit = a => (rn() - 0.5) * 2 * a;
// a pen line through points: short steps, slightly off, so nothing is quite straight
function trace(pts, amp = 0.7, close) {
  const src = close ? [...pts, pts[0]] : pts; let d = "";
  src.forEach(([x, y], i) => {
    if (!i) { d = `M${x.toFixed(1)} ${y.toFixed(1)}`; return; }
    const [a, b] = src[i - 1], n = Math.max(1, Math.round(Math.hypot(x - a, y - b) / 9));
    for (let k = 1; k <= n; k++) { const t = k / n, e = k === n ? 0.35 : 1; d += `L${(a + (x - a) * t + jit(amp) * e).toFixed(1)} ${(b + (y - b) * t + jit(amp) * e).toFixed(1)}`; }
  });
  return d + (close ? "Z" : "");
}
const pen = (pts, { fill = "none", w = 1.5, close = fill !== "none", amp, op = 1, ink = INK } = {}) => `<path d="${trace(pts, amp, close)}" fill="${fill}" stroke="${ink}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"${op < 1 ? ` opacity="${op}"` : ""}/>`;
const arc = (cx, cy, rx, ry, a0, a1, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const hatch = (x, y, dx, dy, n, sx, sy, op = 0.5) => Array.from({ length: n }, (_, i) => pen([[x + i * sx, y + i * sy], [x + i * sx + dx, y + i * sy + dy]], { w: 0.9, op, amp: 0.5 })).join("");
const at = (x, y, s, body) => ({ y, svg: `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>` });
const mountain = (x, y, s = 1, tint = "#cdb087") => { const h = 46 + jit(7), k = jit(6); return at(x, y, s, pen([[-34, 0], [-14, -h * 0.55], [k, -h], [13, -h * 0.6], [34, 0]], { fill: tint, close: false }) + pen([[k, -h], [k + 4, -h * 0.72], [k - 2, -h * 0.5], [k + 5, -h * 0.25]], { w: 1.1 }) + hatch(k + 8, -h * 0.72, 7, 14, 4, 4.6, 10)); };
const hill = (x, y, s = 1, tint = "#cfb98a") => at(x, y, s, pen(arc(0, 0, 30, 17, 180, 360), { fill: tint, close: false }) + hatch(12, -12, 5, 7, 3, 5, 3.6, 0.45));
const pine = (x, y, s = 1, tint = "#97946a") => at(x, y, s, pen([[0, 0], [0, -6]], { w: 1.8 }) + pen([[-8, -5], [-3, -13], [-6, -13], [0, -27], [6, -13], [3, -13], [8, -5]], { fill: tint, w: 1.2, amp: 0.4 }));
const tree = (x, y, s = 1, tint = "#a5a06e") => at(x, y, s, pen([[0, 0], [0, -8]], { w: 1.8 }) + pen(arc(0, -15, 8.5, 8.5, 0, 340, 10), { fill: tint, w: 1.2, amp: 0.9 }));
const tuft = (x, y) => at(x, y, 1, pen([[-4, 0], [-6, -5]], { w: 1, op: 0.6 }) + pen([[0, 0], [0, -7]], { w: 1, op: 0.6 }) + pen([[4, 0], [6, -5]], { w: 1, op: 0.6 }));
const rock = (x, y, s = 1) => at(x, y, s, pen([[-9, 0], [-6, -7], [2, -9], [9, -3], [10, 0]], { fill: "#bfa57c", w: 1.2, amp: 0.4 }));
const wave = (x, y, s = 1) => at(x, y, s, pen([...arc(-7, 0, 7, 4, 180, 350, 6), ...arc(7, 0, 7, 4, 190, 360, 6)], { w: 1, op: 0.55, amp: 0.2, ink: "#2f4a44" }));
const house = (x, y, s = 1) => at(x, y, s, pen(box(-9, -10, 9, 0), { fill: "#d9c39a", w: 1.2, amp: 0.4 }) + pen([[-12, -10], [0, -20], [12, -10]], { fill: "#a97a52", w: 1.2, amp: 0.4 }) + pen([[-2, 0], [-2, -6], [3, -6], [3, 0]], { w: 1, amp: 0.2 }));
const ship = (x, y, s = 1) => at(x, y, s, pen([[-20, -6], [20, -6], [14, 4], [-14, 4]], { fill: "#9a6a40", w: 1.4 }) + pen([[0, -6], [0, -38]], { w: 1.6 }) + pen([[2, -35], [18, -22], [2, -12]], { fill: "#eadcb8", w: 1.2 }) + pen([[-2, -32], [-14, -20], [-2, -12]], { fill: "#7fa287", w: 1.2 }) + pen([[0, -38], [8, -41], [0, -43]], { fill: "#2c6b49", w: 1 }));
const smoke = (x, y) => [0, 1, 2].map(i => pen(arc(x + 5 + i * 9, y - 7 - i * 10, 6 + i * 2.6, 5 + i * 2, 120, 400, 9), { fill: "rgba(120,96,74,.28)", close: false, w: 1.1, op: 0.75 })).join("");
const crenel = (x0, x1, y, h, n) => { const o = [], w = (x1 - x0) / (n * 2 - 1); for (let i = 0; i < n * 2 - 1; i++) { const top = i % 2 ? y : y - h; o.push([x0 + i * w, top], [x0 + (i + 1) * w, top]); } return o; };

const ironHall = (x, y, s) => at(x, y, s,
  smoke(-24, -132) + smoke(24, -116) +
  pen([[-104, 8], [-92, -14], [-78, -10], [-70, -30], [-54, -24], [54, -26], [66, -34], [80, -12], [92, -16], [106, 8]], { fill: "#b08a62" }) + hatch(-88, -4, 6, 9, 4, 7, -2) + hatch(66, -18, 6, 12, 5, 7, 2) +
  pen([[-32, -80], [-29, -130], [-19, -130], [-16, -80]], { fill: "#8d5a3a" }) + pen([[-34, -122], [-14, -122]]) + pen([[16, -80], [19, -114], [29, -114], [32, -80]], { fill: "#8d5a3a" }) + pen([[15, -107], [33, -107]]) +
  pen([[-50, 0], ...crenel(-50, 50, -78, 9, 5), [50, 0]], { fill: "#b77a4e" }) +
  pen([[-74, 2], ...crenel(-76, -46, -62, 8, 3), [-48, 2]], { fill: "#a4683f" }) + pen([[48, 2], ...crenel(46, 76, -62, 8, 3), [74, 2]], { fill: "#a4683f" }) +
  pen([[-61, -62], [-61, -88], [-46, -83], [-61, -77]], { fill: "#9a5228", w: 1.3 }) + pen([[61, -62], [61, -88], [76, -83], [61, -77]], { fill: "#9a5228", w: 1.3 }) +
  pen([[-17, 2], [-17, -26], ...arc(0, -26, 17, 17, 180, 360, 8), [17, 2]], { fill: "#2c140a", w: 2 }) + `<path d="M-12 1V-22a12 12 0 0 1 24 0V1Z" fill="url(#cpForge)"/>` + pen([[-6, 1], [-6, -32]], { w: 1.6 }) + pen([[6, 1], [6, -32]], { w: 1.6 }) + pen([[-14, -14], [14, -14]], { w: 1.6 }) +
  [-36, 36].map(i => pen(box(i - 3, -54, i + 3, -40), { fill: "#ffb04a", w: 1.2, amp: 0.3 })).join("") + pen(box(-4, -66, 4, -54), { fill: "#ffb04a", w: 1.2, amp: 0.3 }) +
  hatch(-70, -46, 8, 0, 6, 0, 7, 0.4) + hatch(28, -28, 14, 0, 4, 0, 7, 0.4));

const arch = (x, y, w, h, fill) => pen([[x - w, y], [x - w, y - h], [x, y - h - w * 1.5], [x + w, y - h], [x + w, y]], { fill, w: 1.3, amp: 0.3 });
const stoneHall = (x, y, s) => at(x, y, s,
  pen([[-108, 8], [-70, -6], [0, -9], [70, -8], [108, 8]], { fill: "#b8b08a" }) +
  pen(box(40, -108, 72, 0), { fill: "#c9bcc6" }) + pen([[35, -108], [56, -156], [77, -108]], { fill: "#6d5394" }) + pen([[56, -156], [56, -168]], { w: 1.4 }) + pen([[51, -163], [61, -163]], { w: 1.4 }) + arch(56, -76, 9, 14, "#2b1c42") + pen([[50, -78], [52, -90], [60, -90], [62, -78]], { fill: "#c9a24b", w: 1.2, amp: 0.2 }) + pen(box(53, -48, 59, -34), { fill: "#2b1c42", w: 1.1, amp: 0.2 }) +
  pen([[-22, 0], [-22, -62], [10, -96], [42, -62], [42, 0]], { fill: "#d6cad2" }) + pen([[-28, -58], [10, -98], [48, -58]], { w: 3, ink: "#4d3673" }) + pen(arc(10, -62, 9, 9, 0, 340, 12), { fill: "#7a5fa8", w: 1.4, amp: 0.3 }) + pen([[10, -71], [10, -53]], { w: 1 }) + pen([[1, -62], [19, -62]], { w: 1 }) +
  arch(10, 0, 11, 22, "#2b1c42") + arch(-10, -8, 4, 16, "#7a5fa8") + arch(31, -8, 4, 16, "#7a5fa8") +
  pen(box(-88, -34, -22, 0), { fill: "#cdbfc9" }) + pen([[-94, -34], [-84, -48], [-22, -48], [-22, -34]], { fill: "#6d5394" }) + [-78, -62, -46, -31].map(i => arch(i, 0, 5.5, 14, "#4a3a5e")).join("") + hatch(-80, -46, -4, 11, 9, 7, 0, 0.35));
const cypress = (x, y, s = 1) => at(x, y, s, pen([[0, 0], [-6, -10], [-5, -28], [0, -42], [5, -28], [6, -10]], { fill: "#7d8560", w: 1.2, amp: 0.5 }) + hatch(1, -30, 3, 6, 3, 0, 8, 0.4));

const goldHall = (x, y, s) => at(x, y, s,
  pen([[-112, 0], [112, 0], [108, 12], [-108, 12]], { fill: "#bfa57c" }) + hatch(-96, 1, 0, 10, 13, 16, 0, 0.4) +
  pen(box(-98, -34, -58, 0), { fill: "#cbb98c" }) + pen([[-102, -34], [-78, -52], [-54, -34]], { fill: "#3c7a57" }) + pen(box(-86, -20, -72, 0), { fill: "#5b452c", w: 1.2 }) +
  pen(box(58, -34, 98, 0), { fill: "#cbb98c" }) + pen([[54, -34], [78, -52], [102, -34]], { fill: "#3c7a57" }) + pen(box(71, -20, 85, 0), { fill: "#5b452c", w: 1.2 }) +
  pen([[-27, -78], ...arc(0, -84, 27, 30, 180, 360, 12), [27, -78]], { fill: "#2f6f4e" }) + [-12, 0, 12].map(i => pen([[i * 1.6, -80], [i * 0.7, -110]], { w: 1, op: 0.6 })).join("") + pen(box(-6, -126, 6, -113), { fill: "#e0c98f", w: 1.2 }) + pen([[-8, -126], [0, -138], [8, -126]], { fill: "#d9a83c", w: 1.2 }) +
  pen(box(-60, -58, 60, 0), { fill: "#ddcb9d" }) + pen([[-66, -58], [0, -86], [66, -58]], { fill: "#e6d6aa" }) + pen(arc(0, -68, 7.5, 7.5, 0, 345, 12), { fill: "#e2ac3a", w: 1.3, amp: 0.2 }) + pen([[0, -72], [0, -64]], { w: 1.1 }) +
  pen([[-13, 0], [-13, -40], [13, -40], [13, 0]], { fill: "#10311f", w: 1.4 }) + pen([[0, 0], [0, -40]], { w: 1, ink: "#c9a24b" }) +
  [-50, -36, -21, 21, 36, 50].map(i => pen(box(i - 3.4, -54, i + 3.4, 0), { fill: "#f0e2bd", w: 1.2, amp: 0.3 })).join("") +
  pen(box(-116, -12, -104, 0), { fill: "#a97a52", w: 1.2 }) + pen(box(-110, -22, -99, -12), { fill: "#b88a5e", w: 1.2 }));

// the empty throne under its arch, with a lock for each key
const THRONE = `<g class="cp-throne"><path d="M-26-20-24-78-15-68-10-92-4-76 0-102 4-76 10-92 15-68 24-78 26-20Z" fill="#c9a24b" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M-17-26-16-62 0-72 16-62 17-26Z" fill="#7d2a1f" stroke="${INK}" stroke-width="1.4"/><path d="M-9-34-8-56 0-61 8-56 9-34Z" fill="none" stroke="#c9a24b" stroke-width="1.2" opacity=".8"/><circle cy="-81" r="3.4" fill="#efe0b4" stroke="${INK}"/><path d="M-34-24h68v9h-68Z" fill="#b28a36" stroke="${INK}" stroke-width="1.6"/><path d="M-36-44q9-5 13 1l-1 19h-9Z M36-41q-9-5-13 1l1 16h9Z" fill="#d9b65c" stroke="${INK}" stroke-width="1.6"/><path d="M-32-15l-3 15h10l2-15Z M32-15l3 15h-10l-2-15Z" fill="#9b7429" stroke="${INK}" stroke-width="1.6"/><path d="M-22-15h44l-2 8h-40Z" fill="#5d1d15" stroke="${INK}" stroke-width="1.2"/></g>`;
const FC = { iron: "#b0602f", stone: "#7a5fa8", gold: "#3a8a60" };
const throneHall = (x, y, s, got, open) => at(x, y, s,
  Array.from({ length: 17 }, (_, i) => { const a = (190 + i * 10) * Math.PI / 180, r = i % 2 ? 128 : 142; return pen([[104 * Math.cos(a), -58 + 104 * Math.sin(a)], [r * Math.cos(a), -58 + r * Math.sin(a)]], { w: 1.3, op: 0.55, ink: "#8d6420" }); }).join("") +
  pen([[-92, 0], [-92, -74], [-66, -74], [-66, 0]], { fill: "#bda57c" }) + pen([[-97, -74], ...crenel(-97, -61, -80, 7, 3), [-61, -74]], { fill: "#c9b48a" }) + pen([[66, 0], [66, -74], [92, -74], [92, 0]], { fill: "#bda57c" }) + pen([[61, -74], ...crenel(61, 97, -80, 7, 3), [97, -74]], { fill: "#c9b48a" }) + hatch(-88, -62, 10, 0, 6, 4, 9, 0.35) + hatch(74, -62, 10, 0, 6, 2, 9, 0.35) +
  pen([[-68, 0], [-68, -84], [-52, -122], [-26, -146], [0, -156], [26, -146], [52, -122], [68, -84], [68, 0]], { fill: "#cbb48a", w: 2 }) +
  pen([[-54, 0], [-54, -82], [-40, -112], [-20, -130], [0, -138], [20, -130], [40, -112], [54, -82], [54, 0]], { fill: open ? "#5a3b1c" : "#2a1b12", w: 1.6 }) + `<ellipse cy="-54" rx="46" ry="62" fill="url(#cpGlow)" opacity="${open ? 1 : 0.55}"/>` +
  `<g transform="translate(0 -6)">${THRONE}</g>` +
  pen([[-74, 0], [74, 0], [80, 9], [-80, 9]], { fill: "#d8c59b" }) + pen([[-80, 9], [80, 9], [88, 19], [-88, 19]], { fill: "#c8b286" }) + pen([[-88, 19], [88, 19], [97, 30], [-97, 30]], { fill: "#b99f72" }) +
  ["iron", "stone", "gold"].map((k, i) => { const a = [[-61, -100], [0, -147], [61, -100]][i], on = got.includes(k); return `<g transform="translate(${a})"><circle r="11.5" fill="${on ? FC[k] : "#4b3a2a"}" stroke="${on ? "#f0d68a" : INK}" stroke-width="2"/><path d="M0-5.5a3.6 3.6 0 0 1 1.8 6.7l1.2 4.6h-6l1.2-4.6A3.6 3.6 0 0 1 0-5.5Z" fill="${on ? "#ffe9a8" : "#1a110b"}"/></g>`; }).join(""));
const compass = (x, y, s) => at(x, y, s, pen(arc(0, 0, 24, 24, 0, 350, 26), { w: 1.2, op: 0.7 }) + pen(arc(0, 0, 19, 19, 0, 350, 22), { w: 0.8, op: 0.5 }) + [0, 90, 180, 270].map(a => `<g transform="rotate(${a})"><path d="M0-32 5-6 0 0Z" fill="${INK}"/><path d="M0-32-5-6 0 0Z" fill="#eadbbd" stroke="${INK}" stroke-width=".9"/></g>`).join("") + `<text y="-36" text-anchor="middle" font-size="15" fill="${INK}" style="font-family:var(--display)">N</text>`);


// ---------- landmarks on the Long Walk: each stands on y = 0 ----------
const W = (x0, y0, x1, y1, fill = "#d9c39a", w = 1.4) => pen(box(x0, y0, x1, y1), { fill, w, amp: 0.4 });
const line = (pts, w = 1.2, ink = INK, op = 1) => pen(pts, { w, ink, op, amp: 0.4 });
const lit = (x, y, w = 7, h = 9) => W(x - w / 2, y - h, x + w / 2, y, "#ffb94f", 1.2) + line([[x, y - h], [x, y]], 0.9) + line([[x - w / 2, y - h / 2], [x + w / 2, y - h / 2]], 0.9);
const lamp = (x, y, on, h = 30) => `${on ? `<circle cx="${x}" cy="${y - h - 4}" r="15" fill="url(#cpGlow)" opacity=".85"/>` : ""}` + line([[x, y], [x, y - h]], 2.2) + pen([[x - 4, y - h], [x - 5, y - h - 8], [x, y - h - 12], [x + 5, y - h - 8], [x + 4, y - h]], { fill: on ? "#ffd25e" : "#4b3a2a", w: 1.3, amp: 0.2 });
const post = (x, y, h, w = 3) => W(x - w / 2, y - h, x + w / 2, y, "#9a6a40", 1.2);

const goose = (x, y, s = 1, flip = 1, fill = "#f3ead2") => `<g transform="translate(${x} ${y}) scale(${s * flip} ${s})">` + line([[-2, -4], [-3, 1], [0, 1]], 1.5, "#b5581f") + line([[3, -4], [3, 1], [6, 1]], 1.5, "#b5581f") +
  pen([[-16, -11], [-9, -9], [-3, -14], [4, -13], [7, -19], [6, -26], [9, -30], [13, -29], [15, -26], [12, -24], [12, -18], [12, -9], [7, -3], [-5, -3], [-12, -6]], { fill, w: 1.3, amp: 0.3 }) + pen([[14, -28], [20, -25], [13, -24]], { fill: "#d9772c", w: 1.1, amp: 0.1 }) + `<circle cx="11" cy="-27" r="1.1" fill="${INK}"/>` + line([[-9, -8], [-2, -7], [4, -10]], 1) + "</g>";

const ferryL = (x, y, s) => at(x, y, s,
  // the landing: planks on posts, a bell, and the rope the boat is pulled along
  [-92, -70, -48].map(i => line([[i, -6], [i, 16]], 2.6)).join("") + pen([[-104, -10], [-40, -10], [-40, -4], [-104, -4]], { fill: "#b88a5e", w: 1.4 }) + [-94, -82, -70, -58, -48].map(i => line([[i, -10], [i, -4]], 0.9)).join("") +
  W(-104, -40, -76, -10, "#cbb48a") + pen([[-109, -40], [-90, -58], [-71, -40]], { fill: "#6d5394", w: 1.4 }) + lit(-90, -22, 8, 10) + smoke(-84, -54) +
  post(-46, -6, 34, 4) + line([[-46, -40], [-36, -40]], 1.8) + pen([[-40, -38], [-41, -31], [-31, -31], [-32, -38]], { fill: "#e2ac3a", w: 1.2, amp: 0.2 }) +
  line([[-46, -26], [0, -18], [46, -20], [110, -30]], 1.3) +
  pen([[-26, 2], [62, 2], [52, 17], [-18, 17]], { fill: "#9a6a40", w: 1.8 }) + line([[-22, 8], [58, 8]], 1) + [-18, 2, 22, 40, 54].map(i => line([[i, 2], [i, -13]], 1.7)).join("") + line([[-20, -13], [56, -13]], 2) +
  pen([[10, 2], [8, -14], [12, -22], [20, -22], [25, -14], [24, 2]], { fill: "#5d4183", w: 1.5 }) + pen(arc(16, -27, 5.5, 6, 0, 345, 9), { fill: "#a8764e", w: 1.2, amp: 0.2 }) + pen([[9, -24], [10, -34], [18, -36], [23, -30], [22, -22], [20, -29], [13, -31]], { fill: "#3a2a55", w: 1.1, amp: 0.2 }) + line([[20, -25], [27, -23]], 1.6) + line([[24, -12], [34, -19]], 2) +
  [[-60, 24], [0, 27], [78, 20]].map(([a, b]) => wave(a, b).svg).join(""));

const innL = (x, y, s) => at(x, y, s,
  smoke(28, -98) + W(18, -100, 30, -74, "#a97a52") +
  W(-46, -38, 46, 0, "#e0cca0", 1.6) + W(-50, -66, 50, -38, "#ead9b2", 1.6) + pen([[-58, -64], [-34, -92], [34, -92], [58, -64]], { fill: "#3c7a57", w: 1.8 }) + [-76, -84].map(i => line([[-46 - (i + 76) * 1, i], [46 + (i + 76), i]], 0.8, INK, 0.45)).join("") +
  [-50, -26, 0, 26, 50].map(i => line([[i, -66], [i, -38]], 2.2, "#6b452a")).join("") + line([[-50, -38], [50, -38]], 2.6, "#6b452a") + [[-50, -26], [26, 50]].map(([a, b]) => line([[a, -38], [b, -66]], 1.8, "#6b452a")).join("") +
  lit(-13, -45, 10, 13) + lit(13, -45, 10, 13) + lit(-30, -12, 13, 14) + lit(31, -12, 13, 14) + pen([[-9, 0], [-9, -18], ...arc(0, -18, 9, 9, 180, 360, 6), [9, 0]], { fill: "#5b3a20", w: 1.5 }) + line([[5, -9], [6, -9]], 2, "#e2ac3a") +
  post(70, 0, 60, 4) + line([[70, -56], [92, -56]], 2.4) + line([[76, -56], [76, -50]], 1) + line([[90, -56], [90, -50]], 1) + pen(arc(83, -39, 12, 12, 0, 350, 16), { fill: "#2c6b49", w: 1.6, amp: 0.3 }) + `<path d="M83-48a9 9 0 1 0 7 14 8 8 0 0 1-7-14Z" fill="#f4dc92" stroke="${INK}" stroke-width="1"/>` +
  pen([[-76, 0], [-76, -14], [-60, -14], [-60, 0]], { fill: "#9a6a40", w: 1.3 }) + line([[-77, -9], [-59, -9]], 1) + line([[-77, -4], [-59, -4]], 1));

const geeseL = (x, y, s) => at(x, y, s,
  pen([[-84, -4], [-66, -16], [-24, -20], [6, -14], [20, -4], [8, 9], [-32, 14], [-70, 9]], { fill: "#9dbdab", w: 1.4, ink: "#2f4a44" }) + [[-52, -4], [-20, 2], [-34, -11]].map(([a, b]) => wave(a, b, 0.8).svg).join("") +
  [[-90, 4], [-88, 0], [18, 8], [24, 4]].map(([a, b]) => line([[a, b], [a - 2, b - 16]], 1.2) + line([[a + 3, b], [a + 5, b - 13]], 1.2)).join("") +
  goose(-40, -2, 0.72, 1, "#e9dfc6") + goose(-8, -4, 0.62, -1) + goose(-70, 16, 0.85, 1) + goose(6, 18, 0.8, -1, "#e9dfc6") +
  pen([[34, 4], [38, -9], [54, -13], [70, -8], [76, 4]], { fill: "#bfa57c", w: 1.5 }) + hatch(60, -6, 5, 7, 2, 6, 1) + goose(54, -12, 1.35, -1, "#fbf4e0") +
  // Chancellor wears nothing, but one can tell
  line([[88, 4], [88, -22]], 1.8) + line([[100, 4], [100, -20]], 1.8) + line([[112, 4], [112, -21]], 1.8) + line([[82, -15], [118, -14]], 1.8) + line([[82, -7], [118, -6]], 1.8));

const millL = (x, y, s) => at(x, y, s,
  W(-20, -52, 44, 0, "#d5c3a0", 1.6) + hatch(-10, -14, 9, 0, 4, 12, 0, 0.45) + hatch(-14, -30, 8, 0, 3, 16, 1, 0.35) + pen([[-28, -50], [12, -92], [52, -50]], { fill: "#b77a4e", w: 1.8 }) + [-60, -70, -80].map((h, i) => line([[-18 + i * 10, h], [42 - i * 10, h]], 0.8, INK, 0.45)).join("") + lit(28, -26, 11, 13) + lit(12, -60, 9, 10) +
  pen([[2, 0], [2, -24], [18, -24], [18, 0]], { fill: "#5b3a20", w: 1.4 }) + W(44, -28, 70, 0, "#c9b48a") + pen([[40, -28], [74, -28], [70, -40], [44, -40]], { fill: "#a4683f", w: 1.4 }) + [[52, 0], [63, 0], [58, -9]].map(([a, b]) => pen([[a - 6, b], [a - 7, b - 7], [a - 3, b - 10], [a + 3, b - 10], [a + 7, b - 7], [a + 6, b]], { fill: "#ecdcb9", w: 1.1, amp: 0.3 })).join("") +
  `<g class="cv-wheel" style="transform-origin:-42px -24px">` + pen(arc(-42, -24, 29, 29, 0, 350, 30), { w: 2.6, close: true }) + pen(arc(-42, -24, 23, 23, 0, 350, 24), { w: 1.3, close: true }) + Array.from({ length: 10 }, (_, i) => { const a = i * 36 * Math.PI / 180, c = Math.cos(a), t = Math.sin(a); return line([[-42, -24], [-42 + 23 * c, -24 + 23 * t]], 1.5, "#6b452a") + line([[-42 + 22 * c, -24 + 22 * t], [-42 + 34 * c, -24 + 34 * t]], 3.4, "#8d5a3a"); }).join("") + pen(arc(-42, -24, 4.500, 4.500, 0, 345, 9), { fill: "#8d5a3a", w: 1.4, amp: 0.2 }) + "</g>" +
  pen([[-96, 4], [-70, 0], [-36, 3], [-12, 1], [-14, 12], [-50, 15], [-94, 14]], { fill: "#9dbdab", w: 1.3, ink: "#2f4a44" }) + [[-74, 9], [-38, 10]].map(([a, b]) => wave(a, b, 0.7).svg).join(""));

const lightL = (x, y, s) => at(x, y, s,
  `<path d="M0-118-96-142-96-96Z M0-118 104-140 104-98Z" fill="#ffe08a" opacity=".42"/><circle cx="0" cy="-118" r="26" fill="url(#cpGlow)"/>` +
  pen([[-46, 8], [-38, -8], [-22, -6], [-14, -14], [18, -14], [28, -4], [42, -6], [52, 8]], { fill: "#a89a7c", w: 1.5 }) + hatch(-34, -2, 6, 7, 3, 9, 0) + hatch(22, 0, 7, 6, 3, 8, 1) +
  pen([[-17, -12], [-10, -102], [10, -102], [17, -12]], { fill: "#efe3c4", w: 1.8 }) + [[-34, -15.4, 15.4], [-62, -13.2, 13.2], [-90, -11, 11]].map(([h, a, b]) => pen([[a, h], [b, h], [b - 1, h - 14], [a + 1, h - 14]], { fill: "#a33b26", w: 1.2, amp: 0.3 })).join("") + pen([[-5, -12], [-5, -26], ...arc(0, -26, 5, 5, 180, 360, 5), [5, -12]], { fill: "#3b2413", w: 1.3 }) +
  W(-15, -106, 15, -101, "#5b452c", 1.4) + W(-8, -124, 8, -106, "#ffe79a", 1.5) + line([[0, -124], [0, -106]], 1) + pen([[-12, -124], [0, -137], [12, -124]], { fill: "#2c6b49", w: 1.5 }) + line([[0, -137], [0, -144]], 1.5) +
  W(24, -24, 46, -4, "#d9c39a") + pen([[20, -24], [35, -36], [50, -24]], { fill: "#a97a52", w: 1.3 }) + lit(35, -10, 6, 7));

const fish = (x, y, s = 1, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">` + pen([[-8, 0], [-3, -3.500], [3, -3], [7, 0], [3, 3], [-3, 3.500]], { fill: "#9fb4b0", w: 1, amp: 0.1 }) + pen([[-8, 0], [-13, -4], [-12, 4]], { fill: "#9fb4b0", w: 1, amp: 0.1 }) + `<circle cx="4" cy="-.6" r=".9" fill="${INK}"/></g>`;
const stall = (x, c) => post(x - 24, 0, 42) + post(x + 24, 0, 42) + W(x - 26, -18, x + 26, -12, "#b88a5e") + W(x - 23, -12, x + 23, 0, "#8d5a3a") + Array.from({ length: 6 }, (_, i) => { const a = x - 30 + i * 10; return pen([[a, -42], [a + 10, -42], [a + 10, -32], ...arc(a + 5, -32, 5, 4, 0, 180, 4)], { fill: i % 2 ? "#eadcb8" : c, w: 1.1, amp: 0.2 }); }).join("") + line([[x - 30, -42], [x + 30, -42]], 2);
const marketL = (x, y, s) => at(x, y, s,
  stall(-44, "#2c6b49") + stall(28, "#a33b26") + [-58, -44, -31].map((i, k) => fish(i, -21 - k % 2, 0.95, k * 8 - 8)).join("") + [16, 30, 42].map((i, k) => fish(i, -21, 0.9, 10 - k * 9)).join("") +
  line([[62, -40], [84, -37], [106, -41]], 1.2) + post(62, 0, 42) + post(106, 0, 43) + [70, 80, 90, 99].map(i => fish(i, -28, 0.85, 88)).join("") +
  pen([[-96, 0], [-99, -15], [-77, -15], [-80, 0]], { fill: "#b88a5e", w: 1.3 }) + line([[-98, -8], [-78, -8]], 1) + [[-93, -18, 60], [-87, -19, 95], [-82, -18, 120]].map(([a, b, r]) => fish(a, b, 0.8, -r)).join("") +
  W(78, -12, 96, 0, "#a97a52") + line([[78, -6], [96, -6]], 1));

// a gate with nothing on either side of it
const borderL = (x, y, s) => at(x, y, s,
  W(-66, -46, -38, 0, "#8d2f22", 1.6) + [-60, -53, -46].map(i => line([[i, -46], [i, 0]], 0.9, INK, 0.5)).join("") + pen([[-72, -46], [-52, -66], [-32, -46]], { fill: "#5d4183", w: 1.6 }) + pen([[-59, 0], [-59, -28], ...arc(-52, -28, 7, 7, 180, 360, 5), [-45, 0]], { fill: "#2a170a", w: 1.3 }) +
  line([[-52, -66], [-52, -88]], 1.6) + pen([[-52, -88], [-28, -83], [-36, -78], [-28, -72], [-52, -74]], { fill: "#b77a4e", w: 1.3 }) +
  W(-18, -34, -10, 0, "#6b452a", 1.5) + W(74, -32, 82, 0, "#6b452a", 1.5) + Array.from({ length: 8 }, (_, i) => pen([[-22 + i * 13, -27 - i * .2], [-9 + i * 13, -27.300 - i * .2], [-9 + i * 13, -20 - i * .2], [-22 + i * 13, -19.700 - i * .2]], { fill: i % 2 ? "#f0e2bd" : "#a33b26", w: 1.2, amp: 0.3 })).join("") + W(-32, -29, -20, -17, "#4b3a2a", 1.3) +
  // the old border, some way over there
  [[98, -3], [110, 1]].map(([a, b]) => line([[a, b], [a + 1, b - 15]], 2, INK, 0.45)).join("") + line([[94, -10], [116, -8]], 1.3, INK, 0.45) +
  pen([[-96, 0], [-94, -12], [-80, -12], [-78, 0]], { fill: "#5a5753", w: 1.4 }) + line([[-97, -12], [-77, -12]], 2) + smoke(-92, -10) + [-94, -87, -80].map(i => line([[i, 0], [i + 2, 4]], 2)).join(""));

const shutter = (x, y) => W(x - 8, y - 20, x + 8, y, "#6f8d82", 1.3) + line([[x, y - 20], [x, y]], 1) + [-16, -12, -8, -4].map(i => line([[x - 6, y + i], [x - 1, y + i]], 0.7, INK, 0.5) + line([[x + 1, y + i], [x + 6, y + i]], 0.7, INK, 0.5)).join("") + pen([[x - 12, y - 16], [x - 10, y - 20], [x + 12, y - 4], [x + 10, y]], { fill: "#c79d68", w: 1.1, amp: 0.3 }) + pen([[x + 12, y - 16], [x + 10, y - 20], [x - 12, y - 4], [x - 10, y]], { fill: "#b88a5e", w: 1.1, amp: 0.3 });
const summerL = (x, y, s) => at(x, y, s,
  pen([[-104, 6], [-70, -4], [70, -4], [104, 6]], { fill: "#bfae7c", w: 1.4 }) +
  W(-78, -50, 78, 0, "#e9d9b6", 1.7) + pen([[-86, -50], [-66, -76], [66, -76], [86, -50]], { fill: "#a4683f", w: 1.8 }) + [-58, -67].map(h => line([[-80 - (h + 50) * .8, h], [80 + (h + 50) * .8, h]], 0.8, INK, 0.45)).join("") +
  W(-26, -80, 26, 0, "#f1e4c5", 1.7) + pen([[-34, -80], [0, -106], [34, -80]], { fill: "#b77a4e", w: 1.8 }) + pen(arc(0, -88, 5.500, 5.500, 0, 345, 10), { fill: "#3b2413", w: 1.3, amp: 0.2 }) +
  W(-9, -122, 9, -102, "#efe3c4", 1.4) + pen([[-12, -122], [0, -134], [12, -122]], { fill: "#6f8d82", w: 1.4 }) + line([[0, -134], [0, -142]], 1.5) +
  shutter(-62, -18) + shutter(-40, -18) + shutter(40, -18) + shutter(62, -18) + shutter(-13, -48) + shutter(13, -48) + pen([[-10, 0], [-10, -28], [10, -28], [10, 0]], { fill: "#9a5228", w: 1.5 }) + line([[0, 0], [0, -28]], 1) + line([[5, -13], [5, -11]], 2, "#e2ac3a") +
  W(-18, 0, 18, 4, "#d9c39a", 1.3) + W(-24, 4, 24, 9, "#cbb48a", 1.3) +
  // the piano, and the crate for the chair
  pen([[84, 4], [84, -20], [98, -24], [112, -16], [112, 4]], { fill: "#e9e0cc", w: 1.4 }) + line([[90, -22], [88, 2]], 0.9, INK, .6) + line([[102, -21], [104, 2]], 0.9, INK, .6) + W(-116, -16, -96, 4, "#b88a5e", 1.4) + line([[-116, -16], [-96, 4]], 1.1) + line([[-96, -16], [-116, 4]], 1.1));

const plum = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">` + line([[0, 0], [1, -20]], 3.4, "#6b452a") + line([[1, -14], [-9, -26]], 2.2, "#6b452a") + line([[1, -16], [11, -27]], 2.2, "#6b452a") + pen([...arc(-10, -34, 13, 12, 60, 290, 9), ...arc(8, -41, 14, 12, 200, 380, 8), ...arc(14, -30, 11, 10, 330, 480, 6)], { fill: "#8f9a62", w: 1.5, amp: 0.9 }) + [[-14, -32], [-6, -40], [2, -31], [10, -42], [15, -31], [7, -49], [-2, -24], [-17, -40]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="3.100" fill="#6a3f86" stroke="${INK}" stroke-width=".9"/>`).join("") + "</g>";
const orchardL = (x, y, s) => at(x, y, s,
  plum(-70, -24, 0.95) + plum(-26, -26, 1.1) + plum(24, -25, 1) + plum(70, -23, 1.05) +
  W(-98, -30, 98, 0, "#c98f62", 1.7) + [-20, -10].map(h => line([[-98, h], [98, h]], 0.8, INK, 0.5)).join("") + Array.from({ length: 24 }, (_, i) => line([[-92 + i * 8, -30 + (i % 3) * 10], [-92 + i * 8, -20 + (i % 3) * 10]], 0.8, INK, 0.45)).join("") + W(-101, -35, 101, -29, "#d9c39a", 1.4) +
  pen([[-52, 0], [-52, -22], ...arc(-41, -22, 11, 11, 180, 360, 7), [-30, 0]], { fill: "#5d4183", w: 1.6 }) + line([[-41, -32], [-41, 0]], 0.9) + line([[-35, -12], [-35, -10]], 2, "#e2ac3a") +
  line([[36, 4], [46, -56]], 2) + line([[47, 4], [55, -56]], 2) + [-6, -16, -26, -36, -46].map(h => line([[38 - h * .18, h], [47 - h * .16, h]], 1.5)).join("") +
  pen([[66, 4], [63, -9], [87, -9], [84, 4]], { fill: "#b88a5e", w: 1.3 }) + [[68, -11], [75, -13], [82, -11], [71, -15], [79, -16]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="3.300" fill="#6a3f86" stroke="${INK}" stroke-width=".9"/>`).join(""));

const lantern = (x, y, c) => line([[x, y - 5], [x, y]], 1) + `<circle cx="${x}" cy="${y + 5}" r="11" fill="url(#cpGlow)" opacity=".8"/>` + pen(arc(x, y + 5, 4.500, 5.500, 0, 345, 9), { fill: c, w: 1.1, amp: 0.2 });
const tableL = (x, y, s) => at(x, y, s,
  line([[-94, 2], [-94, -66]], 3, "#6b452a") + line([[94, 2], [94, -66]], 3, "#6b452a") + line([[-94, -64], [-60, -52], [-30, -47], [0, -45], [30, -47], [60, -52], [94, -64]], 1.1) + [[-66, "#e28a4a"], [-36, "#f3d57c"], [0, "#a98cdc"], [36, "#f3d57c"], [66, "#86b894"]].map(([a, c]) => lantern(a, -50 + Math.abs(a) * -.06 + 4, c)).join("") +
  [-58, -28, 4, 34, 62].map((i, k) => pen([[i - 7, -18], [i - 7, -29], [i - 3, -33], [i + 3, -33], [i + 7, -29], [i + 7, -18]], { fill: ["#5d4183", "#4a3a2e", "#2c6b49", "#5d4183", "#b0653a"][k], w: 1.3 }) + pen(arc(i, -38, 5, 5.500, 0, 345, 9), { fill: ["#a8764e", "#dcb48e", "#dcbf94", "#7a5032", "#eebd8e"][k], w: 1.2, amp: 0.2 }) + (k === 4 ? pen([[i - 11, -41], [i - 5, -42], [i - 4, -47], [i + 4, -47], [i + 5, -42], [i + 11, -41]], { fill: "#dcb765", w: 1.1, amp: 0.2 }) : k === 0 ? pen([[i - 6, -38], [i - 4, -45], [i + 4, -45], [i + 6, -38], [i, -41]], { fill: "#5b4a42", w: 1, amp: 0.2 }) : "")).join("") +
  pen([[-82, -20], [82, -20], [86, -14], [-86, -14]], { fill: "#f0e2bd", w: 1.6 }) + pen([[-80, -14], ...Array.from({ length: 11 }, (_, i) => [-72 + i * 14.400, i % 2 ? -7 : -4]), [80, -14]], { fill: "#e4d2a6", w: 1.2 }) + [-66, 66].map(i => line([[i - 6, 4], [i, -6], [i + 6, 4]], 2.2, "#6b452a")).join("") +
  [-70, -42, -12, 18, 50, 74].map(i => W(i - 2.500, -25, i + 2.500, -20, "#c9a24b", 1)).join("") + pen(arc(-26, -21, 7, 4, 180, 360, 6), { fill: "#b88a5e", w: 1.1, amp: .2 }) + W(30, -23, 38, -20, "#a33b26", 1) +
  W(-74, 0, 74, 4, "#a97a52", 1.3) + line([[-62, 4], [-62, 11]], 2) + line([[62, 4], [62, 11]], 2) + goose(104, 8, 0.95, -1, "#fbf4e0"));

const benchL = (x, y, s, met) => at(x, y, s,
  Array.from({ length: 13 }, (_, i) => { const a = (194 + i * 12.700) * Math.PI / 180, r = i % 2 ? 128 : 142; return pen([[112 * Math.cos(a), -40 + 104 * Math.sin(a)], [r * Math.cos(a), -40 + r * .95 * Math.sin(a)]], { w: 1.3, op: 0.5, ink: "#8d6420" }); }).join("") +
  pen([[-128, 26], [-92, 6], [-40, -3], [20, -4], [78, 4], [128, 26]], { fill: "#c9b37c", w: 1.7, close: false }) + hatch(66, 7, 8, 7, 5, 9, 3) + hatch(-104, 17, 7, 6, 4, 9, -4) +
  // one old oak
  pen([[-52, -2], [-44, -24], [-46, -52], [-34, -52], [-30, -24], [-20, -2]], { fill: "#8d6a48", w: 1.7 }) + line([[-38, -48], [-20, -66]], 4, "#8d6a48") + line([[-42, -46], [-60, -62]], 4, "#8d6a48") +
  pen([...arc(-72, -74, 24, 20, 90, 260, 9), ...arc(-50, -100, 28, 22, 190, 320, 9), ...arc(-10, -94, 28, 22, 240, 380, 9), ...arc(0, -70, 24, 18, 340, 470, 8), ...arc(-36, -62, 30, 14, 30, 150, 8)], { fill: "#9a9a5e", w: 1.8, amp: 1.1 }) + [[-66, -82], [-40, -98], [-14, -88], [-34, -74], [-2, -72]].map(([a, b]) => pen(arc(a, b, 9, 6, 190, 340, 6), { w: 1.1, op: 0.55 })).join("") +
  // the bench, with room for two
  W(0, -24, 72, -17, "#c79d68", 1.5) + W(0, -34, 72, -28, "#c79d68", 1.5) + W(-3, -13, 76, -7, "#b88a5e", 1.6) + [6, 66].map(i => line([[i, -36], [i, -8]], 3, "#6b452a") + line([[i - 2, -7], [i - 4, 6]], 3, "#6b452a") + line([[i + 5, -7], [i + 7, 5]], 2.400, "#6b452a")).join("") +
  // somebody's hat
  pen([[12, -14], [17, -17], [19, -25], [31, -25], [33, -17], [39, -14], [26, -12]], { fill: "#77633f", w: 1.5, amp: 0.3 }) + line([[18, -18], [32, -18]], 2.400, "#8d2f22") + line([[31, -24], [37, -33]], 1.3, "#3c7a57") + line([[34, -29], [39, -29]], 2.200, "#3c7a57") +
  (met ? pen([[48, -14], [47, -22], [55, -23], [57, -14]], { fill: "#f0e2bd", w: 1.1, amp: .2 }) + pen([[54, -14], [55, -21], [62, -19], [60, -13]], { fill: "#eadcb8", w: 1.1, amp: .2 }) : ""));

// the palace, seen from far off
const palaceL = (x, y, s) => at(x, y, s, pen([[-46, 0], ...crenel(-46, 46, -24, 5, 7), [46, 0]], { fill: "#cbb48a", w: 1.5 }) + [[-38, 46, "#9a5228"], [0, 62, "#5d4183"], [38, 42, "#2c6b49"]].map(([a, h, c]) => W(a - 8, -h, a + 8, 0, "#d8c59b", 1.4) + pen([[a - 11, -h], [a, -h - 18], [a + 11, -h]], { fill: c, w: 1.4 }) + lit(a, -h + 16, 5, 7)).join("") + pen([[-7, 0], [-7, -10], ...arc(0, -10, 7, 7, 180, 360, 5), [7, 0]], { fill: "#3b2413", w: 1.2 }));
// the causeway: arches across the inlet, and its lamps, of which one is dark
const causewayTall = (x0, x1, yTop, yEnd, lastOn) => { let d = ""; for (let yy = yTop; yy < yEnd; yy += 26) d += pen(box(x0 - 3, yy, x1 + 3, yy + 9), { fill: "#a89a7c", w: 1.1, amp: 0.5 }); return d + W(x0, yTop - 8, x1, yEnd + 8, "#d5c6a2", 1.7) + Array.from({ length: Math.floor((yEnd - yTop) / 11) }, (_, i) => line([[x0 + 2 + (i % 2) * 9, yTop + i * 11], [x0 + 12 + (i % 2) * 9, yTop + i * 11]], 0.8, INK, 0.4)).join(""); };

const walkSheets = {
  tall: { w: 390, h: 1716,
    at: { bench: [196, 212], table: [70, 352], orchard: [322, 470], odile: [88, 612], border: [318, 748], light: [112, 912], market: [296, 912], causeway: [195, 1082], geese: [92, 1252], mill: [304, 1252], inn: [296, 1416], ferry: [226, 1572] },
    roads: [[[226, 1572], [250, 1510], [296, 1416]], [[296, 1416], [196, 1386], [110, 1330], [92, 1252], [120, 1190], [186, 1160], [195, 1082]], [[296, 1416], [342, 1340], [304, 1252], [276, 1190], [206, 1160], [195, 1082]],
      [[195, 1082], [190, 1004], [126, 972], [112, 912], [146, 850], [220, 826], [290, 800], [318, 748]], [[195, 1082], [200, 1004], [268, 972], [296, 912], [330, 850], [342, 800], [318, 748]],
      [[318, 748], [290, 690], [190, 668], [88, 612], [60, 548], [180, 520], [322, 470], [350, 408], [200, 394], [70, 352], [46, 282], [130, 256], [196, 212]]],
    home: [[196, 212], [262, 236], [318, 226], [342, 178]], lastLamp: [217, 1142] },
  wide: { w: 1200, h: 700,
    at: { ferry: [226, 606], inn: [330, 452], geese: [452, 598], mill: [470, 320], causeway: [628, 470], light: [800, 606], market: [800, 430], border: [958, 530], odile: [1106, 420], orchard: [1010, 264], table: [806, 196], bench: [560, 168] },
    roads: [[[226, 606], [262, 530], [330, 452]], [[330, 452], [350, 540], [452, 598], [520, 580], [550, 480], [628, 470]], [[330, 452], [390, 380], [470, 320], [540, 360], [556, 450], [628, 470]],
      [[628, 470], [704, 490], [724, 580], [800, 606], [880, 620], [920, 570], [958, 530]], [[628, 470], [704, 470], [740, 430], [800, 430], [870, 440], [910, 500], [958, 530]],
      [[958, 530], [1040, 540], [1106, 420], [1130, 330], [1010, 264], [940, 290], [890, 220], [806, 196], [700, 236], [640, 210], [560, 168]]],
    home: [[560, 168], [470, 214], [390, 200], [300, 168]], lastLamp: [690, 452] },
};

// ---------- the kitchens, cut open: each room is drawn on its floor, y = 0, about 200 wide and 190 high ----------
const PALE = "#d8bd8a";
const candle = (x, y, on = true) => (on ? `<circle class="cv-flick" cx="${x}" cy="${y - 15}" r="26" fill="url(#cpGlow)" opacity=".75"/>` : "") + W(x - 3, y - 11, x + 3, y, "#f3ead2", 1.1) + pen([[x - 6, y], [x + 6, y], [x + 4, y + 3], [x - 4, y + 3]], { fill: "#c9a24b", w: 1 }) + (on ? `<path d="M${x} ${y - 21}q4.500 6 0 9q-4.500-3 0-9Z" fill="#ffd25e" stroke="#b5581f" stroke-width=".8"/>` : "");
const barrel = (x, y, r, fill = "#9a6a40") => pen(arc(x, y - r, r, r, 0, 350, 22), { fill, w: 1.7, amp: 0.4 }) + pen(arc(x, y - r, r * .8, r * .8, 0, 350, 18), { w: 1, close: true, op: .7 }) + [-.42, 0, .42].map(k => line([[x + r * k, y - r - r * .68 * (k ? .9 : 1.05)], [x + r * k, y - r + r * .68 * (k ? .9 : 1.05)]], 0.9, INK, .55)).join("") + pen([[x - 2, y - r * .55], [x + 2, y - r * .55], [x + 3, y - r * .3], [x - 3, y - r * .3]], { fill: "#c9a24b", w: 1 });
const jar = (x, y, full) => pen([[x - 6, y], [x - 7, y - 11], [x - 5, y - 14], [x + 5, y - 14], [x + 7, y - 11], [x + 6, y]], { fill: full ? "#6a3f86" : "#cdd2bd", w: 1.1, amp: 0.2 }) + W(x - 5.500, y - 18, x + 5.500, y - 14, full ? "#a33b26" : "#b9a582", 1) + (full ? W(x - 4, y - 9, x + 4, y - 4, "#f0e2bd", 0.7) : line([[x - 3, y - 10], [x - 3, y - 4]], 0.8, "#fff", .6));
const coalRoom = on => `<path d="M-52-186L-24-186 30 0-62 0Z" fill="#dfe6ee" opacity="${on ? .16 : .1}"/>` + pen([[-60, -190], [-20, -190], [-14, -168], [-52, -160]], { fill: "#4b3a2a", w: 1.5 }) + line([[-52, -160], [-40, -62]], 2, INK, .7) + line([[-14, -168], [-4, -70]], 2, INK, .7) +
  pen([[-62, 0], [-56, -22], [-44, -40], [-26, -54], [-8, -60], [14, -50], [32, -38], [48, -18], [60, 0]], { fill: "#2b2521", w: 1.8 }) + Array.from({ length: 24 }, () => { const a = -50 + rn() * 96, h = (1 - Math.abs(a + 4) / 60) * 50 * rn(); return pen([[a - 5, -h], [a - 1, -h - 6], [a + 5, -h - 4], [a + 4, -h + 2]], { fill: rn() > .5 ? "#443a33" : "#1c1714", w: 0.9, amp: 0.4 }); }).join("") +
  line([[40, -4], [56, -74]], 3, "#9a6a40") + pen([[33, 0], [36, -16], [47, -14], [45, 2]], { fill: "#877d72", w: 1.3 }) + goose(-10, -58, 1, -1, "#d9ccb4") + [[-20, -40], [4, -30], [22, -18]].map(([a, b]) => `<ellipse cx="${a}" cy="${b}" rx="2.600" ry="1.400" fill="#8a7c66" opacity=".8"/>`).join("") + candle(50, -96, on) + W(42, -93, 58, -89, "#6b452a", 1);
const cellarRoom = on => [-52, 52].map(c => pen([[c - 46, -128], ...arc(c, -128, 46, 52, 180, 360, 14), [c + 46, -128]], { w: 2.200, close: false }) + pen([[c - 38, -128], ...arc(c, -128, 38, 44, 180, 360, 12), [c + 38, -128]], { w: 1, close: false, op: .5 })).join("") + W(-5, -128, 5, -64, "#c9ac7c", 1.4) + W(-9, -134, 9, -126, "#d8bd8a", 1.3) +
  barrel(-78, 0, 25) + barrel(-28, 0, 24, "#8d5a3a") + barrel(-53, -43, 24, "#a97a52") + barrel(74, 0, 27, "#8d5a3a") + barrel(66, -52, 20) +
  W(8, -104, 46, -62, "#6b452a", 1.4) + [-97, -84, -71].map(h => [15, 27, 39].map(a => pen(arc(a, h, 4, 4, 0, 340, 8), { fill: ["#2c6b49", "#5c1b14", "#3a4a35"][(a + 97 + h) % 3 | 0], w: 1, amp: .2 })).join("")).join("") + candle(-28, -48, on) + pen([[24, 0], [22, -12], [30, -16], [38, -12], [36, 0]], { fill: "#b0653a", w: 1.2 }) + line([[20, -2], [14, -1], [10, -4]], 1.6, "#5c1b14");
const plates = (x, y, n) => Array.from({ length: n }, (_, i) => pen([[x - 13 + jit(1.500), y - i * 4], [x + 13 + jit(1.500), y - i * 4], [x + 9, y - i * 4 - 3.500], [x - 9, y - i * 4 - 3.500]], { fill: i % 3 ? "#f0e6cf" : "#cfdad0", w: 0.9, amp: 0.2 })).join("");
const sculleryRoom = on => line([[-66, -150], [-20, -140], [30, -142], [68, -152]], 1.2) + [[-46, 20, "#eadcb8"], [-16, 16, "#a98cdc"], [12, 20, "#eadcb8"]].map(([a, w, c]) => pen([[a, -145], [a + w, -142], [a + w - 1, -112], [a + w / 2, -115], [a + 1, -111]], { fill: c, w: 1.2 })).join("") +
  W(-66, -44, -12, -30, "#a89a7c", 1.6) + W(-62, -30, -52, 0, "#8d8068", 1.3) + W(-26, -30, -16, 0, "#8d8068", 1.3) + pen([...arc(-56, -46, 7, 6, 150, 390, 7), ...arc(-42, -49, 9, 7, 180, 370, 7), ...arc(-26, -46, 7, 6, 190, 390, 7)], { fill: "#eef0e4", w: 1, amp: .5 }) + line([[-39, -84], [-39, -72], [-30, -72], [-30, -64]], 3, "#877d72") + line([[-30, -60], [-30, -56]], 1.2, "#4f7fc0") +
  plates(18, 0, 17) + plates(48, 0, 24) + plates(33, -72, 0) + W(6, -112, 62, -107, "#6b452a", 1.2) + [14, 26].map(a => pen([[a - 4, -112], [a - 5, -122], [a + 5, -122], [a + 4, -112]], { fill: "#d8c59b", w: 1 })).join("") + candle(50, -112, on);
const hearthRoom = on => pen([[-92, 0], [-92, -94], [-76, -124], [-64, -190], [-34, -190], [-22, -124], [-6, -94], [-6, 0]], { fill: "#b89e78", w: 1.9 }) + W(-98, -102, 0, -92, "#cbb48a", 1.6) + hatch(-70, -130, 8, 0, 5, 6, -11, .4) + hatch(-86, -74, 8, 0, 3, 0, 20, .4) + pen([[-78, 0], [-78, -50], ...arc(-49, -50, 29, 24, 180, 360, 10), [-20, 0]], { fill: "#2a140a", w: 1.8 }) +
  (on ? `<circle class="cv-flick" cx="-49" cy="-28" r="62" fill="url(#cpGlow)" opacity=".7"/>` : "") + `<path class="cv-flick" d="M-68 0q-4-16 7-26-1 9 5 11 0-18 10-29 1 15 8 19 3-5 3-10 9 14 3 35Z" fill="url(#cpForge)" opacity="${on ? 1 : .55}"/>` + line([[-66, 0], [-34, -5]], 3.400, "#5b3a20") + line([[-62, -5], [-30, 0]], 3.400, "#5b3a20") +
  line([[-49, -72], [-49, -52]], 1.4) + pen([[-64, -50], [-34, -50], [-36, -33], [-43, -27], [-55, -27], [-62, -33]], { fill: "#2b2a29", w: 1.5 }) +
  line([[6, -158], [96, -158]], 2.400, "#6b452a") + [[18, 10, "#b0653a"], [42, 13, "#c9793f"], [68, 10, "#8d5a3a"], [88, 8, "#b0653a"]].map(([a, r, c]) => line([[a, -158], [a, -142]], 1.6) + pen(arc(a, -142 + r, r, r, 0, 345, 14), { fill: c, w: 1.4, amp: .3 }) + pen(arc(a, -142 + r, r * .68, r * .68, 0, 345, 10), { w: .8, close: true, op: .6 })).join("") +
  W(8, -46, 98, -39, "#c79d68", 1.6) + [14, 92].map(a => line([[a, -39], [a, 0]], 4, "#8d5a3a")).join("") + pen(arc(34, -46, 15, 12, 180, 360, 9), { fill: "#c98f4a", w: 1.4 }) + [28, 34, 40].map(a => line([[a, -55], [a + 2, -50]], 1)).join("") + pen([[58, -46], [56, -58], [62, -62], [74, -62], [79, -58], [77, -46]], { fill: "#e9e0cc", w: 1.3 }) + line([[70, -62], [80, -76]], 2, "#9a6a40") + candle(91, -46, on);
const ham = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">` + line([[0, 0], [0, 12]], 1.2) + pen([[-3, 12], [3, 12], [5, 20], [13, 32], [13, 46], [4, 55], [-7, 54], [-13, 44], [-11, 30], [-5, 20]], { fill: "#b5654a", w: 1.5 }) + pen([[-6, 30], [-9, 42], [-4, 50]], { w: 1, op: .6 }) + W(-4, 7, 4, 13, "#f0e2bd", 1) + "</g>";
const larderRoom = on => W(-98, -188, 98, -180, "#6b452a", 1.5) + ham(-76, -180) + ham(-44, -180, .85) + line([[-14, -180], [-14, -168]], 1) + [0, 1, 2, 3].map(i => pen(arc(-14 + (i % 2 ? 3 : -3), -162 + i * 13, 5, 7.500, 0, 345, 9), { fill: "#a8553c", w: 1.2, amp: .3 })).join("") + line([[12, -180], [12, -120]], 1.2) + [0, 1, 2, 3, 4].map(i => pen(arc(12 + (i % 2 ? 5 : -5), -164 + i * 11, 6, 6, 0, 345, 9), { fill: "#d9a95c", w: 1.1, amp: .3 })).join("") +
  W(34, -128, 98, -122, "#8d5a3a", 1.4) + W(34, -82, 98, -76, "#8d5a3a", 1.4) + W(34, -40, 98, -34, "#8d5a3a", 1.4) + line([[36, -134], [36, 0]], 2.600, "#6b452a") + line([[96, -134], [96, 0]], 2.600, "#6b452a") +
  [[52, -128, 14, 15], [80, -128, 11, 11], [54, -82, 16, 18], [84, -82, 9, 12], [64, -40, 22, 20]].map(([a, h, r, t]) => pen([[a - r, h], [a - r, h - t], [a + r, h - t], [a + r, h]], { fill: "#e2b85a", w: 1.4 }) + pen([[a, h], [a + r * .3, h - t], [a + r * .95, h - t], [a + r * .95, h]], { fill: "#f0d68a", w: 1 }) + [[a + r * .5, h - t * .4], [a + r * .7, h - t * .7]].map(([u, v]) => `<circle cx="${u}" cy="${v}" r="1.500" fill="#b98a2f"/>`).join("")).join("") +
  pen([[-94, 0], [-96, -24], [-86, -36], [-70, -36], [-60, -24], [-62, 0]], { fill: "#d8c59b", w: 1.4 }) + line([[-88, -35], [-78, -42], [-68, -35]], 1.6) + pen([[-52, 0], [-54, -18], [-44, -28], [-34, -18], [-36, 0]], { fill: "#cbb48a", w: 1.3 }) + candle(66, -60, on);
const jamRoom = (on, won) => W(-54, -176, 54, -4, "#7d5234", 2) + W(-47, -169, 47, -8, on ? "#c99a5e" : "#5b3a20", 1.4) + [-132, -94, -56].map((h, r) => W(-47, h, 47, h + 5, "#8d5a3a", 1.2) + [-36, -18, 0, 18, 36].map((a, i) => r === 1 && i === 2 ? (won ? "" : `<circle class="cv-flick" cx="0" cy="${h - 9}" r="34" fill="url(#cpGlow)"/>` + jar(a, h, true)) : jar(a + jit(1.500), h, false)).join("")).join("") +
  pen([[54, -178], [72, -186], [72, 4], [54, -4]], { fill: "#6b452a", w: 1.7 }) + line([[58, -88], [58, -80]], 2.400, "#c9a24b") + pen([[-70, 0], [-66, -16], [-56, -16], [-52, 0]], { fill: "#b88a5e", w: 1.3 }) + (won ? pen([[-6, -98], [6, -98]], { w: 1 }) : "");

const kitchenSheets = {
  tall: { w: 390, h: 930, ground: 168,
    rooms: { coal: [14, 192, 150, 398, 82, 1], cellar: [168, 192, 376, 398, 272, 1], scullery: [232, 430, 376, 652, 304, .98], hearth: [14, 430, 214, 652, 114, 1], larder: [14, 684, 222, 912, 118, 1], jam: [240, 684, 376, 912, 304, .92] },
    at: { coal: [82, 334], cellar: [292, 334], scullery: [304, 588], hearth: [136, 588], larder: [110, 846], jam: [306, 840] },
    roads: [[[40, 172], [52, 250], [70, 392], [82, 392], [160, 391], [272, 391], [352, 392], [356, 430], [350, 645], [304, 645], [222, 644], [136, 645], [60, 645], [36, 660], [40, 900], [110, 905], [230, 904], [306, 905]]],
    doors: [[146, 346, 172, 396], [338, 394, 368, 434], [210, 600, 236, 650], [22, 648, 52, 688], [218, 860, 244, 910]] },
  wide: { w: 1200, h: 700, ground: 168,
    rooms: { coal: [40, 196, 300, 424, 130, 1.1], cellar: [326, 196, 760, 424, 480, 1.1], scullery: [786, 196, 1160, 424, 900, 1.1], hearth: [690, 454, 1160, 682, 830, 1.1], larder: [326, 454, 664, 682, 450, 1.1], jam: [40, 454, 300, 682, 136, 1.1] },
    at: { coal: [232, 352], cellar: [672, 352], scullery: [1048, 352], hearth: [1030, 606], larder: [604, 606], jam: [236, 606] },
    roads: [[[84, 172], [110, 300], [150, 417], [232, 417], [312, 416], [500, 417], [672, 417], [772, 416], [920, 417], [1048, 417], [1122, 418], [1130, 440], [1118, 674], [1030, 675], [860, 675], [676, 674], [604, 675], [450, 675], [312, 674], [236, 675]]],
    doors: [[296, 372, 330, 422], [756, 372, 790, 422], [1112, 420, 1148, 458], [660, 630, 694, 680], [296, 630, 330, 680]] },
};
const ROOM = { coal: coalRoom, cellar: cellarRoom, scullery: sculleryRoom, hearth: hearthRoom, larder: larderRoom, jam: jamRoom };

// ---------- the sheets ----------
// Every place is a point on a sheet: a tall one for a phone held upright, a wide one for everything else. roads: lines through the places
const seatSheets = {
  tall: { w: 390, h: 1412, hall: { iron: [195, 172, .84], stone: [103, 1230, .74], gold: [288, 1230, .74], regent: [195, 708, .98] },
    at: { iron4: [195, 200], iron3: [92, 322], iron2: [282, 398], iron1: [112, 484], regent: [195, 750], stone1: [82, 864], stone2: [118, 984], stone3: [72, 1100], stone4: [103, 1258], gold1: [306, 876], gold2: [272, 996], gold3: [312, 1106], gold4: [288, 1258] },
    label: { iron: [195, 40], stone: [96, 1370], gold: [284, 1370] },
    road: { iron: [[195, 750], [195, 650], [140, 550], [112, 484], [190, 444], [282, 398], [250, 344], [170, 336], [92, 322], [110, 262], [195, 200]],
      stone: [[195, 750], [128, 796], [82, 864], [66, 926], [118, 984], [156, 1044], [72, 1100], [28, 1160], [42, 1240], [103, 1258]],
      gold: [[195, 750], [268, 806], [306, 876], [324, 938], [272, 996], [234, 1052], [312, 1106], [362, 1160], [350, 1240], [288, 1258]] } },
  wide: { w: 1200, h: 700, hall: { iron: [150, 196, 1], stone: [160, 602, .92], gold: [1040, 222, 1], regent: [600, 330, 1.24] },
    at: { iron4: [150, 226], iron3: [262, 330], iron2: [352, 196], iron1: [446, 300], regent: [600, 384], stone1: [508, 538], stone2: [396, 606], stone3: [312, 470], stone4: [160, 630], gold1: [762, 316], gold2: [842, 196], gold3: [922, 344], gold4: [1040, 256] },
    label: { iron: [150, 28], stone: [112, 446], gold: [1040, 56] },
    road: { iron: [[600, 384], [520, 372], [446, 300], [408, 232], [352, 196], [290, 226], [290, 286], [262, 330], [196, 320], [140, 286], [150, 226]],
      stone: [[600, 384], [606, 470], [508, 538], [456, 552], [396, 606], [340, 580], [350, 510], [312, 470], [262, 510], [262, 620], [160, 630]],
      gold: [[600, 384], [690, 376], [762, 316], [780, 236], [842, 196], [900, 226], [880, 300], [922, 344], [990, 352], [1050, 320], [1040, 256]] } },
};
for (const S of Object.values(seatSheets)) S.roads = Object.values(S.road);
const SHEETS = { seat: seatSheets, walk: walkSheets, kitchen: kitchenSheets };
// a smooth road through its points
const smooth = pts => pts.map((p, i) => { if (!i) return `M${p}`; const a = pts[i - 2] || pts[i - 1], b = pts[i - 1], c = p, d = pts[i + 1] || p; return `C${[b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6].map(v => v.toFixed(1))} ${c}`; }).join("");
const DEFS = `<defs>
    <radialGradient id="cpPaper" cx=".5" cy=".45" r=".8"><stop offset="0" stop-color="#ecdcb9"/><stop offset=".65" stop-color="#dcc698"/><stop offset="1" stop-color="#b99866"/></radialGradient>
    <radialGradient id="cpForge" cx=".5" cy="1" r="1"><stop offset="0" stop-color="#fff0a8"/><stop offset=".5" stop-color="#ff9a34"/><stop offset="1" stop-color="#a8330f"/></radialGradient>
    <radialGradient id="cpGlow"><stop offset="0" stop-color="#ffd87a" stop-opacity=".95"/><stop offset="1" stop-color="#ffb84a" stop-opacity="0"/></radialGradient>
    <radialGradient id="cvRoom" cx=".5" cy=".4" r=".75"><stop offset="0" stop-color="#e9bf7c"/><stop offset=".6" stop-color="#bd8a52"/><stop offset="1" stop-color="#7a5230"/></radialGradient>
    <linearGradient id="cvNight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2230"/><stop offset="1" stop-color="#3d3a3c"/></linearGradient></defs>`;
// scenery, kept off the roads, the places and their names
function ground(S, marks) {
  const busy = [...Object.values(S.at).flatMap(([x, y]) => [[x, y, 40], [x, y + 46, 52]]), ...S.roads.flat().map(([x, y]) => [x, y, 24]), ...marks], items = [], add = (...a) => items.push(...a);
  const free = (x, y, r) => busy.every(([a, b, q]) => Math.hypot(a - x, (b - y) * 1.15) > q + r) && (busy.push([x, y, r]), true);
  const strew = (n, r, x0, y0, x1, y1, make) => { for (let i = 0, t = 0; i < n && t < n * 14; t++) { const x = x0 + rn() * (x1 - x0), y = y0 + rn() * (y1 - y0); if (free(x, y, r)) { add(make(x, y)); i++; } } };
  return { items, add, strew };
}
const stains = (w, h, n) => Array.from({ length: n }, () => `<ellipse cx="${rn() * w}" cy="${rn() * h}" rx="${30 + rn() * 70}" ry="${20 + rn() * 50}" fill="#7a5426" opacity="${0.04 + rn() * 0.05}"/>`).join("");
const wash = (id, c, x, y, rx, ry, a = .42) => `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${a}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${id})"/>`;
const shore = (pts, tail) => `<path d="${smooth(pts)}L${tail}Z" fill="#8fae9b" opacity=".75"/>` + [0, 7, 14].map(o => `<path d="${smooth(pts)}" fill="none" stroke="#2f4a44" stroke-width="${o ? 1 : 2.2}" opacity="${o ? .4 : .9}" transform="translate(${o} ${o})"/>`).join("");
const roadsOf = S => S.roads.map((pts, i) => { const d = S.ground ? `M${pts.join("L")}` : smooth(pts); return `<path d="${d}" class="cp-roadbed"/><path d="${d}" class="cp-road" data-road="${i}"/><g data-gone="${i}"></g>`; }).join("");
const sheetOf = (S, under, items) => `<svg class="cp-art" viewBox="0 0 ${S.w} ${S.h}" aria-hidden="true">${DEFS}${under}${roadsOf(S)}${items.sort((a, b) => a.y - b.y).map(i => i.svg).join("")}</svg>`;
const paper = S => `<rect width="${S.w}" height="${S.h}" fill="url(#cpPaper)"/>`;

function drawSeat(kind, p) {
  const S = seatSheets[kind], { w, h } = S, tall = kind === "tall", got = keys(p); rn = rand(tall ? 11 : 23);
  const { items, add, strew } = ground(S, [...Object.values(S.hall).map(([x, y, s]) => [x, y - 60 * s, 104 * s]), ...Object.values(S.label).map(([x, y]) => [x, y, 70])]);
  let sea;
  if (tall) {
    sea = [[392, 800], [374, 860], [382, 925], [352, 985], [372, 1050], [378, 1130], [387, 1196], [334, 1292], [214, 1308], [198, 1350], [208, 1412]];
    strew(11, 20, 24, 60, 366, 620, (x, y) => mountain(x, y, 0.75 + rn() * 0.4)); strew(12, 9, 16, 230, 374, 640, (x, y) => rock(x, y, 0.8 + rn() * 0.4)); strew(8, 9, 20, 520, 370, 680, (x, y) => pine(x, y, 1));
    strew(9, 17, 20, 810, 200, 1380, (x, y) => hill(x, y, 0.8)); strew(14, 8, 14, 790, 196, 1370, (x, y) => cypress(x, y, 0.62)); strew(10, 9, 208, 800, 350, 1150, (x, y) => tree(x, y, 1)); strew(5, 12, 210, 830, 345, 1170, (x, y) => house(x, y, 0.95));
    for (const [x, y] of [[374, 1014], [380, 1080], [236, 1376], [300, 1378], [240, 1326], [330, 1322]]) add(wave(x, y)); add(ship(366, 1318, 0.72)); add(compass(346, 604, 0.72));
  } else {
    sea = [[1200, 402], [1130, 410], [1090, 446], [1010, 452], [960, 500], [880, 512], [840, 566], [760, 590], [742, 648], [690, 700]];
    strew(26, 22, 24, 40, 520, 400, (x, y) => mountain(x, y, 0.85 + rn() * 0.5)); strew(16, 10, 20, 60, 520, 420, (x, y) => rock(x, y)); strew(16, 10, 330, 60, 560, 440, (x, y) => pine(x, y, 1.1));
    strew(15, 20, 30, 430, 700, 690, (x, y) => hill(x, y, 1)); strew(18, 9, 24, 420, 680, 690, (x, y) => cypress(x, y, 0.75)); strew(18, 10, 700, 40, 1180, 420, (x, y) => tree(x, y, 1.15)); strew(8, 14, 700, 60, 1180, 400, (x, y) => house(x, y, 1.1)); strew(6, 20, 660, 60, 1180, 400, (x, y) => hill(x, y, 1.1));
    for (let i = 0; i < 26; i++) { const x = 780 + rn() * 400, y = 480 + rn() * 205; if (x + (y - 480) * 0.9 > 900 && x > 760 + (690 - y) * 0.9 && Math.hypot(x - 1090, y - 590) > 66 && Math.hypot(x - 920, y - 600) > 46) add(wave(x, y, 1.15)); }
    add(ship(920, 610, 1.15)); add(ship(1010, 492, 0.6)); add(compass(1100, 600, 1.35));
  }
  strew(tall ? 14 : 24, 6, 12, 60, w - 90, h - 20, tuft);
  add(ironHall(...S.hall.iron), stoneHall(...S.hall.stone), goldHall(...S.hall.gold), throneHall(...S.hall.regent, got, got.length === 3));
  const washes = [["iron", "#b4572a"], ["stone", "#6a4d99"], ["gold", "#2f7a53"]].map(([k, c]) => { const [x, y] = S.hall[k]; return wash("cpW" + k, c, x, y + (tall ? k === "iron" ? 90 : -90 : 0), tall ? 230 : 380, 300); }).join("");
  return sheetOf(S, paper(S) + stains(w, h, tall ? 9 : 14) + washes + shore(sea, tall ? "392 1412" : "1200 700"), items);
}
function drawWalk(kind, p) {
  const S = walkSheets[kind], { w, h } = S, tall = kind === "tall"; rn = rand(tall ? 31 : 47);
  const met = !!p.won.bench, home = !!p.endings.home, past = p.won.causeway;
  const L = tall ? [[benchL, 196, 150, .95, "bench"], [tableL, 246, 362, .9, "table"], [orchardL, 166, 498, .9, "orchard"], [summerL, 262, 642, .92, "odile"], [borderL, 176, 772, .94, "border"], [lightL, 44, 912, .78, "light"], [marketL, 262, 866, .86, "market"], [geeseL, 100, 1208, .84, "geese"], [millL, 312, 1214, .8, "mill"], [innL, 136, 1438, 1.08, "inn"], [ferryL, 106, 1606, .92, "ferry"], [palaceL, 346, 172, .5]]
    : [[benchL, 560, 124, .85, "bench"], [tableL, 806, 158, .95, "table"], [orchardL, 1016, 222, .88, "orchard"], [summerL, 1092, 402, .84, "odile"], [borderL, 962, 492, .84, "border"], [lightL, 874, 622, .86, "light"], [marketL, 800, 396, .95, "market"], [geeseL, 448, 560, .9, "geese"], [millL, 474, 286, .95, "mill"], [innL, 322, 418, .94, "inn"], [ferryL, 116, 622, 1, "ferry"], [palaceL, 268, 176, 1]];
  const { items, add, strew } = ground(S, [...L.map(([, x, y, s]) => [x, y - 34 * s, 92 * s]), ...(tall ? [[195, 1080, 90], [60, 1080, 90], [330, 1080, 90]] : [[628, 440, 90], [628, 560, 86]]), ...S.home.map(([x, y]) => [x, y, 14])]);
  for (const [f, x, y, s] of L) add(f(x, y, s, f === benchL && met));
  let water, under;
  if (tall) {
    water = shore([[0, 1606], [60, 1622], [150, 1640], [230, 1628], [320, 1640], [390, 1622]], "390 1716 0 1716") +
      shore([[0, 826], [22, 850], [12, 900], [40, 950], [24, 992], [60, 1018], [150, 1016], [230, 1022], [310, 1014], [360, 1040], [392, 1034]], "392 1150 330 1142 250 1150 160 1142 80 1150 0 1138") + `<path d="${smooth([[392, 1150], [330, 1142], [250, 1150], [160, 1142], [80, 1150], [0, 1138]])}" fill="none" stroke="#2f4a44" stroke-width="2.2" opacity=".9"/>`;
    strew(12, 18, 20, 30, 370, 560, (x, y) => hill(x, y, 0.9)); strew(6, 20, 20, 40, 370, 760, (x, y) => mountain(x, y, 0.7)); strew(14, 9, 14, 240, 376, 820, (x, y) => pine(x, y, 0.95)); strew(12, 9, 14, 780, 376, 1560, (x, y) => tree(x, y, 0.95)); strew(6, 12, 20, 1180, 370, 1560, (x, y) => house(x, y, .8));
    for (const [x, y] of [[40, 1050], [80, 1108], [130, 1060], [262, 1054], [330, 1076], [290, 1118], [366, 1108], [26, 1094], [60, 1672], [140, 1690], [226, 1664], [270, 1694]]) add(wave(x, y)); add(ship(66, 1086, .5), ship(330, 1690, .7), compass(346, 1664, 0));
  } else {
    water = shore([[0, 606], [70, 634], [180, 652], [300, 668], [430, 668], [530, 652], [566, 590], [556, 500], [580, 410], [628, 376], [676, 410], [700, 500], [692, 590], [730, 654], [830, 664], [940, 650], [1060, 624], [1200, 590]], "1200 700 0 700");
    strew(12, 22, 40, 30, 760, 240, (x, y) => mountain(x, y, 0.7 + rn() * .4)); strew(22, 18, 20, 40, 1180, 380, (x, y) => hill(x, y, 1)); strew(16, 10, 30, 60, 760, 330, (x, y) => pine(x, y, 1.05)); strew(26, 10, 20, 300, 1180, 640, (x, y) => tree(x, y, 1.1)); strew(7, 14, 30, 300, 1180, 620, (x, y) => house(x, y, 1));
    for (const [x, y] of [[40, 668], [200, 682], [330, 688], [480, 690], [610, 560], [650, 610], [600, 650], [660, 530], [640, 680], [780, 686], [920, 682], [1040, 664], [1140, 640], [1120, 684], [606, 424]]) add(wave(x, y, 1.1)); add(ship(1060, 676, .85), ship(628, 612, .62), compass(84, 132, 1.1));
  }
  // the causeway, over the water and under the road
  const last = past && home, [lx, ly] = S.lastLamp;
  const cause = tall ? causewayTall(181, 211, 1016, 1146) + [[174, 1034], [218, 1050], [174, 1078], [218, 1096], [174, 1124]].map(([x, y]) => lamp(x, y, past, 20)).join("") + lamp(lx + 1, ly, last, 20)
    : Array.from({ length: 6 }, (_, i) => pen([[556 + i * 25, 484], [556 + i * 25, 500], [562 + i * 25, 500], ...arc(568.500 + i * 25, 498, 6.500, 8, 180, 360, 5), [581 + i * 25, 500], [581 + i * 25, 484]], { fill: "#a89a7c", w: 1.1, amp: .3 })).join("") + W(548, 462, 708, 486, "#d5c6a2", 1.7) + Array.from({ length: 13 }, (_, i) => line([[553 + i * 12, 466 + (i % 2) * 8], [553 + i * 12, 474 + (i % 2) * 8]], .8, INK, .4)).join("") + [560, 586, 612, 648, 670].map(x => lamp(x, 463, past, 22)).join("") + lamp(lx, ly + 11, last, 22);
  under = paper(S) + stains(w, h, tall ? 11 : 14) + (tall ? wash("cvA", "#c98a2e", 196, 130, 260, 300, .3) + wash("cvB", "#2f7a53", 300, 1300, 240, 260, .22) + wash("cvC", "#6a4d99", 150, 560, 260, 240, .22) + wash("cvD", "#b4572a", 120, 760, 220, 160, .2) : wash("cvA", "#c98a2e", 560, 110, 360, 240, .32) + wash("cvB", "#2f7a53", 360, 460, 360, 260, .22) + wash("cvC", "#6a4d99", 1060, 300, 320, 260, .26) + wash("cvD", "#b4572a", 940, 520, 240, 180, .2)) + water + cause +
    (met ? `<path d="${smooth(S.home)}" fill="none" stroke="#8d2f22" stroke-width="2.4" stroke-dasharray="2 7" stroke-linecap="round"/>` : "");
  return sheetOf(S, under, items);
}
function drawKitchen(kind, p) {
  const S = kitchenSheets[kind], { w, h, ground: G } = S, tall = kind === "tall", now = p.run?.at || 0, ids = Object.keys(S.rooms); rn = rand(tall ? 71 : 83);
  const sky = Array.from({ length: tall ? 16 : 46 }, () => `<circle cx="${rn() * w}" cy="${rn() * (G - 40)}" r="${.7 + rn()}" fill="#efe0b4" opacity="${.35 + rn() * .5}"/>`).join("");
  const keep = (x, bw, bh, roof, rh) => W(x - bw / 2, G - bh, x + bw / 2, G, "#57483d", 1.6) + (roof ? pen([[x - bw / 2 - 4, G - bh], [x, G - bh - rh], [x + bw / 2 + 4, G - bh]], { fill: roof, w: 1.6 }) : pen([[x - bw / 2 - 3, G - bh], ...crenel(x - bw / 2 - 3, x + bw / 2 + 3, G - bh - 1, 6, Math.round(bw / 16)), [x + bw / 2 + 3, G - bh]], { fill: "#5f4f43", w: 1.5 }));
  const pane = (x, y, on) => pen([[x - 4, y], [x - 4, y - 9], [x, y - 14], [x + 4, y - 9], [x + 4, y]], { fill: on ? "#ffc45e" : "#2a221d", w: 1.2, amp: .2 });
  const palace = tall ? keep(236, 236, 52) + keep(150, 34, 84, "#3d2d5a", 34) + keep(322, 36, 78, "#1f4a33", 30) + keep(236, 60, 96, "#5e2c17", 30) + [[150, -58, 0], [236, -66, 1], [322, -52, 0], [190, -22, 0], [282, -22, 0]].map(([x, y, on]) => pane(x, G + y, on)).join("") + pen([[224, G], [224, G - 20], ...arc(236, G - 20, 12, 12, 180, 360, 7), [248, G]], { fill: "#1c130d", w: 1.5 }) + tree(50, G, 1, "#3f4236").svg + tree(74, G, .8, "#3f4236").svg
    : keep(600, 640, 56) + keep(320, 52, 92, "#3d2d5a", 40) + keep(880, 54, 86, "#1f4a33", 38) + keep(600, 130, 104, "#5e2c17", 44) + keep(460, 40, 76, "#3d2d5a", 30) + keep(742, 40, 80, "#1f4a33", 30) + [[320, -60, 0], [880, -54, 0], [600, -70, 1], [460, -46, 0], [742, -48, 0], [520, -22, 0], [680, -22, 0], [390, -20, 0], [812, -20, 0]].map(([x, y, on]) => pane(x, G + y, on)).join("") + pen([[582, G], [582, G - 28], ...arc(600, G - 28, 18, 18, 180, 360, 9), [618, G]], { fill: "#1c130d", w: 1.6 }) + [[150, 1.3], [186, 1], [1010, 1.2], [1050, .9], [1110, 1.3]].map(([x, s]) => tree(x, G, s, "#3f4236").svg).join("");
  const moon = `<circle cx="${tall ? 52 : 1060}" cy="${tall ? 52 : 58}" r="${tall ? 20 : 28}" fill="#efe3c4" stroke="${INK}" stroke-width="1.5"/><circle cx="${tall ? 46 : 1052}" cy="${tall ? 48 : 50}" r="3.500" fill="#cdbb93"/><circle cx="${tall ? 58 : 1070}" cy="${tall ? 60 : 68}" r="5" fill="#cdbb93"/>`;
  const stones = Array.from({ length: tall ? 60 : 120 }, () => { const x = rn() * w, y = G + 10 + rn() * (h - G - 14), r = 3 + rn() * 7; return pen(arc(x, y, r, r * .6, 0, 330, 8), { w: 1, op: .5, ink: "#7a5a3a", close: true }); }).join("");
  const room = (id, i) => { const [x0, y0, x1, y1, cx, s] = S.rooms[id], on = i <= now || !!p.won.jam && !p.run, R = ROOM[id];
    return `<g class="cv-room${on ? " on" : ""}${i === now ? " now" : ""}"><path d="${trace(box(x0, y0, x1, y1), .8, true)}" fill="${on ? "url(#cvRoom)" : "#8a6a48"}" stroke="#160d07" stroke-width="3.400" stroke-linejoin="round"/>` + Array.from({ length: Math.round((x1 - x0) / 26) }, () => { const x = x0 + 8 + rn() * (x1 - x0 - 26), y = y0 + 14 + rn() * (y1 - y0 - 60); return line([[x, y], [x + 10, y], [x + 10, y + 6]], .9, INK, .28); }).join("") +
      `<path d="M${x0 + 2} ${y1 - 16}H${x1 - 2}V${y1 - 2}H${x0 + 2}Z" fill="#8d6a44" opacity=".8"/>` + line([[x0 + 2, y1 - 16], [x1 - 2, y1 - 16]], 1.3, INK, .6) + `<g transform="translate(${cx} ${y1 - 14}) scale(${s})">${id === "jam" ? R(on, !!p.won.jam && !p.run) : R(on)}</g>` + (on ? "" : `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="#170e08" opacity=".62"/>`) + "</g>"; };
  const doors = S.doors.map(([a, b, c, d], i) => { const on = i + 1 <= now || !!p.won.jam && !p.run, up = d - b < c - a + 12 && b % 1 === 0 && d - b <= 44; return W(a, b, c, d, on ? "#a8794a" : "#3b2818", 1.6) + (up ? Array.from({ length: 4 }, (_, k) => line([[a + 2, b + 6 + k * 9], [c - 2, b + 6 + k * 9]], 1.5)).join("") : ""); }).join("");
  const [hx] = S.roads[0][0];
  const under = `<rect width="${w}" height="${h}" fill="#3a2717"/><rect width="${w}" height="${G + 4}" fill="url(#cvNight)"/>${sky}${moon}${palace}<path d="${trace([[0, G], [w, G]], 1.500)}V${G + 14}H0Z" fill="#4c4a2c" stroke="${INK}" stroke-width="2"/>${stones}` + pen([[hx - 18, G + 2], [hx + 18, G + 2], [hx + 24, G + 34], [hx - 10, G + 34]], { fill: "#1c130d", w: 1.6 }) + pen([[hx - 24, G + 1], [hx - 30, G - 20], [hx - 20, G - 24], [hx - 14, G]], { fill: "#6b452a", w: 1.4 }) + ids.map(room).join("") + doors;
  return sheetOf(S, under, []);
}
const DRAW = { seat: drawSeat, walk: drawWalk, kitchen: drawKitchen };
export const drawMap = (saga, kind, p = load(saga)) => DRAW[saga](kind, p);

// marks inside the wax
const MARK = {
  won: `<path d="M-9 6-11-6-4.500-.5 0-9 4.500-.5 11-6 9 6Z"/>`,
  hearts: `<path d="M0 9C-13 0-10-9-4.500-9-1.500-9 0-6 0-5 0-6 1.500-9 4.500-9 10-9 13 0 0 9Z"/>`,
  throne: `<path d="M-6 0V-9l3.500 3L0-11l2.500 5L6-9V0h3v4H7v6H4V5h-8v5h-3V4h-2V0Z"/>`,
  glass: `<path d="M-7-10H7v3Q6-3 1.500 0 6 3 7 7v3H-7V7Q-6 3-1.500 0-6-3-7-7Z"/>`,
  coin: `<path fill-rule="evenodd" d="M0-10a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm-2 5v10h4V-5Z"/>`,
};
const wax = (mark, on, cls = "") => `<svg class="cp-wax ${on ? "on" : ""} ${cls}" viewBox="-20 -20 40 40" aria-hidden="true"><path class="blob" d="M0-17C6-19 9-15 13-12 18-9 16-4 18 1 19 7 14 9 12 13 8 18 3 16-2 17-8 19-10 14-14 11-19 7-16 2-18-3-18-9-13-10-10-14-7-18-4-16 0-17Z"/><circle class="ring" r="13"/><g class="mark">${MARK[mark]}</g></svg>`;

// ---------- small marks ----------
const LOCK = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M12 18v-5a8 8 0 0 1 16 0v5" fill="none" stroke="currentColor" stroke-width="4"/><rect x="8" y="18" width="24" height="17" rx="3" fill="currentColor"/><path d="M20 23v6" stroke="#2a1d14" stroke-width="3.500" stroke-linecap="round"/></svg>`;
const KEY = `<svg viewBox="0 0 48 24" aria-hidden="true"><path fill-rule="evenodd" d="M12 2a10 10 0 0 1 9.500 7H45v6h-3v6h-6v-6h-4v4h-6v-4h-4.500A10 10 0 1 1 12 2Zm0 6a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"/></svg>`;
const HEART = `<svg class="cv-heart" viewBox="0 0 24 22" aria-hidden="true"><path d="M12 21C-3 11 1 1 7 1c3 0 5 3 5 4 0-1 2-4 5-4 6 0 10 10-5 20Z"/></svg>`;
const pips = (n, cls = "") => `<span class="cv-pips ${cls}" role="img" aria-label="${n} heart${n === 1 ? "" : "s"}">${n > 9 ? HEART + `<b>${n}</b>` : HEART.repeat(Math.max(0, n))}</span>`;
// how well they play: a shield, a helm, a crown
const LEVELS = {
  squire: ["Squires", `<path d="M12 3c3 2 6 2 8 2 0 8-2 13-8 16C6 18 4 13 4 5c2 0 5 0 8-2Z"/>`], knight: ["Knights", `<path fill-rule="evenodd" d="M12 2c6 0 8 4 8 9v8l-6 3v-8h4v-2H6v2h4v8l-6-3v-8c0-5 2-9 8-9Z"/>`], king: ["Kings", `<path d="M3 19 1.500 6l6 5L12 3l4.500 8 6-5L21 19Z"/>`],
};
const levelMark = (l, one) => `<span class="cv-level l-${l}"><svg viewBox="0 0 24 24" aria-hidden="true">${LEVELS[l][1]}</svg>${one ? LEVELS[l][0].slice(0, -1) : LEVELS[l][0]}</span>`;
const BLANK = `<svg viewBox="0 0 200 200" aria-hidden="true"><path d="M30 24h140v84q0 50-70 78-70-28-70-78Z" fill="#7d2a1f" stroke="#c9a24b" stroke-width="10"/></svg>`;
const CROSS = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>`;
const goalOf = b => { const g = b.goal || { throne: true }; return g.throne ? ["throne", "With a Throne"] : g.rounds ? ["glass", `By round ${g.rounds}`] : g.hearts ? ["hearts", `${g.hearts} hearts`] : ["coin", `${g.gold} gold`]; };
const sealList = b => [["won", b.saga === "kitchen" ? "The jam" : "Win"], ["hearts", "3 hearts"], goalOf(b)];
const pic = (app, who, mood = "calm", crop = "face") => {
  const P = app.parts?.portraits || {};
  try { return (who === "you" ? P.crest?.(app.settings.get("crest")) : P.portrait?.(who, { mood, crop })) || BLANK; } catch (e) { return BLANK; }
};
const backOf = (app, who) => app.parts?.portraits?.BACK?.[who] || { Helmet: "#7c4220", Castle: "#4a3369", Chest: "#235540" }[ROSTER[who]?.faction] || "#4b3a2a";

// ---------- playing a battle ----------
const outcomes = new WeakMap();
function hooks(app, saga, id) {
  return { onOver: r => outcomes.set(r.session, earn(saga, id, r)), onEnd: r => app.go("campaign", { outcome: outcomes.get(r.session) || earn(saga, id, r) }) };
}
function fight(app, b) {
  const p = load(b.saga), s = setup(b, p); p.here = b.id;
  save(b.saga, p);
  const r = app.startLocal({ mode: "campaign", rivals: b.rivals, level: s.level, start: s.start, battle: { id: b.id, name: b.name, mood: b.mood, tier: s.tier, help: s.help, ...(b.saga === "seat" ? {} : { saga: b.saga }) } }, hooks(app, b.saga, b.id));
  if (app.session?.metas?.[0]) app.session.metas[0].epithet = title();
  return r;
}
export function resume(app, saved) {
  const s = new LocalSession(saved.cfg, saved.g), { id, saga = "seat" } = saved.cfg.battle || {}, known = SAGAS[saga]?.by[id];
  s.metas[0].epithet = title();
  return app.play(s, known ? hooks(app, saga, id) : { onEnd: () => app.go("campaign") });
}

// ---------- the screen ----------
async function campaign(root, app, params = {}) {
  const o = params.outcome; let saga = o?.saga || (SAGAS[params.saga] ? params.saga : current()), S = SAGAS[saga], p = load(saga), kind = null, live = true, busy = false;
  const quiet = () => { app.scene.set("quiet"); app.audio.music("campaign", saga); };
  root.innerHTML = `<header class="cv-top"><button class="btn quiet cv-back">Back</button><nav class="cv-tabs" aria-label="Campaigns">${Object.values(SAGAS).map(s => `<button type="button" data-saga="${s.id}" aria-label="${s.name}">${s.tab}</button>`).join("")}</nav>
      <button class="btn cv-titles"><span class="cv-who"></span>${wax("won", true)}<b class="cv-count"></b></button></header>
    <div class="cp-frame" tabindex="-1"><div class="cp-map"></div></div>`;
  const $ = s => root.querySelector(s), frame = $(".cp-frame"), map = $(".cp-map");
  $(".cv-back").onclick = () => { app.audio.play("tap"); app.go("title"); };
  $(".cv-titles").onclick = () => { app.audio.play("tap"); titles(); };
  root.querySelectorAll("[data-saga]").forEach(t => t.onclick = () => { if (busy || t.dataset.saga === saga) return; app.audio.play("page"); open(t.dataset.saga); });

  function header() {
    root.dataset.saga = saga;
    root.querySelectorAll("[data-saga]").forEach(t => t.setAttribute("aria-pressed", t.dataset.saga === saga));
    $(".cv-who").textContent = title(); $(".cv-count").textContent = sealsNow();
    $(".cv-titles").setAttribute("aria-label", `${title()}. ${sealsNow()} seals. Titles`);
  }
  function open(id) {
    saga = id; S = SAGAS[id]; p = load(id); app.audio.music("campaign", id); if (S.night) p.here = hereNow(); store.set("campaign.tab", id); kind = null; header(); layout(); showPlace(hereNow());
    map.classList.remove("turn"); map.offsetWidth; map.classList.add("turn"); opening();
  }
  async function opening() { if (p.seen.intro) return; p.seen.intro = 1; save(saga, p); const id = saga; await talk(S.story.intro); if (live && saga === id && !S.night && saga !== "seat") { const first = S.battles[0]; if (!p.won[first.id]) glow([first]); } }
  // tonight's table, or wherever you stand
  const hereNow = () => S.night ? S.battles[p.run?.at || 0].id : p.here;
  const sheets = () => SHEETS[saga];
  function layout() {
    const fw = root.clientWidth - 2 * parseFloat(getComputedStyle(root).paddingLeft), fh = frame.clientHeight || innerHeight - 90;
    const k = innerWidth > innerHeight && innerWidth >= 640 ? "wide" : "tall", A = sheets()[k];
    const width = Math.floor(k === "wide" ? Math.min(fw - 12, Math.max(fh * A.w / A.h, 780)) : Math.min(fw - 12, 560));
    if (k !== kind) { kind = k; draw(); }
    map.style.width = width + "px"; map.style.height = width * A.h / A.w + "px"; frame.style.width = width + 12 + "px";
  }
  const pct = ([x, y]) => `left:${x / sheets()[kind].w * 100}%;top:${y / sheets()[kind].h * 100}%`;
  function draw() {
    const A = sheets()[kind], tonight = S.night ? p.run?.at || 0 : -1;
    map.innerHTML = drawMap(saga, kind, p) + Object.entries(A.label || {}).map(([r, xy]) => `<div class="cp-region r-${r}" style="${pct(xy)}"><b>${REGIONS[r].name}</b></div>`).join("") +
      S.battles.map((b, i) => {
        const open = isOpen(p, b), n = S.night ? (i < tonight ? 1 : 0) : p.won[b.id] || 0, lead = b.rivals[0], state = n ? "won" : open ? "open" : "locked", marks = !S.night || b.last && p.won[b.id] ? p.won[b.id] || 0 : 0;
        return `<button class="cp-node r-${b.region || "w-" + ROSTER[lead].faction.toLowerCase()} ${b.boss ? "boss" : ""} ${state}" data-id="${b.id}" style="${pct(A.at[b.id])};--back:${backOf(app, lead)}" aria-label="${esc(b.name)}, ${n ? "won" : open ? "ready" : "locked"}">
          <span class="cp-pin">${pic(app, lead)}</span>${state === "locked" ? `<i class="cv-lock">${LOCK}</i>` : ""}<span class="cp-label">${esc(b.name)}</span>${marks ? `<span class="cp-dots">${sealList(b).map(([m], i) => wax(m, marks >> i & 1)).join("")}</span>` : ""}</button>`; }).join("") +
      `<div class="cp-me at-${p.here}${S.by[p.here]?.boss ? " by-boss" : ""}" style="${pct(A.at[p.here] || Object.values(A.at)[0])}"><i class="cp-flag">${pic(app, "you")}</i>${S.night ? `<b class="cv-hp">${HEART}${p.run?.h || setup(S.battles[0], p).start[0].h}</b>` : ""}</div>`;
    // the travelled part of each road, darker
    const done = id => id === "regent" ? saga === "seat" : S.night ? S.battles.findIndex(b => b.id === id) < tonight : p.won[id];
    A.roads.forEach((_, r) => {
      const path = road(r), L = path.getTotalLength(), on = stops(r).filter(x => A.at[x.id]); let html = "";
      for (let i = 1; i < on.length; i++) if (done(on[i - 1].id) && (done(on[i].id) || S.night && i <= tonight)) html += `<path d="${path.getAttribute("d")}" class="cp-road gone" style="stroke-dasharray:0 ${on[i - 1].at} ${on[i].at - on[i - 1].at} ${L}"/>`;
      map.querySelector(`[data-gone="${r}"]`).innerHTML = html;
    });
    map.querySelectorAll(".cp-node").forEach(n => n.onclick = () => tap(n.dataset.id));
  }
  // ---- the roads as a web: which places lie on which road, and how far along
  const road = r => map.querySelector(`.cp-road[data-road="${r}"]`);
  function stops(r) {
    const A = sheets()[kind], path = road(r), L = path.getTotalLength(), N = 240, q = Array.from({ length: N + 1 }, (_, i) => path.getPointAtLength(L * i / N)), out = [];
    for (const id in A.at) {
      const [x, y] = A.at[id], floor = A.rooms?.[id]?.[3]; let best = 0, d = Infinity;
      q.forEach((a, i) => { const e = Math.hypot(a.x - x, floor ? Math.max(0, Math.abs(a.y - floor) - 12) * 3 : a.y - y); if (e < d) { d = e; best = i; } });
      if (d < 9) out.push({ id, at: L * best / N });
    }
    return out.sort((a, b) => a.at - b.at);
  }
  // the shortest way: [[road, from, to]…]
  function route(a, z) {
    const edges = sheets()[kind].roads.flatMap((_, r) => { const on = stops(r); return on.slice(1).flatMap((s, i) => [[on[i].id, s.id, r, on[i].at, s.at], [s.id, on[i].id, r, s.at, on[i].at]]); });
    const best = { [a]: [0, []] }, todo = [a];
    while (todo.length) { todo.sort((x, y) => best[x][0] - best[y][0]); const u = todo.shift(); if (u === z) break; for (const [f, t, r, x, y] of edges) if (f === u) { const d = best[u][0] + Math.abs(y - x); if (!best[t] || d < best[t][0]) { best[t] = [d, [...best[u][1], [r, x, y]]]; todo.push(t); } } }
    return best[z]?.[1] || [];
  }
  // walk the marker along the roads, never longer than a moment
  async function walk(to) {
    const from = S.by[p.here] ? p.here : S.battles[0].id; if (from === to || !S.by[to]) { p.here = to; return; }
    const A = sheets()[kind], me = map.querySelector(".cp-me"), legs = route(from, to), total = legs.reduce((t, [, a, b]) => t + Math.abs(b - a), 0);
    p.here = to; save(saga, p); me.className = `cp-me at-${to}${S.by[to].boss ? " by-boss" : ""}`;
    const put = (x, y) => { me.style.left = x / A.w * 100 + "%"; me.style.top = y / A.h * 100 + "%"; };
    if (!app.reduced() && total) {
      const ms = Math.min(1100, 320 + total * 1.6), t0 = performance.now(), k0 = kind, up = S.night ? 40 : 0; me.classList.add("walks");
      await new Promise(done => { const step = now => {
        if (!live || kind !== k0 || !me.isConnected) return done();
        const t = Math.min(1, (now - t0) / ms), e = t < .5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2; let d = e * total;
        for (const [r, a, b] of legs) { const L = Math.abs(b - a); if (d <= L || r === legs.at(-1)[0] && b === legs.at(-1)[2]) { const q = road(r).getPointAtLength(a + Math.sign(b - a) * Math.min(d, L)); put(q.x, q.y - up); break; } d -= L; }
        t < 1 ? requestAnimationFrame(step) : done(); }; requestAnimationFrame(step); });
      me.classList.remove("walks");
    }
    if (live && me.isConnected) put(...A.at[to]);
  }
  const showPlace = (id, smoothly) => { const A = sheets()[kind], y = (A.at[id] || Object.values(A.at)[0])[1] / A.h * map.clientHeight; frame.scrollTo({ top: y - frame.clientHeight * .5, behavior: smoothly && !app.reduced() ? "smooth" : "auto" }); };
  const glow = list => { map.querySelectorAll(".lights").forEach(n => n.classList.remove("lights")); for (const b of list) { const n = map.querySelector(`[data-id="${b.id}"]`); n?.classList.add("lights"); } };

  async function tap(id) {
    if (busy) return; const b = S.by[id];
    if (!isOpen(p, b)) { app.audio.play("error"); const n = map.querySelector(`[data-id="${id}"]`); n.classList.remove("no"); n.offsetWidth; n.classList.add("no"); return glow(S.battles.filter(x => isOpen(p, x) && !p.won[x.id] || S.night && isOpen(p, x))); }
    app.audio.play("tap"); arrive(b);
  }
  // go there; whoever is there speaks first, the first time; then the battle card
  async function arrive(b) {
    busy = true; await walk(b.id); busy = false; if (!live) return;
    const say = b.before || b.talk;
    if (say && !p.seen[b.id] && !p.won[b.id]) { p.seen[b.id] = 1; save(saga, p); app.scene.set(b.mood); await talk(say, { names: b.names }); if (!live) return; app.scene.set("quiet"); }
    card(b);
  }

  // ---- the battle card: who, what they say, the hearts, the seals, and one button
  // whoever speaks is in the row nearest the words, so that the tail points at them
  const line = b => { const n = b.rivals.length, l = b.rivals.map((_, i) => i), i = Math.max(0, b.rivals.indexOf(b.say[0])), top = n > 3 ? n - 2 : 0; if (i < top) [l[i], l[top]] = [l[top], l[i]]; return { l, at: l.indexOf(i) - top, of: n - top }; };
  const cast = (b, hearts) => `<div class="cv-cast n${b.rivals.length}">${line(b).l.map(i => `<figure style="--back:${backOf(app, b.rivals[i])}"><div class="cv-niche">${pic(app, b.rivals[i], "calm", "bust")}</div><figcaption><b>${esc(short(b.rivals[i]))}</b>${pips(hearts[i].h)}</figcaption></figure>`).join("")}</div>`;
  const bubble = b => { const { at, of } = line(b); return `<p class="cv-says" style="--i:${at};--n:${of}">${said(b.say[1])}</p>`; };
  async function card(b) {
    const key = S.night ? "night" : b.id, first = !S.night || !p.run || !p.run.at, can = first && ((p.losses[key] || 0) >= HELP_AFTER || p.help[key]), n = S.night && !b.last ? null : p.won[b.id] || 0, s = setup(b, p);
    const box = el(`<div class="cv-card m-${b.mood}"><div class="cv-l">${cast(b, s.start.slice(1))}${bubble(b)}</div>
      <div class="cv-r"><div class="cv-name"><h2>${esc(b.name)}</h2>${levelMark(s.level, b.rivals.length === 1)}</div>
        <div class="cv-you"><i>${pic(app, "you")}</i><span class="cv-mine">${pips(s.start[0].h)}</span>${can ? stepper() : ""}</div>
        ${n === null ? "" : `<ul class="cv-seals">${sealList(b).map(([m, t], i) => `<li class="${n >> i & 1 ? "got" : ""}">${wax(m, n >> i & 1)}<span>${t}</span></li>`).join("")}</ul>`}
        <button class="btn primary cv-fight" data-close="fight" autofocus>Fight</button></div><button class="cv-x" data-close="no" aria-label="Back to the map">${CROSS}</button></div>`);
    if (can) help(box, key, () => { box.querySelector(".cv-mine").innerHTML = pips(setup(b, p).start[0].h); });
    root.querySelector(`[data-id="${b.id}"]`)?.focus({ preventScroll: true });   // where the keyboard goes back to when the card is put away
    if (await app.modal(box, { cls: "sheet cv-box" }) !== "fight" || !live) return;
    // the same table, left half-way through a night, goes on where it was; any other game left half-way would be lost, so ask first
    const kept = app.hasSave() && app.store.get("save"), same = kept?.mode === "campaign" && kept.cfg?.battle?.id === b.id && (kept.cfg.battle.saga || "seat") === saga;
    if (same && S.night) return app.resume();
    if (!same && !(await (app.parts.menus?.confirmDrop?.(app) ?? true)) || !live) return;
    fight(app, b);
  }
  const stepper = () => `<span class="cv-step"><button class="btn" data-help="-1" aria-label="One heart less">−</button><button class="btn" data-help="1" aria-label="One heart more">+</button></span>`;
  function help(box, key, then) {
    const upd = () => { const h = p.help[key] || 0; box.querySelector('[data-help="-1"]').disabled = !h; box.querySelector('[data-help="1"]').disabled = h >= HELP_MAX; };
    box.querySelectorAll("[data-help]").forEach(x => x.onclick = () => { p.help[key] = Math.max(0, Math.min(HELP_MAX, (p.help[key] || 0) + +x.dataset.help)); save(saga, p); app.audio.play(+x.dataset.help > 0 ? "heal" : "deselect"); upd(); then(); }); upd();
  }

  // ---- people talking: whoever speaks steps forward; a tap for the next line. choice: [[value, label]…] under the last one
  function talk(lines, { choice, names = {}, art } = {}) {
    return new Promise(done => {
      const s = el(`<div class="cv-talk"><div class="cv-stage"></div>${choice || lines.length < 2 ? "" : `<button class="btn quiet cv-skip">Skip</button>`}<div class="cv-foot"><button class="cv-line"><b class="cv-nm"></b><span class="cv-words" aria-live="polite"></span><i class="cv-go" aria-hidden="true"></i></button></div></div>`);
      const stage = s.querySelector(".cv-stage"), line = s.querySelector(".cv-line"), nm = s.querySelector(".cv-nm"), words = s.querySelector(".cv-words"), on = new Map(); let i = -1;
      const order = [...new Set(lines.map(l => l[0]).filter(w => w && w !== "you"))], behind = root.querySelectorAll(".cv-top,.cp-frame");
      behind.forEach(e => e.inert = true); root.classList.add("talks");
      const end = v => { s.remove(); behind.forEach(e => e.inert = false); root.classList.remove("talks"); done(v); };
      if (art) stage.innerHTML = art;
      // those who have spoken stand in the order they first speak; the speaker in front, the others back and darker
      const seat = who => { const here = order.filter(w => on.has(w)), n = here.length; here.forEach((w, k) => { const a = on.get(w), me = w === who; a.classList.toggle("on", me); a.style.setProperty("--x", n < 2 ? 0 : (k - (n - 1) / 2) / (n - 1) * 2); a.style.zIndex = me ? 9 : n - Math.abs(k - (n - 1) / 2) | 0; }); s.style.setProperty("--crowd", Math.min(n, 5)); };
      const next = () => {
        if (++i >= lines.length) return choice ? (i = lines.length - 1) : end();
        const [who, say, mood = "calm"] = lines[i]; if (i) app.audio.play("page");
        s.classList.toggle("told", !who); s.classList.toggle("mine", who === "you");
        if (who && who !== "you") {
          if (who === "monarch" && on.has("regent")) { on.get("regent").remove(); on.delete("regent"); order.splice(order.indexOf("regent"), 1); }   // the same person, without the mask
          let a = on.get(who); if (!a) { a = el(`<div class="cv-actor"><div></div></div>`); stage.append(a); on.set(who, a); a.offsetWidth; }
          if (a.dataset.mood !== mood) { a.dataset.mood = mood; a.firstElementChild.innerHTML = pic(app, who, mood, "bust"); }
          seat(who); a.classList.remove("hop"); a.offsetWidth; a.classList.add("hop");
        } else seat(null);
        nm.textContent = who === "you" ? app.settings.get("name") : who ? names[who] || ROSTER[who].name : ""; nm.hidden = !who;
        words.innerHTML = say.split(" ").map((w, k) => `<span style="animation-delay:${Math.min(k * 22, 700)}ms">${said(w)}</span>`).join(" ");
        if (i === lines.length - 1 && choice) {
          const row = el(`<div class="cv-choice">${choice.map(([v, t], k) => `<button class="btn ${k ? "" : "primary"}" data-v="${v}">${t}</button>`).join("")}</div>`); s.querySelector(".cv-foot").append(row); s.classList.add("asks");
          row.addEventListener("click", e => { e.stopPropagation(); const b = e.target.closest("[data-v]"); if (b) { app.audio.play("lock"); end(b.dataset.v); } }); row.firstElementChild.focus({ preventScroll: true });
        }
      };
      s.addEventListener("click", e => e.target.closest(".cv-skip") ? end() : next());
      s.addEventListener("keydown", e => { if (e.key === "Escape" && !choice) end(); });
      root.append(s); next(); if (!choice || lines.length > 1) line.focus({ preventScroll: true });
    });
  }

  // ---- what came of it
  async function outcome(o) {
    const b = S.by[o.id], key = S.night ? "night" : b.id, all = p.won[b.id] || 0, fresh = o.win ? o.earned & ~o.before : 0;
    app.scene.set(o.win ? "victory" : "defeat"); app.audio.music(o.win ? "victory" : "defeat");
    if (o.win && b.scene) {
      const ask = b.last && S.story.choice, v = await talk(b.scene, { choice: ask, names: b.names }); if (!live) return;
      if (ask) { const had = TITLES.filter(t => t.got()).map(t => t.id); p = load(saga); p.endings[v] = 1; save(saga, p); o.titles = [...(o.titles || []), ...TITLES.filter(t => t.got() && !had.includes(t.id))]; store.set("campaign.title", o.titles.at(-1)?.id || null); app.fx.confetti?.(); await talk(S.story[v], { art: saga === "seat" ? chair(v) : "" }); if (!live) return; header(); draw(); }
    }
    const w = o.winner?.ids?.find(i => i > 0), who = o.win ? (b.after?.[0] || b.rivals[0]) : b.rivals[(w || 1) - 1] || b.rivals[0], line = o.win ? b.after : [who, b.lose || bark(who, "win") || ""];
    const seals = !S.night || b.last, can = !o.win && ((p.losses[key] || 0) >= HELP_AFTER || p.help[key]);
    const box = el(`<div class="cv-out ${o.win ? "win" : "loss"}"><h2 class="cv-sr">${o.win ? o.tie ? "A shared win" : "Won" : "Lost"}</h2>
      <div class="cv-speaks" style="--back:${backOf(app, who)}"><div class="cv-niche">${pic(app, who, line?.[2] || (o.win ? b.scene ? "calm" : "hurt" : "smug"), "bust")}</div>${line ? `<p class="cv-says">${said(line[1])}</p>` : ""}</div>
      ${o.win && seals ? `<ul class="cv-seals">${sealList(b).map(([m, t], i) => `<li class="${all >> i & 1 ? "got" : ""} ${fresh >> i & 1 ? "fresh" : ""}" style="--i:${i}">${wax(m, all >> i & 1)}<span>${t}</span></li>`).join("")}</ul>` : ""}
      ${o.win && S.night && !b.last ? `<div class="cv-you carry"><i>${pic(app, "you")}</i>${pips(o.hearts)}${p.run && p.run.h > o.hearts ? `<span class="cv-plus">${pips(p.run.h - o.hearts)}</span>` : ""}</div>` : ""}
      ${o.win && b.boss && b.region && b.region !== "regent" && o.first ? `<p class="cv-key r-${b.region}">${KEY}</p>` : ""}
      ${o.titles?.length ? `<p class="cv-won-title">${o.titles.slice(-2).map(t => esc(t.text)).join("<br>")}</p>` : ""}
      ${can ? `<div class="cv-you"><i>${pic(app, "you")}</i><span class="cv-mine">${pips(setup(S.night ? S.battles[0] : b, p).start[0].h)}</span>${stepper()}</div>` : ""}
      <div class="cv-foot2">${o.win ? `<button class="btn primary" data-close="on" autofocus>${nextUp(p, b).length ? "Onward" : "Map"}</button>${seals && all < 7 && !S.night ? `<button class="btn quiet" data-close="again">Again</button>` : ""}` : `<button class="btn primary" data-close="again" autofocus>Again</button><button class="btn quiet" data-close="map">Map</button>`}</div></div>`);
    if (can) help(box, key, () => { box.querySelector(".cv-mine").innerHTML = pips(setup(S.night ? S.battles[0] : b, p).start[0].h); });
    if (o.win) [0, 1, 2].filter(i => fresh >> i & 1).forEach(i => setTimeout(() => { if (live && box.isConnected) { app.audio.play("lock"); app.haptic(18); } }, app.reduced() ? 0 : 420 + i * 260));
    const v = await app.modal(box, { dismiss: false, cls: "sheet cv-box cv-slim" }); if (!live) return;
    if (v === "again") { if (!S.night) return fight(app, b); quiet(); p.here = S.battles[0].id; save(saga, p); draw(); showPlace(p.here); return card(S.battles[0]); }
    quiet(); if (!o.win) { if (S.night) { p.here = S.battles[0].id; save(saga, p); draw(); showPlace(p.here, true); } return; }
    // the next place lights up, and you walk there. Where the road forks, both light up and you choose
    const on = nextUp(p, b); if (!on.length) return;
    glow(on); app.audio.play("heal"); showPlace(on[0].id, true); if (on.length > 1) return;
    await wait(app.reduced() ? 0 : 450); if (live && !busy && !app._close) arrive(on[0]);
  }
  const chair = v => `<svg class="cv-chair to-${v}" viewBox="-160 -190 320 250" aria-hidden="true"><defs><linearGradient id="cvRay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe6a4" stop-opacity="0"/><stop offset=".4" stop-color="#ffe6a4" stop-opacity=".62"/><stop offset="1" stop-color="#ffe6a4" stop-opacity="0"/></linearGradient></defs><path d="M-46-190H46L128 40H-128Z" fill="url(#cvRay)"/><g fill="#3a2c20" stroke="#120c08" stroke-width="2"><path d="M-84 20h168l10 13H-94Z"/><path d="M-94 33H94l12 14H-106Z"/><path d="M-106 47h212l14 14H-120Z"/></g><g transform="translate(0 20) scale(1.35)">${THRONE}</g></svg>`;

  async function titles() {
    const now = title(), row = t => t.got() ? `<button data-close="${t.id}" class="${t.text === now ? "worn" : ""}" aria-pressed="${t.text === now}"${t.text === now ? " autofocus" : ""}>${esc(t.text)}</button>` : `<div><b>${esc(t.text)}</b><span>${esc(t.how)}</span></div>`;
    const box = el(`<div class="cv-tbox"><h2>Titles</h2>${Object.values(SAGAS).map(s => `<h3>${s.name}<span>${wax("won", true)}${sealsOf(s, load(s.id))} of ${sealsIn(s)}</span></h3><div class="cv-tlist">${TITLES.filter(t => t.saga === s.id).map(row).join("")}</div>`).join("")}<button class="cv-x" data-close="" aria-label="Close">${CROSS}</button></div>`);
    const v = await app.modal(box, { cls: "sheet cv-box cv-slim" }); if (v && live) { const q = load("seat"); q.title = v; save("seat", q); if (saga === "seat") p = q; header(); app.audio.play("select"); }
  }

  if (S.night) p.here = o ? o.id : hereNow();
  header(); layout(); showPlace(o ? o.id : hereNow());
  const onSize = () => { const k = kind; layout(); if (k !== kind) showPlace(hereNow()); };
  addEventListener("resize", onSize);
  if (o) outcome(o); else { quiet(); opening(); }
  return () => { live = false; removeEventListener("resize", onSize); };
}
export const screens = { campaign };

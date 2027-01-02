// The campaigns: The Vacant Seat (thirteen battles, js/seat.js), The Long Walk, and One Night in the Kitchens. Each has two more parts (js/stages.js) that
// nobody hears of until everything before them is done. A part has a sheet, a save and a story of its own; in the code every part is a "saga".
// Battles differ only in who sits at the table, how well they play, and starting hearts. The rules never change. What people say is in story.js.
import { store } from "./store.js";
import { LocalSession } from "./session.js";
import { BATTLES, REGIONS, TITLES as SEAT_TITLES, setup as seatSetup, sealsFor } from "./seat.js";
import { bark } from "./barks.js";
import { ROSTER, LATER, short } from "./roster.js";
import { SEAT, WALK, KITCHEN } from "./story.js";
import { THRONE } from "./maps/pen.js";
import { PARTS, LATER_TITLES } from "./stages.js";
import * as FIRST from "./maps/first.js";
import * as QUEUE from "./maps/queue.js";
import * as CHAIRS from "./maps/chairs.js";
import * as WINTER from "./maps/winter.js";
import * as MIDSUMMER from "./maps/midsummer.js";
import * as BELOW from "./maps/below.js";
import * as BREAKFAST from "./maps/breakfast.js";
const MAPS = { ...FIRST, seat2: QUEUE, seat3: CHAIRS, walk2: WINTER, walk3: MIDSUMMER, kitchen2: BELOW, kitchen3: BREAKFAST };

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const el = html => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; };
// typed plainly, printed properly
const said = s => esc(String(s).replace(/(^|\s)'/g, "$1‘").replace(/'/g, "’"));
const wait = ms => new Promise(r => setTimeout(r, ms));
const HELP_MAX = 3, HELP_AFTER = 2;   // after two losses at one battle, up to 3 extra hearts are offered

// ---------- the three campaigns ----------
// A battle: id · name · rivals · goal (the third seal) · mood (the hall behind the table) · needs: any one of these opens it
//   level, you, them: how well they play, and hearts at the start (them: one number for all, or one each). Gold is 3 for everybody. Tuned with tools/campaign-odds-walk.mjs.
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
  seat: { id: "seat", key: "campaign", name: "The Vacant Seat", tab: "Vacant Seat", story: SEAT, of: "seat", part: 1, battles: BATTLES.map(b => ({ ...b, mood: SEAT_MOOD(b), last: b.id === "regent" })) },
  walk: { id: "walk", key: "campaign.walk", name: "The Long Walk", tab: "Long Walk", story: WALK, of: "walk", part: 1, battles: walk },
  kitchen: { id: "kitchen", key: "campaign.kitchen", name: "One Night in the Kitchens", tab: "Kitchens", story: KITCHEN, of: "kitchen", part: 1, prize: "The jam", battles: kitchen, night: NIGHT },
  ...Object.fromEntries(PARTS.map(s => [s.id, { ...s, key: "campaign." + s.id }])),
};
export const CAMPAIGNS = ["seat", "walk", "kitchen"];
const partsOf = of => Object.values(SAGAS).filter(s => s.of === of).sort((a, b) => a.part - b.part);
for (const s of Object.values(SAGAS)) { s.by = Object.fromEntries(s.battles.map(b => [b.id, b])); for (const b of s.battles) { b.saga = s.id; Object.assign(b, { ...s.story[b.id] }, s.id === "seat" && b.boss ? { before: b.before, scene: b.scene } : {}); } }

// ---------- progress ----------
// won: { id: seal bits } (1 won · 2 with 3+ hearts · 4 the battle's own goal) · help: extra hearts · seen: talks already heard
// The Vacant Seat. order: its halls in the order they were taken on.
// run (the kitchens only): { at, h } which table tonight, and with how many hearts. It is kept between visits.
const blankSave = () => ({ won: {}, order: [], losses: {}, help: {}, seen: {}, endings: {}, title: null });   // new every time: a save is written into
// whatever is missing or broken in a save reads as not begun: everything after this can trust it
const plain = x => x && typeof x === "object" && !Array.isArray(x) ? x : {}, whole = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
export const load = id => {
  const s = SAGAS[id], p = { ...blankSave(), ...plain(store.get(s.key)) }; for (const k of ["won", "losses", "help", "seen", "endings"]) p[k] = plain(p[k]);
  if (!Array.isArray(p.order)) p.order = []; if (!s.by[p.here]) p.here = id === "seat" ? "regent" : s.battles[0].id;
  for (const k in p.help) if (!whole(p.help[k], 0, HELP_MAX)) delete p.help[k];
  if (s.night && !(whole(p.run?.at, 1, s.battles.length - 1) && whole(p.run.h, 1, s.night.most))) p.run = null;      // a night that can't be gone on with begins again
  return p;
};
const save = (id, p) => store.set(SAGAS[id].key, p);
// everything in a part is done: every one of its battles has been won (on a night, its last table)
export const complete = id => { const s = SAGAS[id], p = load(id); return s.night ? !!p.won[s.battles.at(-1).id] : s.battles.every(b => p.won[b.id]); };
// the parts of a campaign that the player knows of. There is no hint of the next one before its time
export const shown = of => { const all = partsOf(of), out = [all[0]]; for (const s of all.slice(1)) { if (!complete(out.at(-1).id)) break; out.push(s); } return out; };
const isShown = s => s.part === 1 || shown(s.of).includes(s);
export const current = () => { const s = SAGAS[store.get("campaign.tab", "seat")]; return s && isShown(s) ? s.id : "seat"; };
// the part a campaign was left at
const leftAt = of => { const all = shown(of), s = SAGAS[store.get("campaign.at." + of)]; return (all.includes(s) ? s : all.at(-1)).id; };
const keys = p => Object.keys(REGIONS).filter(r => p.won[r + "4"]);
const count = (s, p) => s.battles.filter(b => p.won[b.id]).length;
const bits = n => (n & 1) + (n >> 1 & 1) + (n >> 2 & 1);
const sealsOf = (s, p) => s.battles.reduce((t, b) => t + (s.night && !b.last ? 0 : bits(p.won[b.id] || 0)), 0);
const sealsIn = s => s.night ? 3 : s.battles.length * 3;
const sealsNow = () => Object.values(SAGAS).filter(isShown).reduce((t, s) => t + sealsOf(s, load(s.id)), 0);
// more: a part has opened that the player hasn't looked at yet
export const progress = (id = current()) => ({ done: count(SAGAS[id], load(id)), total: SAGAS[id].battles.length, more: CAMPAIGNS.some(of => shown(of).some(s => s.part > 1 && !load(s.id).seen.intro)) });
/** the later lords the player has beaten: they can be asked to a quick game */
export const beaten = () => LATER.filter(id => PARTS.some(s => isShown(SAGAS[s.id]) && s.battles.some(b => b.rivals.includes(id) && load(s.id).won[b.id])));
const prev = b => SAGAS.seat.by[b.region + (+b.id.at(-1) - 1)];
export function isOpen(p, b) {
  const s = SAGAS[b.saga]; if (s.night) return s.battles.indexOf(b) === (p.run?.at || 0);
  if (b.needs) return !b.needs.length || !!p.won[b.id] || b.needs.some(n => p.won[n]);
  return b.region === "regent" ? keys(p).length === 3 : b.id.endsWith("1") || !!p.won[b.id] || !!p.won[prev(b).id];
}
const tierOf = (p, b) => { if (b.region === "regent") return 0; const i = p.order.indexOf(b.region); return i >= 0 ? i : Math.min(2, p.order.length); };
// how a battle starts: { level, start: [{h,g} for you, then each rival], tier, help }
export function setup(b, p, help) {
  if (b.saga === "seat") { const tier = tierOf(p, b), h = Math.min(HELP_MAX, help ?? p.help[b.id] ?? 0); return { ...seatSetup(b, tier, h), tier, help: h }; }
  const night = SAGAS[b.saga].night, first = night && !p.run?.at, h = night && !first ? 0 : Math.min(HELP_MAX, help ?? p.help[night ? "night" : b.id] ?? 0);
  const you = night ? (first ? night.hearts : p.run.h) : b.you;
  return { level: b.level, start: [{ h: you + h, g: 3 }, ...b.rivals.map((_, i) => ({ h: Array.isArray(b.them) ? b.them[i] : b.them, g: 3 }))], tier: 0, help: h };
}
export const sealsWon = (b, g) => sealsFor({ ...b, goal: b.goal || { throne: true } }, g);
// what opened with this win and hasn't been won yet, nearest first
export function nextUp(p, b) {
  const s = SAGAS[b.saga];
  if (s.night) return p.run ? [s.battles[p.run.at]] : [];
  if (b.last) return [];
  if (b.needs) { const on = s.battles.filter(x => !p.won[x.id] && x.needs.includes(b.id)); return on.length ? on : s.battles.filter(x => !p.won[x.id] && isOpen(p, x)).slice(0, 1); }
  if (!b.boss) { const n = s.by[b.region + (+b.id.at(-1) + 1)]; return p.won[n.id] ? [] : [n]; }
  return keys(p).length === 3 ? [s.by.regent].filter(x => !p.won[x.id]) : s.battles.filter(x => x.region !== "regent" && isOpen(p, x) && !p.won[x.id] && !p.order.includes(x.region));
}
// at the end of a road, the places that were walked past: without them nothing is complete
const missed = (p, b) => b.last && !SAGAS[b.saga].night ? SAGAS[b.saga].battles.filter(x => !p.won[x.id]) : [];
// a battle is over: what it earned, kept at once, so that closing the page before going on loses nothing
export function earn(saga, id, r) {
  const s = SAGAS[saga], b = s.by[id], p = load(saga), g = r.session.g, w = r.winner || g.winner, had = worn().map(t => t.id), known = shown(s.of).length;
  const win = r.won ?? !!w?.ids?.includes(0), before = p.won[id] || 0, out = { saga, id, win, tie: !!w?.tie && !!w?.ids?.includes(0), winner: w, before, earned: 0, hearts: Math.max(0, g.players[0].h) };
  const lossKey = s.night ? "night" : id;
  if (win) {
    if (saga === "seat" && b.region !== "regent" && !p.order.includes(b.region)) p.order.push(b.region);
    out.earned = sealsWon(b, g); p.won[id] = before | out.earned; p.losses[lossKey] = 0; out.first = !before;
  } else p.losses[lossKey] = (p.losses[lossKey] || 0) + 1;
  if (s.night) {
    const at = s.battles.indexOf(b);
    p.run = win && !b.last ? { at: at + 1, h: Math.min(s.night.most, out.hearts + s.night.more) } : null; out.more = s.night.more;
    if (win && b.last) p.losses.night = 0;
  }
  p.here = id; save(saga, p); if (!s.night || p.run) { store.set("campaign.tab", saga); store.set("campaign.at." + s.of, saga); }
  out.opens = shown(s.of)[known]?.id || null;   // the next part, if this was the last thing left to do here
  out.titles = worn().filter(t => !had.includes(t.id)); if (out.titles.length) store.set("campaign.title", out.titles.at(-1).id); return out;
}

// titles: something to wear after your name. They do nothing else. The Vacant Seat's own first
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
  ...Object.entries(LATER_TITLES).flatMap(([saga, list]) => list.map(([id, text, how, test]) => ({ id, text, how, saga, got: () => { const p = load(saga); return !!test(p, sealsOf(SAGAS[saga], p)); } }))),
];
const worn = () => { const all = CAMPAIGNS.flatMap(shown).map(s => s.id); return TITLES.filter(t => all.includes(t.saga) && t.got()); };      // a copy from another device can bring back a part without the one before it: that part is silent too
// the one the player chose; or else the newest earned here; or else the best of The Vacant Seat's
export const title = (p = load("seat")) => { const all = worn(), by = id => all.find(t => t.id === id); return (by(p.title) || by(store.get("campaign.title")) || all.filter(t => t.saga === "seat" && t.id !== "sealed").pop()).text; };

// ---------- the drawing ----------
// Every campaign has a sheet of its own in js/maps/: { sheets: { tall, wide }, draw(kind, progress) -> svg }
const SHEETS = Object.fromEntries(Object.entries(MAPS).map(([k, m]) => [k, m.sheets]));
export const drawMap = (saga, kind, p = load(saga)) => MAPS[saga].draw(kind, p);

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
const sealList = b => [["won", SAGAS[b.saga].prize || "Win"], ["hearts", "3 hearts"], goalOf(b)];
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
  const quiet = () => { app.scene.set("quiet"); app.audio.music("campaign", saga); };   // every part's map has its own music
  root.innerHTML = `<header class="cv-top"><button class="btn quiet cv-back">Back</button><nav class="cv-tabs" aria-label="Campaigns">${CAMPAIGNS.map(k => SAGAS[k]).map(s => `<button type="button" data-of="${s.id}" aria-label="${s.name}">${s.tab}</button>`).join("")}</nav>
      <button class="btn cv-titles"><span class="cv-who"></span>${wax("won", true)}<b class="cv-count"></b></button></header>
    <nav class="cv-parts" aria-label="Parts" hidden></nav>
    <div class="cp-frame" tabindex="-1"><div class="cp-map"></div></div>`;
  const $ = s => root.querySelector(s), frame = $(".cp-frame"), map = $(".cp-map");
  $(".cv-back").onclick = () => { app.audio.play("tap"); app.go("title"); };
  $(".cv-titles").onclick = () => { app.audio.play("tap"); titles(); };
  root.querySelectorAll("[data-of]").forEach(t => t.onclick = () => { if (busy || t.dataset.of === S.of) return; app.audio.play("page"); open(leftAt(t.dataset.of)); });
  $(".cv-parts").onclick = e => { const t = e.target.closest("[data-part]"); if (busy || !t || t.dataset.part === saga) return; app.audio.play("page"); open(t.dataset.part); };

  function header() {
    root.dataset.saga = S.of; root.dataset.part = saga;
    root.querySelectorAll("[data-of]").forEach(t => t.setAttribute("aria-pressed", t.dataset.of === S.of));
    // the parts of this campaign, once there is more than one to know of
    const all = shown(S.of), strip = $(".cv-parts"); strip.hidden = all.length < 2; root.classList.toggle("has-parts", all.length > 1);
    strip.innerHTML = all.map(s => `<button type="button" data-part="${s.id}" aria-pressed="${s === S}"${s.part > 1 && !load(s.id).seen.intro ? ` class="new" aria-label="${esc(s.name)}, new"` : ""}>${s.tab || s.name}</button>`).join("");
    $(".cv-who").textContent = title(); $(".cv-count").textContent = sealsNow();
    $(".cv-titles").setAttribute("aria-label", `${title()}. ${sealsNow()} seals. Titles`);
  }
  function open(id) {
    const held = $(".cv-parts").contains(document.activeElement);   // the strip is written again: the keyboard stays on it
    saga = id; S = SAGAS[id]; p = load(id); app.audio.music("campaign", id); if (S.night) p.here = hereNow(); store.set("campaign.tab", id); store.set("campaign.at." + S.of, id); kind = null; header(); if (held) $(`[data-part="${id}"]`)?.focus({ preventScroll: true }); layout(); showPlace(hereNow());
    map.classList.remove("turn"); map.offsetWidth; map.classList.add("turn"); opening();
  }
  async function opening() { if (p.seen.intro) return; p.seen.intro = 1; save(saga, p); const fresh = $(`[data-part="${saga}"].new`); fresh?.classList.remove("new"); fresh?.removeAttribute("aria-label"); const id = saga; await talk(S.story.intro); if (live && saga === id && !S.night && S.battles[0].needs) { const first = S.battles[0]; if (!p.won[first.id]) glow([first]); } }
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
      const order = [...new Set(lines.map(l => l[0]).filter(w => w && w !== "you"))], behind = root.querySelectorAll(".cv-top,.cv-parts,.cp-frame");
      const back = document.activeElement; behind.forEach(e => e.inert = true); root.classList.add("talks");
      const end = v => { s.remove(); behind.forEach(e => e.inert = false); root.classList.remove("talks"); if (back !== document.body) back?.focus?.({ preventScroll: true }); done(v); };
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
      <div class="cv-foot2">${o.win ? `<button class="btn primary" data-close="on" autofocus>${nextUp(p, b).length || o.opens || missed(p, b).length ? "Onward" : "Map"}</button>${seals && all < 7 && !S.night ? `<button class="btn quiet" data-close="again">Again</button>` : ""}` : `<button class="btn primary" data-close="again" autofocus>Again</button><button class="btn quiet" data-close="map">Map</button>`}</div></div>`);
    if (can) help(box, key, () => { box.querySelector(".cv-mine").innerHTML = pips(setup(S.night ? S.battles[0] : b, p).start[0].h); });
    if (o.win) [0, 1, 2].filter(i => fresh >> i & 1).forEach(i => setTimeout(() => { if (live && box.isConnected) { app.audio.play("lock"); app.haptic(18); } }, app.reduced() ? 0 : 420 + i * 260));
    const v = await app.modal(box, { dismiss: false, cls: "sheet cv-box cv-slim" }); if (!live) return;
    if (v === "again") { if (!S.night) return fight(app, b); quiet(); p.here = S.battles[0].id; save(saga, p); draw(); showPlace(p.here); return card(S.battles[0]); }
    quiet(); if (!o.win) { if (S.night) { p.here = S.battles[0].id; save(saga, p); draw(); showPlace(p.here, true); } return; }
    // the next place lights up, and you walk there. Where the road forks, both light up and you choose
    if (o.opens) { app.audio.play("achievement"); return open(o.opens); }      // all of it is done: another sheet comes out from under this one
    const left = missed(p, b); if (left.length) { glow(left); return showPlace(left[0].id, true); }
    const on = nextUp(p, b); if (!on.length) return;
    glow(on); app.audio.play("heal"); showPlace(on[0].id, true); if (on.length > 1) return;
    await wait(app.reduced() ? 0 : 450); if (live && !busy && !app._close && saga === o.saga) arrive(on[0]);      // the player may have turned to another map meanwhile
  }
  const chair = v => `<svg class="cv-chair to-${v}" viewBox="-160 -190 320 250" aria-hidden="true"><defs><linearGradient id="cvRay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe6a4" stop-opacity="0"/><stop offset=".4" stop-color="#ffe6a4" stop-opacity=".62"/><stop offset="1" stop-color="#ffe6a4" stop-opacity="0"/></linearGradient></defs><path d="M-46-190H46L128 40H-128Z" fill="url(#cvRay)"/><g fill="#3a2c20" stroke="#120c08" stroke-width="2"><path d="M-84 20h168l10 13H-94Z"/><path d="M-94 33H94l12 14H-106Z"/><path d="M-106 47h212l14 14H-120Z"/></g><g transform="translate(0 20) scale(1.35)">${THRONE}</g></svg>`;

  async function titles() {
    const now = title(), row = t => t.got() ? `<button data-close="${t.id}" class="${t.text === now ? "worn" : ""}" aria-pressed="${t.text === now}"${t.text === now ? " autofocus" : ""}>${esc(t.text)}</button>` : `<div><b>${esc(t.text)}</b><span>${esc(t.how)}</span></div>`;
    const box = el(`<div class="cv-tbox"><h2>Titles</h2>${CAMPAIGNS.flatMap(shown).map(s => `<h3>${s.name}<span>${wax("won", true)}${sealsOf(s, load(s.id))} of ${sealsIn(s)}</span></h3><div class="cv-tlist">${TITLES.filter(t => t.saga === s.id).map(row).join("")}</div>`).join("")}<button class="cv-x" data-close="" aria-label="Close">${CROSS}</button></div>`);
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

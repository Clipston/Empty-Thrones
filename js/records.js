// The records: what this player has done on this device. Tallies, the last 20 games, and 18 deeds.
//   watch(session, app)   call when a game starts or resumes: follows each round (hits, blocks, knockouts)
//   record(session, app)  call on "over"; without watch() it still counts the game, and judges deeds by the last round alone
//   lastDeeds()           the deeds that game earned, once: [{ id, name, text }]
import ET from "./engine.js";
import { store } from "./store.js";

const KEY = "records", RUN = "records-run", V = 1, KEEP = 20;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const num = (x, d = 0) => typeof x === "number" && isFinite(x) ? x : d;
const obj = x => x && typeof x === "object" && !Array.isArray(x) ? x : {};
const WAYS = ["last", "iron", "stone", "gold", "fell"], LEANS = [...ET.FACTIONS, "None"];
const WAS = { Helmet: "Iron", Castle: "Stone", Chest: "Gold" };   // the factions' names before v132
const tone = f => WAS[f].toLowerCase();   // saved wins and colours still go by those
const THRONES = { "The Conqueror's Throne": "iron", "The Castle Throne": "stone", "The Chest Throne": "gold" };

// ---------- deeds ----------
// test(c): won, shared, way (how you won), p (you at the end), n lords, mode, level, run (what watch() saw), all (the records, this game included)
export const DEEDS = [
  { id: "first", name: "First Crown", text: "Win a game.", tone: "red", test: c => c.won },
  { id: "last", name: "Last Lord Standing", text: "Win by being the last lord left.", tone: "red", test: c => c.won && c.way === "last" },
  { id: "iron", name: "The Conqueror", text: "Win with The Conqueror's Throne.", tone: "iron", test: c => c.won && (c.way === "iron" || c.met.includes("iron")) },
  { id: "stone", name: "The Unbroken", text: "Win with The Castle Throne.", tone: "stone", test: c => c.won && c.way === "stone" },
  { id: "gold", name: "The Magnate", text: "Win with The Chest Throne.", tone: "gold", test: c => c.won && (c.way === "gold" || c.met.includes("gold")) },
  { id: "thread", name: "By a Thread", text: "Win with 1 heart left.", tone: "red", test: c => c.won && c.p.h === 1 },
  { id: "blades", name: "Paid in Full", text: "Play two Hired Blades together and deal 10 damage.", tone: "gold", test: c => c.run.blades },
  { id: "three", name: "Three Empty Chairs", text: "Knock out three lords in one game.", tone: "red", test: c => c.run.kos.length >= 3 },
  { id: "assassin", name: "Over the Wall", text: "Knock out a lord behind a Shield with an Assassin.", tone: "iron", test: c => c.run.assassin },
  { id: "shields", name: "Shield Wall", text: "Block three Strikes in one round.", tone: "stone", test: c => c.run.blocks >= 3 },
  { id: "grave", name: "Back from the Grave", text: "Lose your last heart and heal in the same round, and live.", tone: "stone", test: c => c.run.saved },
  { id: "coffers", name: "Deep Coffers", text: "Hold 20 gold.", tone: "gold", test: c => c.run.gold >= 20 },
  { id: "bare", name: "Nothing Bought", text: "Win without buying a card.", tone: "red", test: c => c.won && c.bought === false },
  { id: "six", name: "A Full Table", text: "Win a game of six lords.", tone: "red", test: c => c.won && c.n >= 6 },
  { id: "king", name: "Kingslayer", text: "Win against lords at king level.", tone: "red", test: c => c.won && c.level === "king" },
  { id: "streak", name: "Long Reign", text: "Win three games in a row.", tone: "red", test: c => c.won && c.all.streak.now >= 3 },
  { id: "share", name: "Room for Two", text: "Share a win: tie for it with the same gold.", tone: "gold", test: c => c.shared },
  { id: "campaign", name: "The Empty Throne", text: "Beat the Regent and finish the campaign.", tone: "stone", test: c => c.won && c.mode === "campaign" && c.regent },
];

// ---------- saved data: whatever is missing or broken in an old save reads as empty ----------
export function load() {
  const s = obj(store.get(KEY)), pw = o => ({ played: num(o?.played), won: num(o?.won) });
  const games = {}; for (const [k, v] of Object.entries(obj(s.games))) games[k] = { ...pw(obj(v)), shared: num(obj(v).shared) };
  const best = obj(s.best), hit = obj(best.hit), streak = obj(s.streak), deeds = {};
  for (const d of DEEDS) if (obj(s.deeds)[d.id]) deeds[d.id] = String(s.deeds[d.id]);
  return { v: V, games,
    ways: Object.fromEntries(WAYS.map(w => [w, num(obj(s.ways)[w])])),
    leans: Object.fromEntries(LEANS.map(f => [f, pw(obj(obj(s.leans)[f] ?? obj(s.leans)[WAS[f]]))])),
    streak: { now: num(streak.now), best: num(streak.best) },
    best: { short: num(best.short), long: num(best.long), gold: num(best.gold), hit: num(hit.n) ? { n: hit.n, card: String(hit.card || "").replace("Stone Throne", "Castle Throne") } : null },
    kos: num(s.kos), deeds,
    history: (Array.isArray(s.history) ? s.history : []).filter(h => h && typeof h === "object" && Array.isArray(h.rivals)).slice(0, KEEP), };
}
const today = () => { const d = new Date(), z = n => String(n).padStart(2, "0"); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };

// ---------- following a game ----------
const runs = new WeakMap(), done = new WeakSet();
const blank = () => ({ blades: false, assassin: false, blocks: 0, saved: false, gold: 0, kos: [], hit: null });
const seatOf = s => s.mode === "hotseat" ? -1 : s.seat >= 0 ? s.seat : (s.metas || []).findIndex(m => m?.you);
export function tally(run, reveal, me) {
  if (!reveal || me < 0) return run;
  const row = (reveal.rows || []).find(r => r.id === me), events = reveal.events || [];
  if (!row) return run;
  run.gold = Math.max(run.gold, num(row.g0), num(row.g1));
  if (row.h0 > 0 && row.taken >= row.h0 && row.h1 > 0) run.saved = true;
  run.blocks = Math.max(run.blocks, events.filter(e => e.type === "block" && e.to === me).length);
  const mine = events.filter(e => e.type === "hit" && e.from === me);
  for (const h of mine) { if (h.n > (run.hit?.n || 0)) run.hit = { n: h.n, card: h.card }; if (h.card === "Hired Blades" && h.n >= 10) run.blades = true; }
  for (const k of events) if (k.type === "knockout" && k.seat !== me) {
    const h = mine.filter(e => e.to === k.seat); if (!h.length) continue;
    if (!run.kos.includes(k.seat)) run.kos.push(k.seat);
    if (h.some(e => e.pierce && e.card === "Assassin")) run.assassin = true;
  }
  return run;
}
// Thrones whose own goal a lord met in the last round. When the same blow fells the last rival, the engine only says "last lord standing"
export function thronesMet(g, me) {
  const cards = (g.reveal?.rows || []).find(r => r.id === me)?.cards || [], p = g.players[me], dealt = {}, out = [];
  if (!p?.alive || !g.winner?.ids?.includes(me)) return out;
  for (const e of g.reveal.events || []) if (e.type === "hit" && e.from === me) dealt[e.to] = (dealt[e.to] || 0) + e.n;
  if (cards.includes("The Conqueror's Throne") && Object.values(dealt).some(n => n >= ET.WARLORD_DMG)) out.push("iron");
  if (cards.includes("The Chest Throne") && p.g >= ET.COIN_GOAL) out.push("gold");
  return out;
}
// a game picked up after a reload goes on from what was seen before it
const keyOf = s => JSON.stringify([s.mode, s.g.players.map(p => p.name)]);
const runKey = s => s.mode === "online" ? RUN + "-online" : RUN;   // a saved game may be waiting meanwhile
export function watch(session, app) {
  if (!session?.on || session.mode === "tutorial" || session.mode === "hotseat" || runs.has(session)) return;
  const run = blank(); runs.set(session, run); let begun = false, last = 0;
  const begin = () => {
    if (begun || !session.g) return; begun = true;
    const old = obj(store.get(runKey(session))), seen = session.g.reveal;
    if (seen && old.key === keyOf(session) && old.round <= session.g.round) {
      const r = obj(old.run); for (const k in run) if (typeof r[k] === typeof run[k] && r[k] != null && Array.isArray(r[k]) === Array.isArray(run[k])) run[k] = r[k];
      if (num(obj(r.hit).n)) run.hit = r.hit;
      if (seen.round >= old.round) { last = seen.round; tally(run, seen, seatOf(session)); }   // online, the reload came after this reveal
    }
  };
  begin();
  session.on(e => {
    begin();
    if (e.type === "reveal" && e.reveal && e.reveal.round !== last) { last = e.reveal.round; tally(run, e.reveal, seatOf(session)); }
    // saved in step with app.save(), so a resumed round is never counted twice
    if (e.type === "choose" || e.type === "spectate" || e.type === "draw") store.set(runKey(session), { key: keyOf(session), round: session.g.round, run });
    if (e.type === "over") store.set(runKey(session), null);
  });
}

// ---------- the end of a game ----------
let fresh = [];
export function lastDeeds() { const d = fresh; fresh = []; return d; }
export function record(session, app) {
  const g = session?.g, w = g?.winner;
  if (!w || session.mode === "tutorial" || done.has(session)) return [];
  done.add(session); fresh = [];
  const me = seatOf(session), hot = session.mode === "hotseat", p = g.players[me];
  if (!hot && !p) return [];   // only watching
  const all = load(), ids = w.ids?.length ? w.ids : [w.id], name = i => session.meta?.(i)?.name || g.players[i]?.name || "";
  const level = ["quick", "campaign"].includes(session.mode) ? session.cfg?.level || "" : "", won = !hot && ids.includes(me), shared = won && ids.length > 1;
  const row = i => (g.reveal?.rows || []).find(r => r.id === i);
  // two lords can win at once by different roads: say how this one did
  const wayOf = i => { const cards = row(i)?.cards || [], c = w.card && cards.includes(w.card) ? w.card : ids.length > 1 && w.card ? cards.find(x => THRONES[x]) : w.card; return c ? THRONES[c] : /last lord standing/.test(w.how || "") ? "last" : "fell"; };
  const way = wayOf(won ? me : ids[0]);
  const entry = { date: today(), mode: session.mode, level, rivals: g.players.filter(q => q.id !== me).map(q => name(q.id)), result: hot ? "played" : shared ? "shared" : won ? "won" : "lost", way, by: ids.filter(i => i !== me).map(name), rounds: g.round, hearts: p?.h ?? null, gold: p?.g ?? null };
  if (session.mode === "online") entry.game = session.cur?.game;   // two games can end alike
  // online, a page that reloads after the end hears the end again
  if (session.mode === "online" && JSON.stringify(all.history[0]) === JSON.stringify(entry)) return [];
  all.history = [entry, ...all.history].slice(0, KEEP);
  const mode = all.games[session.mode + (level ? "/" + level : "")] ??= { played: 0, won: 0, shared: 0 };
  mode.played++; if (won) mode.won++; if (shared) mode.shared++;
  if (!hot) {
    const run = runs.get(session) || tally(blank(), g.reveal, me);
    const has = [...(p.deck || []), ...(p.hand || []), ...(p.disc || [])].filter(c => ET.INFO[c] && !ET.INFO[c].start);
    const count = f => has.filter(c => ET.INFO[c].fac === f).length, lean = has.length ? [...ET.FACTIONS].sort((a, b) => count(b) - count(a))[0] : ET.FACTIONS.includes(p.fac) ? p.fac : "None";
    all.leans[lean].played++; if (won) { all.leans[lean].won++; all.ways[way]++; }
    all.streak.now = won ? all.streak.now + 1 : 0; all.streak.best = Math.max(all.streak.best, all.streak.now);
    if (won) { all.best.short = all.best.short ? Math.min(all.best.short, g.round) : g.round; all.best.long = Math.max(all.best.long, g.round); }
    all.best.gold = Math.max(all.best.gold, run.gold); all.kos += run.kos.length;
    if (run.hit && run.hit.n > (all.best.hit?.n || 0)) all.best.hit = run.hit;
    // p.fac is the first deck a lord ever bought from
    const c = { won, shared, way, met: thronesMet(g, me), p, n: g.players.length, mode: session.mode, level, bought: !!p.fac || has.length > 0, regent: (session.metas || []).some(m => m?.rosterId === "regent"), run, all };
    for (const d of DEEDS) if (!all.deeds[d.id] && d.test(c)) { all.deeds[d.id] = today(); fresh.push({ id: d.id, name: d.name, text: d.text }); }
  }
  store.set(KEY, all);
  const news = fresh.slice();
  // one line for all of them, or they pile up over the campaign's scenes; the results page has its own list
  if (news.length) { const names = news.map(d => d.name), last = names.pop(); app?.audio?.play?.("achievement"); if (app?.screen !== "results") app?.toast?.(names.length ? `Deeds done: ${names.join(", ")} and ${last}` : `Deed done: ${last}`); }
  return news;
}

// ---------- pictures ----------
const HEART = "M50 70C34 58 28 50 28 42c0-7 5-12 11-12 5 0 9 3 11 7 2-4 6-7 11-7 6 0 11 5 11 12 0 8-6 16-22 28Z";
const SHIELD = "M50 27c7 5 14 7 21 7 0 20-6 32-21 40-15-8-21-20-21-40 7 0 14-2 21-7Z";
const GLYPH = {
  first: "M29 66V39l12 10 9-17 9 17 12-10v27ZM29 72h42",
  last: "M38 76V26M38 29c12-6 18 6 32 0v22c-14 6-20-6-32 0M30 76h16",
  iron: "M50 24l5 9v25H45V33ZM36 58h28M50 58v16M45 76h10",
  stone: "M34 74V44h-4V28h8v6h8v-6h8v6h8v-6h8v16h-4v30ZM44 74V60c0-8 12-8 12 0v14",
  gold: "M32 62c0-8 36-8 36 0s-36 8-36 0ZM32 62v8c0 8 36 8 36 0v-8M32 48c0-8 36-8 36 0s-36 8-36 0ZM32 48v14M68 48v14M32 34c0-8 36-8 36 0s-36 8-36 0ZM32 34v14M68 34v14",
  thread: HEART + "M50 37l-6 9 10 6-6 10",
  blades: "M30 28l34 36M70 28L36 64M58 70l12-12M42 70L30 58M66 66l8 8M34 66l-8 8",
  three: "M30 32v22h12v18M30 54v18M44 28v0M46 32v22h12v18M46 54v18M62 32v22h12v18M62 54v18",
  assassin: "M50 76l-6-12V46h12v18ZM36 46h28M50 46V30M46 26h8",
  shields: SHIELD + "M39 44l9 9M50 38l0 14M61 44l-9 9",
  grave: "M32 74V46c0-24 36-24 36 0v28ZM50 40v22M41 48h18",
  coffers: "M29 48v24h42V48ZM29 48c0-20 42-20 42 0M46 48v10h8V48",
  bare: "M50 27a23 23 0 1 0 0 46 23 23 0 0 0 0-46ZM34 66l32-32",
  six: "M50 40a10 10 0 1 0 0 20 10 10 0 0 0 0-20ZM50 24v5M50 71v5M27 37l5 3M73 37l-5 3M27 63l5-3M73 63l-5-3",
  king: "M50 22v14M44 28h12M34 72l-6-28c8-8 18-4 22 4 4-8 14-12 22-4l-6 28Z",
  streak: "M32 46l18-14 18 14M32 60l18-14 18 14M32 74l18-14 18 14",
  share: "M41 34a16 16 0 1 0 0 32 16 16 0 0 0 0-32ZM59 34a16 16 0 1 0 0 32 16 16 0 0 0 0-32Z",
  campaign: "M36 74V34l-4-8 9 4 9-8 9 8 9-4-4 8v40M36 56h28M30 56v18M70 56v18M30 56h6M64 56h6",
};
const WAX = { red: ["#d9553f", "#a02a1b", "#5f1209"], iron: ["#d98a55", "#9a5228", "#4a2410"], stone: ["#9b7cc6", "#5d4183", "#2b1c42"], gold: ["#5aa77b", "#2c6b49", "#10311f"] };
let uid = 0;
// a wax seal, or the empty ring where one will go
export function seal(id, earned = true) {
  const d = DEEDS.find(x => x.id === id) || DEEDS[0], line = (c, w, dy = 0) => `<path d="${GLYPH[d.id]}" transform="translate(0 ${dy})" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  if (!earned) return `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42" fill="rgba(91,69,44,.08)" stroke="#5b452c" stroke-opacity=".6" stroke-width="2" stroke-dasharray="5 5"/><g opacity=".5">${line("#5b452c", 3)}</g></svg>`;
  const [hi, mid, lo] = WAX[d.tone], k = "rcw" + ++uid;
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="${k}" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="${hi}"/><stop offset=".5" stop-color="${mid}"/><stop offset="1" stop-color="${lo}"/></radialGradient></defs>
    <path transform="rotate(${id.charCodeAt(0) * 37 + id.length * 50} 50 50)" d="M50 3c9-1 13 4 21 6 8 3 15 6 18 14 2 7 7 12 8 21 1 8-3 13-4 21-2 9-6 15-14 19-8 3-12 10-21 12-9 1-14-4-22-5-10-2-18-5-22-14-3-8-9-13-10-22-1-8 4-13 5-21 1-9 6-15 14-19 8-3 14-11 27-12Z" fill="url(#${k})" stroke="${lo}" stroke-width="1.5"/>
    <circle cx="50" cy="50" r="35" fill="${lo}" fill-opacity=".28"/><circle cx="50" cy="50" r="35" fill="none" stroke="${lo}" stroke-width="3"/><circle cx="50" cy="51.5" r="36" fill="none" stroke="${hi}" stroke-opacity=".55" stroke-width="1.4"/>
    ${line(lo, 5.5, -1)}${line(hi, 3.6, .8)}<path d="M20 30c5-10 13-16 24-18" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="4" stroke-linecap="round"/></svg>`;
}
// strokes in fives, as a steward keeps count
function strokes(n) {
  if (!n) return ""; const m = Math.min(n, 20), W = Math.ceil(m / 5) * 40; let d = "";
  for (let i = 0; i < m; i++) { const x = Math.floor(i / 5) * 40 + 5 + (i % 5) * 7; d += i % 5 === 4 ? `M${x - 32} 21L${x} 6` : `M${x + (i % 3) - 1} 4l${i % 2} 19`; }
  return `<svg class="rc-strokes" viewBox="0 0 ${W} 27" width="${W * .8}" height="21" aria-hidden="true"><path d="${d}"/></svg>`;
}

// ---------- the screen ----------
const MODES = { quick: "Quick game", campaign: "Campaign", online: "Online", hotseat: "One device" };
const LEVELS = { squire: "squire", knight: "knight", king: "king" };
const modeName = (m, l) => (MODES[m] || esc(m)) + (LEVELS[l] ? `, ${LEVELS[l]} level` : "");
const and = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
const rounds = n => `${n} round${n === 1 ? "" : "s"}`;
const day = s => { const [y, m, d] = String(s).split("-").map(Number), t = new Date(y, m - 1, d); return isNaN(t) ? "" : t.toLocaleDateString(undefined, { day: "numeric", month: "short", ...(y === new Date().getFullYear() ? {} : { year: "numeric" }) }); };
const TOOK = { iron: "The Conqueror's Throne", stone: "The Castle Throne", gold: "The Chest Throne" };
function howLine(h) {
  const by = esc(and(h.by || [])), who = h.result === "won" ? "You" : by, many = (h.by || []).length > 1;
  if (h.result === "shared") return `You shared it with ${by}: the same gold`;
  if (many) return `${by} shared it: the same gold`;
  if (TOOK[h.way]) return `${who} won with ${TOOK[h.way]}`;
  if (h.way === "last") return `${who} ${who === "You" ? "were" : "was"} the last lord standing`;
  return `The last lords fell together, and ${who === "You" ? "you" : who} had the most gold`;
}

// records.css isn't in index.html: link it when it's first needed, and wait for it
function css() {
  const href = new URL("../css/records.css", import.meta.url).href;
  if ([...document.styleSheets].some(s => s.href === href)) return;
  return new Promise(res => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = href; l.onload = l.onerror = res; document.head.append(l); setTimeout(res, 1500); });
}
const line = (pic, label, n, extra = "") => `<li>${pic}<span>${label}</span>${extra}<b>${n}</b></li>`;
const med = k => `<i class="rc-med ${k}" aria-hidden="true"></i>`;

function tallies(r) {
  const sum = k => Object.values(r.games).reduce((t, g) => t + g[k], 0), hot = r.games.hotseat?.played || 0, played = sum("played") - hot;
  if (!played && !hot) return `<div class="rc-blank">${seal("first", false)}<h2>The ledger is blank</h2><p>Finish a game and it's written here: how you won, your best hits, and the deeds you've done.</p><button class="btn primary" type="button" data-go="setup">Play a game</button></div>`;
  const key = (n, label) => `<div><b>${n}</b><span>${label}</span></div>`, dash = "–";
  const modes = Object.entries(r.games).sort((a, b) => b[1].played - a[1].played);
  return `<div class="rc-keys">${key(sum("won"), "won")}${key(played, "played")}${key(r.streak.best, "best run of wins")}${key(r.kos, "lords knocked out")}</div>
    <section><h3>How you won</h3><ul class="rc-lines">
      ${line(med("sword"), "Last lord standing", r.ways.last, strokes(r.ways.last))}${ET.FACTIONS.map(tone).map(f => line(med("throne " + f), TOOK[f], r.ways[f], strokes(r.ways[f]))).join("")}
      ${r.ways.fell ? line(med("coins"), "Most gold when all fell", r.ways.fell, strokes(r.ways.fell)) : ""}</ul></section>
    <section><h3>Your bests</h3><ul class="rc-lines plain">
      ${line("", "Shortest win", r.best.short ? rounds(r.best.short) : dash)}${line("", "Longest win", r.best.long ? rounds(r.best.long) : dash)}${line("", "Most gold held", r.best.gold || dash)}
      ${line("", `Hardest hit${r.best.hit?.card ? ` <small>${esc(r.best.hit.card)}</small>` : ""}`, r.best.hit ? `${r.best.hit.n} heart${r.best.hit.n === 1 ? "" : "s"}` : dash)}${line("", "Wins in a row now", r.streak.now)}</ul></section>
    <section><h3>Factions you leaned on</h3><ul class="rc-lines">
      ${LEANS.filter(f => f !== "None" || r.leans.None.played).map(f => line(f === "None" ? med("none") : med(tone(f)), f === "None" ? "Bought nothing" : f, `${r.leans[f].won} <small>of ${r.leans[f].played} won</small>`)).join("")}</ul></section>
    <section><h3>Where you played</h3><ul class="rc-lines plain">
      ${modes.map(([k, g]) => { const [m, l] = k.split("/"); return line("", modeName(m, l), m === "hotseat" ? `${g.played} <small>played</small>` : `${g.won} <small>of ${g.played} won</small>`); }).join("")}</ul></section>`;
}
function deedList(r) {
  const n = DEEDS.filter(d => r.deeds[d.id]).length;
  return `<header><h2>Deeds</h2><p>${n ? `${n} of ${DEEDS.length} sealed` : `${DEEDS.length} to earn`}</p></header>
    <ul class="rc-deeds">${DEEDS.map(d => { const on = r.deeds[d.id]; return `<li class="${on ? "on" : ""}">${seal(d.id, !!on)}<div><h4>${d.name}</h4><p>${d.text}</p>${on ? `<small>${day(on) ? "Done " + day(on) : "Done"}</small>` : `<span class="rc-sr">Not done yet</span>`}</div></li>`; }).join("")}</ul>`;
}
function gameList(r) {
  const word = { won: "Won", lost: "Lost", shared: "Shared", played: "Played" };
  return `<header><h2>Last games</h2>${r.history.length ? `<p>Newest first</p>` : ""}</header>${r.history.length ? `<ol class="rc-games">${r.history.map(h => `<li class="${esc(h.result)}"><b>${word[h.result] || "Played"}</b><div>
      <p>${h.result === "played" ? "With" : "Against"} ${esc(and(h.rivals.map(String)))}</p><p class="rc-how">${howLine(h)}</p><p class="rc-fine">${modeName(h.mode, h.level)}. ${rounds(num(h.rounds))}. ${day(h.date)}</p></div></li>`).join("")}</ol>` : `<p class="rc-none">No games yet. The last ${KEEP} are kept here.</p>`}`;
}

async function mount(root, app, params = {}) {
  app.scene.set("quiet"); await css();
  const r = load(); let tab = params.tab || "tallies";
  root.innerHTML = `<header class="rc-top"><button class="btn rc-back" type="button"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Back</span></button><h1>Records</h1>
      <div class="rc-tabs" role="tablist" aria-label="Records">${[["tallies", "Tallies"], ["deeds", "Deeds"], ["games", "Games"]].map(([k, t]) => `<button role="tab" type="button" data-tab="${k}">${t}</button>`).join("")}</div></header>
    <div class="rc-book"><div class="rc-page" tabindex="-1"><div class="rc-leaf"><div class="rc-part" data-part="tallies">${tallies(r)}</div><div class="rc-part${r.history.length ? "" : " none"}" data-part="games">${gameList(r)}</div></div><div class="rc-leaf"><div class="rc-part" data-part="deeds">${deedList(r)}</div></div></div></div>`;
  const page = root.querySelector(".rc-page"), leave = () => { app.audio.play("page"); app.go(params.back || "title"); };
  const show = () => { page.dataset.show = tab; page.scrollTop = 0; for (const b of root.querySelectorAll("[data-tab]")) b.setAttribute("aria-selected", b.dataset.tab === tab); };
  root.querySelector(".rc-back").onclick = leave;
  root.addEventListener("click", e => {
    const t = e.target.closest("[data-tab]"), go = e.target.closest("[data-go]");
    if (t && t.dataset.tab !== tab) { tab = t.dataset.tab; app.audio.play("page"); show(); }
    if (go) { app.audio.play("tap"); app.go(go.dataset.go); }
  });
  const key = e => { if (e.key === "Escape" && !document.getElementById("modal")) leave(); };
  addEventListener("keydown", key); show();
  return () => removeEventListener("keydown", key);
}
export const screens = { records: mount };

// Online play: a lobby, and a session whose state lives in the claude.ai `db` capability.
//
// WHAT IS STORED
//   tables/CODE              the whole table: who sits where and the whole engine state `G`
//   tables/CODE/players/UID  who has joined, before the game starts
//   tables/CODE/moves/s3     seat 3's latest move {uid, game, sid, kind: "play"|"buy", play|fac}
//   tables/CODE/moves/c3     who plays seat 3: {game, sid, kind: "leave"|"back"|"bot"}
// On the table doc: `rev` counts the steps of a game, `sid` names one state (a move counts only for the sid it was made for),
// `w` changes on every write. `from` is the sid this state was made from, `root` the sid of the choosing it began with.
//
// WHO WORKS OUT A ROUND
// Every client sees every move. Once all the needed moves are in, any client may work out the next state: it takes a short lease
// on the table doc, checks that the doc is still the one it started from, and writes. If two ever get through (a lease ran out),
// the last write stands; its sid differs, so everybody else redraws from it and moves made for the lost state don't count.
//
// HOW EACH CLIENT SHOWS IT (at its own pace; nobody waits for anybody's animations)
//   choosing → buying    G.phase "buy", with G.reveal and its events          → `reveal`, then `buy` if you can
//   choosing → over      G.phase "over"                                       → `reveal`, `over`
//   buying → choosing    G is after the draw; `mid` is G as it was before the buying; G.buyLog lists the buys.
//                        mid + buyLog gives the moment between buying and drawing → `bought`, `draw`
//   choosing → choosing  when nobody at the table could buy, the buying is done in the same write; `mid` has the reveal
//                        → `reveal`, `bought`, `draw`
// States that arrive during an animation wait in a queue. A client that missed one, or is rounds behind, jumps with `resync`.
//
// PRIVACY: everything here can be read by anyone the page is shared with who goes looking in the database: hands, decks and
// moves that are locked in. The game never shows them, but it can't keep them from someone who is determined to cheat.
import ET from "./engine.js";
import { Session } from "./session.js";
import { store, settings } from "./store.js";
import { ROSTER, RIVALS, CRESTS } from "./roster.js";

export const ONLINE_VERSION = 1;   // raise it when what is stored changes shape
export const IDLE_MS = 90000;      // after this, others may hand a silent lord's seat to a bot
const LEASE_MS = 8000, SLOW_MS = 10000, DAY = 864e5;
export const LEVELS = { squire: "Squire", knight: "Knight", king: "King" };

export const available = () => typeof window !== "undefined" && !!window.claude?.use;

const clone = o => structuredClone(o);
const rid = () => Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);
const sleep = ms => new Promise(r => setTimeout(r, ms));
// the store is sometimes away for a moment: try again a few times. Other errors won't go away by asking twice
const LASTING = ["invalid_argument", "quota_exceeded", "revoked", "not_granted", "capability_disabled", "capability_removed"];
async function retry(fn) { for (let k = 0; ; k++) try { return await fn(); } catch (e) { if (k >= 4 || LASTING.includes(e?.code)) throw e; await sleep(300 * 2 ** k + Math.random() * 200); } }
const own = (o, k) => typeof k === "string" && Object.hasOwn(o, k);

// ---------- everything read from the database is checked before use ----------
const LETTERS = "BCDFGHJKLMNPQRSTVWXZ";   // no vowels: a code never spells anything
const okCode = c => typeof c === "string" && /^[A-Z]{4}$/.test(c);
const newCode = () => Array.from({ length: 4 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join("");
const text = (s, max) => [...String(s ?? "").replace(/[\p{C}\u2028\u2029<>&"`]/gu, " ").replace(/\s+/g, " ").trim()].slice(0, max).join("").trim();
export const cleanName = s => text(typeof s === "string" ? s : "", 20) || "A lord";
const okId = s => typeof s === "string" && s.length > 0 && s.length <= 200 ? s : null;
const okCrest = c => CRESTS.includes(c) ? c : CRESTS[0];
const keyOf = uid => uid.replace(/[^A-Za-z0-9_\-.~:@+]/g, "_").slice(0, 120);
const num = (n, lo, hi, d) => typeof n === "number" && Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
const int = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
const okCards = a => Array.isArray(a) && a.length <= 200 && a.every(c => own(ET.INFO, c));

function cleanGame(G, seats) {
  if (!G || typeof G !== "object" || !["choose", "buy", "over"].includes(G.phase) || !int(G.round, 1, 1e6)) return null;
  const n = seats.length, ps = G.players;
  if (!Array.isArray(ps) || ps.length !== n || !G.decks || !ET.FACTIONS.every(f => okCards(G.decks[f])) || !okCards(G.gone)) return null;
  const seat = i => int(i, 0, n - 1);
  for (let i = 0; i < n; i++) {
    const p = ps[i];
    if (!p || p.id !== i || !int(p.h, 0, 1e6) || !int(p.g, 0, 1e6) || !okCards(p.deck) || !okCards(p.hand) || !okCards(p.disc)) return null;
    if (!Array.isArray(p.rivals) || !p.rivals.every(seat)) return null;
    p.name = seats[i].name; p.alive = !!p.alive; p.human = !!p.human;
    if (p.ai) p.ai = { level: own(LEVELS, p.ai.level) ? p.ai.level : "knight", persona: /^[a-z]{1,20}$/.test(p.ai.persona) ? p.ai.persona : "warden" };
  }
  if (G.phase === "buy" && !(Array.isArray(G.buyOrder) && G.buyOrder.every(seat) && int(G.buyPos, 0, n))) return null;
  G.buyLog = (Array.isArray(G.buyLog) ? G.buyLog : []).slice(0, 60).filter(b => b && seat(b.id) && ET.FACTIONS.includes(b.fac) && own(ET.INFO, b.card)).map(b => ({ name: ps[b.id].name, id: b.id, fac: b.fac, card: b.card, paid: num(b.paid, 0, 99, ET.BUY) }));
  const R = G.reveal;
  if (R) {
    if (!Array.isArray(R.rows) || !Array.isArray(R.events)) return null;
    const list = a => (Array.isArray(a) ? a : []).slice(0, 40).map(s => text(s, 160));
    R.rows = R.rows.slice(0, n).filter(r => r && seat(r.id) && okCards(r.cards));
    for (const r of R.rows) { r.name = ps[r.id].name; r.notes = list(r.notes); r.hits = list(r.hits); for (const k of ["h0", "h1", "g0", "g1", "taken"]) r[k] = num(r[k], 0, 1e6, 0); }
    R.events = R.events.slice(0, 400).filter(e => e && typeof e.type === "string" && ["seat", "from", "to"].every(k => !(k in e) || seat(e[k])) &&
      (e.card == null || own(ET.INFO, e.card)) && (e.by == null || own(ET.INFO, e.by)) && (!("n" in e) || int(e.n, 0, 1e6)) && (!("cards" in e) || okCards(e.cards)) && (!("seats" in e) || Array.isArray(e.seats) && e.seats.every(seat)));
    for (const e of R.events) if ("how" in e) e.how = text(e.how, 160);
  } else if (G.phase !== "choose") return null;
  if (G.phase === "over") {
    const w = G.winner;
    if (!w || !seat(w.id) || !Array.isArray(w.ids) || !w.ids.length || !w.ids.every(seat) || (w.card != null && !own(ET.INFO, w.card))) return null;
    w.how = text(w.how, 160); w.tie = !!w.tie;
  } else G.winner = null;
  return G;
}
// null: not a table at all. `old` / `newer`: made by another version. `broken`: ours, but its game can't be read
export function cleanTable(raw) {
  const T = raw && typeof raw === "object" ? clone(raw) : null;
  if (!T || !okCode(T.code) || !["lobby", "playing", "over"].includes(T.status)) return null;
  const v = +T.v || 0, ov = +T.ov || 0;
  T.newer = v > ET.VERSION || ov > ONLINE_VERSION; T.old = !T.newer && (v !== ET.VERSION || ov !== ONLINE_VERSION);
  T.host = okId(T.host); T.hostName = cleanName(T.hostName); T.hostCrest = okCrest(T.hostCrest);
  T.created = num(T.created, 0, 1e14, 0); T.updated = num(T.updated, 0, 1e14, T.created);
  T.size = int(T.size, 2, 6) ? T.size : 4; T.level = own(LEVELS, T.level) ? T.level : "knight";
  T.bots = [...new Set((Array.isArray(T.bots) ? T.bots : []).filter(b => RIVALS.includes(b)).concat(RIVALS))];
  T.rev = int(T.rev, 0, 1e9) ? T.rev : 0; T.seed = num(T.seed, 0, 2 ** 32, 0) >>> 0;
  for (const k of ["w", "sid", "game", "from", "root"]) T[k] = typeof T[k] === "string" ? T[k].slice(0, 40) : "";
  T.seats = (Array.isArray(T.seats) ? T.seats : []).slice(0, 6).map(s => {
    s = s && typeof s === "object" ? s : {};
    const bot = own(ROSTER, s.bot) ? s.bot : null;
    return bot ? { bot, uid: null, name: ROSTER[bot].name } : { uid: okId(s.uid), name: cleanName(s.name), crest: okCrest(s.crest) };
  });
  T.seatUids = T.seats.filter(s => s.uid).map(s => s.uid);
  T.broken = false;
  if (T.status !== "lobby" && !T.old && !T.newer) {
    T.G = T.seats.length >= 2 ? cleanGame(T.G, T.seats) : null; T.mid = T.mid ? cleanGame(T.mid, T.seats) : null;
    if (!T.G || (T.G.phase === "over") !== (T.status === "over")) T.broken = true;
  } else { T.G = null; T.mid = null; }
  return T;
}
// what goes back into the database: without the marks added while reading
function stored(T) { const { newer, old, broken, ...d } = T; return JSON.parse(JSON.stringify({ ...d, w: rid(), updated: Date.now() })); }

// ---------- the rules of a shared round (pure: a table and its moves in, the next table out) ----------
const kindOf = G => G.phase === "choose" ? "play" : "buy";
const buyable = (G, p) => p.g >= ET.BUY && ET.FACTIONS.some(f => G.decks[f].length);
// a seat's move for this very state, or null
export function moveOf(T, moves, i) {
  const m = moves["s" + i], G = T.G, p = G?.players[i];
  if (!m || !p || !p.alive || !T.seats[i].uid || m.uid !== T.seats[i].uid || m.game !== T.game || m.sid !== T.sid || m.kind !== kindOf(G)) return null;
  if (m.kind === "buy") return { fac: ET.FACTIONS.includes(m.fac) && G.decks[m.fac].length ? m.fac : null };
  const idxs = m.play?.idxs, picks = {};
  if (!Array.isArray(idxs) || !idxs.every(Number.isInteger) || !(ET.legalPlay(p, idxs).ok || !ET.legalSets(p).length)) return null;
  const pk = m.play.picks && typeof m.play.picks === "object" ? m.play.picks : {};
  for (const k of Object.keys(pk).slice(0, 12)) if (Array.isArray(pk[k])) picks[k.slice(0, 60)] = pk[k].slice(0, 4).filter(Number.isInteger);
  return { idxs, picks };
}
// the seats this state waits for
export function needed(T) {
  const G = T.G; if (T.status !== "playing" || !G) return [];
  return G.players.filter(p => p.alive && p.human && (G.phase === "choose" || buyable(G, p))).map(p => p.id);
}
// lords who left, came back, or were handed to a bot since this table was written: [[seat, human]]
export function seatChanges(T, moves) {
  const out = []; if (T.status !== "playing" || !T.G) return out;
  for (const p of T.G.players) {
    const c = moves["c" + p.id], uid = T.seats[p.id].uid; if (!c || !uid || c.game !== T.game) continue;
    if (p.human && c.kind === "leave" && c.uid === uid) out.push([p.id, false]);
    else if (!p.human && c.kind === "back" && c.uid === uid) out.push([p.id, true]);
    else if (p.human && c.kind === "bot" && c.sid === T.sid && needed(T).includes(p.id) && !moveOf(T, moves, p.id)) out.push([p.id, false]);
  }
  return out;
}
const PERSONA = { Helmet: "brute", Castle: "warden", Chest: "miser" };
function withHooks(fn) {   // the better bots of js/ai.js; if one ever throws, the engine's own bots finish the round
  try { return fn(ET.hooks.play || ET.botChoose); } catch (e) {
    console.error("bot failed", e); const keep = { ...ET.hooks };
    ET.hooks.play = ET.hooks.buy = null;
    try { return fn(ET.botChoose); } finally { Object.assign(ET.hooks, keep); }
  }
}
export function applySeats(T, changes) {
  const next = clone(T);
  for (const [i, human] of changes) {
    const p = next.G.players[i]; p.human = human;
    if (human) delete p.ai; else p.ai = { level: T.level, persona: PERSONA[ET.mainFac(p)] || "warden" };
  }
  return next;
}
export function step(T0, moves) {
  return withHooks(botPlay => {
    const T = clone(T0), g = T.G, salt = n => (T.seed ^ Math.imul(T.rev * 4 + n, 2654435761)) >>> 0;
    const next = { ...T, rev: T.rev + 1, sid: rid(), from: T.sid, mid: null };
    // buying and drawing. A lord who locked in and then left still gets what they chose
    const trade = () => {
      next.mid = clone(g);
      const human = g.players.map(p => p.human), picked = g.players.map(p => T0.G.phase === "buy" ? moveOf(T0, moves, p.id) : null);
      for (const p of g.players) p.human = p.human || !!picked[p.id];
      ET.reseed(salt(2)); ET.buyAll(g, p => picked[p.id]?.fac || null);
      g.players.forEach((p, i) => { p.human = human[i]; });
      ET.reseed(salt(3)); ET.endRound(g);
    };
    if (g.phase === "choose") {
      ET.reseed(salt(1)); next.root = T.sid;
      const plays = [];
      for (const p of g.players) if (p.alive) {
        const m = moveOf(T0, moves, p.id); if (m) { plays[p.id] = m; continue; }
        const b = botPlay(g, p); plays[p.id] = b && (ET.legalPlay(p, b.idxs).ok || !ET.legalSets(p).length) ? b : ET.botChoose(g, p);
      }
      ET.resolveCards(g, plays);
      if (g.phase === "over") next.status = "over";
      else if (!g.players.some(p => p.alive && p.human && buyable(g, p))) trade();   // nobody here can buy: don't wait
    } else trade();
    return next;
  });
}
export function newGame(T, players) {
  const seats = players.slice(0, T.size).map(p => ({ uid: p.uid, name: p.name, crest: p.crest })), names = new Set();
  for (const s of seats) { let n = s.name, k = 0; while (names.has(n)) n = `${[...s.name].slice(0, 16).join("")} ${["II", "III", "IV", "V", "VI"][k++]}`; s.name = n; names.add(n); }
  const bots = T.bots.filter(b => !names.has(ROSTER[b].name));
  while (seats.length < T.size) { const b = bots.shift() || RIVALS[seats.length]; seats.push({ bot: b, uid: null, name: ROSTER[b].name }); }
  const seed = Math.floor(Math.random() * 2 ** 32), G = ET.newGame(seats.map(s => s.name), { seed });
  G.players.forEach((p, i) => { p.human = !!seats[i].uid; if (seats[i].bot) p.ai = { level: T.level, persona: ROSTER[seats[i].bot].persona }; });
  return { ...T, v: ET.VERSION, ov: ONLINE_VERSION, status: "playing", seats, seatUids: seats.filter(s => s.uid).map(s => s.uid), G, mid: null, seed, game: rid(), sid: rid(), from: "", root: "", rev: 1, started: Date.now() };
}

// ---------- one table, live ----------
export class Table {
  // env: { db, uid, canWrite }
  constructor(env, code) {
    Object.assign(this, { env, db: env.db, uid: env.uid, code, ref: env.db.doc("tables/" + code), holder: rid(), T: null, players: [], moves: {}, gone: false, error: null, slow: false,
      fns: new Set(), unsub: [], seenAt: 0, seatSeen: {}, idleAt: Date.now(), showing: false, busy: false, notBefore: 0, tries: 0, cached: 0, timer: null, queue: Promise.resolve(), closed: false, sentSid: "" });
    this.readOnly = env.canWrite === false;
  }
  on(fn) { this.fns.add(fn); return () => this.fns.delete(fn); }
  tell(what) { for (const f of [...this.fns]) try { f(what); } catch (e) { console.error("table listener", e); } }
  get seat() { return this.T ? this.T.seats.findIndex(s => s.uid === this.uid) : -1; }
  get joined() { return this.players.some(p => p.uid === this.uid); }
  open() {
    this.slowTimer = setTimeout(() => { if (!this.T && !this.closed) { this.slow = true; this.tell("slow"); } }, SLOW_MS);
    const fail = e => { clearTimeout(this.slowTimer); if (!this.closed) { this.error = e || {}; this.tell("error"); } };
    try {
      this.unsub.push(this.ref.onSnapshot(s => {
        // an unconfirmed copy may be older than the real thing: wait for the store (our own writes come back at once)
        if (this.closed || (s.metadata?.fromCache && !s.metadata.hasPendingWrites)) return;
        clearTimeout(this.slowTimer); this.slow = false;
        if (!s.exists) { this.gone = true; this.tell("gone"); return; }
        this.receive(s.data());
      }, fail));
      this.unsub.push(this.ref.collection("players").onSnapshot(s => {
        if (this.closed) return;
        this.players = s.docs.map(d => d.data()).filter(p => p && okId(p.uid)).slice(0, 40).map(p => ({ uid: p.uid, name: cleanName(p.name), crest: okCrest(p.crest), joined: num(p.joined, 0, 1e14, 0) }))
          .sort((a, b) => a.joined - b.joined || (a.uid < b.uid ? -1 : 1));
        this.playersIn = true; this.tell("players");
      }, fail));
      this.unsub.push(this.ref.collection("moves").onSnapshot(s => {
        if (this.closed) return;
        const m = {}; for (const d of s.docs) if (/^[sc][0-5]$/.test(d.id)) m[d.id] = d.data();
        this.moves = m; this.movesIn = true; this.tell("moves"); this.check();
      }, fail));
    } catch (e) { fail(e); }
    return this;
  }
  receive(raw) {
    const T = cleanTable(raw), was = this.T;
    if (!T || T.code !== this.code) { this.error = { code: "damaged" }; return this.tell("error"); }
    if (was && was.w === T.w) return;
    const now = Date.now();
    if (!was || was.sid !== T.sid) { this.seenAt = now; this.seatSeen = {}; this.tries = 0; this.notBefore = 0; }
    else T.G?.players.forEach((p, i) => { if (p.human && !was.G?.players[i].human) this.seatSeen[i] = now; });
    this.T = T; this.gone = false; this.tell("table"); this.check();
  }
  close() { if (this.closed) return; this.closed = true; clearTimeout(this.timer); clearTimeout(this.slowTimer); this.unsub.forEach(u => { try { u(); } catch (e) {} }); this.unsub = []; this.fns.clear(); }

  // small writes of our own, one at a time, tried again when the store is briefly away
  write(path, data) {
    const r = this.ref.collection(path[0]).doc(path[1]), p = this.queue.then(() => retry(() => data ? r.set(data) : r.delete())); this.queue = p.catch(() => {}); return p;
  }
  async sendMove(sid, body) {
    const T = this.T, i = this.seat;
    await this.write(["moves", "s" + i], { uid: this.uid, game: T.game, sid, ...body, at: Date.now() });
    this.sentSid = sid; this.check();
  }
  control(seat, kind) { const T = this.T; return this.write(["moves", "c" + seat], { uid: kind === "bot" ? null : this.uid, by: this.uid, game: T.game, sid: T.sid, kind, at: Date.now() }); }

  // change the table under a lease. make(table as stored) → the next table, or null to leave it
  async commit(make) {
    const t0 = Date.now(), lease = await this.ref.acquire({ holder: this.holder, ttlMs: LEASE_MS }).catch(e => {
      if (LASTING.includes(e?.code)) throw e;
      return { acquired: true };   // leases only prevent wasted work: the checks below and `sid` keep the game right without one
    });
    if (!lease.acquired) return { busy: Math.min(LEASE_MS, Math.max(250, (Date.parse(lease.expiresAt) || 0) - Date.now())) };
    const s = await this.ref.get();
    if (s.metadata?.fromCache && ++this.cached < 4) return { busy: 800 };   // not the store's own answer yet
    this.cached = 0;
    if (!s.exists) return { stale: true };
    const now = cleanTable(s.data()), next = now && make(now);
    if (!next) { if (now && !this.closed) this.receive(s.data()); return { stale: true }; }
    if (Date.now() - t0 > LEASE_MS * 0.7) return { busy: 300 };   // too slow: someone else may hold the lease by now
    await this.ref.set(stored(next));
    this.ref.acquire({ holder: this.holder, ttlMs: 1000 }).catch(() => {});   // done: let the lease run out soon, in case we are leaving
    return { ok: true };
  }
  // for a tap (options, start, rematch): waits its turn. True if it was saved
  async change(make) {
    for (let k = 0; k < 8; k++) { const r = await retry(() => this.commit(make)); if (!r.busy) return !!r.ok; await sleep(r.busy + Math.random() * 200); }
    throw { code: "unavailable" };
  }

  // is there something to work out? Then do it, soon. Called whenever the table, the moves or the display change
  check() {
    clearTimeout(this.timer); const T = this.T;
    if (this.closed || this.busy || this.readOnly || !this.movesIn || !T || T.status !== "playing" || T.old || T.newer || T.broken) return;
    const now = Date.now(), ch = seatChanges(T, this.moves), after = ch.length ? applySeats(T, ch) : T, need = needed(after);
    const ready = need.every(i => moveOf(after, this.moves, i));
    if (!ready && !ch.length) return;
    let at = now;
    if (ready && !need.length && !ch.length) {   // only bots are left: play on at the pace of the people watching
      const quick = this.seenAt + 3000, slow = this.seenAt + 15000;
      at = this.showing ? slow : Math.min(slow, Math.max(quick, this.idleAt + 900));
    } else if (this.sentSid !== T.sid || ch.length) at += (this.seat < 0 ? 1500 : 250) + Math.random() * 250;   // whoever moved last goes first; the others stand by
    this.timer = setTimeout(() => this.resolve(), Math.max(0, Math.max(at, this.notBefore) - now));
  }
  async resolve() {
    if (this.busy || this.closed || !this.T) return;
    this.busy = true; const T = this.T;
    try {
      const ch = seatChanges(T, this.moves); let next = ch.length ? applySeats(T, ch) : T;
      const need = needed(next);
      if (need.every(i => moveOf(next, this.moves, i)) && (need.length || !ch.length)) next = step(next, this.moves);
      if (next === T) return;
      const r = await this.commit(now => now.w === T.w ? next : null);
      if (r.busy) this.notBefore = Date.now() + r.busy + Math.random() * 300;
      else if (r.stale) this.notBefore = Date.now() + 400;
    } catch (e) {
      if (e?.code === "invalid_argument") this.readOnly = true;
      this.notBefore = Date.now() + Math.min(10000, 800 * 2 ** this.tries++);
      console.warn("Empty Thrones: couldn't save the round", e?.code || e);
    } finally { this.busy = false; this.check(); }
  }
  // needed lords who have said nothing for a while
  idle(now = Date.now()) {
    const T = this.T; if (!T || T.old || T.newer || T.broken) return [];
    return needed(T).filter(i => i !== this.seat && !moveOf(T, this.moves, i) && now - Math.max(this.seenAt, this.seatSeen[i] || 0) >= IDLE_MS);
  }
  async rematch() {
    const game = this.T.game;   // lords who left, or whose seat a bot had, make room for bots
    return this.change(T => {
      if (T.game !== game || (T.status !== "over" && !T.old && !T.broken)) return null;   // someone else was quicker
      const stay = T.seats.map((s, i) => ({ ...s, i })).filter(s => { const c = this.moves["c" + s.i], said = c?.game === T.game ? c.kind : ""; return s.uid && said !== "leave" && (said === "back" || (T.G?.players[s.i].human ?? true)); });
      if (!stay.some(s => s.uid === this.uid)) { const me = T.seats.find(s => s.uid === this.uid); if (!me) return null; stay.push(me); }
      return newGame(T, stay);
    });
  }
}

// ---------- the session the battle screen plays ----------
const list = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
export class OnlineSession extends Session {
  constructor(table) {
    super("online");
    this.table = table; table.owner = this; this.cur = null; this.q = []; this.asked = ""; this.spectated = ""; this.sent = {}; this.lastStatus = "";
    let fast = false; this.catching = false;   // the battle screen may set fast; we add to it while catching up
    Object.defineProperty(this, "fast", { get: () => fast || this.catching, set: v => { fast = !!v; } });
    this.off = table.on(what => { if (what === "table") this.receive(table.T); else if (what === "moves") this.kick(); this.prompt(); });
    this.adopt(table.T);
    this.idleTimer = setInterval(() => this.prompt(), 5000);
  }
  // set by the lobby: onPrompt({kind, seat, name} | null), onLost(why), onNewGame(), notify(text)
  onPrompt() {} onLost() {} onNewGame() {} notify() {}
  adopt(T) {
    this.cur = T; this.g = clone(T.G); this.seat = T.seats.findIndex(s => s.uid === this.table.uid); this.name(T);
  }
  name(T) {
    this.metas = T.seats.map((s, i) => s.bot ? { ...ROSTER[s.bot], rosterId: s.bot, bot: true } : { name: s.name, crest: s.crest, you: s.uid === this.table.uid, bot: !T.G.players[i].human });
  }
  receive(T) {
    if (this.dead) return;
    const last = this.q.length ? this.q[this.q.length - 1] : this.cur;
    if (T.sid === last.sid) {   // the same state with lords gone or back
      if (this.q.length) this.q[this.q.length - 1] = T; else { this.cur = T; this.name(T); T.G.players.forEach((p, i) => { this.g.players[i].human = p.human; }); }
    } else if (T.game === last.game && T.rev > last.rev) this.q.push(T);
    else this.q = [T];   // another game, or a write that replaced one we saw: go to what the table says
    this.kick();
  }
  kick() { this.dirty = true; const w = this.wake; this.wake = null; w?.(); }
  get here() { const i = this.seat; return i >= 0 && this.cur.G.players[i].alive; }
  mine() { return this.here && !!(moveOf(this.cur, this.table.moves, this.seat) || this.sent[this.cur.sid]); }

  async start() {
    const t = this.table; t.showing = true;
    if (this.seat >= 0 && this.cur.status === "playing" && (!this.cur.G.players[this.seat].human || t.moves["c" + this.seat]?.kind === "leave")) t.control(this.seat, "back").catch(() => {});   // you came back to your seat
    await this.emit("start");
    while (!this.dead) {
      if (this.cur.status === "over") { this.still(); return this.emit("over", { winner: this.g.winner }); }
      if (!this.q.length) {
        this.dirty = false; await this.present(); if (this.dead) return;
        if (!this.dirty) { this.still(); await new Promise(r => { this.wake = r; }); }
        continue;
      }
      this.ask = null; t.showing = true; this.lastStatus = "";
      if (this.q[this.q.length - 1].game !== this.cur.game) { this.onNewGame(); return; }
      this.catching = this.q.length > 2;
      // far behind (the page was asleep): jump to just before the latest
      const next = this.q[this.q.length - 1].G.round - this.cur.G.round > 2 && this.q.length > 1 ? this.q.splice(0, this.q.length - 1).pop() : this.q.shift();
      await this.advance(next);
    }
  }
  still() { const t = this.table; if (t.showing) { t.showing = false; t.idleAt = Date.now(); t.check(); } }

  // what this state asks of whoever is watching here
  async present() {
    const T = this.cur, G = T.G, kind = kindOf(G);
    if (!this.mine() && this.here && this.asked !== T.sid && (kind === "play" || this.canBuy())) {
      this.asked = T.sid; const w = this.waitFor(kind); w.then(v => this.submit(T, kind, v));
      await this.emit(kind === "play" ? "choose" : "buy");
    } else if (this.ask && this.asked === T.sid && moveOf(T, this.table.moves, this.seat)) {   // you moved in another tab
      this.ask = null; await this.emit("resync");
    } else if (kind === "play" && !this.here && this.spectated !== T.sid) { this.spectated = T.sid; await this.emit("spectate"); }
    await this.status();
  }
  async submit(T, kind, v) {
    const p = T.G.players[this.seat], again = why => { if (this.dead) return; this.notify(why); if (this.cur.sid === T.sid) { this.asked = ""; delete this.sent[T.sid]; this.kick(); } };
    let body;
    if (kind === "play") {
      const idxs = (v?.idxs || []).filter(Number.isInteger), ok = ET.legalPlay(p, idxs), picks = {};
      if (!ok.ok && ET.legalSets(p).length) return again(ok.why);
      for (const k in v?.picks || {}) picks[k] = [].concat(v.picks[k]).filter(Number.isInteger);
      body = { kind, play: { idxs, picks } };
    } else body = { kind, fac: ET.FACTIONS.includes(v) ? v : null };
    this.sent = { [T.sid]: true }; this.status();
    try {
      await this.table.sendMove(T.sid, body);
      if (!this.dead && !this.table.T.G?.players[this.seat]?.human) await this.table.control(this.seat, "back");   // a bot had been given the seat, but here you are
    } catch (e) { again(saveError(e)); }
  }
  async status() {
    const T = this.cur, G = T.G; if (this.dead || T.status !== "playing") return;
    const kind = kindOf(G), need = needed(T), seats = {}, inn = i => i === this.seat ? this.mine() : !!moveOf(T, this.table.moves, i);
    for (const p of G.players) seats[p.id] = !p.alive ? "" : !p.human ? "Bot" : !need.includes(p.id) ? "" : kind === "play" ? (inn(p.id) ? "Locked in" : "Choosing") : inn(p.id) ? "Done buying" : "Buying";
    const wait = need.filter(i => !inn(i)), others = wait.filter(i => i !== this.seat).map(i => T.seats[i].name), me = wait.includes(this.seat);
    const text = me ? (others.length ? `Waiting for you and ${list(others)}.` : need.length > 1 ? "Everyone else is ready." : "")
      : (this.mine() ? (kind === "play" ? "Locked in. " : "Done. ") : "") + (others.length ? `Waiting for ${list(others)} to ${kind === "play" ? "choose" : "buy"}.` : need.length ? (kind === "play" ? "Turning the cards…" : "Buying…") : "The bots play on.");
    const key = T.sid + text + JSON.stringify(seats); if (key === this.lastStatus) return; this.lastStatus = key;
    await this.emit("status", { text, seats });
  }

  // show how the table got from what is on screen to `next`
  async advance(next) {
    const cur = this.cur, before = cur.G, after = next.G;
    const direct = before.phase === "choose" ? next.root === cur.sid : next.from === cur.sid;
    if (!direct || (after.phase === "choose" && !next.mid)) { this.adopt(next); return this.emit("resync"); }
    this.cur = next; this.name(next);
    if (before.phase === "choose") {
      this.g = clone(after.phase === "choose" ? next.mid : after);
      await this.emit("reveal", { before: clone(before), reveal: this.g.reveal });
      if (this.dead || after.phase !== "choose") return;
    }
    const b2 = clone(next.mid), log = clone(after.buyLog);
    this.g = clone(b2);
    for (const b of log) { const p = this.g.players[b.id]; this.g.decks[b.fac].shift(); p.g -= b.paid; p.hand.push(b.card); this.g.buyLog.push(b); }
    const b3 = clone(this.g);
    const want = before.phase === "buy" ? moveOf(cur, this.table.moves, this.seat)?.fac : null;   // somebody else may have had the last card of that deck
    await this.emit("bought", { before: b2, log, missed: want && !after.decks[want]?.length && !log.some(b => b.id === this.seat) ? [{ id: this.seat, name: this.g.players[this.seat].name, fac: want }] : [] });
    if (this.dead) return;
    this.g = clone(after);
    await this.emit("draw", { before: b3 });
  }
  async emit(type, data) {
    const save = type === "over" ? store.get("save") : null, p = super.emit(type, data);
    if (save) store.set("save", save);   // the shell clears the saved game when any game ends; this one wasn't it
    return p;
  }

  // the small notice above the table: a silent lord, or a bot in your own seat
  prompt() {
    if (this.dead) return;
    const t = this.table, T = t.T;
    if (t.gone || t.error) { this.onPrompt(null); return this.onLost(t.gone ? "gone" : "error"); }
    if (T.game !== this.cur.game && T.status === "playing" && this.cur.status === "over" && !this.q.some(x => x.game === this.cur.game) && t.seat >= 0) return this.onPrompt({ kind: "next" });   // you are still looking at the end of the last one
    if (T.game !== this.cur.game || T.status !== "playing" || this.seat < 0) return this.onPrompt(null);
    const me = T.G.players[this.seat], c = t.moves["c" + this.seat];
    if (me.alive && !me.human && !(c?.game === T.game && c.kind === "back")) return this.onPrompt({ kind: "away" });
    const i = t.readOnly ? undefined : t.idle().find(i => !(this.snooze?.[i] > Date.now()));
    this.onPrompt(i === undefined ? null : { kind: "idle", seat: i, name: T.seats[i].name });
  }
  botFor(seat) { return this.table.control(seat, "bot"); }
  comeBack() { return this.table.control(this.seat, "back"); }
  wait(seat) { this.snooze = { ...this.snooze, [seat]: Date.now() + 60000 }; this.prompt(); }

  // leaving the battle hands your seat to a bot; the lobby offers it back while the game lasts
  leave() {
    if (this.dead) return;
    const t = this.table, ended = this.cur.status === "over"; this.detach();
    if (t.owner !== this) return;
    if (!ended) return quitTable(t);
    // after the last round the table stays open for a moment: "Back to the table" picks it up, any other way out leaves it
    parked = t; t.owner = null; setTimeout(() => { if (!t.owner) { if (parked === t) parked = null; quitTable(t); } }, 1500);
  }
  detach() { this.off(); clearInterval(this.idleTimer); this.onPrompt(null); super.leave(); this.q = []; this.kick(); }
}
let parked = null;   // an open table between two screens
// give up your place: a bot takes your seat in a game, and a table that hasn't started forgets you
export async function quitTable(t) {
  const T = t.T, i = t.seat; t.owner = null;
  if (store.get("online-table") === t.code) store.set("online-table", null);
  try {
    if (T && !t.readOnly && T.status === "lobby" && t.joined) {
      const next = t.players.find(p => p.uid !== t.uid);
      const gone = t.write(["players", keyOf(t.uid)], null);
      if (T.host === t.uid) await (next ? t.change(T => T.status === "lobby" && T.host === t.uid ? { ...T, host: next.uid, hostName: next.name, hostCrest: next.crest } : null) : t.ref.delete());
      await gone;
    } else if (T && !t.readOnly && i >= 0 && !T.old && !T.newer) await t.control(i, "leave");
  } catch (e) { console.warn("Empty Thrones: couldn't tell the others you left", e?.code || e); }
  t.close();
}

function saveError(e) {
  const c = e?.code;
  if (c === "invalid_argument" || c === "not_granted") return "That couldn't be saved: you don't have permission to play. Ask the game's owner to share it with you as a Contributor.";
  if (c === "quota_exceeded") return "That couldn't be saved: the game's shared storage is full.";
  return "That couldn't be saved. Check your connection and try again.";
}

// ---------- getting the capabilities ----------
let net = null;
const connect = () => net ||= (async () => {
  let db = null, user = null;
  try { db = await window.claude.use("db") ?? null; if (db) user = await window.claude.use("user") ?? null; } catch (e) { console.warn("Empty Thrones: no online play", e); }
  if (!db) { net = null; return { db: null }; }
  let uid = null, canWrite = null;
  try { uid = okId(await user?.id?.()); } catch (e) {}
  try { canWrite = await user?.can?.("data.write") ?? null; } catch (e) {}
  if (!uid) { uid = okId(store.get("online-id")); if (!uid) store.set("online-id", uid = "d" + rid()); }   // no identity here: this device is who you are
  return { db, uid, canWrite };
})();
export async function createTable(env, me) {
  for (let k = 0; k < 6; k++) {
    const code = newCode(), t = new Table(env, code), now = Date.now();
    const lease = await retry(() => t.ref.acquire({ holder: t.holder, ttlMs: LEASE_MS }));
    if (!lease.acquired) continue;
    const s = await retry(() => t.ref.get()); if (s.exists && s.data()?.code) continue;
    const bots = RIVALS.slice(); for (let i = bots.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bots[i], bots[j]] = [bots[j], bots[i]]; }
    const T = stored({ code, v: ET.VERSION, ov: ONLINE_VERSION, host: env.uid, hostName: me.name, hostCrest: me.crest, created: now, status: "lobby", size: 4, level: "knight", bots,
      seats: [], seatUids: [], G: null, mid: null, rev: 0, seed: 0, sid: "", game: "", from: "", root: "" });
    await retry(() => t.ref.set(T));
    await joinTable(t, me);
    return t;
  }
  throw { code: "unavailable" };
}
export const joinTable = (t, me) => t.write(["players", keyOf(t.uid)], { uid: t.uid, name: me.name, crest: me.crest, joined: Date.now() });
export async function startTable(t) {
  const s = await retry(() => t.ref.collection("players").get()), here = new Set(s.docs.map(d => d.data()?.uid)), players = t.players.filter(p => here.has(p.uid));
  return t.change(T => T.status === "lobby" ? newGame(T, players.length ? players : t.players) : null);
}
// tables nobody has touched for days: whoever makes a new one clears a few away
async function sweep(env, tables) {
  const old = tables.filter(T => !T.old && !T.newer && Date.now() - T.updated > 3 * DAY).slice(0, 3);
  for (const T of old) try {
    const ref = env.db.doc("tables/" + T.code);
    for (const sub of ["moves", "players"]) for (const d of (await ref.collection(sub).get()).docs) await ref.collection(sub).doc(d.id).delete();
    await ref.delete();
  } catch (e) { return; }
}

// ---------- the lobby ----------
// Everything typed by a person goes in as text, never as markup.
function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const k in props) { const v = props[k]; if (v == null || v === false) continue; if (k === "on") for (const t in v) e.addEventListener(t, v[t]); else if (k === "html") e.innerHTML = v; else if (k === "text") e.textContent = v; else if (k in e && k !== "list" && typeof v !== "string") e[k] = v; else e.setAttribute(k === "cls" ? "class" : k, v === true ? "" : v); }
  e.append(...kids.flat().filter(x => x != null && x !== false)); return e;
}
const BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M14.6 4.2 7 12l7.6 7.8 2.2-2.1L11.3 12l5.500-5.700z"/></svg>';
function face(app, meta, cls = "", mood = "calm") {
  const P = app.parts.portraits || {}; let art = "";
  try { art = (meta.rosterId ? P.portrait?.(meta.rosterId, { mood }) : P.crest?.(meta.crest)) || ""; } catch (e) { console.error(e); }
  return h("span", { cls: "on-face " + cls + (meta.faction ? " f-" + meta.faction : ""), "aria-hidden": "true", ...(typeof art === "string" && art ? { html: art } : { text: [...meta.name.replace(/^(Lady|Lord|Baron|Dame|Sir) /, "")][0] }) });
}
let segs = 0;
function seg(label, options, value, onPick, key) {
  const n = "on-seg" + ++segs;
  return h("fieldset", { cls: "on-choice" }, h("legend", { text: label }), h("div", { cls: "on-seg" }, options.map(([v, t]) =>
    h("label", {}, h("input", { type: "radio", name: n, value: String(v), checked: v === value, "data-k": key + v, on: { change: () => onPick(v) } }), h("span", { text: t })))));
}
const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 2 ? "just now" : m < 60 ? `${m} minutes ago` : m < 1440 ? `${Math.round(m / 60)} hour${m < 90 ? "" : "s"} ago` : "a day ago"; };

function online(root, app) {
  const me = {}; let env = null, table = null, off = null, listOff = null, tables = null, listErr = "", dead = false, busy = false, wantSeat = false, view = "", sig = "", note = "", hostTimer = null, had = false;
  app.scene.set?.("quiet"); app.audio.music?.("title");
  const s = app.settings, saved = s.get("name");
  me.crest = okCrest(s.get("crest")); me.name = saved === "Your lord" ? "" : text(saved, 18);
  const title = h("h1", { text: "Play online" });
  const body = h("div", { cls: "on-body" });
  root.append(h("header", { cls: "on-head" }, h("button", { type: "button", cls: "on-round", "aria-label": "Back", html: BACK, on: { click: back } }), title), body);
  const tap = (n = "tap") => app.audio.play?.(n);
  const put = (name, head, ...kids) => { view = name; title.textContent = head; root.dataset.view = name; body.replaceChildren(...kids.flat().filter(Boolean)); root.scrollTop = 0; };
  const message = (name, head, lines, ...buttons) => put(name, head, h("div", { cls: "on-sheet sheet on-message", role: "status" }, lines.map(t => h("p", { text: t })), buttons.length ? h("div", { cls: "on-stack" }, buttons) : null));
  const button = (t, fn, cls = "", key) => h("button", { type: "button", cls: "btn " + cls, text: t, "data-k": key || t, on: { click: fn } });
  // one slow thing at a time; what goes wrong is said in plain words
  async function run(fn) { if (busy) return; busy = true; say(""); root.classList.add("busy"); try { await fn(); } catch (e) { if (!dead) say(saveError(e)); } finally { busy = false; sig = ""; root.classList.remove("busy"); if (!dead) route(); } }   // sig: draw it again, so a choice that wasn't saved doesn't stay lit
  function say(t) { note = t; const n = root.querySelector(".on-note"); if (n) { n.textContent = t; n.hidden = !t; } else if (t) app.toast(t); if (t) app.audio.play?.("error"); }
  function back() {
    tap();
    if (table && table.T?.status === "lobby" && table.joined) return askLeave();
    if (table) return letGo();
    app.go("title");
  }
  async function askLeave() {
    const host = table.T.host === table.uid, alone = table.players.length < 2;
    if (host && alone) return letGo();
    const a = await app.modal(h("div", { cls: "on-ask" }, h("h2", { text: "Leave the table?" }), h("p", { text: host ? `${table.players.find(p => p.uid !== table.uid)?.name} will host it instead.` : "Your seat goes to the next lord who joins." }),
      h("div", { cls: "on-stack" }, h("button", { cls: "btn primary", "data-close": "stay", text: "Stay" }), h("button", { cls: "btn danger", "data-close": "go", text: "Leave" }))));
    if (a === "go" && !dead) letGo();
  }
  function letGo() { const t = table; note = ""; drop(); if (t) quitTable(t); hall(); }
  function drop() { off?.(); off = null; clearTimeout(hostTimer); hostTimer = null; table = null; sig = ""; had = false; wantSeat = false; }
  function adopt(t) { drop(); table = t; t.owner = root; store.set("online-table", t.code); off = t.on(route); listOff?.(); listOff = null; }
  function open(code, seat) { say(""); const t = new Table(env, code); adopt(t); wantSeat = seat; t.open(); route(); }

  // ---- which view the table calls for ----
  function route() {
    if (dead || !table) return;
    const t = table, T = t.T;
    if (t.gone) { const was = !!T, code = t.code; drop(); t.close(); store.set("online-table", null); hall(); return say(was ? "The host closed that table." : `There's no table ${code}. Check the code with your friend.`); }
    if (t.error) return view !== "error" && message("error", "Play online", ["The connection to the table was lost."], button("Try again", () => { const c = t.code; t.close(); open(c, false); }, "primary"), button("Back to the tables", () => { drop(); t.close(); store.set("online-table", null); hall(); }));
    if (!T || !t.playersIn || !t.movesIn) return view !== "opening" + t.slow && message("opening" + t.slow, "Play online", [t.slow ? `Table ${t.code} still hasn't answered. Check your connection; this page keeps trying.` : `Opening table ${t.code}…`], t.slow ? button("Back to the tables", letGo) : null);
    if (T.newer) return view !== "newer" && message("newer", "Table " + T.code, ["This table was started on a newer version of the game.", "Reload the page to get it, then come back."], button("Back to the tables", letGo));
    if (T.old || T.broken) return view !== "older" && message("older", "Table " + T.code, [T.old ? "The game has changed since this table was started, so it can't go on." : "This game's record is damaged, so it can't go on."],
      t.seat >= 0 && !t.readOnly ? button("Start a new game here", () => run(() => t.rematch()), "primary") : null, button("Back to the tables", letGo));
    if (T.status === "lobby") return seats();
    if (T.status === "over") return over();
    enter();
  }
  function enter() {
    const t = table; if (had && t.joined && t.seat < 0) app.toast("The table was full, so you're watching this one.");
    drop(); dead = true;
    const session = new OnlineSession(t); wire(session, app); tap("turn"); app.play(session);
  }

  // ---- the hall: your name, a new table, a code, the open tables ----
  const listBox = h("ul", { cls: "on-list" });
  function hall() {
    drop(); root.dataset.view = "hall";
    const crest = h("button", { type: "button", cls: "on-crest", on: { click: () => { me.crest = CRESTS[(CRESTS.indexOf(me.crest) + 1) % CRESTS.length]; s.set("crest", me.crest); tap("select"); draw(); } } });
    const draw = () => { crest.replaceChildren(face(app, { name: me.name || "?", crest: me.crest })); crest.setAttribute("aria-label", `Your crest: ${me.crest}. Tap to change it`); }; draw();
    const name = h("input", { type: "text", id: "on-name", maxlength: "18", autocomplete: "off", autocapitalize: "words", spellcheck: "false", enterkeyhint: "done", value: me.name, placeholder: "Name your lord",
      on: { input: () => { me.name = text(name.value, 18); s.set("name", me.name || "Your lord"); if (me.name) say(""); }, keydown: e => { if (e.key === "Enter") name.blur(); } } });
    const code = h("input", { type: "text", id: "on-code", maxlength: "4", autocomplete: "off", autocapitalize: "characters", spellcheck: "false", enterkeyhint: "go", "aria-label": "Table code, four letters", placeholder: "Code",
      on: { input: () => { const v = code.value.toUpperCase().replace(/[^A-Z]/g, ""); if (v !== code.value) code.value = v; go.disabled = v.length < 4 || env.canWrite === false; } } });
    const go = button("Join", null); go.type = "submit"; go.disabled = true;
    const named = () => { if (me.name) return true; say("Name your lord first, so the others know who you are."); name.focus(); return false; };
    const make = button("Create a table", () => { if (!named()) return; tap("lock"); run(async () => { const t = await createTable(env, me); if (dead) return quitTable(t); adopt(t); t.open(); sweep(env, tables || []); }); }, "primary");
    make.disabled = env.canWrite === false;
    put("hall", "Play online",
      h("p", { cls: "on-note", role: "alert", text: note, hidden: !note }),
      env.canWrite === false && h("p", { cls: "on-warn", text: "You can watch, but you can't sit down: ask the game's owner to share it with you as a Contributor." }),
      h("div", { cls: "on-cols" },
        h("div", { cls: "on-left panel" },
          h("div", { cls: "on-you" }, crest, h("label", { cls: "on-field" }, h("span", { text: "Your lord" }), name)),
          make, h("p", { cls: "on-hint", text: "You get a four-letter code to give your friends." }),
          h("form", { cls: "on-code", on: { submit: e => { e.preventDefault(); if (code.value.length === 4 && named()) { tap(); open(code.value, true); } } } }, h("label", { cls: "on-field" }, h("span", { text: "Got a code?" }), code), go)),
        h("section", { cls: "on-sheet sheet" }, h("h2", { text: "Open tables" }), listBox)));
    hall.named = named; listen(); lists();
  }
  function listen() {
    if (listOff) return;
    listErr = ""; const slow = setTimeout(() => { if (!tables && !dead) { listErr = "The tables still haven't loaded. Check your connection; this page keeps trying."; lists(); } }, SLOW_MS);
    const un = env.db.collection("tables").orderBy("created", "desc").limit(40).onSnapshot(q => {
      if (q.metadata?.fromCache && !q.docs.length) return;
      clearTimeout(slow); listErr = ""; tables = q.docs.map(d => cleanTable(d.data())).filter(Boolean); lists();
    }, e => { clearTimeout(slow); console.warn("tables", e?.code || e); listErr = "The tables couldn't be loaded. Go back and open this page again."; lists(); });
    listOff = () => { clearTimeout(slow); un(); };
  }
  function lists() {
    if (dead || view !== "hall") return;
    const now = Date.now(), rows = [];
    for (const T of tables || []) {
      const mine = T.seatUids.includes(env.uid);
      if (T.old || T.newer) { if (!(mine && T.status === "playing")) continue; }
      else if (T.status === "lobby" ? now - T.updated > DAY : T.status !== "playing" || (!mine && now - T.updated > DAY / 4)) continue;
      const host = T.host === env.uid, open_ = T.status === "lobby";
      const act = open_ ? (host ? "Return" : "Join") : mine ? "Return" : "Watch";
      const b = button(act, () => { if (act === "Join" && !hall.named()) return; tap(); open(T.code, act === "Join"); }, act === "Watch" ? "" : "primary", act + T.code);
      b.setAttribute("aria-label", `${act}: ${T.hostName}'s table, ${T.code}`); if (act === "Join" && env.canWrite === false) b.disabled = true;
      rows.push([mine && !open_ ? 0 : open_ ? 1 : 2, h("li", {}, face(app, { name: T.hostName, crest: T.hostCrest }), h("div", {}, h("b", { text: T.hostName }), h("span", { text: `${T.code}, ${open_ ? `a table for ${T.size}` : mine ? "your game is still on" : `playing, last move ${ago(T.updated)}`}` })), b)]);
    }
    rows.sort((a, b) => a[0] - b[0]);
    const k = root.contains(document.activeElement) && document.activeElement.dataset?.k;
    listBox.replaceChildren(...(rows.length ? rows.map(r => r[1]) : [h("li", { cls: "on-empty" }, h("p", { text: listErr || (tables ? "No table is open yet. Create one, or wait here: a friend's table shows up by itself." : "Looking for tables…") }))]));
    if (listErr && rows.length) listBox.append(h("li", { cls: "on-empty" }, h("p", { text: listErr })));
    if (k) listBox.querySelector(`[data-k="${CSS.escape(k)}"]`)?.focus({ preventScroll: true });
  }

  // ---- a table before the game ----
  function seats() {
    const t = table, T = t.T, host = T.host === t.uid, ps = t.players, full = ps.length >= T.size;
    if (t.joined) { had = true; wantSeat = false; }
    else if (wantSeat && !t.readOnly && !full) { wantSeat = false; joinTable(t, { name: cleanName(me.name), crest: me.crest }).catch(e => say(saveError(e))); }
    const hostHere = ps.some(p => p.uid === T.host);
    if (!host && t.joined && !hostTimer) hostTimer = setTimeout(() => { hostTimer = -1; sig = ""; route(); }, 60000);
    const cover = !host && t.joined && (hostTimer === -1 || !hostHere);   // the host may have closed the page: anyone seated can start
    const now = JSON.stringify([T.code, T.size, T.level, T.host, T.bots, ps, t.readOnly, cover, busy, note]); if (now === sig && view === "seats") return; sig = now;
    const k = root.contains(document.activeElement) && document.activeElement.dataset?.k, top = view === "seats" ? root.scrollTop : 0;
    const names = new Set(ps.slice(0, T.size).map(p => p.name)), bots = T.bots.filter(b => !names.has(ROSTER[b].name)), n = T.size;
    // your own seat is nearest to you
    const at = Math.max(0, ps.slice(0, n).findIndex(p => p.uid === t.uid));
    const chairs = Array.from({ length: n }, (_, i) => {
      const p = ps[i], a = Math.PI / 2 + (i - at) * 2 * Math.PI / n, b = !p && bots.shift();
      return h("li", { cls: "on-seat" + (p ? "" : " empty"), style: `--x:${Math.cos(a).toFixed(3)};--y:${Math.sin(a).toFixed(3)}` },
        face(app, p ? { name: p.name, crest: p.crest } : { ...ROSTER[b], rosterId: b }),
        h("span", { cls: "on-tag", text: p ? p.name : ROSTER[b].name }),
        h("small", { text: p ? [p.uid === t.uid && "you", p.uid === T.host && "host"].filter(Boolean).join(", ") || "ready" : "bot, seat open" }),
        host && p && p.uid !== t.uid && h("button", { type: "button", cls: "on-remove", "data-k": "rm" + p.uid, "aria-label": `Send ${p.name} away`, text: "Send away", on: { click: () => { tap("deselect"); t.write(["players", keyOf(p.uid)], null).catch(e => say(saveError(e))); } } }));
    });
    const set = patch => run(() => t.change(T => T.status === "lobby" && T.host === t.uid ? { ...T, ...patch } : null));
    const start = (label, cls) => { const b = button(label, () => { tap("turn"); run(() => startTable(t)); }, cls); b.disabled = busy; return b; };
    const extra = ps.slice(n);
    put("seats", host ? "Your table" : `${T.hostName}'s table`,
      h("p", { cls: "on-note", role: "alert", text: note, hidden: !note }),
      h("div", { cls: "on-cols" },
        h("div", { cls: "on-table" }, h("div", { cls: "on-wood" }), h("div", { cls: "on-plate" }, h("span", { text: "Table code" }), h("b", { text: T.code })), h("ul", {}, chairs)),
        h("div", { cls: "on-left panel" },
          h("p", { cls: "on-lead", text: host ? (ps.length < 2 ? "Give your friends the code. They can also pick your table from the list." : full ? "Every seat is taken." : "Start when everyone is here. Bots take the open seats.") : t.joined ? `Waiting for ${T.hostName} to start.` : full ? "This table is full. If a seat opens up you can take it." : `${T.hostName}'s table has room for you.` }),
          extra.length ? h("p", { cls: "on-hint", text: `No seat for ${list(extra.map(p => p.name))}: make the table bigger, or they can watch.` }) : null,
          host ? [seg("Lords at the table", [2, 3, 4, 5, 6].map(x => [x, String(x)]), n, x => { tap("select"); set({ size: x }); }, "size"),
            seg("How well bots play", Object.entries(LEVELS), T.level, x => { tap("select"); set({ level: x }); }, "level"), start("Start the game", "primary")]
            : t.joined ? [h("p", { cls: "on-hint", text: `${n} lords. Open seats go to bots at ${LEVELS[T.level]} level.` }), cover ? [h("p", { cls: "on-hint", text: `${T.hostName} may be away.` }), start("Start without them")] : null]
            : !full && !t.readOnly && button("Take a seat", () => { if (!me.name) { me.name = "A lord"; } wantSeat = true; tap(); sig = ""; seats(); }, "primary"),
          button(t.joined ? "Leave the table" : "Back to the tables", back, "quiet"))));
    root.scrollTop = top; if (k) root.querySelector(`[data-k="${CSS.escape(k)}"]`)?.focus({ preventScroll: true });
  }

  // ---- after a game ----
  function over() {
    const t = table, T = t.T, G = T.G, w = G.winner, now = "over" + T.game + busy + note, c = t.moves["c" + t.seat], said = c?.game === T.game ? c.kind : "";
    if (t.seat >= 0 && !t.readOnly && said !== "back" && (said === "leave" || !G.players[t.seat].human)) t.control(t.seat, "back").catch(() => {});   // you are here again: a rematch keeps your seat
    if (sig === now && view === "over") return; sig = now;
    const meta = i => T.seats[i].bot ? { ...ROSTER[T.seats[i].bot], rosterId: T.seats[i].bot } : { name: T.seats[i].name, crest: T.seats[i].crest };
    const order = G.players.slice().sort((a, b) => w.ids.includes(b.id) - w.ids.includes(a.id) || b.alive - a.alive || b.h - a.h || b.g - a.g);
    const again = button("Play again", () => { tap("turn"); run(() => t.rematch()); }, "primary"); again.disabled = busy || t.readOnly;
    put("over", `Table ${T.code}`, h("p", { cls: "on-note", role: "alert", text: note, hidden: !note }),
      h("section", { cls: "on-sheet sheet on-over" }, h("div", { cls: "on-winners" }, w.ids.map(i => face(app, meta(i), "big", "smug"))),
        h("h2", { text: w.tie ? `${list(w.ids.map(i => T.seats[i].name))} share the throne` : `${T.seats[w.id].name} takes the throne` }),
        h("p", { text: w.tie ? "The win is shared: they had the same gold." : `${T.seats[w.id].name} ${w.how}.` }),
        h("ul", { cls: "on-list" }, order.map(p => h("li", {}, face(app, meta(p.id), "", p.alive ? "calm" : "out"), h("div", {}, h("b", { text: p.name + (T.seats[p.id].uid === t.uid ? " (you)" : "") }), h("span", { text: p.alive ? `${p.h} heart${p.h === 1 ? "" : "s"}, ${p.g} gold` : `out, ${p.g} gold` }))))),
        h("div", { cls: "on-stack" }, t.seat >= 0 && again, button("Leave the table", letGo, "quiet"))));
  }

  // ---- begin ----
  (async () => {
    if (!available()) return absent();
    message("connecting", "Play online", ["Finding the tables…"]);
    const slow = setTimeout(() => { if (!dead) message("connecting", "Play online", ["This is taking a while. Online play needs you to be signed in to claude.ai, with permission to play from the game's owner."], button("Back", () => app.go("title"))); }, SLOW_MS);
    env = await connect(); clearTimeout(slow); if (dead) return;
    if (!env.db) return absent();
    const t = parked, last = store.get("online-table"); parked = null;
    if (t && !t.closed) { adopt(t); route(); } else if (okCode(last)) open(last, false); else hall();
  })();
  function absent() { message("absent", "Play online", ["Online play needs you to be signed in to claude.ai, with permission to play from the game's owner."], button("Back", () => app.go("title"), "primary")); }

  return () => { const t = table; dead = true; listOff?.(); drop(); if (t && t.owner === root) quitTable(t); };
}

// what a running game needs from the page: the notice, and the way back when the table is lost
function wire(session, app) {
  let slip = null, key = "";
  const go = msg => { session.detach(); if (app.session === session) app.session = null; if (msg) app.toast(msg); app.go("online"); };
  session.notify = msg => app.toast(msg);
  session.onNewGame = () => { const t = session.table; t.owner = null; parked = t; go("The next game has begun."); };
  session.onLost = why => { const t = session.table; t.owner = null; t.close(); if (why === "gone") store.set("online-table", null); go(why === "gone" ? "That table is gone." : "The connection to the table was lost."); };
  session.onPrompt = p => {
    const now = p ? p.kind + (p.seat ?? "") : ""; if (now === key) return; key = now; slip?.remove(); slip = null; if (!p) return;
    const act = fn => async e => { e.currentTarget.disabled = true; app.audio.play?.("tap"); try { await fn(); } catch (x) { app.toast(saveError(x)); key = ""; session.prompt(); } };
    slip = h("div", { cls: "online-slip", role: "status" }, h("p", { text: p.kind === "away" ? "A bot is playing for you." : p.kind === "next" ? "The next game has begun." : `${p.name} hasn't moved for a while.` }), p.kind === "idle" && h("button", { type: "button", cls: "online-wait", "aria-label": "Keep waiting", html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path stroke="currentColor" stroke-width="2.6" stroke-linecap="round" d="M6 6l12 12M18 6 6 18"/></svg>', on: { click: () => session.wait(p.seat) } }),
      p.kind === "next" ? h("button", { type: "button", cls: "btn primary", text: "Go to the table", on: { click: () => { app.audio.play?.("tap"); session.onNewGame(); } } })
        : p.kind === "away" ? h("button", { type: "button", cls: "btn primary", text: "Take my seat back", on: { click: act(() => session.comeBack()) } })
        : h("button", { type: "button", cls: "btn primary", text: `Let a bot play for ${p.name}`, on: { click: act(() => session.botFor(p.seat)) } }));
    document.body.append(slip);
  };
}

export const screens = { online };

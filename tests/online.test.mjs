// Online play against a pretend claude.ai database: snapshots, delays, frozen data, leases, lost connections.
// Time is simulated, so whole games with 90-second waits run at once.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import ET from "../js/engine.js";
import { OnlineSession, Table, createTable, joinTable, startTable, quitTable, cleanTable, cleanName, needed, step, IDLE_MS } from "../js/online.js";

/* --fake-- */
export function fakeServer({ min = 10, max = 200, fail = 0, leases = true, random = Math.random } = {}) {
  const docs = new Map(), lease = new Map(), subs = new Set(), log = [], stats = { busy: 0, sets: 0 };
  const lag = () => new Promise(r => setTimeout(r, min + random() * (max - min)));
  const freeze = o => { if (o && typeof o === "object") { Object.values(o).forEach(freeze); Object.freeze(o); } return o; };
  const json = o => { const walk = v => { if (v === undefined || typeof v === "function" || (typeof v === "number" && !Number.isFinite(v))) throw { code: "invalid_argument", message: "not JSON" }; if (v && typeof v === "object") Object.values(v).forEach(walk); }; walk(o); const s = JSON.stringify(o); if (s.length > 262144) throw { code: "invalid_argument", message: "too big" }; return freeze(JSON.parse(s)); };
  const changed = path => { for (const s of subs) if (s.hit(path)) s.push(); };
  const put = (path, data) => { data === null ? docs.delete(path) : docs.set(path, data); log.push({ path, data, at: Date.now() }); changed(path); };
  // one client's view. off(): the connection drops (nothing goes in or out) until on()
  function client({ write = true } = {}) {
    const mine = new Set(); let up = true, dead = false; const pend = new Map();   // this client's writes that aren't confirmed yet
    const c = { off() { up = false; }, on() { up = true; mine.forEach(s => s.push()); }, kill() { dead = true; mine.forEach(s => subs.delete(s)); }, live: () => mine.size };
    const call = async fn => { await lag(); while (!up && !dead) await new Promise(r => setTimeout(r, 500)); if (dead) return new Promise(() => {}); if (random() < fail) throw { code: "unavailable", message: "try again" }; const v = fn(); await lag(); if (random() < fail / 2) throw { code: "unavailable", message: "try again" }; return v; };
    const snap = (path, d, cached, pending) => Object.freeze({ id: path.split("/").pop(), exists: d != null, data: () => d ?? undefined, metadata: Object.freeze({ fromCache: !!cached, hasPendingWrites: !!pending }) });
    const view = path => pend.has(path) ? pend.get(path) : docs.get(path);
    function sub(hit, read, cb) {
      let last, queued = false, stopped = false, first = true;
      const deliver = pending => { if (stopped || dead) return; const s = read(first && pending); if (s.key === last) return; last = s.key; cb(s.snap); };
      const s = { hit, push() { if (queued || stopped) return; queued = true; lag().then(() => { queued = false; if (up) { deliver(false); first = false; } }); }, now: () => deliver(true) };
      subs.add(s); mine.add(s); s.push(); return () => { stopped = true; subs.delete(s); mine.delete(s); };
    }
    const mutate = async (path, data) => {
      if (!write) { await lag(); throw { code: "invalid_argument", message: "no" }; }
      pend.set(path, data); mine.forEach(s => s.hit(path) && s.now());
      try { await call(() => { stats.sets++; put(path, data); }); } finally { if (pend.get(path) === data) pend.delete(path); mine.forEach(s => s.hit(path) && s.push()); }
    };
    const doc = path => { if (path.split("/").length % 2) throw new TypeError("doc path " + path); return {
      id: path.split("/").pop(), path, collection: p => collection(path + "/" + p),
      get: () => call(() => snap(path, docs.get(path))), set: d => mutate(path, json(d)), delete: () => mutate(path, null),
      acquire: ({ holder, ttlMs }) => call(() => { if (!write) throw { code: "invalid_argument" }; if (!leases) return { acquired: true }; const l = lease.get(path), now = Date.now(); if (l && l.holder !== holder && l.until > now) { stats.busy++; return { acquired: false, expiresAt: new Date(l.until).toISOString() }; } lease.set(path, { holder, until: now + ttlMs }); return { acquired: true, holder, expiresAt: new Date(now + ttlMs).toISOString() }; }),
      onSnapshot: cb => sub(p => p === path, un => { const d = view(path); return { key: d ?? "none", snap: snap(path, d, un, pend.has(path)) }; }, cb) }; };
    const collection = path => { if (!(path.split("/").length % 2)) throw new TypeError("collection path " + path);
      const inIt = p => p.startsWith(path + "/") && !p.slice(path.length + 1).includes("/");
      const q = (order, lim) => { const list = v => { const ks = new Set([...docs.keys(), ...pend.keys()].filter(inIt)); let a = [...ks].map(k => [k, v(k)]).filter(x => x[1]); a.sort((x, y) => order ? (x[1][order[0]] - y[1][order[0]]) * (order[1] === "desc" ? -1 : 1) : x[0] < y[0] ? -1 : 1); return lim ? a.slice(0, lim) : a; };
        const pack = (a, un) => Object.freeze({ docs: Object.freeze(a.map(([k, d]) => snap(k, d, un, pend.has(k)))), size: a.length, empty: !a.length, metadata: Object.freeze({ fromCache: !!un, hasPendingWrites: false }) });
        let n = 0; const ids = new WeakMap(), key = a => a.map(([k, d]) => { if (!ids.has(d)) ids.set(d, ++n); return k + ids.get(d); }).join();
        return { path, doc: id => doc(path + "/" + id), orderBy: (f, d) => q([f, d], lim), limit: n => q(order, n), where: () => q(order, lim), get: () => call(() => pack(list(k => docs.get(k)))), onSnapshot: cb => sub(inIt, un => { const a = list(view); return { key: "k" + key(a), snap: pack(a, un) }; }, cb) }; };
      return q(); };
    c.db = Object.freeze({ doc, collection }); return c;
  }
  return { docs, log, stats, client, put: (p, d) => put(p, d && json(d)) };
}
/* --end-- */

// ---------- simulated time ----------
const real = { setTimeout, clearTimeout, setInterval, clearInterval, now: Date.now, random: Math.random };
let clock = 1.8e12, seq = 0; const timers = new Map();
before(() => {
  Date.now = () => clock; Math.random = () => rand();   // the same games every time
  globalThis.setTimeout = (fn, ms = 0) => { timers.set(++seq, { fn, at: clock + Math.max(0, ms), n: seq }); return seq; };
  globalThis.setInterval = (fn, ms) => { const id = ++seq, tick = () => { timers.set(id, { fn: () => { tick(); fn(); }, at: clock + ms, n: ++seq }); }; tick(); return id; };
  globalThis.clearTimeout = globalThis.clearInterval = id => { timers.delete(id); };
});
after(() => { Object.assign(globalThis, { setTimeout: real.setTimeout, clearTimeout: real.clearTimeout, setInterval: real.setInterval, clearInterval: real.clearInterval }); Date.now = real.now; Math.random = real.random; });
const settle = () => new Promise(r => setImmediate(r));
async function until(done, limit, what) {
  const end = clock + limit;
  for (;;) {
    await settle(); if (done()) return;
    let next = null, id; for (const [k, t] of timers) if (!next || t.at < next.at || (t.at === next.at && t.n < next.n)) { next = t; id = k; }
    if (!next || next.at > end) assert.fail(`${what}: nothing happened for too long (${next ? "time ran out" : "no timers"})`);
    clock = Math.max(clock, next.at); if (timers.get(id) === next) timers.delete(id); next.fn();
  }
}
let state = 1; const rand = () => ((state = (state * 1664525 + 1013904223) >>> 0) / 4294967296), seed = n => { state = n * 7919 + 1; };
const wait = ms => new Promise(r => setTimeout(r, ms)), plain = o => JSON.parse(JSON.stringify(o));

// a person at a screen: animations take a while, then they choose. `slow` lords never move
class Person {
  constructor(server, uid, o = {}) { Object.assign(this, { server, uid, o, log: [], over: null, statuses: [], reveals: new Map() }); this.connect(); }
  connect() { this.net = this.server.client({ write: this.o.write !== false }); this.env = { db: this.net.db, uid: this.uid, canWrite: this.o.write === false ? false : null }; }
  me() { return { name: this.o.name || "Lord " + this.uid, crest: "raven" }; }
  async open(code) { this.table = new Table(this.env, code).open(); await this.loaded(); }
  loaded() { const t = this.table; return new Promise(r => { const ok = () => (t.T && t.movesIn && t.playersIn) || t.gone; if (ok()) return r(); const off = t.on(() => { if (ok()) { off(); r(); } }); }); }
  play() {
    const s = this.session = new OnlineSession(this.table), anim = this.o.anim ?? 4000; this.over = null; this.lost = "";
    s.onPrompt = p => { this.prompted = p; if (p?.kind === "idle" && !this.o.patient) s.botFor(p.seat).catch(() => {}); if (p?.kind === "away" && this.o.returns) s.comeBack().catch(() => {}); };
    s.onLost = w => { this.lost = w; }; s.onNewGame = () => { this.newGame = true; };
    s.on(async e => {
      if (s !== this.session) return;
      const g = e.g; this.log.push(e.type);
      if (e.type === "status") { this.statuses.push(e); return; }
      if (e.type === "reveal") { assert.equal(e.before.phase, "choose"); assert.equal(e.before.round, e.reveal.round); assert.equal(e.reveal, g.reveal); assert.ok(g.phase === "buy" || g.phase === "over"); this.reveals.set(s.cur.game + ":" + e.reveal.round, JSON.stringify(e.reveal)); }
      if (e.type === "bought") {   // the gold and cards add up between the steps
        const n = p => p.deck.length + p.hand.length + p.disc.length;
        for (const p of g.players) { const b = e.log.filter(x => x.id === p.id), q = e.before.players[p.id]; assert.equal(p.g, q.g - ET.BUY * b.length); assert.equal(n(p), n(q) + b.length); }
      }
      if (e.type === "draw") { assert.equal(g.phase, "choose"); g.players.forEach((p, i) => { const q = e.before.players[i]; assert.equal(p.g, q.g); assert.deepEqual([p.deck, p.hand, p.disc].flat().sort(), [q.deck, q.hand, q.disc].flat().sort()); assert.deepEqual(p.hand.slice(0, q.hand.length), q.hand); }); }
      if (e.type === "over") { this.over = plain(g); this.winner = e.winner; return; }
      if (e.type === "choose" || e.type === "buy") {
        const kind = e.type, sid = s.cur.sid; assert.equal(kind === "choose", g.phase === "choose"); assert.ok(g.players[s.seat].alive);
        await wait(rand() * 300 / (s.fast ? 3 : 1));
        if (this.o.silent) return;
        wait(200 + rand() * (this.o.think ?? 8000)).then(() => { if (s.dead || s.cur.sid !== sid) return; kind === "choose" ? s.submitPlay(ET.botChoose(s.g, s.g.players[s.seat])) : s.submitBuy(rand() < 0.2 ? null : ET.FACTIONS[Math.floor(rand() * 3)]); });
        return;
      }
      await wait(rand() * anim / (s.fast ? 3 : 1));
    });
    s.start().catch(e => { this.error = e; });
  }
  vanish() { this.net.kill(); const s = this.session; this.session = null; if (s) s.detach(); this.table?.close(); }   // the page was closed: nothing is said
  async back() { const code = this.table.code; this.connect(); await this.open(code); this.play(); }
}
async function setTable(server, uids, { size, level, ...o } = {}) {
  const people = uids.map((u, i) => new Person(server, u, { ...o, ...(o.each?.[i]) })), host = people[0];
  const t = await createTable(host.env, host.me()); host.table = t.open(); await host.loaded();
  await Promise.all(people.slice(1).map(async p => { await p.open(t.code); await joinTable(p.table, p.me()); }));
  await t.change(T => ({ ...T, size: size || uids.length, level: level || "knight" }));
  while (t.players.length < uids.length) await wait(100);
  await startTable(t);
  for (const p of people) { while (p.table.T.status !== "playing") await wait(50); p.play(); }
  return people;
}
// each step of a game was worked out exactly once, each from the one before it
function oneChain(server, code) {
  const steps = []; for (const l of server.log) if (l.path === "tables/" + code && l.data?.G && steps.at(-1)?.sid !== l.data.sid) steps.push(l.data);
  for (let i = 1; i < steps.length; i++) { const a = steps[i - 1], b = steps[i]; if (b.game === a.game) { assert.equal(b.from, a.sid, `rev ${b.rev} doesn't follow rev ${a.rev}`); assert.equal(b.rev, a.rev + 1); } }
  return steps;
}
function sameEnd(server, people) {
  const T = server.docs.get("tables/" + people[0].table.code); assert.equal(T.status, "over");
  for (const p of people) { assert.equal(p.error, undefined); assert.deepEqual(p.over, plain(cleanTable(T).G), p.uid + " ended somewhere else"); }
  for (const k of new Set(people.flatMap(p => [...p.reveals.keys()]))) assert.equal(new Set(people.map(p => p.reveals.get(k)).filter(Boolean)).size, 1, "different reveals in " + k);
}
const HOUR = 36e5;
async function game(server, uids, o, during) {
  let people; setTable(server, uids, o).then(p => { people = p; }, e => { people = e; });
  await until(() => people, 6e5, "setting up"); if (!Array.isArray(people)) throw people;
  let mid = !during; if (during) during(people).then(() => { mid = true; }, e => { mid = true; people.error = e; });
  await until(() => mid && people.every(p => p.gone || p.over || p.error), 6 * HOUR, "playing");
  if (people.error) throw people.error; for (const p of people) if (p.error) throw p.error;
  return people;
}
const names = n => Array.from({ length: n }, (_, i) => "u" + i);

for (const n of [2, 3, 4, 5, 6]) test(`${n} people play whole games at once`, async () => {
  for (let k = 0; k < 4; k++) {
    seed(n * 100 + k); const server = fakeServer({ random: rand });
    const people = await game(server, names(n), { size: k % 2 ? Math.min(6, n + 1) : n });
    sameEnd(server, people); oneChain(server, people[0].table.code);
    for (const p of people) { assert.ok(!p.log.includes("resync"), "nobody should lose step"); assert.equal(p.log[0], "start"); assert.equal(p.log.at(-1), "over"); }
    assert.ok(people[0].statuses.some(s => /Waiting for/.test(s.text)));
    people.forEach(p => { p.session.leave(); p.table.close(); });
  }
});

test("a shaky connection: calls fail, people drop out and come back", async () => {
  for (let k = 0; k < 8; k++) {
    seed(900 + k); const server = fakeServer({ random: rand, max: 900, fail: 0.08 });
    const people = await game(server, names(4), { size: 5 }, async ps => {
      for (let j = 0; j < 6; j++) { await wait(rand() * 30000); const p = ps[Math.floor(rand() * 4)]; if (p.over) continue; if (rand() < 0.5) { p.net.off(); await wait(rand() * 60000); p.net.on(); } else { p.vanish(); await wait(rand() * 40000); await p.back(); } }
    });
    sameEnd(server, people);
  }
});

test("two clients racing without leases still agree", async () => {
  let forks = 0;
  for (let k = 0; k < 10; k++) {
    seed(1500 + k); const server = fakeServer({ random: rand, max: 1500, leases: false });
    const people = await game(server, names(4), { think: 300, anim: 300 });
    sameEnd2(server, people);
    const revs = {}; for (const l of server.log) if (l.data?.G && l.data.rev) (revs[l.data.rev] ||= new Set()).add(l.data.sid);
    forks += Object.values(revs).filter(s => s.size > 1).length;
  }
  assert.ok(forks > 0, "the test should make some races");
});
// after a race the shown reveals may differ for the lost branch; the end may not
function sameEnd2(server, people) { const G = plain(cleanTable(server.docs.get("tables/" + people[0].table.code)).G); for (const p of people) assert.deepEqual(plain(p.session.g), G); }

test("a silent lord is handed to a bot after 90 seconds, and can come back", async () => {
  let returned = 0, shown = 0;
  for (let k = 0; k < 5; k++) {
  seed(42 + k); const server = fakeServer({ random: rand }); let took = 0, t0, seat, back;
  const people = await game(server, names(3), { each: { 2: { silent: true } } }, async ps => {
    const human = () => ps[2].table.T.G.players[seat = ps[2].session.seat].human;
    t0 = clock; while (human()) await wait(500); took = clock - t0;
    assert.equal(ps[2].prompted?.kind ?? "away", "away"); ps[2].o.silent = false; if (!ps[2].table.T.G.players[seat].alive || ps[2].over) return;
    await ps[2].session.comeBack(); while (!human() && !ps[2].over) await wait(200); back = human();
  });
  assert.ok(took >= IDLE_MS && took < IDLE_MS + 20000, "took " + took); sameEnd(server, people); oneChain(server, people[0].table.code);
  shown += people[0].statuses.some(s => s.seats[seat] === "Bot"); returned += !!back;
  people.forEach(p => { p.session.leave(); p.table.close(); });
  }
  assert.ok(returned > 0 && shown > 0);
});

test("leaving hands the seat to a bot at once; the host may go too", async () => {
  seed(77); const server = fakeServer({ random: rand });
  const people = await game(server, names(3), {}, async ps => {
    await wait(5000); ps[0].gone = true; const t = ps[0].table, i = ps[0].session.seat; ps[0].session.leave(); const at = clock;
    while (ps[1].table.T.G.players[i].human) await wait(100); assert.ok(clock - at < 5000, "took " + (clock - at)); assert.ok(t.closed);
    assert.equal(ps[1].session.meta(i).bot, true);
  });
  sameEnd(server, people.slice(1)); oneChain(server, people[1].table.code);
});

test("everyone leaves, one comes back later and finishes", async () => {
  seed(78); const server = fakeServer({ random: rand });
  const people = await game(server, names(2), { size: 3 }, async ps => {
    await wait(9000); ps[0].gone = true; ps[0].session.leave(); ps[1].session.leave(); await wait(600000);
    ps[1].connect(); ps[1].table = { code: ps[0].table.code }; await ps[1].back(); await wait(3000); assert.ok(ps[1].over || ps[1].table.T.G.players[ps[1].session.seat].human);
  });
  assert.equal(server.docs.get("tables/" + people[1].table.code).status, "over");
});

test("watchers and knocked-out lords see it through; read-only people never write", async () => {
  seed(5); const server = fakeServer({ random: rand }); const eye = new Person(server, "eye", { write: false }); const errors = [];
  const people = await game(server, names(3), { size: 6 }, async ps => { await wait(4000); await eye.open(ps[0].table.code); eye.play(); assert.equal(eye.session.seat, -1); while (!eye.over) await wait(500); });
  sameEnd(server, [...people, eye]); assert.ok(eye.log.includes("spectate") && !eye.log.includes("choose") && !eye.log.includes("buy")); assert.deepEqual(errors, []);
});

test("rematch: two people ask at once, one new game starts, those who left are bots", async () => {
  seed(6); const server = fakeServer({ random: rand }); const people = await game(server, names(3), {});
  let done = null; const [a, b, c] = people, code = a.table.code; const first = server.docs.get("tables/" + code).game;
  (async () => { await quitTable(c.table); const k = "c" + c.session.seat; while (a.table.moves[k]?.kind !== "leave" || b.table.moves[k]?.kind !== "leave") await wait(100); const r = await Promise.all([a.table.rematch(), b.table.rematch()]); while (a.table.T.game === first || b.table.T.game !== a.table.T.game) await wait(100); a.play(); b.play(); done = r; })();
  await until(() => done && a.over && b.over && a.table.T.status === "over", 6 * HOUR, "rematch");
  assert.equal(done.filter(Boolean).length, 1); const T = server.docs.get("tables/" + code); assert.equal(T.seats.filter(s => s.uid).length, 2); assert.notEqual(T.game, first); sameEnd(server, [a, b]);
});

test("rematch: who left after the end but came back keeps the seat; the others are told the next game has begun", async () => {
  seed(6); const server = fakeServer({ random: rand }); const people = await game(server, names(3), {}), [a, b, c] = people, i = c.session.seat, first = a.table.T.game; let done = false;
  (async () => {
    await c.table.control(i, "leave"); while (a.table.moves["c" + i]?.kind !== "leave") await wait(100);
    await c.table.control(i, "back"); while (a.table.moves["c" + i]?.kind !== "back") await wait(100);
    await a.table.rematch(); while (b.table.T.game === first || c.table.T.game === first) await wait(100); await wait(3000); done = true;
  })();
  await until(() => done, HOUR, "rematch"); assert.equal(a.table.T.seats.filter(s => s.uid).length, 3); assert.equal(b.session.cur.game, first, "still at the end of the last one"); assert.equal(b.prompted?.kind, "next");
  people.forEach(p => { p.session.leave(); p.table.close(); });
});

test("many tables are made without sharing a code, and joining twice is one seat", async () => {
  seed(8); const server = fakeServer({ random: rand }); let done;
  Promise.all(names(20).map(u => { const p = new Person(server, u); return createTable(p.env, p.me()); })).then(async ts => { const p = new Person(server, "x"); await p.open(ts[0].code); await joinTable(p.table, p.me()); await joinTable(p.table, p.me()); await wait(1000); done = [ts, p]; });
  await until(() => done, HOUR, "tables"); assert.equal(new Set(done[0].map(t => t.code)).size, 20); assert.equal(done[1].table.players.length, 2);
});

test("what comes from the database is checked", async () => {
  assert.equal(cleanName("<img src=x onerror=alert(1)>  Bob\u202e"), "img src=x onerror=al"); assert.equal(cleanName({}), "A lord"); assert.equal(cleanName("  "), "A lord");
  for (const junk of [null, 5, "x", {}, { code: "ABCD" }, { code: "<b>x", status: "lobby" }]) assert.equal(cleanTable(junk), null);
  seed(9); const server = fakeServer({ random: rand }); const people = await game(server, names(2), {}); const T = plain(server.docs.get("tables/" + people[0].table.code));
  const old = plain(server.log.find(l => l.data?.G?.phase === "buy").data);
  const bad = f => { const c = plain(old); f(c); const r = cleanTable(c); return !r || r.broken; };
  assert.equal(bad(() => {}), false);
  assert.ok(bad(c => { c.G.players[0].hand = ["Nuke"]; })); assert.ok(bad(c => { c.G.players[1].h = "9"; })); assert.ok(bad(c => { c.G.players.pop(); })); assert.ok(bad(c => { c.G.decks = null; })); assert.ok(bad(c => { c.G.players[0].hand = ["__proto__"]; }));
  assert.equal(cleanTable({ ...T, v: ET.VERSION + 1 }).newer, true); assert.equal(cleanTable({ ...T, v: 1 }).old, true);
  // a move for another state, another seat's move, or one that breaks the rules doesn't count
  const g0 = cleanTable(plain(server.log.find(l => l.data?.G?.phase === "choose").data)); const uid = g0.seats[0].uid, m = { uid, game: g0.game, sid: g0.sid, kind: "play", play: { idxs: [0], picks: {} } };
  const { moveOf } = await import("../js/online.js"); assert.ok(moveOf(g0, { s0: m }, 0)); for (const x of [{ sid: "no" }, { uid: "u1" }, { game: "z" }, { play: { idxs: [0, 1, 2] } }, { play: { idxs: ["0"] } }, { play: null }]) assert.equal(moveOf(g0, { s0: { ...m, ...x } }, 0), null);
  assert.deepEqual(needed(g0), [0, 1]); const n = step(g0, { s0: m, s1: { ...m, uid: g0.seats[1].uid } }); assert.equal(n.rev, g0.rev + 1); assert.equal(n.from, g0.sid);
});

test("a bot that throws doesn't stop the game", async () => {
  seed(10); const server = fakeServer({ random: rand }), keep = { ...ET.hooks }, err = console.error; console.error = () => {};
  ET.hooks.play = () => { throw new Error("no idea"); }; ET.hooks.buy = () => "Nonsense";
  try { const people = await game(server, names(2), { size: 4 }); sameEnd(server, people); } finally { Object.assign(ET.hooks, keep); console.error = err; }
});

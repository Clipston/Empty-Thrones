// Tallies and deeds, checked against rounds resolved by the real engine.
import test from "node:test";
import assert from "node:assert/strict";
import ET from "../js/engine.js";
import { store } from "../js/store.js";
import { Session, LocalSession } from "../js/session.js";
import { DEEDS, load, record, watch, lastDeeds } from "../js/records.js";

const app = { toasts: [], toast(t) { this.toasts.push(t); }, audio: { play() {} } };
const wipe = () => { store.set("records", null); store.set("records-run", null); };
// lords: [{ hand, h, g, deck?, fac? }], plays: hand indexes per lord, per round
class Table extends Session {
  constructor(lords, o = {}) {
    super(o.mode || "quick"); this.cfg = { level: o.level || "knight" }; this.seat = o.seat ?? 0;
    this.metas = lords.map((l, i) => ({ name: "Lord " + i, bot: i > 0, you: i === 0, rosterId: l.id }));
    this.g = ET.newGame(this.metas.map(m => m.name), { seed: 5 });
    lords.forEach((l, i) => Object.assign(this.g.players[i], { hand: l.hand, h: l.h ?? 3, g: l.g ?? 3, fac: l.fac }));
  }
  async round(plays) {
    await this.emit("choose");
    ET.resolveCards(this.g, plays.map(idxs => ({ idxs, picks: {} })));
    await this.emit("reveal", { reveal: this.g.reveal });
    if (this.g.phase === "over") { await this.emit("over", { winner: this.g.winner }); return record(this, app).map(d => d.id); }
    ET.buyAll(this.g, () => null); ET.endRound(this.g); await this.emit("draw");
  }
}
const go = async (lords, plays, o) => { const s = new Table(lords, o); watch(s, app); return s.round(plays); };
const all = [0, 1, 2], wall = { hand: ["Shield"], h: 9 };

test("eighteen deeds, each with a name and a condition", () => { assert.equal(DEEDS.length, 18); assert.equal(new Set(DEEDS.map(d => d.id)).size, 18); for (const d of DEEDS) assert.ok(d.name && d.text); });

test("each Throne", async () => {
  wipe(); assert.deepEqual(await go([{ hand: ["Strike", "Battle Standard", "The Conqueror's Throne"] }, { hand: ["Gather"], h: 9 }], [all, [0]]), ["first", "iron"]);
  wipe(); assert.deepEqual(await go([{ hand: ["The Castle Throne"], h: 9 }, { hand: ["Gather"] }], [[0], [0]]), ["first", "stone"]);
  wipe(); assert.deepEqual(await go([{ hand: ["The Chest Throne"], g: 15 }, { hand: ["Gather"] }], [[0], [0]]), ["first", "gold"]);
  const r = load(); assert.equal(r.ways.gold, 1); assert.equal(r.history[0].way, "gold"); assert.equal(r.best.gold, 15); assert.deepEqual(r.leans.Chest, { played: 1, won: 1 });
});
test("last lord standing, one heart left, nothing bought", async () => {
  wipe(); assert.deepEqual(await go([{ hand: ["Strike"], h: 1 }, { hand: ["Gather"], h: 1 }], [[0], [0]]), ["first", "last", "thread", "bare"]);
  assert.deepEqual(load().leans.None, { played: 1, won: 1 });
  wipe(); assert.ok(!(await go([{ hand: ["Strike"], h: 2, fac: "Helmet" }, { hand: ["Gather"], h: 1 }], [[0], [0]])).includes("bare"), "a bought card that has left the game still counts as bought");
});
test("paired Hired Blades knock out three lords", async () => {
  wipe(); const three = [1, 2, 3].map(() => ({ hand: ["Gather"] }));
  const d = await go([{ hand: ["Hired Blades", "Hired Blades"] }, ...three], [[0, 1], [0], [0], [0]]);
  assert.ok(d.includes("blades") && d.includes("three")); assert.equal(load().kos, 3); assert.deepEqual(load().best.hit, { n: 10, card: "Hired Blades" });
});
test("one Hired Blades alone does nothing for the deed", async () => {
  wipe(); const s = new Table([{ hand: ["Hired Blades"] }, { hand: ["The Castle Throne"], h: 9 }]); watch(s, app); await s.round([[0], [0]]); assert.ok(!load().deeds.blades);
});
test("knockouts in different rounds add up, and only yours count", async () => {
  wipe(); const s = new Table([{ hand: ["Assassin", "Strike", "Strike"], g: 9, h: 9 }, { hand: ["Shield"], h: 1 }, { hand: ["Shield", "Gather"], h: 2 }, { hand: ["Shield", "Shield", "Gather"], h: 2 }]); watch(s, app);
  await s.round([[0], [0], [0], [0]]);
  const g = s.g; assert.equal(g.players[1].alive, false);
  g.players[0].hand = ["Strike"]; g.players[2].hand = ["Gather"]; g.players[3].hand = ["Gather"];
  const d = await s.round([[0], [], [0], [0]]);
  assert.ok(d.includes("three") && d.includes("assassin")); assert.equal(load().kos, 3);
});
test("three Strikes blocked in one round", async () => {
  wipe(); const r = { hand: ["Strike"], h: 9 };
  const d = await go([{ hand: ["The Chest Throne"], g: 15 }, r, r, r], [[0], [0], [0], [0]]); assert.ok(d.includes("shields"));
});
test("healed back from a last heart", async () => {
  wipe(); // Infirmary against an Assassin: one heart lost, two won back
  const s = new Table([{ hand: ["Infirmary"], h: 1 }, { hand: ["Assassin"], g: 9, h: 9 }]); watch(s, app); await s.round([[0], [0]]); assert.equal(s.g.players[0].h, 2);
  Object.assign(s.g.players[0], { hand: ["Gather"] }); Object.assign(s.g.players[1], { hand: ["Strike", "Strike"] });
  const d = await s.round([[0], [0, 1]]); assert.deepEqual(d, ["grave"], "kept though the game was lost"); assert.equal(load().history[0].result, "lost"); assert.equal(load().streak.now, 0);
});
test("20 gold; a full table; king level; the Regent", async () => {
  wipe(); const rest = [1, 2, 3, 4, 5].map(i => ({ hand: ["Gather"], id: i === 5 ? "regent" : "x" }));
  const d = await go([{ hand: ["The Chest Throne", "Toll Gate"], g: 17 }, ...rest], [[0, 1], [0], [0], [0], [0], [0]], { level: "king", mode: "campaign" });
  assert.deepEqual(d, ["first", "gold", "coffers", "six", "king", "campaign"]); assert.equal(load().games["campaign/king"].won, 1);
});
test("a shared win", async () => {
  wipe(); const d = await go([{ hand: ["Strike"], h: 1 }, { hand: ["Strike"], h: 1 }], [[0], [0]]);
  assert.ok(d.includes("share") && d.includes("first")); const r = load(); assert.equal(r.history[0].result, "shared"); assert.equal(r.ways.fell, 1); assert.equal(r.games["quick/knight"].shared, 1);
});
test("three wins in a row, once", async () => {
  wipe(); const win = () => go([{ hand: ["Strike"], h: 2 }, { hand: ["Gather"], h: 1 }], [[0], [0]]);
  await win(); assert.deepEqual(await win(), []); assert.deepEqual(await win(), ["streak"]); assert.deepEqual(await win(), []); assert.deepEqual(load().streak, { now: 4, best: 4 });
});
test("lastDeeds gives them once, with words for the results screen", async () => {
  wipe(); await go([{ hand: ["Strike"], h: 2 }, { hand: ["Gather"], h: 1 }], [[0], [0]]);
  const d = lastDeeds(); assert.ok(d.length && d[0].name && d[0].text); assert.deepEqual(lastDeeds(), []);
});
test("tutorial and watched games leave no trace; one device counts the game only", async () => {
  wipe(); const lords = () => [{ hand: ["Strike"] }, { hand: ["Gather"], h: 1 }];
  assert.deepEqual(await go(lords(), [[0], [0]], { mode: "tutorial" }), []); const s = new Table(lords(), { mode: "online", seat: -1 }); s.metas[0].you = false; await s.round([[0], [0]]); assert.deepEqual(load().history, []);
  assert.deepEqual(await go(lords(), [[0], [0]], { mode: "hotseat" }), []); const r = load();
  assert.equal(r.games.hotseat.played, 1); assert.equal(r.history[0].result, "played"); assert.deepEqual(r.history[0].by, ["Lord 0"]); assert.deepEqual(r.deeds, {}); assert.equal(r.streak.best, 0);
});
test("a game counts once, and without watch() too", async () => {
  wipe(); const s = new Table([{ hand: ["Hired Blades", "Hired Blades"] }, { hand: ["Gather"] }]); const d = await s.round([[0, 1], [0]]); assert.ok(d.includes("blades"));
  assert.deepEqual(record(s, app), []); assert.equal(load().games["quick/knight"].played, 1);
});
test("a resumed game keeps what was seen before the reload, and doesn't count a round twice", async () => {
  wipe(); const lords = () => [{ hand: ["Strike"], h: 9 }, { hand: ["Gather"], h: 1 }, { hand: ["Gather"], h: 9 }];
  const a = new Table(lords()); watch(a, app); await a.round([[0], [0], [0]]); await a.emit("choose");
  const saved = structuredClone(a.g);
  ET.resolveCards(a.g, [{ idxs: [0] }, {}, { idxs: [0] }]); await a.emit("reveal", { reveal: a.g.reveal });   // closed mid-reveal
  const b = new Table(lords()); b.g = saved; watch(b, app); b.g.players[0].hand = ["Strike"]; Object.assign(b.g.players[2], { hand: ["Gather"], h: 1 });
  await b.round([[0], [], [0]]); assert.equal(load().kos, 2);
});
test("broken or older saves read as empty, piece by piece", () => {
  for (const bad of [null, 7, "x", [], { games: 3, history: "no", deeds: [], best: null }, { v: 99, history: [null, { rivals: 1 }], leans: { Helmet: "a" }, streak: { now: "2", best: NaN } }]) {
    store.set("records", bad); const r = load(); assert.deepEqual(r.history, []); assert.equal(r.streak.best, 0); assert.deepEqual(r.leans.Helmet, { played: 0, won: 0 }); assert.deepEqual(r.deeds, {});
  }
  store.set("records", { kos: 4, deeds: { first: "2026-01-02", gone: "x" } }); assert.equal(load().kos, 4); assert.deepEqual(load().deeds, { first: "2026-01-02" });
});
test("history keeps the last 20", async () => { wipe(); for (let i = 0; i < 23; i++) await go([{ hand: ["Strike"] }, { hand: ["Gather"], h: 1 }], [[0], [0]]); assert.equal(load().history.length, 20); assert.equal(load().games["quick/knight"].played, 23); });
test("whole games played by the bots are recorded without error", async () => {
  wipe(); const err = console.error; let bad = 0; console.error = (...a) => { bad++; err(...a); };
  for (let k = 0; k < 25; k++) {
    const s = new LocalSession({ player: { name: "Me", crest: "stag" }, rivals: ["aldric", "osric", "morwen"].slice(0, 1 + k % 3), level: "knight", seed: k * 31 + 1 }); watch(s, app);
    s.on(e => { const p = e.g.players[0]; if (e.type === "choose") s.submitPlay(ET.botChoose(e.g, p)); if (e.type === "buy") s.submitBuy(ET.FACTIONS.find(f => e.g.decks[f].length)); if (e.type === "over") record(s, app); });
    await s.start();
  }
  console.error = err; assert.equal(bad, 0); const r = load(); assert.equal(r.games["quick/knight"].played, 25); assert.equal(Object.values(r.ways).reduce((a, b) => a + b, 0), r.games["quick/knight"].won);
});
const twice = () => { store.set("records-run-online", null); wipe(); };
test("a Throne whose goal is met by the blow that fells the last rival still counts", async () => {
  wipe(); const d = await go([{ hand: ["Strike", "Battle Standard", "The Conqueror's Throne"] }, { hand: ["Gather"], h: 2 }], [all, [0]]); assert.ok(d.includes("iron") && d.includes("last"));
  wipe(); assert.ok((await go([{ hand: ["The Chest Throne", "Hired Blades", "Hired Blades"], g: 17 }, { hand: ["Gather"], h: 2 }], [all, [0]])).includes("gold"));
  wipe(); assert.ok(!(await go([{ hand: ["Strike", "The Conqueror's Throne"] }, { hand: ["Gather"], h: 1 }], [[0, 1], [0]])).includes("iron"), "1 damage isn't 2");
  wipe(); assert.ok(!(await go([{ hand: ["The Chest Throne", "Hired Blades", "Hired Blades"], g: 16 }, { hand: ["Gather"], h: 2 }], [all, [0]])).includes("gold"), "14 gold isn't 15");
});
test("online: two games that end alike are both counted; the same end heard twice is not", async () => {
  twice(); const play = async id => { const s = new Table([{ hand: ["Strike"] }, { hand: ["Gather"], h: 1 }], { mode: "online" }); s.cur = { game: id }; watch(s, app); await s.round([[0], [0]]); };
  await play("a"); await play("b"); assert.equal(load().history.length, 2); await play("b"); assert.equal(load().history.length, 2);
});
test("online: a reload during the buying keeps that round; playing online leaves a waiting game's tallies alone", async () => {
  twice(); const waiting = { key: "a saved quick game", round: 4, run: { kos: [1, 2] } }; store.set("records-run", waiting);
  const lords = () => [{ hand: ["Strike"], g: 9 }, { hand: ["Gather"], h: 1 }, { hand: ["Shield"] }];
  const s = new Table(lords(), { mode: "online" }); watch(s, app); await s.emit("choose"); ET.resolveCards(s.g, [0, 0, 0].map(i => ({ idxs: [i], picks: {} }))); await s.emit("reveal", { reveal: s.g.reveal });
  const again = new Table(lords(), { mode: "online" }); again.g = structuredClone(s.g); watch(again, app); ET.buyAll(again.g, () => null); ET.endRound(again.g); await again.emit("draw");
  assert.equal(store.get("records-run-online").run.kos.length, 1); assert.deepEqual(store.get("records-run"), waiting);
});

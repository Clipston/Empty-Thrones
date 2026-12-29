// Whole games through the sessions: the order of events, saving, and who sees what in pass and play.
import test from "node:test";
import assert from "node:assert/strict";
import ET from "../js/engine.js";
import { LocalSession } from "../js/session.js";
import { HotseatSession, resume } from "../js/hotseat.js";
import { RIVALS } from "../js/roster.js";
import { lcg } from "./helpers.mjs";
const same = assert.deepEqual;

// a listener that plays for whoever is asked, and writes down what happened. The first legal plays, picked by its own random numbers.
function player(s, r, log = []) {
  s.on(e => {
    assert.equal(e.g, s.g, "every event carries g");
    log.push({ ...e, seat: e.type === "handoff" ? e.seat : s.seat, handoff: e.seat, round: s.g.round, phase: s.g.phase });
    const p = s.g.players[s.seat];
    if (e.type === "choose") {
      const sets = ET.legalSets(p);
      setImmediate(() => assert.ok(s.submitPlay({ idxs: sets.length ? sets[Math.floor(r() * sets.length)] : [], picks: {} })));   // after the handler, as a person would
    }
    if (e.type === "buy") {
      assert.ok(p.alive && p.g >= ET.BUY, "only asked if you can");
      const open = ET.FACTIONS.filter(f => s.g.decks[f].length); setImmediate(() => assert.ok(s.submitBuy(r() < 0.85 ? open[Math.floor(r() * open.length)] : null)));
    }
  });
  return log;
}
const local = (seed, n = 3) => new LocalSession({ player: { name: "Ada", crest: "stag" }, rivals: RIVALS.slice(0, n), level: "knight", seed });

test("LocalSession: whole games, every event in its place", async () => {
  let spectated = 0, over = 0;
  for (let seed = 1; seed <= 120; seed++) {
    const s = local(seed, 1 + seed % 5), log = player(s, lcg(seed)); await s.start(); over++;
    const line = log.map(e => e.type).join(" ");
    assert.match(line, /^start( (choose|spectate) reveal( buy)? bought draw)* (choose|spectate) reveal over$/);
    const ds = log.filter(e => e.type === "choose" || e.type === "spectate"); ds.forEach((e, i) => assert.equal(e.round, i + 1));
    for (const e of log) {
      if (e.type === "reveal") { assert.equal(e.before.phase, "choose"); assert.deepEqual(e.reveal.rows.map(r => r.h0), e.before.players.filter(p => p.alive).map(p => p.h)); }
      if (e.type === "bought") for (const b of e.log) assert.deepEqual([b.paid, e.before.decks[b.fac].includes(b.card)], [2, true]);
      if (e.type === "over") same(e.winner, s.g.winner);
      if (e.type === "spectate") spectated++;
    }
  }
  assert.ok(spectated > 0 && over === 120);
});
test("LocalSession: a saved game goes on exactly as it would have", async () => {
  for (let seed = 1; seed <= 25; seed++) {
    const s = local(seed); let saved = null, n = 0;
    s.on(e => { if (e.type === "choose" && ++n === 3) { saved = JSON.parse(JSON.stringify(s.serialize())); ET.reseed(seed); } if (e.type === "reveal") assert.equal(s.serialize(), null, "no saving in the middle of a round"); });
    const r1 = lcg(seed); let mark = 0; const log = player(s, () => { mark++; return r1(); });
    let atSave = 0; s.on(e => { if (e.type === "choose" && n === 3 && !atSave) atSave = mark + 1; });
    await s.start(); if (!saved) continue;
    const r2 = lcg(seed); for (let i = 1; i < atSave; i++) r2();   // the same choices from the same place
    const t = new LocalSession(saved.cfg, saved.g); ET.reseed(seed); const log2 = player(t, r2);
    assert.equal(t.g.round, 3); await t.start();
    same(t.g, s.g); same(t.metas, s.metas);
    same(log2.map(e => e.type).slice(1), log.map(e => e.type).slice(-log2.length + 1));
  }
});
test("LocalSession: leaving stops the game for good", async () => {
  const s = local(5); const seen = []; s.on(e => { seen.push(e.type); if (e.type === "reveal") s.leave(); if (e.type === "choose") setImmediate(() => s.submitPlay({ idxs: [2], picks: {} })); });
  await s.start(); same(seen, ["start", "choose", "reveal"]); assert.equal(s.submitPlay({ idxs: [0] }), false);
});
test("an answer that wasn't asked for is ignored", () => { const s = local(1); assert.equal(s.submitPlay({ idxs: [0] }), false); s.waitFor("play"); assert.equal(s.submitBuy("Helmet"), false); assert.equal(s.submitPlay({ idxs: [0] }), true); assert.equal(s.submitPlay({ idxs: [0] }), false); });

const seats = (people, bots) => [...Array.from({ length: people }, (_, i) => ({ human: true, name: "P" + i, crest: "stag" })), ...RIVALS.slice(0, bots).map((rosterId, i) => ({ human: false, rosterId, level: ["squire", "king"][i % 2] }))].sort((a, b) => (a.name || a.rosterId).length - (b.name || b.rosterId).length);

test("pass and play: whole games for 2 to 6 people, with and without computers", async () => {
  let spectated = 0, alone = 0;
  for (let seed = 1; seed <= 150; seed++) {
    const people = 2 + seed % 5, s = new HotseatSession({ lords: seats(people, seed % (7 - people)), seed }), r = lcg(seed), log = player(s, r); await s.start();
    assert.equal(log[0].type, "start"); assert.equal(log.at(-1).type, "over"); assert.equal(s.seat, -1);
    assert.match(log.map(e => e.type).filter(t => t !== "seat" && t !== "handoff").join(" "), /^start( (choose( choose)*|spectate) reveal( buy)* bought draw)* (choose( choose)*|spectate) reveal over$/);
    let g = null, cover = null;
    for (const e of log) {
      if (e.type === "start" || e.type === "draw") g = null;
      if (e.type === "handoff") cover = e.handoff;
      if (e.type === "spectate") { spectated++; assert.equal(e.seat, -1); }
      if (e.type === "choose" || e.type === "buy") { if (cover === null) alone++; else assert.equal(e.seat, cover, "the lord named on the cover gets the device"); cover = null; }
    }
  }
  assert.ok(spectated && alone, "some games outlast the people, some leave one person");
});
test("pass and play: a hand is only open to its own lord", async () => {
  for (let seed = 1; seed <= 60; seed++) {
    const s = new HotseatSession({ lords: seats(2 + seed % 3, seed % 3), seed }); player(s, lcg(seed));
    let asked = [];
    s.on(e => {
      const left = s.people();
      if (["reveal", "bought", "draw", "handoff", "start", "over"].includes(e.type) && (left.length !== 1 || e.type === "over") && !(e.type === "reveal" && e.before.players.filter(p => p.alive && p.human).length === 1)) assert.equal(s.seat, -1, e.type + " is seen by everyone");
      if (e.type === "handoff") assert.ok(left.length > 1, "no passing when one person is left");
      if (e.type === "choose") asked.push(s.seat);
      if (e.type === "reveal") { same(asked, e.before.players.filter(p => p.alive && p.human).map(p => p.id)); asked = []; }
      for (let i = 0; i < s.metas.length; i++) assert.equal(s.meta(i).you, i === s.seat);
    });
    await s.start();
  }
});
test("pass and play: a save from any person's turn starts that round over", async () => {
  for (let seed = 1; seed <= 20; seed++) {
    const s = new HotseatSession({ lords: seats(3, 1), seed }), saves = []; player(s, lcg(seed));
    s.on(e => { if (e.type === "choose") saves.push(JSON.parse(JSON.stringify(s.serialize()))); if (e.type === "buy" || e.type === "reveal") assert.equal(s.serialize(), null); });
    await s.start();
    same(saves[0], saves[1], "nobody's choice is in the save");
    const save = { mode: "hotseat", ...saves.at(-1) }; let t; resume({ play: x => { t = x; } }, save);
    same(t.g, save.g); assert.equal(t.seat, -1); assert.equal(t.mode, "hotseat"); player(t, lcg(seed)); await t.start(); assert.equal(t.g.phase, "over");
  }
});
test("pass and play: two people after the last card of a deck", async () => {
  const s = new HotseatSession({ lords: seats(2, 0), seed: 3 }); s.g.decks.Chest = ["War Loan"]; let got = null;
  s.on(e => {
    if (e.type === "choose") setImmediate(() => s.submitPlay({ idxs: [2], picks: {} }));
    if (e.type === "buy") setImmediate(() => s.submitBuy("Chest"));
    if (e.type === "bought") { got = e; s.leave(); }
  });
  await s.start();
  same(got.log.map(b => [b.id, b.card]), [[0, "War Loan"]]); same(got.missed, [{ id: 1, name: "P1", fac: "Chest" }]); same(s.g.players.map(p => p.g), [3, 5]);
});

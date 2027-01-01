// What the end of a game says everybody did, against the game itself.
import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ET from "../js/engine.js";
import { install, choosePlay, chooseBuy } from "../js/ai.js";
import { LocalSession } from "../js/session.js";
import { store } from "../js/store.js";
import { follow, meet, howWon } from "../js/tale.js";
install(ET);
beforeEach(() => { store.set("tale", null); store.set("tale-online", null); });
const eq = assert.equal, same = assert.deepEqual, NAMES = ["Ada", "Bram", "Cole", "Dara"], ai = { level: "knight", persona: "plain" };

// plays until the end, or until a round is about to be chosen; `see` hears every event after the tale did
function play(seed, { saved, until = Infinity, see } = {}) {
  const s = new LocalSession({ rivals: ["morwen", "aldric", "garrick"], level: "knight", seed, player: { name: "Ada", crest: "stag" } }, saved), tale = follow(s);
  return new Promise(res => {
    s.on(e => {
      see?.(e, s); const g = s.g, me = { ...g.players[0], ai };
      if (e.type === "choose" && g.round >= until) { const save = s.serialize(); s.leave(); return res({ s, tale, save }); }
      if (e.type === "choose") queueMicrotask(() => s.submitPlay(choosePlay(g, me))); if (e.type === "buy") queueMicrotask(() => s.submitBuy(chooseBuy(g, me)));
      if (e.type === "over") res({ s, tale });
    }); s.start();
  });
}
// the same sums, made the slow way
const count = () => ({ sum: [0, 1, 2, 3].map(() => ({ damage: 0, blocks: 0, earned: 0, bought: 0, out: 0 })), see(e) {
  if (e.type === "bought") for (const b of e.log) this.sum[b.id].bought++; if (e.type !== "reveal") return;
  for (const r of e.reveal.rows) { const paid = e.reveal.events.filter(x => x.type === "pay" && x.seat === r.id).reduce((a, x) => a + x.n, 0); this.sum[r.id].earned += r.g1 - r.g0 + paid; if (r.out) this.sum[r.id].out = e.reveal.round; }
  for (const x of e.reveal.events) { if (x.type === "hit") this.sum[x.from].damage += x.n; if (x.type === "block") this.sum[x.to].blocks++; }
} });
const plain = t => t.lords.map(({ by, ...l }) => l);
test("damage, blocks, gold, cards bought and who fell when are what happened", async () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const c = count(), { s, tale } = await play(seed, { see: e => c.see(e) });
    same(plain(tale), c.sum); eq(tale.rounds, s.g.round); for (const l of tale.lords) eq(l.out > 0, l.by.length > 0);
    eq(store.get("tale") ?? null, null, "a finished game leaves nothing behind");
  }
});
test("a game left and picked up again is told whole, and nothing twice", async () => {
  const c = count(), half = await play(7, { until: 3, see: e => c.see(e) }); meet(half.tale, 1, "The Chest Throne"); store.set("tale", { ...store.get("tale"), tale: half.tale });
  const { s, tale } = await play(7, { saved: half.save.g, see: e => c.see(e) }); same(plain(tale), c.sum); eq(tale.rounds, s.g.round); eq(meet(tale, 1, "The Chest Throne"), false, "a Throne stays met");
});
test("another game's tale, or a broken one, is not used", async () => {
  const half = await play(7, { until: 3 }), kept = store.get("tale");
  for (const bad of [null, 5, {}, { ...kept, key: "x" }, { ...kept, round: 99 }, { ...kept, tale: { lords: [1] } }]) { store.set("tale", bad); const s = new LocalSession({ rivals: ["morwen", "aldric", "garrick"], player: { name: "Ada" } }, half.save.g), t = follow(s); assert.ok(t.rounds <= 1, JSON.stringify(bad)); eq(t.lords.length, 4); }
  store.set("tale", { ...kept, tale: { ...kept.tale, lords: kept.tale.lords.map(() => ({ damage: "<b>", by: [77] })) } }); same(follow(new LocalSession({ rivals: ["morwen", "aldric", "garrick"], player: { name: "Ada" } }, half.save.g)).lords[0], { damage: 0, blocks: 0, earned: 0, bought: 0, out: 0, by: [] });
});
test("a Throne is new once for each lord", () => {
  const t = { met: [] }; same([[0, "A"], [0, "A"], [1, "A"], [0, "B"], [1, "A"]].map(x => meet(t, ...x)), [true, false, true, true, false]);
});
test("how the game was won, said to whoever is looking", () => {
  const n = i => NAMES[i], w = (ids, how, card) => ({ id: ids[0], ids, how, card, tie: ids.length > 1 });
  eq(howWon(w([0], "was the last lord standing"), 0, n), "You were the last lord standing."); eq(howWon(w([1], "was the last lord standing"), 0, n), "Bram was the last lord standing.");
  eq(howWon(w([0], "had 17 gold with The Chest Throne", "The Chest Throne"), 0, n), "You had 17 gold with The Chest Throne."); eq(howWon(w([1], "landed 3 Strikes with The Conqueror's Throne"), -1, n), "Bram landed 3 Strikes with The Conqueror’s Throne.");
  eq(howWon(w([0, 2], "x"), 0, n), "You and Cole won in the same round, with the same gold."); eq(howWon(w([1, 2], "x"), 0, n), "They both won in the same round, with the same gold."); eq(howWon(w([0, 1, 2], "x"), 0, n), "You all won in the same round, with the same gold.");
});
test("there is a smaller Throne sound, and it lies inside the recording", () => {
  const src = readFileSync(new URL("../js/audio.js", import.meta.url), "utf8"), at = k => JSON.parse(src.match(new RegExp(`\\b${k}: (\\[\\[.*?\\]\\])`))[1]);
  const full = at("throne"), soft = at("throneSoft"); assert.ok(soft.length >= 2); for (const [from, long] of soft) assert.ok(from > 0 && long < full[0][1]);
});

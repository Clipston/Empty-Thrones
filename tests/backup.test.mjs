// The private copy of a player's progress: js/backup.js with a pretend database, one fresh store per "device".
import { test } from "node:test";
import assert from "node:assert/strict";
import { createBackup } from "../js/backup.js";

let n = 0;
const device = async () => (await import("../js/store.js?" + ++n)).store;   // no localStorage here: memory only, as in a blocked frame
const sleep = ms => new Promise(r => setTimeout(r, ms));
function cloud({ deny = false, cached = false, fail = 0, slow = 0 } = {}) {
  const docs = new Map(), log = [];
  const doc = path => ({ async get() { await sleep(slow); const d = docs.get(path); return { exists: !!d, data: () => d, metadata: { fromCache: cached } }; },
    async set(d) { if (deny) throw { code: "invalid_argument" }; if (fail-- > 0) throw { code: "unavailable" }; log.push(path); docs.set(path, structuredClone(d)); } });
  const use = id => async name => name === "db" ? { doc } : { id: async () => id };
  return { docs, log, use };
}
const start = (store, c, id = "ada", more = {}) => createBackup(store, { use: c.use(id), wait: 5, again: 10, ...more });

test("progress comes back on a device that kept nothing, and only for that player", async () => {
  const c = cloud(), a = await device(), b = start(a, c); await b.ready;
  a.set("campaign", { won: { x: 1 } }); a.set("online-id", "secret"); await sleep(40);
  assert.deepEqual([...c.docs.keys()], ["data/users/ada/progress"]);
  assert.ok(!c.docs.get("data/users/ada/progress").json.includes("secret"));
  const again = await device(); assert.equal(await start(again, c).ready, true); assert.deepEqual(again.get("campaign"), { won: { x: 1 } });
  const other = await device(); assert.equal(await start(other, c, "bram").ready, false); assert.equal(other.get("campaign", null), null);
});
test("the newest copy wins, both ways", async () => {
  const c = cloud(), a = await device(), b = await device();
  const x = start(a, c); await x.ready; a.set("campaign", 1); await sleep(30);
  b.set("campaign", 2); await sleep(2);                       // later than the copy: keep, and send it up
  const y = start(b, c); assert.equal(await y.ready, false); assert.equal(b.get("campaign"), 2); await sleep(30);
  assert.equal(JSON.parse(c.docs.get("data/users/ada/progress").json).campaign, 2);
});
test("an erased or finished game stays gone", async () => {
  const c = cloud(), a = await device(); await start(a, c).ready; a.set("save", { g: 1 }); await sleep(20); a.set("save", null); await sleep(30);
  const b = await device(); await start(b, c).ready; assert.equal(b.get("save", null), null);
});
test("a game finished after the page was loaded again doesn't live on elsewhere", async () => {
  const c = cloud(), a = await device(), b = await device(); await start(a, c).ready; a.set("save", { g: 1 }); await sleep(40);
  await start(b, c).ready; assert.deepEqual(b.get("save"), { g: 1 });
  // the first device again after a reload: its game is over, so there is nothing kept under "save" at all
  const again = await device(); again.set("records", 2); await start(again, c).ready; await sleep(40);
  await start(b, c).ready; assert.equal(b.get("records"), 2); assert.equal(b.get("save", null), null);
});
test("a copy that arrives late doesn't touch the game being played", async () => {
  const c = cloud({ slow: 20 }); c.docs.set("data/users/ada/progress", { v: 1, at: Date.now(), json: JSON.stringify({ save: "old", campaign: 5 }) });
  const a = await device(), b = start(a, c, "ada", { busy: () => true }); a.set("save", "now"); await b.ready;
  assert.equal(a.get("save"), "now"); assert.equal(a.get("campaign"), 5); await sleep(50);
  assert.equal(JSON.parse(c.docs.get("data/users/ada/progress").json).save, "now");
});
test("no database, no identity, no right to write, an unsure read, a bad line", async () => {
  const a = await device(); assert.equal(await createBackup(a, { use: async () => null }).ready, false);
  const c = cloud(); assert.equal(await createBackup(await device(), { use: c.use(null) }).ready, false); assert.equal(c.log.length, 0);
  const d = cloud({ deny: true }), s = await device(); await start(s, d).ready; s.set("campaign", 1); await sleep(30); assert.equal(s.get("campaign"), 1);
  const u = cloud({ cached: true }), t = await device(); await start(t, u).ready; t.set("campaign", 1); await sleep(30); assert.equal(u.log.length, 0);
  const f = cloud({ fail: 2 }), r = await device(); await start(r, f).ready; r.set("campaign", 7); await sleep(80); assert.equal(f.log.length, 1);
});
test("quick changes make one write", async () => {
  const c = cloud(), a = await device(); await start(a, c, "ada", { wait: 20 }).ready; for (let i = 0; i < 50; i++) a.set("tips", { i }); await sleep(80); assert.equal(c.log.length, 1);
});

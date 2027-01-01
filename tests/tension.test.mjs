// The music climbs when it should, and never tells what only one lord may know.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { tension } from "../js/tension.js";
import { SAGAS } from "../js/campaign.js";

const lord = (o = {}) => ({ h: 3, g: 3, alive: true, hand: ["Strike", "Shield", "Gather"], deck: [], disc: [], ...o });
const at = (players, round = 1, opts) => tension({ players, round }, 0, opts);
const CALM = 0.06, STIR = 0.32, WAR = 0.58;      // where js/audio.js begins the short strings, has most of them, and has the brass and war drums well in

test("a fresh table is calm", () => { for (const n of [2, 3, 6]) assert.ok(at(Array.from({ length: n }, () => lord())) < CALM); });
test("your last heart brings the war drums, and a rival's danger doesn't feel like yours", () => {
  assert.ok(at([lord({ h: 1 }), lord(), lord()]) >= WAR); const two = at([lord({ h: 2 }), lord(), lord()]); assert.ok(two > CALM && two < WAR);
  assert.ok(at([lord(), lord({ h: 1 }), lord()]) < CALM, "one weak rival of two isn't a win yet");
});
test("close to a win: yours or theirs, by gold, by hearts, by the last rival's last heart", () => {
  const T = "The Chest Throne";
  assert.ok(at([lord({ g: 14, disc: [T] }), lord(), lord()]) >= WAR, "you, rich, with the Throne"); assert.ok(at([lord(), lord({ g: 14, disc: [T] }), lord()]) >= WAR, "a rival, rich, with the Throne");
  assert.ok(at([lord(), lord({ g: 14 }), lord()]) >= STIR, "a rich rival whose Throne nobody has seen"); assert.ok(at([lord(), lord({ h: 6, disc: ["The Castle Throne"] })]) >= WAR);
  assert.ok(at([lord(), lord({ h: 1 })]) >= STIR, "one blow from the end"); assert.ok(at([lord(), lord({ disc: ["The Conqueror's Throne"] })]) >= STIR);
});
test("it only climbs as things get worse, and stays within 0 and 1", () => {
  let was = -1; for (const g of [3, 6, 8, 10, 12, 14, 20]) { const x = at([lord(), lord({ g }), lord()]); assert.ok(x >= was); was = x; }
  was = 2; for (const h of [1, 2, 3]) { const x = at([lord({ h }), lord(), lord()]); assert.ok(x < was); was = x; }
  const worst = at([lord({ h: 1, g: 15, disc: ["The Chest Throne"] }), lord({ h: 9, g: 30, disc: ["The Castle Throne", "The Chest Throne"] }), lord({ h: 0, alive: false })], 40); assert.ok(worst > .9 && worst <= 1);
});
test("hidden cards stay hidden", () => {
  const T = "The Chest Throne"; const rich = { g: 13 };
  assert.equal(at([lord(), lord({ ...rich, hand: [T] })]), at([lord(), lord(rich)]), "a rival's hand isn't heard");
  assert.ok(at([lord({ ...rich, hand: [T] }), lord()]) > at([lord(rich), lord()]), "your own is"); assert.equal(at([lord({ ...rich, hand: [T] }), lord()], 1, { secret: false }), at([lord(rich), lord()], 1, { secret: false }), "but not where others listen");
});
test("the numbers on screen count, not the ones still to be shown; and a spectator has no hearts to fear", () => {
  const g = { round: 1, players: [lord({ h: 1 }), lord(), lord()] }; assert.ok(tension(g, 0, { shown: () => ({ h: 3, g: 3 }) }) < CALM); assert.ok(tension(g, -1) < STIR);
  assert.doesNotThrow(() => tension({ round: 9, players: [lord({ alive: false, h: 0 }), lord()] }, 0));
});
test("every hall and every map has music of its own, every recording is there, and a hall's three layers are equally long", () => {
  const src = readFileSync(new URL("../js/audio.js", import.meta.url), "utf8"), js = n => JSON.parse(src.match(new RegExp(`const ${n} = (\\{.*?\\});`, "s"))[1].replace(/([{,]\s*)(\w+):/g, '$1"$2":')), LOOP = js("LOOP"), SHEET = js("SHEET"), halls = (n, more) => [...src.match(new RegExp(`${n}: \\[(.*?)\\]`))[1].matchAll(/"(\w+)"/g)].map(m => m[1]).concat(more);
  const PLACES = { table: halls("table", Object.values(SHEET)), campaign: ["seat", "walk", "kitchen"] };
  for (const s of Object.values(SAGAS)) { assert.ok(PLACES.campaign.includes(s.id) || SHEET[s.id], s.id); for (const b of s.battles) assert.ok(PLACES.table.includes(b.mood), `${b.id}: ${b.mood}`); }
  const files = ["title", ...PLACES.campaign.map(p => `campaign-${p}`), ...PLACES.table.flatMap(p => ["calm", "stir", "storm"].map(k => `${p}-${k}`))]; assert.deepEqual(Object.keys(LOOP).sort(), files.toSorted());
  for (const p of PLACES.table) for (const k of ["stir", "storm"]) assert.deepEqual(LOOP[`${p}-${k}`], LOOP[`${p}-calm`], p);
  for (const n of [...files, "victory", "defeat", "sfx"]) assert.ok(existsSync(new URL(`../audio/${n}.mp3`, import.meta.url)), n);
  assert.deepEqual(readdirSync(new URL("../audio/", import.meta.url)).filter(f => !f.startsWith("sfx")).map(f => f.replace(".mp3", "")).sort(), [...files, "victory", "defeat"].sort(), "nothing is shipped that is never played");
});

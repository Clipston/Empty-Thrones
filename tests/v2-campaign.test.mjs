// The campaigns of the new versions: real lords, reachable goals, a road that always leads on, hearts carried through the kitchens, old saves, and something to say for everybody.
import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import ET from "../js/engine.js";
import { install } from "../js/ai.js";
import { LocalSession } from "../js/session.js";
import { store } from "../js/store.js";
import { LINES } from "../js/barks.js";
import { BATTLES, setup as classicSetup, title as classicTitle, progress as classicProgress } from "../js/campaign.js";
import { ROSTER, NEW } from "../v2/js/roster.js";
import { NEW_LINES } from "../v2/js/story.js";
import { SAGAS, NIGHT, TITLES, load, setup, isOpen, nextUp, earn, progress, title, drawMap, sealsWon } from "../v2/js/campaign.js";
install(ET);

const MOODS = ["iron", "stone", "gold", "regent", "table", "quiet"], all = Object.values(SAGAS).flatMap(s => s.battles);
beforeEach(() => { for (const k of ["campaign", "campaign.walk", "campaign.kitchen", "campaign.tab", "campaign.title"]) store.set(k, null); });
// a finished game, as the shell hands it over
const ended = (b, win, { h = 4, g = 5, round = 7, card = null } = {}) => ({ session: { g: { round, players: [{ id: 0, h: win ? h : 0, g, alive: win }, ...b.rivals.map((r, i) => ({ id: i + 1, h: win ? 0 : 2, g: 3, alive: !win }))], reveal: { rows: [], events: [] }, winner: { id: win ? 0 : 1, ids: [win ? 0 : 1], how: "", card, tie: false } } } });
const win = (saga, id, o) => earn(saga, id, ended(SAGAS[saga].by[id], true, o)), lose = (saga, id) => earn(saga, id, ended(SAGAS[saga].by[id], false));

test("every battle can be set up: real lords, a known hall, sensible hearts, 3 gold", () => {
  assert.equal(new Set(all.map(b => b.id)).size, all.length, "no two battles share an id");
  assert.deepEqual([SAGAS.seat, SAGAS.walk, SAGAS.kitchen].map(s => s.battles.length), [13, 12, 6]);
  for (const b of all) {
    assert.ok(b.rivals.length >= 1 && b.rivals.length <= 5 && new Set(b.rivals).size === b.rivals.length, b.id);
    for (const r of b.rivals) assert.ok(ROSTER[r], `${b.id}: ${r}`);
    assert.ok(MOODS.includes(b.mood), `${b.id}: ${b.mood}`);
    const s = setup(b, load(b.saga)); assert.ok(["squire", "knight", "king"].includes(s.level)); assert.equal(s.start.length, b.rivals.length + 1);
    for (const x of s.start) assert.ok(x.h >= 2 && x.h <= 9 && x.g === 3, b.id);
    new LocalSession({ rivals: b.rivals, level: s.level, start: s.start, player: { name: "Ada", crest: "stag" } });
  }
});
test("The Vacant Seat is the classic one", () => {
  for (const b of BATTLES) { const mine = SAGAS.seat.by[b.id]; assert.deepEqual([mine.name, mine.rivals, mine.goal, mine.tiers], [b.name, b.rivals, b.goal, b.tiers]); const s = setup(mine, load("seat")), c = classicSetup(b, 0); assert.deepEqual([s.level, s.start], [c.level, c.start]); }
});
test("the third seal of every battle can be won", () => {
  for (const b of all.filter(b => b.saga !== "kitchen" || b.last)) {
    const k = Object.keys(b.goal)[0]; assert.ok(["throne", "rounds", "hearts", "gold"].includes(k) && Object.keys(b.goal).length === 1, b.id);
    const at = { rounds: { round: b.goal.rounds }, hearts: { h: b.goal.hearts }, gold: { g: b.goal.gold }, throne: { card: "The Chest Throne" } }[k];
    assert.equal(sealsWon(b, ended(b, true, at).session.g) & 5, 5, b.id);
  }
});
test("the long walk: every place is reached, either way round a fork, and the road ends at the bench", () => {
  for (const pick of [0, 1]) {
    store.set("campaign.walk", null); let b = SAGAS.walk.by.ferry, steps = 0; const seen = [];
    while (b) {
      const p = load("walk"); assert.ok(isOpen(p, b), b.id); if (!b.last) assert.ok(!isOpen(p, SAGAS.walk.by.bench), "the bench waits");
      win("walk", b.id); seen.push(b.id); assert.ok(++steps < 20); const on = nextUp(load("walk"), b); assert.ok(on.length <= 2); b = on[Math.min(pick, on.length - 1)];
    }
    assert.equal(seen.at(-1), "bench"); assert.equal(seen.length, 10);
  }
  for (const b of SAGAS.walk.battles) for (const n of b.needs) assert.ok(SAGAS.walk.by[n]);
});
test("the halls open as they always did", () => {
  const p = () => load("seat"), S = SAGAS.seat.by;
  assert.deepEqual(["iron1", "iron2", "stone1", "gold1", "regent"].map(k => isOpen(p(), S[k])), [true, false, true, true, false]);
  win("seat", "iron1"); assert.ok(isOpen(p(), S.iron2)); assert.deepEqual(p().order, ["iron"]); assert.deepEqual(nextUp(p(), S.iron1).map(b => b.id), ["iron2"]);
  for (const r of ["iron", "stone", "gold"]) for (const n of [1, 2, 3, 4]) win("seat", r + n);
  assert.ok(isOpen(p(), S.regent)); assert.deepEqual(nextUp(p(), S.gold4).map(b => b.id), ["regent"]);
});
test("the kitchens: hearts go from table to table, and a fall begins the night again", () => {
  const S = SAGAS.kitchen, start = b => setup(b, load("kitchen")).start[0].h, [coal, cellar, scullery] = S.battles;
  assert.equal(start(coal), NIGHT.hearts);
  win("kitchen", "coal", { h: 2 }); assert.equal(start(cellar), 2 + NIGHT.more); assert.ok(isOpen(load("kitchen"), cellar) && !isOpen(load("kitchen"), coal));
  win("kitchen", "cellar", { h: 30 }); assert.equal(start(scullery), NIGHT.most, "a plate only holds so much");
  win("kitchen", "scullery", { h: 0 }); assert.equal(start(S.by.hearth), NIGHT.more, "won while falling together");
  lose("kitchen", "hearth"); assert.equal(load("kitchen").run, null); assert.equal(start(coal), NIGHT.hearts); assert.ok(isOpen(load("kitchen"), coal)); assert.equal(load("kitchen").losses.night, 1);
  const p = load("kitchen"); p.help.night = 2; store.set("campaign.kitchen", p); assert.equal(start(coal), NIGHT.hearts + 2); win("kitchen", "coal", { h: 3 }); assert.equal(start(cellar), 3 + NIGHT.more, "help is given once, at the door");
  for (const b of S.battles.slice(1)) win("kitchen", b.id); assert.equal(load("kitchen").run, null); assert.ok(load("kitchen").won.jam); assert.ok(TITLES.find(t => t.id === "jam").got());
});
test("old saves load, and the classic game can read what the new ones write", () => {
  store.set("campaign", { won: { iron1: 7, iron2: 1 }, order: ["iron"], losses: {}, help: {}, seen: { intro: 1 }, endings: {}, here: "iron2", title: null });
  assert.deepEqual(progress("seat"), { done: 2, total: 13 }); assert.equal(title(), classicTitle());
  win("seat", "iron3"); assert.deepEqual(classicProgress(), { done: 3, total: 13 });
  store.set("campaign.walk", { won: { ferry: 1 } }); assert.equal(load("walk").here, "ferry"); assert.deepEqual(progress("walk"), { done: 1, total: 12 });
  store.set("campaign.kitchen", {}); assert.equal(setup(SAGAS.kitchen.battles[0], load("kitchen")).start[0].h, NIGHT.hearts);
  const p = load("seat"); p.title = "goosed"; store.set("campaign", p); assert.ok(classicTitle(), "a title the classic game doesn't know"); assert.notEqual(title(), "Approved by Geese"); win("walk", "geese"); assert.equal(title(), "Approved by Geese");
});
test("everybody has something to say, and it fits", () => {
  for (const id in NEW) { assert.deepEqual(Object.keys(LINES[id]).sort(), Object.keys(LINES.morwen).sort(), id); for (const [o, l] of Object.entries(NEW_LINES[id])) { assert.ok(l.length >= 3 && new Set(l).size === l.length, id + " " + o); for (const x of l) assert.ok(x.length <= 50, x); } }
  const talks = [];
  for (const s of Object.values(SAGAS)) {
    talks.push(s.story.intro); for (const [v] of s.story.choice || []) talks.push(s.story[v]);
    for (const b of s.battles) {
      assert.ok(b.talk || b.before, b.id + " has no greeting"); assert.ok(b.rivals.includes(b.say[0]), b.id); assert.ok(b.after?.length >= 2, b.id); assert.ok(b.say[1].length <= 80 && b.after[1].length <= 110, b.id);
      talks.push(b.talk || b.before, ...(b.scene ? [b.scene] : []));
    }
  }
  for (const t of talks) { assert.ok(t.length >= 1 && t.length <= 8); for (const [who, line] of t) { assert.ok(who === null || who === "you" || ROSTER[who], who); assert.ok(line.length <= 180, line); } assert.ok(t.filter(l => !l[0]).length <= 1, "one line of telling at most: " + t[0][1]); }
});
test("the maps draw, tall and wide, and the titles are all different", () => {
  for (const s in SAGAS) for (const k of ["tall", "wide"]) { const svg = drawMap(s, k); assert.match(svg, /^<svg/); assert.doesNotMatch(svg, /NaN|undefined/, s + " " + k); }
  assert.equal(new Set(TITLES.map(t => t.text)).size, TITLES.length); assert.equal(new Set(TITLES.map(t => t.id)).size, TITLES.length);
});

// The campaigns of the new versions: real lords, reachable goals, a road that always leads on, hearts carried through the kitchens, old saves, and something to say for everybody.
import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import ET from "../js/engine.js";
import { install } from "../js/ai.js";
import { LocalSession } from "../js/session.js";
import { store } from "../js/store.js";
import { LINES } from "../js/barks.js";
import { BATTLES, setup as seatSetup } from "../js/seat.js";
import { ROSTER, LATER } from "../js/roster.js";
import { NEW_LINES } from "../js/story.js";
import { LATER_LINES } from "../js/barks-later.js";
import { SAGAS, CAMPAIGNS, NIGHT, TITLES, load, setup, isOpen, nextUp, earn, progress, title, drawMap, sealsWon, shown, complete, current, beaten } from "../js/campaign.js";
install(ET);

const MOODS = ["iron", "stone", "gold", "regent", "table", "quiet", "quay", "gallery", "snow", "fair", "below", "feast"], all = Object.values(SAGAS).flatMap(s => s.battles);
beforeEach(() => { for (const k of [...Object.values(SAGAS).map(s => s.key), "campaign.tab", "campaign.title", ...CAMPAIGNS.map(c => "campaign.at." + c)]) store.set(k, null); });
// a finished game, as the shell hands it over
const ended = (b, win, { h = 4, g = 5, round = 7, card = null } = {}) => ({ session: { g: { round, players: [{ id: 0, h: win ? h : 0, g, alive: win }, ...b.rivals.map((r, i) => ({ id: i + 1, h: win ? 0 : 2, g: 3, alive: !win }))], reveal: { rows: [], events: [] }, winner: { id: win ? 0 : 1, ids: [win ? 0 : 1], how: "", card, tie: false } } } });
const win = (saga, id, o) => earn(saga, id, ended(SAGAS[saga].by[id], true, o)), lose = (saga, id) => earn(saga, id, ended(SAGAS[saga].by[id], false));

test("every battle can be set up: real lords, a known hall, sensible hearts, 3 gold", () => {
  assert.equal(new Set(all.map(b => b.id)).size, all.length, "no two battles share an id");
  assert.deepEqual(Object.values(SAGAS).map(s => s.battles.length), [13, 12, 6, 10, 10, 10, 10, 7, 7]);
  for (const b of all) {
    assert.ok(b.rivals.length >= 1 && b.rivals.length <= 5 && new Set(b.rivals).size === b.rivals.length, b.id);
    for (const r of b.rivals) assert.ok(ROSTER[r], `${b.id}: ${r}`);
    assert.ok(MOODS.includes(b.mood), `${b.id}: ${b.mood}`);
    const s = setup(b, load(b.saga)); assert.ok(["squire", "knight", "king"].includes(s.level)); assert.equal(s.start.length, b.rivals.length + 1);
    for (const x of s.start) assert.ok(x.h >= 2 && x.h <= 9 && x.g === 3, b.id);
    new LocalSession({ rivals: b.rivals, level: s.level, start: s.start, player: { name: "Ada", crest: "stag" } });
  }
});
test("The Vacant Seat is played as js/seat.js sets it up", () => {
  for (const b of BATTLES) { const mine = SAGAS.seat.by[b.id]; assert.deepEqual([mine.name, mine.rivals, mine.goal, mine.tiers], [b.name, b.rivals, b.goal, b.tiers]); const s = setup(mine, load("seat")), c = seatSetup(b, 0); assert.deepEqual([s.level, s.start], [c.level, c.start]); }
});
test("the third seal of every battle can be won", () => {
  for (const b of all.filter(b => !SAGAS[b.saga].night || b.last)) {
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
// ---------- the later parts ----------
const all1 = () => { for (const b of SAGAS.seat.battles) win("seat", b.id); };
test("nobody hears of a later part until everything before it is won", () => {
  const names = of => shown(of).map(s => s.id);
  for (const of of CAMPAIGNS) assert.deepEqual(names(of), [of]);
  // the road can be walked to its end past a fork: the end alone isn't everything
  for (const b of SAGAS.walk.battles) if (b.id !== "geese") assert.equal(win("walk", b.id).opens, null, b.id);
  assert.ok(!complete("walk")); assert.deepEqual(names("walk"), ["walk"]);
  assert.equal(win("walk", "geese").opens, "walk2"); assert.ok(complete("walk")); assert.deepEqual(names("walk"), ["walk", "walk2"]);
  assert.equal(win("walk", "geese").opens, null, "it opens once"); assert.deepEqual([names("seat"), names("kitchen")], [["seat"], ["kitchen"]], "one campaign says nothing of another");
  for (const b of SAGAS.walk2.battles) { const o = win("walk2", b.id); assert.equal(o.opens, b.last ? "walk3" : null); }
  for (const b of SAGAS.walk3.battles) assert.equal(win("walk3", b.id).opens, null, "there is nothing after the third");
  for (const b of SAGAS.kitchen.battles) assert.equal(win("kitchen", b.id).opens, b.last ? "kitchen2" : null);
});
test("the map goes back to a part only if it is open, and the title knows when there is more", () => {
  store.set("campaign.tab", "seat3"); assert.equal(current(), "seat"); assert.ok(!progress().more);
  all1(); assert.ok(progress("seat").more); store.set("campaign.tab", "seat2"); assert.equal(current(), "seat2");
  store.set("campaign.seat2", { seen: { intro: 1 } }); assert.ok(!progress().more);
});
test("the later roads: every place is reached, either way round a fork, and only then does the last one end it", () => {
  for (const id of ["seat2", "seat3", "walk2", "walk3"]) for (const pick of [0, 1]) {
    const S = SAGAS[id], last = S.battles.at(-1); store.set(S.key, null); let b = S.battles[0], steps = 0; const seen = [];
    while (b) { const p = load(id); assert.ok(isOpen(p, b), b.id); if (!b.last) assert.ok(!isOpen(p, last), last.id + " waits"); win(id, b.id); seen.push(b.id); assert.ok(++steps < 20); const on = nextUp(load(id), b); b = on[Math.min(pick, on.length - 1)]; }
    assert.equal(seen.at(-1), last.id); assert.equal(seen.length, 8); assert.ok(!complete(id)); for (const x of S.battles) if (!seen.includes(x.id)) { assert.ok(isOpen(load(id), x)); win(id, x.id); } assert.ok(complete(id));
    for (const x of S.battles) for (const n of x.needs) assert.ok(S.by[n], n);
  }
});
test("the later nights carry hearts, each with its own plate", () => {
  for (const id of ["kitchen2", "kitchen3"]) {
    const S = SAGAS[id], [a, b] = S.battles, start = x => setup(x, load(id)).start[0].h; assert.equal(start(a), S.night.hearts);
    win(id, a.id, { h: 2 }); assert.equal(start(b), 2 + S.night.more); lose(id, b.id); assert.equal(load(id).run, null); assert.equal(start(a), S.night.hearts); assert.equal(load("kitchen").losses.night, undefined, "a fall here is no fall upstairs");
  }
});
test("all twelve later lords are met, and only the beaten ones can be asked to a quick game", () => {
  const met = new Set(all.flatMap(b => b.rivals)); for (const id of LATER) assert.ok(met.has(id), id); for (const id in ROSTER) assert.ok(met.has(id), id);
  for (const s of ["seat", "walk", "kitchen"]) for (const b of SAGAS[s].battles) for (const r of b.rivals) assert.ok(!LATER.includes(r), "no spoilers in the first parts");
  all1(); for (const b of SAGAS.walk.battles) win("walk", b.id); assert.deepEqual(beaten(), []); win("seat2", "tree"); assert.deepEqual(beaten(), ["florian"]); win("walk2", "gate"); assert.deepEqual(beaten(), ["florian", "pell", "hild"]);
});
test("one campaign's blank save is not another's", () => {
  const p = load("seat"); p.seen.intro = 1; p.won.iron1 = 1; assert.deepEqual([load("walk").seen, load("seat").won], [{}, {}]);
});
test("old saves load", () => {
  store.set("campaign", { won: { iron1: 7, iron2: 1 }, order: ["iron"], losses: {}, help: {}, seen: { intro: 1 }, endings: {}, here: "iron2", title: null });
  assert.deepEqual(progress("seat"), { done: 2, total: 13, more: false }); const before = title();
  win("seat", "iron3"); assert.deepEqual(progress("seat"), { done: 3, total: 13, more: false });
  store.set("campaign.walk", { won: { ferry: 1 } }); assert.equal(load("walk").here, "ferry"); assert.deepEqual(progress("walk"), { done: 1, total: 12, more: false });
  store.set("campaign.kitchen", {}); assert.equal(setup(SAGAS.kitchen.battles[0], load("kitchen")).start[0].h, NIGHT.hearts);
  const p = load("seat"); p.title = "goosed"; store.set("campaign", p); assert.equal(title(), before, "a title that isn't earned yet isn't worn"); win("walk", "geese"); assert.equal(title(), "Approved by Geese");
});
test("saves from before there were later parts: whoever had done everything finds the second part open at once", () => {
  for (const id of CAMPAIGNS) { const S = SAGAS[id]; store.set(S.key, { won: Object.fromEntries(S.battles.map(b => [b.id, 1])), order: [], losses: {}, help: {}, seen: { intro: 1 }, endings: {}, title: null, here: S.battles.at(-1).id }); assert.deepEqual(shown(id).map(s => s.id), [id, id + 2]); }
  assert.ok(progress().more);
});
test("a damaged save reads as not begun where it is broken, and can be played on", () => {
  const odd = [5, "x", [1], { won: 5 }, { won: [] }, { won: null, order: null }, { order: {} }, { losses: 3, help: "a", seen: 1, endings: "q" }, { run: 5 }, { run: { at: 99, h: 3 } }, { run: { at: -1, h: 3 } }, { run: { at: "1", h: 3 } }, { run: { at: 1 } }, { run: { at: 1, h: 500 } }, { help: { night: "x", iron1: -9, ferry: 1.5, step: -9 } }, { here: "nowhere" }, { here: null }];
  for (const s of Object.values(SAGAS)) for (const o of odd) for (const won of [true, false]) {
    store.set(s.key, o); const p = load(s.id), b = s.battles.find(b => isOpen(p, b)), why = s.id + " " + JSON.stringify(o); assert.ok(b, why); assert.ok(s.by[p.here], why);
    const h = setup(b, p).start[0].h; assert.ok(h >= 1 && h <= 9 + 3, why + " " + h); title(); progress(s.id); won ? win(s.id, b.id) : lose(s.id, b.id);
    const q = JSON.parse(JSON.stringify(load(s.id))); assert.equal(!!q.won[b.id], won, why); store.set(s.key, null);
  }
});
test("a part that came back without the one before it stays silent: no title, no seals, nobody on the bench", () => {
  store.set("campaign", { won: { iron1: 1 }, order: ["iron"] }); store.set("campaign.seat2", { won: { step: 7, tickets: 7, tree: 7 }, seen: { intro: 1 } }); store.set("campaign.title", "queued");
  assert.deepEqual(beaten(), []); assert.equal(title(), "Newly Heard Of"); all1(); assert.deepEqual(beaten(), ["florian"]);
});
test("everybody has something to say, and it fits", () => {
  const spoken = { ...NEW_LINES, ...LATER_LINES }; assert.deepEqual(Object.keys(LATER_LINES).sort(), LATER.toSorted());
  for (const id in spoken) { assert.deepEqual(Object.keys(LINES[id]).sort(), Object.keys(LINES.morwen).sort(), id); for (const [o, l] of Object.entries(spoken[id])) { assert.ok(l.length >= 3 && new Set(l).size === l.length, id + " " + o); for (const x of l) assert.ok(x.length <= 50, x); } }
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

// The campaign, "The Vacant Seat": a map of three halls, thirteen battles, three keys and an empty chair.
// Battles differ only in who sits at the table, how well they play, and starting hearts and gold. The rules never change.
import { store, settings } from "./store.js";
import { ROSTER } from "./roster.js";
import { LocalSession } from "./session.js";

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const el = html => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const HELP_MAX = 3, HELP_AFTER = 2;   // after two losses at one battle, up to 3 extra hearts are offered

// ---------- the road ----------
export const REGIONS = {
  iron:  { id: "iron",  name: "The Foundry-Keep",   fac: "Helmet",  key: "helmet key",  boss: "corvane" },
  stone: { id: "stone", name: "The Cloister",       fac: "Castle", key: "castle key", boss: "thessaly" },
  gold:  { id: "gold",  name: "The Counting-House", fac: "Chest",  key: "chest key",  boss: "midas" },
};
// tiers: how the battle is set up when its hall is the first, second or third you take on. Tuned with tools/campaign-odds.mjs.
//   level · you: your starting hearts and gold · them: each rival's, or one pair for all
const T = (level, you, them) => ({ level, you, them });
export const BATTLES = [
  { id: "iron1", region: "iron", name: "Quarrel Bridge", rivals: ["garrick"], goal: { rounds: 9 },
    story: "Sir Garrick holds the bridge below the foundry. Nobody asked him to. He has been hoping for company.",
    after: "Garrick lets you cross, then walks with you a while, still arguing.",
    tiers: [T("squire", [3, 3], [3, 3]), T("knight", [3, 3], [3, 3]), T("king", [5, 3], [3, 3])] },
  { id: "iron2", region: "iron", name: "The Slag Market", rivals: ["aldric", "garrick"], goal: { throne: true },
    story: "Lord Aldric sells hinges here on market days. Garrick has followed you up the road and would like a second opinion.",
    after: "Aldric gives you a hinge. He says you'll know when you need it.",
    tiers: [T("squire", [3, 3], [3, 3]), T("knight", [4, 3], [3, 3]), T("knight", [3, 3], [3, 3])] },
  { id: "iron3", region: "iron", name: "The Proving Yard", rivals: ["aldric", "garrick", "elspeth"], goal: { rounds: 10 },
    story: "Everyone who wants to see the Warlord goes through the yard first. Dame Elspeth is here to keep a promise. The other two are here because it is loud.",
    after: "You hold up the hinge at the yard gate. It isn't for that, says Aldric.",
    tiers: [T("squire", [4, 3], [3, 3]), T("knight", [5, 3], [3, 3]), T("knight", [4, 3], [3, 3])] },
  { id: "iron4", region: "iron", boss: true, name: "The Barred Door", rivals: ["corvane"], goal: { rounds: 12 },
    story: "Four kings told Warlord Corvane to kneel. Corvane has the same chair still, and they do not. The helmet key hangs on a nail behind it.",
    after: "The helmet key is yours.",
    before: [["corvane", "You're standing. Good. Most come in here already bent."], ["you", "I've come for the key."], ["corvane", "Then tell the key. I only sit in front of it."], ["you", "I've come for the key, please."], ["corvane", "Hm. Manners. Sit down, then.", "smug"]],
    scene: [["corvane", "Eleven years that door was barred. Do you know what was on the other side? Nobody.", "hurt"], ["corvane", "Take the key. When you get to the empty chair, look at the arms. The left one is worn."], [null, "You take the helmet key off its nail. Corvane does not get up to see you out. You choose to call that respect."]],
    tiers: [T("knight", [4, 3], [5, 3]), T("knight", [3, 3], [5, 3]), T("king", [5, 3], [4, 3])] },

  { id: "stone1", region: "stone", name: "The Guest Door", rivals: ["elspeth"], goal: { hearts: 5 },
    story: "Dame Elspeth has promised the Abbess that nobody gets in without a game. She is sorry about the wait, and about what comes next.",
    after: "Elspeth writes your name in the guest book, neatly, under the last one who won. The ink on that one has gone brown.",
    tiers: [T("squire", [3, 3], [3, 3]), T("knight", [3, 3], [3, 3]), T("king", [5, 3], [3, 3])] },
  { id: "stone2", region: "stone", name: "The Quiet Table", rivals: ["morwen", "elspeth"], goal: { throne: true },
    story: "Supper here is taken without talking. Lady Morwen has found that a silent table is an excellent place to win things.",
    after: "Nobody says well played. Morwen passes you the salt, which seems to be the same thing.",
    tiers: [T("squire", [3, 3], [3, 3]), T("knight", [5, 3], [3, 3]), T("knight", [4, 3], [3, 3])] },
  { id: "stone3", region: "stone", name: "The Bell Loft", rivals: ["morwen", "elspeth", "aldric", "isolde"], goal: { rounds: 10 },
    story: "The big bell cracked in the spring. Aldric has come to mend it, Isolde to price it, and the others to keep those two apart.",
    after: "Aldric strikes the bell once. It is still cracked, but the Abbess now knows you are coming up.",
    tiers: [T("squire", [5, 3], [3, 3]), T("knight", [7, 3], [3, 3]), T("knight", [6, 3], [3, 3])] },
  { id: "stone4", region: "stone", boss: true, name: "The Third Step", rivals: ["thessaly", "morwen", "elspeth"], goal: { throne: true },
    story: "Abbess Thessaly has outlived four kings and the man who carved the stairs. Two of her guests are sitting in. Both know where the draught comes from.",
    after: "The castle key is yours.",
    before: [["thessaly", "Mind the third step. Everyone does, once."], ["you", "Abbess. You have a key I need."], ["thessaly", "I have a great many keys. It is mostly the doors that have gone."], ["thessaly", "I buried four monarchs from that chair. They never sent me the last one."], ["you", "The last one went for a walk."], ["thessaly", "So I heard. Eleven years is a long walk. Shall we?", "smug"]],
    scene: [["thessaly", "You were patient. It doesn't suit you yet, but it will.", "hurt"], ["thessaly", "Here is the key. If you meet my missing one, say the grave is paid for and there's no hurry."], [null, "The castle key is as long as your hand and colder than the stairs. On the way down you remember the third step. Nearly."]],
    tiers: [T("knight", [7, 3], [[4, 3], [3, 3], [3, 3]]), T("knight", [5, 3], [[5, 3], [3, 3], [3, 3]]), T("king", [7, 3], [[4, 3], [3, 3], [3, 3]])] },

  { id: "gold1", region: "gold", name: "The Weighing Quay", rivals: ["osric"], goal: { gold: 6 },
    story: "Baron Osric weighs everything that comes ashore, visitors included. He finds you a little light, and offers a game to make up the difference.",
    after: "Osric stamps your hand. The ink, he mentions, is one gold. He lets it go, and looks unwell about it.",
    tiers: [T("squire", [5, 3], [3, 3]), T("knight", [6, 3], [3, 3]), T("king", [5, 3], [3, 3])] },
  { id: "gold2", region: "gold", name: "The Second Ledger", rivals: ["isolde", "osric"], goal: { throne: true },
    story: "Lady Isolde keeps one ledger for the Magnate and a second for herself. They are a cup of wine apart, and Osric is holding the cup.",
    after: "Isolde enters you in the second ledger. It is the one she believes.",
    tiers: [T("squire", [4, 3], [3, 3]), T("knight", [6, 3], [3, 3]), T("knight", [4, 3], [3, 3])] },
  { id: "gold3", region: "gold", name: "The Candle Auction", rivals: ["osric", "isolde", "morwen", "garrick", "aldric"], goal: { rounds: 9 },
    story: "Bids are taken until the candle goes out. Today's lot is an introduction to Magnate Vael, and five others want it.",
    after: "The candle goes out on your bid. Garrick has it lit again, so that he can see whom he is arguing with.",
    tiers: [T("squire", [5, 3], [3, 3]), T("knight", [7, 3], [3, 3]), T("knight", [6, 3], [3, 3])] },
  { id: "gold4", region: "gold", boss: true, name: "The Gilded Office", rivals: ["midas", "isolde"], goal: { gold: 7 },
    story: "Magnate Vael bought the sea, and has been short of things to want ever since. Isolde will take the minutes, and any chance she sees.",
    after: "The chest key is yours.",
    before: [["midas", "You came up the public stair. How brave. What are you selling?"], ["you", "Nothing. I want the key."], ["midas", "Wanting. I remember that. It was before the sea."], ["you", "Then you won't miss one key."], ["midas", "I'd miss it terribly. It's the only thing here nobody has made an offer on. Sit. Make one.", "smug"]],
    scene: [["midas", "Beaten. I haven't got one of those. What do I owe you?", "hurt"], ["midas", "The key, then. And some advice, free, which hurts. The palace still orders the monarch's plum jam. Six jars a month."], ["midas", "Somebody is eating it."], [null, "The chest key is light. It is only plated. Vael asks you not to spread that about."]],
    tiers: [T("knight", [6, 3], [[3, 3], [3, 3]]), T("knight", [5, 3], [[3, 3], [3, 3]]), T("king", [7, 3], [[3, 3], [3, 3]])] },

  { id: "regent", region: "regent", boss: true, name: "The Vacant Seat", rivals: ["regent", "corvane", "thessaly", "midas"], goal: { throne: true },
    story: "Three keys, three locks, one door. The Regent has set out five chairs and pointed to yours. The keepers have come to see what their keys were for, and everyone you met on the road has sent you a little something for the table.",
    after: "The great hall is very quiet.",
    before: [[null, "The locks open in the order you won them. Inside, somebody has swept the floor."], ["regent", "You'll forgive the dust sheets. The monarch is away. I keep the seat. It is a temporary arrangement."], ["you", "It has been eleven years."], ["regent", "Temporary is a generous word.", "smug"], ["corvane", "The left arm of that chair is worn. Ask who wears it."], ["regent", "After the game, I think."]],
    scene: [["regent", "Well. Then the arrangement is over.", "hurt"], [null, "The Regent unties the mask and lays it on the table, face up. The face behind it is older than the one on the coins. It is the one on the coins."], ["monarch", "I did go for a walk. When I came back, everyone was being so careful of the chair that I thought I would watch."], ["you", "You kept it empty yourself."], ["monarch", "I sat in it at night. The left arm wobbles. I never knew whom to tell."], ["monarch", "It's yours now, if you want it. You needn't. I'm told that was always allowed."]],
    tiers: [T("king", [8, 3], [3, 3])] },
];
const byId = Object.fromEntries(BATTLES.map(b => [b.id, b]));
const regionBattles = r => BATTLES.filter(b => b.region === r);
const INTRO = [
  [null, "The old monarch went out one evening in autumn and did not come back. That was eleven years ago."],
  [null, "The great hall has been shut since. A Regent in a white mask minds the door, and says the arrangement is temporary."],
  [null, "There are three locks on that door. The keys are kept in three halls, by three lords who like things as they are."],
  [null, "You have packed your cards and a clean shirt. Take the halls in any order you please."],
];
const ENDINGS = {
  sit: { title: "You sit", lines: ["You mend the left arm first, with Aldric's hinge. Then you sit. The chair is colder than it looks, and it faces the door.", "By noon there is a queue. Osric wants a licence. Garrick wants an argument. Elspeth wants to know what you have promised, so that she can write it down.", "The old monarch leaves through the kitchen with a jar of plum jam, and is not careful to be quiet about it. The seat is taken."] },
  leave: { title: "You leave it empty", lines: ["You mend the left arm with Aldric's hinge, because somebody should. Then you turn the chair to face the window, and leave it there.", "The doors stay open. People come in out of the rain, look at the chair, and after a while begin to talk to each other instead.", "Thessaly has one grave to spare. The old monarch takes up walking again. The seat is vacant, and for the first time nobody is keeping it."] },
};
// titles: something to wear after your name. They do nothing else
export const TITLES = [
  { id: "uninvited", text: "the Uninvited", how: "You set out.", got: () => true },
  { id: "heardof", text: "Newly Heard Of", how: "Win a battle.", got: p => won(p) >= 1 },
  { id: "upright", text: "Who Also Never Knelt", how: "Beat Warlord Corvane.", got: p => !!p.won.iron4 },
  { id: "step", text: "Friend of the Third Step", how: "Beat Abbess Thessaly.", got: p => !!p.won.stone4 },
  { id: "paid", text: "Paid in Full", how: "Beat Magnate Vael.", got: p => !!p.won.gold4 },
  { id: "keys", text: "Keybearer", how: "Hold all three keys.", got: p => keys(p).length === 3 },
  { id: "monarch", text: "Monarch, Provisionally", how: "Win the throne and sit.", got: p => !!p.endings.sit },
  { id: "leaver", text: "Last to Leave the Hall", how: "Win the throne and leave it empty.", got: p => !!p.endings.leave },
  { id: "sealed", text: "Signed and Sealed", how: `Collect all ${BATTLES.length * 3} seals.`, got: p => seals(p) === BATTLES.length * 3 },
];

// ---------- progress ----------
// won: { id: seal bits } (1 won · 2 with 3+ hearts · 4 the battle's own goal) · order: halls in the order you took them on
const load = () => ({ won: {}, order: [], losses: {}, help: {}, seen: {}, endings: {}, here: "regent", title: null, ...store.get("campaign", {}) });
const save = p => store.set("campaign", p);
const won = p => Object.keys(p.won).filter(id => byId[id]).length;
const bits = n => (n & 1) + (n >> 1 & 1) + (n >> 2 & 1);
const seals = p => Object.values(p.won).reduce((t, n) => t + bits(n), 0);
const keys = p => Object.keys(REGIONS).filter(r => p.won[r + "4"]);
export const progress = () => ({ done: won(load()), total: BATTLES.length });
// the title the player wears, for any part that wants to show it
export const title = (p = load()) => { const t = TITLES.find(t => t.id === p.title && t.got(p)) || TITLES.filter(t => t.got(p) && t.id !== "sealed").pop(); return t.text; };
const tierOf = (p, b) => { if (b.region === "regent") return 0; const i = p.order.indexOf(b.region); return i >= 0 ? i : Math.min(2, p.order.length); };
const isOpen = (p, b) => b.region === "regent" ? keys(p).length === 3 : b.id.endsWith("1") || !!p.won[b.id] || !!p.won[b.region + (+b.id.at(-1) - 1)];
const setup = (b, tier, help = 0) => {
  const t = b.tiers[tier], pair = i => Array.isArray(t.them[0]) ? t.them[i] : t.them;
  return { level: t.level, start: [{ h: t.you[0] + help, g: t.you[1] }, ...b.rivals.map((_, i) => ({ h: pair(i)[0], g: pair(i)[1] }))] };
};
export { setup };
const LEVELS = { squire: "squires (easy)", knight: "knights (normal)", king: "kings (hard)" };
const plural = (n, w) => `${n} ${w}${n === 1 || w === "gold" ? "" : "s"}`;
const listed = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a.at(-1);
const shortName = id => ROSTER[id].name.split(" ").pop();
// "Corvane starts with 5 hearts": every seat that differs from 3 hearts and 3 gold, in plain words
function handicaps(b, start, help) {
  const say = s => listed([...(s.h !== 3 ? [plural(s.h, "heart")] : []), ...(s.g !== 3 ? [plural(s.g, "gold")] : [])]);
  const out = [], me = say(start[0]);
  if (me) out.push(`You start with ${me}${help ? `, ${help} of the hearts as help` : ""}.`);
  const groups = new Map();
  start.slice(1).forEach((s, i) => { const t = say(s); if (t) groups.set(t, [...(groups.get(t) || []), i]); });
  for (const [t, who] of groups) {
    const all = who.length === b.rivals.length && who.length > 1;
    out.push(all ? `Each rival starts with ${t}.` : `${listed(who.map(i => shortName(b.rivals[i])))} ${who.length > 1 ? "start" : "starts"} with ${t}${who.length > 1 ? " each" : ""}.`);
  }
  const std = "3 hearts and 3 gold";
  out.push(!out.length ? `Everyone starts with the usual ${std}.` : groups.size && me && listedAll(start) ? "The usual is 3 hearts and 3 gold." : !groups.size ? `${b.rivals.length > 1 ? "Your rivals start" : shortName(b.rivals[0]) + " starts"} with the usual ${std}.` : me ? `The rest is the usual: ${std}.` : `You start with the usual ${std}.`);
  return out;
}
const listedAll = start => start.every(s => s.h !== 3 && s.g !== 3);
const goalText = b => b.goal.throne ? "Win with a Throne" : b.goal.rounds ? `Win by round ${b.goal.rounds}` : b.goal.hearts ? `Win with ${b.goal.hearts} or more hearts` : `Win with ${b.goal.gold} or more gold`;
const goalMark = b => b.goal.throne ? "throne" : b.goal.rounds ? "glass" : b.goal.hearts ? "hearts" : "coin";
export function sealsFor(b, g) {   // what a finished, won game earns
  const me = g.players[0], w = g.winner; let n = 1;
  if (me.h >= 3) n |= 2;
  const q = b.goal, mine = g.reveal?.rows?.find(r => r.id === 0)?.cards || [], dealt = {};
  for (const e of g.reveal?.events || []) if (e.type === "hit" && e.from === 0) dealt[e.to] = (dealt[e.to] || 0) + e.n;
  // the last rival can fall to the very blow that meets a Throne's goal: the winner then names no card
  const throne = !!w.card || me.alive && (mine.includes("The Conqueror's Throne") && Object.values(dealt).some(n => n >= 2) || mine.includes("The Chest Throne") && me.g >= 15);
  if (q.throne ? throne : q.rounds ? g.round <= q.rounds : q.hearts ? me.h >= q.hearts : me.g >= q.gold) n |= 4;
  return n;
}

// ---------- playing a battle ----------
const inst = app => app.parts?.portraits || {};
const face = (app, who, mood = "calm") => {
  if (who === "monarch") return COIN;
  if (who === "you") return inst(app).crest?.(app.settings.get("crest")) || BLANK;
  return inst(app).portrait?.(who, { mood }) || `<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="96" fill="#3b2c22"/><text x="100" y="134" text-anchor="middle" font-size="96" fill="#c9a24b" font-family="serif">${esc(shortName(who)[0])}</text></svg>`;
};
function fight(app, id) {
  const p = load(), b = byId[id], tier = tierOf(p, b), help = Math.min(HELP_MAX, p.help[id] || 0), { level, start } = setup(b, tier, help);
  p.here = id; save(p);
  const r = app.startLocal({ mode: "campaign", rivals: b.rivals, level, start, battle: { id, name: b.name, mood: b.region, tier, help } }, { onOver: x => earn(id, x), onEnd: x => ended(app, id, x) });
  if (app.session?.metas?.[0]) app.session.metas[0].epithet = title(p);
  return r;
}
export function resume(app, saved) {
  const s = new LocalSession(saved.cfg, saved.g), id = saved.cfg.battle?.id;
  s.metas[0].epithet = title();
  return app.play(s, { onOver: x => byId[id] && earn(id, x), onEnd: x => byId[id] ? ended(app, id, x) : app.go("campaign") });
}
// a battle is over: keep what it earned at once, so leaving or closing the page before "Continue" loses nothing; then show it on the map
const outcomes = new WeakMap();
const ended = (app, id, r) => app.go("campaign", { outcome: outcomes.get(r.session) || earn(id, r) });
function earn(id, r) {
  const b = byId[id], p = load(), g = r.session.g, w = r.winner || g.winner;
  const win = r.won ?? !!w?.ids?.includes(0), before = p.won[id] || 0, out = { id, win, tie: !!w?.tie, winner: w, names: g.players.map(x => x.name), before, earned: 0 };
  const had = TITLES.filter(t => t.got(p)).map(t => t.id);
  if (win) {
    if (b.region !== "regent" && !p.order.includes(b.region)) p.order.push(b.region);
    out.earned = sealsFor(b, g); p.won[id] = before | out.earned; p.losses[id] = 0; out.first = !before;
  } else p.losses[id] = (p.losses[id] || 0) + 1;
  p.here = id; save(p);
  out.titles = TITLES.filter(t => t.got(p) && !had.includes(t.id));
  outcomes.set(r.session, out); return out;
}

// ---------- the drawing ----------
const INK = "#3b2413";
function rand(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
let rn = rand(7);
const jit = a => (rn() - 0.5) * 2 * a;
// a pen line through points: short steps, slightly off, so nothing is quite straight
function trace(pts, amp = 0.7, close) {
  const src = close ? [...pts, pts[0]] : pts; let d = "";
  src.forEach(([x, y], i) => {
    if (!i) { d = `M${x.toFixed(1)} ${y.toFixed(1)}`; return; }
    const [a, b] = src[i - 1], n = Math.max(1, Math.round(Math.hypot(x - a, y - b) / 9));
    for (let k = 1; k <= n; k++) { const t = k / n, e = k === n ? 0.35 : 1; d += `L${(a + (x - a) * t + jit(amp) * e).toFixed(1)} ${(b + (y - b) * t + jit(amp) * e).toFixed(1)}`; }
  });
  return d + (close ? "Z" : "");
}
const pen = (pts, { fill = "none", w = 1.5, close = fill !== "none", amp, op = 1, ink = INK } = {}) => `<path d="${trace(pts, amp, close)}" fill="${fill}" stroke="${ink}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"${op < 1 ? ` opacity="${op}"` : ""}/>`;
const arc = (cx, cy, rx, ry, a0, a1, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const hatch = (x, y, dx, dy, n, sx, sy, op = 0.5) => Array.from({ length: n }, (_, i) => pen([[x + i * sx, y + i * sy], [x + i * sx + dx, y + i * sy + dy]], { w: 0.9, op, amp: 0.5 })).join("");
const at = (x, y, s, body) => ({ y, svg: `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>` });
const mountain = (x, y, s = 1, tint = "#cdb087") => { const h = 46 + jit(7), k = jit(6); return at(x, y, s, pen([[-34, 0], [-14, -h * 0.55], [k, -h], [13, -h * 0.6], [34, 0]], { fill: tint, close: false }) + pen([[k, -h], [k + 4, -h * 0.72], [k - 2, -h * 0.5], [k + 5, -h * 0.25]], { w: 1.1 }) + hatch(k + 8, -h * 0.72, 7, 14, 4, 4.6, 10)); };
const hill = (x, y, s = 1, tint = "#cfb98a") => at(x, y, s, pen(arc(0, 0, 30, 17, 180, 360), { fill: tint, close: false }) + hatch(12, -12, 5, 7, 3, 5, 3.6, 0.45));
const pine = (x, y, s = 1, tint = "#97946a") => at(x, y, s, pen([[0, 0], [0, -6]], { w: 1.8 }) + pen([[-8, -5], [-3, -13], [-6, -13], [0, -27], [6, -13], [3, -13], [8, -5]], { fill: tint, w: 1.2, amp: 0.4 }));
const tree = (x, y, s = 1, tint = "#a5a06e") => at(x, y, s, pen([[0, 0], [0, -8]], { w: 1.8 }) + pen(arc(0, -15, 8.5, 8.5, 0, 340, 10), { fill: tint, w: 1.2, amp: 0.9 }));
const tuft = (x, y) => at(x, y, 1, pen([[-4, 0], [-6, -5]], { w: 1, op: 0.6 }) + pen([[0, 0], [0, -7]], { w: 1, op: 0.6 }) + pen([[4, 0], [6, -5]], { w: 1, op: 0.6 }));
const rock = (x, y, s = 1) => at(x, y, s, pen([[-9, 0], [-6, -7], [2, -9], [9, -3], [10, 0]], { fill: "#bfa57c", w: 1.2, amp: 0.4 }));
const wave = (x, y, s = 1) => at(x, y, s, pen([...arc(-7, 0, 7, 4, 180, 350, 6), ...arc(7, 0, 7, 4, 190, 360, 6)], { w: 1, op: 0.55, amp: 0.2, ink: "#2f4a44" }));
const house = (x, y, s = 1) => at(x, y, s, pen(box(-9, -10, 9, 0), { fill: "#d9c39a", w: 1.2, amp: 0.4 }) + pen([[-12, -10], [0, -20], [12, -10]], { fill: "#a97a52", w: 1.2, amp: 0.4 }) + pen([[-2, 0], [-2, -6], [3, -6], [3, 0]], { w: 1, amp: 0.2 }));
const ship = (x, y, s = 1) => at(x, y, s, pen([[-20, -6], [20, -6], [14, 4], [-14, 4]], { fill: "#9a6a40", w: 1.4 }) + pen([[0, -6], [0, -38]], { w: 1.6 }) + pen([[2, -35], [18, -22], [2, -12]], { fill: "#eadcb8", w: 1.2 }) + pen([[-2, -32], [-14, -20], [-2, -12]], { fill: "#7fa287", w: 1.2 }) + pen([[0, -38], [8, -41], [0, -43]], { fill: "#2c6b49", w: 1 }));
const smoke = (x, y) => [0, 1, 2].map(i => pen(arc(x + 5 + i * 9, y - 7 - i * 10, 6 + i * 2.6, 5 + i * 2, 120, 400, 9), { fill: "rgba(120,96,74,.28)", close: false, w: 1.1, op: 0.75 })).join("");
const crenel = (x0, x1, y, h, n) => { const o = [], w = (x1 - x0) / (n * 2 - 1); for (let i = 0; i < n * 2 - 1; i++) { const top = i % 2 ? y : y - h; o.push([x0 + i * w, top], [x0 + (i + 1) * w, top]); } return o; };

const ironHall = (x, y, s) => at(x, y, s,
  smoke(-24, -132) + smoke(24, -116) +
  pen([[-104, 8], [-92, -14], [-78, -10], [-70, -30], [-54, -24], [54, -26], [66, -34], [80, -12], [92, -16], [106, 8]], { fill: "#b08a62" }) + hatch(-88, -4, 6, 9, 4, 7, -2) + hatch(66, -18, 6, 12, 5, 7, 2) +
  pen([[-32, -80], [-29, -130], [-19, -130], [-16, -80]], { fill: "#8d5a3a" }) + pen([[-34, -122], [-14, -122]]) + pen([[16, -80], [19, -114], [29, -114], [32, -80]], { fill: "#8d5a3a" }) + pen([[15, -107], [33, -107]]) +
  pen([[-50, 0], ...crenel(-50, 50, -78, 9, 5), [50, 0]], { fill: "#b77a4e" }) +
  pen([[-74, 2], ...crenel(-76, -46, -62, 8, 3), [-48, 2]], { fill: "#a4683f" }) + pen([[48, 2], ...crenel(46, 76, -62, 8, 3), [74, 2]], { fill: "#a4683f" }) +
  pen([[-61, -62], [-61, -88], [-46, -83], [-61, -77]], { fill: "#9a5228", w: 1.3 }) + pen([[61, -62], [61, -88], [76, -83], [61, -77]], { fill: "#9a5228", w: 1.3 }) +
  pen([[-17, 2], [-17, -26], ...arc(0, -26, 17, 17, 180, 360, 8), [17, 2]], { fill: "#2c140a", w: 2 }) + `<path d="M-12 1V-22a12 12 0 0 1 24 0V1Z" fill="url(#cpForge)"/>` + pen([[-6, 1], [-6, -32]], { w: 1.6 }) + pen([[6, 1], [6, -32]], { w: 1.6 }) + pen([[-14, -14], [14, -14]], { w: 1.6 }) +
  [-36, 36].map(i => pen(box(i - 3, -54, i + 3, -40), { fill: "#ffb04a", w: 1.2, amp: 0.3 })).join("") + pen(box(-4, -66, 4, -54), { fill: "#ffb04a", w: 1.2, amp: 0.3 }) +
  hatch(-70, -46, 8, 0, 6, 0, 7, 0.4) + hatch(28, -28, 14, 0, 4, 0, 7, 0.4));

const arch = (x, y, w, h, fill) => pen([[x - w, y], [x - w, y - h], [x, y - h - w * 1.5], [x + w, y - h], [x + w, y]], { fill, w: 1.3, amp: 0.3 });
const stoneHall = (x, y, s) => at(x, y, s,
  pen([[-108, 8], [-70, -6], [0, -9], [70, -8], [108, 8]], { fill: "#b8b08a" }) +
  pen(box(40, -108, 72, 0), { fill: "#c9bcc6" }) + pen([[35, -108], [56, -156], [77, -108]], { fill: "#6d5394" }) + pen([[56, -156], [56, -168]], { w: 1.4 }) + pen([[51, -163], [61, -163]], { w: 1.4 }) + arch(56, -76, 9, 14, "#2b1c42") + pen([[50, -78], [52, -90], [60, -90], [62, -78]], { fill: "#c9a24b", w: 1.2, amp: 0.2 }) + pen(box(53, -48, 59, -34), { fill: "#2b1c42", w: 1.1, amp: 0.2 }) +
  pen([[-22, 0], [-22, -62], [10, -96], [42, -62], [42, 0]], { fill: "#d6cad2" }) + pen([[-28, -58], [10, -98], [48, -58]], { w: 3, ink: "#4d3673" }) + pen(arc(10, -62, 9, 9, 0, 340, 12), { fill: "#7a5fa8", w: 1.4, amp: 0.3 }) + pen([[10, -71], [10, -53]], { w: 1 }) + pen([[1, -62], [19, -62]], { w: 1 }) +
  arch(10, 0, 11, 22, "#2b1c42") + arch(-10, -8, 4, 16, "#7a5fa8") + arch(31, -8, 4, 16, "#7a5fa8") +
  pen(box(-88, -34, -22, 0), { fill: "#cdbfc9" }) + pen([[-94, -34], [-84, -48], [-22, -48], [-22, -34]], { fill: "#6d5394" }) + [-78, -62, -46, -31].map(i => arch(i, 0, 5.5, 14, "#4a3a5e")).join("") + hatch(-80, -46, -4, 11, 9, 7, 0, 0.35));
const cypress = (x, y, s = 1) => at(x, y, s, pen([[0, 0], [-6, -10], [-5, -28], [0, -42], [5, -28], [6, -10]], { fill: "#7d8560", w: 1.2, amp: 0.5 }) + hatch(1, -30, 3, 6, 3, 0, 8, 0.4));

const goldHall = (x, y, s) => at(x, y, s,
  pen([[-112, 0], [112, 0], [108, 12], [-108, 12]], { fill: "#bfa57c" }) + hatch(-96, 1, 0, 10, 13, 16, 0, 0.4) +
  pen(box(-98, -34, -58, 0), { fill: "#cbb98c" }) + pen([[-102, -34], [-78, -52], [-54, -34]], { fill: "#3c7a57" }) + pen(box(-86, -20, -72, 0), { fill: "#5b452c", w: 1.2 }) +
  pen(box(58, -34, 98, 0), { fill: "#cbb98c" }) + pen([[54, -34], [78, -52], [102, -34]], { fill: "#3c7a57" }) + pen(box(71, -20, 85, 0), { fill: "#5b452c", w: 1.2 }) +
  pen([[-27, -78], ...arc(0, -84, 27, 30, 180, 360, 12), [27, -78]], { fill: "#2f6f4e" }) + [-12, 0, 12].map(i => pen([[i * 1.6, -80], [i * 0.7, -110]], { w: 1, op: 0.6 })).join("") + pen(box(-6, -126, 6, -113), { fill: "#e0c98f", w: 1.2 }) + pen([[-8, -126], [0, -138], [8, -126]], { fill: "#d9a83c", w: 1.2 }) +
  pen(box(-60, -58, 60, 0), { fill: "#ddcb9d" }) + pen([[-66, -58], [0, -86], [66, -58]], { fill: "#e6d6aa" }) + pen(arc(0, -68, 7.5, 7.5, 0, 345, 12), { fill: "#e2ac3a", w: 1.3, amp: 0.2 }) + pen([[0, -72], [0, -64]], { w: 1.1 }) +
  pen([[-13, 0], [-13, -40], [13, -40], [13, 0]], { fill: "#10311f", w: 1.4 }) + pen([[0, 0], [0, -40]], { w: 1, ink: "#c9a24b" }) +
  [-50, -36, -21, 21, 36, 50].map(i => pen(box(i - 3.4, -54, i + 3.4, 0), { fill: "#f0e2bd", w: 1.2, amp: 0.3 })).join("") +
  pen(box(-116, -12, -104, 0), { fill: "#a97a52", w: 1.2 }) + pen(box(-110, -22, -99, -12), { fill: "#b88a5e", w: 1.2 }));

// the empty throne under its arch, with a lock for each key
const THRONE = `<g class="cp-throne"><path d="M-26-20-24-78-15-68-10-92-4-76 0-102 4-76 10-92 15-68 24-78 26-20Z" fill="#c9a24b" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M-17-26-16-62 0-72 16-62 17-26Z" fill="#7d2a1f" stroke="${INK}" stroke-width="1.4"/><path d="M-9-34-8-56 0-61 8-56 9-34Z" fill="none" stroke="#c9a24b" stroke-width="1.2" opacity=".8"/><circle cy="-81" r="3.4" fill="#efe0b4" stroke="${INK}"/><path d="M-34-24h68v9h-68Z" fill="#b28a36" stroke="${INK}" stroke-width="1.6"/><path d="M-36-44q9-5 13 1l-1 19h-9Z M36-41q-9-5-13 1l1 16h9Z" fill="#d9b65c" stroke="${INK}" stroke-width="1.6"/><path d="M-32-15l-3 15h10l2-15Z M32-15l3 15h-10l-2-15Z" fill="#9b7429" stroke="${INK}" stroke-width="1.6"/><path d="M-22-15h44l-2 8h-40Z" fill="#5d1d15" stroke="${INK}" stroke-width="1.2"/></g>`;
const FC = { iron: "#b0602f", stone: "#7a5fa8", gold: "#3a8a60" };
const throneHall = (x, y, s, got, open) => at(x, y, s,
  Array.from({ length: 17 }, (_, i) => { const a = (190 + i * 10) * Math.PI / 180, r = i % 2 ? 128 : 142; return pen([[104 * Math.cos(a), -58 + 104 * Math.sin(a)], [r * Math.cos(a), -58 + r * Math.sin(a)]], { w: 1.3, op: 0.55, ink: "#8d6420" }); }).join("") +
  pen([[-92, 0], [-92, -74], [-66, -74], [-66, 0]], { fill: "#bda57c" }) + pen([[-97, -74], ...crenel(-97, -61, -80, 7, 3), [-61, -74]], { fill: "#c9b48a" }) + pen([[66, 0], [66, -74], [92, -74], [92, 0]], { fill: "#bda57c" }) + pen([[61, -74], ...crenel(61, 97, -80, 7, 3), [97, -74]], { fill: "#c9b48a" }) + hatch(-88, -62, 10, 0, 6, 4, 9, 0.35) + hatch(74, -62, 10, 0, 6, 2, 9, 0.35) +
  pen([[-68, 0], [-68, -84], [-52, -122], [-26, -146], [0, -156], [26, -146], [52, -122], [68, -84], [68, 0]], { fill: "#cbb48a", w: 2 }) +
  pen([[-54, 0], [-54, -82], [-40, -112], [-20, -130], [0, -138], [20, -130], [40, -112], [54, -82], [54, 0]], { fill: open ? "#5a3b1c" : "#2a1b12", w: 1.6 }) + `<ellipse cy="-54" rx="46" ry="62" fill="url(#cpGlow)" opacity="${open ? 1 : 0.55}"/>` +
  `<g transform="translate(0 -6)">${THRONE}</g>` +
  pen([[-74, 0], [74, 0], [80, 9], [-80, 9]], { fill: "#d8c59b" }) + pen([[-80, 9], [80, 9], [88, 19], [-88, 19]], { fill: "#c8b286" }) + pen([[-88, 19], [88, 19], [97, 30], [-97, 30]], { fill: "#b99f72" }) +
  ["iron", "stone", "gold"].map((k, i) => { const a = [[-61, -100], [0, -147], [61, -100]][i], on = got.includes(k); return `<g transform="translate(${a})"><circle r="11.5" fill="${on ? FC[k] : "#4b3a2a"}" stroke="${on ? "#f0d68a" : INK}" stroke-width="2"/><path d="M0-5.5a3.6 3.6 0 0 1 1.8 6.7l1.2 4.6h-6l1.2-4.6A3.6 3.6 0 0 1 0-5.5Z" fill="${on ? "#ffe9a8" : "#1a110b"}"/></g>`; }).join(""));
const compass = (x, y, s) => at(x, y, s, pen(arc(0, 0, 24, 24, 0, 350, 26), { w: 1.2, op: 0.7 }) + pen(arc(0, 0, 19, 19, 0, 350, 22), { w: 0.8, op: 0.5 }) + [0, 90, 180, 270].map(a => `<g transform="rotate(${a})"><path d="M0-32 5-6 0 0Z" fill="${INK}"/><path d="M0-32-5-6 0 0Z" fill="#eadbbd" stroke="${INK}" stroke-width=".9"/></g>`).join("") + `<text y="-36" text-anchor="middle" font-size="15" fill="${INK}" style="font-family:var(--display)">N</text>`);

// two sheets: a tall one for a phone held upright, a wide one for everything else. Every place is a point on the sheet
const SHEETS = {
  tall: { w: 390, h: 1412, hall: { iron: [195, 172, .84], stone: [103, 1230, .74], gold: [288, 1230, .74], regent: [195, 708, .98] },
    at: { iron4: [195, 200], iron3: [92, 322], iron2: [282, 398], iron1: [112, 484], regent: [195, 750], stone1: [82, 864], stone2: [118, 984], stone3: [72, 1100], stone4: [103, 1258], gold1: [306, 876], gold2: [272, 996], gold3: [312, 1106], gold4: [288, 1258] },
    label: { iron: [195, 40], stone: [96, 1370], gold: [284, 1370] },
    road: { iron: [[195, 750], [195, 650], [140, 550], [112, 484], [190, 444], [282, 398], [250, 344], [170, 336], [92, 322], [110, 262], [195, 200]],
      stone: [[195, 750], [128, 796], [82, 864], [66, 926], [118, 984], [156, 1044], [72, 1100], [28, 1160], [42, 1240], [103, 1258]],
      gold: [[195, 750], [268, 806], [306, 876], [324, 938], [272, 996], [234, 1052], [312, 1106], [362, 1160], [350, 1240], [288, 1258]] } },
  wide: { w: 1200, h: 700, hall: { iron: [150, 196, 1], stone: [160, 602, .92], gold: [1040, 222, 1], regent: [600, 330, 1.24] },
    at: { iron4: [150, 226], iron3: [262, 330], iron2: [352, 196], iron1: [446, 300], regent: [600, 384], stone1: [508, 538], stone2: [396, 606], stone3: [312, 470], stone4: [160, 630], gold1: [762, 316], gold2: [842, 196], gold3: [922, 344], gold4: [1040, 256] },
    label: { iron: [150, 28], stone: [112, 446], gold: [1040, 56] },
    road: { iron: [[600, 384], [520, 372], [446, 300], [408, 232], [352, 196], [290, 226], [290, 286], [262, 330], [196, 320], [140, 286], [150, 226]],
      stone: [[600, 384], [606, 470], [508, 538], [456, 552], [396, 606], [340, 580], [350, 510], [312, 470], [262, 510], [262, 620], [160, 630]],
      gold: [[600, 384], [690, 376], [762, 316], [780, 236], [842, 196], [900, 226], [880, 300], [922, 344], [990, 352], [1050, 320], [1040, 256]] } },
};
// a smooth road through its points
const smooth = pts => pts.map((p, i) => { if (!i) return `M${p}`; const a = pts[i - 2] || pts[i - 1], b = pts[i - 1], c = p, d = pts[i + 1] || p; return `C${[b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6].map(v => v.toFixed(1))} ${c}`; }).join("");
function drawMap(kind, p) {
  const S = SHEETS[kind], { w, h } = S, tall = kind === "tall", got = keys(p); rn = rand(tall ? 11 : 23);
  const items = [], add = (...a) => items.push(...a);
  // keep scenery off the roads, the places and their names
  const busy = [...Object.values(S.at).flatMap(([x, y]) => [[x, y, 40], [x, y + 46, 52]]), ...Object.values(S.hall).map(([x, y, s]) => [x, y - 60 * s, 104 * s]), ...Object.values(S.road).flat().map(([x, y]) => [x, y, 26]), ...Object.values(S.label).map(([x, y]) => [x, y, 70])];
  const free = (x, y, r) => busy.every(([a, b, q]) => Math.hypot(a - x, (b - y) * 1.15) > q + r) && (busy.push([x, y, r]), true);
  const strew = (n, r, x0, y0, x1, y1, make) => { for (let i = 0, t = 0; i < n && t < n * 14; t++) { const x = x0 + rn() * (x1 - x0), y = y0 + rn() * (y1 - y0); if (free(x, y, r)) { add(make(x, y)); i++; } } };
  let sea;
  if (tall) {
    sea = [[392, 800], [374, 860], [382, 925], [352, 985], [372, 1050], [378, 1130], [387, 1196], [334, 1292], [214, 1308], [198, 1350], [208, 1412], [392, 1412]];
    strew(11, 20, 24, 60, 366, 620, (x, y) => mountain(x, y, 0.75 + rn() * 0.4)); strew(12, 9, 16, 230, 374, 640, (x, y) => rock(x, y, 0.8 + rn() * 0.4)); strew(8, 9, 20, 520, 370, 680, (x, y) => pine(x, y, 1));
    strew(9, 17, 20, 810, 200, 1380, (x, y) => hill(x, y, 0.8)); strew(14, 8, 14, 790, 196, 1370, (x, y) => cypress(x, y, 0.62)); strew(10, 9, 208, 800, 350, 1150, (x, y) => tree(x, y, 1)); strew(5, 12, 210, 830, 345, 1170, (x, y) => house(x, y, 0.95));
    for (const [x, y] of [[374, 1014], [380, 1080], [236, 1376], [300, 1378], [240, 1326], [330, 1322]]) add(wave(x, y)); add(ship(366, 1318, 0.72)); add(compass(346, 604, 0.72));
  } else {
    sea = [[1200, 402], [1130, 410], [1090, 446], [1010, 452], [960, 500], [880, 512], [840, 566], [760, 590], [742, 648], [690, 700], [1200, 700]];
    strew(26, 22, 24, 40, 520, 400, (x, y) => mountain(x, y, 0.85 + rn() * 0.5)); strew(16, 10, 20, 60, 520, 420, (x, y) => rock(x, y)); strew(16, 10, 330, 60, 560, 440, (x, y) => pine(x, y, 1.1));
    strew(15, 20, 30, 430, 700, 690, (x, y) => hill(x, y, 1)); strew(18, 9, 24, 420, 680, 690, (x, y) => cypress(x, y, 0.75)); strew(18, 10, 700, 40, 1180, 420, (x, y) => tree(x, y, 1.15)); strew(8, 14, 700, 60, 1180, 400, (x, y) => house(x, y, 1.1)); strew(6, 20, 660, 60, 1180, 400, (x, y) => hill(x, y, 1.1));
    for (let i = 0; i < 26; i++) { const x = 780 + rn() * 400, y = 480 + rn() * 205; if (x + (y - 480) * 0.9 > 900 && x > 760 + (690 - y) * 0.9 && Math.hypot(x - 1090, y - 590) > 66 && Math.hypot(x - 920, y - 600) > 46) add(wave(x, y, 1.15)); }
    add(ship(920, 610, 1.15)); add(ship(1010, 492, 0.6)); add(compass(1100, 600, 1.35));
  }
  strew(tall ? 14 : 24, 6, 12, 60, w - 90, h - 20, tuft);
  add(ironHall(...S.hall.iron), stoneHall(...S.hall.stone), goldHall(...S.hall.gold), throneHall(...S.hall.regent, got, got.length === 3));
  items.sort((a, b) => a.y - b.y);
  const washes = [["iron", "#b4572a"], ["stone", "#6a4d99"], ["gold", "#2f7a53"]].map(([k, c]) => { const [x, y] = S.hall[k]; return `<radialGradient id="cpW${k}"><stop offset="0" stop-color="${c}" stop-opacity=".42"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient><ellipse cx="${x}" cy="${y + (tall ? k === "iron" ? 90 : -90 : 0)}" rx="${tall ? 230 : 380}" ry="${tall ? 300 : 300}" fill="url(#cpW${k})"/>`; }).join("");
  const stains = Array.from({ length: tall ? 9 : 14 }, () => `<ellipse cx="${rn() * w}" cy="${rn() * h}" rx="${30 + rn() * 70}" ry="${20 + rn() * 50}" fill="#7a5426" opacity="${0.04 + rn() * 0.05}"/>`).join("");
  const seaPath = smooth(sea.slice(0, -1)) + `L${sea.at(-1)}Z`;
  const roads = Object.entries(S.road).map(([k, pts]) => { const d = smooth(pts); return `<path d="${d}" class="cp-roadbed"/><path d="${d}" class="cp-road"/><path d="${d}" class="cp-road gone" data-road="${k}"/>`; }).join("");
  return `<svg class="cp-art" viewBox="0 0 ${w} ${h}" aria-hidden="true"><defs>
    <radialGradient id="cpPaper" cx=".5" cy=".45" r=".8"><stop offset="0" stop-color="#ecdcb9"/><stop offset=".65" stop-color="#dcc698"/><stop offset="1" stop-color="#b99866"/></radialGradient>
    <radialGradient id="cpForge" cx=".5" cy="1" r="1"><stop offset="0" stop-color="#fff0a8"/><stop offset=".5" stop-color="#ff9a34"/><stop offset="1" stop-color="#a8330f"/></radialGradient>
    <radialGradient id="cpGlow"><stop offset="0" stop-color="#ffd87a" stop-opacity=".95"/><stop offset="1" stop-color="#ffb84a" stop-opacity="0"/></radialGradient></defs>
    <rect width="${w}" height="${h}" fill="url(#cpPaper)"/>${stains}${washes}
    <path d="${seaPath}" fill="#8fae9b" opacity=".75"/>${[0, 7, 14].map(o => `<path d="${smooth(sea.slice(0, -1))}" fill="none" stroke="#2f4a44" stroke-width="${o ? 1 : 2.2}" opacity="${o ? .4 : .9}" transform="translate(${o} ${o})"/>`).join("")}
    ${roads}${items.map(i => i.svg).join("")}</svg>`;
}
const BLANK = `<svg viewBox="0 0 200 200" aria-hidden="true"><path d="M30 24h140v84q0 50-70 78-70-28-70-78Z" fill="#7d2a1f" stroke="#c9a24b" stroke-width="10"/></svg>`;
const COIN = `<svg viewBox="0 0 200 200" role="img" aria-label="A coin with the old monarch's head"><defs><radialGradient id="cpCoin" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="#ffe9a6"/><stop offset=".55" stop-color="#d6a33a"/><stop offset="1" stop-color="#7a5316"/></radialGradient></defs><rect width="200" height="200" fill="#2a1d14"/><circle cx="100" cy="100" r="88" fill="url(#cpCoin)" stroke="#5a3b0f" stroke-width="4"/><circle cx="100" cy="100" r="76" fill="none" stroke="#7a5316" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round"/>
  <path d="M74 158q4-22-4-34-12-16-6-40 6-24 32-26 26-1 32 22 1 8 0 12l12 18q2 5-6 6 2 8-2 11 2 5-2 8 1 11-10 11h-10q-2 6 2 14-18 10-38-2Z" fill="#a9761f" stroke="#6a4610" stroke-width="3" stroke-linejoin="round"/><path d="M62 72l-6-34 17 15 12-22 13 21 18-16 2 28q-28-9-56 8Z" fill="#f3d57c" stroke="#6a4610" stroke-width="3" stroke-linejoin="round"/><path d="M106 88q8-4 14 0M112 95q4 2 6-1M116 126q6 1 10-1M84 96q-8 6-3 14M92 142q-12-4-16-14M72 86q-4 20 6 34" fill="none" stroke="#6a4610" stroke-width="3" stroke-linecap="round"/></svg>`;
// marks inside the wax
const MARK = {
  won: `<path d="M-9 6-11-6-4.500-.5 0-9 4.500-.5 11-6 9 6Z"/>`,
  hearts: `<path d="M0 9C-13 0-10-9-4.500-9-1.500-9 0-6 0-5 0-6 1.500-9 4.500-9 10-9 13 0 0 9Z"/>`,
  throne: `<path d="M-6 0V-9l3.500 3L0-11l2.500 5L6-9V0h3v4H7v6H4V5h-8v5h-3V4h-2V0Z"/>`,
  glass: `<path d="M-7-10H7v3Q6-3 1.500 0 6 3 7 7v3H-7V7Q-6 3-1.500 0-6-3-7-7Z"/>`,
  coin: `<path fill-rule="evenodd" d="M0-10a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm-2 5v10h4V-5Z"/>`,
};
const wax = (mark, on, cls = "") => `<svg class="cp-wax ${on ? "on" : ""} ${cls}" viewBox="-20 -20 40 40" aria-hidden="true"><path class="blob" d="M0-17C6-19 9-15 13-12 18-9 16-4 18 1 19 7 14 9 12 13 8 18 3 16-2 17-8 19-10 14-14 11-19 7-16 2-18-3-18-9-13-10-10-14-7-18-4-16 0-17Z"/><circle class="ring" r="13"/><g class="mark">${MARK[mark]}</g></svg>`;
const LOCK = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M12 18v-5a8 8 0 0 1 16 0v5" fill="none" stroke="currentColor" stroke-width="4"/><rect x="8" y="18" width="24" height="17" rx="3" fill="currentColor"/><path d="M20 23v6" stroke="#2a1d14" stroke-width="3.500" stroke-linecap="round"/></svg>`;
const KEY = `<svg viewBox="0 0 48 24" aria-hidden="true"><path fill-rule="evenodd" d="M12 2a10 10 0 0 1 9.500 7H45v6h-3v6h-6v-6h-4v4h-6v-4h-4.500A10 10 0 1 1 12 2Zm0 6a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"/></svg>`;

// ---------- screens ----------
async function campaign(root, app, params = {}) {
  let p = load(), kind = null, live = true, busy = false;
  const quiet = () => { app.scene.set("quiet"); app.audio.music("campaign"); };
  root.innerHTML = `<header class="cp-top"><button class="btn quiet cp-back" aria-label="Back to the title">Back</button>
      <div class="cp-head"><h1>The Vacant Seat</h1><p class="cp-who"></p></div>
      <div class="cp-keys" role="img"></div><button class="btn cp-titles"><span class="cp-count"></span><span class="cp-tl">Titles</span></button></header>
    <div class="cp-frame" tabindex="-1"><div class="cp-map"></div></div>`;
  const $ = s => root.querySelector(s), frame = $(".cp-frame"), map = $(".cp-map");
  $(".cp-back").onclick = () => { app.audio.play("tap"); app.go("title"); };
  $(".cp-titles").onclick = () => { app.audio.play("tap"); titles(); };

  function header() {
    $(".cp-who").textContent = `${app.settings.get("name")}, ${title(p)}`;
    const k = keys(p), kb = $(".cp-keys"); kb.innerHTML = Object.keys(REGIONS).map(r => `<i class="${k.includes(r) ? "on r-" + r : ""}">${KEY}</i>`).join(""); kb.setAttribute("aria-label", `${k.length} of 3 keys`);
    $(".cp-count").innerHTML = `${wax("won", true)}<b>${seals(p)}</b><span class="cp-of"> of ${BATTLES.length * 3}</span>`; $(".cp-titles").setAttribute("aria-label", `${seals(p)} of ${BATTLES.length * 3} seals. Titles`);
  }
  function layout() {
    const fw = root.clientWidth - 2 * parseFloat(getComputedStyle(root).paddingLeft), fh = frame.clientHeight || innerHeight - 90;
    const k = innerWidth > innerHeight && innerWidth >= 640 ? "wide" : "tall", S = SHEETS[k];
    const width = Math.floor(k === "wide" ? Math.min(fw - 12, Math.max(fh * S.w / S.h, 780)) : Math.min(fw - 12, 560));
    if (k !== kind) { kind = k; draw(); }
    map.style.width = width + "px"; map.style.height = width * S.h / S.w + "px"; frame.style.width = width + 12 + "px";
  }
  const pct = ([x, y]) => `left:${x / SHEETS[kind].w * 100}%;top:${y / SHEETS[kind].h * 100}%`;
  function draw() {
    const S = SHEETS[kind];
    map.innerHTML = drawMap(kind, p) + Object.entries(S.label).map(([r, xy]) => {
      const done = !!p.won[r + "4"], i = p.order.indexOf(r);
      return `<div class="cp-region r-${r}" style="${pct(xy)}"><b>${REGIONS[r].name}</b><span>${done ? "Key taken" : i >= 0 ? "Under way" : p.order.length ? `Would be your ${["first", "second", "third"][p.order.length]} hall` : ""}</span></div>`; }).join("") +
      BATTLES.map(b => {
        const open = isOpen(p, b), n = p.won[b.id] || 0, lead = b.rivals[0];
        return `<button class="cp-node r-${b.region} ${b.boss ? "boss" : ""} ${n ? "won" : open ? "open" : "locked"}" data-id="${b.id}" style="${pct(S.at[b.id])}" aria-label="${esc(b.name)}, ${n ? `won, ${bits(n)} of 3 seals` : open ? "ready to fight" : "locked"}">
          <span class="cp-pin">${open ? face(app, lead, n ? "hurt" : "calm") : LOCK}</span><span class="cp-label">${esc(b.name)}</span>${n ? `<span class="cp-dots">${["won", "hearts", goalMark(b)].map((m, i) => wax(m, n >> i & 1)).join("")}</span>` : ""}</button>`; }).join("") +
      `<div class="cp-me at-${p.here}" style="${pct(S.at[p.here] || S.at.regent)}"><i class="cp-flag">${face(app, "you")}</i></div>`;
    // the travelled part of each road, darker
    for (const r in REGIONS) {
      const path = map.querySelector(`[data-road="${r}"]`), last = regionBattles(r).filter(b => p.won[b.id]).at(-1);
      const len = path.getTotalLength(), upto = last ? along(path, S.at[last.id]) : 0;
      path.style.strokeDasharray = `${upto} ${len + 10}`; if (!last) path.style.display = "none";
    }
    map.querySelectorAll(".cp-node").forEach(n => n.onclick = () => tap(n.dataset.id));
  }
  // how far along a road a place lies
  function along(path, [x, y]) { const L = path.getTotalLength(); let best = 0, d = Infinity; for (let i = 0; i <= 160; i++) { const q = path.getPointAtLength(L * i / 160), e = Math.hypot(q.x - x, q.y - y); if (e < d) { d = e; best = L * i / 160; } } return best; }
  // walk the marker along the roads, never longer than a moment
  async function walk(to) {
    const from = byId[p.here] || byId.regent, dest = byId[to]; if (from === dest) return;
    p.here = to; save(p); const S = SHEETS[kind], me = map.querySelector(".cp-me"), legs = []; me.className = "cp-me at-" + to;
    const road = r => map.querySelector(`[data-road="${r}"]`), leg = (r, a, b) => legs.push([road(r), a, b]);
    const pos = b => along(road(b.region), S.at[b.id]);
    if (from.region === dest.region) leg(dest.region, pos(from), pos(dest)); else { if (from.region !== "regent") leg(from.region, pos(from), 0); if (dest.region !== "regent") leg(dest.region, 0, pos(dest)); }
    const total = legs.reduce((t, [, a, b]) => t + Math.abs(b - a), 0), put = (x, y) => { me.style.left = x / S.w * 100 + "%"; me.style.top = y / S.h * 100 + "%"; };
    if (!app.reduced() && total) {
      const ms = Math.min(750, 260 + total), t0 = performance.now(), k0 = kind;
      await new Promise(done => { const step = now => {
        if (!live || kind !== k0) return done();
        const t = Math.min(1, (now - t0) / ms), e = t < .5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2; let d = e * total;
        for (const [path, a, b] of legs) { const L = Math.abs(b - a); if (d <= L || path === legs.at(-1)[0]) { const q = path.getPointAtLength(a + Math.sign(b - a) * Math.min(d, L)); put(q.x, q.y); break; } d -= L; }
        t < 1 ? requestAnimationFrame(step) : done(); }; requestAnimationFrame(step); });
    }
    if (live) put(...SHEETS[kind].at[to]);
  }
  const showPlace = (id, smoothly) => { const y = (SHEETS[kind].at[id] || SHEETS[kind].at.regent)[1] / SHEETS[kind].h * map.clientHeight; frame.scrollTo({ top: y - frame.clientHeight * .55, behavior: smoothly && !app.reduced() ? "smooth" : "auto" }); };

  async function tap(id) {
    if (busy) return; const b = byId[id];
    if (!isOpen(p, b)) {
      app.audio.play("error"); const n = keys(p).length;
      return app.toast(id === "regent" ? (n ? `Three locks, and you hold ${plural(n, "key")}.` : "Three locks, and you hold no keys yet.") : `Win ${byId[b.region + (+id.at(-1) - 1)].name} first.`);
    }
    app.audio.play("tap"); busy = true; await walk(id); busy = false; if (live) card(id);
  }

  // the battle card: who, why, how it's set up, what there is to win
  async function card(id) {
    const b = byId[id], tier = tierOf(p, b), lost = p.losses[id] || 0, n = p.won[id] || 0, list = regionBattles(b.region);
    const box = el(`<div class="cp-battle r-${b.region}"><div class="cp-l"><div class="cp-rivals n${b.rivals.length}">${b.rivals.map((r, i) => `<figure class="${ROSTER[r].boss ? "boss" : ""}">${face(app, r)}<figcaption>${esc(shortName(r))}<span data-h="${i + 1}"></span></figcaption></figure>`).join("")}</div>
        <h2>${esc(b.name)}</h2><p class="cp-where">${b.region === "regent" ? "The great hall, last battle" : `${REGIONS[b.region].name}, battle ${list.indexOf(b) + 1} of ${list.length}`}</p><p class="cp-story">${esc(b.story)}</p></div>
      <div class="cp-r"><h3>Set-up</h3><ul class="cp-setup"></ul>
        <h3>Seals</h3><ul class="cp-goals">${[["won", "Win the battle"], ["hearts", "Win with 3 or more hearts"], [goalMark(b), goalText(b)]].map(([m, t], i) => `<li class="${n >> i & 1 ? "got" : ""}">${wax(m, n >> i & 1)}<span>${t}</span></li>`).join("")}</ul></div>
      ${lost >= HELP_AFTER || p.help[id] ? helpRow(id) : ""}
      <div class="cp-go"><button class="btn primary" data-close="fight">Fight</button><button class="btn quiet" data-close="no">Not yet</button></div></div>`);
    const fill = () => {
      const h = p.help[id] || 0, s = setup(b, tier, h);
      box.querySelector(".cp-setup").innerHTML = [`${b.rivals.length === 1 ? "One rival" : `${["", "", "Two", "Three", "Four", "Five"][b.rivals.length]} rivals`}, playing as ${b.rivals.length === 1 ? "a " + LEVELS[s.level].replace("s (", " (") : LEVELS[s.level]}.`, ...handicaps(b, s.start, h)].map(t => `<li>${esc(t)}</li>`).join("");
    };
    fill(); wireHelp(box, id, fill);
    if (await app.modal(box, { cls: "sheet cp-card" }) !== "fight" || !live) return;
    // a game left half-way would be lost: ask first, unless it is this same battle
    const kept = app.store.get("save");
    if (!(kept?.mode === "campaign" && kept.cfg?.battle?.id === id) && !(await (app.parts.menus?.confirmDrop?.(app) ?? true))) return;
    if (!live) return;
    if (b.before && !p.seen[id]) { p.seen[id] = 1; save(p); app.scene.set(b.region); await talk(b.before); if (!live) return; }
    fight(app, id);
  }
  const helpRow = id => `<div class="cp-help"><p><b>Help, if you want it.</b> Start with extra hearts. Seals still count.</p><div class="cp-step"><button class="btn" data-help="-1" aria-label="One heart less">−</button><output aria-live="polite">${helpText(p.help[id] || 0)}</output><button class="btn" data-help="1" aria-label="One heart more">+</button></div></div>`;
  const helpText = n => n ? `+${plural(n, "heart")}` : "No help";
  function wireHelp(box, id, then) {
    const out = box.querySelector(".cp-help output"); if (!out) return;
    const upd = () => { const h = p.help[id] || 0; out.textContent = helpText(h); box.querySelector('[data-help="-1"]').disabled = !h; box.querySelector('[data-help="1"]').disabled = h >= HELP_MAX; };
    box.querySelectorAll("[data-help]").forEach(x => x.onclick = () => { p.help[id] = Math.max(0, Math.min(HELP_MAX, (p.help[id] || 0) + +x.dataset.help)); save(p); app.audio.play(+x.dataset.help > 0 ? "heal" : "deselect"); upd(); then?.(); }); upd();
  }

  // a conversation: one line at a time, a tap for the next
  function talk(lines, { skip = true } = {}) {
    return new Promise(done => {
      const s = el(`<div class="cp-talk"><div class="cp-stagebox"></div>${skip ? `<button class="btn cp-skip">Skip</button>` : ""}<button class="cp-line sheet"><b class="cp-name"></b><span class="cp-text" aria-live="polite"></span><span class="cp-next"></span></button></div>`);
      const stage = s.querySelector(".cp-stagebox"), name = s.querySelector(".cp-name"), text = s.querySelector(".cp-text"); let i = -1, shown = null;
      const behind = root.querySelectorAll(".cp-top,.cp-frame"); behind.forEach(e => e.inert = true);
      const end = () => { s.remove(); behind.forEach(e => e.inert = false); done(); };
      const next = () => {
        if (++i >= lines.length) return end();
        const [who, say, mood] = lines[i]; if (i) app.audio.play("page");
        s.classList.toggle("told", !who); s.classList.toggle("mine", who === "you");
        const key = who ? who + (mood || "") : "";
        if (key !== shown) { shown = key; stage.innerHTML = who ? `<div class="cp-face f-${who}">${face(app, who, mood)}</div>` : `<svg class="cp-far" viewBox="-60 -112 120 116" aria-hidden="true"><ellipse cy="-50" rx="58" ry="58" fill="url(#cpGlow)" opacity=".7"/>${THRONE}</svg>`; }
        name.textContent = who === "you" ? app.settings.get("name") : who === "monarch" ? "The old monarch" : who ? ROSTER[who].name : ""; name.hidden = !who;
        text.textContent = say; s.querySelector(".cp-next").textContent = i + 1 < lines.length ? "Tap to go on" : "Tap to finish";
        text.style.animation = "none"; text.offsetWidth; text.style.animation = "";
      };
      s.addEventListener("click", e => e.target.closest(".cp-skip") ? end() : next());
      s.addEventListener("keydown", e => { if (e.key === "Escape" && skip) end(); });
      root.append(s); next(); s.querySelector(".cp-line").focus({ preventScroll: true });
    });
  }

  // what came of it
  async function outcome(o) {
    const b = byId[o.id];
    app.scene.set(o.win ? "victory" : "defeat"); app.audio.music(o.win ? "victory" : "defeat");
    if (o.win && b.scene) { await talk(b.scene); if (!live) return; }
    if (o.win && b.id === "regent") { await ending(); if (!live) return; p = load(); header(); draw(); }
    const who = o.winner?.ids?.map(i => o.names[i]) || [], how = o.winner?.how || "", lost = p.losses[o.id] || 0, all = p.won[o.id] || 0;
    const fresh = o.win ? o.earned & ~o.before : 0, key = o.win && o.first && b.boss && b.region !== "regent";
    const winners = o.win ? listed(["You", ...who.slice(1)]) : listed(who);
    const why = !who.length ? "" : who.length > 1 ? (/fell together/.test(how) ? `The last lords fell together. ${winners} had the same gold and share the win.` : `${winners} won in the same round with the same gold, and share the win.`) : o.win ? `You ${how.replace(/^was /, "were ")}.` : `${listed(who)} ${how}.`;
    const next = o.win && nextUp(b);
    const box = el(`<div class="cp-out r-${b.region} ${o.win ? "win" : "loss"}"><h2>${o.win ? o.tie ? "A shared win" : "Won" : "Not this time"}</h2><p class="cp-where">${esc(b.name)}</p><p class="cp-why">${esc(why)}</p>
      ${o.win ? `<ul class="cp-stamps">${[["won", "Won"], ["hearts", "3 or more hearts"], [goalMark(b), goalText(b).replace(/^Win (with |by )?/, (m, x) => x === "by " ? "By " : "").replace(/^./, c => c.toUpperCase())]].map(([m, t], i) => `<li class="${all >> i & 1 ? "got" : ""} ${fresh >> i & 1 ? "fresh" : ""}" style="--i:${i}">${wax(m, all >> i & 1)}<span>${t}</span></li>`).join("")}</ul>
        <p class="cp-story">${esc(b.after)}</p>${key ? `<p class="cp-prize"><i class="on r-${b.region}">${KEY}</i> ${plural(keys(p).length, "key")} of 3${keys(p).length === 3 ? ". The great hall will open." : ""}</p>` : ""}${o.titles?.length ? `<p class="cp-prize">New title: ${o.titles.map(t => esc(t.text)).join("; ")}</p>` : ""}`
        : `<p class="cp-story">Losing costs nothing. The chairs are still warm.</p>${lost >= HELP_AFTER ? helpRow(o.id) : ""}`}
      <div class="cp-go">${o.win ? `<button class="btn primary" data-close="on">${b.id === "regent" ? "To the map" : "Onward"}</button>${all < 7 ? `<button class="btn quiet" data-close="again">Fight again</button>` : ""}` : `<button class="btn primary" data-close="again">Try again</button><button class="btn quiet" data-close="map">To the map</button>`}</div></div>`);
    wireHelp(box, o.id);
    if (o.win) [0, 1, 2].filter(i => fresh >> i & 1).forEach((i, k) => setTimeout(() => { if (live && box.isConnected) { app.audio.play("lock"); app.haptic(18); } }, app.reduced() ? 0 : 420 + i * 260));
    const v = await app.modal(box, { dismiss: false, cls: "sheet cp-card cp-narrow" }); if (!live) return;
    if (v === "again") return fight(app, o.id);
    quiet(); if (next) showPlace(next.id, true);
  }
  const nextUp = b => b.region === "regent" ? null : b.boss ? (keys(p).length === 3 ? byId.regent : BATTLES.find(x => x.region !== "regent" && isOpen(p, x) && !p.won[x.id])) : byId[b.region + (+b.id.at(-1) + 1)];

  // the end: sit, or leave it empty
  function ending() {
    return new Promise(done => {
      const s = el(`<div class="cp-end"><svg class="cp-seat" viewBox="-160 -190 320 250" aria-hidden="true"><defs><linearGradient id="cpRay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe6a4" stop-opacity="0"/><stop offset=".4" stop-color="#ffe6a4" stop-opacity=".62"/><stop offset="1" stop-color="#ffe6a4" stop-opacity="0"/></linearGradient></defs>
          <path d="M-46-190H46L128 40H-128Z" fill="url(#cpRay)"/><g fill="#3a2c20" stroke="#120c08" stroke-width="2"><path d="M-84 20h168l10 13H-94Z"/><path d="M-94 33H94l12 14H-106Z"/><path d="M-106 47h212l14 14H-120Z"/></g><g transform="translate(0 20) scale(1.35)">${THRONE}</g></svg>
        <div class="cp-verse"><h2>The throne is yours</h2><p>The old monarch waits by the door, holding the mask, and looks at nothing in particular.</p></div>
        <div class="cp-choose"><button class="btn primary" data-end="sit">Sit down</button><button class="btn" data-end="leave">Leave it empty</button></div></div>`);
      root.append(s); app.fx.confetti?.();
      s.querySelectorAll("[data-end]").forEach(x => x.onclick = () => {
        const k = x.dataset.end, E = ENDINGS[k]; let i = 0;
        const had = TITLES.filter(t => t.got(p)).map(t => t.id); p.endings[k] = 1; save(p);
        const t = TITLES.find(t => t.got(p) && !had.includes(t.id)); app.audio.play(k === "sit" ? "throne" : "page"); app.fx.clear?.(); s.classList.add("end-" + k);
        const verse = s.querySelector(".cp-verse"), foot = s.querySelector(".cp-choose");
        verse.innerHTML = `<h2>${E.title}</h2>${E.lines.map(l => `<p hidden>${esc(l)}</p>`).join("")}${t ? `<p class="cp-prize" hidden>New title: ${esc(t.text)}</p>` : ""}`;
        foot.innerHTML = `<button class="btn primary">Go on</button>`; const go = foot.firstElementChild, ps = [...verse.querySelectorAll("p")];
        const step = () => { if (i >= ps.length) { s.remove(); return done(); } ps[i].hidden = false; ps[i].scrollIntoView?.({ block: "nearest" }); if (i) app.audio.play("page"); i++; if (i === E.lines.length && t) ps[i++].hidden = false; if (i >= ps.length) go.textContent = "The end"; };
        go.onclick = step; step(); go.focus({ preventScroll: true });
      });
      s.querySelector("[data-end]").focus({ preventScroll: true });
    });
  }

  async function titles() {
    const now = title(p), box = el(`<div class="cp-tbox"><h2>Titles</h2><p class="cp-where">Something to wear after your name. ${seals(p)} of ${BATTLES.length * 3} seals so far.</p><div class="cp-tlist">${TITLES.map(t => t.got(p) ? `<button data-close="${t.id}" class="${t.text === now ? "worn" : ""}"${t.text === now ? " autofocus" : ""}><b>${esc(t.text)}</b><span>${t.text === now ? "Worn now" : "Wear this"}</span></button>` : `<div><b>${esc(t.text)}</b><span>${esc(t.how)}</span></div>`).join("")}</div><div class="cp-go"><button class="btn" data-close="">Close</button></div></div>`);
    const v = await app.modal(box, { cls: "sheet cp-card cp-narrow" }); if (v && live) { p.title = v; save(p); header(); app.audio.play("select"); }
  }

  header(); layout();
  const o = params.outcome;
  showPlace(p.here);
  const onSize = () => { const k = kind; layout(); if (k !== kind) showPlace(p.here); };
  addEventListener("resize", onSize);
  if (o) outcome(o);
  else { quiet(); if (!p.seen.intro) { p.seen.intro = 1; save(p); talk(INTRO); } }
  return () => { live = false; removeEventListener("resize", onSize); };
}
export const screens = { campaign };

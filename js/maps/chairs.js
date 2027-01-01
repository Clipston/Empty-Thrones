// Forty-One Chairs: over the sea by night, and up the hill to the Empress's gallery, cut open like a doll's house.
// There are forty-one chairs on either sheet, whatever has happened so far, if anybody counts: 12 in the loggia under the roof, 6 in Ludo's hall, 2 with the ice, the 4 kings',
// 6 small ones, 6 with numbers nineteen and twelve, and 5 in the last room but one. Each is drawn once, and only ever moved (`where`): number 41 is ours.
import { INK, rn, seed, trace, pen, arc, box, at, hill as knoll, pine, tree, tuft, wave, crenel, cypress, THRONE, compass, W, line, post, smooth, ground, stains, wash, sheetOf, paper } from "./pen.js";

const GOLD = "#c9a24b", WOOD = "#9a6a40", DARK = "#6b452a", RED = "#8d2f22", PLUM = "#5d4183", GREEN = "#2c6b49", CREAM = "#f0e2bd", IRON = "#77716a", STONE = "#d8c59b";
// several pen lines in one path
const pens = (lines, w = 1.2, ink = INK, op = 1) => `<path d="${lines.map(l => trace(l, .25)).join("")}" fill="none" stroke="${ink}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${op < 1 ? ` opacity="${op}"` : ""}/>`;
const flat = (pts, fill, op = 1) => `<path d="M${pts.map(q => q.map(v => +v.toFixed(1))).join("L")}Z" fill="${fill}"${op < 1 ? ` opacity="${op}"` : ""}/>`;
const dot = (x, y, r, fill, w = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="${w}"/>`;
const lay = (x, y, s, body) => `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;

// ---------- the chairs: each stands on y = 0, about 34 wide and 52 high ----------
// backs, from seat to seat: w is half the width, t the top
const BACK = {
  plain: (w, t) => [[-w, -18], [-w - 1, t], [w + 1, t], [w, -18]],
  arch: (w, t) => [[-w, -18], ...arc(0, t + w, w, w, 180, 360, 7), [w, -18]],
  point: (w, t) => [[-w, -18], [-w, t + 15], [0, t], [w, t + 15], [w, -18]],
  crown: (w, t) => [[-w, -18], [-w - 3, t + 5], [-w * .45, t + 13], [0, t], [w * .45, t + 13], [w + 3, t + 5], [w, -18]],
  moon: (w, t) => [[-5, -18], ...arc(0, t + w + 1, w + 1, w + 1, 112, 428, 12), [5, -18]],
  heart: (w, t) => [[-4, -18], [-w - 2, t + 15], [-w - 1, t + 4], [-w * .5, t], [0, t + 6], [w * .5, t], [w + 1, t + 4], [w + 2, t + 15], [4, -18]],
  shell: (w, t) => [[-5, -18], [-w - 4, t + 15], [-w - 3, t + 8], [-w + 2, t + 7], [-w * .5, t + 1], [0, t + 4], [w * .5, t + 1], [w - 2, t + 7], [w + 3, t + 8], [w + 4, t + 15], [5, -18]],
  tower: (w, t) => [[-w, -18], ...crenel(-w - 1, w + 1, t + 5, 5, 3), [w, -18]],
  leaf: (w, t) => [[-6, -18], [-w - 2, t + 20], [-w * .6, t + 9], [0, t - 3], [w * .6, t + 9], [w + 2, t + 20], [6, -18]],
  steps: (w, t) => [[-w, -18], [-w, t + 12], [-w * .55, t + 12], [-w * .55, t + 5], [-4, t + 5], [-4, t], [4, t], [4, t + 5], [w * .55, t + 5], [w * .55, t + 12], [w, t + 12], [w, -18]],
  egg: (w, t) => [[-w + 3, -18], [-w - 1, t + 18], [-w + 4, t + 4], [0, t], [w - 4, t + 4], [w + 1, t + 18], [w - 3, -18]],
  kite: (w, t) => [[-3, -18], [-w - 1, t + 15], [0, t - 1], [w + 1, t + 15], [3, -18]],
  wave: (w, t) => [[-w, -18], [-w - 2, t + 6], [-w + 3, t], [-3, t + 5], [3, t + 5], [w - 3, t], [w + 2, t + 6], [w, -18]],
  slope: (w, t) => [[-w, -18], [-w, t + 14], [w + 1, t], [w, -18]],
  lyre: (w, t) => [[-3, -18], [-w, t + 20], [-w + 4, t + 9], [-w - 2, t], [-w + 5, t + 1], [-3, t + 12], [3, t + 12], [w - 5, t + 1], [w + 2, t], [w - 4, t + 9], [w, t + 20], [3, -18]],
  keyhole: (w, t) => [[-w + 2, -18], [-5, t + 20], ...arc(0, t + 10, 11, 10, 130, 410, 9), [5, t + 20], [w - 2, -18]],
};
const LEGS = {
  four: w => [[[-w - 1, -13], [-w - 2, 0]], [[w + 1, -13], [w + 2, 0]], [[-w + 4, -13], [-w + 4, -3]], [[w - 4, -13], [w - 4, -3]]],
  cross: w => [[[-w, -13], [w, 0]], [[w, -13], [-w, 0]]],
  claw: w => [[[-w, -13], [-w - 4, -7], [-w, -3], [-w - 4, 0]], [[w, -13], [w + 4, -7], [w, -3], [w + 4, 0]]],
  three: w => [[[-w + 1, -13], [-w - 3, 0]], [[w - 1, -13], [w + 3, 0]], [[0, -13], [0, 0]]],
  rock: w => [[[-w + 1, -13], [-w + 2, -3]], [[w - 1, -13], [w - 2, -3]], arc(0, -22, w + 9, 22, 145, 35, 7)],
  one: () => [[[0, -13], [0, -3]], [[-9, 0], [0, -4], [9, 0]]],
};
// b back · c its colour · d the cushion · l legs (or "box": a solid foot) · a arms · w, t size · x whatever else it has · u behind the back
const chair = ({ b, c = WOOD, d = RED, l = "four", a = 1, w = 12, t = -50, x = "", u = "" }) => u + (l === "box" ? pen(box(-w - 1, -13, w + 1, 0), { fill: c, w: 1.3, amp: .2 }) + pens([[[-w + 3, -4], [w - 3, -4]]], .9, INK, .5) : pens(LEGS[l](w), 2.6, DARK)) +
  pen(BACK[b](w, t), { fill: c, w: 1.4, amp: .25 }) + (d ? pen(BACK[b](w, t).map(([x, y]) => [x * .58, (y - (t - 18) / 2) * .62 + (t - 18) / 2 - 1]), { fill: d, w: .9, amp: .15 }) : "") +
  pen(box(-w - 2, -19, w + 2, -13), { fill: d || c, w: 1.3, amp: .2 }) + (a ? pen([[-w - 1, -29], [-w - 6, -29], [-w - 5, -14], [-w - 1, -14]], { fill: c, w: 1.2, amp: .2 }) + pen([[w + 1, -29], [w + 6, -29], [w + 5, -14], [w + 1, -14]], { fill: c, w: 1.2, amp: .2 }) : "") + x;
const rays = (n, r0, r1, y, a0 = 200, a1 = 340, ink = GOLD) => pens(Array.from({ length: n }, (_, i) => { const a = (a0 + (a1 - a0) * i / (n - 1)) * Math.PI / 180; return [[r0 * Math.cos(a), y + r0 * Math.sin(a)], [r1 * Math.cos(a), y + r1 * Math.sin(a)]]; }), 2.2, ink);
const bar = (...ys) => pens(ys.map(y => [[-10, y], [10, y]]), 1.6, DARK);
const LOGGIA = () => [
  { b: "moon", c: GOLD, d: PLUM, l: "claw", u: rays(7, 14, 21, -37) }, { b: "tower", c: "#b8a88a", d: null, l: "box", x: pens([[[0, -42], [0, -32]]], 2.4) }, { b: "plain", c: WOOD, d: null, a: 0, x: bar(-44, -36, -28) }, { b: "shell", c: "#d9a98c", d: CREAM, l: "three", a: 0 },
  { b: "point", c: PLUM, d: GOLD, x: dot(0, -52, 2.6, GOLD) }, { b: "heart", c: RED, d: "#d98a72", l: "claw" }, { b: "slope", c: "#6f8d82", d: CREAM, l: "cross" }, { b: "leaf", c: "#7f8f56", d: null, l: "three", x: pens([[[0, -20], [0, -46]], [[0, -28], [-7, -35]], [[0, -28], [7, -35]]], 1) },
  { b: "steps", c: "#a89a7c", d: RED, l: "box" }, { b: "lyre", c: GOLD, d: null, a: 0, x: pens([[[-3, -20], [-3, -38]], [[0, -20], [0, -38]], [[3, -20], [3, -38]]], .9) }, { b: "egg", c: "#eadcb8", d: GREEN, l: "one" }, { b: "crown", c: IRON, d: null, l: "four", t: -52 },
];
const HALL = () => [
  { b: "wave", c: GREEN, d: GOLD, l: "claw" }, { b: "plain", c: DARK, d: "#b88a5e", l: "cross", t: -42, u: pens([[[-13, -42], [-20, -50], [-17, -58]], [[-19, -50], [-25, -52]], [[13, -42], [20, -50], [17, -58]], [[19, -50], [25, -52]]], 2.2, "#b88a5e") }, { b: "arch", c: "#b88a5e", d: GREEN, x: pens([[[13, -32], [20, -30]]], 3, "#e9cf9a") + dot(0, -52, 2.4, GOLD) },   // the third is number six: one arm is worn pale with leaning
  { b: "point", c: CREAM, d: "#7fa287", l: "box", t: -56 }, { b: "keyhole", c: "#a97a52", d: null, l: "three", a: 0, x: dot(0, -40, 4, "#2c140a") }, { b: "crown", c: PLUM, d: "#a98cdc", l: "claw", x: dot(0, -50, 2.4, GOLD) },
];
const iced = () => pens([[[-11, 0], [-11, -13]], [[11, 0], [11, -13]]], 4.5, "#8fb3b6") + pen([[-13, -18], [-16, -44], [-10, -38], [-6, -56], [-1, -46], [4, -62], [8, -44], [14, -50], [13, -18]], { fill: "#dcedec", w: 1.4, ink: "#35565c", amp: .3 }) + pens([[[-6, -50], [-4, -24]], [[4, -54], [3, -28]], [[9, -42], [8, -24]]], .9, "#35565c", .6) +
  pen([[-16, -20], [16, -20], [14, -12], [10, -8], [7, -13], [2, -6], [-2, -13], [-7, -7], [-11, -13], [-14, -11]], { fill: "#c3dedf", w: 1.3, ink: "#35565c", amp: .2 }) + pen([[-13, -30], [-19, -31], [-18, -18], [-13, -18]], { fill: "#dcedec", w: 1.2, ink: "#35565c" }) + pen([[13, -30], [19, -31], [18, -18], [13, -18]], { fill: "#dcedec", w: 1.2, ink: "#35565c" }) + flat([[-22, 1], [-14, -2], [15, -2], [24, 1], [10, 4], [-12, 4]], "#a9cbd0", .8);
const KINGS = () => [{ b: "crown", c: GOLD, d: RED, l: "box", x: dot(0, -50, 2.6, CREAM) }, { b: "point", c: GOLD, d: "#3d3a5c", l: "box", x: dot(0, -50, 2.6, RED) }, { b: "tower", c: GOLD, d: PLUM, l: "box" }, { b: "arch", c: GOLD, d: GREEN, l: "box", u: rays(5, 10, 17, -40, 230, 310) }];
const SMALL = () => [
  { b: "moon", c: "#c65f46", d: CREAM, x: dot(-4, -40, 1.4, INK, 0) + dot(4, -40, 1.4, INK, 0) + pens([arc(0, -38, 5, 5, 30, 150, 5)], 1.2) }, { b: "arch", c: "#86a894", d: "#e2ac3a", x: W(13, -6, 27, 0, "#b88a5e", 1.3) },   // the second has the little step
  { b: "heart", c: "#d9a24b", d: RED, l: "rock", a: 0 }, { b: "plain", c: "#a98cdc", d: CREAM, t: -44, x: pen([...arc(0, -23, 7, 6, 180, 360, 6), [7, -20], [-7, -20]], { fill: "#d08a3e", w: 1.2, amp: .1 }) + pens([[[-3, -26], [-1, -28]], [[2, -26], [4, -28]]], 1, CREAM) },   // the baker's: a bun
  { b: "egg", c: "#eadcb8", d: "#6f8d82", x: pen([[0, -58], [2.5, -53], [8, -52], [4, -48], [5, -43], [0, -46], [-5, -43], [-4, -48], [-8, -52], [-2.5, -53]], { fill: "#e2ac3a", w: 1, amp: .1 }) }, { b: "wave", c: GREEN, d: "#86b894", l: "cross", a: 0 },
];
const tag = n => W(-9, 3.5, 9, 13, CREAM, 1) + `<text y="11.6" text-anchor="middle" font-size="9.500" font-weight="700" fill="${INK}" style="font-family:var(--body)">${n}</text>`;
const NINETEEN = () => [
  { b: "arch", c: GREEN, d: GOLD, l: "claw", t: -52, x: pen([[-8, -51], [-9, -59], [-4, -55], [0, -61], [4, -55], [9, -59], [8, -51]], { fill: GOLD, w: 1.1, amp: .1 }) }, { b: "moon", c: PLUM, d: "#a98cdc", w: 13, t: -50, x: pens([[[-8, -19], [-6, -14]], [[4, -19], [6, -14]]], 1, CREAM) + dot(0, -52, 3, GOLD) },   // number twelve, and number nineteen
  { b: "kite", c: "#a33b26", d: GOLD, l: "three", a: 0 }, { b: "tower", c: WOOD, d: GREEN, l: "cross" }, { b: "leaf", c: "#6f8d82", d: CREAM, l: "one", a: 0 }, { b: "steps", c: GOLD, d: PLUM, l: "four" },
];
// ours: the one from the first map, its new hinge on the arm
const ours = () => lay(0, 0, .74, THRONE + `<path d="M23-46h15v7h-15ZM27-39h7v9h-7Z" fill="#8f979b" stroke="${INK}" stroke-width="1.6"/><circle cx="27" cy="-42.500" r="1.300" fill="${INK}"/><circle cx="34" cy="-42.500" r="1.300" fill="${INK}"/>`);
const HINGE = () => [{ b: "shell", c: "#6f8d82", d: GOLD, l: "claw" }, { b: "point", c: DARK, d: RED, l: "cross", t: -54 }, { b: "lyre", c: "#b88a5e", d: GREEN, l: "four" }, { b: "heart", c: "#eadcb8", d: PLUM, l: "box" }];
// drawn the first time a sheet is asked for, and the same ever after
let made; const all41 = () => made ||= (seed(41), [...LOGGIA().map(chair), ...HALL().map(chair), iced(), chair({ b: "slope", c: "#b88a5e", d: "#7fa287", l: "rock" }), ...KINGS().map(chair), ...SMALL().map(chair), ...NINETEEN().map(chair), ...HINGE().map(chair), ours()]);
const OURS = 40, ICE = 18, KING = 20, CHILD = 24, TWELVE = 30, LUDO = 31;

// ---------- the house: a back wall, a floor that comes towards you (the road runs on it), and what stands in each room ----------
const ROOMS = {
  tall: { empress: [14, 118, 376, 333, 240], hinge: [14, 341, 376, 556, 463], letters: [14, 564, 191, 779, 686], nineteen: [199, 564, 376, 779, 686], small: [14, 787, 376, 1002, 909], ice: [14, 1010, 191, 1225, 1132], kings: [199, 1010, 376, 1225, 1132], ludo: [14, 1233, 376, 1448, 1355] },
  wide: { ice: [372, 92, 560, 332, 228], small: [568, 92, 806, 332, 228], letters: [814, 92, 1008, 332, 228], empress: [1016, 92, 1186, 332, 228], ludo: [372, 340, 568, 580, 476], kings: [576, 340, 754, 580, 476], nineteen: [762, 340, 968, 580, 476], hinge: [976, 340, 1186, 580, 476] },
};
const TINT = { ludo: ["#d9a77c", "#b9855a"], ice: ["#c9d6cd", "#9fb5ae"], kings: ["#c48f6c", "#9c6a48"], small: ["#e6cf94", "#c2a067"], letters: ["#cdbf94", "#a58d5c"], nineteen: ["#cdaca2", "#a37e6e"], hinge: ["#bdb48c", "#94825a"], empress: ["#b598aa", "#876879"] };
// stairs: [x, from the room below, to the room above]
const STAIRS = {
  tall: [[168, "ludo", "ice"], [222, "ludo", "kings"], [38, "ice", "small"], [352, "kings", "small"], [168, "small", "letters"], [222, "small", "nineteen"], [38, "letters", "hinge"], [352, "nineteen", "hinge"], [195, "hinge", "empress"]],
  wide: [[402, "ludo", "ice"], [604, "kings", "small"], [790, "nineteen", "small"], [1002, "hinge", "letters"], [1160, "hinge", "empress"]],
};
// doors between rooms on one floor: the wall's two edges, and how high the road goes through
const DOORS = { tall: [], wide: [[560, 568, 262, "#b4ad84"], [806, 814, 262, "#b0955f"], [568, 576, 510, "#a8764e"], [968, 976, 510, "#98795f"]] };
const sheets = {
  tall: { w: 390, h: 1890,
    at: { empress: [112, 270], hinge: [195, 493], letters: [103, 721], nineteen: [287, 721], small: [195, 939], ice: [103, 1167], kings: [287, 1167], ludo: [195, 1385], customs: [246, 1574], boat: [112, 1712] },
    roads: [[[112, 1712], [70, 1660], [120, 1610], [190, 1612], [246, 1574], [318, 1548], [330, 1494], [306, 1440], [262, 1404], [195, 1385]],
      [[195, 1385], [174, 1362], [168, 1340], [168, 1230], [162, 1200], [140, 1177], [103, 1167], [60, 1162], [38, 1132], [38, 1010], [44, 980], [90, 948], [195, 939]], [[195, 1385], [216, 1362], [222, 1340], [222, 1230], [228, 1200], [250, 1177], [287, 1167], [330, 1162], [352, 1132], [352, 1010], [346, 980], [300, 948], [195, 939]],
      [[195, 939], [174, 916], [168, 894], [168, 784], [162, 754], [140, 731], [103, 721], [60, 716], [38, 686], [38, 564], [44, 534], [90, 502], [195, 493]], [[195, 939], [216, 916], [222, 894], [222, 784], [228, 754], [250, 731], [287, 721], [330, 716], [352, 686], [352, 564], [346, 534], [300, 502], [195, 493]],
      [[195, 493], [195, 463], [195, 340], [188, 306], [156, 276], [112, 270]]] },
  wide: { w: 1200, h: 700,
    at: { boat: [92, 236], customs: [226, 588], ludo: [476, 512], ice: [470, 264], kings: [672, 512], small: [696, 264], letters: [888, 264], nineteen: [872, 512], hinge: [1082, 512], empress: [1084, 272] },
    roads: [[[92, 236], [58, 320], [100, 400], [176, 450], [196, 520], [226, 588], [256, 642], [326, 668], [392, 650], [372, 616], [338, 604], [336, 548], [396, 524], [476, 512]],
      [[476, 512], [428, 502], [404, 470], [402, 440], [402, 332], [412, 292], [470, 264], [560, 262], [620, 266], [696, 264]], [[476, 512], [560, 510], [672, 512], [630, 502], [606, 470], [604, 440], [604, 332], [618, 292], [696, 264]],
      [[696, 264], [800, 262], [888, 264], [950, 272], [996, 300], [1002, 340], [1002, 450], [1012, 486], [1082, 512]], [[696, 264], [760, 280], [788, 310], [790, 340], [790, 450], [806, 488], [872, 512], [970, 510], [1082, 512]],
      [[1082, 512], [1140, 500], [1158, 470], [1160, 440], [1160, 332], [1150, 300], [1122, 275], [1084, 272]]] },
};
// where the chairs stand until something happens: [x, feet, size], and the height of the plinth under them
const row = (xs, y, s, p = 13) => xs.map(x => [x, y - p, s, p]);
const HOME = {
  tall: [...Array.from({ length: 12 }, (_, i) => [29.1 + i * 30.17, 108, .58, 0]), ...row([42, 86, 130, 260, 304, 348], 1360, 1), [132, 1119, .95, 14], [167, 1123, .72, 10], ...row([222, 252, 282, 312], 1137, .6, 30), ...row([42, 84, 126, 264, 306, 348], 914, .72, 16), [232, 671, .92, 17], [292, 671, .92, 17], ...[226, 254, 282, 310].map(x => [x, 607, .62, 0]), ...row([40, 262, 306, 350], 468, 1), [110, 450, 1, 18]],
  wide: [...Array.from({ length: 12 }, (_, i) => [396 + i * 54, 82, .72, 0]), ...row([446, 492, 538], 481, 1), ...[446, 492, 538].map(x => [x, 402, .7, 0]), [486, 216, 1, 17], [526, 221, .8, 12], ...row([640, 670, 700, 730], 481, .62, 34), ...row([600, 633, 666, 712, 745, 778], 233, .72, 16), [838, 468, 1, 13], [918, 468, 1, 13], ...[832, 866, 900, 934].map(x => [x, 402, .7, 0]), ...[1034, 1062, 1100, 1128].map(x => [x, 402, .7, 0]), [1081, 466, .82, 14]],
};
// out of doors: the small ones on the grass, and the whole lot of them going home
const LAWN = { tall: [[176, 1512], [206, 1526], [236, 1510], [264, 1526], [182, 1550], [292, 1508]], wide: [[600, 640], [640, 656], [684, 642], [730, 658], [774, 644], [816, 660]] };

// ---------- things ----------
const plinth = (x, feet, s, h) => { const w = 19 * s + 4; return pen(box(x - w, feet + 3, x + w, feet + h), { fill: "#e6d8b4", w: 1.3, amp: .25 }) + pen(box(x - w - 2.5, feet, x + w + 2.5, feet + 4), { fill: CREAM, w: 1.2, amp: .2 }); };
const shelf = (x0, x1, y) => W(x0, y, x1, y + 5, "#a97a52", 1.3) + pens([[[x0 + 8, y + 5], [x0 + 8, y + 12], [x0 + 2, y + 5]], [[x1 - 8, y + 5], [x1 - 8, y + 12], [x1 - 2, y + 5]]], 1.2);
const letter = (x, y, r = 0, s = 1, c = "#f6ecd2") => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M-7-4.500H7V4.500H-7ZM-7-4.500 0 1 7-4.500" fill="${c}" stroke="${INK}" stroke-width="1" stroke-linejoin="round"/></g>`;
// a gull with the post
const bird = (x, y, s = 1, f = 1) => `<g transform="translate(${x} ${y}) scale(${s * f} ${s})">` + pen([[-15, -7], [-8, -9], [0, -1], [7, -10], [16, -9], [8, -4], [2, 4], [-3, 4]], { fill: "#f3ead2", w: 1.2, amp: .2 }) + line([[0, 4], [1, 9]], .9) + letter(1, 13, -8, .9) + "</g>";
const opening = (x, y0, y1, w) => pen([[x - w, y1], [x - w, y0 + w], ...arc(x, y0 + w, w, w, 180, 360, 8), [x + w, y1]], { fill: "#bcd3cd", w: 1.5, amp: .2 });
const bars = (x, y0, y1, w) => pens([[[x, y0], [x, y1]], [[x - w, y0 + w + 6], [x + w, y0 + w + 6]], [[x - w, y1 - 14], [x + w, y1 - 14]]], 1.1) + W(x - w - 3, y1, x + w + 3, y1 + 4, CREAM, 1.2);
const drape = (x, y, h, f, c) => pen([[x, y], [x + 15 * f, y], [x + 13 * f, y + h * .4], [x + 4 * f, y + h * .62], [x + 7 * f, y + h], [x, y + h]], { fill: c, w: 1.3, amp: .4 }) + pens([[[x + 5 * f, y + 2], [x + 4 * f, y + h * .5]], [[x + 10 * f, y + 2], [x + 8 * f, y + h * .4]]], .8, INK, .5);
const beam = (x, y0, y1, w0, w1) => flat([[x - w0, y0], [x + w0, y0], [x + w1, y1], [x - w1, y1]], "#fff0b8", .34);
const rope = (xs, y, slack) => xs.map(x => line([[x, y], [x, y - 15]], 2, GOLD) + line([[x - 4, y], [x + 4, y]], 2) + dot(x, y - 16, 2.2, GOLD)).join("") + xs.slice(1).map((x, i) => i === slack ? line([[xs[i], y - 14], [xs[i] + 3, y - 4], [xs[i] + 8, y], [xs[i] + 20, y + 1]], 2.6, RED) : line(arc((xs[i] + x) / 2, y - 14, (x - xs[i]) / 2, 7, 180, 0, 7), 2.6, RED)).join("");
const stair = (x, y0, y1, w = 14) => { const n = Math.round((y1 - y0) / 8.5), up = k => w - 3 * (1 - k); return pen([[x - up(0), y0], [x + up(0), y0], [x + w, y1], [x - w, y1]], { fill: "#eadbb6", w: 1.5, amp: .2 }) + pens(Array.from({ length: n - 1 }, (_, i) => { const k = (i + 1) / n; return [[x - up(k), y0 + (y1 - y0) * k], [x + up(k), y0 + (y1 - y0) * k]]; }), 1.1, INK, .8) + pens([[[x - w - 2, y1 - 14], [x - up(0) - 2, y0 + 2]], [[x + w + 2, y1 - 14], [x + up(0) + 2, y0 + 2]]], 1.8, DARK); };
const barge = (x, y, s) => lay(x, y, s, pen([[-46, -7], [46, -7], [37, 8], [-35, 8]], { fill: WOOD, w: 1.8 }) + line([[-41, -1], [42, -1]], 1) + pens([[[-52, 11], [-30, 13], [-8, 11]], [[12, 12], [34, 14], [54, 11]]], 1.1, "#2f4a44", .6));
const mast = (x, y, s, c) => lay(x, y, s, line([[-37, -6], [-37, -62]], 2.2) + pen([[-35, -58], [-12, -46], [-9, -32], [-35, -28]], { fill: c, w: 1.4 }) + pen([[-37, -62], [-27, -65], [-37, -69]], { fill: RED, w: 1.1, amp: .1 }));
// the night boat: room amidships, and a lamp astern
const ferryBack = (x, y, s) => lay(x, y, s, `<circle class="cv-flick" cx="-57" cy="-36" r="30" fill="url(#cpGlow)" opacity=".8"/>` + pens([[[-27, -12], [-27, -84]], [[36, -12], [36, -74]]], 2.6) + pen([[-24, -80], [-3, -62], [3, -40], [-24, -36]], { fill: "#eadcb8", w: 1.5 }) + pen([[-30, -78], [-49, -52], [-30, -36]], { fill: "#7fa287", w: 1.4 }) + pen([[39, -70], [56, -54], [60, -36], [39, -32]], { fill: "#eadcb8", w: 1.5 }) + pens([[[-20, -68], [-2, -56]], [[-20, -54], [1, -46]], [[42, -58], [57, -48]]], .9, INK, .4) + pen([[-27, -84], [-12, -89], [-27, -94]], { fill: PLUM, w: 1.2, amp: .1 }) + pens([[[-58, -12], [-58, -32]]], 2) + pen([[-62, -31], [-63, -39], [-57, -44], [-52, -39], [-53, -31]], { fill: "#ffd25e", w: 1.3, amp: .2 }));
const ferryFront = (x, y, s) => lay(x, y, s, pen([[-66, -17], [-48, -11], [46, -11], [68, -22], [55, 9], [-50, 9]], { fill: WOOD, w: 1.9 }) + pens([[[-59, -7], [60, -8]], [[-55, 1], [57, 0]]], 1) + [-36, -16, 4, 24, 44].map(i => dot(i, -2.500, 2.300, "#ffd25e", 1)).join("") + pens([[[-72, 12], [-50, 15], [-28, 12]], [[-14, 14], [10, 16], [32, 13]], [[46, 14], [64, 15], [78, 11]]], 1.2, "#2f4a44", .65));
const whale = (x, y, s) => lay(x, y, s, pens([arc(-2, -24, 7, 7, 200, 340, 5), arc(10, -24, 7, 7, 200, 340, 5), [[4, -14], [4, -25]]], 1.1, "#2f4a44", .8) + pen([[-24, 0], ...arc(0, 0, 22, 13, 190, 350, 9), [30, -4], [37, -14], [41, -7], [48, -9], [40, 0]], { fill: "#5f7f7d", w: 1.5, amp: .3 }) + dot(-14, -4, 1.2, INK, 0) + pens([[[-32, 3], [-12, 4], [8, 3]], [[18, 4], [44, 3]]], 1.1, "#2f4a44", .7));
const shed = (x, y, s, won) => lay(x, y, s, [-66, -40, -14, 12, 38, 64].map(i => line([[i, 4], [i, 22]], 2.8)).join("") + pen([[-76, 0], [76, 0], [76, 7], [-76, 7]], { fill: "#b88a5e", w: 1.5 }) + pens([-58, -36, -16, 6, 28, 50].map(i => [[i, 1], [i, 6]]), .9) +
  W(-60, -38, 12, 0, "#ddcb9d", 1.7) + pen([[-68, -38], [-52, -60], [4, -60], [20, -38]], { fill: GREEN, w: 1.8 }) + pens([[[-62, -46], [14, -46]], [[-57, -53], [9, -53]]], .8, INK, .45) + W(-52, -28, -36, -12, "#ffb94f", 1.3) + pens([[[-44, -28], [-44, -12]]], .9) + pen(box(-22, -30, 2, -1), { fill: "#5b3a20", w: 1.5 }) + W(-24, -15, 4, -11, CREAM, 1.2) +
  // the stamp, as large as a sign
  line([[-24, -60], [-24, -66]], 1.6) + pen(arc(-24, -76, 11, 11, 0, 345, 12), { fill: RED, w: 1.5, amp: .2 }) + pen([[-30, -72], [-31, -80], [-27, -77], [-24, -82], [-21, -77], [-17, -80], [-18, -72]], { fill: CREAM, w: 1, amp: .1 }) +
  line([[26, 0], [26, -30]], 2.6) + (won ? line([[26, -26], [44, -62]], 3.4, RED) + line([[32, -38], [36, -46]], 3.4, CREAM) : line([[26, -24], [72, -24]], 3.8, RED) + pens([[[38, -24], [46, -24]], [[56, -24], [64, -24]]], 3.8, CREAM)) + W(44, -13, 62, 0, "#a97a52", 1.3) + line([[44, -7], [62, -7]], 1));

// what hangs and stands in a room, behind the chairs. q: what has happened · k: tall or wide
const IN = {
  ludo: ([x0, y0, x1, , wl], q, k) => k === "tall" ? opening(84, y0 + 20, y0 + 62, 12) + bars(84, y0 + 20, y0 + 62, 12) + opening(306, y0 + 20, y0 + 62, 12) + bars(306, y0 + 20, y0 + 62, 12) + [[84, -1], [84, 1], [306, -1], [306, 1]].map(([x, f]) => drape(x + f * 20, y0 + 14, 50, -f, RED)).join("") : shelf(424, 560, 402),
  ice: ([x0, y0, x1, , wl], q, k) => { const x = k === "tall" ? 84 : 428, a = y0 + 16, b = wl - 26; return opening(x, a, b, 19) + [[-9, -18], [6, -30], [10, -10], [-4, -42]].map(([i, j]) => dot(x + i, b + j, 1.5, "#fff", 0)).join("") + W(x - 22, b, x + 22, b + 5, CREAM, 1.3) +
    // the sash, swung in: held by a stick, and later by a belt
    pen([[x + 19, a + 18], [x + 36, a + 26], [x + 36, b + 9], [x + 19, b]], { fill: "#dfeae2", w: 1.5, amp: .2 }) + pens([[[x + 27, a + 22], [x + 27, b + 4]], [[x + 19, a + 44], [x + 36, a + 51]]], 1) + drape(x - 30, a - 4, b - a - 2, 1, "#8fa9a4") +
    (q.ice ? pen([[x - 19, b - 27], [x + 34, b - 19], [x + 34, b - 13], [x - 19, b - 21]], { fill: "#7a4a26", w: 1.3, amp: .2 }) + W(x + 4, b - 27, x + 14, b - 14, GOLD, 1.2) + line([[x + 9, b - 21], [x + 16, b - 19]], 1.3) : line([[x - 16, b], [x + 31, b - 8]], 2.4, DARK)); },
  kings: ([x0, y0, x1, , wl], q, k) => (k === "tall" ? [222, 252, 282, 312] : [640, 670, 700, 730]).map((x, i) => W(x - 12, y0 + 12, x + 12, y0 + 16, DARK, 1) + pen([[x - 10, y0 + 16], [x + 10, y0 + 16], [x + 10, wl - 62], [x, wl - 54], [x - 10, wl - 62]], { fill: [RED, "#3d3a5c", PLUM, GREEN][i], w: 1.3, amp: .3 }) + pen([[x - 5, y0 + 34], [x - 6, y0 + 26], [x - 2, y0 + 30], [x, y0 + 24], [x + 2, y0 + 30], [x + 6, y0 + 26], [x + 5, y0 + 34]], { fill: GOLD, w: .9, amp: .1 })).join(""),
  small: ([x0, y0, x1, , wl], q, k) => { const c = (x0 + x1) / 2, xs = k === "tall" ? [84, 306] : [628, 752]; return beam(xs[0], y0 + 24, wl + 30, 12, 30) + xs.map(x => opening(x, y0 + 18, y0 + 58, 13) + bars(x, y0 + 18, y0 + 58, 13)).join("") + `<circle cx="${xs[0] + 4}" cy="${y0 + 32}" r="5" fill="#f3d57c" stroke="${INK}" stroke-width="1"/>` +
    [[x0 + 8, xs[0] - 18], [xs[0] + 18, xs[1] - 18], [xs[1] + 18, x1 - 8]].map(([a, b]) => { const n = Math.max(2, Math.round((b - a) / 14)), L = arc((a + b) / 2, y0 + 12, (b - a) / 2, 9, 180, 0, n); return line(L, 1) + L.slice(1, -1).map(([x, y], i) => pen([[x - 4, y], [x + 4, y], [x, y + 8]], { fill: [RED, GOLD, "#86a894", PLUM][i % 4], w: .9, amp: .1 })).join(""); }).join(""); },
  letters: ([x0, y0, x1, , wl], q, k) => { const L = k === "tall" ? 62 : 826, R = k === "tall" ? 182 : 984, n = Math.floor((R - L) / 15), d = (R - L) / n, T = y0 + 16; return W(L - 3, T - 3, R + 3, T + 45, "#a97a52", 1.6) + Array.from({ length: 3 * n }, (_, i) => { const x = L + (i % n) * d, y = T + (i / n | 0) * 14; return flat(box(x + 1, y + 1, x + d - 1, y + 13), "#5b3a20") + (rn() < (q.letters ? .22 : .85) ? flat([[x + 3, y + 12], [x + 3 + rn() * 3, y + 4], [x + d - 3, y + 3 + rn() * 3], [x + d - 3, y + 12]], "#f6ecd2") : ""); }).join("") + pens([[[L, T + 14], [R, T + 14]], [[L, T + 28], [R, T + 28]]], 1.1); },
  nineteen: ([x0, y0, x1, , wl], q, k) => (k === "tall" ? shelf(210, 328, 607) : shelf(814, 956, 402)),
  hinge: ([x0, y0, x1, , wl], q, k) => (k === "tall" ? beam(110, y0 + 2, wl + 8, 13, 42) + [262, 306, 350].map((x, i) => lay(x, y0 + 34, 1, W(-16, -13, 16, 13, GOLD, 1.4) + W(-12.5, -9.5, 12.5, 9.5, "#cfdccf", 1) + pen([[-12, 9], [-12, 3], [-4, -1 - i], [5, 2], [12, i - 1], [12, 9]], { fill: ["#a5a06e", "#cdb087", "#8fae9b"][i], w: 1, amp: .2 }) + [W(0, -5, 5, 3, CREAM, .9) + pen([[-2, -5], [2.5, -9], [7, -5]], { fill: RED, w: .9, amp: .1 }), line([[-5, -2], [-5, -7]], 1.2) + dot(-5, -7, 2.6, "#97946a", .9), pen([[2, 4], [9, 4], [8, 6], [3, 6]], { fill: WOOD, w: .8, amp: .1 }) + pen([[5, 3], [5, -5], [9, 2]], { fill: CREAM, w: .8, amp: .1 })][i])).join("") + W(66, wl - 52, 68.5, wl + 4, GOLD, 1) : shelf(1020, 1142, 402) + beam(1081, 408, wl + 8, 11, 38)),
  empress: ([x0, y0, x1, , wl], q, k) => { const t = k === "tall", c = t ? 262 : 1137; return (t ? [56, 340] : []).map(x => opening(x, y0 + 20, wl - 30, 15) + bars(x, y0 + 20, wl - 30, 15) + drape(x - 25, y0 + 12, 92, 1, PLUM) + drape(x + 25, y0 + 12, 92, -1, PLUM)).join("") +
    // the hill at home, made of what was left over
    lay(t ? 128 : 1060, t ? y0 + 52 : y0 + 46, t ? 1 : .86, W(-27, -24, 27, 18, GOLD, 1.5) + W(-22, -19, 22, 13, "#d9cda6", 1.1) + pen([[-22, 13], [-12, 3], [0, -5], [11, 2], [22, 13]], { fill: "#8a7a5a", w: 1.1, amp: .8 }) + pens([[[-7, 1], [-10, -7]], [[2, -4], [6, -12]], [[9, 2], [14, -5]], [[-2, 6], [-5, -1]], [[3, 7], [8, 3]]], 1.3)) + beam(c, y0 + 2, wl + 4, 16, 46); },
};
const LAST = { tall: [262, 224, 1.1, 24], wide: [1137, 200, .84, 33] };
// the four kings, once there is nothing left to be angry with: together, and low enough to look at
const LOW = { tall: 267, wide: 685 };
const FERRY = { tall: [292, 1742, .9], wide: [205, 132, .95] };
const FLEET = { tall: [[62, 1836, .84], [196, 1812, .84], [334, 1834, .84], [150, 1880, .84], [262, 1878, .84]], wide: [[226, 226, .84], [64, 96, .84], [236, 318, .84], [64, 436, .84], [226, 398, .84]] };
const ASHORE = { tall: [[30, 1504], [112, 1504], [140, 1514], [170, 1504], [198, 1518], [228, 1506], [256, 1520], [184, 1546], [288, 1508]], wide: [[420, 632], [452, 646], [484, 634], [516, 648], [548, 636], [580, 650], [612, 638], [644, 652], [676, 640]] };

// where chair i stands now: [x, feet, size]
function where(kind, i, q) {
  const H = HOME[kind][i], wl = id => ROOMS[kind][id][4], [fx, fy, fs] = FERRY[kind];
  if (i === OURS && (q.ours || q.all)) return [fx + 4 * fs, fy - 12 * fs, q.all ? .66 : .8];
  if (q.all) {
    if (i === TWELVE) return [fx + 32 * fs, fy - 12 * fs, .6]; const n = i > TWELVE ? i - 1 : i;
    if (n < 30) { const [x, y, s] = FLEET[kind][n / 6 | 0]; return [x + (-25 + (n % 6) * 12.600) * s, y - 7 * s - 1, .36]; }
    return [...ASHORE[kind][n - 30], .5];
  }
  if (i === OURS) return q.empress ? LAST[kind] : q.hinge ? [H[0] + (kind === "tall" ? 30 : -35), wl("hinge") + 11, H[2]] : H;
  if (i >= KING && i < KING + 4 && q.kings) return [LOW[kind] + (i - KING - 1.5) * 27, wl("kings") - 6, .62];
  if (i >= CHILD && i < CHILD + 6 && q.small) return [...LAWN[kind][i - CHILD], .7];
  return H;
}

function draw(kind, p) {
  const S = sheets[kind], R = ROOMS[kind], { w, h } = S, tall = kind === "tall", won = p.won || {}, end = p.endings || {}, q = { ...won, ours: end.ours, all: end.all };
  // the country first, so that it stays the same whatever happens indoors
  const G = all41(); seed(tall ? 103 : 127);
  const { items, add, strew } = ground(S, [...[...LAWN[kind], ...ASHORE[kind]].flatMap(([x, y]) => [[x, y - 8, 16], [x, y + 18, 13]]), ...(tall ? [[88, 1555, 74]] : [[104, 560, 80], [336, 480, 90], [336, 372, 34], [300, 660, 24], [360, 664, 24], [384, 628, 24], [350, 608, 24], [1128, 650, 36]])]);
  const coast = tall ? [[0, 1580], [60, 1592], [150, 1588], [200, 1622], [282, 1650], [340, 1626], [390, 1594]] : [[300, 0], [282, 70], [304, 160], [284, 250], [300, 340], [268, 420], [212, 470], [176, 566], [90, 582], [0, 574]], tail = tall ? "390 1890 0 1890" : "0 0", [dx, dy] = tall ? [0, 1] : [-1, -.6];
  const d = smooth(coast), sea = `<path d="${d}L${tail}Z" fill="#8fae9b" opacity=".8"/><path d="${d}L${tail}Z" fill="url(#cmNight)"/>` + [0, 7, 14].map(o => `<path d="${d}" fill="none" stroke="#2f4a44" stroke-width="${o ? 1 : 2.2}" opacity="${o ? .4 : .9}" transform="translate(${o * dx} ${o * dy})"/>`).join("");
  const night = `<defs><radialGradient id="cmRoom" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#fff0c0" stop-opacity=".3"/><stop offset=".55" stop-color="#e0b878" stop-opacity=".06"/><stop offset="1" stop-color="#4a2a10" stop-opacity=".3"/></radialGradient>${tall ? `<linearGradient id="cmNight" x1="0" y1="0" x2="0" y2="1"><stop offset=".25" stop-color="#26394c" stop-opacity="0"/><stop offset="1" stop-color="#26394c" stop-opacity=".62"/></linearGradient>` : `<radialGradient id="cmNight" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="520"><stop offset="0" stop-color="#26394c" stop-opacity=".68"/><stop offset="1" stop-color="#26394c" stop-opacity="0"/></radialGradient>`}</defs>`;
  if (tall) {
    strew(5, 16, 24, 1480, 376, 1560, (x, y) => knoll(x, y, .8)); strew(7, 8, 14, 1496, 380, 1570, (x, y) => cypress(x, y, .7)); strew(6, 7, 10, 1490, 380, 1560, tuft);
    for (const [x, y] of [[24, 1640], [166, 1670], [200, 1700], [36, 1712], [210, 1762], [366, 1690], [20, 1780], [350, 1778], [110, 1822], [300, 1800], [240, 1850], [44, 1872], [180, 1876], [370, 1862]]) add(wave(x, y));
    if (!q.all) add({ y: 1840, svg: whale(70, 1838, .9) }, compass(330, 1834, .66));
  } else {
    strew(6, 20, 400, 610, 1190, 690, (x, y) => knoll(x, y, 1)); strew(5, 18, 10, 610, 190, 690, (x, y) => knoll(x, y, .9)); strew(5, 12, 312, 20, 336, 360, (x, y) => knoll(x, y, .7)); strew(9, 10, 300, 30, 352, 390, (x, y) => pine(x, y, 1)); strew(14, 9, 390, 630, 1190, 694, (x, y) => cypress(x, y, .8)); strew(7, 9, 20, 610, 400, 694, (x, y) => tree(x, y, 1)); strew(12, 7, 20, 610, 1180, 690, tuft);
    for (const [x, y] of [[30, 40], [120, 30], [250, 50], [150, 190], [24, 176], [246, 180], [190, 290], [140, 350], [30, 370], [240, 360], [30, 470], [110, 470], [130, 520], [40, 530], [180, 400], [270, 210]]) add(wave(x, y, 1.1));
    if (!q.all) add({ y: 440, svg: whale(46, 452, .9) }); add(compass(1128, 650, .8));
  }
  // the house, from the outside. (Sown afresh at every step: nothing that changes may make the rest wobble.)
  seed(61);
  const [x0, y0, x1, y1] = tall ? [6, 60, 384, 1456] : [364, 32, 1194, 588], mid = tall ? 195 : 1101, rise = tall ? 62 : 90;
  const stepsAt = (x, y, n, a) => Array.from({ length: n }, (_, i) => W(x - a - i * 5, y + i * 6, x + a + i * 5, y + i * 6 + 6, i % 2 ? "#cbb88c" : STONE, 1.2)).join("");
  // the hill it stands on: two brows, with the grass combed down them
  const brow = (pts, n, fill) => { const c = smooth(pts), [l, t] = pts[0], [e, b] = pts.at(-1); return `<path d="${c}L${e} ${h}L${l} ${h}Z" fill="${fill}" opacity=".5"/><path d="${c}" fill="none" stroke="${INK}" stroke-width="1.5" opacity=".8"/>` + pens(Array.from({ length: n }, (_, i) => { const u = (i + .3 + rn() * .5) / n * (pts.length - 1), k = Math.floor(u), f = u - k, x = pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f, y = pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f + 5; return [[x, y], [x - 4 - rn() * 3, y + 9 + rn() * 5]]; }), .9, INK, .45); };
  let hall = tall ? brow([[0, 1484], [90, 1470], [200, 1478], [300, 1470], [390, 1482]], 22, "#cdb47c") + brow([[0, 1562], [60, 1548], [150, 1552], [236, 1538], [330, 1540], [390, 1556]], 16, "#c2aa72") : brow([[252, 640], [276, 612], [312, 596], [420, 592], [800, 600], [1200, 594]], 44, "#cdb47c") + brow([[252, 700], [330, 682], [480, 662], [700, 674], [940, 658], [1200, 668]], 26, "#c2aa72");
  const land = hall.length, turret = (x, y, c, k = 1) => lay(x, y, k, W(-13, -26, 13, 0, STONE, 1.5) + pen([[-17, -26], [0, -52], [17, -26]], { fill: c, w: 1.5 }) + pen([[-4, -6], [-4, -14], [0, -19], [4, -14], [4, -6]], { fill: "#5b3a20", w: 1.1, amp: .1 }) + line([[0, -52], [0, -60]], 1.3) + pen([[0, -60], [11, -57], [0, -53]], { fill: c, w: 1, amp: .1 }));
  hall += (tall ? turret(26, 62, PLUM) + turret(364, 62, GREEN) + turret(98, 62, RED, .74) + turret(292, 62, RED, .74) : turret(390, 34, PLUM, .55) + turret(690, 34, RED, .55) + turret(990, 34, GREEN, .55)) +
    pen([[mid - (tall ? 46 : 66), rise], ...arc(mid, rise - 4, tall ? 42 : 62, tall ? 34 : 50, 180, 360, 14), [mid + (tall ? 46 : 66), rise]], { fill: GREEN, w: 1.8 }) + [-.5, 0, .5].map(k => line([[mid + k * (tall ? 62 : 92), rise - 4], [mid + k * (tall ? 34 : 50), rise - (tall ? 34 : 48)]], 1, INK, .5)).join("") + line([[mid, rise - (tall ? 38 : 54)], [mid, rise - (tall ? 52 : 72)]], 1.6) + dot(mid, rise - (tall ? 44 : 62), 4, GOLD, 1.2);
  hall += tall ? pen(box(x0, y0, x1, y1), { fill: "#e0d0a8", w: 2.2, amp: .5 }) : pen([[x0, y0], [1014, y0], [1014, 84], [x1, 84], [x1, y1], [x0, y1]], { fill: "#e0d0a8", w: 2.2, amp: .5 });
  // the loggia
  const A = HOME[kind].slice(0, 12).map(c => c[0]), ay = HOME[kind][0][1], ar = tall ? 12.5 : 22;
  hall += A.map(x => pen([[x - ar, ay + 1], [x - ar, ay - (tall ? 28 : 26)], ...arc(x, ay - (tall ? 28 : 24), ar, tall ? 12 : 17, 180, 360, 7), [x + ar, ay + 1]], { fill: "#b98f68", w: 1.3, amp: .2 })).join("") + line([[x0, ay + 2], [tall ? x1 : 1014, ay + 2]], 1.6);
  if (!tall) hall += W(302, 404, 368, 588, STONE, 1.8) + pen([[296, 404], [335, 356], [374, 404]], { fill: PLUM, w: 1.8 }) + line([[335, 356], [335, 340]], 1.5) + pen([[335, 340], [352, 345], [335, 350]], { fill: GOLD, w: 1.1, amp: .1 }) + opening(335, 424, 456, 9) + pen([[312, 588], [312, 530], ...arc(336, 530, 24, 26, 180, 360, 9), [360, 588]], { fill: "#8a6340", w: 1.8 }) + pens([[[306, 420], [314, 420]], [[306, 470], [318, 470]], [[352, 482], [364, 482]], [[308, 500], [316, 500]]], .9, INK, .4) + stepsAt(336, 588, 3, 28);
  // the rooms
  const room = id => { const [a, b, c, e, wl] = R[id], [wall, floor] = TINT[id], cx = (a + c) / 2, n = Math.round((c - a) / 24);
    return pen(box(a, b, c, e), { fill: floor, w: 2, amp: .5 }) + pen([[a + 9, b + 6], [c - 9, b + 6], [c - 9, wl], [a + 9, wl]], { fill: wall, w: 1.3, amp: .3 }) + pens([[[a, b], [a + 9, b + 6]], [[c, b], [c - 9, b + 6]], [[a, e], [a + 9, wl]], [[c, e], [c - 9, wl]]], 1.1) + flat([[a, b], [a + 9, b + 6], [a + 9, wl], [a, e]], INK, .16) + flat([[c, b], [c - 9, b + 6], [c - 9, wl], [c, e]], INK, .1) +
      (id === "ludo" || id === "empress" ? [1, 2, 3].map(i => { const k = (i / 4) ** 1.3, y = wl + (e - wl) * k; return [[a + 9 - 9 * k, y], [c - 9 + 9 * k, y]]; }) : [1, 2, 3, 4, 5].map(i => { const k = (i / 6) ** 1.2, y = wl + (e - wl) * k, o = a + 20 + (i * 67) % (c - a - 80); return [[o, y], [o + 46, y]]; })).map(l => pens([l], .9, INK, .3)).join("") +
      (id === "ludo" || id === "empress" ? pens(Array.from({ length: n - 1 }, (_, i) => { const x = a + (c - a) * (i + 1) / n; return [[cx + (x - cx) * .95, wl], [x, e]]; }), .9, INK, .3) : "") + line([[a + 9, wl - 5], [c - 9, wl - 5]], .9, INK, .45) + `<rect x="${a}" y="${b}" width="${c - a}" height="${e - b}" fill="url(#cmRoom)"/>`; };
  hall += Object.keys(R).map(room).join("") + Object.keys(R).map((id, i) => (seed(200 + i), IN[id](R[id], q, kind))).join(""); seed(62);
  hall +=
    DOORS[kind].map(([a, b, y, f]) => flat([[a - 8, y - 34], [b + 8, y - 34], [b + 5, y + 26], [a - 5, y + 26]], f) + pens([[[a - 8, y - 34], [b + 8, y - 34]], [[a - 5, y + 26], [b + 5, y + 26]]], 2) + pens([[[a + 1, y - 33], [a + 1, y + 25]], [[b - 1, y - 33], [b - 1, y + 25]]], .9, INK, .4)).join("") + STAIRS[kind].map(([x, lo, hi]) => stair(x, R[hi][3] - 12, R[lo][4] + 7)).join("") + (tall ? stepsAt(312, 1450, 3, 26) : "");
  seed(63);
  // plinths: all of them stay, whoever has left
  if (q.kings) hall += plinth(LOW[kind], R.kings[4] - 6, 2.6, 11);
  hall += HOME[kind].map(([x, y, s, ph], i) => ph && !(q.kings && i >= KING && i < KING + 4) ? plinth(x, y, s, ph) + (i === TWELVE ? lay(x, y, .9, tag(12)) : i === LUDO ? lay(x, y, .9, tag(19)) : "") : "").join("");
  if (q.hinge || q.ours || q.all) { const [x, y, s] = HOME[kind][OURS]; hall += [-14, -6, 7, 15].map(i => line([[x + i * s, y - 1], [x + i * s, y - 4]], 1.6, "#5c6468")).join(""); }
  { const [x, y, s, ph] = LAST[kind]; hall += plinth(x, y, s * 1.5, ph) + plinth(x, y - 5, s * 1.2, 7); }
  G.forEach((svg, i) => { const [x, y, s] = where(kind, i, q); add({ y, svg: `<g class="cm-chair" transform="translate(${+x.toFixed(1)} ${+y.toFixed(1)}) scale(${s})">${svg}</g>` }); });
  // in front of the chairs: Ludo's ropes, and the post
  const front = (y, svg) => items.push({ y, svg }); seed(77);
  { const wl = R.ludo[4]; front(wl + 20, tall ? rope([24, 64, 108, 148], wl + 17, q.ludo ? 2 : -1) + rope([242, 282, 326, 368], wl + 17, -1) : rope([424, 469, 515, 558], wl + 17, q.ludo ? 2 : -1)); }
  { const wl = R.nineteen[4], x = HOME[kind][LUDO][0]; front(wl + 20, rope([x - 21, x + 21], wl + 17, q.nineteen && !q.all ? 0 : -1)); }
  { const [a, , c, , wl] = R.letters, l = tall ? 64 : 826, r = tall ? 184 : 984, n = q.letters ? 8 : 28, top = q.letters ? 14 : 50, c0 = (l + r) / 2, half = (r - l) / 2; let s = "";
    s += pen([[l, wl + 8], [l + half * .3, wl + 4 - top * .55], [c0 - half * .2, wl + 4 - top], [c0 + half * .35, wl + 4 - top * .8], [r - half * .2, wl + 4 - top * .35], [r, wl + 8]], { fill: "#e9dab2", w: 1.3, amp: 1 });
    for (let i = 0; i < n; i++) { const t = -1 + 2 * ((i * .618) % 1), y = (i / n); s += letter(c0 + t * half * .88, wl + 7 - y * top * (1 - Math.abs(t) * .8), tilt(), .95, i % 7 === 3 ? "#e6c3ae" : i % 5 === 2 ? "#dfe3d2" : undefined); }
    front(wl + 10, s); }
  seed(78); if (q.letters) for (const [x, y, s, f] of tall ? [[92, 1480, .7, -1], [362, 1560, .8, 1], [182, 1664, .9, -1], [364, 1664, .8, -1]] : [[272, 176, .9, -1], [112, 50, .8, -1], [26, 168, .75, -1], [150, 306, .8, -1]]) front(3000, bird(x, y, s, f));
  // on the quay and at sea
  seed(79);
  front(tall ? 1560 : 568, tall ? shed(84, 1568, .92, won.customs) : shed(100, 574, 1, won.customs));
  const [fx, fy, fs] = FERRY[kind]; seed(80); front(fy - 30, ferryBack(fx, fy, fs)); front(fy, ferryFront(fx, fy, fs));
  if (q.all) FLEET[kind].forEach(([x, y, s], i) => { front(y - 9, mast(x, y, s, ["#eadcb8", "#7fa287", "#d9a98c", "#eadcb8", "#a98cdc"][i])); front(y, barge(x, y, s)); });
  const under = night + paper(S) + stains(w, h, 10) + (tall ? wash("cmA", "#2f7a53", 200, 1500, 260, 120, .25) : wash("cmA", "#2f7a53", 640, 660, 520, 120, .25) + wash("cmB", "#6a4d99", 1000, 60, 320, 160, .2)) + hall.slice(0, land) + sea + hall.slice(land);
  // every line here has round ends: said once, it saves a fifth of the sheet
  return sheetOf(S, under, items).replaceAll(ROUND[0], "").replaceAll(ROUND[1], "").replace(/(\d)\.0(?!\d)/g, "$1").replace("<svg ", `<svg${ROUND[0]} `);
}
const ROUND = [' stroke-linejoin="round" stroke-linecap="round"', ' stroke-linecap="round" stroke-linejoin="round"'];
const tilt = () => Math.round((rn() - .5) * 70);
export { sheets, draw };

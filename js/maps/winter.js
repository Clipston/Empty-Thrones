// The Winter Road: the same paper in the cold. North past the last post, over the frozen river, to a village nobody counted, because it lay in the fold of the map.
// The fold is a flap of the paper's own back (stage 0: shut, 1: half open, once the post is read or the pass is clear, 2: all the way, once the gate is won).
import { INK, rn, seed, jit, trace, pen, arc, box, at, W, line, post, goose, ground, sheetOf, stains, wash, smooth, compass } from "./pen.js";

const SNOW = "#f7f5ec", COLD = "#4f6a76", DARK = "#44525c", LIT = "#ffc35a", WOOD = "#8a6544", BEAM = "#6b452a";
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], dot = (x, y, r, fill, w = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="${w}"/>`;
// many short strokes in one path
const marks = (list, w = .9, ink = COLD, op = .5) => `<path d="${list.map(p => trace(p, .4)).join("")}" fill="none" stroke="${ink}" stroke-width="${w}" stroke-linecap="round" opacity="${op}"/>`;
const shade = (x, y, dx, dy, n, sx, sy, op) => marks(Array.from({ length: n }, (_, i) => [[x + i * sx, y + i * sy], [x + i * sx + dx, y + i * sy + dy]]), .9, COLD, op);
const glow = (x, y, r, op = .7) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#cpGlow)" opacity="${op}"/>`;
const win = (x, y, w, h, on) => (on ? glow(x, y - h / 2, w * 1.5, .6) : "") + W(x - w / 2, y - h, x + w / 2, y, on ? LIT : DARK, 1.2) + marks([[[x, y - h], [x, y]], [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2]]], .9, INK, .9) + line([[x - w / 2 - 1, y], [x + w / 2 + 1, y]], 2.2, SNOW);
const puff = (x, y, n = 3) => Array.from({ length: n }, (_, i) => pen(arc(x + 4 + i * 8, y - 7 - i * 10, 5.5 + i * 2.4, 4.6 + i * 1.9, 120, 400, 9), { fill: "rgba(122,134,140,.26)", close: false, w: 1.1, op: .7 })).join("");
// a roof with snow on it: eaves at y from a to b, ridge at t from c to d; k: how far down the snow comes
const roof = (a, b, y, c, d, t, fill, k = .76) => { const l = mix([c, t], [a, y], k), r = mix([d, t], [b, y], k), n = Math.max(3, Math.round((r[0] - l[0]) / 9));
  return pen([[a, y], [c, t], [d, t], [b, y]], { fill, w: 1.7 }) + pen([[l[0] - 2, l[1] + 1], [c - 2, t - 3], [d + 2, t - 3], [r[0] + 2, r[1] + 1], ...Array.from({ length: n - 1 }, (_, i) => [r[0] + (l[0] - r[0]) * (i + 1) / n, r[1] + (i % 2 ? -1 : 3.5) + jit(1)])], { fill: SNOW, w: 1.3, amp: .5 }) + shade(d - 2, t + 2, 4, (y - t) * .28, 3, -6, 0, .4); };
const stack = (x, y, h, on, w = 10) => (on ? puff(x, y - h - 2) : "") + W(x - w / 2, y - h, x + w / 2, y, "#9d7a5e", 1.4) + pen([[x - w / 2 - 2, y - h], [x - w / 2, y - h - 4], [x + w / 2, y - h - 4], [x + w / 2 + 2, y - h]], { fill: SNOW, w: 1.1, amp: .3 });
// a bank of snow: a line on top and none below
const bank = (pts, w = 1.3, fill = SNOW) => { const d = smooth(pts); return `<path d="${d}Z" fill="${fill}"/><path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round"/>`; };
const letter = (x, y, r = -8) => `<g transform="translate(${x} ${y}) rotate(${r})">` + W(-7, -9, 7, 0, "#fbf3dc", 1.1) + line([[-7, -9], [0, -4], [7, -9]], .9) + `<circle cy="-3.500" r="1.900" fill="#a32a1d"/></g>`;
const lampOn = (x, y, h, on) => (on ? glow(x, y - h - 5, 17, .9) : "") + line([[x, y], [x, y - h]], 2.2) + pen([[x - 4, y - h], [x - 5, y - h - 8], [x, y - h - 12], [x + 5, y - h - 8], [x + 4, y - h]], { fill: on ? "#ffd25e" : DARK, w: 1.3, amp: .2 }) + line([[x - 4, y - h - 10], [x, y - h - 13], [x + 4, y - h - 10]], 2.2, SNOW);
const HAT = { // on a head at 0,0
  cap: c => pen([[-5.500, -1], [-5, -6], [4, -7], [5, -2], [9, -1]], { fill: c, w: 1.1, amp: .2 }), straw: () => pen([[-10, -2], [-4.500, -3], [-4, -8], [4, -8], [4.500, -3], [10, -2]], { fill: "#dcb765", w: 1.1, amp: .2 }), cloth: () => pen([[-6, 2], [-7, -3], [0, -9], [7, -3], [6, 2], [0, -3]], { fill: "#fbf6ea", w: 1.1, amp: .2 }),
  velvet: c => pen([[-6, -1], [-7, -5], [3, -8], [8, -4], [6, -1]], { fill: c, w: 1.1, amp: .2 }) + line([[4, -7], [9, -12]], 1.3, "#8d2f22"), hood: c => pen([[-6, 5], [-6.500, -3], [0, -8], [6, -3], [3, -3], [-2, 0], [-3, 5]], { fill: c, w: 1.1, amp: .2 }), wool: c => pen([[-5.500, -1], [-4, -6], [4, -6], [5.500, -1]], { fill: c, w: 1.1, amp: .2 }) + dot(0, -8, 2, "#f0e2bd"), felt: c => pen([[-9, -2], [-5, -3], [-4, -8], [4, -8], [5, -3], [9, -2]], { fill: c, w: 1.1, amp: .2 }) + line([[-4, -4], [4, -4]], 1.6, "#8d2f22"), none: () => "" };
// somebody small, standing at x,y; lean in degrees, arm: where the hand is
const folk = (x, y, coat, skin, hat, hc, { lean = 0, flip = 1, arm, scarf, s = 1, fat = 1, legs = true } = {}) => `<g transform="translate(${x} ${y}) rotate(${lean}) scale(${s * flip} ${s})">` + (legs ? marks([[[-2.500, -7], [-3, 0], [-1, 0]], [[2.500, -7], [3, 0], [5, 0]]], 2, INK, 1) : "") + pen([[-6 * fat, -6], [-6.500 * fat, -17], [-3, -21], [3, -21], [6.500 * fat, -17], [6 * fat, -6]], { fill: coat, w: 1.3, amp: .3 }) + (arm ? line([[2, -17], arm], 3.2, INK) + line([[2, -17], arm], 1.6, coat) : "") + (scarf ? line([[-4, -21], [4, -21]], 2.6, scarf) + line([[-3, -21], [-8, -16]], 2, scarf) : "") + `<g transform="translate(0 -26)">` + dot(0, 0, 4.800, skin, 1.2) + HAT[hat](hc) + "</g></g>";
// the dog
const dog = (x, y, s = 1, lies, flip = 1) => at(x, y, 1, `<g transform="scale(${s * flip} ${s})">` + (lies ? pen([[-14, 0], [-17, -5], [-10, -9], [0, -9], [6, -8], [8, -12], [14, -13], [19, -8], [18, -4], [12, -2], [14, 0]], { fill: "#a88963", w: 1.3, amp: .9 }) + line([[8, -11], [7, -6]], 2.4, BEAM) + `<circle cx="18.500" cy="-7" r="1.500" fill="${INK}"/>` + line([[12, -8], [15, -8]], 1)
  : pen([[-11, 0], [-14, -3], [-20, -8], [-13, -6], [-8, -15], [0, -20], [0, -27], [6, -31], [12, -28], [19, -25], [18, -21], [11, -20], [9, -12], [9, 0], [5, 0], [3, -7], [-1, 0]], { fill: "#a88963", w: 1.3, amp: 1 }) + line([[2, -28], [0, -20]], 2.8, BEAM) + `<circle cx="18.500" cy="-24" r="1.600" fill="${INK}"/><circle cx="10" cy="-25.500" r="1.100" fill="${INK}"/>`) + "</g>");

// ---------- what happens where: (x, y, size, lit, won) ----------
const postL = (x, y, s, on, won, p) => { const left = 9 - Math.min(9, Object.keys(p.won).length); return at(x, y, s,
  stack(-26, -56, 22, on, 11) + W(-56, -40, 36, 0, "#b08a62", 1.6) + marks([-32, -24, -16, -8].map(h => [[-55, h], [35, h]]), .9, INK, .45) + roof(-66, 46, -38, -46, 26, -74, "#9a5228") +
  win(-37, -13, 15, 15, on) + win(-15, -13, 15, 15, on) + pen([[4, 0], [4, -26], [22, -26], [22, 0]], { fill: "#7d2a1f", w: 1.5 }) + W(8, -14, 18, -10, "#e2ac3a", 1) +
  // the horn on its sign
  post(56, 0, 66, 4) + line([[56, -62], [82, -62]], 2.4) + line([[56, -64], [82, -64]], 2.2, SNOW) + marks([[[63, -61], [63, -52]], [[78, -61], [78, -52]]], 1, INK, 1) + W(58, -52, 84, -33, "#a33b26", 1.4) + pen(arc(70, -42, 5, 5, 0, 350, 10), { w: 2.2, ink: "#f0cf6a" }) + line([[74, -46], [80, -49]], 2.6, "#f0cf6a") +
  bank([[-84, 3], [-64, -5], [-50, 1], [-20, 0], [2, 2], [30, -1], [52, -4], [84, 3]]) +
  // what has still to be delivered
  pen([[-82, 2], [-86, -14], [-79, -23], [-70, -23], [-62, -14], [-66, 2]], { fill: "#c7a878", w: 1.5 }) + line([[-80, -21], [-69, -21]], 1.6) + [[-79, -24, -18], [-71, -25, 14], [-75, -27, 2]].slice(0, Math.ceil(left / 3)).map(a => letter(...a)).join("") + [[36, 5, 6], [48, 6, -12], [41, 0, -4], [30, 7, 18], [54, 1, 16], [44, -5, 8]].slice(0, Math.ceil(left * .66)).map(a => letter(...a)).join("")); };

const ferryL = (x, y, s, on, won) => at(x, y, s,
  marks([[[-96, 16], [-40, 15]], [[-92, 20], [-44, 20]], [[-76, 24], [-30, 22]]], 1.4, "#fff", .9) + marks([[[-90, 18], [-46, 18]], [[48, 21], [78, 23], [90, 20]], [[78, 23], [84, 30]]], 1, COLD, .6) +
  folk(-55, 17, "#5d4183", "#a8764e", "hood", "#3a2a55", { lean: 17, arm: [13, -14] }) +
  pen([[-38, -3], [56, -3], [44, 15], [-26, 15]], { fill: "#9a6a40", w: 1.8 }) + marks([[[-34, 3], [52, 3]], [[-30, 9], [48, 9]]], 1, INK, .7) + [-32, -14, 4, 22, 40].map(i => line([[i, -3], [i, -16]], 1.7)).join("") + line([[-35, -16], [44, -16]], 2) + line([[-34, -18], [43, -18]], 2, SNOW) +
  folk(12, 0, "#6b4c98", "#7a5032", "none", "", { legs: false, arm: [11, -24] }) + pen([[7, -24], [8, -14], [12, -10], [16, -15], [17, -24]], { fill: "#f3efe4", w: 1.1, amp: .3 }) + line([[23, -24], [23, -45]], 1.6) + (on ? glow(28, -40, 20, .95) : "") + line([[23, -45], [28, -45]], 1.5) + pen([[24, -36], [24, -43], [32, -43], [32, -36]], { fill: on ? "#ffd25e" : DARK, w: 1.2, amp: .2 }) +
  // ice thrown up at the bow
  [[60, 12, 5], [68, 16, 4], [63, 5, 3]].map(([a, b, r]) => pen([[a - r, b + 2], [a - 1, b - r], [a + r, b], [a + 1, b + 3]], { fill: "#eaf3f5", w: 1, ink: COLD, amp: .2 })).join("") + (won ? letter(-24, -4, -6) : ""));

const sledgeL = (x, y, s, on, won) => at(x, y, s,
  marks([[[-86, 3], [-62, 2]], [[-88, 7], [-60, 7]], [[-84, 11], [-64, 11]]], 1.2, COLD, .45) +
  folk(-58, 5, "#b0653a", "#eebd8e", "straw", "", { lean: 8, arm: [13, -16] }) +
  // the sledge, the blankets, and who sits on them
  line([[-44, 6], [24, 6], [36, 2], [38, -8], [32, -13], [28, -9]], 2.8, BEAM) + [-34, -8, 16].map(i => line([[i, 5], [i + 1, -7]], 2.2, BEAM)).join("") + W(-46, -11, 28, -6, WOOD, 1.5) +
  pen([[-44, -11], [-45, -21], [-34, -25], [-8, -24], [14, -25], [22, -20], [21, -11]], { fill: "#8d2f22", w: 1.5 }) + pen([[-38, -24], [-36, -32], [-10, -35], [12, -31], [14, -24], [-10, -21]], { fill: "#6d5394", w: 1.4 }) + pen([[-30, -33], [-28, -39], [-8, -41], [6, -37], [6, -31], [-12, -30]], { fill: "#3c7a57", w: 1.4 }) + marks([[[-40, -17], [18, -17]], [[-30, -24], [-30, -12]], [[-14, -23], [-14, -12]], [[4, -23], [4, -12]]], 1.2, "#f0cf9a", .7) +
  goose(-10, -36, 1.18, 1, "#fdf8ea") + line([[-4, -55], [5, -55]], 3.4, "#a33b26") + line([[-3, -55], [-8, -46]], 2.6, "#a33b26") +
  (won ? line([[32, -8], [60, -3], [90, 4], [104, 3]], 1.5) + pen(arc(108, 3, 6, 3, 0, 350, 9), { w: 1.5 }) + folk(18, -8, "#2c6b49", "#dcb48e", "velvet", "#2c6b49", { fat: 1.35, legs: false }) + letter(-34, -24, 8)
    : line([[32, -8], [56, -10], [75, -13]], 1.5) + folk(80, 6, "#2c6b49", "#dcb48e", "velvet", "#2c6b49", { lean: 16, flip: 1, fat: 1.35, arm: [-9, -13] })) +
  bank([[-20, 12], [10, 9], [40, 11]], .9));

const smithyL = (x, y, s, on, won) => at(x, y, s,
  (on ? puff(32, -106, 4) : "") + W(20, -104, 44, -40, "#8f8b86", 1.6) + marks([[[22, -94], [32, -94]], [[32, -84], [42, -84]], [[24, -74], [34, -74]]], .9, INK, .5) + pen([[17, -104], [20, -109], [44, -109], [47, -104]], { fill: SNOW, w: 1.2 }) +
  W(-56, -44, 54, 0, "#a7a198", 1.7) + marks([[[-54, -32], [-44, -32]], [[-50, -20], [-38, -20]], [[40, -30], [52, -30]], [[38, -14], [50, -14]], [[-52, -8], [-42, -8]], [[-20, -40], [-8, -40]], [[20, -40], [32, -40]]], .9, INK, .5) + roof(-66, 64, -42, -44, 42, -80, "#4b4440") +
  pen([[-32, 2], [-32, -20], ...arc(-5, -20, 27, 15, 180, 360, 9), [22, 2]], { fill: "#2c1a12", w: 1.8 }) + `<path d="M-28 1V-18a23 13 0 0 1 46 0V1Z" fill="url(#cpForge)" opacity="${on ? 1 : .35}"/>` +
  // anvil and hammer, in front of the fire
  pen([[-20, -12], [-4, -12], [6, -15], [4, -9], [-3, -7], [-2, -2], [3, 1], [-16, 1], [-11, -2], [-11, -7], [-19, -8]], { fill: "#4a4d52", w: 1.3, amp: .2 }) + line([[-16, -14], [-6, -19]], 2, BEAM) + pen([[-9, -21], [-3, -23], [-1, -18], [-7, -16]], { fill: "#6d7075", w: 1.1, amp: .1 }) +
  `<path d="M34-28v-7a6 6 0 0 1 12 0v7" fill="none" stroke="${INK}" stroke-width="4.400"/><path d="M34-28v-7a6 6 0 0 1 12 0v7" fill="none" stroke="#c9a24b" stroke-width="2"/>` +
  // the pattern of a good gate
  `<g transform="translate(-76 3) rotate(-9)">` + line([[-11, 0], [-11, -36], ...arc(0, -36, 11, 9, 180, 360, 6), [11, 0]], 2.2, "#3a3d42") + marks([[[-4, 0], [-4, -43]], [[4, 0], [4, -43]], [[-11, -8], [11, -8]], [[-11, -28], [11, -28]]], 1.6, "#3a3d42", 1) + pen(arc(0, -18, 4, 4, 0, 350, 8), { w: 1.4, ink: "#3a3d42" }) + "</g>" +
  bank([[-98, 4], [-78, -1], [-60, 3], [-34, 4], [-24, -1], [-6, 3], [14, 0], [30, 4], [56, -3], [72, -1], [86, 4]]) + W(60, -18, 76, 0, WOOD, 1.4) + line([[60, -12], [76, -12]], 1) + pen([[58, -18], [62, -23], [74, -23], [78, -18]], { fill: SNOW, w: 1.1, amp: .3 }) + (won ? letter(48, 2, 10) : ""));

const bedL = (x, y, s, on, won, p) => at(x, y, s,
  stack(-34, -62, 22, on) + pen([[-58, 0], [-58, -46], [0, -86], [58, -46], [58, 0]], { fill: WOOD, w: 1.7 }) + pen([[-51, -3], [-51, -44], [0, -78], [51, -44], [51, -3]], { fill: on ? "#e3b878" : "#8d7355", w: 1.3 }) + marks([[[-50, -40], [-18, -40]], [[16, -40], [50, -40]], [[-50, -50], [-40, -50]], [[24, -56], [33, -56]]], .9, INK, .3) +
  // three hats, and one bed
  marks([[[-28, -45], [28, -45]]], 2, BEAM, 1) + `<g transform="translate(-19 -42) scale(.8)">${HAT.felt("#77633f")}</g><g transform="translate(0 -42) scale(.8)">${HAT.velvet("#b0602f")}</g><g transform="translate(19 -42) scale(.8)">${HAT.cap("#2c3f5a")}</g>` +
  line([[-35, -4], [-35, -33]], 2.6, BEAM) + line([[33, -4], [33, -24]], 2.6, BEAM) + dot(-35, -34, 2.400, "#c9a24b") + dot(33, -25, 2.400, "#c9a24b") + pen([[-32, -17], [-31, -24], [-18, -24], [-16, -17]], { fill: "#fbf6ea", w: 1.2 }) + pen([[-34, -7], [-34, -17], [-17, -19], [-4, -25], [10, -22], [22, -24], [31, -18], [32, -7]], { fill: "#a33b26", w: 1.4 }) + [[-12, "#e2c15c"], [2, "#3c7a57"], [16, "#e9d9b6"]].map(([i, c]) => W(i - 5, -18, i + 5, -9, c, .9)).join("") +
  W(-51, -4, 51, 0, BEAM, 1.2) + (on ? glow(44, -30, 22, .9) : "") + W(40, -26, 49, -23, BEAM, 1) + W(43, -32, 46, -26, "#f3ead2", .9) + (on ? `<path d="M44.500-39q3 4 0 6q-3-2 0-6Z" fill="#ffd25e" stroke="#b5581f" stroke-width=".8"/>` : "") +
  pen([[-66, -42], [0, -90], [66, -42], [58, -40], [0, -80], [-58, -40]], { fill: SNOW, w: 1.5 }) + bank([[-90, 4], [-72, -6], [-58, 0], [-30, 2], [30, 2], [58, 0], [74, -5], [90, 4]]) +
  // whoever lost the bed
  (won ? (p.won.laid ? "" : dog(-4, 10, 1.25, true).svg) + `<g transform="translate(26 11)">${p.won.laid ? "" : HAT.felt("#77633f")}</g>` + letter(70, 3, -10) : [[62, 3], [73, 5], [84, 4]].map(([a, b]) => pen([[a - 3, b - 8], [a + 1, b - 8], [a + 1, b - 3], [a + 5, b - 1], [a + 5, b], [a - 3, b]], { fill: BEAM, w: 1, amp: .2 })).join("")));

const signL = (x, y, s, on, won) => { const names = [[-1, -84, 5], [1, -78, -4], [-1, -70, -6], [1, -65, 3], [-1, -57, 4], [1, -52, -6], [-1, -44, -3], [1, -39, 5], [-1, -31, 6], [1, -27, -3]], ink = ["#c79d68", "#d9c39a", "#b88a5e", "#cbb48a"];
  const board = (d, h, r, c, L = 42, b = 10) => `<g transform="translate(0 ${h}) rotate(${r})">` + pen([[-d * 5, -b / 2], [d * L, -b / 2], [d * (L + 7), 0], [d * L, b / 2], [-d * 5, b / 2]], { fill: c, w: 1.3, amp: .3 }) + line([[-d * 4, -b / 2 - 1], [d * L, -b / 2 - 1]], 2.2, SNOW);
  const word = (d, L, c = INK, w = 1.1) => line(Array.from({ length: 10 }, (_, i) => [d * (4 + i * (L - 9) / 9), i % 2 ? -1.300 + jit(1.100) : 1.200]), w, c, .75);
  return at(x, y, s, post(0, 2, 112, 6) + pen([[-5, -110], [0, -117], [5, -110]], { fill: SNOW, w: 1.2 }) + names.map(([d, h, r], i) => board(d, h, r, ink[i % 4], 34 + (i * 7) % 11) + word(d, 34 + (i * 7) % 11) + "</g>").join("") +
    // the sixty-second
    board(1, -98, -9, "#fffaf0", 50, 15) + (won ? word(1, 46, "#a32a1d", 2) : "") + "</g>" +
    bank([[-36, 5], [-18, -5], [0, -8], [20, -3], [40, 5]]) + pen([[24, 4], [22, -8], [36, -8], [34, 4]], { fill: "#6d7075", w: 1.3, amp: .2 }) + pen([[22, -8], [25, -10], [34, -10], [36, -8]], { fill: won ? "#a32a1d" : "#eaf3f5", w: 1, amp: .2 }) + line([[30, -9], [38, -24]], 1.8, BEAM) + (won ? letter(-26, 4, 8) : "")); };

const cow = (x, y) => `<g transform="translate(${x} ${y})">` + line([[-9, -19], [-13, -27]], 2.6, "#f0e2bd") + line([[9, -19], [13, -27]], 2.6, "#f0e2bd") + pen([[-8, -18], [-16, -17], [-15, -12], [-8, -12]], { fill: "#8a5a3a", w: 1.1, amp: .2 }) + pen([[8, -18], [16, -17], [15, -12], [8, -12]], { fill: "#8a5a3a", w: 1.1, amp: .2 }) + pen([[-9, -20], [9, -20], [8, -6], [7, 2], [-7, 2], [-8, -6]], { fill: "#f6efdd", w: 1.5 }) + pen([[1, -20], [9, -20], [8, -8], [3, -9]], { fill: "#8a5a3a", w: 1, amp: .3 }) + pen([[-7, -3], [7, -3], [7, 2], [-7, 2]], { fill: "#e0a890", w: 1.2, amp: .3 }) + dot(-4, -12, 2.600, "#fff", 1) + dot(4.500, -12, 2.600, "#fff", 1) + `<circle cx="-4" cy="-12" r="1.100" fill="${INK}"/><circle cx="4.500" cy="-12" r="1.100" fill="${INK}"/><circle cy="0" r="1.700" fill="${INK}"/></g>`;
const driftL = (x, y, s, on, won) => at(x, y, s,
  // the roof of the border post, and what is left of its barrier
  (on ? puff(-31, -62, 3) : "") + line([[-33, -40], [-33, -62]], 4, "#5a5753") + pen([[-70, -18], [-70, -28], [-48, -54], [-26, -28], [-26, -18]], { fill: "#5d4183", w: 1.6 }) + pen([[-66, -33], [-48, -57], [-30, -33], [-40, -36], [-48, -32], [-57, -37]], { fill: SNOW, w: 1.2 }) +
  `<g transform="translate(-2 -14) rotate(-38)">` + Array.from({ length: 6 }, (_, i) => W(i * 13, -4, i * 13 + 13, 4, i % 2 ? "#f4ecd6" : "#a33b26", 1.2)).join("") + line([[0, -5], [78, -5]], 2.2, SNOW) + "</g>" +
  (won ? pen([[48, 6], [48, -22], [56, -27], [90, -26], [97, -20], [96, 7], [91, 7], [90, -6], [58, -6], [57, 6]], { fill: "#f6efdd", w: 1.5 }) + pen([[66, -27], [80, -26], [82, -16], [70, -14]], { fill: "#8a5a3a", w: 1, amp: .4 }) + line([[97, -20], [102, -7]], 1.5) + cow(50, -14) : "") +
  bank([[-98, 6], [-82, -14], [-56, -24], [-30, -22], [-8, -15], [14, -13], [34, won ? 1 : -8], [60, won ? 4 : -9], [82, won ? 5 : -4], [100, 7]], 1.6) + (won ? "" : cow(66, -11) + bank([[46, 3], [54, -9], [66, -11], [78, -9], [88, 3]], 1.2)) +
  shade(-60, -14, 8, 7, 4, 11, 2, .45) + folk(-4, 2, "#6b4c98", "#7a5032", "none", "", { scarf: "#f0e2bd", arm: [10, -12] }) + line([[8, -11], [17, 5]], 1.8, BEAM) + pen([[14, 3], [20, 1], [23, 8], [17, 10]], { fill: "#8f979c", w: 1.1, amp: .2 }) + (won ? letter(-46, -6, -14) : ""));

const snowedL = (x, y, s, on, won) => at(x, y, s,
  (on ? puff(34, -92, 4) : "") + W(26, -92, 42, -54, "#9d7a5e", 1.5) + pen([[23, -92], [26, -97], [42, -97], [45, -92]], { fill: SNOW, w: 1.1 }) + W(-58, -44, 58, 0, "#a5784f", 1.6) + marks([-36, -28, -20, -12].map(h => [[-57, h], [57, h]]), .9, INK, .45) + roof(-72, 72, -40, -52, 52, -74, "#7a4a30", .95) +
  // icicles, and the faces at the windows
  [-62, -52, -44, -30, -6, 8, 30, 46, 60].map((i, k) => pen([[i - 2, -40], [i + 2, -40], [i, -33 + (k % 3) * 3]], { fill: "#e6f1f4", w: .9, ink: COLD, amp: .1 })).join("") + win(-36, -14, 20, 19, on) + win(38, -14, 20, 19, on) + win(13, -14, 14, 19, on) + (on ? [[-40, "#2a1710"], [-32, "#2a1710"], [35, "#2a1710"], [42, "#2a1710"], [13, "#2a1710"]].map(([i, c]) => `<path d="M${i - 4}-14.500v-3a4 4 0 0 1 2-3a3 3 0 1 1 4 0a4 4 0 0 1 2 3v3Z" fill="${c}" opacity=".62"/>`).join("") : "") +
  W(-20, -32, -4, 0, "#5b3a20", 1.5) +
  bank([[-104, 8], [-86, -12], [-64, -20], [-44, -15], [-26, -13], [-20, -3], [-12, 0], [-5, -3], [2, -12], [24, -14], [46, -14], [66, -20], [84, -10], [104, 8]], 1.6) + shade(60, -12, 9, 8, 4, 8, 3, .45) + shade(-88, -4, 8, 6, 3, 9, 1, .4) + marks([[[-16, 2], [-12, 9], [-2, 13]], [[-6, 1], [-2, 6], [8, 9]]], 1, COLD, .6) +
  // the lamp at the turning, in case of anybody
  lampOn(92, 8, 40, on) + (won ? letter(-32, -4, -10) : ""));

const gateL = (x, y, s, on, won) => at(x, y, s,
  [[-98, -30], [30, 98]].map(([a, b]) => W(a, -17, b, 2, "#a9a69f", 1.5) + marks([[[a + 6, -7], [a + 20, -7]], [[a + 28, -12], [a + 42, -12]], [[a + 36, -3], [a + 54, -3]]], .9, INK, .5) + pen([[a - 2, -16], [a + 2, -22], [a + 24, -21], [a + 46, -23], [b + 1, -21], [b + 2, -16], [a + 50, -15], [a + 24, -17]], { fill: SNOW, w: 1.3 })).join("") +
  [-31, 31].map(c => W(c - 7, -54, c + 7, 3, "#b4b0a8", 1.7) + marks([[[c - 6, -40], [c + 2, -40]], [[c - 2, -26], [c + 6, -26]], [[c - 6, -12], [c + 2, -12]]], .9, INK, .5) + W(c - 9, -59, c + 9, -54, "#8f8b86", 1.4) + pen([[c - 8, -59], [c - 6, -65], [c, -68], [c + 6, -65], [c + 8, -59]], { fill: SNOW, w: 1.3 })).join("") +
  (on ? glow(-31, -76, 20, .95) : "") + pen([[-35, -69], [-36, -77], [-31, -82], [-26, -77], [-27, -69]], { fill: on ? "#ffd25e" : DARK, w: 1.3, amp: .2 }) +
  // good work: two leaves, two scrolls and a small star
  [-1, 1].map(d => { const k = won ? .36 : 1, f = (a, b) => [d * (23 - (23 - a) * k), b + (won ? (23 - a) * .34 : 0)]; return pen([f(23, 1), f(23, -44), f(12, -52), f(.8, -55), f(.8, 1)], { w: 2.1, ink: "#2f3237", close: true }) + marks([[f(15.500, 1), f(15.500, -49)], [f(8, 1), f(8, -53)], [f(23, -9), f(.8, -9)], [f(23, -38), f(.8, -38)]], 1.400, "#2f3237", 1) + line([f(3, -14), f(4, -27), f(12, -32), f(18, -26), f(13, -20), f(9, -25)], 1.700, "#2f3237"); }).join("") +
  (won ? "" : `<path d="M0-71l2.200 5 5.300.5-4 3.600 1.200 5.200-4.700-2.800-4.700 2.800 1.200-5.200-4-3.600 5.300-.5Z" fill="#c9a24b" stroke="${INK}" stroke-width="1.100"/>`) +
  // the broom
  line([[54, 4], [46, -34]], 2, BEAM) + pen([[50, 0], [57, -2], [62, 9], [50, 11]], { fill: "#dcb765", w: 1.2, amp: .4 }) + line([[51, 1], [57, -1]], 1.8, "#8d2f22") + (won ? letter(-52, 6, -8) : ""));

const chair = (x, y, c = WOOD) => line([[x - 6, y], [x - 6, y - 30]], 2.2, c) + line([[x + 6, y], [x + 6, y - 30]], 2.2, c) + [-28, -22].map(h => line([[x - 6, y + h], [x + 6, y + h]], 2.2, c)).join("") + marks([[[x - 7, y], [x - 7, y - 31]], [[x + 7, y], [x + 7, y - 31]], [[x - 6, y - 30], [x + 6, y - 30]]], .8, INK, .8);
const laidL = (x, y, s, on, won) => at(x, y, s,
  (won ? marks([[[-88, -70], [-50, -59], [0, -55], [50, -59], [88, -70]]], 1.2, INK, 1) + post(-88, 2, 74, 4) + post(88, 2, 74, 4) + [[-62, "#e28a4a"], [-31, "#f3d57c"], [0, "#a98cdc"], [31, "#f3d57c"], [62, "#86b894"]].map(([a, c]) => { const b = -55 - a * a * .0019; return glow(a, b + 5, 12, .8) + pen(arc(a, b + 5, 4.500, 5.500, 0, 345, 9), { fill: c, w: 1.1, amp: .2 }); }).join("") +
      [[-66, "#5d4183", "#dcb48e", "wool", "#8d2f22"], [-43, "#3c5a6a", "#a8764e", "hood", "#3c5a6a"], [-21, "#6b4c98", "#e9b894", "cloth", ""], [22, "#b0653a", "#eebd8e", "cap", "#9a5228"], [44, "#2c6b49", "#7a5032", "wool", "#e2c15c"], [66, "#8d6a48", "#dcb48e", "cloth", ""]].map(([a, c, k, h, q]) => chair(a, -10) + folk(a, -4, c, k, h, q, { legs: false })).join("") + chair(0, -10, "#9a5228") + folk(0, -3, "#77633f", "#dcbf94", "felt", "#77633f", { legs: false })
    : chair(0, -6, "#9a5228") + folk(-84, 5, "#6b4c98", "#e9b894", "cloth", "", { arm: [-4, -13] }) + line([[-89, -14], [-80, -14]], 2.6, "#4a3272")) +
  // the cloth, ironed until the roses came off it
  [-58, 58].map(i => line([[i, -10], [i, 9]], 3, BEAM)).join("") + pen([[-74, -18], [74, -18], [78, -12], [-78, -12]], { fill: "#fffaf0", w: 1.6 }) + pen([[-78, -12], [78, -12], [75, 2], ...Array.from({ length: 12 }, (_, i) => [69 - i * 12.500, i % 2 ? 1 : 5]), [-75, 2]], { fill: "#f6eddd", w: 1.4, amp: .3 }) + [-60, -36, -12, 12, 36, 60].map(i => `<circle cx="${i}" cy="-5" r="2.600" fill="#c98a8a" opacity=".5"/><path d="M${i + 2}-4l4 2" stroke="#7d9a80" stroke-width="1.200" opacity=".5"/>`).join("") +
  (won ? [-64, -42, -20, 22, 44, 64].map((i, k) => k % 2 ? W(i - 2.500, -24, i + 2.500, -19, "#c9a24b", 1) : `<ellipse cx="${i}" cy="-17" rx="6" ry="2" fill="#dfe8ea" stroke="${INK}"/>`).join("") + `<ellipse cx="12" cy="-10" rx="8" ry="3.600" fill="#8d2f4a" opacity=".75"/>` +
      // Wick, under the table, against Wick
      folk(-30, 15, "#a33b26", "#8a5a3a", "wool", "#9a5228", { s: .72, scarf: "#c8442d" }) + W(-20, 1, -15, 8, "#fbf3dc", .9) + W(-45, 1, -40, 8, "#fbf3dc", .9) + letter(92, 8, 10)
    : `<ellipse cx="0" cy="-16" rx="10" ry="3" fill="#dfe8ea" stroke="${INK}" stroke-width="1.100"/><ellipse cx="0" cy="-16.500" rx="5.500" ry="1.500" fill="none" stroke="#7fa0ae"/>` + pen([[17, -17], [16, -25], [24, -25], [23, -17]], { fill: "#cfe0e4", w: 1.1, amp: .1 })) + (on ? glow(-26, -32, 15, .8) : "") + W(-28, -28, -24, -18, "#f3ead2", 1) + (on ? `<path d="M-26-36q3.500 5 0 8q-3.500-3 0-8Z" fill="#ffd25e" stroke="#b5581f" stroke-width=".8"/>` : ""));

const ENDS = ' stroke-linejoin="round" stroke-linecap="round"';

// ---------- the country ----------
const peak = (x, y, s = 1) => { const h = 50 + jit(8), k = jit(6); return at(x, y, s, pen([[-36, 0], [-15, -h * .55], [k, -h], [14, -h * .6], [36, 0]], { fill: "#bcc7ca", close: false }) + pen([[-19, -h * .46], [-15, -h * .55], [k, -h], [14, -h * .6], [20, -h * .46], [13, -h * .4], [9, -h * .52], [3, -h * .34], [-3, -h * .5], [-9, -h * .34], [-13, -h * .47]], { fill: SNOW, w: 1.2 }) + shade(k + 8, -h * .32, 5, 10, 4, 5, 1, .5)); };
const mound = (x, y, s = 1) => at(x, y, s, pen(arc(0, 0, 31, 16, 180, 360), { fill: "#f3f2ea", close: false, w: 1.3 }) + shade(8, -11, 4, 6, 4, 4.5, 1.6, .5));
const pineL = (x, y, s = 1) => at(x, y, s, line([[0, 0], [0, -6]], 1.8) + pen([[-9, -5], [-4, -13], [-7, -13], [0, -29], [7, -13], [4, -13], [9, -5]], { fill: "#6f8377", w: 1.2, amp: .4 }) + `<path d="M0-29L-7-13.500L-3-15.500L0-13.500L3-17L4.500-18.500ZM-4-12.500L-9-5L-4-7.500L0-5.500L3-9.500L4-12.500Z" fill="${SNOW}"/>`);
const bare = (x, y, s = 1) => at(x, y, s, line([[0, 0], [0, -14], [1, -22]], 1.9) + marks([[[0, -8], [-7, -17]], [[-4, -13], [-4, -20]], [[0, -12], [8, -20]], [[5, -17], [4, -24]], [[1, -18], [-3, -26]]], 1.2, INK, .9) + marks([[[-6, -17], [-1, -10]], [[2, -14], [7, -20]]], 1.3, "#fff", .9));
const cottage = (x, y, s, on, r = "#a4683f", wall = "#dccbaa") => at(x, y, s, (on ? puff(5, -27, 2) : "") + W(3, -27, 8, -14, "#9d7a5e", 1.1) + W(-11, -12, 11, 0, wall, 1.3) + roof(-15, 15, -11, -4, 4, -25, r, .8) + (on ? glow(-4, -5, 10, .75) : "") + W(-7, -8, -1, -3, on ? LIT : DARK, 1) + W(3, -8, 7, 0, BEAM, 1) + line([[-16, 1], [-6, 0], [4, 1], [16, 1]], 2, SNOW));
const chapel = (x, y, s, on) => at(x, y, s, W(-26, -26, 12, 0, "#d8d2c2", 1.5) + roof(-31, 14, -25, -20, 8, -44, "#6d5394") + [-17, -4].map(i => pen([[i - 3, -6], [i - 3, -15], [i, -19], [i + 3, -15], [i + 3, -6]], { fill: on ? LIT : DARK, w: 1.1, amp: .2 })).join("") + W(8, -52, 26, 0, "#e3dccb", 1.5) + pen([[4, -52], [17, -82], [30, -52]], { fill: "#6d5394", w: 1.5 }) + pen([[9, -62], [17, -85], [25, -62], [21, -64], [17, -60], [13, -65]], { fill: SNOW, w: 1.2 }) + W(13, -46, 21, -36, "#3b2413", 1.1) + dot(17, -41, 2.800, "#e2ac3a") + pen([[12, 0], [12, -13], ...arc(17, -13, 5, 5, 180, 360, 5), [22, 0]], { fill: BEAM, w: 1.2 }) + line([[17, -85], [17, -93]], 1.5) + line([[-28, 1], [28, 1]], 2.2, SNOW));
// skaters leave a line behind them
const skater = (x, y, coat, skin, hat, hc, o = {}) => at(x, y, o.s || 1, marks([o.line || [[-34, 5], [-16, 3], [0, 1]]], 1.5, "#fff", 1) + marks([(o.line || [[-34, 5], [-16, 3], [0, 1]]).map(([a, b]) => [a, b + 1.5])], .8, COLD, .55) + `<g transform="rotate(${(o.flip || 1) * 12})">` + line([[0, -7], [-9 * (o.flip || 1), -2]], 2) + "</g>" + folk(0, 0, coat, skin, hat, hc, { lean: 12 * (o.flip || 1), flip: o.flip || 1, arm: [10, -19], scarf: o.scarf }));
const snowman = (x, y, s) => at(x, y, s, dot(0, -8, 9, SNOW, 1.4) + dot(0, -22, 6.500, SNOW, 1.4) + pen([[-5, -27], [-6, -35], [-2, -31], [0, -37], [2, -31], [6, -35], [5, -27]], { fill: "#d9b65c", w: 1.1, amp: .2 }) + pen([[0, -22], [7, -20], [0, -20]], { fill: "#d9772c", w: .9, amp: .1 }) + `<circle cx="-2.500" cy="-24" r="1" fill="${INK}"/><circle cx="2.500" cy="-24" r="1" fill="${INK}"/>` + line([[-8, -11], [-17, -18]], 1.5) + line([[8, -11], [17, -17]], 1.5));

const angler = (x, y, s) => at(x, y, s, `<ellipse cx="27" cy="2" rx="9" ry="3.600" fill="#3c5a66" stroke="${COLD}" stroke-width="1.300"/>` + W(-7, -7, 7, 0, WOOD, 1.2) + folk(0, 0, "#77633f", "#dcb48e", "wool", "#3c5a6a", { legs: false, scarf: "#a33b26" }) + line([[6, -15], [26, -25]], 1.4) + marks([[[26, -25], [27, 1]]], .8, INK, .8) + line([[3, -2], [11, 0]], 2.4));

// ---------- prints ----------
// a road as many small steps between two of its places
function steps(road, a, b) {
  const same = (p, q) => p[0] === q[0] && p[1] === q[1], out = []; let i = road.findIndex(p => same(p, a)), j = road.findIndex(p => same(p, b)); if (i > j) [i, j] = [j, i];
  for (let k = i + 1; k <= j; k++) { const p = road[k - 2] || road[k - 1], q = road[k - 1], r = road[k], t = road[k + 1] || r, c1 = [q[0] + (r[0] - p[0]) / 6, q[1] + (r[1] - p[1]) / 6], c2 = [r[0] - (t[0] - q[0]) / 6, r[1] - (t[1] - q[1]) / 6];
    for (let m = k === i + 1 ? 0 : 1; m <= 40; m++) { const u = m / 40, v = 1 - u; out.push([0, 1].map(n => v * v * v * q[n] + 3 * v * v * u * c1[n] + 3 * v * u * u * c2[n] + u * u * u * r[n])); } }
  return out;
}
const clear = (S, x, y, e = 0) => Object.values(S.at).every(([a, b]) => Math.hypot(a - x, b - y) > 37 + e && !(Math.abs(a - x) < 66 + e && y > b + 20 && y < b + 78 + e));
// boots on one side of the road, and on the other a dog that will not walk straight
function prints(S, legs) {
  let boot = "", paw = ""; const f = v => v.toFixed(1);
  for (const line of legs) { let d = 0, next = 6, side = 1, n = 0;
    for (let i = 1; i < line.length; i++) { const [x0, y0] = line[i - 1], [x, y] = line[i], L = Math.hypot(x - x0, y - y0) || 1, ux = (x - x0) / L, uy = (y - y0) / L; d += L; if (d < next) continue;
      next += 7.5; side = -side; n++; const k = 13 + side * 3.2, bx = x - uy * k, by = y + ux * k, vx = ux - uy * side * .22, vy = uy + ux * side * .22; if (clear(S, bx, by)) boot += `M${f(bx)} ${f(by)}l${f(vx * 2)} ${f(vy * 2)}M${f(bx - vx * 3.4)} ${f(by - vy * 3.4)}h.1`;
      const w = 14 + Math.sin(n * .5) * 4 + side * 1.5, px = x + uy * w, py = y - ux * w; if (clear(S, px, py, 4)) paw += `M${f(px)} ${f(py)}h.1M${f(px + ux * 2.6 - uy * 1.5)} ${f(py + uy * 2.6 + ux * 1.5)}h.1M${f(px + ux * 2.6 + uy * 1.5)} ${f(py + uy * 2.6 - ux * 1.5)}h.1`; } }
  return `<path d="${boot}" fill="none" stroke="#5f7f90" stroke-width="3.100" stroke-linecap="round" opacity=".85"/><path d="${paw}" fill="none" stroke="#8a7a68" stroke-width="1.900" stroke-linecap="round" opacity=".6"/>`;
}

// ---------- the paper ----------
const PAPER = S => `<defs><radialGradient id="wrPaper" cx=".5" cy=".45" r=".8"><stop offset="0" stop-color="#efebdd"/><stop offset=".6" stop-color="#dfe0d8"/><stop offset="1" stop-color="#b3bfc1"/></radialGradient></defs><rect width="${S.w}" height="${S.h}" fill="url(#wrPaper)"/>`;
// one crease: dark on one side of the line, worn white on the other
const crease = (a, b, op = 1) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), n = [-dy / L, dx / L], off = k => `M${a[0] + n[0] * k} ${a[1] + n[1] * k}L${b[0] + n[0] * k} ${b[1] + n[1] * k}`;
  return `<g fill="none" opacity="${op}"><path d="${off(8)}" stroke="#5d6f78" stroke-width="16" opacity=".07"/><path d="${off(3.5)}" stroke="#5d6f78" stroke-width="7" opacity=".1"/><path d="${trace([a, b], .8)}" stroke="#7f8a8a" stroke-width="1.300" opacity=".65"/><path d="${off(-1.6)}" stroke="#fffdf3" stroke-width="2" opacity=".9"/></g>`; };
function flap(S, n) {
  const F = S.flap[n], d = `M${F.pts.join("L")}Z`, free = `M${F.pts.slice(1).join("L")}`, [g0, g1] = F.grad;
  return `<defs><linearGradient id="wrBack" gradientUnits="userSpaceOnUse" x1="${g0[0]}" y1="${g0[1]}" x2="${g1[0]}" y2="${g1[1]}"><stop offset="0" stop-color="#b79f74"/><stop offset=".09" stop-color="#d9c69c"/><stop offset=".5" stop-color="#e6d7b2"/><stop offset=".93" stop-color="#dcc99e"/><stop offset="1" stop-color="#efe3c2"/></linearGradient><clipPath id="wrClip"><path d="${d}"/></clipPath></defs>` +
    `<g fill="none" stroke="#26343c" stroke-linejoin="round" transform="translate(${F.cast})"><path d="${free}" stroke-width="20" opacity=".07"/><path d="${free}" stroke-width="12" opacity=".1"/><path d="${free}" stroke-width="5" opacity=".18"/></g><path d="${d}" fill="url(#wrBack)"/>` +
    `<g clip-path="url(#wrClip)">${F.back()}</g><path d="${trace(F.pts, .6, true)}" fill="none" stroke="${INK}" stroke-width="1.500" stroke-linejoin="round" opacity=".85"/>` +
    (F.ear ? pen(F.ear, { fill: "#eef0ea", w: 1.400 }) + marks([[mix(F.ear[0], F.ear[2], .3), mix(F.ear[1], F.ear[2], .3)], [mix(F.ear[0], F.ear[2], .55), mix(F.ear[1], F.ear[2], .55)]], 1, COLD, .5) : "");
}
// what the back of a map has on it: the ink showing through, a ring from a cup, and a dog
const ghost = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${-s} ${s})" fill="none" stroke="#6d5a3c" stroke-width="1.300" opacity=".2"><path d="M-14 0v-14h28v14ZM-19-14 0-32 19-14ZM-4 0v-8h7v8"/></g>`;
const ring = (x, y) => `<g fill="none" stroke="#8a5a2c"><circle cx="${x}" cy="${y}" r="27" stroke-width="3.400" opacity=".17"/><path d="M${x - 20} ${y + 21}a29 29 0 0 0 46-9" stroke-width="2.400" opacity=".26"/></g>`;
const paws = pts => `<g fill="#7a5a34" opacity=".3">` + pts.map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><ellipse rx="4" ry="3.300"/><circle cx="-4.200" cy="-4.600" r="1.600"/><circle cx="-1.400" cy="-6.400" r="1.600"/><circle cx="1.800" cy="-6.400" r="1.600"/><circle cx="4.500" cy="-4.400" r="1.600"/></g>`).join("") + "</g>";
const ice = (a, b) => { const A = smooth(a), B = smooth(b); return `<path d="${A}L${B.slice(1)}Z" fill="#c4dae0"/>` + [[A, 1], [B, 1]].map(([d]) => `<path d="${d}" fill="none" stroke="${SNOW}" stroke-width="8" opacity=".9"/><path d="${d}" fill="none" stroke="${COLD}" stroke-width="2" opacity=".9"/>`).join(""); };
const scuffs = list => marks(list, 1.5, "#fff", .85) + marks(list.map(l => l.map(([x, y]) => [x + 1, y + 2])), .8, COLD, .4);
const loop = (x, y, a, b) => [...arc(x - a, y, a, b, 0, 350, 14), ...arc(x + a, y, a, b, 180, 530, 14)];

// flap: the two shapes of the fold, each from its crease round to its free edges; ear: the corner that won't lie flat · creases: [from, to, how strong] · still: where nothing may grow
// from: how the post came · dog: where it waits (before, after the first game, at the end) · village, firs: [the stage of the fold that shows it, x, y]; the first is the chapel
const sheets = {
  tall: { w: 390, h: 1660,
    at: { laid: [196, 246], gate: [88, 404], snowed: [302, 604], signpost: [84, 780], drift: [300, 780], bed: [208, 962], sledge: [90, 1134], smithy: [300, 1134], iceferry: [196, 1316], post: [256, 1536] },
    roads: [[[256, 1536], [300, 1470], [250, 1420], [196, 1316]], [[196, 1316], [190, 1240], [112, 1216], [90, 1134], [160, 1120], [186, 1066], [160, 1006], [208, 962]], [[196, 1316], [204, 1240], [284, 1216], [300, 1134], [366, 1116], [365, 1032], [290, 984], [208, 962]],
      [[208, 962], [190, 896], [110, 880], [84, 780], [162, 748], [196, 688], [244, 636], [302, 604]], [[208, 962], [226, 896], [290, 880], [300, 780], [364, 756], [368, 690], [340, 630], [302, 604]], [[302, 604], [330, 532], [200, 508], [88, 404], [160, 452], [272, 450], [290, 404], [300, 340], [196, 246]]],
    flap: [{ pts: [[0, 70], [390, 62], [390, 470], [346, 498], [0, 510]], grad: [[190, 60], [190, 505]], cast: "3 7", ear: [[346, 498], [390, 470], [352, 459]],
        back: () => [[96, 178, 1.1], [150, 152, .9], [318, 196, 1.5], [350, 300, 1], [196, 420, 1.1], [44, 300, .9]].map(a => ghost(...a)).join("") + ring(304, 388) + paws([[44, 112, 62], [72, 120, 74], [100, 114, 66], [130, 124, 78], [158, 116, 70]]) },
      { pts: [[0, 70], [390, 62], [390, 306], [0, 322]], grad: [[190, 60], [190, 316]], cast: "3 7", back: () => [[96, 178, 1.1], [150, 152, .9], [318, 196, 1.5], [350, 290, 1], [44, 286, .9]].map(a => ghost(...a)).join("") + ring(332, 122) + paws([[44, 112, 62], [72, 120, 74], [100, 114, 66], [130, 124, 78], [158, 116, 70]]) }],
    creases: [[[0, 69], [390, 61]], [[0, 509], [390, 503]], [[0, 1086], [390, 1092], .45], [[197, 0], [193, 1660], .4]], still: [[24, 540, 30], [62, 524, 24], [380, 560, 26], [60, 1318, 104], [196, 1318, 104], [330, 1318, 104], [364, 1210, 26]],
    from: [[330, 1664], [356, 1610], [330, 1552], [256, 1536]], dog: [[350, 1502, -1], [262, 1268, 1], [318, 216, -1]],
    village: [[2, 210, 134, 1], [2, 38, 120], [2, 84, 104], [2, 132, 126], [2, 272, 110], [2, 318, 126], [2, 364, 112], [2, 34, 174], [2, 78, 186], [2, 342, 178], [2, 40, 238], [2, 90, 244], [2, 356, 246], [1, 40, 346], [1, 138, 352], [1, 188, 374]], firs: [[2, 60, 142], [2, 300, 146], [2, 380, 150], [2, 112, 212], [2, 20, 206], [2, 306, 196], [2, 374, 284], [2, 24, 284], [2, 66, 296], [2, 168, 340], [1, 92, 344], [1, 222, 356], [1, 372, 440], [1, 352, 470], [1, 190, 482]] },
  wide: { w: 1200, h: 700,
    at: { post: [104, 560], iceferry: [282, 440], sledge: [452, 570], smithy: [446, 260], bed: [600, 420], signpost: [738, 246], drift: [752, 570], snowed: [856, 420], gate: [1028, 568], laid: [1060, 276] },
    roads: [[[104, 560], [180, 560], [212, 470], [282, 440]], [[282, 440], [330, 480], [360, 570], [452, 570], [540, 560], [552, 450], [600, 420]], [[282, 440], [330, 400], [350, 270], [446, 260], [530, 270], [550, 380], [600, 420]],
      [[600, 420], [650, 390], [660, 250], [738, 246], [800, 260], [816, 370], [856, 420]], [[600, 420], [650, 460], [664, 562], [752, 570], [822, 566], [830, 480], [856, 420]], [[856, 420], [930, 440], [944, 556], [1028, 568], [1096, 556], [1112, 500], [1140, 380], [1060, 276]]],
    flap: [{ pts: [[1170, 0], [1176, 700], [996, 700], [946, 650], [950, 0]], grad: [[1176, 300], [946, 300]], cast: "-7 4", ear: [[996, 700], [946, 650], [994, 654]],
        back: () => [[1010, 120, 1.2], [1070, 90, 1], [1124, 150, 1.5], [1000, 470, 1.1], [1120, 660, 1]].map(a => ghost(...a)).join("") + ring(1110, 470) + paws([[978, 30, 160], [990, 58, 172], [982, 88, 164], [994, 118, 176], [988, 150, 168]]) },
      { pts: [[1170, 0], [1176, 350], [958, 400], [950, 0]], grad: [[1174, 200], [950, 200]], cast: "-3 7", back: () => [[1010, 120, 1.2], [1070, 90, 1], [1124, 150, 1.5]].map(a => ghost(...a)).join("") + ring(1126, 60) + paws([[978, 30, 160], [990, 58, 172], [982, 88, 164], [994, 118, 176], [988, 150, 168]]) }],
    creases: [[[950, 0], [945, 700]], [[1170, 0], [1176, 700]], [[474, 0], [470, 700], .45], [[0, 352], [1200, 347], .4]], still: [...Array.from({ length: 9 }, (_, i) => [268, i * 88, 96]), [74, 90, 54], [906, 110, 50], [560, 648, 26]],
    from: [[-6, 584], [40, 566], [104, 560]], dog: [[36, 612, 1], [318, 330, -1], [1136, 262, -1]],
    village: [[2, 1066, 150, 1], [2, 990, 68], [2, 1034, 50], [2, 1108, 62], [2, 1148, 88], [2, 974, 118], [2, 1018, 136], [2, 1124, 142], [2, 966, 214], [2, 1156, 222], [2, 986, 318], [1, 978, 446], [1, 1024, 470], [1, 1100, 650]], firs: [[2, 964, 76], [2, 1066, 60], [2, 1158, 138], [2, 994, 156], [2, 962, 170], [2, 972, 266], [2, 1158, 268], [2, 1020, 372], [2, 964, 372], [1, 1054, 440], [1, 1160, 600], [1, 1146, 652], [1, 1068, 668], [1, 1000, 420], [1, 964, 490]] },
};
const LEGS = [["post", "iceferry"], ["iceferry", "sledge"], ["sledge", "bed"], ["iceferry", "smithy"], ["smithy", "bed"], ["bed", "signpost"], ["signpost", "snowed"], ["bed", "drift"], ["drift", "snowed"], ["snowed", "gate"], ["gate", "laid"]];
const NEEDS = { post: [], iceferry: ["post"], sledge: ["iceferry"], smithy: ["iceferry"], bed: ["sledge", "smithy"], signpost: ["bed"], drift: ["bed"], snowed: ["signpost", "drift"], gate: ["snowed"], laid: ["gate"] };

function draw(kind, p) {
  const S = sheets[kind], { w, h } = S, tall = kind === "tall", won = p.won || {}, near = id => !!won[id] || !NEEDS[id].length || NEEDS[id].some(n => won[n]), base = tall ? 311 : 523;
  const fine = r => steps(r, r[0], r.at(-1)), fold = won.gate || won.laid ? 2 : won.signpost || won.snowed ? 1 : 0;
  const L = tall ? [[laidL, 196, 192, .92, "laid", 2], [gateL, 290, 404, .86, "gate", 1], [snowedL, 128, 634, .92, "snowed"], [signL, 84, 738, .78, "signpost"], [driftL, 280, 742, .8, "drift"], [bedL, 84, 974, .9, "bed"], [sledgeL, 86, 1092, .82, "sledge"], [smithyL, 292, 1092, .8, "smithy"], [ferryL, 88, 1318, .8, "iceferry"], [postL, 112, 1556, 1, "post"]]
    : [[laidL, 1060, 228, .9, "laid", 2], [gateL, 1112, 508, .7, "gate", 1], [snowedL, 852, 378, .8, "snowed"], [signL, 738, 204, .95, "signpost"], [driftL, 750, 528, .84, "drift"], [bedL, 600, 374, .86, "bed"], [sledgeL, 452, 530, .9, "sledge"], [smithyL, 446, 218, .9, "smithy"], [ferryL, 282, 396, .8, "iceferry"], [postL, 100, 516, .95, "post"]];
  seed(base); const back = PAPER(S) + stains(w, h, tall ? 9 : 12);
  const taken = L.map(([, x, y, s]) => [x, y - 30 * s, 92 * s]);
  const { items, add, strew: sow } = ground(S, [...taken, ...S.from.map(([x, y]) => [x, y, 22]), ...S.still]);
  L.forEach(([f, x, y, s, id, at = 0], i) => { seed(base + 7 * i); if (fold >= at) add(f(x, y, s, near(id), !!won[id], p)); });
  const strew = (n, rad, x0, y0, x1, y1, make) => sow(n, rad, x0, y0, x1, y1, (x, y) => ({ make: () => (seed(x * 31 + y * 7), make(x, y)) }));
  const home = (x, y) => near(Object.keys(S.at).filter(k => k !== "gate" && k !== "laid").sort((a, b) => Math.hypot(S.at[a][0] - x, S.at[a][1] - y) - Math.hypot(S.at[b][0] - x, S.at[b][1] - y))[0]), house = (x, y) => cottage(x, y, 1, home(x, y), ["#a4683f", "#6f8d82", "#8d4a33"][Math.floor(rn() * 3)]);
  // the village: dark when the paper first opens, and a light in every window once somebody has come to dinner
  S.village.forEach(([at, x, y, s], i) => { seed(base + 200 + i); if (fold >= at) add(!i ? chapel(x, y, s, !!won.gate) : cottage(x, y, 1.15, won.laid || i % 3 === 1, ["#6d5394", "#a4683f", "#8d4a33"][i % 3], "#e6dcc4")); });
  S.firs.forEach(([at, x, y]) => { seed(x); if (fold >= at) add(pineL(x, y, 1)); });
  seed(base + 98); { const [x, y, d] = S.dog[won.laid ? 2 : won.post ? 1 : 0]; if (!won.bed || won.laid) add(dog(x, y, .8, false, d)); }
  seed(base + 99); let under = "", peep = "", cut;
  if (tall) {
    under = ice([[-6, 1240], [60, 1226], [150, 1238], [240, 1228], [330, 1240], [396, 1228]], [[396, 1418], [320, 1408], [230, 1424], [130, 1412], [60, 1424], [-6, 1410]]) + scuffs([loop(308, 1336, 20, 9), arc(300, 1290, 46, 20, 150, 330, 12), [[240, 1352], [290, 1376], [372, 1372]], arc(60, 1384, 40, 12, 20, 200, 10), [[20, 1262], [70, 1270], [140, 1258]], [[330, 1260], [380, 1284]]]);
    cut = [peak(24, 546, .95), peak(62, 530, .7), peak(30, 50, .7), peak(76, 58, .9), peak(150, 46, .7), peak(300, 54, .85), peak(346, 50, .7), mound(128, 54, .8), mound(378, 60, .7)]; add(skater(284, 1290, "#a33b26", "#dcb48e", "wool", "#2c6b49", { scarf: "#e2c15c" }), skater(352, 1320, "#3c5a6a", "#7a5032", "cap", "#9a5228", { flip: -1, scarf: "#f0e2bd", line: [[34, 6], [16, 4], [0, 1]] }), skater(322, 1382, "#6d5394", "#eebd8e", "wool", "#a33b26", { s: .8, scarf: "#7fa287" }), snowman(364, 1222, .9), angler(46, 1398, .95),
      peak(380, 562, .8));
        strew(4, 20, 20, 660, 370, 1190, (x, y) => peak(x, y, .7)); strew(11, 18, 10, 560, 380, 1210, (x, y) => mound(x, y, .9)); strew(3, 20, 24, 1000, 366, 1200, house); strew(4, 20, 24, 1462, 366, 1640, house); strew(26, 9, 12, 540, 380, 1210, (x, y) => pineL(x, y, .95)); strew(6, 16, 14, 1440, 380, 1650, (x, y) => mound(x, y, .9)); strew(12, 9, 12, 1430, 380, 1650, (x, y) => rn() > .5 ? pineL(x, y, .95) : bare(x, y, .95));
    if (!fold) peep = cottage(371, 500, 1, true, "#6d5394", "#e6dcc4").svg + stack(276, 84, 30, true, 12) + chapel(210, 134, 1).svg;
  } else {
    under = ice([[226, -6], [206, 70], [222, 170], [196, 270], [168, 370], [180, 480], [214, 560], [176, 640], [164, 706]], [[352, 706], [356, 630], [330, 560], [366, 480], [382, 400], [344, 300], [318, 210], [330, 110], [300, -6]]) + scuffs([loop(258, 622, 22, 10), arc(262, 150, 44, 20, 150, 330, 12), [[210, 250], [262, 270], [330, 262]], [[206, 660], [250, 676], [304, 664]], [[214, 40], [254, 60], [300, 50]]]);
    cut = [peak(934, 96, 1.1), peak(1188, 120, 1), peak(906, 130, .8), peak(950, 262, .8), peak(1194, 420, .8), mound(1190, 580, .8)]; add(skater(238, 610, "#a33b26", "#dcb48e", "wool", "#2c6b49", { scarf: "#e2c15c" }), skater(300, 636, "#3c5a6a", "#7a5032", "cap", "#9a5228", { flip: -1, scarf: "#f0e2bd", line: [[34, 6], [16, 4], [0, 1]] }), skater(264, 148, "#6d5394", "#eebd8e", "wool", "#a33b26", { scarf: "#7fa287" }), angler(246, 230, .95), snowman(560, 660, 1), compass(74, 96, 1));
        strew(13, 24, 350, 50, 920, 190, (x, y) => peak(x, y, .8 + rn() * .35)); strew(4, 24, 20, 190, 160, 420, (x, y) => peak(x, y, .8)); strew(16, 18, 20, 60, 930, 690, (x, y) => mound(x, y, 1)); strew(8, 23, 24, 300, 920, 680, house); strew(34, 10, 16, 120, 930, 690, (x, y) => pineL(x, y, 1.1)); strew(9, 10, 16, 380, 930, 690, (x, y) => bare(x, y, 1.1));
    if (!fold) peep = cottage(962, 692, 1, true, "#6d5394", "#e6dcc4").svg + `<g transform="translate(962 196) scale(-1 1)">${puff(0, 0, 4)}</g>`;
  }
  under = back + (tall ? wash("wrA", "#8fb0c0", 60, 700, 260, 300, .34) + wash("wrB", "#a99cc0", 330, 980, 220, 260, .2) + wash("wrC", won.laid ? "#f0a840" : "#c98a2e", 196, 190, 240, 190, won.laid ? .42 : .2) : wash("wrA", "#8fb0c0", 620, 90, 480, 220, .36) + wash("wrB", "#a99cc0", 560, 640, 400, 200, .2) + wash("wrC", won.laid ? "#f0a840" : "#c98a2e", 1060, 190, 190, 240, won.laid ? .42 : .2)) + S.creases.map(c => crease(...c)).join("") + under;
  under += cut.map(i => i.svg).join("");
  // the path to the door, swept every morning in case
  if (fold) { const d = "M" + steps(S.roads[5], S.at.gate, S.at.laid).filter((_, i) => i % 5 === 0).map(q => q.map(v => v.toFixed(1))).join("L"); under += `<path d="${d}" fill="none" stroke="#a58757" stroke-width="21" opacity=".55"/><path d="${d}" fill="none" stroke="#d2b98c" stroke-width="18.500"/>`; }
  under += fold < 2 ? peep + flap(S, fold) + `<g class="wr-shut"></g>` : "";
  // the round ends are said once, for the whole sheet
  return sheetOf(S, under + prints(S, [fine(S.from), ...LEGS.filter(([a, b]) => won[a] && won[b]).map(([a, b]) => steps(S.roads.find(r => [a, b].every(k => r.some(q => q + "" === S.at[k] + ""))), S.at[a], S.at[b]))]), items.map(i => i.make ? i.make() : i)).replaceAll(ENDS, "").replace("<svg ", `<svg${ENDS} `);
}
export { sheets, draw };

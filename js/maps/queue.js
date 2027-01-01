// The Queue: one long street from the palace door down to the harbour, and three hundred and six people standing in it.
// Every battle clears the people around it. Only the last forty, who all keep the same place, are counted by their ropes.
import { INK, rn, seed, jit, trace, pen, arc, box, hatch, at, tree, tuft, wave, crenel, THRONE, compass, W, line, lit, lamp, goose, smooth, stains, wash, shore, sheetOf, paper } from "./pen.js";

const DARK = "#3a2c22", CREAM = "#f0e2bd";
const sheets = {
  tall: { w: 390, h: 1924,
    at: { step: [195, 250], tickets: [300, 410], tree: [96, 592], soup: [290, 616], beans: [195, 800], stands: [195, 1052], buyout: [112, 1256], mother: [284, 1278], forty: [195, 1496], vane: [195, 1688] },
    roads: [[[195, 250], [120, 300], [130, 384], [210, 408], [300, 410]],
      [[300, 410], [222, 448], [206, 530], [168, 584], [96, 592]], [[300, 410], [356, 450], [360, 540], [340, 600], [290, 616]],
      [[96, 592], [42, 636], [46, 740], [110, 796], [195, 800]], [[290, 616], [346, 664], [344, 750], [280, 796], [195, 800]],
      [[195, 800], [98, 834], [66, 926], [96, 1034], [195, 1052]],
      [[195, 1052], [90, 1086], [38, 1142], [44, 1230], [112, 1256]], [[195, 1052], [300, 1086], [352, 1154], [346, 1250], [284, 1278]],
      [[112, 1256], [46, 1304], [46, 1424], [104, 1486], [195, 1496]], [[284, 1278], [346, 1330], [342, 1434], [284, 1486], [195, 1496]],
      [[195, 1496], [290, 1520], [318, 1594], [276, 1670], [195, 1688]]] },
  wide: { w: 1200, h: 700,
    at: { step: [160, 262], tickets: [352, 300], tree: [590, 186], soup: [566, 380], beans: [806, 290], stands: [1040, 246], buyout: [934, 419], mother: [978, 579], forty: [694, 548], vane: [404, 566] },
    roads: [[[160, 262], [235, 264], [290, 298], [352, 300]],
      [[352, 300], [432, 290], [476, 208], [590, 186]], [[352, 300], [430, 314], [466, 374], [566, 380]],
      [[590, 186], [686, 190], [722, 272], [806, 290]], [[566, 380], [676, 384], [722, 312], [806, 290]],
      [[806, 290], [896, 294], [946, 248], [1040, 246]],
      [[1040, 246], [1106, 284], [1098, 364], [1028, 410], [934, 419]], [[1040, 246], [1138, 252], [1171, 330], [1171, 480], [1136, 562], [1064, 587], [978, 579]],
      [[934, 419], [852, 432], [806, 530], [694, 548]], [[978, 579], [876, 594], [800, 562], [694, 548]],
      [[694, 548], [606, 544], [560, 492], [480, 500], [404, 566]]] },
};
// whose people stand on each leg: the first part of it belongs to the place it leaves, the rest to the place it comes to
const LEGS = [["step", "tickets"], ["tickets", "tree"], ["tickets", "soup"], ["tree", "beans"], ["soup", "beans"], ["beans", "stands"], ["stands", "buyout"], ["stands", "mother"], ["buyout", "forty"], ["mother", "forty"], ["forty", "forty"]];
const PEOPLE = 306 - 40 - 5 - 3 - 1, HALF = 25;   // not along the street: forty in the ropes, five on the railing, three on the scales, and Sir Garrick. HALF: of its width

// points along a road, the same curve that smooth() draws: [x, y, across x, across y, how far 0–1]
function along(pts, step) {
  const q = [];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 2] || pts[i - 1], b = pts[i - 1], c = pts[i], d = pts[i + 1] || c, k = [0, 1].map(j => [b[j], b[j] + (c[j] - a[j]) / 6, c[j] - (d[j] - b[j]) / 6, c[j]]);
    for (let n = i > 1 ? 1 : 0; n <= 40; n++) { const t = n / 40, u = 1 - t; q.push(k.map(v => u * u * u * v[0] + 3 * u * u * t * v[1] + 3 * u * t * t * v[2] + t * t * t * v[3])); }
  }
  const len = [0]; for (let i = 1; i < q.length; i++) len.push(len[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
  const L = len.at(-1), out = [];
  for (let s = step / 2, i = 1; s < L; s += step) { while (len[i] < s) i++; const [a, b] = [q[i - 1], q[i]], f = (s - len[i - 1]) / (len[i] - len[i - 1]), l = len[i] - len[i - 1]; out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, (b[1] - a[1]) / l, -(b[0] - a[0]) / l, s / L]); }
  return out;
}

// ---------- the people: drawn once each, in the defs, facing left. Their coat is `color`, their face `fill`; 18 high ----------
const head = (x = -.4, y = -15.600, r = 2.700) => `<circle cx="${x}" cy="${y}" r="${r}" stroke="${INK}" stroke-width=".9"/>`;
const coat = (pts, fill = "currentColor") => pen(pts, { fill, w: .95, amp: .2 });
const thin = (pts, w = .95, ink = INK) => pen(pts, { w, amp: .15, ink });
const LEG = thin([[-1.500, -4], [-1.700, 0], [-2.800, 0]], 1.3) + thin([[1.700, -4], [1.700, 0], [.6, 0]], 1.3);
const BODY = [[-3.100, -3.500], [-3.500, -9], [-2, -13], [2, -13], [3.700, -9], [3.400, -3.500]], GOWN = [[-4.600, 0], [-2.500, -8], [-2, -13], [2, -13], [2.700, -8], [5.200, 0]];
const brim = (c, h = 3, y = -17) => pen([[-4.700, y], [-2.300, y - .6], [-2, y - h], [1.700, y - h], [2, y - .6], [4.200, y]], { fill: c, w: .9, amp: .1 });
const stool = (x = 0) => thin([[x - 3, -5.500], [x + 3.500, -5.500]], 1.7, "#6b452a") + thin([[x - 2, -5], [x - 3, 0]], 1.1, "#6b452a") + thin([[x + 2.500, -5], [x + 3.500, 0]], 1.1, "#6b452a");
const FOLK = () => [
  LEG + coat(BODY) + head() + thin([[-2.600, -15.900], [-2, -18.300], [1.300, -18.300], [2.300, -15]], 1.5),
  LEG + coat(BODY) + head() + brim(DARK),
  coat(GOWN) + head() + `<circle cx="2.200" cy="-17.800" r="1.700" fill="${DARK}"/>` + thin([[-2, -11], [-3.500, -7.500], [-.5, -6.500]]),
  `<g transform="rotate(13)">${LEG + coat(BODY) + head() + brim("#77633f", 2.500)}</g>` + thin([[-5.500, 0], [-3, -9]], 1.2),
  stool(1) + coat([[-4.500, -4], [-1.500, -7], [-1.700, -11.500], [2, -12], [4.200, -8], [3.600, -4.500]]) + thin([[-4, -4.500], [-4.500, 0], [-5.800, 0]], 1.3) + head(-.3, -14.300) + thin([[-2.800, -15], [-1, -17.100], [2, -15.500]], 1.5),
  LEG + coat(BODY) + head() + pen([[-7.500, -7], [-6.800, -3.500], [-3, -3.500], [-2.400, -7]], { fill: "#c79d68", w: .9, amp: .1 }) + thin([[1, -11], [-3, -7.500]]),
  LEG + coat([[-3, -3.500], [-3.100, -10], [-1.800, -15], [1.900, -15], [3.300, -10], [3.100, -3.500]]) + head(-.4, -17.600) + brim(DARK, 5, -19),
  thin([[-1, -3], [-1, 0]], 1.2) + thin([[1, -3], [1, 0]], 1.2) + coat([[-2.700, -2], [-1.500, -8], [1.500, -8], [2.900, -2]]) + head(-.2, -10.300, 2.400),
  LEG + coat(BODY) + head() + pen([[-3.100, -15.500], [-2.500, -18.300], [0, -19.600], [2.500, -18.300], [2.700, -15]], { fill: "#b0653a", w: .9, amp: .1 }) + thin([[-4.800, 0], [-4.800, -22]], 1.1),
  LEG + coat(BODY) + head() + thin([[-2.500, -9.500], [-4, -11], [-4, -22.500]]) + pen([[-11, -19.500], [-8, -23.500], [-4, -25], [0, -23.500], [3.400, -19.500], [-.5, -20.500], [-4, -19.500], [-7.500, -20.500]], { fill: "#7f5a62", w: .9, amp: .1 }),
  LEG + coat(BODY) + head() + brim("#77633f", 2.500) + pen([[-7.500, -13.500], [-4.600, -12.500], [-2, -13.500], [-2, -8], [-4.600, -7], [-7.500, -8]], { fill: CREAM, w: .9, amp: .1 }) + thin([[-4.600, -12.500], [-4.600, -7]], .7),
  coat([[-4, 0], [-3.500, -9], [-3, -15], [.4, -19.500], [3.200, -14.500], [4, -8], [4.700, 0]]) + head(-1.100, -14.800, 2.100),
  pen([[1, -4.500], [1.300, -13], [4, -15.500], [7.500, -13], [7.800, -5]], { fill: "#b08a5a", w: .9, amp: .2 }) + thin([[1.500, -9.500], [7.600, -9.500]], .8) + LEG + coat(BODY) + head() + thin([[-2.600, -15.900], [-1, -18.300], [2, -16.500]], 1.5),
  // the last forty: one coat, one cap, grey gloves
  LEG + coat(BODY, "#8b8880") + head() + pen([[-4.500, -16.300], [-2.400, -17.100], [-1.500, -18.800], [1.800, -18.500], [2.400, -16.300]], { fill: "#5b5954", w: .9, amp: .1 }) + thin([[-2.500, -10], [-3.500, -6.800]], 1.1) + `<circle cx="-3.600" cy="-6" r="1.200" fill="#cfccc4" stroke="${INK}" stroke-width=".7"/>`,
  // going home
  thin([[-1, -4], [-3.600, 0], [-4.800, -.5]], 1.3) + thin([[1, -4], [3.700, -.5], [2.800, .3]], 1.3) + coat(BODY) + head(-.9) + thin([[-3.200, -16], [-1.500, -18.300], [1.800, -16]], 1.5) + thin([[0, -11], [-3.600, -7.500]]),
  // somebody brought a bed
  pen([[-12, -6], [11, -6], [11, -2.500], [-12, -2.500]], { fill: "#9a6a40", w: 1, amp: .2 }) + thin([[-12, -12], [-12, 0]], 1.6, "#6b452a") + thin([[11, -9], [11, 0]], 1.6, "#6b452a") + pen([[-11, -6], [-11, -9], [-5.500, -9], [-5.500, -6]], { fill: CREAM, w: .8, amp: .1 }) + head(-7.500, -9.600, 2.400) + pen([[-5.500, -6], [-5, -9.500], [0, -11], [6, -9.500], [10.500, -8], [10.500, -4], [-5, -4]], { fill: "currentColor", w: .95, amp: .2 }),
  // and somebody a tent
  pen([[-13, 0], [0, -17], [13, 0]], { fill: "#d9c39a", w: 1.1, amp: .3 }) + pen([[-4.500, 0], [0, -17], [4, 0]], { fill: "#5b452c", w: .9, amp: .2 }) + thin([[0, -17], [0, -21]], 1.1) + pen([[0, -21], [5.500, -19.700], [0, -18.300]], { fill: "currentColor", w: .8, amp: .1 }) + head(-.5, -4, 2.300),
  stool(), `<g transform="rotate(78)">${stool()}</g>`,
  // two at cards, and a goose, who isn't counted
  `<g transform="translate(-9 0)scale(-1 1)">${stool(1) + coat([[-4.500, -4], [-1.500, -7], [-1.700, -11.500], [2, -12], [4.200, -8], [3.600, -4.500]]) + head(-.3, -14.300) + brim(DARK, 3, -15.800)}</g><g transform="translate(9 0)">${stool(1) + coat([[-4.500, -4], [-1.500, -7], [-1.700, -11.500], [2, -12], [4.200, -8], [3.600, -4.500]], "#7f5a62") + head(-.3, -14.300) + `<circle cx="2" cy="-16.500" r="1.700" fill="${DARK}"/>`}</g>` + thin([[-4.500, -7.500], [4.500, -7.500]], 1.8, "#6b452a") + thin([[0, -7], [0, 0]], 1.5, "#6b452a") + pen(box(-2.800, -10, -.6, -8), { fill: CREAM, w: .7, amp: .1 }) + pen(box(.8, -10, 3, -8), { fill: CREAM, w: .7, amp: .1 }),
  goose(0, 0, .6, -1),
];
const COATS = ["#8f5b47", "#6c6785", "#6b8069", "#b38d5c", "#77664e", "#a9745a", "#8d8a6a", "#5d5866", "#bfa67c", "#7f9089", "#96705f"], FACES = ["#dcb48e", "#a8764e", "#dcbf94", "#7a5032", "#eebd8e"];
const pick = a => a[rn() * a.length | 0];
const who = (n, x, y, flip, s = 1, c = pick(COATS), f = pick(FACES)) => ({ y, svg: `<use href="#q${n}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})scale(${flip ? -s : s} ${s})" fill="${f}" color="${c}"/>` });
const WALKER = 14, BED = 15, TENT = 16, STOOL = 17, FALLEN = 18, CARDS = 19, GOOSE = 20, GREY = 13;
// a larger person, for the ones we know by name: 30 high, feet on y
const lord = (x, y, c, skin, hat = "", h = 1) => pen([[x - 5, y], [x - 6.500, y - 12 * h], [x - 3.500, y - 21 * h], [x + 3.500, y - 21 * h], [x + 6.500, y - 12 * h], [x + 5.500, y]], { fill: c, w: 1.3, amp: .3 }) + pen(arc(x, y - 21 * h - 4.500, 4.200, 4.700, 0, 345, 8), { fill: skin, w: 1.1, amp: .15 }) + `<g transform="translate(${x} ${y - 21 * h - 4.500})">${hat}</g>`;

// ---------- the landmarks: each stands on y = 0; `won` is how it looks when its battle is over ----------
// the palace with its door open. In the end: a carpet, and four dents
const palaceL = (gone) =>
  W(-104, -54, 104, 0, "#cbb48a", 1.6) + pen([[-108, -54], ...crenel(-108, 108, -58, 7, 13), [108, -54]], { fill: "#d8c59b", w: 1.4 }) + hatch(-60, -40, 8, 0, 3, 3, 11, .4) + hatch(58, -44, 8, 0, 3, 4, 11, .4) +
  [[-88, 96, "#9a5228"], [88, 90, "#2c6b49"]].map(([a, h, c]) => W(a - 13, -h, a + 13, 2, "#d5c29a", 1.6) + pen([[a - 18, -h], [a, -h - 32], [a + 18, -h]], { fill: c, w: 1.7 }) + line([[a, -h - 32], [a, -h - 42]], 1.3) + lit(a, -h + 24, 8, 12) + lit(a, -h + 60, 7, 10)).join("") +
  W(-50, -116, 50, 2, "#dccaa2", 1.8) + pen([[-58, -114], [0, -152], [58, -114]], { fill: "#5d4183", w: 1.9 }) + line([[-42, -122], [42, -122]], .8, INK, .4) + line([[-28, -131], [28, -131]], .8, INK, .4) + line([[0, -152], [0, -166]], 1.5) + pen([[0, -166], [17, -162], [11, -158], [17, -153], [0, -155]], { fill: "#a33b26", w: 1.2, amp: .3 }) +
  pen([[-34, 2], [-34, -68], ...arc(0, -68, 34, 32, 180, 360, 12), [34, 2]], { fill: gone ? "#3a2415" : "#4a2a14", w: 2 }) + `<ellipse cy="-46" rx="33" ry="48" fill="url(#cpGlow)" opacity="${gone ? .28 : 1}"/>` +
  (gone ? pen([[-20, -36], [20, -36], [31, 1], [-31, 1]], { fill: "#9c3424", w: 1.4 }) + line([[-17, -33], [-26, -2]], .9, "#e2ac3a") + line([[17, -33], [26, -2]], .9, "#e2ac3a") +
      pen([[-12, -27], [12, -27], [16, -9], [-16, -9]], { fill: "#bd5a44", w: .8, op: .9 }) + [[-10, -25], [10, -25], [-13, -11], [13, -11]].map(([a, b]) => `<ellipse cx="${a}" cy="${b}" rx="3.400" ry="2" fill="#35100a"/>`).join("")
    : pen([[-17, -14], [17, -14], [28, 1], [-28, 1]], { fill: "#8d2f22", w: 1.3 }) + `<g transform="translate(0 -12)scale(.74)">${THRONE}</g>`) +
  // the two leaves of the door, thrown back
  pen([[-34, 2], [-34, -69], [-46, -60], [-48, 7]], { fill: "#8d5a3a", w: 1.6 }) + pen([[34, 2], [34, -69], [46, -60], [48, 7]], { fill: "#8d5a3a", w: 1.6 }) + [-46, -20].map(h => line([[-35, h], [-47, h + 4]], 1.5, "#4b3a2a") + line([[35, h], [47, h + 4]], 1.5, "#4b3a2a")).join("") +
  pen([[-52, 2], [52, 2], [58, 9], [-58, 9]], { fill: "#e0cda2", w: 1.4 }) + pen([[-58, 9], [58, 9], [66, 17], [-66, 17]], { fill: "#c8b286", w: 1.4 });

const ONE = (x, y, s, c = "#8d2f22") => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${s}" fill="${c}" style="font-family:var(--display)">1</text>`;
const slip = (x, y, r) => `<g transform="translate(${x} ${y})rotate(${r})">${pen(box(-5, -3, 5, 3), { fill: "#f6ecd0", w: .9, amp: .1 })}${ONE(0, 2.400, 6.500)}</g>`;
// every ticket says one
const boothL = won =>
  W(-28, -52, 28, 0, "#a33b26", 1.6) + [-14, 0, 14].map(a => line([[a, -20], [a, 0]], .9, INK, .5)).join("") +
  (won ? W(-22, -46, 22, -20, "#8d5a3a", 1.4) + [-40, -33, -26].map(h => line([[-21, h], [21, h]], .9, INK, .55)).join("")
    : W(-22, -46, 22, -20, "#2a170a", 1.4) + lord(-3, -14, "#2c6b49", "#eebd8e", pen([[-7, -2], [-5, -6], [5, -6], [8, -1]], { fill: "#3a8a60", w: 1.1, amp: .2 }), .8) + `<circle cx="13" cy="-37" r="5" fill="url(#cpGlow)"/>`) +
  W(-31, -21, 31, -16, "#c79d68", 1.4) + Array.from({ length: 6 }, (_, i) => { const a = -36 + i * 12; return pen([[a + 1.500, -66], [a + 10.500, -66], [a + 12, -52], ...arc(a + 6, -52, 6, 5, 0, 180, 5)], { fill: i % 2 ? "#eadcb8" : "#2c6b49", w: 1.2, amp: .2 }); }).join("") +
  line([[0, -66], [0, -72]], 1.5) + pen(arc(0, -82, 11, 11, 0, 345, 14), { fill: "#e2ac3a", w: 1.6, amp: .3 }) + ONE(0, -76.500, 17, INK) +
  (won ? slip(-44, -4, -18) + slip(-36, 7, 30) + slip(43, 2, 12) + slip(50, -9, -40) + slip(37, 10, 70)
    : pen([[20, -18], [34, -20], [40, -8], [34, -1], [46, 3], [58, -2], [62, 5], [44, 11], [26, 6], [30, -8], [26, -13], [20, -12]], { fill: "#f6ecd0", w: 1.1, amp: .3 }) + [[31, -15], [34, 4], [52, 4]].map(([a, b]) => ONE(a, b + 2, 6.500)).join("") + pen(arc(-42, -6, 8, 8, 0, 345, 12), { fill: "#f6ecd0", w: 1.2, amp: .2 }) + pen(arc(-42, -6, 3, 3, 0, 345, 7), { fill: "#a97a52", w: 1, amp: .1 }) + pen([[-35, -2], [-32, 3], [-22, 4]], { w: 1.1 }));

const footman = (x, y, c = "#8d3f28") => lord(x, y, c, "#dcb48e", pen([[-5, 1], [-5, -4], [0, -6.500], [5, -4], [5, 1], [2, -2.500], [-2, -2.500]], { fill: "#f3ead2", w: 1, amp: .2 }), .82) + line([[x - 3, y - 2], [x - 3, y + 3]], 1.5) + line([[x + 3, y - 2], [x + 3, y + 3]], 1.5);
const florian = (x, y) => lord(x, y, "#b0653a", "#eebd8e", pen([[-5, 0], [-6, -4], [-2, -7], [3, -6.500], [6, -3], [4.500, 1], [2, -2], [-2, -2]], { fill: "#e2c26a", w: 1, amp: .3 }) + pen([[-8, 5], [-4, 3.500], [0, 4.500], [4, 3.500], [8, 5], [4, 7.500], [0, 6.500], [-4, 7.500]], { fill: "#fbf4e0", w: 1, amp: .2 }), .86);
// eleven yards of ancestors
const treeL = won => won
  ? pen([[-44, -20], [40, -24], [41, -12], [-43, -8]], { fill: "#eadcb8", w: 1.5 }) + pen(arc(-44, -14, 3.500, 6, 0, 345, 9), { fill: "#d8c59b", w: 1.2, amp: .1 }) + pen([[-8, -22], [-2, -22.500], [-2, -10], [-8, -9.600]], { fill: "#a33b26", w: 1 }) + line([[-5, -10], [-9, 2]], 1.6, "#a33b26") + footman(-30, 0) + footman(28, -2) + florian(66, 2)
  : (() => { const top = x => -43 + 5 * Math.cos(x / 30), X = Array.from({ length: 17 }, (_, i) => -84 + i * 10.500), g = (x, y) => [x, top(x) + 17 + y], ink = "#6d5130";
    return footman(70, -2) + footman(98, 1) + pen([...X.map(x => [x, top(x)]), ...X.slice().reverse().map(x => [x, top(x) + 34])], { fill: "#f3e7c6", w: 1.6 }) +
      pen([g(-76, 0), g(-40, 1), g(0, 0), g(40, 1), g(78, 0)], { w: 2.200, ink }) + [[-58, -1], [-34, 1], [-12, -1], [12, 1], [34, -1], [56, 1]].map(([x, k]) => pen([g(x - 6, 0), g(x + 2, k * 7), g(x + 9, k * 10)], { w: 1.2, ink }) + pen([g(x + 2, k * 7), g(x - 6, k * 11)], { w: 1, ink }) + [[x + 9, k * 10], [x - 6, k * 11]].map(([a, b], i) => { const [u, v] = g(a, b); return i ? pen(box(u - 3, v - 2.400, u + 3, v + 2.400), { fill: "#dcc698", w: .9, amp: .1, ink }) : `<circle cx="${u.toFixed(1)}" cy="${v.toFixed(1)}" r="2.700" fill="${x % 3 ? "#c98f62" : "#a98cdc"}" stroke="${ink}" stroke-width=".9"/>`; }).join("")).join("") +
      // the twig. It is mostly a leaf
      pen([g(-76, 0), g(-80, -7), g(-76, -11), g(-73, -6)], { fill: "#7fa05e", w: 1 }) + pen(arc(...g(-76.500, -6), 7, 8, 0, 350, 10), { w: 1.2, ink: "#a32a1d" }) +
      pen(arc(86, -26, 5, 18.500, 0, 345, 14), { fill: "#e2d1a4", w: 1.5, amp: .2 }) + pen(arc(86, -26, 2.200, 9, 0, 345, 9), { w: 1, close: true, amp: .1 }) + line([[62, -12], [70, -10]], 1.6) + florian(-92, 2) + line([[-87, -14], [-82, -18]], 1.8, "#b0653a"); })();

const bowls = (x, y, n) => Array.from({ length: n }, (_, i) => { const a = x + jit(1.200) + (i > 8 ? (i - 8) * .5 : 0), b = y - i * 3.600; return pen([[a - 7, b - 4.500], [a + 7, b - 4.500], [a + 4, b], [a - 4, b]], { fill: i % 3 ? "#e9dcb8" : "#c98f62", w: .9, amp: .15 }); }).join("");
const pot = (x, on) => line([[x - 19, 2], [x - 1, -48]], 1.8, "#6b452a") + line([[x + 19, 2], [x + 1, -48]], 1.8, "#6b452a") + line([[x, -48], [x, -32]], 1.2) +
  (on ? `<circle class="cv-flick" cx="${x}" cy="-4" r="22" fill="url(#cpGlow)" opacity=".8"/><path class="cv-flick" d="M${x - 10} 2q-3-8 3-13 0 5 3 6 0-9 5-13 1 7 4 9 2-2 2-5 5 7 1 16Z" fill="url(#cpForge)"/>` : "") + line([[x - 11, 3], [x + 10, -1]], 2.800, "#5b3a20") + line([[x - 10, -1], [x + 11, 3]], 2.800, "#5b3a20") +
  pen([[x - 15, -31], [x + 15, -31], [x + 14, -19], [x + 8, -11], [x - 8, -11], [x - 14, -19]], { fill: "#3a3431", w: 1.6 }) + (on ? pen(arc(x, -31, 14, 3.500, 0, 345, 12), { fill: "#c9793f", w: 1.3, amp: .2 }) : pen(arc(x, -31, 14, 3.500, 0, 345, 12), { fill: "#1c1714", w: 1.3, amp: .2 }));
const soupL = won => pot(-36, !won) + pot(6, !won) + (won ? "" : `<g class="q-steam">${[-36, 6].map(x => pen([[x - 4, -38], [x - 1, -45], [x - 6, -52], [x - 2, -60]], { w: 1.3, op: .45 }) + pen([[x + 5, -37], [x + 8, -44], [x + 4, -50], [x + 7, -56]], { w: 1.3, op: .45 })).join("")}</g>`) +
  W(30, -20, 62, -15, "#c79d68", 1.4) + line([[34, -15], [34, 2]], 2.400, "#8d5a3a") + line([[58, -15], [58, 2]], 2.400, "#8d5a3a") + bowls(39, -20, won ? 13 : 6) + bowls(54, -20, won ? 10 : 3) +
  (won ? line([[-62, 3], [-54, -20]], 2, "#9a6a40") + pen([[-65, 1], [-58, 1], [-57, 8], [-67, 8]], { fill: "#877d72", w: 1.2 })
    : lord(-15, -4, "#e9dfc6", "#dcb48e", pen([[-5, -2], [-7, -8], [-2, -11], [3, -11], [7, -8], [5, -2]], { fill: "#fbf4e0", w: 1.1, amp: .3 }), .9) + line([[-10, -18], [1, -30], [3, -37]], 1.8, "#9a6a40"));

// the row: two leaves each to begin with
const beansL = won => pen([[-76, 2], [-70, -12], [-20, -15], [30, -14], [72, -12], [78, 2], [30, 6], [-30, 6]], { fill: "#9a7448", w: 1.5 }) + hatch(-64, -6, 9, 3, 12, 11, .3, .35) +
  [-58, -36, -14, 8, 30, 52].map((x, k) => { const h = won ? 50 + k % 3 * 4 : 30;
    return line([[x - 7, 0], [x + 1, -h]], 1.7, "#8d6a48") + line([[x + 9, 0], [x - 1, -h]], 1.7, "#8d6a48") + (won
      ? pen([[x - 6, -2], [x + 3, -12], [x - 4, -20], [x + 4, -28], [x - 2, -36], [x + 2, -h - 3]], { w: 1.9, ink: "#55703c" }) + [[-8, -9], [6, -13], [-7, -19], [7, -24], [-6, -30], [5, -35], [-4, -h + 4], [3, -h - 4]].map(([a, b], i) => pen([[x + a - 5, b + 2], [x + a - 2, b - 4], [x + a + 3, b - 4], [x + a + 5, b + 1], [x + a, b + 4]], { fill: i % 2 ? "#7f9a55" : "#96ad66", w: .9, amp: .3 })).join("") + line([[x + 7, -18], [x + 8, -9]], 2.400, "#5f8040") + line([[x - 7, -27], [x - 8, -19]], 2.400, "#5f8040") + `<circle cx="${x + 1}" cy="${-h + 12}" r="2.300" fill="#c8452f"/><circle cx="${x - 5}" cy="-14" r="2" fill="#c8452f"/>`
      : line([[x + 1, 0], [x + 1, -6]], 1.5, "#55703c") + pen([[x + 1, -6], [x - 4, -9], [x - 1, -11]], { fill: "#96ad66", w: .9, amp: .1 }) + pen([[x + 1, -6], [x + 6, -9], [x + 3, -11]], { fill: "#7f9a55", w: .9, amp: .1 })); }).join("") +
  (won ? pen([[70, 4], [68, -8], [80, -8], [78, 4]], { fill: "#877d72", w: 1.2 }) + line([[80, -5], [88, -10]], 1.8, "#877d72") + line([[69, -8], [74, -14], [79, -8]], 1.1)
    : pen([[66, 5], [67, -12], [64, -22], [70, -28], [78, -24], [84, -10], [87, 5]], { fill: "#9a95a0", w: 1.5 }) + pen([[56, -21], [58, -30], [66, -33], [71, -27], [68, -19], [61, -17]], { fill: "#b3aeb8", w: 1.3 }) + pen(arc(60, -23.500, 3, 3.600, 0, 345, 8), { fill: "#e6cfb0", w: 1, amp: .1 }) + line([[71, -26], [67, -12], [67, -2]], 3, "#6a4d99") + line([[70, -18], [60, -9], [55, -2]], 3, "#9a95a0") + line([[56, -4], [52, 0]], 1.6, "#55703c"));

// the clock in the square, and a railing one may lean on. One man doesn't
const standsL = won => pen([[-86, 4], [-60, -7], [60, -7], [86, 4]], { fill: "#d6c296", w: 1.2 }) +
  W(-16, -94, 16, -4, "#cdb88e", 1.7) + hatch(-11, -52, 7, 0, 4, 2, 11, .4) + W(-20, -98, 20, -92, "#dccaa2", 1.4) + pen([[-22, -98], [0, -132], [22, -98]], { fill: "#9a5228", w: 1.8 }) + line([[0, -132], [0, -142]], 1.5) + pen(arc(0, -78, 11.500, 11.500, 0, 345, 16), { fill: "#fbf4e0", w: 1.7, amp: .3 }) + [0, 90, 180, 270].map(a => `<path d="M0-87v2.500" stroke="${INK}" stroke-width="1.3" transform="rotate(${a} 0 -78)"/>`).join("") + line([[0, -78], [0, -85]], 1.5) + line([[0, -78], won ? [5, -75] : [-5, -81]], 1.8) +
  (won ? "" : lord(0, -7, "#8f4f2c", "#4a4644", pen([[-5, 4], [-6, -3], [-4, -7], [0, -9], [4, -7], [6, -3], [5, 4]], { fill: "#5a5753", w: 1.3, amp: .2 }) + [[-5, -5, -10, -10], [-2, -8, -3, -15], [2, -8, 3, -15], [5, -5, 10, -10]].map(([a, b, c, d]) => line([[a, b], [c, d]], 1.7)).join("") + line([[-3.500, -1], [3.500, -1]], 1.8, "#ff9a34"), 1.5)) +
  [-1, 1].map(k => Array.from({ length: 8 }, (_, i) => { const x = k * (20 + i * 8), d = !won && k > 0 && i > 2 && i < 6 ? [3, 5, 3][i - 3] : 0; return line([[x, 1], [x, -19 + d]], 1.6, "#35302d") + `<path d="M${x - 2} ${-18 + d}L${x} ${-23 + d} ${x + 2} ${-18 + d}Z" fill="#35302d"/>`; }).join("") + line(k > 0 && !won ? [[18, -14], [40, -14], [52, -8], [62, -14], [80, -14]] : [[k * 18, -14], [k * 80, -14]], 2.200, "#35302d") + line([[k * 18, -3], [k * 80, -3]], 1.8, "#35302d")).join("") + (won ? pen([[44, -16], [57, -16], [57, -11.500], [44, -11.500]], { fill: "#e2ac3a", w: 1 })
    : [[3, -66, 4, 1], [4, -50, 5, 1], [2, -34, 4, 0], [3, 48, 3, 1], [12, 68, 4, 0]].map(([n, x, y, f]) => who(n, x, y, f, 1.15).svg).join(""));

// people against money
const scalesL = won => { const t = won ? 9 : -7, pan = (x, y) => line([[x, y - 24], [x - 13, y]], 1) + line([[x, y - 24], [x + 13, y]], 1) + pen([[x - 16, y], [x + 16, y], [x + 10, y + 6], [x - 10, y + 6]], { fill: "#d9a83c", w: 1.4 }), sack = (x, y) => pen([[x - 6, y], [x - 7, y - 7], [x - 2.500, y - 11], [x - 4, y - 14], [x + 4, y - 14], [x + 2.500, y - 11], [x + 7, y - 7], [x + 6, y]], { fill: "#d8c59b", w: 1.2, amp: .2 }) + `<circle cx="${x}" cy="${y - 5}" r="2" fill="#e2ac3a" stroke="${INK}" stroke-width=".7"/>`;
  return W(-54, -46, 12, 0, "#dfcfa2", 1.7) + pen([[-62, -44], [-21, -78], [20, -44]], { fill: "#3c7a57", w: 1.8 }) + [-53, -61].map((h, i) => line([[-50 + i * 10, h], [8 - i * 10, h]], .8, INK, .4)).join("") + W(-27, -92, -15, -73, "#e6d6aa", 1.4) + pen([[-31, -92], [-21, -102], [-11, -92]], { fill: "#e2ac3a", w: 1.4 }) + pen([[-32, 0], [-32, -20], ...arc(-22, -20, 10, 10, 180, 360, 7), [-12, 0]], { fill: "#10311f", w: 1.5 }) + lit(-44, -18, 9, 12) + lit(1, -18, 9, 12) + pen(arc(-21, -55, 6, 6, 0, 345, 10), { fill: "#e6d6aa", w: 1.3, amp: .2 }) +
    `<g transform="translate(13 0)">` + W(26, 0, 50, 4, "#8d5a3a", 1.4) + line([[38, 1], [38, -62]], 3.400, "#6b452a") + line([[14, -54 - t], [62, -54 + t]], 3, "#6b452a") + `<circle cx="38" cy="-55" r="3.600" fill="#e2ac3a" stroke="${INK}" stroke-width="1.2"/>` + pan(14, -24 - t) + pan(62, -24 + t) +
    sack(56, -24 + t) + sack(67, -24 + t) + sack(62, -34 + t) + (won ? "" : [[7, 0], [14, 1], [20, 6]].map(([x, n]) => who(n, x, -24 - t, n === 1, .86).svg).join("") + lord(84, 2, "#2f6f4e", "#d9a83c", pen([[-5, -3], [-5, -9], [-2, -5], [0, -10], [2, -5], [5, -9], [5, -3]], { fill: "#f0cf6a", w: 1, amp: .1 }), 1.05)) + "</g>"; };

const wheel = (x, y, r) => pen(arc(x, y, r, r, 0, 350, 20), { w: 2.200, close: true, ink: "#4b2f1a" }) + [0, 45, 90, 135].map(a => { const c = r * Math.cos(a * Math.PI / 180), s = r * Math.sin(a * Math.PI / 180); return line([[x - c, y - s], [x + c, y + s]], 1.1, "#4b2f1a"); }).join("") + `<circle cx="${x}" cy="${y}" r="2.400" fill="#e2ac3a" stroke="${INK}" stroke-width=".9"/>`;
const trunk = (x, y, w, h, c) => W(x - w, y - h, x + w, y, c, 1.3) + line([[x - w * .5, y - h], [x - w * .5, y]], 1.3, "#4b2f1a") + line([[x + w * .5, y - h], [x + w * .5, y]], 1.3, "#4b2f1a");
// Mother's coach, and Mother's letter. It hangs out of the window and isn't done yet
const coachL = won => (won ? "" : trunk(-14, -52, 13, 11, "#9a6a40") + trunk(12, -52, 11, 8, "#5d4183") + trunk(-6, -63, 12, 8, "#b88a5e") + pen(arc(14, -64, 7, 4, 180, 360, 7), { fill: "#a33b26", w: 1.1 })) +
  line([[-42, -10], [42, -10]], 2.600, "#4b2f1a") + pen([[-36, -48], [-30, -52], [30, -52], [36, -48], [34, -24], [24, -14], [-24, -14], [-34, -24]], { fill: "#7a5fa8", w: 1.8 }) + line([[-35, -32], [35, -32]], 1.3, "#e2ac3a") + line([[-36, -50], [36, -50]], 2.400, "#e2ac3a") +
  W(-31, -46, -15, -34, "#2a1c36", 1.2) + W(15, -46, 31, -34, "#2a1c36", 1.2) + (won ? W(-9, -48, 9, -14, "#1f1526", 1.4) + pen([[9, -48], [24, -45], [24, -11], [9, -14]], { fill: "#8d74b8", w: 1.4 }) + line([[-8, -12], [-8, -4], [6, -4], [6, -12]], 1.3)
    : W(-9, -48, 9, -14, "#8d74b8", 1.4) + W(-6, -45, 6, -34, "#2a1c36", 1.1) + line([[5, -25], [5, -22]], 2, "#e2ac3a")) +
  pen([[-3, -53], [-5, -60], [0, -57], [5, -60], [3, -53]], { fill: "#e2ac3a", w: 1, amp: .1 }) + pen([[36, -30], [52, -30], [54, -22], [40, -18]], { fill: "#5d4183", w: 1.4 }) + line([[52, -14], [72, -9]], 2.200, "#6b452a") + wheel(-26, -10, 13) + wheel(38, -7, 10) +
  (won ? trunk(-58, 4, 12, 12, "#9a6a40") + pen([[-66, -8], [-61, -13], [-54, -13], [-50, -8]], { fill: "#b0653a", w: 1.1 }) + pen([[58, 4], [62, 0], [70, 1], [72, 5]], { fill: CREAM, w: 1 })
    : pen([[17, -40], [28, -40], [29, -22], [26, -8], [34, 2], [56, 5], [72, 3], [74, 9], [52, 13], [26, 10], [15, -4], [18, -20]], { fill: "#fbf4e0", w: 1.3 }) + [[19, -34], [20, -29], [20, -24], [19, -19], [18, -13], [18, -7]].map(([a, b]) => line([[a, b], [a + 7, b]], .8, INK, .6)).join("") + line([[32, 6], [66, 8]], .8, INK, .6) + pen(arc(23, -41, 3, 3, 0, 345, 7), { fill: "#a32a1d", w: .9, amp: .1 }));

// forty people between ropes, all of them keeping one place
const ropesL = won => { let d = pen([[-68, 5], [-62, -66], [62, -66], [68, 5]], { fill: "#d9c594", w: 1.1, op: .9 }); seed(404);
  for (let r = 0; r < 4; r++) { const y = -48 + r * 17, X = [-62, -31, 0, 31, 62];
    if (!won) for (let i = 0; i < 10; i++) d += who(GREY, -55.500 + i * 12 + jit(.7) + (r % 2) * 2, y - 2, r % 2, 1.02, COATS[0], pick(FACES)).svg;
    d += X.map((x, i) => i < 4 ? `<path d="M${x} ${y - 9}Q${x + 15.500} ${y - 3} ${x + 31} ${y - 9}" fill="none" stroke="#8d2f22" stroke-width="2"/>` : "").join("") + X.map(x => line([[x, y + 2], [x, y - 10]], 1.8, "#6b4a1c") + `<circle cx="${x}" cy="${y - 11}" r="1.900" fill="#e2ac3a" stroke="${INK}" stroke-width=".8"/>`).join(""); }
  return d + (won ? [[-44, -36], [-18, -50], [14, -22], [40, -38], [-34, -4], [46, 0], [4, -1]].map(([x, y]) => pen([[x - 4, y], [x - 4.500, y - 3.500], [x - 1, y - 4], [x + 3.500, y - 4.500], [x + 1, y - 2.500], [x + 4, y - 1.500], [x, y]], { fill: "#cfccc4", w: .9, amp: .1 })).join("") : ""); };

// the sea goes to the left of it; the tall sheet turns it round
const SUN = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#e2b04a"/><path d="${Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `M${(x + r * 1.400 * Math.cos(a)).toFixed(1)} ${(y + r * 1.400 * Math.sin(a)).toFixed(1)}L${(x + r * 2.100 * Math.cos(a)).toFixed(1)} ${(y + r * 2.100 * Math.sin(a)).toFixed(1)}`; }).join("")}" stroke="#e2b04a" stroke-width="${(r * .4).toFixed(1)}"/>`;
const boatL = won => `<g class="q-boat">` + line([[-2, -16], [-2, -104]], 3, "#6b452a") + line([[-50, -20], [-2, -100], [48, -22]], .9, INK, .6) +
  (won ? pen([[2, -94], [34, -72], [44, -48], [38, -30], [2, -34]], { fill: "#efe3c4", w: 1.6 }) + line([[14, -84], [20, -34]], .8, INK, .35) + SUN(22, -57, 6.500)
    : pen([[-34, -78], [-20, -82], [0, -81], [18, -82], [32, -78], [18, -74], [0, -73], [-20, -74]], { fill: "#efe3c4", w: 1.5 }) + [-20, -4, 14].map(x => line([[x, -82], [x + 2, -74]], 1.3)).join("")) +
  pen([[-2, -104], [-25, -107], [-19, -100], [-26, -93], [-2, -94]], { fill: "#5d4183", w: 1.4 }) + SUN(-12, -100, 2.300) +
  // something has the shape of a chair
  (won ? [-43, -11].map(x => W(x - 2.500, -26, x + 2.500, -14, "#c9a24b", 1.2)).join("") + pen([[-50, -21], [-49, -40], [-46, -44], [-41, -44], [-38, -41], [-37, -66], [-32, -62], [-27, -75], [-22, -62], [-17, -66], [-16, -41], [-13, -44], [-8, -44], [-5, -40], [-4, -21], [-11, -24], [-19, -20], [-27, -24], [-35, -20], [-43, -24]], { fill: "#fbf5e4", w: 1.8 }) + pen([[-38, -41], [-36, -35], [-18, -35], [-16, -41]], { w: 1.1, op: .6 }) + [[-27, -66, -27, -42], [-44, -38, -43, -27], [-10, -38, -11, -27], [-31, -32, -33, -23], [-22, -32, -20, -23]].map(([a, b, c, d]) => line([[a, b], [c, d]], .9, INK, .45)).join("") + line([[-38, -52], [-27, -49], [-16, -52]], 1.6, "#8d6a48")
    : pen([[-34, -16], [-34, -22], [-14, -22], [-14, -16]], { fill: "#f6efdc", w: 1.2 }) + line([[-34, -19], [-14, -19]], .8, INK, .5)) +
  W(20, -32, 42, -16, "#8d5a3a", 1.4) + lit(31, -20, 7, 7) + pen([[-58, -20], [-40, -16], [42, -16], [58, -24], [48, 3], [38, 7], [-40, 7], [-50, 1]], { fill: "#2f5241", w: 1.9 }) + line([[-55, -12], [-40, -9], [42, -9], [54, -15]], 1.5, "#e2ac3a") + [-26, -6, 14].map(x => `<circle cx="${x}" cy="-2" r="2.200" fill="#1a2a22" stroke="#e2ac3a" stroke-width=".8"/>`).join("") + "</g>" +
  `<path d="M-58 8q9-5 18 0t18 0 18 0 18 0 18 0 18 0" fill="none" stroke="#2f4a44" stroke-width="1.3" opacity=".7"/>` + (won ? `<path d="M56 2q14-3 26 2M54 9q20-3 42 3" fill="none" stroke="#f3ead2" stroke-width="1.6" opacity=".8"/>` : "");
const crate = (x, y, w, h) => W(x - w, y - h, x + w, y, "#b88a5e", 1.4) + line([[x - w, y - h], [x + w, y]], 1) + line([[x + w, y - h], [x - w, y]], 1);
const pierL = won => [-52, -26, 0, 26].map(x => line([[x, 2], [x, 20]], 3, "#5b3a20")).join("") + pen([[-60, -3], [46, -3], [50, 4], [-60, 4]], { fill: "#b88a5e", w: 1.5 }) + Array.from({ length: 10 }, (_, i) => line([[-50 + i * 10, -3], [-50 + i * 10, 4]], .8, INK, .6)).join("") + line([[-54, -3], [-54, -13]], 4.500, "#4b3a2a") + line([[-57, -13], [-51, -13]], 3, "#4b3a2a") + lamp(38, -2, true, 32) +
  (won ? line([[-53, -8], [-46, 0], [-38, -5], [-34, 1]], 1.6, "#8d6a48") : line([[-54, -10], [-64, -8], [-74, -14]], 1.4, "#8d6a48")) + crate(2, -3, 9, 15) + crate(20, -3, 8, 11) + (won ? "" : crate(6, -18, 7, 10)) +
  (won ? "" : line([[-44, -4], [-76, -16]], 3.500, "#9a6a40"));
// next to the queue, not in it: long, thin, and no hurry at all
const steward = (x, y) => lord(x, y, "#2c4a3a", "#cfc8b8", pen([[-7, -2.500], [-4, -3.500], [-4, -14], [4, -14], [4, -3.500], [7, -2.500]], { fill: "#3a3a38", w: 1.2, amp: .15 }), 1.55) + line([[x - 3, y - 32], [x - 4, y - 20]], 1.8, "#e2ac3a") + line([[x + 3, y - 32], [x + 4, y - 17]], 1.8, "#e2ac3a") + `<circle cx="${x - 6}" cy="${y - 15}" r="1.900" fill="#a8a59c" stroke="${INK}" stroke-width=".8"/><circle cx="${x + 6}" cy="${y - 15}" r="1.900" fill="#a8a59c" stroke="${INK}" stroke-width=".8"/>`;

// ---------- the town: seven houses, drawn once. Walls are `color`, roofs `fill` ----------
const wall = (x0, y0, x1, y1) => pen(box(x0, y0, x1, y1), { fill: "currentColor", w: 1.2, amp: .35 });
const roof = pts => `<path d="${trace(pts, .4, true)}" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>`;
const pane = (x, y, c = "#6b5334") => pen(box(x - 1.800, y - 5, x + 1.800, y), { fill: c, w: .8, amp: .1 });
const door = x => pen([[x - 2.400, 0], [x - 2.400, -6.500], [x, -8], [x + 2.400, -6.500], [x + 2.400, 0]], { fill: "#5b3a20", w: .9, amp: .1 });
const HOUSES = () => [
  wall(-9, -20, 9, 0) + roof([[-11, -19], [0, -34], [11, -19]]) + door(-3.500) + pane(4, -3) + pane(-4, -12) + pane(4, -12, "#ffc45e") + `<circle cy="-23.500" r="1.800" fill="#6b5334"/>`,
  W(8, -31, 12, -20, "#a97a52", 1) + wall(-14, -14, 14, 0) + roof([[-17, -13], [-12, -25], [12, -25], [17, -13]]) + door(0) + pane(-8, -4, "#ffc45e") + pane(8, -4),
  wall(-8, -18, 8, 0) + roof([[-9, -18], [-9, -23], [-5.500, -23], [-5.500, -28], [-2, -28], [-2, -32], [2, -32], [2, -28], [5.500, -28], [5.500, -23], [9, -23], [9, -18]]) + door(3) + pane(-3.500, -3) + pane(-3.500, -11, "#ffc45e") + pane(3.500, -11),
  wall(-10, -12, 10, 0) + wall(-12, -23, 12, -12) + line([[-12, -12], [-4, -23]], 1, "#6b452a") + line([[12, -12], [4, -23]], 1, "#6b452a") + line([[-12, -12], [12, -12]], 1.5, "#6b452a") + roof([[-14, -22], [0, -37], [14, -22]]) + door(-4) + pane(4, -3, "#ffc45e") + pane(0, -14),
  wall(-7, -26, 7, 0) + roof([[-9, -25], [0, -42], [9, -25]]) + door(0) + pane(-3, -11) + pane(3, -11) + pane(0, -19, "#ffc45e"),
  wall(-12, -13, 12, 0) + roof([[-14, -12], [0, -24], [14, -12]]) + door(5) + pane(-5, -4) + line([[-12, -9], [1, -9]], 1.4, "#a33b26"),
];
const WIDE = [11, 17, 9.500, 14, 9, 14], HIGH = [34, 31, 32, 37, 42, 24], WALLS = ["#e0cca0", "#d9c39a", "#e6d6b0", "#d3bb90", "#dcc6a6"], ROOFS = ["#a97a52", "#a4683f", "#b77a4e", "#8f6a58", "#7d8a72", "#86749a"];

function draw(kind, p) {
  const S = sheets[kind], { w, h } = S, tall = kind === "tall", won = p.won || {}, out = id => !!won[id], all = out("vane"), items = [], add = (...a) => items.push(...a), lay = S.lay, k = tall ? 1 : 1.12;
  seed(tall ? 61 : 67);
  const defs = `<defs>${FOLK().map((d, i) => `<g id="q${i}">${d}</g>`).join("")}${HOUSES().map((d, i) => `<g id="qh${i}">${d}</g>`).join("")}</defs>`;

  // ---- the street
  const ways = [...S.roads, ...lay.tails], street = ways.map(smooth), runs = S.roads.map(r => along(r, 7.500)), stones = ways.flatMap(r => along(r, 10)), cobble = [];
  for (const [x, y, nx, ny] of stones) for (let i = 0; i < 2; i++) { const o = jit(HALF - 4); cobble.push(`M${(x + nx * o).toFixed(1)} ${(y + ny * o).toFixed(1)}q2.500-2 5 0`); }
  const paved = [[HALF * 2 + 3, "#6f4f2e"], [HALF * 2, "#e6d3a4"]].map(([b, c]) => `<path d="${street.join("")}" fill="none" stroke="${c}" stroke-width="${b}" stroke-linecap="round" stroke-linejoin="round"/>`).join("") + `<path d="${cobble.join("")}" fill="none" stroke="${INK}" stroke-width=".9" opacity=".22"/>`;

  // ---- what must stay clear: [x0, y0, x1, y1]
  const pins = Object.entries(S.at).flatMap(([id, [x, y]]) => [[x - 34, y - 34, x + 34, y + 30], [x - 62, y + 22, x + 62, y + 56]]), names = Object.values(S.at).map(([x, y]) => [x - 40, y + 50, x + 40, y + 88]), marks = [...Object.values(lay.marks), [...lay.vane, 12, 50], [...lay.first, 8, 30]].flatMap(([x, y, s, a, b, c = 2, d = a]) => [[x - a * s, y - b * s, x + d * s, y + c]]);
  const hits = (r, list, m = 0) => list.some(q => r[0] < q[2] + m && r[2] > q[0] - m && r[1] < q[3] + m && r[3] > q[1] - m);

  // ---- three hundred and six people
  const spots = [];
  runs.forEach((run, leg) => run.forEach(([x, y, nx, ny, t], i) => { for (const file of [0, 1]) {
    const o = lay.side[leg] * (file ? 20.500 : 12), px = x + nx * o + jit(1), py = y + ny * o + 8 + jit(1);
    if (hits([px - 4, py - 16, px + 4, py], pins) || hits([px - 3, py - 12, px + 3, py], marks)) continue;
    spots.push({ x: px, y: py, flip: +(ny > 0), leg, t, file, of: LEGS[leg][t < .45 ? 0 : 1], key: file ? 1 + Math.sin(i * .21 + leg * 2.100) * .5 + rn() * .25 : rn() * .4 });
  } }));
  // some have made themselves comfortable, and want more room
  const comfy = lay.odd.map(([leg, t, n, c = 1]) => { const a = spots.filter(s => s.leg === leg && !s.file).sort((a, b) => Math.abs(a.t - t) - Math.abs(b.t - t))[0]; for (let i = spots.length; i--;) if (spots[i].leg === leg && Math.hypot(spots[i].x - a.x, spots[i].y - a.y) < 15) spots.splice(i, 1); return { ...a, n, c, key: -1 }; });
  spots.push(...comfy);
  const line306 = spots.sort((a, b) => a.key - b.key).slice(0, PEOPLE - comfy.reduce((a, f) => a + f.c - 1, 0));
  line306.sort((a, b) => a.leg - b.leg || a.t - b.t);
  const left = {};
  line306.forEach(f => { const n = f.n ?? (rn() * 13 | 0), c = pick(COATS), face = pick(FACES), g = left[f.of] = (left[f.of] || 0) + 1, drop = rn();
    if (!out(f.of)) return add(who(n, f.x, f.y, f.flip, k * (.94 + drop * .14), c, face));
    // gone: a few are still on their way home, and something is always left behind
    if (!all && g % 13 === 4) add(who(WALKER, f.x, f.y, f.flip ? 0 : 1, k, c, face)); else if (g % 11 === 7) add(who(drop > .5 ? FALLEN : STOOL, f.x, f.y, f.flip, k)); else if (g % 5 === 2) add({ y: f.y, svg: `<path d="M${f.x.toFixed(1)} ${f.y.toFixed(1)}l4-1.500 1 2.500-4 1.500Z" fill="#f6ecd0" stroke="${INK}" stroke-width=".7"/>` }); });

  // ---- the landmarks, each from its own dice, so that one which changes leaves the others as they are
  const L = { palace: () => palaceL(all), tickets: () => boothL(out("tickets")), tree: () => treeL(out("tree")), soup: () => soupL(out("soup")), beans: () => beansL(out("beans")), stands: () => standsL(out("stands")), buyout: () => scalesL(out("buyout")), mother: () => coachL(out("mother")), forty: () => ropesL(out("forty")) };
  Object.entries(L).forEach(([id, f], i) => { seed(900 + i); const [x, y, s] = lay.marks[id]; add(at(x, y, s, f())); });

  // ---- the town along the street
  seed(tall ? 101 : 103);
  const shoreAt = x => { const q = lay.sea.slice().sort((a, b) => a[0] - b[0]); let i = 1; while (i < q.length - 1 && q[i][0] < x) i++; const [[a, b], [c, d]] = [q[i - 1], q[i]]; return b + (d - b) * (x - a) / (c - a); }, wet = (x, y) => y > shoreAt(x) - 8, built = [], cart = lay.ruts.flatMap(c => along(c, 12)),
    taken = r => r[0] < 4 || r[2] > w - 4 || r[1] < 8 || r[3] > h - 6 || wet(r[0], r[3]) || wet(r[2], r[3]) || hits(r, pins, 1) || hits(r, names) || hits(r, marks, 3) || cart.some(([x, y]) => x > r[0] - 7 && x < r[2] + 7 && y > r[1] && y < r[3] + 6) || stones.some(({ 0: x, 1: y }) => x > r[0] - HALF - 1 && x < r[2] + HALF + 1 && y > r[1] - HALF + 12 && y < r[3] + HALF + 1);
  // houses stand in short rows, wall to wall
  const row = (x, y, n, d = 0) => {
    const kin = Array.from({ length: n }, () => { const i = rn() * 6 | 0, z = k * (.94 + rn() * .12); return [i, z, WIDE[i] * z - .8]; }), W2 = kin.reduce((a, [, , b]) => a + b, 0), top = Math.max(...kin.map(([i, z]) => HIGH[i] * z)), cx = x + (d === "under" ? 0 : d * W2), by = d === "under" ? y + top : y, r = [cx - W2, by - top, cx + W2, by];
    if (taken(r) || hits(r, built, 3)) return false; built.push(r); let a = r[0];
    for (const [i, z, b] of kin) { add({ y: by, svg: `<use href="#qh${i}" transform="translate(${(a + b).toFixed(1)} ${(by + jit(.6)).toFixed(1)})scale(${(rn() > .5 ? z : -z).toFixed(2)} ${z.toFixed(2)})" fill="${pick(ROOFS)}" color="${pick(WALLS)}"/>` }); a += b * 2; }
    return true; };
  for (const run of S.roads.map(r => along(r, 26))) for (const [x, y, nx, ny] of run) for (const d of [1, -1]) { const ux = nx * d, uy = ny * d; for (let n = 2 + rn() * 3 | 0; n && !(Math.abs(uy) < .6 ? row(x + ux * (HALF + 5), y + 12, n, Math.sign(ux)) : uy < 0 ? row(x, y - HALF - 5, n) : row(x, y + HALF + 6, n, "under")); n--); }
  for (let i = 0; i < lay.more; i++) row(20 + rn() * (w - 40), 50 + rn() * (h - 60), 1 + rn() * 4 | 0);
  const grow = (n, m, make, up) => { for (let i = 0, t = 0; i < n && t < n * 12; t++) { const x = 12 + rn() * (w - 24), y = 30 + rn() * (h - 40), r = [x - m, y - up, x + m, y]; if (taken(r) || hits(r, built, 1)) continue; built.push(r); add(make(x, y)); i++; } };
  grow(tall ? 24 : 34, 9, (x, y) => tree(x, y, .95), 24); grow(tall ? 12 : 22, 6, tuft, 7);

  // ---- the harbour
  seed(tall ? 211 : 223);
  const [bx, by, bs] = all ? lay.away : lay.boat, flip = tall ? -1 : 1, turned = (x, y, s, body) => ({ y, svg: `<g transform="translate(${x} ${y})scale(${s * flip} ${s})">${body}</g>` });
  add(turned(bx, by, bs, boatL(all)), turned(...lay.pier, pierL(all)));
  if (!all) add(at(...lay.vane, steward(0, 0)));
  for (const [x, y] of lay.waves) if (Math.hypot(x - bx, y - by) > 62 * bs) add(wave(x, y, k));
  if (out("mother")) { const [x, y] = lay.paper; add(at(x, y, 1, pen([[-9, -4], [-4, -4], [0, -11], [4, -4], [9, -4], [5, 2], [-5, 2]], { fill: "#fbf4e0", w: 1.1, amp: .2 }) + line([[0, -11], [0, -4]], .8))); }
  if (lay.compass) add(compass(...lay.compass));
  // who has been beaten at the door comes round again
  if (!out("step")) add(at(...lay.first, garrick())); else if (!out("forty")) add(at(...lay.again, garrick()));
  if (all) add(at(...lay.sweep, lord(0, 0, "#77664e", "#a8764e", pen([[-5, -1], [-4, -5], [4, -5], [6, -1]], { fill: "#77633f", w: 1, amp: .2 }), .8) + line([[5, -14], [14, 2]], 1.6, "#9a6a40") + pen([[11, 0], [16, -1], [19, 5], [11, 5]], { fill: "#d9b65c", w: 1 })));

  // while they queued, a cart went out by the other door
  const ruts = all ? lay.ruts.map(r => [-3, 3].map(o => `<path d="${smooth(r.map(([x, y]) => [x + o, y + o * .6]))}" fill="none" stroke="#6b452a" stroke-width="1.500" stroke-dasharray="7 2.500" opacity=".7"/>`).join("")).join("") : "";
  const washes = lay.wash.map(([c, ...r], i) => wash("cqW" + i, c, ...r)).join("");
  return sheetOf(S, defs + paper(S) + stains(w, h, tall ? 11 : 14) + washes + shore(lay.sea, lay.shut) + paved + ruts, items);
}
const garrick = () => lord(0, 0, "#8f4f2c", "#dcb48e", pen([[-5, -1], [-4, -6], [0, -8.500], [4, -6], [6, -1]], { fill: "#c9793f", w: 1.1, amp: .2 }) + line([[-4, 2.500], [0, 1.500], [4, 2.500]], 1.5, "#e2c26a"), .84);

// where things stand. marks: [x, y, size, half its width, its height, below]
sheets.tall.lay = {
  marks: { palace: [195, 206, 1, 108, 166, 20], tickets: [304, 372, .9, 50, 92], tree: [112, 544, .8, 104, 56], soup: [284, 574, .84, 66, 58], beans: [193, 752, .82, 86, 40], stands: [206, 1008, .84, 84, 140], buyout: [112, 1216, .8, 64, 104, 2, 105], mother: [272, 1238, .8, 72, 72], forty: [195, 1452, .96, 68, 74], pier: [84, 1840, 1, 50, 40] },
  side: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], tails: [[[195, 250], [195, 224]], [[195, 1688], [110, 1726], [66, 1784], [66, 1824]]],
  sea: [[392, 1724], [352, 1750], [300, 1790], [226, 1806], [140, 1820], [70, 1846], [0, 1856]], shut: "0 1924 392 1924", more: 240, odd: [[0, .6, TENT], [3, .8, CARDS, 2], [7, .25, GOOSE, 0], [9, .85, BED]],
  boat: [262, 1868, .84], away: [286, 1876, .84], pier: [112, 1842, .9], vane: [128, 1674, 1], waves: [[366, 1774], [330, 1824], [376, 1844], [60, 1900], [130, 1906], [200, 1900], [340, 1910]], paper: [172, 1880],
  first: [160, 244, .8], again: [300, 1474, .8], sweep: [106, 366, .8], ruts: [[[312, 214], [350, 250], [372, 330], [396, 400]], [[396, 1594], [360, 1674], [300, 1744], [170, 1794], [120, 1824]]],
  wash: [["#c98a2e", 195, 130, 240, 220, .3], ["#b4572a", 195, 1000, 250, 220, .16], ["#2f7a53", 70, 1200, 220, 200, .18], ["#6a4d99", 320, 1220, 200, 200, .18]] };
sheets.wide.lay = {
  marks: { palace: [160, 218, 1, 108, 166, 20], tickets: [352, 258, .96, 50, 92], tree: [596, 144, 1.24, 104, 56], soup: [566, 338, .9, 66, 58], beans: [832, 246, .94, 80, 40, 2, 92], stands: [1040, 202, .96, 84, 140], buyout: [932, 379, .84, 64, 104, 2, 106], mother: [1078, 526, .86, 72, 72, 8, 84], forty: [700, 506, .96, 68, 74], pier: [284, 604, 1, 60, 30] },
  side: [1, 1, 1, 1, 1, 1, -1, -1, -1, -1, -1], tails: [[[160, 262], [160, 236]], [[404, 566], [350, 590], [310, 606]]],
  sea: [[0, 392], [90, 408], [170, 452], [214, 520], [236, 590], [282, 640], [360, 672], [410, 702]], shut: "0 700", more: 240, odd: [[1, .72, TENT], [4, .3, CARDS, 2], [5, .3, GOOSE, 0], [7, .8, BED]], compass: [54, 648, .85],
  boat: [142, 592, .92], away: [96, 560, .92], pier: [262, 606, .96], vane: [338, 560, 1], waves: [[40, 450], [110, 470], [60, 520], [170, 530], [120, 664], [200, 664], [270, 686], [200, 620], [30, 600]], paper: [212, 650],
  first: [124, 262, .84], again: [652, 542, .84], sweep: [262, 292, .84], ruts: [[[56, 226], [36, 290], [90, 360], [200, 410], [262, 490], [288, 560], [286, 592]]],
  wash: [["#c98a2e", 160, 150, 320, 240, .3], ["#b4572a", 1072, 200, 300, 220, .2], ["#2f7a53", 900, 420, 280, 200, .2], ["#6a4d99", 1080, 590, 260, 180, .2]] };
export { sheets, draw };

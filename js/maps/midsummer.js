// Midsummer: the fair on the common outside the home village, drawn close up. It is one long day: every battle won moves the sun on, and the fire is for the end.
import { INK, rn, seed, jit, pen, arc, hatch, at, wave, smoke, W, line, post, goose, ham, smooth, ground, stains, wash, sheetOf, paper } from "./pen.js";

const RED = "#a33b26", COPPER = "#b0653a", VIOLET = "#5d4183", GREEN = "#2c6b49", GOLD = "#d9a63a", CREAM = "#f2e6c4", WOOD = "#9a6a40", DARK = "#6b452a", GRASS = "#8d9a4f";
const COATS = [COPPER, VIOLET, GREEN, "#7a3b2a", "#4f6a86", "#c98f3a", "#6d6a3a", CREAM], SKINS = ["#a8764e", "#eebd8e", "#dcb48e", "#7a5032", "#c99468"];
// what this drawing is about: the hour (battles won, 0 to 10), how far shadows reach, which lamps are lit, and the lights that lie on top of the dusk
let n = 0, sun = 0, late = false, night = false, lights = [];
const dot = (x, y, r, c, w = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"${w ? ` stroke="${INK}" stroke-width="${w}"` : ""}/>`;
const raw = (d, c, w = 1.1) => `<path d="${d}" fill="${c}"${w ? ` stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"` : ""}/>`;
const shade = (x, y, r, k = 1) => `<ellipse cx="${(x + sun * k / 2).toFixed(1)}" cy="${y + 1}" rx="${(r + Math.abs(sun) * k / 2).toFixed(1)}" ry="${(3 + r * .07).toFixed(1)}" fill="#3a4519" opacity=".24"/>`;
const glow = (x, y, r, a = .9) => lights.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="url(#cpGlow)" opacity="${a}"/>`);

// ---------- people, about 33 high ----------
const HAT = {
  straw: pen([[-11, -29], [-5, -30], [-4, -36], [4, -36], [5, -30], [11, -29]], { fill: "#dcb765", w: 1.1, amp: .2 }), cap: pen([[-6, -28], [-5, -34], [2, -35], [6, -31], [9, -28]], { fill: "#7a3b2a", w: 1, amp: .2 }),
  hair: pen([[-6, -26], [-6, -32], [0, -35], [6, -32], [6, -27], [2, -31], [-3, -30]], { fill: "#4a3626", w: 1, amp: .2 }), red: pen([[-6, -25], [-7, -32], [0, -35], [7, -32], [7, -24], [3, -31], [-2, -30]], { fill: "#b5582a", w: 1, amp: .2 }),
  grey: pen([[-6, -27], [-5, -33], [0, -38], [5, -33], [6, -27], [1, -31]], { fill: "#b8b1a2", w: 1, amp: .2 }), cloth: pen([[-7, -22], [-7, -31], [0, -36], [7, -31], [7, -22], [4, -29], [-4, -29]], { fill: CREAM, w: 1, amp: .2 }),
  cook: pen([[-5, -29], [-9, -36], [-4, -42], [5, -42], [9, -36], [5, -29]], { fill: "#fbf4e0", w: 1.1, amp: .3 }), hood: pen([[-7, -20], [-8, -29], [0, -36], [8, -29], [7, -20], [4, -28], [-4, -28]], { fill: "#4a3a6a", w: 1, amp: .2 }),
  turban: pen([[-7, -28], [-10, -34], [-4, -41], [5, -41], [10, -34], [7, -28]], { fill: GREEN, w: 1.1, amp: .3 }) + dot(0, -35, 2, GOLD, .8), feather: pen([[-7, -29], [-5, -36], [5, -36], [8, -29]], { fill: "#77633f", w: 1.1, amp: .2 }) + line([[4, -35], [11, -42]], 2, "#3c7a57"),
  tall: pen([[-9, -29], [-5, -30], [-5, -42], [5, -42], [5, -30], [9, -29]], { fill: GREEN, w: 1.1, amp: .2 }), none: "",
};
const folk = (x, y, c = 0, k = 0, hat = "hair", arms = [], s = .9) => `<g transform="translate(${x} ${y}) scale(${s})">` + shade(0, 0, 6, .5) + line([[-3, -3], [-3, 1]], 2) + line([[3, -3], [3, 1]], 2) +
  raw("M-7-2-7-11Q-7-20 0-21 7-20 7-11L8-2Z", COATS[c] || c, 1.2) + arms.map(a => line([[a[0] < 0 ? -5 : 5, -16], a], 2.2)).join("") + raw("M-5-26a5 5.500 0 1 1 10 0a5 5.500 0 1 1-10 0Z", SKINS[k], 1.1) + HAT[hat] + "</g>";
// only heads and shoulders, for a crowd
const bust = (x, y, c, k, hat = "hair", s = .9, low = -8) => `<g transform="translate(${x} ${y + 12}) scale(${s})">` + raw(`M-7 ${low}V-13Q-6-20 0-21 6-20 7-13V${low}Z`, COATS[c], 1.1) + raw("M-5-26a5 5.500 0 1 1 10 0a5 5.500 0 1 1-10 0Z", SKINS[k], 1) + HAT[hat] + "</g>";

// ---------- cloth, string and lamps ----------
const between = (a, b, t) => a + (b - a) * t;
// a striped tent standing on y = 0: round if its top is a point (ridge 0), long if not. `gap`: how wide it stands open
function tent(w, h, wall, c, { c2 = CREAM, ridge = 0, m = 7, gap = 0, inside = "#4a2f1c" } = {}) {
  const top = -wall - h, mid = i => [between(between(-w, w, i / m), between(-ridge, ridge, i / m), .5) * .9, -wall - h * .42], eave = i => [between(-w, w, i / m), -wall], tip = i => [between(-ridge, ridge, i / m), top + (ridge ? Math.sin(i / m * Math.PI) * 4 : 0)];
  const all = Array.from({ length: m + 1 }, (_, i) => i), in1 = w * .93, strip = i => between(-in1, in1, i / m);
  return pen([[-in1, 0], [-in1, -wall], [in1, -wall], [in1, 0]], { fill: c2, w: 1.5, amp: .3 }) + all.slice(0, m).filter(i => i % 2 === 0).map(i => raw(`M${strip(i).toFixed(1)} 0V${-wall}H${strip(i + 1).toFixed(1)}V0Z`, c, .9)).join("") +
    (gap ? pen([[-gap, 0], [-gap * .82, -wall + 2], [gap * .82, -wall + 2], [gap, 0]], { fill: inside, w: 1.4, amp: .3 }) + [-1, 1].map(k => pen([[gap * k, 0], [gap * .82 * k, -wall + 3], [gap * .5 * k, -wall + 3], [gap * .92 * k, -wall * .42]], { fill: c2, w: 1.1, amp: .2 })).join("") : "") +
    pen([...all.map(tip), mid(m), eave(m), eave(0), mid(0)], { fill: c2, w: 1.7, amp: .3 }) + all.slice(0, m).filter(i => i % 2 === 0).map(i => pen([tip(i), mid(i), eave(i), eave(i + 1), mid(i + 1), tip(i + 1)], { fill: c, w: .9, amp: .3 })).join("") +
    all.slice(0, m).map(i => { const a = eave(i)[0], b = eave(i + 1)[0]; return raw(`M${a.toFixed(1)} ${-wall - 1}V${-wall + 5}Q${((a + b) / 2).toFixed(1)} ${-wall + 13} ${b.toFixed(1)} ${-wall + 5}V${-wall - 1}Z`, i % 2 ? c : c2, 1); }).join("");
}
const pennant = (x, y, c) => line([[x, y], [x, y - 16]], 1.5) + pen([[x, y - 16], [x + 17, y - 12], [x, y - 7]], { fill: c, w: 1.1, amp: .3 });
// flags on a string; the lamps between them come on when it gets late
function bunting(x0, y0, x1, y1, sag, k, lamps = 0) {
  const p = t => [between(x0, x1, t), between(y0, y1, t) + sag * 4 * t * (1 - t)], d = {};
  for (let i = 0; i < k; i++) { const [a, b] = p((i + .2) / k), [e, f] = p((i + .8) / k), c = [RED, GOLD, GREEN, CREAM, VIOLET][i % 5]; d[c] = (d[c] || "") + `M${a.toFixed(1)} ${b.toFixed(1)}L${e.toFixed(1)} ${f.toFixed(1)} ${((a + e) / 2 + jit(1)).toFixed(1)} ${((b + f) / 2 + 9).toFixed(1)}Z`; }
  return `<path d="${smooth([p(0), p(.25), p(.5), p(.75), p(1)])}" fill="none" stroke="${INK}" stroke-width="1.100"/>` + Object.entries(d).map(([c, q]) => raw(q, c, .9)).join("") +
    Array.from({ length: lamps }, (_, i) => { const [a, b] = p((i + 1) / (lamps + 1)); if (late) glow(a, b + 9, 17, .8); return raw(`M${(a - 4).toFixed(1)} ${(b + 5).toFixed(1)}q4-5 8 0q2 5 0 9q-4 4-8 0q-2-4 0-9Z`, late ? "#ffd677" : "#e9d3a0", 1); }).join("");
}
const pole = (x, y, h) => ({ y, svg: shade(x, y, 3, .9) + line([[x, y], [x, y - h]], 2.6, DARK) + dot(x, y - h - 1, 2.6, GOLD) });
const pie = (x, y, left) => left ? raw(`M${x - 6.5} ${y}l2 4h9l2-4Z`, "#cfdad0", .9) + raw(`M${x - 6.5} ${y}q1-5 6.500-5.500t6.500 5.500Z`, "#c88a42", 1) + line([[x - 1.5, y - 3], [x + 1.5, y - 3.5]], .8) : raw(`M${x - 6.5} ${y + 2}l2 2h9l2-2Z`, "#e9e2cc", .9);

// ---------- a landmark for every battle, standing on y = 0 ----------
const open = (x, y, s, r, body) => at(x, y, s, shade(0, 0, r, 1) + body);

const gateL = (x, y, s, won) => at(x, y, s, [-27, 27].map(i => shade(i, 0, 5)).join("") +
  W(-31, -62, -24, 2, WOOD, 1.5) + W(24, -62, 31, 2, WOOD, 1.5) + [-27.5, 27.5].map(i => dot(i, -66, 4.5, GOLD, 1.2)).join("") +
  pen([...arc(0, -56, 33, 18, 180, 360, 10), ...arc(0, -56, 33, 6, 360, 180, 8)], { fill: "#c79d68", w: 1.5, amp: .3 }) +
  // the sun on the board
  Array.from({ length: 9 }, (_, i) => { const a = (190 + i * 20) * Math.PI / 180; return line([[8 * Math.cos(a), -62 + 7 * Math.sin(a)], [12 * Math.cos(a), -62 + 10.5 * Math.sin(a)]], 1.3, "#8d2f22"); }).join("") + raw("M-6-62a6 6 0 0 1 12 0Z", GOLD, 1.1) +
  (won ? [0, 1, 2].map(i => W(25 + i * 5, -25 + i * 3, 28 + i * 5, 3 + i * 3, CREAM, 1)).join("") + line([[24, -19], [39, -12]], 2) + line([[24, -7], [39, 1]], 2)
    : [-20, -12, -4, 4, 12, 20].map(i => pen([[i - 2.6, 1], [i - 2.6, -23], [i, -27], [i + 2.6, -23], [i + 2.6, 1]], { fill: CREAM, w: 1.1, amp: .2 })).join("") + line([[-24, -18], [24, -18]], 1.8) + line([[-24, -6], [24, -6]], 1.8)));
// programmes, results inside; and the judge on her box
const quillL = (x, y, s, won) => at(x, y, s, folk(-4, -2, 2, 1, "tall", [[14, -22]]) + W(-20, -15, 16, -11, "#c79d68", 1.2) + W(-17, -11, 13, 3, "#a97a52", 1.2) + Array.from({ length: won ? 2 : 5 }, (_, i) => W(-16 + jit(1), -18 - i * 2.4, -5 + jit(1), -16 - i * 2.4, CREAM, .8)).join("") + W(4, -19, 12, -15, CREAM, .8) + W(9, -26, 16, -17, CREAM, 1));
const judgeL = (x, y, s) => at(x, y, s, shade(0, 0, 15) + W(-15, -13, 15, 0, "#c79d68", 1.3) + line([[-15, -7], [15, -7]], .9) + goose(-1, -12, 1, 1, "#fbf4e0") + dot(-1, -19, 3.6, RED) + line([[-2, -16], [-4, -10]], 1.5, RED) + line([[0, -16], [2, -10]], 1.5, RED));

const bellL = (x, y, s, won) => open(x, y, s, 34,
  pen([[-26, 0], [-20, -9], [20, -9], [26, 0]], { fill: WOOD, w: 1.5 }) + W(-9, -126, 9, -9, CREAM, 1.7) + Array.from({ length: 6 }, (_, i) => W(-9, -30 - i * 18, 9, -21 - i * 18, [GREEN, GREEN, GOLD, GOLD, RED, RED][i], .9)).join("") + line([[0, -122], [0, -10]], 2, "#4b3a2a") +
  line([[-9, -124], [-30, -4]], 1.3) + line([[9, -124], [30, -4]], 1.3) + pen([[-14, -126], [0, -137], [14, -126]], { fill: RED, w: 1.4 }) +
  pen([[-10, -139], [-8, -149], [-3, -155], [3, -155], [8, -149], [10, -139]], { fill: GOLD, w: 1.5, amp: .2 }) + dot(0, -137, 2.4, DARK) + (won ? dot(0, -126, 4.5, "#4b3a2a") + [[-16, -150, -25, -154], [-15, -142, -25, -141], [16, -150, 25, -154], [15, -142, 25, -141]].map(([a, b, c, d]) => line([[a, b], [c, d]], 1.6, "#8d2f22")).join("") : dot(0, -14, 4.5, "#4b3a2a")) +
  // the ham, until somebody wins it
  line([[9, -84], [36, -84]], 2.4, DARK) + line([[9, -70], [24, -84]], 1.6, DARK) + (won ? line([[33, -84], [33, -78], [36, -76]], 1.3) : `<g transform="translate(33 -84) scale(.52)">` + ham(0, 0) + "</g>") +
  folk(-44, 4, 0, 1, "cap", won ? [[-11, -8], [9, -8]] : [[7, -27]]) + (won ? line([[-36, 4], [-34, -18]], 2.2, DARK) + W(-40, 0, -29, 7, "#8d8478", 1.2) : line([[-38, -20], [-24, -46]], 2.4, DARK) + `<g transform="rotate(28 -24 -46)">` + W(-32, -52, -16, -42, "#8d8478", 1.3) + "</g>") +
  folk(48, 4, 3, 2, "red", [[-7, -9], [8, -9]], 1.05));

const piesL = (x, y, s) => { const left = Math.max(0, 9 - n); if (late) glow(x, y - 26 * s, 44, .6); return open(x, y, s, 72,
  tent(70, 42, 50, RED, { m: 9, gap: 46, inside: "#6b432a", ridge: 30 }) + pennant(-30, -91, GREEN) + pennant(30, -91, GOLD) +
  folk(-26, -2, 7, 0, "cook", [[-12, -22]], 1.05) + folk(24, -2, 2, 1, "feather", [[-7, -12], [7, -10]]) + bust(0, -18, 0, 2, "cloth", .8) +
  W(-60, -16, 60, -11, CREAM, 1.5) + pen([[-58, -11], ...Array.from({ length: 11 }, (_, i) => [-52 + i * 10.4, i % 2 ? -4 : -1]), [58, -11]], { fill: "#e4d2a6", w: 1.1, amp: .2 }) + line([[-54, -3], [-54, 4]], 2.2, DARK) + line([[54, -3], [54, 4]], 2.2, DARK) +
  Array.from({ length: 9 }, (_, i) => pie(-50 + i * 12.5, -19.5, i < left)).join("")); };

// the eyes on her board: one wide open, the other half shut
const eye = (x, y, lid) => raw(`M${x - 8} ${y}q8-10 16 0q-8 9-16 0Z`, lid > 1 ? "#c99468" : "#fbf4e0", 1.1) + (lid > 1 ? line([[x - 8, y], [x, y + 3.5], [x + 8, y]], 1.5) : dot(x, y, 2.8, INK, 0) + (lid ? raw(`M${x - 8} ${y}q8-10 16 0Z`, "#c99468", 1) : ""));
const orielL = (x, y, s, won) => { if (late) glow(x, y - 24 * s, 34, .8); return open(x, y, s, 66,
  tent(62, 70, 50, GREEN, { c2: "#5f9a72", m: 7, gap: 25, inside: "#2a1b2e" }) +
  `<path d="M6-131a9 9 0 1 0 5 14 7.500 7.500 0 0 1-5-14Z" fill="${GOLD}" stroke="${INK}" stroke-width="1.100"/>` + [[-18, -72], [17, -76], [-4, -92], [36, -63], [-39, -62]].map(([a, b]) => raw(`M${a} ${b - 5}l1.500 3.500 3.500 1.500-3.500 1.500-1.500 3.500-1.500-3.500-3.500-1.500 3.500-1.500Z`, "#f4dc92", .8)).join("") +
  folk(0, -5, 2, 4, "turban", [[-8, -14], [8, -14]], 1.05) + pen([[-17, -14], [17, -14], [19, 1], [-19, 1]], { fill: VIOLET, w: 1.3, amp: .3 }) + [-9, 0, 9].map(a => line([[a, -12], [a * 1.1, 0]], .8, INK, .5)).join("") + W(-6, -17, 6, -14, GOLD, 1) + dot(0, -22, 6, late ? "#fff0b0" : "#cfe0dc", 1.2) + raw("M-3-24q1-2 3-2", "none", .9) +
  post(75, 3, 44, 4) + W(52, -50, 98, -30, "#c79d68", 1.4) + eye(64, -40, won ? 2 : 0) + eye(86, -40, won ? 2 : 1)); };

// two rafts in a race that one of them denies, and a duck in front
const duck = (x, y, s = 1, c = "#a98a5a") => `<g transform="translate(${x} ${y}) scale(${s})">` + raw("M-9-3Q-8 3 0 3T9-3Q5-5 3-4L4-9Q3-13-1-12-4-11-3-7-4-4-9-3Z", c, 1.1) + raw("M-3.500-10l-5 1.500 5 1Z", "#d9772c", .8) + dot(-.5, -9.5, .9, INK, 0) + "</g>";
const raft = (x, y, who) => `<g transform="translate(${x} ${y})">` + Array.from({ length: 4 }, (_, i) => raw(`M${-27 + i * 2} ${-1 + i * 3.5}H${25 + i * 2}q3 2 0 4H${-27 + i * 2}q-3-2 0-4Z`, i % 2 ? "#b88a5e" : WOOD, 1.1)).join("") + line([[-16, -1], [-11, 13]], 1.6, "#e4d2a6") + line([[18, -1], [23, 13]], 1.6, "#e4d2a6") + who + "</g>";
const raftL = (x, y, s, won) => at(x, y, s,
  raft(36, -38, folk(-4, 6, 0, 1, "hair", [[-13, -19], [-11, -13]]) + line([[-22, 12], [6, -18]], 2, DARK) + pen([[-28, 18], [-24, 9], [-19, 12], [-23, 20]], { fill: "#c79d68", w: 1 }) + pennant(20, -1, RED)) +
  raft(10, -4, folk(6, 6, 1, 3, "hood", [[10, -16]]) + line([[15, -32], [17, 20]], 2, DARK) + line([[1, -17], [-4, -18]], 1.4) + W(-22, -11, -12, 0, "#a97a52", 1.1)) +
  duck(-44, -14) + [[-32, -12, -14], [-28, -9, -8]].map(([a, b, c]) => line([[a, b], [a + 14, c + 2]], .9, "#2f4a44", .6)).join("") +
  // the finish
  post(-62, -36, 27, 3) + (won ? `<path d="M-62-60q7 12 3 22q4 7 10 10M-84-12q8 8 5 18" fill="none" stroke="${RED}" stroke-width="2.600" stroke-linecap="round"/>` + dot(-45, -13, 2.6, RED, .8) : `<path d="M-62-60q-22 12-22 47" fill="none" stroke="${INK}" stroke-width="4.200"/><path d="M-62-60q-22 12-22 47" fill="none" stroke="${RED}" stroke-width="2.800"/>`) + post(-84, 14, 27, 3) +
  [[56, -12], [-34, 10], [66, -58], [-52, -44]].map(([a, b]) => wave(a, b, .8).svg).join(""));

const vase = (x, y, c, f) => raw(`M${x - 4} ${y}q-3-6 1-10h6q4 4 1 10Z`, c, 1) + [[-6, -17], [0, -22], [6, -17], [-2, -14], [4, -13]].map(([a, b], i) => line([[x + a * .2, y - 9], [x + a, y + b]], .9, "#55692f") + dot(x + a, y + b, i % 2 ? 3 : 3.6, f[i % f.length], .8)).join("");
const flowersL = (x, y, s, won) => (late && glow(x, y - 26 * s, 44, .6), open(x, y, s, 72,
  tent(70, 36, 50, VIOLET, { c2: "#ecdcc4", m: 9, gap: 48, ridge: 34, inside: "#58412f" }) + pennant(0, -84, GOLD) +
  folk(-31, -2, 1, 2, "grey", [[8, -13]]) + folk(31, -2, 0, 2, "grey", [[-8, -13]]) +
  W(-58, -15, 58, -10, CREAM, 1.4) + W(-54, -10, 54, 3, "#7f9a68", 1.3) + [-36, -18, 0, 18, 36].map(a => line([[a, -9], [a, 2]], .8, INK, .4)).join("") +
  vase(-49, -15, "#7a5aa0", ["#9a7cc0", "#c8b4dc", VIOLET]) + vase(-17, -15, "#cfdad0", ["#c8b4dc", "#f2e6c4", "#9a7cc0"]) + vase(50, -15, COPPER, [GOLD, "#e28a4a", RED]) +
  // it isn't meant to be subtle
  raw("M4-20Q7-31 22-31T45-24Q43-15 23-15 7-13 4-20Z", "#6f8d3f", 1.5) + line([[8, -22], [24, -25], [42, -24]], 1.5, "#c3cf7c") + line([[10, -18], [26, -19], [40, -20]], 1.3, "#c3cf7c") + line([[5, -23], [0, -27]], 2, "#55692f") +
  // the cup they share
  (won ? `<g transform="translate(-33 -23)">` + raw("M-6 5h12v3h-12ZM-1.500-2h3v7h-3ZM-7-14h14q0 11-7 12-7-1-7-12ZM-7-12q-6 1-4 6t6 2M7-12q6 1 4 6t-6 2", GOLD, 1.1) + line([[-10, -5], [-13, 8]], 2, VIOLET) + line([[10, -5], [13, 8]], 2, COPPER) + "</g>" : "")));

const wheel = (x, y, r) => pen(arc(x, y, r, r, 0, 350, 22), { w: 2.6, close: true }) + Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return line([[x, y], [x + r * Math.cos(a), y + r * Math.sin(a)]], 1.6, DARK); }).join("") + dot(x, y, 4, WOOD, 1.3);
// w: 0 dry and loaded with hay, 1 it rains, 2 it has rained, and nobody has gone home
const rainL = (x, y, s, w) => open(x, y, s, 82,
  (w ? [[-30, -9, 2, 1, "cloth"], [-12, -11, 0, 0, "straw"], [6, -10, 1, 3, "hair"], [24, -11, 4, 1, "red"], [39, -9, 3, 2, "cap"]].map(a => bust(...a)).join("") : "") +
  pen([[-80, -44], [-74, -66], [74, -66], [80, -44]], { fill: WOOD, w: 1.7 }) + [-54, -62].map(h => line([[-77, h + 2], [77, h + 2]], .9, INK, .6)).join("") + [-50, -25, 0, 25, 50].map(a => line([[a, -65], [a, -45]], 1.2, INK, .7)).join("") +
  // hay when it's dry, a sheet over it when it isn't
  (w ? pen([[-86, -62], [-60, -84], [-20, -92], [24, -90], [62, -82], [88, -60], [78, -52], [64, -62], [46, -54], [22, -63], [0, -55], [-24, -63], [-46, -54], [-66, -63], [-78, -53]], { fill: "#cdbb8c", w: 1.6 }) + [-40, 2, 44].map(a => line([[a, -86], [a * 1.12, -62]], 1, INK, .45)).join("")
    : pen([[-76, -66], [-66, -84], [-44, -93], [-14, -98], [20, -97], [48, -90], [68, -80], [76, -66]], { fill: "#dfbf62", w: 1.6, amp: 1.4 }) + hatch(-56, -82, 6, 8, 9, 13, 0, .5) + hatch(-40, -92, 5, 6, 6, 15, 0, .4) + folk(-12, -94, 2, 1, "straw", [[9, -22]], .8) + folk(10, -96, 5, 3, "hair", [[-9, -20]], .72)) +
  wheel(-58, -23, 23) + wheel(58, -23, 23) + line([[80, -50], [104, 0]], 3, DARK) +
  (w ? bust(-38, -1, 4, 3, "cap") + bust(-20, -2, 7, 1, "red") + bust(-2, 0, 1, 2, "cloth") + bust(17, -2, 0, 4, "cap") + bust(35, 0, 2, 2, "hair") +
    [[-38, 9], [0, 10], [35, 9]].map(([a, b]) => raw(`M${a - 8} ${b}q8 4 16 0l-3 3h-10Z`, "#fbf4e0", .9)).join("") : folk(28, 2, 0, 2, "cloth", [[-9, -12]]) + folk(-24, 2, 3, 4, "cap", [[8, -24]])) +
  (w === 2 ? [[-96, 8, 15], [84, 11, 20], [-60, 17, 11]].map(([a, b, r]) => `<ellipse cx="${a}" cy="${b}" rx="${r}" ry="${r * .28}" fill="#a9c0b2" stroke="#2f4a44" stroke-width="1.100"/>`).join("") : ""));
const cloud = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="${Array.from({ length: 46 }, (_, i) => { const a = -96 + i % 16 * 12.5 + (i % 3) * 4, b = 8 + (i * 37 % 78); return `M${a} ${b}l-5 15`; }).join("")}" stroke="#4d6b74" stroke-width="1.500" stroke-linecap="round" opacity=".75"/>` +
  pen([...arc(-74, 0, 30, 17, 100, 270, 9), ...arc(-40, -16, 32, 20, 190, 320, 9), ...arc(8, -20, 38, 23, 200, 340, 10), ...arc(56, -10, 30, 18, 230, 350, 8), ...arc(84, 2, 24, 14, 280, 440, 8)], { fill: "#b9bfae", w: 1.7, amp: .8 }) + [[-46, -12], [4, -16], [50, -6]].map(([a, b]) => pen(arc(a, b, 15, 8, 190, 330, 6), { w: 1, op: .5 })).join("") + "</g>";

const crown = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">` + raw("M-10 0-13-13-6-7 0-16 6-7 13-13 10 0Z", GOLD, 1.3) + "</g>";
const tally = (x, y, k) => Array.from({ length: k }, (_, i) => i % 5 === 4 ? line([[x + (i - 4) * 2.4 - 1, y + 7], [x + (i - 1) * 2.4 + 1, y + 1]], 1, CREAM) : line([[x + i * 2.4, y], [x + i * 2.4, y + 8]], 1, CREAM)).join("");
const fourL = (x, y, s, won) => (late && glow(x, y - 26 * s, 44, .6), open(x, y, s, 76,
  tent(74, 58, 56, GOLD, { c2: RED, m: 9, gap: 44, inside: "#3f241a" }) + crown(0, -112, 1) + [-74, 74].map(a => line([[a, -56], [a * 1.24, 2]], 1.1)).join("") +
  (won ? pennant(-60, -58, VIOLET) + pennant(57, -58, GREEN) : "") +
  folk(-23, 0, 3, 1, "feather", won ? [[-12, -30], [11, -30]] : [[9, -13]], 1.05) + folk(23, 0, 0, 2, "grey", [[-9, -13]], 1.05) + raw("M-15-15H15L12-11H-12Z", "#c79d68", 1.2) + line([[0, -11], [0, 2]], 2.4, DARK) + line([[-7, 3], [7, 3]], 2.2, DARK) + [-7, 0, 7].map((a, i) => `<g transform="rotate(${a} ${a} -16)">` + W(a - 2, -20, a + 2, -15, CREAM, .8) + "</g>").join("") +
  // forty-one to forty
  line([[62, 6], [70, -36]], 2, DARK) + line([[92, 6], [84, -36]], 2, DARK) + W(60, -34, 94, -8, "#37312b", 1.6) + tally(64, -31, 11) + tally(64, -20, won ? 11 : 10)));

// one tongue of flame, leaning
const tongue = (x, y, w, h, l, c, ink = 1) => raw(`M${x - w} ${y}C${x - w * 1.5} ${(y - h * .38).toFixed(1)} ${(x + l - w * .5).toFixed(1)} ${(y - h * .52).toFixed(1)} ${x + l} ${y - h}C${(x + l + w * .1).toFixed(1)} ${(y - h * .62).toFixed(1)} ${(x + w * 1.6).toFixed(1)} ${(y - h * .46).toFixed(1)} ${x + w} ${y}Z`, c, ink);
const fan = (list, c, ink) => list.map(a => tongue(...a, c, ink)).join("");
const fireL = (x, y, s, lit) => { const up = n >= 5, H = up ? 1 : .66, small = n >= 8 && !lit;
  const logs = [[-58, 0, 12], [-48, 2, 2], [58, 0, -12], [48, 2, -2], [-38, 3, 20], [37, 3, -20], [-27, 4, 8], [26, 4, -8], [-14, 5, 16], [14, 5, -14], [0, 6, 1]].map(([a, b, t], i) => line([[a, b], [t, (-84 - i * 2.2) * H]], 7.4, INK) + line([[a, b], [t, (-84 - i * 2.2) * H]], 4.8, lit ? ["#4b2c17", "#5f371b", "#3b2413"][i % 3] : ["#9a6a40", "#b88a5e", "#8d5a3a"][i % 3])).join("");
  const stack = pen([[-66, 2], [-40, -5], [40, -5], [66, 2], [40, 9], [-40, 9]], { fill: "#a89a7c", w: 1.3 }) + logs + (lit ? "" : [[-46, -20, 45, -26], [-36, -42, 35, -38], [-25, -62, 24, -66]].map(([a, b, c, d]) => line([[a, b * H], [c, d * H]], 2.2, "#dfbf62")).join("") + [[-24, 2], [22, 1], [0, 4]].map(([a, b]) => pen([[a - 12, b + 4], [a - 7, b - 9], [a, b - 13], [a + 7, b - 8], [a + 12, b + 4]], { fill: "#dfbf62", w: 1.2, amp: 1 })).join(""));
  const more = lit ? "" : (up ? pen(arc(0, -112, 11, 11, 0, 350, 14), { w: 5, ink: "#55692f", close: true }) + [0, 60, 120, 180, 240, 300].map((a, i) => dot(+(11 * Math.cos(a * Math.PI / 180)).toFixed(1), +(-112 + 11 * Math.sin(a * Math.PI / 180)).toFixed(1), 3, [RED, CREAM, GOLD][i % 3], .8)).join("")
    : line([[36, 6], [16, -62]], 2, DARK) + line([[46, 6], [24, -63]], 2, DARK) + [-4, -16, -28, -40, -52].map(h => line([[33 + h * .29, h], [43 + h * .31, h]], 1.5, DARK)).join("") + folk(25, -32, 6, 1, "cap", [[-12, -26]], .85)) +
    // the small fire, that has its say before the large one
    (small ? `<g transform="translate(-21 7)">` + pen([[68, 2], [71, -10], [91, -10], [94, 2]], { fill: "#4b3a2a", w: 1.4 }) + line([[72, 2], [68, 10]], 2) + line([[90, 2], [94, 10]], 2) + fan([[77, -10, 4, 13, -1], [85, -10, 4, 17, 2]], "#f0a23a", 1) + "</g>" : "");
  if (small) glow(x + 60 * s, y - 9 * s, 28);
  if (!lit) return open(x, y, s, 62, stack + more);
  lights.push(`<circle cx="${x}" cy="${y - 60 * s}" r="${250 * s}" fill="url(#cpGlow)" opacity=".5" style="mix-blend-mode:soft-light"/>`, `<circle cx="${x}" cy="${y - 60 * s}" r="${170 * s}" fill="url(#cpGlow)" opacity=".5"/>`,
    at(x, y, s, `<g class="ms-fire">` + fan([[-44, 0, 14, 86, -8], [44, 0, 14, 92, 10], [-24, 0, 17, 128, -10], [26, 0, 17, 122, 12], [0, 0, 22, 172, 4]], "#d4562a", 1.4) + fan([[-36, 0, 10, 62, -2], [36, 0, 10, 66, 4], [-14, 0, 14, 104, -6], [16, 0, 13, 96, 8]], "#ee8a34", 1) + "</g>" + stack + `<g class="ms-fire">` + fan([[-50, 5, 7, 34, -5], [50, 5, 7, 38, 5], [-30, 7, 10, 52, -3], [31, 7, 10, 48, 5], [-10, 8, 10, 70, 3], [12, 8, 10, 60, -2]], "#f5a63c", 1) + fan([[-30, 7, 5, 26, -2], [31, 7, 5, 24, 2], [-9, 8, 6, 40, 2], [12, 8, 6, 32, -1]], "#ffe9a0", 0) + "</g>" +
      [[-34, -142], [26, -170], [48, -128], [-16, -186], [12, -204], [-54, -112], [38, -196], [-38, -176]].map(([a, b], i) => dot(a, b, 1.4 + i % 3 * .4, "#ffc45e", 0)).join("")).svg);
  return at(x, y, s, ""); };

const WICK = (x, y, arm) => `<g transform="translate(${x} ${y}) scale(.84)">` + folk(0, 0, 6, 0, "none", arm, 1) + pen([[-6, -26], [-7, -31], [-4, -32], [-4, -35], [-1, -34], [1, -36], [3, -33], [6, -33], [6, -26], [2, -30], [-3, -30]], { fill: "#2a1d14", w: 1, amp: .2 }) + raw("M-8-21q8 5 16 0l1 4q-9 5-18 0ZM4-17l7 12-5 2-6-13Z", "#b8402a", 1.1) + "</g>";
// the last table: nobody there, then everybody
function finalL(x, y, s, p) {
  const all = n >= 9, end = !!p.won.wick, show = end && p.endings.show, ask = end && p.endings.ask, hats = ["straw", "hair", "cloth", "cap", "red", "grey", "hair", "straw", "hood", "cap", "cloth"];
  const row = (k, rx, ry, y0, o) => Array.from({ length: k }, (_, i) => { const a = (186 + i * 168 / (k - 1)) * Math.PI / 180; return bust(+(rx * Math.cos(a)).toFixed(1), +(y0 + ry * Math.sin(a)).toFixed(1), (i * 3 + o) % 8, (i * 2 + o) % 5, hats[(i * 4 + o) % 11], .9, 9); }).join("");
  if (end) lights.push(`<circle cx="${x}" cy="${y - 14 * s}" r="${96 * s}" fill="url(#cpGlow)" opacity=".75" style="mix-blend-mode:soft-light"/><circle cx="${x}" cy="${y - 10 * s}" r="${62 * s}" fill="url(#cpGlow)" opacity=".3"/>`);
  if (late) for (const a of [-50, 50]) glow(x + a * s, y - 41 * s, 20, .8);
  return at(x, y, s, `<ellipse cy="-2" rx="84" ry="17" fill="#e9d9a6" opacity=".8"/>` +
    (all ? row(11, 72, 30, -30, 0) + row(10, 66, 20, -18, 3) : [[-30, -24], [34, -25]].map(([a, b]) => W(a - 17, b - 9, a + 17, b - 5, "#b88a5e", 1.2) + line([[a - 12, b - 5], [a - 13, b + 2]], 2) + line([[a + 12, b - 5], [a + 13, b + 2]], 2)).join("")) +
    [-50, 50].map(a => post(a, 4, 41, 2.6) + raw(`M${a - 5}-36h10l-1.500-10h-7Z`, late ? "#ffd677" : "#4b3a2a", 1.2)).join("") +
    (all ? W(show ? -14 : 14, -9, show ? -2 : 27, 3, WOOD, 1.2) + (show ? WICK(-8, -8, [[10, -12]]) + folk(-25, 2, VIOLET, 0, "hair", [[16, -17]], .95) : WICK(20, -8, ask ? [[10, -32], [-8, -14]] : [[-9, -14], [-6, -12]]) + folk(-21, 2, VIOLET, 0, "hair", [[8, -14]], .95)) : W(13, -10, 25, 2, WOOD, 1.2) + W(-27, -8, -16, 2, WOOD, 1.2)) +
    raw("M-15-14H15L17-9H-17Z", "#c79d68", 1.4) + line([[0, -9], [0, 4]], 3, DARK) + line([[-9, 5], [9, 5]], 2.6, DARK) + [[-9, -12], [-3, 6], [4, -4], [10, 14]].slice(0, all ? 4 : 2).map(([a, r]) => `<g transform="rotate(${r} ${a} -15)">` + W(a - 2.4, -17, a + 2.4, -12, CREAM, .8) + "</g>").join("") +
    // a new column, and the bread coming round
    (ask ? folk(44, 8, 2, 1, "red", [[-7, -13]], .95) + raw("M29-13 37-17 46-13 38-8Z", CREAM, 1.1) + line([[37, -17], [38, -8]], .9) + folk(-52, 9, 7, 3, "cook", [[9, -16]], .95) + W(-48, -9, -30, -6, WOOD, 1) + [-44, -38, -33].map(a => raw(`M${a - 4}-9q0-5 4-5t4 5Z`, "#c88a42", .9)).join("") : "") +
    (all ? goose(show && !ask ? 46 : 74, 12, .85, -1, "#fbf4e0") : ""));
}

// ---------- what else there is on the common ----------
const oak = (x, y, s = 1, c = GRASS) => at(x, y, s, shade(0, 0, 17) + pen([[-4, 0], [-3, -16], [3, -16], [5, 0]], { fill: "#8d6a48", w: 1.3 }) + pen([...arc(-13, -26, 12, 11, 70, 250, 7), ...arc(-2, -39, 14, 12, 180, 330, 7), ...arc(13, -27, 12, 11, 290, 460, 7)], { fill: c, w: 1.5, amp: .9 }) + [[-9, -29], [4, -37], [10, -25]].map(([a, b]) => pen(arc(a, b, 5, 3.5, 190, 340, 4), { w: 1, op: .5 })).join(""));
const bush = (x, y, s = 1, c = "#7d8c45") => at(x, y, s, pen([...arc(-8, -5, 7, 7, 120, 270, 5), ...arc(1, -9, 8, 8, 200, 330, 5), ...arc(10, -5, 7, 6, 270, 420, 5)], { fill: c, w: 1.3, amp: .6 }));
const cottage = (x, y, s = 1, roof = "#c9a45a") => { if (night) glow(x + 9 * s, y - 9 * s, 15, .8); return at(x, y, s, shade(0, 0, 22) + smoke(11, -36) + W(8, -42, 14, -30, "#a97a52", 1.1) + W(-20, -20, 20, 0, "#ead9b2", 1.4) + pen([[-25, -18], [-16, -36], [16, -36], [25, -18]], { fill: roof, w: 1.5, amp: .8 }) + pen([[-11, 0], [-11, -13], [-3, -13], [-3, 0]], { fill: "#5b3a20", w: 1.1, amp: .2 }) + W(5, -14, 13, -6, late ? "#ffb94f" : "#8fa39a", 1.1) + line([[9, -14], [9, -6]], .9)); };
const sheep = (x, y, s = 1, f = 1) => at(x, y, s, `<g transform="scale(${f} 1)">` + shade(0, 0, 10, .4) + [-6, -2, 4, 7].map(a => line([[a, -4], [a, 1]], 1.7)).join("") + pen([...arc(-7, -9, 5, 5, 90, 260, 4), ...arc(0, -13, 6, 5, 200, 340, 4), ...arc(7, -9, 5, 5, 280, 440, 4)], { fill: "#f6eed8", w: 1.3, amp: .7 }) + raw("M9-14q6-2 8 3t-3 6-6-3Z", "#4b3a2a", 1) + "</g>");
const bale = (x, y, s = 1) => at(x, y, s, shade(3, 0, 15) + pen([[0, -18], [18, -16], ...arc(18, -7.5, 7, 8.500, 270, 450, 7), [0, 1]], { fill: "#d3b052", w: 1.4, amp: .4 }) + pen(arc(0, -8.500, 8, 9.500, 0, 345, 14), { fill: "#e6ca74", w: 1.4, amp: .4 }) + pen(arc(0, -8.500, 4.500, 5.500, 20, 330, 9), { w: 1, op: .6 }) + line([[7, -14], [21, -13]], .9, INK, .5) + line([[8, -8], [24, -8]], .9, INK, .5) + line([[7, -3], [21, -2]], .9, INK, .5));
const haycock = (x, y, s = 1) => at(x, y, s, pen([[-11, 0], [-8, -11], [0, -18], [8, -11], [11, 0]], { fill: "#dcc06c", w: 1.2, amp: .8 }) + hatch(-3, -11, 2, 7, 3, 4, 1, .5));
const specks = (x, y) => [[0, 0], [7, -4], [-6, -3], [3, 5]].map(([a, b]) => `M${(x + a + jit(1)).toFixed(1)} ${(y + b + jit(1)).toFixed(1)}h.1`).join("");
const daisies = (x, y, c) => ({ y, svg: `<path d="${specks(x, y)}" stroke="#5f6a2a" stroke-width="4.600" stroke-linecap="round" opacity=".7"/>`.replace(/d="(.*?)"(.*)/, (_, d, q) => `d="${d}"${q}<path d="${d}" stroke="${c}" stroke-width="3.300" stroke-linecap="round"/>`) });
const grass = (x, y) => ({ y, svg: `<path d="M${(x - 4).toFixed(1)} ${y.toFixed(1)}l-2-5M${x.toFixed(1)} ${y.toFixed(1)}l.5-7M${(x + 4).toFixed(1)} ${y.toFixed(1)}l2-5" stroke="${INK}" stroke-width="1" stroke-linecap="round" opacity=".5"/>` });
// ribbons, and those who hold them
const maypole = (x, y, s) => at(x, y, s, shade(0, 0, 8, 1.4) + `<ellipse cy="1" rx="50" ry="13" fill="#e9d9a6" opacity=".7"/>` + [[-42, 1, "straw", RED], [-16, -9, "red", VIOLET], [20, -9, "hair", GREEN], [43, 2, "cloth", GOLD]].map(([a, b, h, c], i) => `<path d="M0-104Q${a * .35}-62 ${a + (a < 0 ? 8 : -8)} ${b - 17}" fill="none" stroke="${INK}" stroke-width="3.200"/><path d="M0-104Q${a * .35}-62 ${a + (a < 0 ? 8 : -8)} ${b - 17}" fill="none" stroke="${c}" stroke-width="1.900"/>` + (b < 0 ? folk(a, b, [0, 1, 2, 5][i], i, h, [[a < 0 ? 9 : -9, -19]], .8) : "")).join("") +
  W(-3, -106, 3, 2, CREAM, 1.3) + Array.from({ length: 6 }, (_, i) => line([[-3, -8 - i * 16], [3, -16 - i * 16]], 2, RED)).join("") + pen(arc(0, -104, 11, 4.500, 0, 345, 12), { fill: "#7d8c45", w: 1.3 }) + [-8, 0, 8].map((a, i) => dot(a, -102, 2.6, [GOLD, RED, CREAM][i], .8)).join("") + dot(0, -111, 3.4, GOLD) + folk(-42, 3, 4, 2, "straw", [[9, -19]], .8) + folk(43, 4, 7, 3, "cloth", [[-9, -19]], .8));
const ring = (x, y, s) => at(x, y, s, `<ellipse cy="-4" rx="46" ry="15" fill="#e2cf9a"/>` + [-44, -15, 15, 44].map(a => post(a, -12 + Math.abs(a) * .1, 15, 3)).join("") + line([[-44, -19], [44, -19]], 1.3) + folk(-7, 0, CREAM, 1, "cap", [[9, -17], [10, -12]], .95) + folk(9, 0, 3, 3, "hair", [[-9, -18], [-10, -11]], .95) + [-46, 46].map(a => post(a, 2, 17, 3)).join("") + line([[-46, -12], [0, -9], [46, -12]], 1.3) + line([[-46, -5], [0, -2], [46, -5]], 1.3));
const ale = (x, y, s) => at(x, y, s, shade(0, 0, 24) + [-12, 12].map(a => pen(arc(a, -18, 11, 10, 0, 350, 14), { fill: a < 0 ? WOOD : "#8d5a3a", w: 1.4, amp: .3 }) + pen(arc(a, -18, 7.500, 7, 0, 350, 10), { w: .9, op: .6 }) + dot(a, -12, 1.8, GOLD, .9)).join("") + line([[-26, -7], [26, -7]], 3, DARK) + line([[-20, -7], [-22, 3]], 2.2, DARK) + line([[20, -7], [22, 3]], 2.2, DARK));
const nap = (x, y, s) => at(x, y, s, raw("M-18 0q2-9 14-8l16 3q8 1 9 5Z", "#4f6a86", 1.2) + dot(-20, -5, 5, SKINS[1], 1.1) + pen([[-29, -6], [-23, -12], [-15, -9], [-16, -3]], { fill: "#dcb765", w: 1.1, amp: .2 }));
const dog = (x, y, s, f = 1) => at(x, y, s, `<g transform="scale(${f} 1)">` + raw("M-12-9q4-5 14-3l5-5 5 1 3 4-4 3-3 1-1 5 1 4h-3l-2-6h-9l-3 6h-3l1-7-5-5Z", "#a9764a", 1.1) + "</g>");

// ---------- the two sheets ----------
export const sheets = {
  tall: { w: 390, h: 1716,
    at: { wicket: [195, 1548], bell: [96, 1352], pies: [286, 1374], oriel: [186, 1142], raft: [102, 902], flowers: [284, 930], rain: [186, 700], four: [276, 530], bonfire: [104, 392], wick: [272, 238] },
    roads: [[[195, 1548], [195, 1496], [186, 1446], [150, 1412], [96, 1352]].concat([[150, 1312], [182, 1236], [150, 1186], [186, 1142]]), [[195, 1548], [195, 1496], [204, 1446], [236, 1420], [286, 1374], [226, 1330], [204, 1250], [228, 1190], [186, 1142]],
      [[186, 1142], [120, 1120], [74, 1050], [60, 970], [102, 902], [158, 870], [188, 800], [170, 750], [186, 700]], [[186, 1142], [256, 1120], [312, 1060], [326, 990], [284, 930], [216, 890], [196, 800], [216, 750], [186, 700]],
      [[186, 700], [90, 690], [60, 610], [130, 560], [276, 530], [356, 500], [330, 430], [220, 410], [104, 392], [176, 360], [204, 300], [272, 238]]],
  },
  wide: { w: 1200, h: 700,
    at: { wicket: [104, 404], bell: [300, 218], pies: [320, 578], oriel: [508, 420], raft: [702, 222], flowers: [692, 578], rain: [858, 390], four: [1020, 204], bonfire: [1116, 418], wick: [988, 570] },
    roads: [[[104, 404], [106, 344], [150, 306], [214, 262], [300, 218], [376, 230], [408, 300], [420, 390], [508, 420]], [[104, 404], [106, 344], [160, 316], [224, 360], [226, 470], [250, 552], [320, 578], [410, 568], [450, 480], [508, 420]],
      [[508, 420], [600, 400], [626, 290], [702, 222], [762, 262], [772, 346], [858, 390]], [[508, 420], [574, 470], [590, 552], [692, 578], [784, 556], [790, 446], [858, 390]],
      [[858, 390], [950, 384], [936, 270], [1020, 204], [1108, 220], [1030, 312], [1034, 398], [1116, 418], [1170, 490], [1096, 566], [988, 570]]],
  },
};
// a hedge from place to place, one bush behind the other
const hedge = (x0, y0, x1, y1) => { const k = Math.max(1, Math.round(Math.hypot(x1 - x0, (y1 - y0) * 1.2) / 27)); return Array.from({ length: k + 1 }, (_, i) => bush(between(x0, x1, i / k) + jit(3.5), between(y0, y1, i / k) + jit(2), 1.32 + jit(.24), i % 3 ? "#7d8c45" : "#8a984d")); };
// the same seen along its length: one long leafy bank
const hedgerow = (x0, y0, x1, y1, r = 15) => { const k = Math.round((y1 - y0) / 17), side = (d, rev) => Array.from({ length: k + 1 }, (_, i) => { const t = (rev ? k - i : i) / k; return [between(x0, x1, t) + d * r + jit(2), between(y0, y1, t) + jit(1.5)]; }), a = side(1), b = side(-1, 1);
  const bumps = (q, d) => q.slice(1).map(([x, y], i) => `Q${((x + q[i][0]) / 2 + d * 9).toFixed(1)} ${((y + q[i][1]) / 2).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`).join("");
  return { y: y0 + 2, svg: `<path d="M${(x0 + sun * .5).toFixed(1)} ${y0}h${r}L${(x1 + r + sun * .5).toFixed(1)} ${y1}h${-2 * r}Z" fill="#3a4519" opacity=".2"/>` + raw(`M${a[0].map(v => v.toFixed(1))}${bumps(a, 1)}L${b[0].map(v => v.toFixed(1))}${bumps(b, -1)}Q${x0} ${y0 - 14} ${a[0].map(v => v.toFixed(1))}Z`, "#7d8c45", 1.4) +
    `<path d="${Array.from({ length: k }, (_, i) => `M${(between(x0, x1, (i + .6) / k) + (i % 2 ? -9 : 2) + jit(2)).toFixed(1)} ${(between(y0, y1, (i + .6) / k)).toFixed(1)}q4-7 9-1`).join("")}" fill="none" stroke="${INK}" stroke-width="1" opacity=".5"/>` }; };
const river = (a, b, still, dx, dy) => `<path d="${smooth(a)}L${smooth(b).slice(1)}Z" fill="#8fb3a2" opacity=".9"/>` + [[a, 1], [b, -1]].map(([q, k]) => [0, 6, 12].map(o => `<path d="${smooth(q)}" fill="none" stroke="#2f4a44" stroke-width="${o ? 1 : 2.2}" opacity="${o ? .35 : .9}" transform="translate(${o * k * dx} ${o * k * dy})"/>`).join("")).join("") + still.map(([x, y]) => wave(x, y, .9).svg).join("");
const lane = pts => `<path d="${smooth(pts)}" fill="none" stroke="#e9d9a6" stroke-width="24" stroke-linecap="round" opacity=".75"/>`;
export function draw(kind, p) {
  const S = sheets[kind], { w, h } = S, tall = kind === "tall", won = id => !!p.won[id], end = won("wick"); seed(tall ? 61 : 67);
  n = Object.keys(S.at).filter(won).length; sun = -34 + n * 11; late = n >= 7; night = n >= 9; lights = [];
  const wet = won("rain") ? 2 : won("raft") && won("flowers") ? 1 : 0;
  const L = tall ? [[gateL, 195, 1508, 1.15, won("wicket")], [bellL, 92, 1318, .98, won("bell")], [piesL, 296, 1336, 1.02], [orielL, 176, 1104, 1.1, won("oriel")], [raftL, 88, 842, .92, won("raft")], [flowersL, 296, 892, 1.02, won("flowers")], [rainL, 180, 654, .9, wet], [fourL, 284, 490, .98, won("four")], [fireL, 96, 350, 1, end], [finalL, 276, 164, 1.08, p]]
    : [[gateL, 106, 364, 1.02, won("wicket")], [bellL, 300, 182, .94, won("bell")], [piesL, 322, 538, 1], [orielL, 504, 380, 1.1, won("oriel")], [raftL, 700, 153, .98, won("raft")], [flowersL, 694, 538, 1, won("flowers")], [rainL, 858, 346, .82, wet], [fourL, 1022, 164, 1, won("four")], [fireL, 1118, 380, 1, end], [finalL, 988, 516, 1.02, p]];
  // what stands between the battles: [what, x, y, ...the rest]
  const E = tall ? [[maypole, 326, 1206, .88], [ring, 132, 524, .8], [ale, 334, 694, .95], [quillL, 262, 1524, .95, won("wicket")], [judgeL, 128, 1528, 1], [nap, 44, 1452, 1], [oak, 26, 1446, 1.25], [dog, 300, 1486, .9],
      [cottage, 60, 1652, 1.25], [cottage, 334, 1640, 1.25, "#b77a4e"], [cottage, 282, 1700, 1.15], [cottage, 118, 1706, 1.1, "#a97a52"], [oak, 20, 1690, 1.1], [oak, 370, 1690, 1.2], [sheep, 30, 1136, 1], [sheep, 56, 1156, 1, -1], [sheep, 24, 1166, .9], [bale, 356, 1452, 1.1], [bale, 334, 1462, .9],
      [haycock, 40, 62, 1.1], [haycock, 84, 46, 1], [haycock, 20, 100, 1], [oak, 128, 70, 1.05], [oak, 160, 44, .9], [oak, 364, 60, 1], [oak, 22, 180, 1.1], [oak, 362, 592, 1.1], [oak, 372, 320, 1], [oak, 24, 480, .95], [bale, 352, 260, .9]]
    : [[maypole, 166, 214, .98], [ring, 500, 650, .98], [ale, 702, 372, 1], [quillL, 38, 410, .95, won("wicket")], [judgeL, 318, 344, 1], [nap, 1146, 668, 1], [oak, 1168, 662, 1.35], [dog, 596, 452, .9, -1],
      [cottage, 46, 560, 1.25], [cottage, 128, 622, 1.25, "#b77a4e"], [cottage, 40, 676, 1.2, "#a97a52"], [oak, 18, 604, 1.1], [oak, 150, 690, 1.1], [sheep, 40, 268, 1], [sheep, 74, 290, 1, -1], [sheep, 34, 312, .9], [sheep, 84, 252, .85], [bale, 410, 664, 1.1], [bale, 388, 674, .9],
      [haycock, 590, 34, 1], [haycock, 636, 46, .9], [haycock, 780, 40, 1], [oak, 676, 38, .8], [oak, 738, 48, .9], [oak, 820, 20, .8], [oak, 40, 92, 1.25], [oak, 78, 66, 1.05], [oak, 396, 80, 1.05], [oak, 1160, 150, 1.15], [oak, 1172, 96, 1], [oak, 250, 690, 1.05], [oak, 820, 668, 1.1], [oak, 916, 100, .95]];
  // small company: [x, y, coat, skin, hat, arms]
  const F = tall ? [[306, 708, 3, 1, "red", [[8, -18]]], [364, 706, 1, 3, "cap", [[-9, -18]]], [352, 1478, 5, 1, "hair", [[-9, -24]], .68], [330, 1484, 2, 3, "straw", [[9, -24]], .68], [168, 1246, 4, 2, "cap"], [150, 1250, 7, 0, "cloth"], [30, 1020, 2, 1, "straw", [[9, -12]]], [356, 1014, 0, 3, "hair"], [372, 1020, 1, 2, "red", [], .7], [322, 772, 6, 1, "cap"], [340, 776, 3, 2, "cloth"], [72, 528, 2, 2, "cap", [[9, -26]]], [180, 536, 1, 1, "straw", [[-9, -24]]], [162, 260, 0, 0, "hair", [[9, -12]]], [176, 264, 7, 2, "red", [], .7]]
    : [[672, 386, 3, 1, "red", [[8, -18]]], [736, 384, 1, 3, "cap", [[-9, -18]]], [754, 388, 5, 2, "cloth"], [440, 648, 2, 2, "cap", [[9, -26]]], [562, 654, 1, 1, "straw", [[-9, -24]]], [576, 660, 4, 3, "hair", [], .7], [388, 130, 2, 1, "straw"], [404, 136, 0, 3, "hair", [], .7], [620, 250, 4, 2, "cap", [[9, -24]]], [300, 380, 5, 1, "hair", [[-9, -24]], .68], [324, 388, 2, 3, "straw", [[9, -24]], .68], [346, 396, 3, 2, "red", [[-9, -24]], .68], [1086, 650, 0, 1, "red"], [1176, 250, 2, 1, "straw"], [1164, 310, 7, 3, "cap"], [268, 424, 1, 1, "cloth"], [350, 340, 2, 3, "cap"], [366, 346, 7, 1, "red"]];
  const { items, add, strew } = ground(S, [...L.map(([f, x, y, s]) => [x, y - 40 * s, (f === gateL ? 46 : 78) * s]), ...E.map(([f, x, y, s]) => [x, y - 14 * s, (f === maypole || f === ring ? 48 : f === ale || f === cottage ? 28 : 18) * s]), ...F.map(([x, y]) => [x, y - 8, 17]), ...S.roads.flatMap(q => q.slice(1).map(([x, y], i) => [(x + q[i][0]) / 2, (y + q[i][1]) / 2, 22])), ...(tall ? [[92, 1200, 34], [322, 660, 60]] : [[300, 60, 44], [702, 340, 64], [702, 392, 60], [500, 170, 44], [580, 192, 40], [508, 262, 62], [1118, 282, 56], ...[0, 1, 2, 3, 4, 5, 6].map(i => [204 - i * 4, 376 + i * 54, 22])]),
    ...(tall ? [[30, 800, 66], [110, 808, 62], [8, 650, 26], [4, 920, 24]] : [[440, 10, 46], [486, 66, 50], [550, 112, 52], [630, 130, 56], [700, 136, 58], [780, 128, 56], [840, 90, 50], [884, 20, 46]])]);
  // each from its own numbers, so that nothing shifts when something else has changed
  [...L, ...E].forEach(([f, x, y, s, ...a], i) => { seed(100 + i * 7 + w); add(f(x, y, s, ...a)); });
  for (const [x, y, ...a] of F) add({ y, svg: folk(x, y, ...a) });
  // strings of flags from pole to pole, [x0, y0, x1, y1, height, sag, flags, lamps]
  for (const [a, b, c, d, t, sag, k, l] of tall ? [[182, 154, 370, 154, 98, 14, 13, 4], [262, 712, 384, 712, 66, 9, 9, 2], [14, 1262, 14, 1262, 0, 0, 0, 0]].slice(0, 2) : [[909, 508, 1068, 508, 92, 13, 11, 3], [640, 392, 770, 392, 74, 11, 9, 2], [412, 196, 590, 232, 62, 13, 12, 3]]) add(pole(a, b, t), pole(c, d, t), { y: Math.max(b, d) + .1, svg: bunting(a, b - t, c, d - t, sag, k, l) });
  let water; seed(tall ? 61 : 67);
  if (tall) {
    water = river([[-10, 590], [22, 640], [30, 700], [66, 742], [124, 756], [166, 794], [164, 844], [116, 872], [48, 880], [22, 926], [12, 990], [-10, 1030]], [[-10, 1030], [-10, 590]], [[6, 700], [70, 770], [128, 850]], -1, 0);
    add(...hedge(4, 1514, 146, 1514), ...hedge(246, 1514, 390, 1514));
  } else {
    water = river([[384, -12], [432, 62], [520, 134], [612, 178], [700, 190], [800, 180], [874, 130], [906, 60], [924, -12]], [[862, -12], [838, 30], [780, 62], [700, 72], [620, 64], [540, 34], [506, -12]], [[470, 40], [500, 84], [560, 112], [860, 74], [880, 20], [826, 128], [448, 4]], 0, -1);
    add(...hedge(2, 370, 62, 370), ...hedge(150, 370, 204, 374), hedgerow(206, 384, 178, 716)); add({ y: 84, svg: duck(520, 74, .8, "#e9dfc6") + duck(540, 82, .6) + duck(552, 86, .6) });
  }
  strew(tall ? 7 : 8, 13, 14, 40, w - 14, h - 220, (x, y) => oak(x, y + 18, .85 + rn() * .3, rn() > .5 ? GRASS : "#9aa556")); strew(tall ? 9 : 11, 9, 14, 40, w - 14, h - 16, (x, y) => bush(x, y, .9)); strew(tall ? 26 : 38, 6, 12, 40, w - 12, h - 14, (x, y) => daisies(x, y, rn() > .6 ? "#f4dc92" : rn() > .5 ? "#d9694a" : "#fbf4e0")); strew(tall ? 18 : 26, 5, 12, 40, w - 12, h - 14, grass);
  // worn grass wherever people stand
  const worn = L.map(([f, x, y, s]) => f === raftL ? "" : `<ellipse cx="${x}" cy="${y + 8}" rx="${(f === gateL ? 60 : 96) * s}" ry="${30 * s}" fill="url(#msWorn)"/>`).join("");
  const green = `<defs><radialGradient id="msWorn"><stop offset="0" stop-color="#ecdca8" stop-opacity=".9"/><stop offset="1" stop-color="#ecdca8" stop-opacity="0"/></radialGradient><linearGradient id="msGrass" x1="0" y1="0" x2="${tall ? 0 : .5}" y2="1"><stop offset="0" stop-color="#d8b94e"/><stop offset=".45" stop-color="#a3ab52"/><stop offset="1" stop-color="#8fa04c"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#msGrass)" opacity=".5"/>` + wash("msA", "#7f9a3c", ...(tall ? [60, 1240, 300, 320] : [330, 480, 440, 300]), .42) + wash("msB", "#e6bd45", ...(tall ? [280, 250, 300, 330] : [1010, 130, 420, 280]), .4) + wash("msC", "#7f9a3c", ...(tall ? [330, 760, 260, 260] : [1000, 640, 360, 200]), .36);
  const hour = [[wet === 1, "#c3cdca"], [n === 7, "#ffe0a0"], [n === 8, "#f6c08a"], [n === 9, "#dcb09e"], [n > 9, "#a5a8c6"]].filter(a => a[0]).map(([, c]) => `<rect width="${w}" height="${h}" fill="${c}" style="mix-blend-mode:multiply"/>`).join("");
  items.push({ y: 1e4, svg: (wet === 1 ? cloud(...(tall ? [176, 572, .94] : [858, 252, .96])) : "") + hour + lights.join("") });
  const svg = sheetOf(S, paper(S) + green + stains(w, h, tall ? 7 : 9) + worn + lane(tall ? [[196, 1730], [188, 1640], [195, 1510]] : [[84, 712], [96, 600], [84, 500], [106, 366]]) + water, items);
  // said once for the whole sheet instead of on every line: a quarter of its weight
  return svg.replace(/ stroke-line(join|cap)="round"/g, "").replace("<svg ", '<svg stroke-linejoin="round" stroke-linecap="round" ');
}

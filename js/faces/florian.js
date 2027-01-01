import { INK, PARCH, DUN, BRASS, OLD, RED, COP, VIO, GRN, n, p, o, l, c, e, g, dots, gouge, cut, eye, shut, cross, wince, brow, head } from "./ink.js";
// Prince Florian: a mop of curls served on a ruff like a dinner plate, and the family tree under his arm
export const frame = [10, 4, 216], back = "#93502e";

const S = "#f0c9a2", D = "#c48a63", H = "#e6c06a", H2 = "#b0813a", HD = "#7a5420", W = "#f3e9d2", W2 = "#bda98a";
/** the ruff: lobes round an oval. rim(i) is the valley before lobe i; 0 is at the right, and they run clockwise */
const N = 15, X = 114, Y = 194, rim = (i, k = 1) => { const t = i / N * Math.PI * 2; return [Math.round(X + 100 * k * Math.cos(t)), Math.round(Y + 48 * k * Math.sin(t))]; };
const lobes = (a, b) => { let d = ""; for (let i = a; i < b; i++) { const [x, y] = rim(i), [u, v] = rim(i + 1), r = Math.round(Math.hypot(u - x, v - y) * .57); d += `A${r} ${r} 0 0 1 ${u} ${v}`; } return d; };
const at = (i, k) => rim(i, k).join(" ");
const seen = Array.from({ length: N }, (_, i) => i).filter(i => i < 10 || i > 12);   // the rest is behind his head
const ruff = () => o(`M${at(0)}${lobes(0, N)}Z`, W) + p(`M${at(-3)}${lobes(-3, 5)}L${X} ${Y}Z`, W2)
  + gouge(seen.map(i => [...rim(i, 1.01), ...rim(i + .25, .8), ...rim(i, .5)]), 3.4)
  + l([4, 5, 6, 7, 8, 9].map(i => `M${at(i + .5, 1.02)}L${at(i + .5, .84)}`).join(""), DUN, 3);
/** a curl: a disc with a turn cut into it, one way round or the other */
const curl = ([x, y, r, k, a = 1]) => { const q = (v) => Math.round(v * r); return c(x, y, r, k ? H2 : H, 1) + `<path d="M${n(x - a * r * .5)} ${n(y + r * .4)}a${q(.65)} ${q(.65)} 0 1 ${a > 0 ? 1 : 0} ${q(a)} 0q${q(-a * .5)} ${q(.1)} ${q(-a * .5)} ${q(-.4)}" fill="none" stroke="${k ? HD : H2}" stroke-width="3"/>`; };
/** five medals, none of them his: [x, y] of the disc */
const MEDAL = [[54, 272], [76, 275], [97, 284], [118, 289], [139, 297]], ribbons = (...i) => i.map(k => `M${MEDAL[k][0] - 6} ${MEDAL[k][1] - 20}h12v14h-12Z`).join("");

export const draw = (m) => o("M18 304C22 270 50 250 88 242H142C180 250 204 270 210 304Z", COP[2]) + p("M130 242H142C180 250 204 270 210 304H124Z", COP[3])
  // the tree, as thick as a log
  + g("translate(-7 2) rotate(8 200 200)", o("M176 74V304H226V74Z", PARCH) + p("M204 74V304H226V74Z", DUN) + o("M176 74a25 11 0 0 1 50 0a25 11 0 0 1-50 0Z", W) + l("M186 75a14 5.500 0 0 1 29-1q-1 5-13 5q-8-1-6-4", INK, 2.6)
    + l("M200 176V106M200 156l-13-10M200 144l13-10M200 126l-12-10M200 118l10-9", OLD, 3.4) + dots([[186, 144], [214, 132], [187, 114], [211, 107], [200, 102]], 4, GRN[1]))
  + o("M42 264Q54 253 70 247L176 304H90Z", COP[0]) + o(ribbons(0, 3), VIO[1]) + o(ribbons(1), RED) + o(ribbons(2, 4), GRN[1])
  + [0, 1, 2, 3, 4].map(k => c(...MEDAL[k], 9, k % 2 ? W : BRASS, 1)).join("") + dots([MEDAL[0], MEDAL[2], MEDAL[4]], 4, OLD) + dots([MEDAL[1], MEDAL[3]], 4, RED)
  + o("M202 264C186 259 168 263 161 273L158 304H210Z", S) + p("M194 261L202 264L210 304H190Z", D) + gouge([[161, 284, 179, 278, 198, 282], [160, 296, 178, 291, 199, 295]], 2.4)
  + ruff()
  + head(m, 114, 200,
    p("M60 112C56 60 84 36 116 34C150 36 174 62 168 112L150 90H78Z", H2)
    + [[63, 108, 14, 0, -1], [167, 110, 16, 1], [57, 82, 18], [171, 79, 20, 1, -1], [77, 51, 22, 0, -1], [153, 50, 19, 1], [115, 36, 24]].map(curl).join("")
    + cut("114 66", "C86 68 72 92 72 120C72 154 88 182 102 196Q113 203 124 195", "C140 182 158 154 158 120C158 92 142 68 114 66", "C138 92 132 116 138 142C142 166 132 184 118 199L124 195", S, D)
    + (m === "angry" ? e(85, 157, 12, 9, "#e0846a") + e(142, 157, 11, 8, "#b05f48") : e(84, 156, 9, 6.5, "#e39a78") + e(143, 156, 8, 6, "#b3704f"))
    + [[150, 84, 12, 1, -1], [80, 82, 15, 0, -1], [130, 72, 16, 1], [103, 68, 14, 0, -1]].map(curl).join("")
    + p("M110 136Q104 148 110 153Q120 156 122 147Q116 150 114 147Z", D) + gouge([[104, 146, 104, 155, 114, 154]], 1.7)
    + ({
      calm: eye(94, 126, 7.5, -1, 0, { R: 12, gy: -1 }) + eye(135, 126, 7.5, -1, 0, { R: 12, gy: -1 }) + brow(80, 108, 106, 105, 4, 7, HD, 6) + brow(123, 105, 149, 108, 7, 4, HD, 6),
      smug: shut(94, 130, 11, -13) + shut(135, 130, 11, -13) + brow(79, 112, 106, 108, 4, 7, HD, 7) + brow(123, 104, 150, 104, 7, 4, HD, 9),
      hurt: wince(94, 128, 1, 9) + eye(135, 127, 5, -1, 0, { R: 12 }) + brow(79, 117, 106, 104, 4, 7, HD) + brow(123, 104, 151, 117, 7, 4, HD),
      angry: eye(94, 129, 7, -.3, 18, { R: 12 }) + eye(135, 129, 7, -.3, -18, { R: 12 }) + brow(78, 107, 108, 120, 5, 9, HD) + brow(121, 120, 152, 107, 9, 5, HD),
      out: cross(94, 127, 7) + cross(135, 127, 7) + brow(80, 113, 106, 107, 4, 7, HD, 2) + brow(123, 107, 149, 113, 7, 4, HD, 2),
    })[m]
    + l("M92 102l4 9", S, 3.6)   // off the chair, at four
    + ({
      calm: p("M90 163Q113 172 138 162Q136 189 113 189Q93 189 90 163Z", INK) + p("M95 167Q113 174 133 166L131 174Q113 180 97 174Z", W),
      smug: p("M86 160Q113 178 142 156Q139 186 114 187Q91 186 86 160Z", INK) + p("M91 166Q113 180 138 162L135 173Q113 186 94 174Z", W),
      hurt: p("M100 180Q114 160 128 178L126 184H102Z", INK), angry: l("M99 176Q114 163 130 175", INK, 5) + gouge([[106, 182, 115, 177, 124, 181]], 2), out: p("M101 172H127V180Q114 188 101 180Z", INK) + p("M111 177H124V190Q118 196 111 190Z", "#b04b42"),
    })[m], .8);

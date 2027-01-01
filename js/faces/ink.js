// What every face is cut with: the inks, and the marks of the wood-block style (see js/portraits.js).
export const INK = "#241709", BONE = "#ecdcb9", PARCH = "#e2d0b0", DUN = "#b79c74", BRASS = "#c9a24b", OLD = "#86602a", RED = "#8d2f22", WINE = "#5c1b14";
export const COP = ["#d09a66", "#b0653a", "#9a5228", "#64301a"], VIO = ["#a993c0", "#7b5fa2", "#5d4183", "#382651"], GRN = ["#9bb488", "#4f8763", "#2c6b49", "#1a4230"], IRON = ["#b5aa98", "#877d72", "#575049", "#383230"];

/* ---- marks ---- */
export const n = (v) => String(Math.round(v * 10) / 10);
/** a flat shape, and the same with the ink contour behind it */
export const p = (d, f) => `<path d="${d}" fill="${f}"/>`;
export const o = (d, f) => `<path d="${d}" fill="${f}" stroke="${INK}"/>`;
export const l = (d, c, w = 3, cap = "round") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="${cap}" stroke-linejoin="${cap === "round" ? "round" : "miter"}"/>`;
export const c = (x, y, r, f, ink) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${f}"${ink ? ` stroke="${INK}"` : ""}/>`;
export const e = (x, y, rx, ry, f, a = 0, ink) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${f}"${ink ? ` stroke="${INK}"` : ""}${a ? ` transform="rotate(${a} ${n(x)} ${n(y)})"` : ""}/>`;
export const g = (t, s) => `<g transform="${t}">${s}</g>`;
export const dots = (xy, r, f) => l(xy.map(([x, y]) => `M${n(x)} ${n(y)}h0`).join(""), f, r * 2);
/** gouge marks: each [x1, y1, cx, cy, x2, y2] is a curve that swells to w in the middle and runs out to nothing */
export const gouge = (list, w, f = INK) => p(list.map(([x1, y1, cx, cy, x2, y2]) => {
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, u = -dy / L * w * 2, v = dx / L * w * 2;
  return `M${n(x1)} ${n(y1)}Q${n(cx + u / 2)} ${n(cy + v / 2)} ${n(x2)} ${n(y2)}Q${n(cx - u / 2)} ${n(cy - v / 2)} ${n(x1)} ${n(y1)}Z`;
}).join(""), f);
/** a comb of wedges cut into the light side of a shadow's edge: k teeth from (x, y), each a step (sx, sy) on, reaching by (rx, ry) */
export const comb = (x, y, sx, sy, k, rx, ry, w, f) => p(Array.from({ length: k }, (_, i) => { const s = 1 - Math.abs(i - (k - 1) / 2) / k * .7; return `M${n(x + sx * i)} ${n(y + sy * i - w / 2)}l${n(rx * s)} ${n(ry * s + w / 2)}l${n(-rx * s)} ${n(w / 2 - ry * s)}Z`; }).join(""), f);
/** a solid cut by the light: `left` runs from the top to the bottom, `right` back up, `edge` is where the shadow starts */
export const cut = (top, left, right, edge, lit, dark) => o(`M${top}${left}${right}Z`, lit) + p(`M${top}${edge}${right}Z`, dark);
/** a disc with its top cut off by a lid: k from -1 (wide open) to 1 (shut), a tilts the lid */
export function seg(x, y, r, k, a, f) {
  if (k <= -1) return c(x, y, r, f);
  if (k >= 1) return "";
  const h = Math.sqrt(1 - k * k) * r, t = a * Math.PI / 180, q = (u, v) => `${n(x + u * Math.cos(t) - v * Math.sin(t))} ${n(y + u * Math.sin(t) + v * Math.cos(t))}`;
  return p(`M${q(-h, k * r)}A${r} ${r} 0 ${k < 0 ? 1 : 0} 0 ${q(h, k * r)}Z`, f);
}
/** an eye: a dark disc, in a white one if R is given, with a heavy lid line. gx, gy is where it looks */
export const lidline = (x, y, r, k, a) => { const h = Math.sqrt(1 - Math.min(.99, k * k)) * r + 2.5, t = a * Math.PI / 180, C = Math.cos(t), S = Math.sin(t), v = k * r; return l(`M${n(x - h * C - v * S)} ${n(y - h * S + v * C)}L${n(x + h * C - v * S)} ${n(y + h * S + v * C)}`, INK, 3.4); };
export const eye = (x, y, r, k, a = 0, { R = 0, gx = 0, gy = 0, w = BONE, f = INK } = {}) =>
  (R ? seg(x, y, R, k, a, w) + seg(x + gx, y + gy, r, (k * R - gy) / r, a, f) : seg(x, y, r, k, a, f)) + (k > -.8 ? lidline(x, y, R || r, k, a) : "");
export const shut = (x, y, w, h, col = INK, t = 3.6) => l(`M${n(x - w)} ${y}q${w} ${h} ${2 * w} 0`, col, t);
export const cross = (x, y, r, col = INK, t = 4) => l(`M${x - r} ${y - r}l${2 * r} ${2 * r}m0 ${-2 * r}l${-2 * r} ${2 * r}`, col, t);
export const wince = (x, y, s, r, col = INK, t = 4) => l(`M${x - s * r} ${y - r * .8}L${x + s * r} ${y}L${x - s * r} ${y + r * .8}`, col, t);
/** a brow: a tapering slab from a (thick t1) to b (thick t2), bowed by h; the thinner end runs to a point */
export function brow(x1, y1, x2, y2, t1, t2, f, h = 0) {
  if (t1 < t2) t1 *= .3; else if (t2 < t1) t2 *= .3;
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 - h, t = (t1 + t2) / 2;
  return p(`M${n(x1)} ${n(y1 - t1 / 2)}Q${n(mx)} ${n(my - t / 2)} ${n(x2)} ${n(y2 - t2 / 2)}L${n(x2)} ${n(y2 + t2 / 2)}Q${n(mx)} ${n(my + t / 2)} ${n(x1)} ${n(y1 + t1 / 2)}Z`, f);
}
/** the head moves, the shoulders stay */
export const TILT = { calm: 0, smug: -5, hurt: 8, angry: 0, out: 13 }, DROP = { calm: 0, smug: -1, hurt: 3, angry: 5, out: 9 };
export const head = (m, x, y, s, k = 1, rest = 0) => g(`translate(0 ${n(DROP[m] * Math.abs(k))}) rotate(${n(rest + TILT[m] * k)} ${x} ${y})`, s);
export const flip = (s) => g("matrix(-1 0 0 1 240 0)", s);

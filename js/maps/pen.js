// The pen all the campaign maps are drawn with: shaky ink lines, flat washes, and the scenery they share. Nothing here knows about any campaign.
// A drawn thing is either a string of SVG, or { y, svg } from at(): those stand on the sheet and are painted from back (small y) to front.
export const INK = "#3b2413";
export function rand(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
let dice = rand(7);
export const rn = () => dice();
/** the same numbers every time a sheet is drawn */
export const seed = n => { dice = rand(n); };
export const jit = a => (rn() - 0.5) * 2 * a;
// a pen line through points: short steps, slightly off, so nothing is quite straight
export function trace(pts, amp = 0.7, close) {
  const src = close ? [...pts, pts[0]] : pts; let d = "";
  src.forEach(([x, y], i) => {
    if (!i) { d = `M${x.toFixed(1)} ${y.toFixed(1)}`; return; }
    const [a, b] = src[i - 1], n = Math.max(1, Math.round(Math.hypot(x - a, y - b) / 9));
    for (let k = 1; k <= n; k++) { const t = k / n, e = k === n ? 0.35 : 1; d += `L${(a + (x - a) * t + jit(amp) * e).toFixed(1)} ${(b + (y - b) * t + jit(amp) * e).toFixed(1)}`; }
  });
  return d + (close ? "Z" : "");
}
export const pen = (pts, { fill = "none", w = 1.5, close = fill !== "none", amp, op = 1, ink = INK } = {}) => `<path d="${trace(pts, amp, close)}" fill="${fill}" stroke="${ink}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"${op < 1 ? ` opacity="${op}"` : ""}/>`;
export const arc = (cx, cy, rx, ry, a0, a1, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
export const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
export const hatch = (x, y, dx, dy, n, sx, sy, op = 0.5) => Array.from({ length: n }, (_, i) => pen([[x + i * sx, y + i * sy], [x + i * sx + dx, y + i * sy + dy]], { w: 0.9, op, amp: 0.5 })).join("");
export const at = (x, y, s, body) => ({ y, svg: `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>` });
export const mountain = (x, y, s = 1, tint = "#cdb087") => { const h = 46 + jit(7), k = jit(6); return at(x, y, s, pen([[-34, 0], [-14, -h * 0.55], [k, -h], [13, -h * 0.6], [34, 0]], { fill: tint, close: false }) + pen([[k, -h], [k + 4, -h * 0.72], [k - 2, -h * 0.5], [k + 5, -h * 0.25]], { w: 1.1 }) + hatch(k + 8, -h * 0.72, 7, 14, 4, 4.6, 10)); };
export const hill = (x, y, s = 1, tint = "#cfb98a") => at(x, y, s, pen(arc(0, 0, 30, 17, 180, 360), { fill: tint, close: false }) + hatch(12, -12, 5, 7, 3, 5, 3.6, 0.45));
export const pine = (x, y, s = 1, tint = "#97946a") => at(x, y, s, pen([[0, 0], [0, -6]], { w: 1.8 }) + pen([[-8, -5], [-3, -13], [-6, -13], [0, -27], [6, -13], [3, -13], [8, -5]], { fill: tint, w: 1.2, amp: 0.4 }));
export const tree = (x, y, s = 1, tint = "#a5a06e") => at(x, y, s, pen([[0, 0], [0, -8]], { w: 1.8 }) + pen(arc(0, -15, 8.5, 8.5, 0, 340, 10), { fill: tint, w: 1.2, amp: 0.9 }));
export const tuft = (x, y) => at(x, y, 1, pen([[-4, 0], [-6, -5]], { w: 1, op: 0.6 }) + pen([[0, 0], [0, -7]], { w: 1, op: 0.6 }) + pen([[4, 0], [6, -5]], { w: 1, op: 0.6 }));
export const rock = (x, y, s = 1) => at(x, y, s, pen([[-9, 0], [-6, -7], [2, -9], [9, -3], [10, 0]], { fill: "#bfa57c", w: 1.2, amp: 0.4 }));
export const wave = (x, y, s = 1) => at(x, y, s, pen([...arc(-7, 0, 7, 4, 180, 350, 6), ...arc(7, 0, 7, 4, 190, 360, 6)], { w: 1, op: 0.55, amp: 0.2, ink: "#2f4a44" }));
export const house = (x, y, s = 1) => at(x, y, s, pen(box(-9, -10, 9, 0), { fill: "#d9c39a", w: 1.2, amp: 0.4 }) + pen([[-12, -10], [0, -20], [12, -10]], { fill: "#a97a52", w: 1.2, amp: 0.4 }) + pen([[-2, 0], [-2, -6], [3, -6], [3, 0]], { w: 1, amp: 0.2 }));
export const ship = (x, y, s = 1) => at(x, y, s, pen([[-20, -6], [20, -6], [14, 4], [-14, 4]], { fill: "#9a6a40", w: 1.4 }) + pen([[0, -6], [0, -38]], { w: 1.6 }) + pen([[2, -35], [18, -22], [2, -12]], { fill: "#eadcb8", w: 1.2 }) + pen([[-2, -32], [-14, -20], [-2, -12]], { fill: "#7fa287", w: 1.2 }) + pen([[0, -38], [8, -41], [0, -43]], { fill: "#2c6b49", w: 1 }));
export const smoke = (x, y) => [0, 1, 2].map(i => pen(arc(x + 5 + i * 9, y - 7 - i * 10, 6 + i * 2.6, 5 + i * 2, 120, 400, 9), { fill: "rgba(120,96,74,.28)", close: false, w: 1.1, op: 0.75 })).join("");
export const crenel = (x0, x1, y, h, n) => { const o = [], w = (x1 - x0) / (n * 2 - 1); for (let i = 0; i < n * 2 - 1; i++) { const top = i % 2 ? y : y - h; o.push([x0 + i * w, top], [x0 + (i + 1) * w, top]); } return o; };
export const arch = (x, y, w, h, fill) => pen([[x - w, y], [x - w, y - h], [x, y - h - w * 1.5], [x + w, y - h], [x + w, y]], { fill, w: 1.3, amp: 0.3 });
export const cypress = (x, y, s = 1) => at(x, y, s, pen([[0, 0], [-6, -10], [-5, -28], [0, -42], [5, -28], [6, -10]], { fill: "#7d8560", w: 1.2, amp: 0.5 }) + hatch(1, -30, 3, 6, 3, 0, 8, 0.4));
// the empty throne under its arch, with a lock for each key
export const THRONE = `<g class="cp-throne"><path d="M-26-20-24-78-15-68-10-92-4-76 0-102 4-76 10-92 15-68 24-78 26-20Z" fill="#c9a24b" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M-17-26-16-62 0-72 16-62 17-26Z" fill="#7d2a1f" stroke="${INK}" stroke-width="1.4"/><path d="M-9-34-8-56 0-61 8-56 9-34Z" fill="none" stroke="#c9a24b" stroke-width="1.2" opacity=".8"/><circle cy="-81" r="3.4" fill="#efe0b4" stroke="${INK}"/><path d="M-34-24h68v9h-68Z" fill="#b28a36" stroke="${INK}" stroke-width="1.6"/><path d="M-36-44q9-5 13 1l-1 19h-9Z M36-41q-9-5-13 1l1 16h9Z" fill="#d9b65c" stroke="${INK}" stroke-width="1.6"/><path d="M-32-15l-3 15h10l2-15Z M32-15l3 15h-10l-2-15Z" fill="#9b7429" stroke="${INK}" stroke-width="1.6"/><path d="M-22-15h44l-2 8h-40Z" fill="#5d1d15" stroke="${INK}" stroke-width="1.2"/></g>`;
export const compass = (x, y, s) => at(x, y, s, pen(arc(0, 0, 24, 24, 0, 350, 26), { w: 1.2, op: 0.7 }) + pen(arc(0, 0, 19, 19, 0, 350, 22), { w: 0.8, op: 0.5 }) + [0, 90, 180, 270].map(a => `<g transform="rotate(${a})"><path d="M0-32 5-6 0 0Z" fill="${INK}"/><path d="M0-32-5-6 0 0Z" fill="#eadbbd" stroke="${INK}" stroke-width=".9"/></g>`).join("") + `<text y="-36" text-anchor="middle" font-size="15" fill="${INK}" style="font-family:var(--display)">N</text>`);
export const W = (x0, y0, x1, y1, fill = "#d9c39a", w = 1.4) => pen(box(x0, y0, x1, y1), { fill, w, amp: 0.4 });
export const line = (pts, w = 1.2, ink = INK, op = 1) => pen(pts, { w, ink, op, amp: 0.4 });
export const lit = (x, y, w = 7, h = 9) => W(x - w / 2, y - h, x + w / 2, y, "#ffb94f", 1.2) + line([[x, y - h], [x, y]], 0.9) + line([[x - w / 2, y - h / 2], [x + w / 2, y - h / 2]], 0.9);
export const lamp = (x, y, on, h = 30) => `${on ? `<circle cx="${x}" cy="${y - h - 4}" r="15" fill="url(#cpGlow)" opacity=".85"/>` : ""}` + line([[x, y], [x, y - h]], 2.2) + pen([[x - 4, y - h], [x - 5, y - h - 8], [x, y - h - 12], [x + 5, y - h - 8], [x + 4, y - h]], { fill: on ? "#ffd25e" : "#4b3a2a", w: 1.3, amp: 0.2 });
export const post = (x, y, h, w = 3) => W(x - w / 2, y - h, x + w / 2, y, "#9a6a40", 1.2);

export const goose = (x, y, s = 1, flip = 1, fill = "#f3ead2") => `<g transform="translate(${x} ${y}) scale(${s * flip} ${s})">` + line([[-2, -4], [-3, 1], [0, 1]], 1.5, "#b5581f") + line([[3, -4], [3, 1], [6, 1]], 1.5, "#b5581f") +
  pen([[-16, -11], [-9, -9], [-3, -14], [4, -13], [7, -19], [6, -26], [9, -30], [13, -29], [15, -26], [12, -24], [12, -18], [12, -9], [7, -3], [-5, -3], [-12, -6]], { fill, w: 1.3, amp: 0.3 }) + pen([[14, -28], [20, -25], [13, -24]], { fill: "#d9772c", w: 1.1, amp: 0.1 }) + `<circle cx="11" cy="-27" r="1.1" fill="${INK}"/>` + line([[-9, -8], [-2, -7], [4, -10]], 1) + "</g>";
export const fish = (x, y, s = 1, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">` + pen([[-8, 0], [-3, -3.500], [3, -3], [7, 0], [3, 3], [-3, 3.500]], { fill: "#9fb4b0", w: 1, amp: 0.1 }) + pen([[-8, 0], [-13, -4], [-12, 4]], { fill: "#9fb4b0", w: 1, amp: 0.1 }) + `<circle cx="4" cy="-.6" r=".9" fill="${INK}"/></g>`;
export const stall = (x, c) => post(x - 24, 0, 42) + post(x + 24, 0, 42) + W(x - 26, -18, x + 26, -12, "#b88a5e") + W(x - 23, -12, x + 23, 0, "#8d5a3a") + Array.from({ length: 6 }, (_, i) => { const a = x - 30 + i * 10; return pen([[a, -42], [a + 10, -42], [a + 10, -32], ...arc(a + 5, -32, 5, 4, 0, 180, 4)], { fill: i % 2 ? "#eadcb8" : c, w: 1.1, amp: 0.2 }); }).join("") + line([[x - 30, -42], [x + 30, -42]], 2);
export const shutter = (x, y) => W(x - 8, y - 20, x + 8, y, "#6f8d82", 1.3) + line([[x, y - 20], [x, y]], 1) + [-16, -12, -8, -4].map(i => line([[x - 6, y + i], [x - 1, y + i]], 0.7, INK, 0.5) + line([[x + 1, y + i], [x + 6, y + i]], 0.7, INK, 0.5)).join("") + pen([[x - 12, y - 16], [x - 10, y - 20], [x + 12, y - 4], [x + 10, y]], { fill: "#c79d68", w: 1.1, amp: 0.3 }) + pen([[x + 12, y - 16], [x + 10, y - 20], [x - 12, y - 4], [x - 10, y]], { fill: "#b88a5e", w: 1.1, amp: 0.3 });
export const plum = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">` + line([[0, 0], [1, -20]], 3.4, "#6b452a") + line([[1, -14], [-9, -26]], 2.2, "#6b452a") + line([[1, -16], [11, -27]], 2.2, "#6b452a") + pen([...arc(-10, -34, 13, 12, 60, 290, 9), ...arc(8, -41, 14, 12, 200, 380, 8), ...arc(14, -30, 11, 10, 330, 480, 6)], { fill: "#8f9a62", w: 1.5, amp: 0.9 }) + [[-14, -32], [-6, -40], [2, -31], [10, -42], [15, -31], [7, -49], [-2, -24], [-17, -40]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="3.100" fill="#6a3f86" stroke="${INK}" stroke-width=".9"/>`).join("") + "</g>";
export const lantern = (x, y, c) => line([[x, y - 5], [x, y]], 1) + `<circle cx="${x}" cy="${y + 5}" r="11" fill="url(#cpGlow)" opacity=".8"/>` + pen(arc(x, y + 5, 4.500, 5.500, 0, 345, 9), { fill: c, w: 1.1, amp: 0.2 });
export const PALE = "#d8bd8a";
export const candle = (x, y, on = true) => (on ? `<circle class="cv-flick" cx="${x}" cy="${y - 15}" r="26" fill="url(#cpGlow)" opacity=".75"/>` : "") + W(x - 3, y - 11, x + 3, y, "#f3ead2", 1.1) + pen([[x - 6, y], [x + 6, y], [x + 4, y + 3], [x - 4, y + 3]], { fill: "#c9a24b", w: 1 }) + (on ? `<path d="M${x} ${y - 21}q4.500 6 0 9q-4.500-3 0-9Z" fill="#ffd25e" stroke="#b5581f" stroke-width=".8"/>` : "");
export const barrel = (x, y, r, fill = "#9a6a40") => pen(arc(x, y - r, r, r, 0, 350, 22), { fill, w: 1.7, amp: 0.4 }) + pen(arc(x, y - r, r * .8, r * .8, 0, 350, 18), { w: 1, close: true, op: .7 }) + [-.42, 0, .42].map(k => line([[x + r * k, y - r - r * .68 * (k ? .9 : 1.05)], [x + r * k, y - r + r * .68 * (k ? .9 : 1.05)]], 0.9, INK, .55)).join("") + pen([[x - 2, y - r * .55], [x + 2, y - r * .55], [x + 3, y - r * .3], [x - 3, y - r * .3]], { fill: "#c9a24b", w: 1 });
export const jar = (x, y, full) => pen([[x - 6, y], [x - 7, y - 11], [x - 5, y - 14], [x + 5, y - 14], [x + 7, y - 11], [x + 6, y]], { fill: full ? "#6a3f86" : "#cdd2bd", w: 1.1, amp: 0.2 }) + W(x - 5.500, y - 18, x + 5.500, y - 14, full ? "#a33b26" : "#b9a582", 1) + (full ? W(x - 4, y - 9, x + 4, y - 4, "#f0e2bd", 0.7) : line([[x - 3, y - 10], [x - 3, y - 4]], 0.8, "#fff", .6));
export const plates = (x, y, n) => Array.from({ length: n }, (_, i) => pen([[x - 13 + jit(1.500), y - i * 4], [x + 13 + jit(1.500), y - i * 4], [x + 9, y - i * 4 - 3.500], [x - 9, y - i * 4 - 3.500]], { fill: i % 3 ? "#f0e6cf" : "#cfdad0", w: 0.9, amp: 0.2 })).join("");
export const ham = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">` + line([[0, 0], [0, 12]], 1.2) + pen([[-3, 12], [3, 12], [5, 20], [13, 32], [13, 46], [4, 55], [-7, 54], [-13, 44], [-11, 30], [-5, 20]], { fill: "#b5654a", w: 1.5 }) + pen([[-6, 30], [-9, 42], [-4, 50]], { w: 1, op: .6 }) + W(-4, 7, 4, 13, "#f0e2bd", 1) + "</g>";
// a smooth road through its points
export const smooth = pts => pts.map((p, i) => { if (!i) return `M${p}`; const a = pts[i - 2] || pts[i - 1], b = pts[i - 1], c = p, d = pts[i + 1] || p; return `C${[b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6].map(v => v.toFixed(1))} ${c}`; }).join("");
export const DEFS = `<defs>
    <radialGradient id="cpPaper" cx=".5" cy=".45" r=".8"><stop offset="0" stop-color="#ecdcb9"/><stop offset=".65" stop-color="#dcc698"/><stop offset="1" stop-color="#b99866"/></radialGradient>
    <radialGradient id="cpForge" cx=".5" cy="1" r="1"><stop offset="0" stop-color="#fff0a8"/><stop offset=".5" stop-color="#ff9a34"/><stop offset="1" stop-color="#a8330f"/></radialGradient>
    <radialGradient id="cpGlow"><stop offset="0" stop-color="#ffd87a" stop-opacity=".95"/><stop offset="1" stop-color="#ffb84a" stop-opacity="0"/></radialGradient>
    <radialGradient id="cvRoom" cx=".5" cy=".4" r=".75"><stop offset="0" stop-color="#e9bf7c"/><stop offset=".6" stop-color="#bd8a52"/><stop offset="1" stop-color="#7a5230"/></radialGradient>
    <linearGradient id="cvNight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2230"/><stop offset="1" stop-color="#3d3a3c"/></linearGradient></defs>`;
// scenery, kept off the roads, the places and their names
export function ground(S, marks) {
  const busy = [...Object.values(S.at).flatMap(([x, y]) => [[x, y, 40], [x, y + 46, 52]]), ...S.roads.flat().map(([x, y]) => [x, y, 24]), ...marks], items = [], add = (...a) => items.push(...a);
  const free = (x, y, r) => busy.every(([a, b, q]) => Math.hypot(a - x, (b - y) * 1.15) > q + r) && (busy.push([x, y, r]), true);
  const strew = (n, r, x0, y0, x1, y1, make) => { for (let i = 0, t = 0; i < n && t < n * 14; t++) { const x = x0 + rn() * (x1 - x0), y = y0 + rn() * (y1 - y0); if (free(x, y, r)) { add(make(x, y)); i++; } } };
  return { items, add, strew };
}
export const stains = (w, h, n) => Array.from({ length: n }, () => `<ellipse cx="${rn() * w}" cy="${rn() * h}" rx="${30 + rn() * 70}" ry="${20 + rn() * 50}" fill="#7a5426" opacity="${0.04 + rn() * 0.05}"/>`).join("");
export const wash = (id, c, x, y, rx, ry, a = .42) => `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${a}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${id})"/>`;
export const shore = (pts, tail) => `<path d="${smooth(pts)}L${tail}Z" fill="#8fae9b" opacity=".75"/>` + [0, 7, 14].map(o => `<path d="${smooth(pts)}" fill="none" stroke="#2f4a44" stroke-width="${o ? 1 : 2.2}" opacity="${o ? .4 : .9}" transform="translate(${o} ${o})"/>`).join("");
export const roadsOf = S => S.roads.map((pts, i) => { const d = S.ground ? `M${pts.join("L")}` : smooth(pts); return `<path d="${d}" class="cp-roadbed"/><path d="${d}" class="cp-road" data-road="${i}"/><g data-gone="${i}"></g>`; }).join("");
export const sheetOf = (S, under, items) => `<svg class="cp-art" viewBox="0 0 ${S.w} ${S.h}" aria-hidden="true">${DEFS}${under}${roadsOf(S)}${items.sort((a, b) => a.y - b.y).map(i => i.svg).join("")}</svg>`;
export const paper = S => `<rect width="${S.w}" height="${S.h}" fill="url(#cpPaper)"/>`;

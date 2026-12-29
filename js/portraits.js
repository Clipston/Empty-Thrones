// The lords' faces and the six crests, drawn in code. Every call returns a self-contained SVG string (viewBox 0 0 200 200):
// ids are unique per call, there are no filters, and the only motion is a slow blink that stops under `.still`.
import { ROSTER } from "./roster.js";

const f1 = (n) => String(Math.round(n * 10) / 10);
const ARGS = { M: 2, L: 2, H: 1, V: 1, C: 6, Q: 4, A: 7, Z: 0 };
/** write a path the short way: relative steps, one decimal, no spare separators */
function R(d) {
  let x = 0, y = 0, sx = 0, sy = 0, out = "", last = "";
  const put = (c, v) => {
    let s = "";
    v.forEach((n, i) => { let q = f1(n).replace(/^(-?)0\./, "$1."); s += (i || c === last) && q[0] !== "-" ? " " + q : q; });
    out += c === last ? s : c + s; last = c === "m" ? "l" : c;
  };
  for (const [, c, rest] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const C = c.toUpperCase(), abs = c === C, k = ARGS[C], v = (rest.match(/-?(?:\d+\.?\d*|\.\d+)/g) || []).map(Number);
    if (C === "Z") { out += "z"; last = "z"; x = sx; y = sy; continue; }
    for (let i = 0; i < v.length; i += k) {
      const a = v.slice(i, i + k), o = [];
      const step = (n, base) => Math.round((abs ? n - base : n) * 10) / 10;
      let nx = x, ny = y;
      if (C === "H") { o.push(step(a[0], x)); nx += o[0]; }
      else if (C === "V") { o.push(step(a[0], y)); ny += o[0]; }
      else {
        const f = C === "A" ? 5 : 0;
        for (let j = 0; j < k; j++) o.push(j < f ? a[j] : step(a[j], (j - f) % 2 ? y : x));
        nx += o[k - 2]; ny += o[k - 1];
      }
      put(C === "M" && i ? "l" : c.toLowerCase(), o);
      x = nx; y = ny; if (C === "M" && !i) { sx = x; sy = y; }
    }
  }
  return out;
}
const INK = "#170b07";

const FAC = {
  Helmet:   { hi: "#c0703f", mid: "#7f3f1e", lo: "#210d06", rim: "#ffa868" },
  Castle:  { hi: "#8463b0", mid: "#4b3373", lo: "#140b24", rim: "#c3a2ff" },
  Chest:   { hi: "#46946a", mid: "#205a3d", lo: "#07170e", rim: "#86efb4" },
  Regent: { hi: "#8d4a2c", mid: "#46201a", lo: "#120706", rim: "#ffcf70" },
  None:   { hi: "#8b7355", mid: "#4b3a29", lo: "#140e09", rim: "#ecd3a0" },
};
const BRASS = { b: "#c39a49", l: "#f6e2a6", d: "#7a5620", k: "#3f290d" };
const COPPER = { b: "#b06434", l: "#f2b98a", d: "#6b3216", k: "#34160a" };

let calls = 0;
const U = "~";                                                // stands for this drawing's own id prefix until it is handed out
const memo = new Map();
/** draw once, then hand out copies that differ only in their ids and the moment they blink */
function stamp(key, draw) {
  if (!memo.has(key)) memo.set(key, draw());
  const n = ++calls;
  return memo.get(key).replaceAll(U, `et${n.toString(36)}-`).replace("--d", `animation-delay:-${f1((n * 2.3) % 7)}s`);
}

/** A drawing: collects defs, hands out ids, and has the few marks everything is made of. */
function pen(fac) {
  let n = 0;
  const t = { defs: "" };
  t.id = () => U + (n++).toString(36);
  /** a flat shape */
  t.p = (d, fill, x = "") => `<path d="${R(d)}" fill="${fill}"${x && " " + x}/>`;
  /** a line */
  t.l = (d, col, w = 1.5, x = "") => `<path d="${R(d)}" stroke="${col}" stroke-width="${w}"${x && " " + x}/>`;
  t.e = (x, y, rx, ry, fill, a = "") => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${fill}"${a && " " + a}/>`;
  /** many round dots of one size and colour, as one path */
  t.dots = (pts, r, col, a = "") => t.l(pts.map(([x, y]) => `M${x},${y}h.1`).join(""), col, r * 2, a);
  t.lin = (x1, y1, x2, y2, ...stops) => {
    const id = t.id();
    t.defs += `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stop(stops)}</linearGradient>`;
    return `url(#${id})`;
  };
  t.rad = (x, y, r, ...stops) => {
    const id = t.id();
    t.defs += `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${x}" cy="${y}" r="${r}">${stop(stops)}</radialGradient>`;
    return `url(#${id})`;
  };
  /** a shadow tone with engraver's lines in it */
  const tones = {};
  t.h = (col, a = 0.26) => {
    if (!tones[col]) {
      const id = t.id();
      t.defs += `<pattern id="${id}" width="3.4" height="3.4" patternUnits="userSpaceOnUse" patternTransform="rotate(-52)"><path d="M0,0H4V4H0Z" fill="${col}"/><path d="M0,1.7H4" stroke="#1a0906" stroke-opacity="${a}" stroke-width=".9"/></pattern>`;
      tones[col] = `url(#${id})`;
    }
    return tones[col];
  };
  /** a modelled surface: base fill, inner marks clipped to it, warm light along the top left, the faction's rim light on the right, ink outline */
  t.s = (d, fill, inner = "", o = {}) => {
    const id = t.id(); d = R(d);
    t.defs += `<clipPath id="${id}"><path id="${id}_" d="${d}"/></clipPath>`;
    const top = o.top ?? 3, rim = o.rim ?? 5;
    const line = (col, w) => `<use href="#${id}_" stroke="${col}" stroke-width="${w}"/>`;
    return `<g clip-path="url(#${id})"><use href="#${id}_" fill="${fill}"/>${inner}${top ? line(t.light, top) : ""}${rim ? line(t.rim, rim) : ""}</g>${line(o.ink || INK, o.w ?? 2)}`;
  };
  t.light = t.lin(60, 20, 104, 120, [0, "#fff3d2", 0.8], [0.6, "#fff3d2", 0.25], [1, "#fff3d2", 0]);
  t.rim = t.lin(108, 60, 152, 72, [0, fac.rim, 0], [0.45, fac.rim, 0.15], [1, fac.rim, 0.95]);
  return t;
}
const stop = (list) => list.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? "" : ` stop-opacity="${a}"`}/>`).join("");

/* ---- moods ---- */
// o: how open each eye is (viewer's left, right); lo: how far the lower lid is raised; px,py: gaze; bi,bo: brow inner/outer drop; b: lift per brow; tilt: head
const MOOD = {
  calm:  { o: [1, 1],       lo: [0, 0],     px: 0,   py: 0,   bi: 0,    bo: 0,    b: [0, 0],     tilt: 0,  dy: 0 },
  smug:  { o: [0.62, 0.7],  lo: [0.5, 0.5], px: 2, py: 0.3, bi: 0.5,  bo: 0,    b: [2, -6.5],  tilt: -6, dy: 0 },
  hurt:  { o: [-1, 0.5],    lo: [1, 0.7],   px: -1,  py: 0.5, bi: 4,  bo: 3,  b: [3, -1],    tilt: 10,  dy: 4 },
  angry: { o: [0.86, 0.86], lo: [0.45, 0.45], px: 0, py: 0.4, bi: 7,    bo: -3.5,   b: [1, 1],     tilt: 0,  dy: 3 },
  out:   { o: [-0.3, -0.3], lo: [0, 0],     px: 0,   py: 0,   bi: -2.5, bo: 2.5,  b: [1, 1],     tilt: 13, dy: 6 },
};

/** one eye. s: +1 if the nose is to its right. c: { w, h, iris, lid, line, white } */
function eye(t, x, y, s, c, open, low, px, py, tight) {
  const { w, h } = c;
  const I = [x + s * w, y + 1.4], O = [x - s * w, y - (c.slant ?? 0.6)];
  const top = (k) => `C${I[0] - s * w * 0.45},${y - h * 1.45 * k} ${O[0] + s * w * 0.55},${y - h * 1.5 * k} ${O[0]},${O[1]}`;
  const back = (k) => `C${O[0] + s * w * 0.4},${y + h * 0.9 * k} ${I[0] - s * w * 0.7},${y + h * 0.95 * k} ${I[0]},${I[1]}`;
  const full = Math.max(1.12, open);
  let out = "";
  if (tight) {                                             // screwed shut
    out += t.p(`M${I[0]},${I[1]}${top(0.85)}${back(1.2)}Z`, c.lid);
    out += t.l(`M${I[0]},${y + 1.5}Q${x},${y + 3.6} ${O[0]},${y - 1.5}`, c.line, 2.8);
    out += t.l(`M${O[0] + s * 3},${y - 3.6}L${O[0] - s * 4},${y - 5}M${O[0]},${y - 1}L${O[0] - s * 5},${y + 0.5}M${O[0] + s * 2},${y + 2}L${O[0] - s * 3.5},${y + 5}`, c.crease, 1.3);
    return out;
  }
  // `quick` is the lid of a blink: just skin and a lash line
  if (c.quick) return t.p(`M${I[0]},${I[1]}${top(full + 0.05)}${back(1.1)}Z`, c.lid) + t.l(`M${O[0]},${O[1]}${back(0.95)}`, c.line, 2.4);
  const lidded = (k) => t.p(`M${I[0]},${I[1]}${top(full)}${k < 0 ? `C${O[0] + s * w * 0.4},${y + h * 0.8} ${I[0] - s * w * 0.7},${y + h * 0.85} ${I[0]},${I[1]}` : `C${O[0] + s * w * 0.55},${y - h * 1.5 * k} ${I[0] - s * w * 0.45},${y - h * 1.45 * k} ${I[0]},${I[1]}`}Z`, c.lid)
    + t.l(`M${I[0]},${I[1]}${top(full + 0.08)}`, c.crease, 1.1)
    + (k < 0 ? t.l(`M${I[0]},${I[1]}C${I[0] - s * w * 0.7},${y + h * 0.85} ${O[0] + s * w * 0.4},${y + h * 0.8} ${O[0]},${O[1]}`, c.line, c.lash ? 2.6 : 2.2)
      : t.l(`M${I[0]},${I[1]}${top(k)}${c.lash ? `l${-s * 2.6},${-1.8}` : ""}`, c.line, c.lash ? 2.7 : 2.3));
  if (open < 0) return lidded(-1);
  const id = t.id(), shape = R(`M${I[0]},${I[1]}${top(open)}${back(1 - low * 0.75)}Z`);
  t.defs += `<clipPath id="${id}"><path d="${shape}"/></clipPath>`;
  const ir = h * 1.06, ix = x + px, iy = y - h * 0.22 + py;
  out += `<g clip-path="url(#${id})">${t.p(shape, c.white || "#efe2cc")}`
    + t.e(ix, iy, ir, ir, c.iris[1]) + t.e(ix, iy + ir * 0.35, ir * 0.72, ir * 0.55, c.iris[0])
    + t.e(ix, iy, ir * 0.46, ir * 0.46, c.pupil || "#0c0605")
    + t.l(`M${I[0]},${I[1]}${top(open)}`, "#2a120c", 4.2, 'opacity=".42"')
    + t.e(ix - ir * 0.38, iy - ir * 0.42, 1.25, 1.25, "#fffaf0") + `</g>`;
  out += t.l(`M${O[0] + s * 1.5},${O[1] + 1}${back(1 - low * 0.75).replace(/ [^ ]+$/, ` ${f1(I[0] - s * 2)},${f1(I[1] + 0.6)}`)}`, c.crease, 1);
  return out + lidded(open);
}

/** a brow as one tapered stroke of paint */
function brow(x, y, s, b, m, i) {
  const lift = m.b[i], th = b.th;
  const ix = x + s * b.w * 0.92, iy = y + m.bi + lift, ox = x - s * b.w * 1.18, oy = y + (b.drop ?? 2) + m.bo + lift;
  const cx = x - s * b.w * 0.35, cy = Math.min(iy, oy) - (b.arch ?? 3.5) - (m.bi > 2 ? -1.5 : 0);
  return `M${ix},${iy - th * 0.45}Q${cx},${cy - th * 0.6} ${ox},${oy}Q${cx},${cy + th * 0.75} ${ix - s * 0.5},${iy + th * 0.55}Z`;
}

/** a mouth. w half width; lc, rc corners; T, B the middle of the upper and lower lines; lips [upper, lower]; teeth */
function mouth(t, x, y, o) {
  const { w, lc = 0, rc = 0, T = 0, B = T, ul = 3, ll = 4, lips, sh, teeth, bare } = o;
  const P = (dx, dy) => `${x + dx},${y + dy}`;
  const up = `C${P(-w * 0.5, T)} ${P(w * 0.5, T)} ${P(w, rc)}`, dn = `C${P(w * 0.62, B)} ${P(-w * 0.62, B)} ${P(-w, lc)}`;
  const mT = (lc + rc) / 8 + T * 0.75, mB = (lc + rc) / 8 + B * 0.75;
  let s = "";
  if (!bare) {
    s += t.p(`M${P(-w * 0.62, mB + ll + 1)}Q${P(0, mB + ll + 5.5)} ${P(w * 0.62, mB + ll + 1)}Q${P(0, mB + ll + 1.5)} ${P(-w * 0.62, mB + ll + 1)}Z`, sh);
    s += t.p(`M${P(-w * 0.9, lc * 0.9 + B * 0.1)}C${P(-w * 0.5, B + ll * 1.35)} ${P(w * 0.5, B + ll * 1.35)} ${P(w * 0.9, rc * 0.9 + B * 0.1)}${dn}Z`, lips[1]);
    s += t.p(`M${P(-w, lc)}C${P(-w * 0.5, T - ul * 0.8)} ${P(-w * 0.22, mT - ul * 1.25)} ${P(0, mT - ul * 0.7)}C${P(w * 0.22, mT - ul * 1.25)} ${P(w * 0.5, T - ul * 0.8)} ${P(w, rc)}C${P(w * 0.5, T)} ${P(-w * 0.5, T)} ${P(-w, lc)}Z`, lips[0]);
    s += t.l(`M${P(-w * 0.3, mB + ll * 0.62)}Q${P(0, mB + ll * 0.95)} ${P(w * 0.2, mB + ll * 0.6)}`, "#fff0dc", 1.2, 'opacity=".35"');
  }
  if (B - T > 1.5) {
    const id = t.id(), d = R(`M${P(-w, lc)}${up}${dn}Z`);
    t.defs += `<clipPath id="${id}"><path d="${d}"/></clipPath>`;
    s += `<g clip-path="url(#${id})">${t.p(d, "#2b0c0a")}`;
    if (teeth) {
      const h = teeth === 2 ? 40 : (mB - mT) * 0.55;
      s += t.p(`M${P(-w, -30)}H${x + w}V${y + mT + h}H${x - w}Z`, "#eadbbf");
      let ln = ""; for (let i = -3; i <= 3; i++) ln += `M${P(i * w * 0.24, -12)}V${y + 16}`;
      s += t.l(ln, "#8d7458", 0.8) + (teeth === 2 ? t.l(`M${P(-w, (mT + mB) / 2 + 0.4)}H${x + w}`, "#6e5340", 1.2) : "");
      s += t.l(`M${P(-w, lc)}${up}`, "#2b0c0a", 3, 'opacity=".45"');
    }
    s += `</g>` + t.l(d, "#2b0c0a", 1.5);
  } else s += t.l(`M${P(-w, lc)}${up}`, "#33110c", 1.9);
  return s;
}
const MOUTH = {
  calm:  { lc: 0, rc: 0, T: 0.8 },
  smug:  { lc: 0.5, rc: -4.5, T: 2.4 },
  hurt:  { lc: 1.5, rc: 3, T: -3.5, B: 6.5, teeth: 2 },
  angry: { lc: 4, rc: 4, T: -2.5, B: 3.4, teeth: 2 },
  out:   { lc: 2.5, rc: 3.2, T: 0, B: 3.6 },
};

/** a nose lit from the upper left. x bridge, tx tip, y top, b base, w half width */
function nose(t, k, o) {
  const { x, tx = x, y, b, w, hook = 0 } = o;
  return t.p(`M${x + 2.5},${y}Q${x + 2 + hook},${(y + b) / 2 - 2} ${tx + 2.5},${b - 7}Q${tx + w},${b - 7} ${tx + w + 0.6},${b - 1}Q${tx + w * 0.6},${b + 1.5} ${tx},${b + 1.5}L${tx + 1},${b - 5}Q${x + 4.5 + hook},${(y + b) / 2} ${x + 7},${y - 1}Z`, k.s)
    + t.p(`M${tx - w},${b - 1.5}Q${tx - w * 0.5},${b - 2.5} ${tx - 1},${b}Q${tx + w * 0.6},${b - 2.5} ${tx + w},${b - 1.5}Q${tx + w * 0.4},${b + 3.2} ${tx},${b + 2.6}Q${tx - w * 0.5},${b + 2.8} ${tx - w},${b - 1.5}Z`, k.d)
    + t.l(`M${tx - w - 0.4},${b - 1}Q${tx - w - 1.4},${b - 5} ${tx - w * 0.55},${b - 6.5}`, k.d, 1.2)
    + t.l(`M${x - 0.5},${y + 2}Q${x - 0.8 + hook},${(y + b) / 2} ${tx - 0.6},${b - 6}`, k.l, 2.6, 'opacity=".75"')
    + t.e(tx - 0.8, b - 4.6, 2.3, 1.7, k.l);
}

/** the whole face: c = { cx, gap, y, eye, brow, nose, mouth } */
function features(t, k, c, m, mood) {
  const [lx, rx] = c.ex, e = { lid: k.lid || k.s, crease: k.d, line: "#1d0b07", ...c.eye };
  let s = "", blinkers = "";
  const lidK = c.eye.half ?? 1;
  s += t.p(`M${lx + e.w * 1.5},${c.y - 7}Q${lx},${c.y - 13} ${lx - e.w * 1.5},${c.y - 3}Q${lx - e.w * 0.6},${c.y + 9} ${lx + e.w * 1.1},${c.y + 5}Z`, k.s, 'opacity=".75"')
    + t.p(`M${rx - e.w * 1.5},${c.y - 7}Q${rx},${c.y - 13} ${rx + e.w * 1.5},${c.y - 3}Q${rx + e.w * 0.6},${c.y + 9} ${rx - e.w * 1.1},${c.y + 5}Z`, k.s2 || k.s);
  s += nose(t, k, { y: c.y - 3, ...c.nose });
  [[lx, 1], [rx, -1]].forEach(([x, sd], i) => {
    const o = m.o[i], open = o > 0 ? (o > 0.95 ? lidK : Math.min(o, lidK * 0.95)) : o;
    const ec = i ? { ...e, w: e.w * (c.far ?? 1) } : e;
    s += eye(t, x, c.y, sd, ec, open, m.lo[i], m.px, m.py, o === -1);
    if (open > 0) blinkers += eye(t, x, c.y, sd, { ...ec, quick: 1 }, 1, 0, 0, 0);
  });
  if (blinkers) s += `<g class="etp-b" opacity="0" style="--d">${blinkers}</g>`;
  [[lx, 1], [rx, -1]].forEach(([x, sd], i) => {
    const b = { w: e.w, ...c.brow };
    s += t.p(brow(x, c.y - (b.up ?? 11), sd, b, m, i), i ? b.col2 || b.col : b.col);
  });
  if (mood === "angry" || mood === "hurt") {
    const f = (lx + rx) / 2;
    s += t.l(`M${f - 3},${c.y - 14}Q${f - 1.6},${c.y - 10} ${f - 2.6},${c.y - 6}M${f + 3},${c.y - 14}Q${f + 1.8},${c.y - 10} ${f + 2.8},${c.y - 6}`, k.d, 1.4);
  }
  if (!c.mouth) return s;
  const mo = { ...MOUTH[mood], sh: k.s, lips: c.lips, ...c.mouth, ...(c.mouths?.[mood] || {}) };
  s += mouth(t, c.mouth.x, c.mouth.y, mo);
  return s;
}

/* ---- the token: leather in the faction's colour inside a brass ring ---- */
const SPECKS = (() => {                                       // one small worn-leather tile, the same every time
  let a = 7, s = ["", ""]; const r = () => (a = (a * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 22; i++) s[i & 1] += `M${f1(r() * 44)} ${f1(r() * 44)}l${f1(r() * 5 - 2.5)} ${f1(r() * 4 - 2)}`;
  return s;
})();

function token(t, fac, art, mood) {
  const gr = t.id(), g = t.id(), ring = t.id(), clip = t.id(), sh = t.id(), edge = t.id(), lite = t.id();
  const glow = mood === "hurt" ? "#d23a28" : mood === "angry" ? "#ff8a3a" : null;
  const defs = `<radialGradient id="${g}" cx=".5" cy=".36" r=".68">${stop([[0, fac.hi], [0.45, fac.mid], [1, fac.lo]])}</radialGradient>`
    + `<linearGradient id="${ring}" x1=".2" y1="0" x2=".7" y2="1">${stop([[0, "#fff0bd"], [0.3, "#cfa652"], [0.55, "#8a6427"], [0.8, "#c79c4a"], [1, "#6f4d1a"]])}</linearGradient>`
    + `<radialGradient id="${sh}">${stop([[0.72, "#000", 0], [0.9, glow || "#000", glow ? 0.7 : 0.35], [1, "#000", 0.8]])}</radialGradient>`
    + `<linearGradient id="${edge}" x1="0" y1="0" x2="0" y2="1">${stop([[0.55, "#000", 0], [1, "#000", 0.72]])}</linearGradient>`
    + `<radialGradient id="${lite}" cx=".3" cy=".18" r=".62">${stop([[0, "#ffe9bd", 0.11], [1, "#ffe9bd", 0]])}</radialGradient>`
    + `<pattern id="${gr}" width="44" height="44" patternUnits="userSpaceOnUse"><path d="${SPECKS[0]}" stroke="#fff" stroke-opacity=".09"/><path d="${SPECKS[1]}" stroke="#000" stroke-opacity=".2"/></pattern>`
    + `<clipPath id="${clip}"><path d="M0,0H200V104H190.9A91,91 0 0 1 9.1,104H0Z"/></clipPath>${t.defs}`;
  const blink = art.includes("etp-b") ? `<style>@keyframes etp-b{0%,95.5%{opacity:0}96%,98.6%{opacity:1}99%,to{opacity:0}}.etp-b{animation:etp-b 7s step-end infinite}.still .etp-b{animation:none!important}@media (prefers-reduced-motion:reduce){.etp-b{animation:none!important}}</style>` : "";
  let svg = `<circle cx="100" cy="100" r="98.5" fill="#0d0907"/><circle cx="100" cy="100" r="92" fill="url(#${g})"/><circle cx="100" cy="100" r="92" fill="url(#${gr})"/><circle cx="100" cy="100" r="92" fill="url(#${sh})"/>`
    + `<circle cx="100" cy="100" r="94.2" fill="none" stroke="url(#${ring})" stroke-width="5.4"/><circle cx="100" cy="100" r="94.8" fill="none" stroke="#3a250b" stroke-width=".9" stroke-dasharray="37 3 19 2 53 4" opacity=".75"/><circle cx="100" cy="100" r="91.3" fill="none" stroke="#1a0d05" stroke-width="1.4"/>`
    + `<g fill="none" clip-path="url(#${clip})" stroke-linejoin="round" stroke-linecap="round">${art}<path d="M9,104A91,91 0 0 0 191,104V200H9Z" fill="url(#${edge})"/></g><circle cx="100" cy="100" r="91" fill="url(#${lite})"/>`;
  let d = defs;
  if (mood === "out") { svg = ashen(svg); d = ashen(d); }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="100%" height="100%">${blink}<defs>${d}</defs>${svg}</svg>`;
}
/** a fallen lord: every colour drained and darkened, worked out here so no filter is needed */
const ashen = (s) => s.replace(/#([0-9a-f]{6}|[0-9a-f]{3})\b(?=")/gi, (_, h) => {
  if (h.length === 3) h = h.replace(/./g, "$&$&");
  const c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)), y = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
  return "#" + c.map((v, i) => Math.round((y + (v - y) * 0.2) * [0.68, 0.68, 0.73][i]).toString(16).padStart(2, "0")).join("");
});
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const at = (tilt, dy, s, y = 158) => `<g transform="translate(0 ${dy}) rotate(${tilt} 100 ${y})">${s}</g>`;
/** the same path mirrored about x = 100 */
const mir = (s) => `<g transform="matrix(-1 0 0 1 200 0)">${s}</g>`;
/** the same drawing on both sides */
const twin = (t, s) => { const id = t.id(); return `<g id="${id}">${s}</g><use href="#${id}" transform="matrix(-1 0 0 1 200 0)"/>`; };

/* ---- skins: l light, b base, s shadow, d deep, lid ---- */
const SKIN = {
  pale:  { l: "#ffeeda", b: "#e8c6a8", s: "#bd8c72", d: "#7b4a3b", lid: "#d3a68b" },
  ruddy: { l: "#ffd3ad", b: "#d99a72", s: "#a5623f", d: "#5f2c1a", lid: "#bd7a55" },
  pink:  { l: "#ffe2c8", b: "#ecb794", s: "#c07d60", d: "#77402e", lid: "#d69c7c" },
  dark:  { l: "#c98d60", b: "#8a5535", s: "#582f1c", d: "#2c130b", lid: "#74432a" },
  fair:  { l: "#ffe3c0", b: "#e3ad82", s: "#b17450", d: "#68351f", lid: "#c98f68" },
  rose:  { l: "#fff0dd", b: "#f0c7a6", s: "#c78a6c", d: "#7d4433", lid: "#dca98a" },
  old:   { l: "#f7e9da", b: "#d5bba6", s: "#a1806f", d: "#60453c", lid: "#bfa08e" },
  gilt:  { l: "#f7e3bc", b: "#c4a077", s: "#86623f", d: "#432a18", lid: "#ab8659" },
};

/* ---- pieces of dress ---- */
/** a plait along points [[x,y],...]: two rows of slanted strands meeting in the middle */
function plait(t, pts, w, c) {
  const N = pts.length, off = (i, k) => {
    const [x, y] = pts[Math.min(i, N - 1)], [ax, ay] = pts[Math.max(0, Math.min(i, N - 1) - 1)], [bx, by] = pts[Math.min(N - 1, i + 1)], L = Math.hypot(bx - ax, by - ay) || 1, g = L * (i && i < N - 1 ? 0.3 : 0.6);
    return [x - (by - ay) / L * w * k + (bx - ax) / L * g, y + (bx - ax) / L * w * k + (by - ay) / L * g];
  };
  let a = "", b = "", ln = "";
  for (let i = 0; i < N - 1; i++) {
    const p = pts[i], q = pts[i + 1];
    [1, -1].forEach((k) => {
      const o = off(i, k * 0.85), r = off(i + 1, k * 0.85), m = off(i, k * 1.45), n = [(m[0] + off(i + 1, k * 1.45)[0]) / 2, (m[1] + off(i + 1, k * 1.45)[1]) / 2];
      const d = `M${p}L${o}Q${n} ${r}L${q}Z`;
      if (k > 0) a += d; else b += d;
      ln += `M${(p[0] * 2 + q[0]) / 3 + (o[0] - p[0]) * 0.3},${(p[1] * 2 + q[1]) / 3 + (o[1] - p[1]) * 0.3}L${(o[0] + n[0]) / 2},${(o[1] + n[1]) / 2}`;
    });
  }
  const o = `stroke="${INK}" stroke-width="1.5"`;
  return t.p(a, c.b, o) + t.p(b, c.b2 || c.s, o) + t.l(ln, c.l, 1.3, 'opacity=".75"');
}
const rivets = (t, pts, m) => t.dots(pts.map(([x, y]) => [x, y + 0.6]), 2.1, m.k) + t.dots(pts, 1.6, m.b) + t.dots(pts.map(([x, y]) => [x - 0.5, y - 0.6]), 0.7, m.l);
const gem = (t, x, y, r, c) => t.dots([[x, y]], r + 2, INK) + t.dots([[x, y]], r + 1.1, "#c9a04c") + t.dots([[x, y]], r, c[1]) + t.dots([[x + r * 0.1, y + r * 0.3]], r * 0.55, c[0]) + t.dots([[x - r * 0.35, y - r * 0.4]], r * 0.28, "#fff");

/* ---- the ten ---- */
const DRAW = {
  morwen(t, m, mood) {
    const k = SKIN.pale, H = { l: "#fdfaf6", b: "#c9c2c9", s: "#8d8596", d: "#4b4455" };
    const wing = "M100,190L88,150C70,128 52,100 42,64C39,56 29,57 28,66C24,106 28,152 44,196Z", lining = "M33,64C38,108 60,146 92,176L100,190L88,150C70,128 52,100 42,64Z";
    const collar = t.s(wing, "#56388a", t.p(lining, "#8d6bc2") + t.l("M38,68C46,108 64,138 90,162", "#cdb2f2", 1.4, 'opacity=".7"') + t.l("M31,66C28,110 32,152 46,192", BRASS.b, 3.4), { rim: 0 })
      + mir(t.s(wing, "#38224f", t.p(lining, t.h("#573b80")) + t.l("M31,66C28,110 32,152 46,192", BRASS.b, 3.4), { top: 0, rim: 0 }));
    const body = t.s("M10,204C18,178 44,168 74,160L100,176L126,160C156,168 182,178 190,204Z", "#4a3172", t.p("M100,176L126,160C156,168 182,178 190,204H112Z", t.h("#321f50")) + t.l("M74,160Q84,186 100,204Q116,186 126,160", BRASS.b, 2.6) + t.l("M50,170Q56,186 58,204M150,170Q144,186 142,204", "#2a1945", 1.6));
    const neck = t.s("M84,132H115L118,164Q100,184 82,164Z", k.b, t.p("M80,134Q98,162 120,134V170H98Q88,152 80,146Z", t.h(k.s)) + t.l("M92,152Q94,162 97,168", k.d, 1), { rim: 3, top: 0 });
    const back = t.s("M56,108C46,76 56,46 78,38H122C144,46 154,76 144,108L130,122H70Z", H.s, "", {})
      + t.s("M70,44C64,26 78,9 101,9C124,9 137,26 130,44C120,54 82,54 70,44Z", H.b, t.p("M104,8C120,22 122,38 112,54L140,46V8Z", t.h(H.s)) + t.l("M76,42C74,26 86,16 102,16C116,16 124,26 121,38M84,46C82,32 90,24 102,24C112,24 116,32 113,42M92,48C90,38 95,32 102,32", H.d, 1.4) + t.l("M74,30Q82,14 100,12", "#fff", 2.6));
    const head = t.s("M65,88C65,66 80,56 99,56C120,56 134,68 134,90C134,108 131,120 122,132C115,142 108,150 99,150C90,150 82,142 76,132C68,120 65,106 65,88Z", k.b,
      t.p("M116,60C124,90 122,104 114,122C110,134 104,144 96,151L140,150V60Z", t.h(k.s)) + t.p("M64,66H136V86Q100,68 64,90Z", k.s, 'opacity=".8"')
      + t.p("M68,106Q80,110 88,122Q84,132 82,140Q70,122 68,106Z", k.s, 'opacity=".55"') + t.p("M70,98Q80,104 90,103Q84,110 76,108Z", k.l, 'opacity=".6"')
      + t.l("M88,120Q83,125 82,131M112,120Q117,125 117,131", k.d, 1.1, 'opacity=".65"') + t.l("M68,101L73,100M68,105L73,103M131,101L127,100", k.d, 0.9, 'opacity=".6"')
      + t.l("M80,111Q86,113 90,110M108,110Q113,113 119,111", k.d, 0.9, 'opacity=".5"'));
    const f = features(t, k, { ex: [83, 115], y: 101, eye: { w: 9, h: 5.4, half: 0.6, slant: 1.4, lash: 1, iris: ["#b18fe0", "#5a3f86"] },
      brow: { col: "#8f8796", col2: "#6b6374", th: 3, arch: 5.5, up: 11, drop: 1 }, nose: { x: 99, tx: 98, b: 122, w: 6, hook: 0.6 },
      mouth: { x: 98.5, y: 132, w: 10.5, ul: 2.4, ll: 3.4 }, lips: ["#8d4a4c", "#b56e69"], mouths: { calm: { T: 1.6, rc: -0.6 }, angry: { T: -1.5, B: -1.5, lc: 2.5, rc: 2.5 }, hurt: { w: 10, B: 4.5 } } }, m, mood);
    const circ = t.l("M64,90Q80,75 99,78Q119,75 136,90", INK, 5.6) + t.l("M64,90Q80,75 99,78Q119,75 136,90", "#6d6a70", 3.4) + t.l("M66,87.5Q81,75 99,77.2Q108,76 116,78.5", "#f4f1ea", 1.3);
    const stone = t.p("M99,70L104.5,78L99,88L93.5,78Z", "#6c3fb0", `stroke="${INK}" stroke-width="1.6"`) + t.p("M99,72L95.5,78L99,80Z", "#e4d0ff");
    // the hair is drawn up and back in two great sweeps from a widow's peak
    const sweep = "M99,72C96,56 88,44 76,38C56,44 46,74 54,102C56,112 60,118 66,120C62,104 65,92 72,84C80,76 90,73 99,72Z";
    const front = t.s(sweep, H.b, t.p("M82,42C64,50 56,74 58,98L50,100C46,66 60,40 82,42Z", H.l) + t.l("M97,68C88,56 76,56 67,70C60,82 59,98 62,112M94,60C84,48 72,50 62,64M80,74C70,78 65,90 65,104", H.d, 1.4) + t.l("M88,64Q74,62 67,82", "#fff", 2, 'opacity=".8"'), { rim: 0 })
      + t.s("M99,72C102,56 110,44 122,38C144,44 154,74 146,102C144,112 140,118 134,120C138,104 135,92 128,84C120,76 109,73 99,72Z", H.b, t.p("M118,36C126,56 130,70 132,82L140,122L160,100L150,40Z", t.h(H.s)) + t.l("M102,68C111,56 123,56 132,70C139,82 141,98 138,112M105,60C115,48 128,50 138,64M119,74C129,78 134,90 134,104", H.d, 1.4), { top: 2 });
    return collar + at(m.tilt * 0.8, m.dy, back) + neck + body + at(m.tilt * 0.8, m.dy, head + f + circ + t.p("M76,38H122L99,76Z", H.d) + front + stone) + gem(t, 100, 180, 4.5, ["#c5a0ff", "#54308f"]);
  },


  aldric(t, m, mood) {
    const k = SKIN.ruddy, H = { l: "#e08142", b: "#97411e", s: "#5e2311", d: "#2c0e07" };
    const paul = (c1, c2, hi) => t.s("M-4,206C-4,160 6,124 38,120C64,118 80,140 82,170L78,206Z", c1, t.p("M0,206C2,172 16,150 42,146C62,146 74,156 82,172L78,206Z", c2) + t.l("M0,172C10,152 26,143 46,144Q66,146 80,160M2,196C12,174 30,166 50,168Q68,170 80,182", INK, 2.2) + t.l("M4,168C14,149 30,141 48,141.5Q66,143 77,154M10,190C18,174 34,164 52,165Q68,167 78,178", hi, 1.6, 'opacity=".75"') + t.l("M14,142Q24,127 40,126", hi, 3.6, 'opacity=".9"') + rivets(t, [[24, 155], [42, 151], [60, 153], [30, 178], [48, 174]], BRASS), { rim: 0, top: 0 });
    const body = t.p("M40,206L60,140H140L160,206Z", "#3a1f16");
    const face = t.s("M62,70H138V112C138,136 124,150 100,152C76,150 62,136 62,112Z", k.b, t.p("M112,70L116,96L126,112L118,140L140,150V66Z", t.h(k.s)) + t.p("M66,106Q78,104 88,113Q82,122 70,120Z", "#d4825c") + t.p("M60,68H140V87Q100,79 60,87Z", k.d, 'opacity=".75"'));
    const f = features(t, k, { ex: [82, 118], y: 100, eye: { w: 9, h: 4.8, half: 0.88, iris: ["#9fb7b2", "#3b4a4c"] },
      brow: { col: H.b, col2: H.s, th: 7.5, arch: 1.5, up: 9.5, drop: 0 }, nose: { x: 100, tx: 100, b: 120, w: 9.5 } }, m, mood);
    const scar = t.l("M70,80L77,90M75,99L81,113", "#ffd0b0", 2.8) + t.l("M71.6,80L78.6,90M76.6,99L82.6,113", "#7c2f20", 1.2);
    const beard = t.s("M61,96C52,106 40,126 42,146C44,164 56,170 60,184C66,180 72,182 78,192C84,190 90,194 100,204C110,194 116,190 122,192C128,182 134,180 140,184C144,170 156,164 158,146C160,126 148,106 139,96C138,112 134,122 124,126C114,123 108,122 100,127C92,122 86,123 76,126C66,122 62,112 61,96Z", H.b,
      t.p("M139,94C138,112 134,122 124,126Q124,150 130,160Q120,180 104,204L166,190V94Z", t.h(H.s, 0.4)) + t.p("M60,102C50,116 44,132 48,150Q56,138 70,128Q62,118 60,102Z", H.l)
      + t.l("M68,132C54,142 54,158 64,176M83,146C74,160 74,174 80,188M100,154C98,172 98,186 100,200M117,146C126,160 126,174 120,188M132,132C146,142 146,158 136,176", H.d, 1.9) + t.l("M75,136C64,148 62,160 70,176M91,152C86,166 86,178 90,190M56,130C50,140 50,148 54,158M108,152C112,166 112,176 109,190", H.l, 1.8, 'opacity=".75"'), { rim: 6 });
    const tash = t.s("M100,124C92,118 78,120 70,130C64,138 58,139 53,136C57,149 74,151 86,143C92,139 97,136 100,133C103,136 108,139 114,143C126,151 143,149 147,136C142,139 136,138 130,130C122,120 108,118 100,124Z", H.b, t.p("M100,124C108,118 122,120 130,130Q138,140 147,136L142,152H100Z", H.s) + t.l("M96,128Q82,126 73,137M96,133Q82,138 70,143", H.l, 1.7) + t.l("M104,128Q118,126 127,137", H.d, 1.3), { w: 1.7, rim: 0 });
    const gape = mood === "calm" ? "" : mouth(t, 100, 141, { ...MOUTH[mood], bare: 1, ...{ smug: { w: 15, rc: -6, lc: 0, T: 3, B: 9, teeth: 1 }, hurt: { w: 15, T: -3, B: 11 }, angry: { w: 17, T: -5, B: 12, lc: 3, rc: 3 }, out: { w: 11, B: 8 } }[mood] });
    const helm = t.s("M53,134C47,112 45,96 46,84C48,46 70,24 100,24C130,24 152,46 154,84C155,96 153,112 147,134L131,121C134,108 134,96 132,86Q100,76 68,86C66,96 66,108 69,121Z", COPPER.b,
      t.p("M104,22C124,34 132,58 130,80L138,88L132,121L147,136L160,82L130,16Z", t.h(COPPER.d)) + t.p("M55,78C55,54 70,38 88,32C76,44 72,60 72,76Z", COPPER.l) + t.p("M53,96L65,94Q63,110 67,119L56,128Q49,110 53,96Z", "#d99364")
      + t.p("M42,74Q100,54 158,74L157,92Q100,72 43,92Z", BRASS.b, `stroke="${INK}" stroke-width="1.8"`) + t.l("M47,78Q74,66 104,65", BRASS.l, 2.2) + t.p("M116,66Q138,69 158,76V91Q138,83 116,78Z", BRASS.d, 'opacity=".75"')
      + rivets(t, [[56, 80], [76, 74.5], [124, 74.5], [144, 80], [58, 108], [142, 108]], BRASS), { rim: 6 });
    const ridge = t.s("M94,20Q100,12 106,20L108,66L105,87Q100,93 95,87L92,66Z", BRASS.b, t.p("M100,8L110,14V94H100Z", BRASS.d), { w: 1.8, rim: 0 });
    return body + paul(COPPER.b, "#8a4722", COPPER.l) + mir(paul("#8a4722", t.h(COPPER.d), "#c77b48")) + at(m.tilt * 0.8, m.dy, face + f + scar + beard + gape + tash + helm + ridge);
  },


  osric(t, m, mood) {
    const k = SKIN.pink, V = { l: "#74c892", b: "#2f7a4d", s: "#1a4d31", d: "#0b2718" };
    const body = t.s("M4,206C10,166 40,152 68,146H132C160,152 190,166 196,206Z", V.s, t.p("M4,206C10,166 40,152 68,146Q60,176 66,206Z", V.b) + t.l("M36,164Q32,186 34,206M160,162Q168,184 166,206", V.d, 2));
    const fur = t.s("M56,144Q42,150 40,164Q32,178 42,192L66,206H134L158,192Q168,178 160,164Q158,150 144,144Q100,184 56,144Z", "#80573a", t.p("M100,166Q130,166 144,144L176,170L134,206H100Z", t.h("#4d301c")) + t.l("M54,152l-6,9M62,160l-6,10M72,167l-5,10M50,172l-4,10M62,182l-4,9M84,172l-3,9M116,172l3,9M128,167l5,10M138,160l6,10M147,152l6,8M138,182l4,9M151,172l4,10", "#d0a273", 1.9, 'opacity=".75"'));
    const bead = Array.from({ length: 11 }, (_, i) => { const a = Math.PI * (0.04 + i * 0.092); return [100 - Math.cos(a) * 44, 150 + Math.sin(a) * 30]; });
    const ch = t.dots(bead, 4.7, BRASS.k) + t.dots(bead.map(([x, y]) => [x, y - 0.4]), 3.6, "#b08a3e") + t.dots(bead.slice(0, 8).map(([x, y]) => [x - 1, y - 1.5]), 1.3, BRASS.l);
    const head = t.s("M53,90C53,64 74,52 100,52C126,52 147,64 147,90C152,108 153,126 143,138C132,152 116,158 100,158C84,158 68,152 57,138C47,126 48,108 53,90Z", k.b,
      t.p("M122,58C130,88 130,108 124,126C118,142 108,150 92,160H158V58Z", t.h(k.s)) + t.p("M53,116Q64,107 78,115Q82,126 72,134Q58,132 53,116Z", "#e08a6c", 'opacity=".6"') + t.p("M124,118Q136,110 148,116Q144,132 132,132Z", "#a9553f", 'opacity=".55"')
      + t.p("M58,108Q68,103 80,109Q70,110 62,116Z", k.l, 'opacity=".8"') + t.p("M70,64Q86,56 104,60Q92,72 74,80Z", k.l, 'opacity=".45"')
      + t.p("M66,144Q82,156 100,155Q118,156 134,144Q124,160 100,161Q76,160 66,144Z", k.s) + t.l("M65,142Q82,156 100,155Q118,156 135,142", k.d, 1.7, 'opacity=".75"') + t.l("M86,143Q100,150 114,143", k.d, 1.2, 'opacity=".5"')
      + t.l("M76,109Q83,113 91,109M109,109Q117,113 125,109M68,101L73,100.5M68,105L74,103M132,101L127,100.5M132,105L126,103", k.d, 1.1, 'opacity=".6"') + t.l("M60,130Q58,138 64,144M140,130Q142,138 136,144", k.d, 1.2, 'opacity=".5"'), { rim: 6 });
    const ear = t.s("M55,98Q45,92 44,103Q45,118 55,119Z", k.b, t.l("M52,102Q47,104 51,113", k.d, 1.3), { rim: 0 }) + t.s("M145,98Q155,92 156,103Q155,118 145,119Z", k.s, "", { top: 0 });
    const f = features(t, k, { ex: [83.5, 117], y: 100, eye: { w: 8, h: 4.6, half: 0.66, slant: -0.6, iris: ["#b5c86f", "#46552a"] },
      brow: { col: "#7a4a2c", col2: "#54301d", th: 4, arch: 5.5, up: 12, drop: 1.5 }, nose: { x: 100, tx: 100, b: 122, w: 10.5 },
      mouth: { x: 100, y: 134, w: 15 }, lips: ["#963f38", "#c4705f"], mouths: { calm: { lc: -1, rc: -5, T: 3.4, ul: 2.4 }, smug: { w: 17, lc: -1, rc: -9, T: 4.5, ul: 2.4 }, angry: { w: 13 }, hurt: { w: 13 } } }, m, mood)
      + (mood === "calm" || mood === "smug" ? t.l("M82,126Q77,130 80,137M119,121Q124,124 122,132", k.d, 1.4, 'opacity=".75"') : "");
    const hair = t.p("M51,104Q46,78 57,66L70,72Q60,82 60,94Q60,102 57,108ZM149,104Q154,78 143,66L130,72Q140,82 140,94Q140,102 143,108Z", "#6d4a33", `stroke="${INK}" stroke-width="1.5"`) + t.l("M55,82Q53,92 55,102M59,78Q56,86 57,96M145,82Q147,92 145,102", "#c9b7a0", 1.4, 'opacity=".8"');
    const plume = t.s("M140,66C150,72 164,70 170,62Q180,62 181,53Q190,50 188,41Q196,35 191,26Q194,15 184,10Q178,0 166,3Q152,-1 144,8Q134,14 137,25Q144,17 152,21Q158,28 152,38Q146,48 134,54Z", "#f2e6cb", t.p("M141,66C164,56 178,38 172,14Q176,8 182,6L200,20L190,60L160,76Z", "#b79a6c") + t.l("M142,60C162,48 172,30 162,14Q158,8 150,10", "#6a4d28", 1.7) + t.l("M156,49L168,54M163,40L178,43M167,30L183,30M167,20L186,16M162,13L168,3M155,48L152,40M163,34L155,30", "#8d7048", 1.1), { top: 0, rim: 0, w: 2.2 });
    const cap = t.s("M44,80C28,72 24,50 42,36C60,18 102,12 132,22C162,32 172,56 156,78Q100,54 44,80Z", V.b, t.p("M112,16C132,38 138,52 134,68L160,86L182,44L140,12Z", t.h(V.s)) + t.p("M38,60C42,40 68,28 96,24C74,36 62,50 56,66Z", V.l) + t.l("M98,24C84,38 76,50 76,64M118,21C116,36 114,48 116,62M140,32C142,42 140,56 136,66M60,38C48,48 46,60 50,70", V.d, 1.7) + t.l("M106,26Q104,44 106,58", V.l, 1.6, 'opacity=".6"'), { rim: 7 });
    const band = t.s("M44,84Q44,73 50,72Q100,48 150,72Q156,73 156,84Q100,62 44,84Z", BRASS.b, t.l("M49,77Q76,63 100,62", BRASS.l, 2) + t.p("M112,58Q140,64 160,76V88Q136,73 112,67Z", BRASS.d), { w: 1.8, rim: 0, top: 0 });
    // a ringed hand resting on the chain
    const fin = (x, y, a, L, g) => `<g transform="rotate(${a} ${x} ${y})">` + t.l(`M${x},${y}h${L}`, INK, 15) + t.l(`M${x},${y}h${L}`, k.s, 11.4) + t.l(`M${x},${y - 1.6}h${L}`, k.b, 8) + t.l(`M${x - 1},${y - 3.6}h6m14,0h${L - 20}`, k.l, 1.8) + (g ? t.p(`M${x + 9},${y - 7}h5v14h-5Z`, BRASS.b, `stroke="${INK}" stroke-width="1"`) + gem(t, x + 11.5, y - 1, 3.4, g) : "") + `</g>`;
    const hand = fin(108, 192, 14, 40) + fin(103, 181, 16, 46, ["#ffb0a0", "#b3241d"]) + fin(106, 169, 20, 44, ["#9dffc4", "#137a48"]);
    return body + fur + ch + at(m.tilt * 0.55, m.dy, `<g transform="translate(-7 1)">${plume}</g>` + ear + head + hair + f + cap + band + gem(t, 141, 69, 5, ["#ffb0a0", "#b3241d"])) + hand;
  },


  elspeth(t, m, mood) {
    const k = SKIN.dark, E = { l: "#b094dd", b: "#624695", s: "#3a2560", d: "#1b1033" };
    const paul = (a, b, tp) => t.s("M-4,206C-4,160 14,138 42,136C64,136 78,152 80,206Z", a, t.p("M-2,206C6,172 26,160 48,162Q68,164 80,178V206Z", b) + t.l("M0,178C14,160 34,154 52,157Q70,160 80,171M8,204C18,184 36,178 54,181Q70,184 78,192", INK, 2) + t.l("M3,175C16,157 34,151 52,154.5Q68,157 76,165", tp, 1.6, 'opacity=".8"') + t.l("M14,156Q26,142 42,141", tp, 3.4, 'opacity=".9"') + rivets(t, [[24, 170], [44, 164], [62, 168]], BRASS), { rim: 0, top: 0 });
    const neck = t.s("M78,116H122V166H78Z", k.b, t.p("M76,128Q100,164 126,126V172H100Q88,150 76,146Z", t.h(k.s, 0.4)) + t.l("M87,148L94,166", k.d, 1.3), { top: 0, rim: 3 });
    const gorget = t.s("M66,150Q70,141 77,143Q100,166 124,143Q131,141 135,150Q140,170 164,182L148,208H54L36,182Q62,170 66,150Z", E.b, t.p("M100,158Q120,158 130,140L144,148L170,182L148,210H100Z", t.h(E.s)) + t.p("M68,150Q76,168 100,172V178Q74,184 50,184Q70,172 68,150Z", E.l, 'opacity=".6"')
      + t.l("M58,175Q100,202 143,175", INK, 2) + t.l("M58,172.5Q100,199 143,172.5", BRASS.b, 1.8) + t.l("M67,150Q71,143 77,145Q100,168 124,145Q130,143 134,150", BRASS.b, 3.6) + t.l("M69,148Q73,144 77,146Q88,157 98,160", BRASS.l, 1.4) + rivets(t, [[62, 183], [80, 193], [120, 193], [139, 183]], BRASS)
      + t.p("M93,179V172h4v3h2v-3h3v3h2v-3h4v7l-2,2v8h-11v-8Z", BRASS.b, `stroke="${INK}" stroke-width="1.2"`), { rim: 5, top: 0 });
    const ears = t.s("M62,88Q52,82 52,94Q54,110 63,110Z", k.b, t.l("M59,92Q55,95 59,104", k.d, 1.3), { rim: 0 }) + t.s("M138,88Q148,82 148,94Q146,110 137,110Z", k.s, "", { top: 0 }) + t.e(57, 111, 2.4, 2.4, BRASS.d) + t.e(56.6, 110.4, 1.8, 1.8, BRASS.l);
    const head = t.s("M60,80C59,48 76,30 100,30C124,30 141,48 140,80C141,98 139,110 133,120C126,136 112,147 100,147C88,147 74,136 67,120C61,110 59,98 60,80Z", k.b,
      t.p("M120,40C127,76 126,96 119,112C116,128 108,140 96,149L148,150V40Z", t.h(k.s, 0.4)) + t.p("M63,96Q76,100 90,103Q82,112 70,108Z", k.l, 'opacity=".75"') + t.p("M64,108Q76,111 84,124L80,136Q66,122 64,108Z", k.s, 'opacity=".5"')
      + t.p("M78,62Q90,55 106,57Q100,70 86,74Q76,70 78,62Z", k.l, 'opacity=".5"') + t.p("M91,141Q98,137 105,141Q100,145 91,141Z", k.l, 'opacity=".55"') + t.l("M72,84L77,79", "#d8a27c", 1.4), { rim: 6 });
    const hair = t.s("M58,94C53,48 72,24 100,24C128,24 147,48 142,94L137,90Q138,74 131,65Q116,56 100,56Q84,56 69,65Q62,74 63,90Z", "#221614", t.p("M62,68C64,44 82,31 102,30C88,37 80,46 76,60Z", "#5c423a") + t.p("M58,94L63,92Q62,74 69,64L66,58Q56,74 58,94ZM142,94L137,92Q138,74 131,64L134,58Q144,74 142,94Z", "#4a3028", 'opacity=".8"')
      + t.l("M70,56l2,-5M76,49l2,-5M84,44l2,-5M93,41l1,-5M79,58l1,-5M87,52l1,-5M96,50l0,-5M104,41l0,-5M106,51l0,-5M114,45l-1,-5M116,54l-1,-5M124,55l-2,-5M125,47l-2,-5", "#94736a", 1.3, 'opacity=".65"'), { rim: 6, top: 2 });
    const f = features(t, k, { ex: [82, 118], y: 95, eye: { w: 10, h: 6, half: 0.9, slant: 1.8, lash: 1, iris: ["#a8743f", "#3c1e0f"], white: "#f0e6d6" },
      brow: { col: "#170c0a", th: 4.4, arch: 5, up: 13, drop: 0 }, nose: { x: 100, tx: 100, b: 117, w: 8.2 },
      mouth: { x: 100, y: 129, w: 12.5, ul: 4.4, ll: 6 }, lips: ["#5a2520", "#a35a4b"], mouths: { calm: { T: 1.2 }, angry: { T: -2, B: -2, lc: 3, rc: 3 } } }, m, mood);
    return paul("#aca8ab", "#6d6a70", "#fff") + mir(paul("#6d6a70", t.h("#444149"), "#b9a6dd")) + neck + at(m.tilt * 0.7, m.dy, ears + head + hair + f) + gorget;
  },


  garrick(t, m, mood) {
    const k = SKIN.fair, H = { l: "#fff0ae", b: "#dcaa45", s: "#99671f", d: "#50300d" };
    const body = t.s("M12,206C18,172 48,162 78,154H122C152,162 182,172 188,206Z", "#77401f", t.p("M100,154H122C152,162 182,172 188,206H100Z", t.h("#44210f")) + t.l("M46,166L60,206M154,166L140,206", "#2c1208", 1.8) + rivets(t, [[36, 182], [164, 182], [44, 196], [156, 196]], BRASS));
    const scarf = t.s("M70,148Q100,168 130,146Q142,158 138,172Q100,194 64,174Q58,158 70,148Z", "#b23a22", t.p("M104,164Q124,160 132,146L146,158L138,182L104,190Z", t.h("#6d1b10")) + t.l("M70,162Q90,176 112,174M72,154Q86,166 100,167", "#f08a5e", 1.7, 'opacity=".75"') + t.l("M76,174Q100,182 128,168", "#4a100a", 1.4), { rim: 4 });
    const neck = t.p("M84,130H117L120,166H82Z", k.s);
    const locks = "M70,70C58,82 54,98 60,110C55,114 54,122 56,128C60,124 63,126 66,134C70,130 72,122 74,116L78,72Z";
    const back = t.s(locks, H.b, t.l("M68,84Q60,100 65,122M73,86Q67,102 71,116", H.d, 1.3) + t.l("M64,88Q58,100 62,110", H.l, 1.8), { rim: 0 }) + mir(t.s(locks, H.s, t.l("M68,84Q60,100 65,122M73,86Q67,102 71,116", H.d, 1.3), { top: 0, rim: 0 }));
    const head = t.s("M68,72H133C136,92 135,112 128,130C122,146 112,156 101,156C90,156 80,146 74,130C66,112 66,92 68,72Z", k.b,
      t.p("M118,66C122,90 122,108 115,124C112,140 106,150 98,157H140V66Z", t.h(k.s)) + t.p("M70,104Q80,108 88,122L82,138Q72,122 70,104Z", k.s, 'opacity=".6"') + t.p("M70,98Q80,102 91,104Q82,110 74,107Z", k.l, 'opacity=".75"') + t.p("M66,64H138V74Q100,62 66,78Z", k.d, 'opacity=".55"')
      + t.p("M92,150Q100,145 108,150Q102,155 92,150Z", k.l, 'opacity=".6"') + t.l("M86,142l1,3M91,146l1,2M111,146l1,-2M116,141l1,-3M82,136l1,2", H.s, 1.1, 'opacity=".7"'), { rim: 6 });
    const f = features(t, k, { ex: [84, 117], y: 95, eye: { w: 8.6, h: 5, half: 0.9, slant: 0.8, iris: ["#8fd0e0", "#2f6277"] },
      brow: { col: "#c08c30", col2: H.s, th: 4.6, arch: 4, up: 11, drop: 1 }, nose: { x: 99, tx: 103, b: 120, w: 8, hook: -4.5 },
      mouth: { x: 101, y: 137, w: 13, bare: 1 }, mouths: { calm: { w: 14, lc: -2, rc: -5, T: 1, B: 7, teeth: 1 }, smug: { w: 16, lc: -3, rc: -8, T: 1, B: 12, teeth: 1 }, hurt: { w: 13, T: -2, B: 9 }, angry: { w: 14, B: 10, T: -3 }, out: { B: 7 } } }, m, mood)
      + t.l("M93,101L101,98.5M95,104.5L102,103", "#8a3a25", 1.4);
    // the helm is pushed back off the brow, its visor up
    const helm = t.s("M58,62C54,26 76,4 108,5C142,6 160,34 148,68Q104,40 58,62Z", COPPER.b, t.p("M116,6C136,22 140,44 136,60L156,76L170,34L134,2Z", t.h(COPPER.d)) + t.p("M62,42C66,26 78,18 94,13C82,24 76,34 74,44Z", COPPER.l) + t.l("M104,8Q110,16 110,30", COPPER.k, 2.4) + t.l("M101,9Q106,18 106,30", COPPER.l, 1.8), { rim: 7 });
    const visor = t.s("M47,70C46,54 52,42 64,34L102,12L140,35C152,43 158,56 157,72C158,80 152,81 148,76C136,64 120,59 102,59C82,59 66,63 55,74C50,79 46,77 47,70Z", COPPER.b, t.p("M102,12L140,35C154,43 162,56 160,84L146,78Q128,61 102,59Z", t.h("#8a4722")) + t.l("M52,66C52,52 58,44 68,38L101,18", "#ffd9b2", 2.4) + t.l("M54,74Q70,54 102,53Q134,54 150,75", COPPER.k, 1.4)
      + t.p("M62,50Q78,36 97,31L96,38Q80,42 66,55ZM142,52Q126,37 107,31L108,38Q124,43 138,57Z", "#160806") + t.l("M102,14V52M76,50l1,3M84,47l1,3M120,47l-1,3M128,50l-1,3", COPPER.k, 1.5) + rivets(t, [[55, 69], [148, 71]], BRASS), { rim: 5 });
    const fringe = t.p("M72,84Q70,68 84,60Q82,70 92,60Q94,74 104,59Q106,70 118,60Q116,70 130,68Q136,74 133,86Q128,74 119,73Q110,76 105,70Q97,79 90,71Q80,74 72,84Z", H.b, `stroke="${INK}" stroke-width="1.6"`) + t.l("M77,74Q80,67 86,65M96,70Q98,65 102,63M109,70Q112,65 116,64", H.l, 1.6);
    const tash = t.s("M102,123C94,119 86,121 80,127C72,135 62,134 54,120C48,133 58,147 72,145C84,144 94,137 102,131C110,137 120,144 132,145C146,147 156,133 150,120C142,134 132,135 124,127C118,121 110,119 102,123Z", H.b, t.p("M102,123C110,119 118,121 124,127Q138,140 152,118V150H102Z", H.s) + t.l("M98,126Q88,125 80,133Q68,142 57,131", H.l, 2.2) + t.l("M106,127Q116,126 124,134Q134,141 144,135", H.b, 1.6) + t.l("M97,131Q86,139 74,142", H.d, 1.1), { w: 1.8, rim: 5 });
    return body + neck + scarf + at(m.tilt, m.dy, back + helm + head + f + fringe + tash + visor);
  },


  isolde(t, m, mood) {
    const k = SKIN.rose, H = { l: "#ffa765", b: "#b54c20", b2: "#953a17", s: "#6e2410", d: "#320d06" }, G = { l: "#7ccf98", b: "#2c7a4e", s: "#17492d", d: "#092314" };
    const neck = t.s("M86,126H115L117,154Q136,162 156,168L140,196H60L44,168Q64,162 84,154Z", k.b, t.p("M84,130Q100,158 118,128L118,154Q134,160 160,170L140,196H112Q108,172 84,148Z", t.h(k.s, 0.18)) + t.l("M66,170Q82,167 94,176M136,170Q120,167 108,176", k.d, 1.3, 'opacity=".6"'), { rim: 4, top: 2 });
    const neckline = "M50,150Q54,168 66,176Q84,186 100,197Q116,186 134,176Q146,168 150,150";
    const gown = t.s(`M2,206C8,172 26,156 ${neckline.slice(1)}C174,156 192,172 198,206Z`, G.b, t.p("M100,197Q116,186 134,176Q146,168 150,150C174,156 192,172 198,206H100Z", t.h(G.s)) + t.p("M10,190Q20,166 46,156Q50,170 58,178Q36,176 12,200Z", G.l, 'opacity=".65"') + t.l(neckline, INK, 9) + t.l(neckline, BRASS.b, 6.4) + t.l("M51.5,152Q56,167 67.5,174Q84,184 100,194", BRASS.l, 1.5) + t.l(neckline, BRASS.k, 1.5, 'stroke-dasharray="1.5 4"') + t.l("M34,166Q34,186 40,206M166,166Q166,186 160,206", G.d, 1.8), { rim: 5 });
    const pts = (cx, cy, r, a0, a1, n, ry = r) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + Math.cos(a) * r, cy + Math.sin(a) * ry]; });
    const bun = t.e(53, 104, 19, 21, H.d) + plait(t, pts(53, 104, 13.5, -90, 270, 9, 15.5), 6, H) + t.e(53, 104, 7.5, 9, H.b, `stroke="${INK}" stroke-width="1.3"`) + t.l("M48,106Q46,97 53,97Q60,98 58,105Q56,110 52,107", H.d, 1.4) + t.l("M49,99Q51,96 54,97", H.l, 1.6);
    const back = t.s("M58,100C50,58 70,34 100,34C130,34 150,58 142,100L134,112H66Z", H.s, "", { top: 0 });
    const head = t.s("M66,86C66,62 80,52 100,52C120,52 134,62 134,86C135,104 131,118 122,130C114,141 107,147 100,147C93,147 86,141 78,130C69,118 65,104 66,86Z", k.b,
      t.p("M118,56C124,86 122,102 115,118C111,130 106,140 98,148H142V56Z", t.h(k.s, 0.18)) + t.p("M69,108Q79,104 88,111Q84,120 76,119Z", "#e88e70", 'opacity=".6"') + t.p("M114,111Q123,105 131,109Q127,119 120,119Z", "#b5583f", 'opacity=".5"') + t.p("M70,101Q80,105 90,105Q82,110 74,108Z", k.l, 'opacity=".7"') + t.p("M66,90Q72,80 86,74L100,62L114,74Q128,80 134,90V56H66Z", k.s, 'opacity=".7"')
      + t.dots([[78, 113], [83, 115], [81, 110], [88, 113], [111, 114]], 0.8, "#b5673f"), { rim: 5 });
    const f = features(t, k, { ex: [83.5, 116], y: 98, eye: { w: 9.2, h: 5.8, half: 0.8, slant: 1.8, lash: 1, iris: ["#8fd08a", "#2f6b3c"] },
      brow: { col: "#7b2f14", th: 3, arch: 5.5, up: 12, drop: 0 }, nose: { x: 100, tx: 99.5, b: 118, w: 6 },
      mouth: { x: 99.5, y: 130, w: 10.5, ul: 3.4, ll: 5 }, lips: ["#a5392f", "#d56b57"], mouths: { calm: { rc: -1.5, lc: -0.5, T: 1.8 }, angry: { w: 10, T: -1.8, B: -1.8, lc: 2.5, rc: 2.5 }, hurt: { w: 10, B: 5 } } }, m, mood);
    const side = "M100,54C88,40 66,50 60,72C56,86 57,100 60,112C64,98 68,88 78,82C90,76 97,68 100,54Z";
    const front = t.s(side, H.b, t.p("M94,50C78,48 66,62 63,84Q58,76 64,62C72,48 88,44 94,50Z", H.l) + t.l("M99,56C92,66 76,70 67,86M97,52C86,58 72,64 64,84", H.d, 1.3) + t.l("M98,60C92,70 80,74 72,83", H.l, 1.4), { rim: 0 })
      + mir(t.s(side, H.s, t.p("M99,56C92,66 76,70 67,86L64,84C72,64 86,58 97,52Z", H.b) + t.l("M99,56C92,66 76,70 67,86M97,52C86,58 72,64 64,84", H.d, 1.3), { rim: 0, top: 0 }));
    const crown = plait(t, pts(100, 74, 42, 192, 348, 11, 40), 8.5, H);
    // the counting lens, over her left eye, with its chain
    const chain = "M130,103Q148,128 142,146Q138,162 150,178";
    const lens = t.e(116, 98, 15, 15, "#bdf5d8", 'opacity=".2"') + t.p("M106,90Q112,84 120,85L108,104Q104,97 106,90Z", "#fff", 'opacity=".4"') + `<circle cx="116" cy="98" r="15" fill="none" stroke="${INK}" stroke-width="5.4"/><circle cx="116" cy="98" r="15" fill="none" stroke="${BRASS.b}" stroke-width="3.2"/>` + t.l("M103,91A15,15 0 0 1 121,84", BRASS.l, 1.7) + t.l(chain, INK, 3.2) + t.l(chain, "#e2bd66", 1.7, 'stroke-dasharray="3 1.6"');
    return at(m.tilt * 0.8, m.dy, back) + neck + gown + gem(t, 100, 192, 4.6, ["#9dffc4", "#137a48"]) + at(m.tilt * 0.8, m.dy, twin(t, bun) + head + f + front + crown + lens);
  },


  corvane(t, m, mood) {
    const I = { l: "#b9b3ac", b: "#57534f", s: "#312e2d", d: "#171514" };
    const cloak = t.s("M-2,206L10,172L2,162L20,158L16,146L36,150L40,134L58,142H142L158,130L164,148L182,142L180,158L198,162L190,172L202,206Z", t.h(COPPER.d), t.p("M-2,206L10,172L2,162L20,158L16,146L36,150L40,134L58,142L80,206Z", COPPER.b) + t.p("M14,162L42,142L50,160L30,206H16L24,176Z", COPPER.l, 'opacity=".55"') + t.l("M44,146L58,206M24,164L30,206M156,146L142,206M176,162L170,206", COPPER.k, 2.4), { rim: 6 });
    const spike = (x, y, tx, ty, w) => { const dx = tx - x, dy = ty - y, L = Math.hypot(dx, dy), nx = -dy / L * w, ny = dx / L * w; return t.p(`M${x + nx},${y + ny}L${tx},${ty}L${x - nx},${y - ny}Z`, I.s, `stroke="${INK}" stroke-width="2"`) + t.p(`M${x - nx * 0.8},${y - ny * 0.8}L${tx},${ty}L${x},${y}Z`, tx < 101 ? I.l : "#8d5a3a"); };
    const lit = mood !== "out", hot = mood === "angry";
    const spikes = spike(62, 60, 30, 26, 7) + spike(138, 60, 170, 26, 7) + spike(78, 42, 62, 6, 7) + spike(122, 42, 138, 6, 7) + spike(52, 92, 18, 78, 6.5) + spike(148, 92, 182, 78, 6.5) + spike(100, 36, 100, -4, 8);
    const helm = t.s("M50,98C46,56 68,28 100,28C132,28 154,56 150,98L144,144L118,176L100,184L82,176L56,144Z", I.b,
      t.p("M100,28C132,28 154,56 150,98L144,144L118,176L100,184Z", t.h(I.s, 0.6)) + t.p("M56,90C54,62 68,42 90,36C76,52 70,70 70,92Z", I.l, 'opacity=".75"') + t.p("M56,120L78,128L84,172L56,144Z", "#6d6863")
      + t.l("M88,140V166M80,136V158M112,140V166M120,136V158", INK, 3.4) + t.l("M54,112L82,122M146,112L118,122", INK, 1.6)
      + t.l("M64,56l7,-4M60,72l5,8M126,60l6,12M74,150l6,5", "#8a8580", 1.2), { rim: 7, top: 3.5 });
    const g = t.rad(100, 100, 46, [0, "#ffb04a", hot ? 0.75 : 0.45], [1, "#ff5a10", 0]);
    // the eyes sit in the sights; only they can change
    const slit = "M55,92L94,102L93,115L62,110Z", eyeL = { calm: "M66,100L88,105L87,110L70,107.5Z", smug: "M66,103L88,106.5L87,110L70,108Z", hurt: "M68,105L88,106.5L87,108L70,107Z", angry: "M60,96L91,104L89,112.5L66,108Z", out: "" }[mood];
    const eyeR = mood === "hurt" ? "M66,99L88,105L85,111L72,108Z" : eyeL;
    const one = (d) => d ? t.p(d, "#ff6a1a") + `<g transform="translate(23.5 32.5) scale(.7)">${t.p(d, "#ffd66a")}</g>` : "";
    const sights = t.p(slit, "#050303", `stroke="${I.l}" stroke-width="1.2"`) + one(eyeL) + mir(t.p(slit, "#050303", `stroke="#8d5a3a" stroke-width="1.2"`) + one(eyeR)) + (lit ? t.e(100, 104, 46, 24, g) : "");
    const nasal = t.s("M94,30H106L110,96L105,132L100,140L95,132L90,96Z", I.b, t.p("M100,28H112V140H100Z", I.s) + t.l("M96,34L93,96L97,130", I.l, 1.6), { w: 1.8, rim: 0, top: 0 });
    const band = t.s("M49,88Q100,64 151,88L150,98Q100,76 50,98Z", "#9a5a32", t.l("M52,90Q76,78 100,77", COPPER.l, 1.8) + t.p("M110,72L154,88V100Q130,86 110,84Z", COPPER.d), { w: 1.8, rim: 4, top: 0 }) + rivets(t, [[60, 88], [78, 82.5], [122, 82.5], [140, 88]], COPPER);
    const dent = mood === "hurt" || mood === "out" ? t.l("M124,40L116,54L126,62L118,76", INK, 2.6) + t.l("M126,41L118,54L128,62", "#d8a27c", 1.1) : "";
    return cloak + at(m.tilt, m.dy, spikes + helm + sights + band + nasal + dent);
  },

  thessaly(t, m, mood) {
    const k = SKIN.old, S = { l: "#c9c6c4", b: "#827e80", s: "#514d52", d: "#29262b" }, V = { l: "#a884dd", b: "#5c3d92", s: "#3a2463" };
    const robe = t.s("M6,206C14,174 40,160 62,150H138C160,160 186,174 194,206Z", S.b, t.p("M112,150H138C160,160 186,174 194,206H120Z", t.h(S.s)) + t.l("M36,170Q40,190 38,206M160,168Q160,190 164,206", S.d, 2));
    const hoodB = t.s("M100,8C92,10 70,22 58,46C46,70 44,104 42,132C41,156 28,180 14,212H186C172,180 159,156 158,132C156,104 154,70 142,46C130,22 108,10 100,8Z", S.b,
      t.p("M104,10C122,30 134,56 136,90C138,130 142,170 156,214H196L160,60L130,14Z", t.h(S.s, 0.4)) + t.p("M52,120C54,84 60,50 88,24C76,48 70,76 70,104Q64,150 42,200L24,200Q50,160 52,120Z", S.l, 'opacity=".75"') + t.l("M60,60Q52,110 46,150Q40,176 32,196M142,64Q150,110 154,150Q160,176 168,196", S.d, 1.6)
      , { rim: 8, top: 3 });
    const inner = t.p("M100,36C78,38 66,62 64,96C62,124 66,146 78,166H122C134,146 138,124 136,96C134,62 122,38 100,36Z", "#1b171d", `stroke="${INK}" stroke-width="1.5"`);
    const wimple = t.s("M100,46C82,46 70,64 69,96C68,124 74,150 88,172L100,178L112,172C126,150 132,124 131,96C130,64 118,46 100,46Z", "#efe8dc", t.p("M108,46C126,60 126,120 108,178H140V46Z", t.h("#a79ea3", 0.2)) + t.l("M76,150Q100,170 124,150M82,160Q100,174 118,160M80,60Q100,50 120,60", "#8d8489", 1.4), { rim: 4, top: 0 });
    const head = t.s("M75,92C75,72 84,62 100,62C116,62 125,72 125,92C126,108 123,122 116,132C110,141 105,145 100,145C95,145 90,141 84,132C77,122 74,108 75,92Z", k.b,
      t.p("M112,62C116,86 114,102 109,118Q105,134 98,146H130V62Z", t.h(k.s)) + t.p("M76,104Q84,108 89,120Q88,130 86,136Q76,122 76,104Z", k.s, 'opacity=".75"')
      + t.l("M84,74Q92,71 98,74M104,73Q110,71 116,75M86,79Q92,77 97,79.5M104,79Q110,77 114,80", k.d, 1, 'opacity=".55"') + t.l("M89,117Q84,122 84,130M111,117Q116,122 116,130M81,108Q85,112 91,109M109,109Q115,112 119,108M78,111L82,115M122,111L118,115M94,140L95,143M105,140L104,143", k.d, 1.1, 'opacity=".7"') + t.l("M90,127l1,-2.5M95,126.5l.3,-2.5M105,126.5l-.3,-2.5M110,127l-1,-2.5", k.d, 0.9, 'opacity=".7"'), { rim: 4, w: 1.6 });
    const f = features(t, k, { ex: [87.5, 112.5], y: 97, eye: { w: 7.4, h: 4.6, half: 0.72, slant: -1, iris: ["#ffffff", "#a9c3d6"], pupil: "#6f8ea6", white: "#e9e4dc" },
      brow: { col: "#d9d2cc", col2: "#aaa1a0", th: 2.6, arch: 3, up: 10, drop: 2.5 }, nose: { x: 100, tx: 99.5, b: 119, w: 5.8, hook: 1.5 },
      mouth: { x: 99.5, y: 130, w: 8.5, ul: 1.4, ll: 2.2 }, lips: ["#8a5a54", "#ab7d73"], mouths: { calm: { T: 1, lc: 0.8, rc: 0.8 }, smug: { rc: -3, T: 2 }, hurt: { B: 4.5, teeth: 0 }, angry: { T: -1.4, B: -1.4, lc: 2, rc: 2 } } }, m, mood);
    const st = "M84,160L64,206H88L100,184Z";
    const stole = t.s(st, V.b, t.l("M85,160L66,206M100,184L89,206", BRASS.b, 3) + t.p("M78,184l5,5l-3,8l-6,-6Z", BRASS.l), { rim: 0 }) + mir(t.s(st, V.s, t.l("M85,160L66,206M100,184L89,206", BRASS.d, 3) + t.p("M78,184l5,5l-3,8l-6,-6Z", BRASS.b), { rim: 0, top: 0 }));
    return robe + at(m.tilt * 0.7, m.dy * 0.8, hoodB + inner + wimple + head + f) + stole;
  },

  midas(t, m, mood) {
    const k = SKIN.gilt, V = { l: "#86dfaa", b: "#23784b", s: "#124a2c", d: "#07241a" }, A = "#ffd95c", A2 = "#d79d2f";
    const lap = "M82,142C60,132 38,138 26,160L10,206H72L100,206Z";
    const body = t.s("M4,206L30,166H170L196,206Z", V.s, "", { rim: 0, top: 0 });
    const neck = t.s("M84,130H117L122,206H80Z", k.b, t.p("M82,136Q100,162 120,132V206H102Q98,172 82,152Z", t.h(k.s)) + t.l("M90,150L98,190M113,150L105,190", k.d, 1.7) + t.p("M96,164Q101,158 105,166L101,174Z", k.l, 'opacity=".7"'), { rim: 4, top: 0 });
    const curl = "M40,166q7,-7 14,0q-7,7 -14,0M30,188q7,-7 14,0q-7,7 -14,0M56,186q7,-7 14,0q-7,7 -14,0";
    const robe = t.s(lap, V.b, t.p("M82,142C60,132 38,138 26,160L20,176C40,152 62,150 86,164Z", V.l, 'opacity=".75"') + t.l("M82,143C68,168 80,190 100,206", BRASS.b, 5.4) + t.l("M81,146C70,168 80,186 94,200", BRASS.l, 1.5) + t.l(curl, BRASS.b, 1.5, 'opacity=".85"'), { rim: 0 })
      + mir(t.s(lap, t.h(V.s), t.l("M82,143C68,168 80,190 100,206", BRASS.d, 5.4) + t.l(curl, BRASS.d, 1.5, 'opacity=".85"'), { top: 0, rim: 0 }));
    const lank = "M74,66C64,84 62,104 64,122L59,142L67,136L69,146L76,132L82,72Z";
    const hair = t.s(lank, "#7d7263", t.l("M72,84Q66,108 68,134M77,90Q72,112 73,126", "#2c241c", 1.3) + t.l("M69,86Q65,102 66,120", "#cfc3ad", 1.5), { rim: 0 }) + mir(t.s(lank, "#4d443a", t.l("M72,84Q66,108 68,134", "#241c15", 1.3), { top: 0, rim: 0 }));
    const head = t.s("M71,82C71,64 82,56 100,56C118,56 129,64 129,82C131,96 131,104 127,112C122,120 121,128 117,138C112,148 107,152 100,152C93,152 88,148 83,138C79,128 78,120 73,112C69,104 69,96 71,82Z", k.b,
      t.p("M114,58C118,84 118,100 111,114C112,132 106,144 98,153H136V58Z", t.h(k.s)) + t.p("M74,110Q84,113 90,126Q88,136 89,146Q80,136 74,110Z", k.d, 'opacity=".7"') + t.p("M127,110Q117,113 111,126L111,146Q122,132 127,110Z", k.d, 'opacity=".7"') + t.p("M68,62H132V70Q100,62 68,72Z", k.d, 'opacity=".5"')
      + t.p("M71,102Q82,103 91,108Q84,113 74,109Z", k.l)
      // gold leaf, laid on in torn flakes
      + t.p("M78,68L85,70L91,65L97,69L94,76L87,75L83,81L77,77ZM72,104L78,102L83,104L88,109L81,112L78,117L74,111ZM95,143L100,140L106,142L104,148L98,150ZM98,97L101,99L101,108L98,111L97,104Z", A) + t.p("M117,66L122,68L127,75L124,83L119,80L118,73ZM126,103L121,107L117,106L115,112L121,114L126,110Z", A2)
      + t.l("M86,80Q92,78 97,81M104,81Q110,78 115,80M86,107Q90,109 93,106M107,106Q111,109 116,107M90,121Q86,126 87,133M111,121Q115,126 114,133", k.d, 1.1, 'opacity=".7"')
      + t.dots([[90, 116], [106, 72], [87, 122], [108, 116], [80, 88], [113, 90], [104, 64]], 1.1, "#ffe795"), { rim: 5 });
    const f = features(t, k, { ex: [85.5, 115], y: 95, eye: { w: 8, h: 4.6, half: 0.68, slant: 0.2, iris: ["#fff08a", "#c08a18"], white: "#eadcae" },
      brow: { col: "#4a3a2a", col2: "#33261a", th: 4.4, arch: 3.4, up: 9.5, drop: 0 }, nose: { x: 100, tx: 100.5, b: 123, w: 7, hook: 2.6 },
      mouth: { x: 100, y: 134, w: 11, ul: 1.2, ll: 2.2 }, lips: ["#6d4526", "#9c7040"], mouths: { calm: { T: 1, rc: -1.5 }, smug: { w: 13, rc: -6, T: 3 }, angry: { T: -2, B: 3 } } }, m, mood);
    const goatee = t.s("M90,144Q95,147 100,142Q106,147 111,143C112,154 110,160 107,166L105,162L102,176L98,165L95,168C91,160 89,152 90,144Z", "#9a8d79", t.p("M103,140L114,142L108,170L101,176Q105,158 103,140Z", "#574c40") + t.l("M95,150Q95,158 97,162M100,148Q100,160 101,168M105,150Q106,156 104,161", "#3a3028", 1.1) + t.l("M92.5,149L94,159", "#e8dcc4", 1.4), { w: 1.6, rim: 0, top: 0 }) + t.p("M100,127Q92,126 85,133Q93,131 100,130.5Q108,131 116,133Q109,126 100,127Z", "#6a5d4c", `stroke="${INK}" stroke-width=".8"`);
    const die = t.id();
    t.defs += `<g id="${die}">${t.dots([[0, 0]], 16.8, INK) + t.dots([[0.7, 0.8]], 15.4, BRASS.d) + t.dots([[0, 0]], 15, "#efc25a") + t.dots([[0, 0]], 12, BRASS.d) + t.dots([[0, 0]], 10.6, "#dcaa42") + t.p("M-6.5,5.5V-4L-2.8,0L0,-6.5L2.8,0L6.5,-4V5.5Z", BRASS.d) + t.l("M-13.3,0A13.3,13.3 0 0 1 0,-13.3", "#fff3bf", 2)}</g>`;
    const coins = [[62, 46, 0.62, -26], [138, 46, 0.62, 26], [78, 32, 0.78, -14], [122, 32, 0.78, 14], [100, 24, 1, 0]].map(([x, y, z, a]) => `<use href="#${die}" transform="translate(${x} ${y}) rotate(${a}) scale(${z})"/>` + (x > 101 ? t.dots([[x, y]], 15 * z, "#5a3508", 'opacity=".28"') : "")).join("");
    const band = t.s("M66,58Q100,40 134,58L132,76Q100,60 68,76Z", BRASS.b, t.p("M108,46L138,56V80Q120,68 108,66Z", BRASS.d) + t.l("M69,60Q84,51 102,50", BRASS.l, 2.2) + t.l("M70,72Q100,57 130,72", BRASS.k, 1.3), { rim: 4, top: 0 }) + gem(t, 100, 57, 4.5, ["#9dffc4", "#137a48"]) + gem(t, 81, 61.5, 2.6, ["#ff9a8a", "#a1221d"]) + gem(t, 119, 61.5, 2.6, ["#ff9a8a", "#a1221d"]);
    return body + at(m.tilt * 0.7, m.dy, hair) + neck + robe + at(m.tilt * 0.7, m.dy, head + f + goatee + coins + band);
  },


  regent(t, m, mood) {
    const B = { l: "#5d5260", b: "#262029", s: "#141015" }, W = { l: "#ffffff", b: "#ece6df", s: "#b3a9ae", d: "#6d6068" };
    const robe = t.s("M4,206C12,178 40,162 66,152H134C160,162 188,178 196,206Z", B.b, t.p("M4,206C12,178 40,162 66,152L80,206Z", "#3a313d") + t.l("M66,154Q74,186 100,206Q126,186 134,154", BRASS.b, 4) + t.l("M66,156Q74,184 96,202", BRASS.l, 1.3) + t.l("M36,176Q42,190 40,206M164,176Q158,190 160,206", BRASS.b, 1.6) + t.l("M50,170Q58,188 58,206M150,170Q142,188 142,206", "#0a070b", 2));
    const hood = t.s("M100,34C66,34 50,60 48,96C47,126 50,146 58,166Q100,190 142,166C150,146 153,126 152,96C150,60 134,34 100,34Z", B.b, t.p("M56,120C52,80 64,50 92,42C74,60 68,90 70,130L66,164Q58,146 56,120Z", B.l, 'opacity=".8"') + t.l("M100,44C74,46 62,70 62,100C62,128 66,146 74,160Q100,176 126,160C134,146 138,128 138,100C138,70 126,46 100,44Z", BRASS.d, 2), { rim: 7 });
    const dark = t.e(100, 104, 34, 50, "#050305");
    const face = "M100,54C80,54 68,70 68,96C68,122 82,152 100,156C118,152 132,122 132,96C132,70 120,54 100,54Z";
    const ey = { calm: [0, 0, 1], smug: [0, 0, 0.72], hurt: [2, 0, 0.8], angry: [4, -4, 1], out: [0, 0, 0.8] }[mood];
    const slit = (h) => `M94,${102 + ey[0]}C88,${95 + ey[0] - (h > 0.9 ? 2 : 0)} 79,${95 + ey[1]} 74,${100 + ey[1]}C79,${100 + ey[1] + 7 * h} 89,${103 + ey[0] + 5 * h} 94,${102 + ey[0]}Z`;
    const glint = mood === "out" ? "" : t.e(85 + (mood === "smug" ? 1.5 : 0), 101 + ey[0] * 0.5, mood === "angry" ? 3.4 : 2.4, mood === "angry" ? 3 : 2.1, mood === "angry" ? "#ffb52e" : "#d99a36") + t.e(84.5, 100.4 + ey[0] * 0.5, 0.9, 0.9, "#fff3c4");
    const lip = { calm: [0, 0, 1], smug: [-1, -6, 3.5], hurt: [2, 2, -1.5], angry: [3.5, 3.5, -3], out: [0, 0, 1] }[mood];
    let brk = "";
    if (mood === "hurt") brk = t.l("M112,54L106,74L118,88L110,104L124,120", INK, 2.4) + t.l("M106,74L96,80M118,88L130,86M110,104L102,110", INK, 1.5);
    if (mood === "out") brk = t.p("M112,48L104,76L116,92L106,112L118,130L112,160H140V48Z", "#050305") + t.l("M112,50L104,76L116,92L106,112L118,130L112,156", "#fff", 1.6) + t.l("M104,76L92,84M106,112L94,116", INK, 1.6);
    const mask = t.s(face, W.b,
      t.p("M112,54C120,84 118,108 110,126C106,142 102,150 98,157H140V54Z", t.h(W.s, 0.16)) + t.p("M76,82C80,68 90,61 102,60C90,70 86,80 84,90Q78,92 74,98Q73,90 76,82Z", W.l) + t.p("M74,116Q84,116 90,124Q86,136 88,144Q76,130 74,116Z", W.s, 'opacity=".6"')
      + t.p("M103,100L107,122Q104,127 98,126L100,121Z", W.d, 'opacity=".75"') + t.l("M98.5,98L97,120", "#fff", 3)
      + t.l(`M74,${89 + ey[1]}Q84,${83 + ey[1]} 94,${92 + ey[0]}M126,${89 + ey[1] - (mood === "smug" ? 4 : 0)}Q116,${83 + ey[1] - (mood === "smug" ? 5 : 0)} 106,${92 + ey[0]}`, BRASS.b, 2.2) + t.l("M100,56V80M94,66Q100,72 106,66M80,112Q78,124 84,134M120,112Q122,124 116,134", BRASS.b, 1.5) + t.p("M100,76l3.5,5l-3.5,5l-3.5,-5Z", BRASS.b)
      + t.p(slit(ey[2]), "#080406") + glint + mir(t.p(slit(ey[2]), "#080406") + glint)
      + t.p(`M89,${138 + lip[0]}Q95,${133 + lip[2] * 0.4} 100,${135.5 + lip[2] * 0.5}Q105,${133 + lip[2] * 0.4} 111,${138 + lip[1]}Q100,${138 + lip[2] * 2} 89,${138 + lip[0]}Z`, "#6b1f22") + t.p(`M91,${138.4 + lip[0]}Q100,${139 + lip[2] * 2} 109,${138.4 + lip[1]}Q100,${147 + lip[2]} 91,${138.4 + lip[0]}Z`, "#97373a") + brk, { rim: mood === "out" ? 0 : 5, w: 2.2 });
    const cr = "M62,64L52,14L70,38L78,2L90,34L100,-6L110,34L122,2L130,38L148,14L138,64Q100,48 62,64ZM69,55Q100,42 131,55L138,32L128,47L121,18L110,46L100,10L90,46L79,18L72,47L62,32Z";
    const crown = t.p(cr, BRASS.b, `fill-rule="evenodd" stroke="${INK}" stroke-width="2"`) + t.l("M54,20L64,60M70,38L78,6M90,34L99,0", BRASS.l, 1.6) + t.l("M64,61Q100,45 136,61", BRASS.l, 1.6) + t.l("M122,6L129,42M147,20L137,58M101,0L109,38", BRASS.d, 1.8);
    return robe + at(m.tilt * 0.8, m.dy, hood + dark + mask + crown);
  },

  // anyone without a face of their own
  stranger(t, m, mood) {
    const k = SKIN.fair, C = { l: "#b3956c", b: "#655036", s: "#3a2a1a" };
    const robe = t.s("M8,206C16,172 44,158 66,148H134C156,158 184,172 192,206Z", C.b, t.p("M108,148H134C156,158 184,172 192,206H110Z", t.h(C.s)) + t.l("M66,152Q84,180 100,184Q116,180 134,152", C.s, 3));
    const hood = t.s("M104,12C74,14 50,44 46,88C44,122 46,148 56,172Q100,198 144,172C154,148 156,122 154,88C150,44 130,12 104,12Z", C.b, t.p("M106,12C126,38 134,70 132,110L140,178L172,150L152,26Z", t.h(C.s)) + t.p("M54,100C54,66 70,34 98,24C80,48 70,80 70,116L62,166Q52,136 54,100Z", C.l, 'opacity=".75"'), { rim: 7 });
    const head = t.s("M100,48C76,50 66,76 66,104C66,134 82,160 100,166C118,160 134,134 134,104C134,76 124,50 100,48Z", "#1a100b", t.p("M72,84H128C130,108 126,130 118,142Q110,152 100,152Q90,152 82,142C74,130 70,108 72,84Z", k.b) + t.p("M114,84H130V130L112,152H98Q112,130 114,84Z", t.h(k.s)), { rim: 0, top: 0 });
    const f = features(t, k, { ex: [84.5, 115.5], y: 104, eye: { w: 8.4, h: 5, half: 0.85, iris: ["#a88a60", "#4c3822"] }, brow: { col: "#4a3220", col2: "#33211a", th: 4, arch: 3.5, up: 10.5 }, nose: { x: 100, tx: 100, b: 123, w: 7 }, mouth: { x: 100, y: 134, w: 10.5, ul: 2, ll: 3.4 }, lips: ["#8a4a3c", "#b5735c"] }, m, mood);
    const shade = t.p("M100,48C76,50 66,76 66,104V114Q74,95 100,98Q126,95 134,114V104C134,76 124,50 100,48Z", "#120a07", 'opacity=".6"') + t.p("M100,48C77,50 67,74 66,101Q76,84 100,87Q124,84 134,101C133,74 123,50 100,48Z", "#120a07");
    return robe + at(m.tilt * 0.8, m.dy, hood + head + f + shade);
  },

};

/* ---- crests: beasts cut in cream and brass on dark enamel ---- */
const BONE = { l: "#fff6dc", b: "#ead7a9", m: "#cdae72", s: "#a47e42", d: "#6a4a20" };
const ENAMEL = {
  stag:  { hi: "#2f6e4b", mid: "#143f29", lo: "#05130c", rim: "#ffe3a0" },
  raven: { hi: "#5b3f8c", mid: "#2f1c52", lo: "#0d0619", rim: "#ffe3a0" },
  lion:  { hi: "#a3302a", mid: "#5f1614", lo: "#1d0505", rim: "#ffe3a0" },
  wolf:  { hi: "#3f638f", mid: "#1d3557", lo: "#070f1c", rim: "#ffe3a0" },
  boar:  { hi: "#a8592c", mid: "#612a10", lo: "#1f0a03", rim: "#ffe3a0" },
  swan:  { hi: "#2c7f86", mid: "#0f464d", lo: "#031416", rim: "#ffe3a0" },
};
/** a horn, tine or claw: a curve that tapers to a point */
const horn = (x, y, a, b, c, d, X, Y, w) => {
  const L = Math.hypot(a - x, b - y) || 1, nx = -(b - y) / L * w, ny = (a - x) / L * w, M = Math.hypot(X - c, Y - d) || 1, mx = -(Y - d) / M * w * 0.6, my = (X - c) / M * w * 0.6;
  return `M${x + nx},${y + ny}C${a + nx},${b + ny} ${c + mx},${d + my} ${X},${Y}C${c - mx},${d - my} ${a - nx},${b - ny} ${x - nx},${y - ny}Z`;
};
const BEAST = {
  stag(t) {
    const B = BONE, half = (c, lt) => {
      const o = `stroke="${INK}" stroke-width="2.2"`;
      const tines = horn(80, 73, 72, 66, 72, 56, 78, 44, 4) + horn(62, 65, 50, 68, 38, 62, 30, 50, 4) + horn(52, 47, 42, 44, 36, 36, 36, 26, 3.6) + horn(51, 40, 55, 31, 62, 26, 74, 26, 3.2);
      const beam = horn(95, 88, 86, 70, 38, 78, 56, 16, 5.4);
      return t.p(tines, c, o) + t.p(beam, c, o) + t.p(tines, c) + t.l("M92,82C84,72 62,74 54,56C50,44 52,34 56,24M36,57Q32,54 31,52M75,58Q74,54 77,47M40,38L37,29", lt, 1.6)
        + t.s("M84,102C72,90 58,88 44,94C50,108 66,114 84,112Z", c, t.p("M82,106C70,98 60,96 50,97C58,106 70,110 82,110Z", B.d), { rim: 0, top: 0 });
    };
    const head = t.s("M100,82C90,82 82,88 80,98C79,106 83,114 85,122C88,136 88,146 89,154C90,164 95,168 100,168C105,168 110,164 111,154C112,146 112,136 115,122C117,114 121,106 120,98C118,88 110,82 100,82Z", B.b,
      t.p("M100,80H124V170H100Q108,150 104,126Q100,104 100,80Z", t.h(B.m)) + t.p("M88,90Q94,86 99,88L98,126Q92,116 86,108Q84,98 88,90Z", B.l) + t.l("M100,90V112M94,92Q92,100 95,108M106,92Q108,100 105,108M94,128Q96,140 94,150M106,128Q104,140 106,150", B.d, 1.3)
      + t.p("M91,155Q100,150 109,155Q108,162 103,164L100,168L97,164Q92,162 91,155Z", "#2a1709") + t.l("M94,155.5Q98,153.5 101,154", B.m, 1.2) + t.p("M81,106Q88,105 91,113Q85,114 81,106ZM119,106Q112,105 109,113Q115,114 119,106Z", "#1c0e06") + t.l("M80,103Q88,101 93,110M120,103Q112,101 107,110", B.d, 1.4) + t.e(86, 108.6, 0.9, 0.9, "#fff") + t.e(114, 108.6, 0.9, 0.9, "#fff"), { rim: 3 });
    return mir(half(B.m, B.b)) + half(B.b, B.l) + head;
  },
  raven(t) {
    const B = BONE;
    const perch = t.s("M46,165Q100,157 160,166L164,170L158,175Q100,167 50,174L42,170Z", B.m, t.l("M54,169Q100,162 152,170", B.d, 1.2), { rim: 0 });
    const legs = t.p("M94,140L92,160L85,166H92L95,163L100,168H105L99,160L102,142ZM112,144L112,161L105,168H112L115,164L121,169H127L119,160L120,146Z", B.m, `stroke="${INK}" stroke-width="2"`);
    const tail = t.s("M130,128L176,162L170,168L163,166L160,174L151,169L144,174L114,148Z", B.m, t.p("M134,136L180,170L142,180L112,150Z", t.h(B.s)) + t.l("M130,134L168,165M124,140L157,171M118,144L146,172", INK, 1.4), { rim: 0 });
    const beakL = t.s("M80,64C68,65 58,67 47,72C56,77 68,78 82,76Z", B.s, "", { rim: 0, top: 0 });
    const body = t.s("M76,46C80,34 94,30 105,36C115,42 119,54 126,66C142,80 150,102 150,122C150,138 136,148 116,149C92,151 72,138 67,116L73,116L64,104L71,104L65,92L73,92L69,80L77,78C72,70 72,56 76,46Z", B.m,
      t.p("M102,33C110,56 126,68 134,98C138,128 116,140 92,146L120,160L160,140L150,80L116,28Z", t.h(B.s)) + t.p("M80,46C85,38 94,37 98,40C89,48 87,60 89,74C84,94 80,108 86,128C76,120 74,106 76,94C78,80 76,60 80,46Z", B.b)
      + t.l("M80,80l-1,8l6,-4l-2,10l7,-5l-2,10l8,-6M80,102l2,8l5,-5l1,9l6,-5M82,118l4,6l4,-3l3,7l5,-4M94,132l4,4l4,-3l3,5M96,58l4,5l0,-4M104,66l4,5l0,-4", B.d, 1.5), { rim: 3 });
    const wing = t.s("M102,70C124,72 140,90 148,114C154,132 162,144 172,152C156,153 143,149 134,143C136,149 134,151 131,151C118,146 104,132 98,114C92,98 92,78 102,70Z", B.m,
      t.p("M128,80C142,108 146,134 174,156L132,156C118,148 102,132 98,110Q120,128 128,118Q136,104 128,80Z", t.h("#8a6430")) + t.p("M102,73C97,84 98,96 102,108Q110,100 108,88Q108,78 102,73Z", B.b)
      + t.l("M104,86Q112,92 118,86Q126,92 132,88M100,99Q110,107 119,99Q129,105 138,101M103,114Q114,122 124,112L144,146M116,118L134,146M128,112L158,151M110,122L126,146M134,108L164,151", INK, 1.5), { rim: 3 });
    const beakU = t.s("M84,45C70,45 56,48 46,55C41,59 38,65 38,71C44,66 52,65 60,65C68,65 76,65 84,66Z", B.m, t.p("M88,57C70,56 50,58 36,72L60,68L88,68Z", t.h(B.s)) + t.l("M78,48.5C66,48 56,51 49,56", B.l, 2.2), { rim: 0, top: 0 });
    const bristles = t.s("M90,40C82,40 76,43 73,47L68,48L73,51L66,53L73,55L67,58L75,59L72,63L80,63L79,68L92,70L98,56Z", B.m, "", { rim: 0, top: 0, w: 0 }) + t.l("M82,41.5Q76,43.5 73,47L68,48L73,51L66,53L73,55L67,58L75,59L72,63L80,63L79,68", INK, 1.5) + t.l("M75,64Q82,66 86,63", INK, 1.6);
    return tail + legs + perch + beakL + body + wing + beakU + bristles + t.dots([[89, 51]], 4.6, INK) + t.dots([[89, 51]], 3, "#d8922c") + t.dots([[89, 51]], 1.6, "#120804") + t.dots([[88, 50]], 0.8, "#fff") + t.l("M81,45Q89,41 96,47", INK, 1.8);
  },
  lion(t) {
    const B = BONE, o = `stroke="${INK}" stroke-width="2.2"`;
    // half a mane of swept locks: n of them between radius r and R, each curling down to its point
    const locks = (n, r, R, sh) => {
      const d = Math.PI / n, p = (u, q) => { u = Math.min(u, Math.PI); return `${100 - Math.sin(u) * q},${97 - Math.cos(u) * q * (u > 2 ? 1.06 : 1)}`; };
      let out = `M${p(0, r)}`, ln = "";
      for (let i = -sh; i < n; i++) {
        const u = Math.max(0, i * d), v = i * d, k = i > n - 1.2 ? 1.04 : 1;
        out += (i < 0 ? "" : `L${p(u, r)}`) + `C${p(Math.max(0, v + d * 0.05), r + (R - r) * 0.8)} ${p(Math.max(0, v + d * 0.6), R * 1.03)} ${p(v + d * 1.25, R * k)}C${p(v + d * 1.02, r + (R - r) * 0.62)} ${p(v + d, r + (R - r) * 0.3)} ${p(v + d, r)}`;
        if (v > 0) ln += `M${p(v + d * 0.25, r - 6)}Q${p(v + d * 0.35, r + (R - r) * 0.55)} ${p(v + d * 0.85, r + (R - r) * 0.78)}M${p(v + d * 0.6, r - 5)}Q${p(v + d * 0.65, r + (R - r) * 0.3)} ${p(v + d * 0.9, r + (R - r) * 0.5)}`;
      }
      return [out + "L100,97Z", ln];
    };
    const [m1, l1] = locks(9, 60, 79, 0.5), [m2, l2] = locks(8, 42, 62, 0);
    const layer = (a, b, d) => t.p(m1, a, o) + t.l(l1, d, 1.5) + t.p(m2, b, o) + t.l(l2, d, 1.5);
    const mane = mir(layer(t.h(B.s), B.m, "#5a3c16")) + layer(B.m, B.b, B.d);
    const ears = t.s("M66,74C58,62 64,50 76,52C84,54 86,64 84,72Z", B.b, t.p("M70,70C66,62 70,56 76,58Q80,62 80,70Z", B.d), { rim: 0 }) + t.s("M134,74C142,62 136,50 124,52C116,54 114,64 116,72Z", B.m, t.p("M130,70C134,62 130,56 124,58Q120,62 120,70Z", B.d), { rim: 0, top: 0 });
    const face = t.s("M100,58C84,56 70,66 68,82C66,96 70,104 74,112C74,126 80,136 88,140Q92,150 100,150Q108,150 112,140C120,136 126,126 126,112C130,104 134,96 132,82C130,66 116,56 100,58Z", B.b,
      t.p("M100,56C124,56 136,70 134,90C130,108 128,130 112,142L100,152Q112,130 108,112Q102,96 100,56Z", t.h(B.m)) + t.p("M82,66Q92,60 98,64L97,104Q90,98 88,88Q80,84 74,88Q74,74 82,66Z", B.l)
      + t.l("M94,64L96,84M106,64L104,84M86,68Q90,76 91,84M114,68Q110,76 109,84M78,108Q82,112 81,120M122,108Q118,112 119,120", B.d, 1.4)
      + t.p("M84,112Q92,108 100,112Q108,108 116,112Q120,124 112,130Q104,132 100,126Q96,132 88,130Q80,124 84,112Z", B.l) + t.p("M100,112Q108,108 116,112Q120,124 112,130Q104,132 100,126Z", B.m)
      + t.p("M89,104Q100,98 111,104Q109,113 100,117Q91,113 89,104Z", "#2a1408") + t.l("M93,104.5Q99,101.5 105,103", B.s, 1.6) + t.l("M100,116V126M84,127Q93,135 100,126Q107,135 116,127", INK, 2) + t.p("M91,134Q100,128 109,134Q106,141 100,141Q94,141 91,134Z", "#4a1a10")
      + t.l("M88,119h.1M92,122h.1M87,123h.1M112,119h.1M108,122h.1M113,123h.1", INK, 1.6) + t.l("M94,144Q100,148 106,144", B.d, 1.4)
      + t.p("M74,86Q84,84 93,95Q82,99 74,86ZM126,86Q116,84 107,95Q118,99 126,86Z", INK) + t.e(84.5, 91, 3, 3, "#e3a032") + t.e(115.5, 91, 3, 3, "#c5822a") + t.e(84.8, 91, 1.4, 1.8, "#120804") + t.e(115.2, 91, 1.4, 1.8, "#120804") + t.l("M72,82Q84,78 95,92M128,82Q116,78 105,92", INK, 2.6), { rim: 3 });
    return mane + ears + face;
  },
  wolf(t) {
    const B = BONE;
    const far = t.s("M104,56L122,20L132,62Z", B.s, t.p("M112,52L121,32L126,60Z", B.d), { rim: 0, top: 0 });
    const inside = t.p("M50,108L92,100L96,126L60,132Z", "#4a0f0c", `stroke="${INK}" stroke-width="2"`) + t.p("M62,126Q74,112 90,116L88,126Z", "#a8402f");
    const jaw = t.s("M94,122C84,124 70,122 58,118C54,124 54,130 58,134C70,142 84,144 96,142L110,130Z", B.m, t.p("M56,130Q78,138 100,130V146H56Z", t.h(B.s)), { rim: 0, top: 0 }) + t.p("M61,120L62,109L67,121ZM72,122.5L74,116L77,123ZM80,123L82,117L85,123Z", "#fffbee", `stroke="${INK}" stroke-width="1.2"`);
    const head = t.s("M30,92C30,84 38,82 48,80C58,76 68,72 74,64C80,56 86,52 90,48L94,14L114,46C130,54 144,70 150,90C158,102 160,112 158,122L168,132L160,138L168,152L156,154L160,170L146,166L142,182L128,170L118,186L108,170L94,178C100,164 100,152 94,142C92,134 98,126 94,118C84,118 78,112 70,112C60,114 48,114 40,108C34,104 30,98 30,92Z", B.b,
      t.p("M94,118C104,112 112,104 114,92C124,84 122,66 114,46C134,56 150,74 158,110L172,134V190H90C102,164 100,150 94,142C92,134 98,126 94,118Z", t.h(B.m)) + t.p("M34,88Q50,84 62,78Q74,72 80,62Q88,54 94,52Q92,66 80,76Q64,88 48,90Q40,92 34,88Z", B.l)
      + t.p("M96,24L108,46Q98,48 94,54Z", B.d) + t.l("M104,92l10,2l-4,8l12,0l-4,10l12,0l-4,10l10,2M100,126l10,2l-2,10l12,-2l-2,12l12,-4l0,12M126,68l8,8l0,-2M136,82l6,10M142,104l4,8M140,140l6,6l0,-3M118,158l4,8l4,-6", B.d, 1.7)
      + t.l("M44,98Q60,98 72,92Q80,90 86,96M66,84Q72,84 76,88", B.d, 1.4) + t.l("M40,108C48,114 60,114 70,112C78,112 84,118 94,118", INK, 1.6), { rim: 3 });
    const teeth = t.p("M45,110L48,123L53,113ZM57,113L59,119L62,113ZM66,112L68,118L71,112Z", "#fffbee", `stroke="${INK}" stroke-width="1.2"`);
    return far + inside + jaw + head + teeth + t.p("M28,90Q30,82 40,82Q44,88 38,95Q30,98 28,90Z", "#1f0f07", `stroke="${INK}"`) + t.l("M32,87Q34,85 37,85", B.m, 1.4) + t.p("M76,74Q86,70 94,72Q90,82 80,81Z", INK) + t.e(86, 75.6, 3, 2.8, "#e9a733") + t.e(85.6, 75.6, 1.3, 1.6, "#120804") + t.l("M72,72Q84,64 98,68", INK, 2.6);
  },
  boar(t) {
    const B = BONE;
    let br = "M84,50"; for (let i = 0; i < 11; i++) { const a = -2.0 + i * 0.235, x = 108 + Math.cos(a) * 50, y = 102 + Math.sin(a) * 54, r = 1.36 - i * 0.012, a2 = a + 0.07; br += `L${108 + Math.cos(a2 - 0.02) * 50 * r},${102 + Math.sin(a2 - 0.02) * 54 * r}L${108 + Math.cos(a + 0.19) * 50},${102 + Math.sin(a + 0.19) * 54}`; }
    const bristle = t.s(br + "L120,150Z", B.s, t.p("M130,40L190,60V180H130Z", t.h(B.d)), { rim: 0 });
    const jaw = t.s("M50,128C56,140 70,150 88,152L112,140L84,122Z", B.m, t.p("M52,134Q72,146 100,140V156H52Z", t.h(B.s)), { rim: 0, top: 0 });
    const head = t.s("M28,104C26,98 30,92 36,93C50,88 60,78 72,64C80,52 96,44 110,46C136,48 154,70 158,98C162,112 160,124 158,134L166,146L156,148L160,164L146,160L142,178L130,164L120,180L110,164L98,170C100,160 98,150 90,142C82,138 78,132 70,130C58,132 46,132 36,130C30,130 28,126 29,120Z", B.b,
      t.p("M90,142C104,138 112,126 114,112C128,100 126,70 110,46C140,48 160,76 160,110L172,150V190H92C102,164 98,150 90,142Z", t.h(B.m)) + t.p("M40,95Q60,88 76,68Q86,54 104,52Q98,66 84,80Q66,98 44,102Z", B.l) + t.p("M38,118Q62,124 80,116Q86,126 80,134L60,132L36,130Z", B.m)
      + t.l("M46,96l3,8M52,93l3,9M58,89l4,10M72,130C82,124 90,120 94,112M96,100l8,4l-4,7l10,1l-3,8l10,0l-3,9l9,1M124,84l7,8l0,-3M134,98l6,9M130,116l8,4l0,-3M104,142l8,2l0,8l10,-3l2,10M132,138l6,4l0,-3M118,62l8,5l0,-3M136,74l6,8", B.d, 1.7), { rim: 3 });
    const snout = t.s("M26,96C22,102 22,120 27,128C34,132 40,128 40,112C40,98 34,90 26,96Z", B.b, t.p("M27,112Q38,116 40,104V132H24Z", B.m) + t.e(29.5, 106, 2.4, 4, INK) + t.e(32, 119, 2, 3.2, INK), { rim: 0 });
    const ear = t.s("M104,66C104,48 112,34 128,28C134,42 132,60 122,74Z", B.b, t.p("M112,66C112,52 118,42 126,37C128,48 126,58 119,69Z", B.d), { rim: 3 });
    const tusk = t.p("M37,127C50,131 66,130 82,124Q88,121 90,113Q94,126 84,134C68,141 48,140 38,133Z", "#26110a") + t.s("M66,135C50,131 42,112 50,90C54,104 64,112 79,118C82,128 76,137 66,135Z", "#fffdf4", t.p("M49,96C46,112 54,126 74,130V140H44V96Z", "#cfae6e"), { rim: 0, top: 0, w: 2.2 });
    return bristle + jaw + head + ear + snout + tusk + t.p("M80,84Q88,78 97,82Q92,91 84,90Z", INK) + t.e(88.5, 85, 2.8, 2.6, "#d9481f") + t.e(88, 84.8, 1.2, 1.4, "#120804") + t.l("M76,82Q86,72 100,78", INK, 2.6);
  },
  swan(t) {
    const B = BONE;
    const wing = (c, k) => t.s("M92,128C84,104 92,78 112,58C122,48 134,42 144,28C150,40 148,48 146,54C154,50 158,46 164,38C166,52 162,60 157,68C164,66 168,62 173,57C174,72 168,80 162,86C168,86 172,84 176,80C174,98 164,106 156,110C160,112 164,112 168,110C160,130 138,142 116,142Z", c, k, { rim: 3 });
    const back = `<g transform="translate(-14 4) rotate(-14 100 130)">${wing(B.m, t.p("M80,20H180V150H80Z", t.h(B.s)) + t.l("M108,118Q124,84 146,54M116,122Q136,96 157,68", INK, 1.4))}</g>`;
    const front = wing(B.b, t.p("M176,54C168,80 150,104 120,118Q108,122 100,120L112,146L180,130Z", t.h(B.m)) + t.p("M96,122C90,102 98,82 114,66Q124,58 132,52Q118,72 110,88Q102,104 104,120Z", B.l)
      + t.l("M146,54Q134,74 120,84M157,68Q144,88 126,96M162,86Q148,102 130,106M156,110Q142,118 126,118M120,64Q116,76 122,84Q116,90 126,96Q120,102 130,106Q122,112 126,118M108,82Q106,92 112,96Q108,104 114,108Q110,114 114,120", INK, 1.5));
    const body = t.s("M60,140C60,124 78,114 100,116C124,118 146,122 168,112C174,124 164,142 150,152C130,164 90,166 74,158C64,154 60,148 60,140Z", B.b, t.p("M60,144Q100,156 172,116L166,166H60Z", t.h(B.m)) + t.l("M84,132Q94,140 106,136M92,146Q104,152 118,146M128,146Q138,146 148,138", B.d, 1.5), { rim: 3 });
    const nk = "M64,146C56,132 84,112 86,92C88,78 76,72 70,74C64,76 62,82 58,88L48,78C44,58 56,42 74,42C96,42 108,62 106,86C104,108 92,120 100,140Q82,160 64,146Z";
    const neck = t.s(nk, B.b, t.p("M84,42C104,46 98,84 92,98C84,116 80,130 84,150L104,150L116,70L90,36Z", t.h(B.m)) + t.p("M54,62Q58,48 74,48Q88,50 94,66Q84,56 72,58Q60,60 56,74Z", B.l) + t.l("M74,136Q80,118 90,102", B.l, 2.4), { rim: 3 });
    const bill = t.s("M50,70C44,76 36,84 30,96C32,100 38,100 42,98C52,96 58,90 62,80Z", "#d58a2e", t.p("M32,99Q48,94 60,82L62,90L40,104Z", "#8a4a14") + t.l("M52,78l-3,4", INK, 1.6), { rim: 0, top: 2 }) + t.p("M48,72Q50,64 58,66L64,78Q58,84 54,82Z", "#1f0f07");
    const coronet = t.s("M78,104L72,92L84,97L88,86L95,96L105,90L104,106L99,116L76,110Z", BRASS.b, t.l("M77,108L100,114", BRASS.l, 1.8), { rim: 0, w: 1.8 });
    const ripple = (x, y, n, w) => `M${x},${y}` + `q${w / 2},${-w / 3} ${w},0`.repeat(n), w1 = ripple(36, 160, 6, 22);
    const water = t.l(w1, INK, 5.4) + t.l(w1, B.b, 2.8) + t.l(ripple(56, 171, 5, 18), B.m, 2.2);
    return back + front + body + neck + coronet + bill + t.e(66, 62, 2.7, 2.7, INK) + t.e(65.2, 61.2, 0.9, 0.9, "#fff") + water;
  },
};

const LABEL = { calm: "", smug: ", smiling", hurt: ", hurt", angry: ", angry", out: ", fallen" };
const moodOf = (m) => (Object.hasOwn(MOOD, m) ? m : "calm");

function paint(id, mood) {
  const fac = id === "regent" ? FAC.Regent : FAC[ROSTER[id]?.faction] || FAC.None, t = pen(fac);
  return token(t, fac, DRAW[id](t, MOOD[mood], mood), mood);
}
/** draw a lord's other moods while the page is idle, so a change of face in a fight costs nothing */
const warmed = new Set();
function warm(id) {
  if (warmed.has(id) || typeof document === "undefined") return;
  warmed.add(id);
  const todo = Object.keys(MOOD), idle = window.requestIdleCallback || ((f) => setTimeout(f, 120));
  const next = () => {
    const m = todo.pop();
    if (!m) return;
    if (!memo.has(id + m)) memo.set(id + m, paint(id, m));
    idle(next);
  };
  idle(next);
}

/** a lord's face; unknown ids give a hooded stranger */
export function portrait(rosterId, { mood, label, cls } = {}) {
  mood = moodOf(mood);
  const id = typeof rosterId === "string" && Object.hasOwn(DRAW, rosterId) && Object.hasOwn(ROSTER, rosterId) ? rosterId : "stranger", lord = ROSTER[id];
  const svg = stamp(id + mood, () => paint(id, mood));
  warm(id);
  return dress(svg, label ?? (lord ? lord.name : "A hooded lord") + LABEL[mood], cls);
}
const dress = (svg, label, cls) => svg.replace("<svg ", () => `<svg class="etp${cls ? " " + esc(cls) : ""}" role="img" aria-label="${esc(label)}" `);
const KIND = { stag: "a stag", raven: "a raven", lion: "a lion", wolf: "a wolf", boar: "a boar", swan: "a swan" };
/** one of the six beasts a player can wear; the mood only colours the light, and `out` drains it */
export function crest(name, { mood, label, cls } = {}) {
  mood = moodOf(mood);
  if (typeof name !== "string" || !Object.hasOwn(BEAST, name)) return portrait(null, { mood, label, cls });
  return dress(stamp("crest " + name + mood, () => {
    const t = pen(ENAMEL[name]);
    return token(t, ENAMEL[name], `<g transform="translate(100 102) scale(${SCALE[name] || 1}) translate(-100 -102)">${BEAST[name](t)}</g>`, mood);
  }), label ?? "Crest: " + KIND[name] + (mood === "out" ? LABEL.out : ""), cls);
}
const SCALE = { stag: 0.98, lion: 0.94, wolf: 0.92, boar: 0.94, swan: 0.96, raven: 1 };

/** whichever fits a session's meta: a named lord, a player's crest, or a hooded stranger */
export function face(meta, mood, opts = {}) {
  const o = { ...opts, mood };
  if (meta?.rosterId && Object.hasOwn(ROSTER, meta.rosterId)) return portrait(meta.rosterId, o);
  if (meta?.crest && Object.hasOwn(BEAST, meta.crest)) return crest(meta.crest, o);
  return portrait(null, o);
}

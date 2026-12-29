// Impacts and particles over the UI: one 2D canvas, viewport pixels, a loop that runs only while something is alive.
// Every call returns a promise that settles on its main beat (the hit lands, the last coin drops); leftovers fade on their own.
// Beats run on timers and drawing on frames, so a stalled or hidden page can never hang the game.
const TAU = Math.PI * 2, { sin, cos, abs, min, max, sqrt, hypot, atan2, random } = Math;
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + random() * (b - a);
const pick = a => a[random() * a.length | 0];
const out3 = t => 1 - (1 - clamp(t)) ** 3;
const smooth = t => (t = clamp(t), t * t * (3 - 2 * t));
const outBack = t => { t = clamp(t) - 1; return 1 + 2.7 * t * t * t + 1.7 * t * t; };

const HOT = [255, 138, 48], EMBER = [255, 92, 26], STRAW = [255, 214, 132], BLUE = [120, 172, 255], ICE = [206, 226, 255], RED = [236, 62, 44], LEAF = [150, 226, 140];
const FACTION = { helmet: [255, 134, 66], castle: [172, 124, 255], chest: [82, 220, 146] };
const CLOTH = { helmet: ["#a85a2c", "#6b3517"], castle: ["#6c4c99", "#3c2760"], chest: ["#33805a", "#184a31"] };

// ---- sprites: drawn once at double size, with the cards' engraved look (dark outline, light from the upper left, fine grain) ----
const SPR = new Map();
const memo = (key, make) => { let s = SPR.get(key); if (!s) { if (SPR.size > 140) SPR.clear(); SPR.set(key, s = make()); } return s; };
function sheet(w, h, draw, k = 2) {
  const img = document.createElement("canvas"); img.width = Math.ceil(w * k); img.height = Math.ceil(h * k);
  const c = img.getContext("2d"); c.scale(k, k); c.translate(w / 2, h / 2); draw(c);
  return { img, w, h, ox: 0, oy: 0 };
}
function grain(c, w, h, n, a) {
  c.save(); c.globalCompositeOperation = "source-atop";
  for (let i = 0; i < n; i++) { c.fillStyle = i & 1 ? `rgba(255,240,210,${a * random()})` : `rgba(20,8,0,${a * random()})`; c.fillRect(rnd(-w / 2, w / 2), rnd(-h / 2, h / 2), rnd(.5, 1.4), rnd(.5, 1.4)); }
  c.restore();
}
const grad = (c, x0, y0, x1, y1, ...stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => Array.isArray(s) ? g.addColorStop(s[0], s[1]) : g.addColorStop(i / (stops.length - 1), s)); return g; };
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const radial = (c, r, ...stops) => { const g = c.createRadialGradient(0, 0, 0, 0, 0, r); for (const [o, s] of stops) g.addColorStop(o, s); c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); };

const glow = rgb => memo("g" + rgb, () => sheet(64, 64, c => radial(c, 32, [0, rgba(rgb, 1)], [.16, rgba(rgb, .62)], [.42, rgba(rgb, .2)], [.72, rgba(rgb, .05)], [1, rgba(rgb, 0)]), 1));
const hot = rgb => memo("h" + rgb, () => sheet(64, 64, c => radial(c, 32, [0, "#fff"], [.09, "rgba(255,255,255,.95)"], [.24, rgba(rgb, .82)], [.52, rgba(rgb, .24)], [1, rgba(rgb, 0)]), 1));
const shade = () => memo("shade", () => sheet(64, 64, c => radial(c, 32, [0, "rgba(8,3,1,.95)"], [.4, "rgba(8,3,1,.6)"], [1, "rgba(8,3,1,0)"]), 1));
// a spark: a tapering streak, white-hot at the head (right end)
const streak = rgb => memo("s" + rgb, () => sheet(64, 10, c => {
  const p = (w, f) => { c.fillStyle = f; c.beginPath(); c.moveTo(-32, 0); c.quadraticCurveTo(14, -w, 28, -w); c.quadraticCurveTo(32, 0, 28, w); c.quadraticCurveTo(14, w, -32, 0); c.fill(); };
  p(5, grad(c, -32, 0, 32, 0, rgba(rgb, 0), rgba(rgb, .3))); p(3, grad(c, -32, 0, 32, 0, rgba(rgb, 0), rgba(rgb, 1))); p(1.4, grad(c, -20, 0, 32, 0, "rgba(255,255,255,0)", "#fff"));
}));
const star = rgb => memo("x" + rgb, () => sheet(96, 96, c => {
  c.globalCompositeOperation = "lighter"; radial(c, 24, [0, rgba(rgb, .8)], [.4, rgba(rgb, .2)], [1, rgba(rgb, 0)]);
  for (let i = 0; i < 4; i++) { c.rotate(TAU / 4); c.fillStyle = grad(c, 0, 0, i & 1 ? 47 : 34, 0, "#fff", [.35, rgba(rgb, .8)], [1, rgba(rgb, 0)]); c.beginPath(); c.moveTo(0, -2.6); c.lineTo(i & 1 ? 47 : 34, 0); c.lineTo(0, 2.6); c.fill(); }
}));
const flare = rgb => memo("f" + rgb, () => sheet(180, 20, c => { for (const [l, w, a] of [[88, 8, .2], [84, 5, .4], [76, 3, .9]]) { c.fillStyle = grad(c, -l, 0, l, 0, rgba(rgb, 0), rgba(rgb, a), "#fff", rgba(rgb, a), rgba(rgb, 0)); c.beginPath(); c.moveTo(-l, 0); c.quadraticCurveTo(0, -w, l, 0); c.quadraticCurveTo(0, w, -l, 0); c.fill(); } }));
const ray = rgb => memo("r" + rgb, () => sheet(320, 72, c => {
  for (let i = 0; i < 9; i++) { const w = 34 * (1 - i / 9.5); c.fillStyle = grad(c, -160, 0, 160, 0, [0, rgba(rgb, 0)], [.12, rgba(rgb, .16)], [.45, rgba(rgb, .07)], [1, rgba(rgb, 0)]); c.beginPath(); c.moveTo(-160, 0); c.lineTo(160, -w); c.lineTo(160, w); c.fill(); }
}, 1));
const smoke = i => memo("smoke" + i, () => sheet(128, 128, c => {
  const tone = [[150, 132, 112], [112, 98, 84], [74, 64, 56]][i % 3];
  for (let k = 0; k < 34; k++) {
    const a = rnd(0, TAU), d = 38 * sqrt(random()), r = rnd(9, 25) * (1.15 - d / 70), x = cos(a) * d, y = sin(a) * d, lit = (-x - y) / 90;
    c.save(); c.translate(x, y); const t = tone.map(v => clamp(v * (1 + lit * .75 + rnd(-.12, .12)), 0, 255) | 0);
    radial(c, r, [0, rgba(t, .3)], [.5, rgba(t, .16)], [1, rgba(t, 0)]); c.restore();
  }
}, 1));
const flame = () => memo("flame", () => sheet(40, 72, c => {   // many thin layers: a soft tongue, not a drop
  for (let i = 0; i < 18; i++) { const k = 1 - i / 18, w = 17 * k ** 1.15, h = 33 * (.3 + .7 * k), y = 12 * (1 - k) + 2, g = 60 + 150 * (1 - k) | 0; c.fillStyle = `rgba(255,${g},${14 + 110 * (1 - k) ** 2 | 0},${.075 + .05 * (1 - k)})`;
    c.beginPath(); c.moveTo(w * .25, y - h); c.bezierCurveTo(w * .1, y - h * .35, w, y - h * .05, w * .85, y + h * .4); c.bezierCurveTo(w * .6, y + h * .8, -w * .6, y + h * .8, -w * .85, y + h * .4); c.bezierCurveTo(-w, y, -w * .35, y - h * .3, w * .25, y - h); c.fill(); }
}));
const ash = i => memo("ash" + i, () => sheet(16, 16, c => {
  c.beginPath(); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU, r = rnd(3.2, 7.4); c.lineTo(cos(a) * r, sin(a) * r * .72); } c.closePath();
  c.fillStyle = ["#2a221d", "#4b4139", "#6e6156", "#181310"][i % 4]; c.fill(); c.clip(); c.lineWidth = 1.8; c.strokeStyle = i % 4 === 3 ? grad(c, -6, 0, 6, 0, "#ff7a2a", "#7a1c06", "rgba(60,10,2,0)") : "rgba(190,172,150,.3)"; c.stroke();
}));
const leaf = i => memo("leaf" + i, () => sheet(22, 22, c => {
  c.beginPath(); for (let k = 0; k < 9; k++) { const a = k / 9 * TAU, r = rnd(6, 10.5); c.lineTo(cos(a) * r, sin(a) * r * .8); } c.closePath();
  c.fillStyle = grad(c, -9, -9, 9, 9, i & 1 ? "#ffeaa6" : "#d9a640", i & 1 ? "#e0b04a" : "#8d6420", i & 1 ? "#fff3c4" : "#c08c30"); c.fill();
  c.save(); c.clip(); c.lineWidth = .8; for (let k = 0; k < 4; k++) { c.strokeStyle = k & 1 ? "rgba(90,56,8,.5)" : "rgba(255,248,214,.8)"; c.beginPath(); c.moveTo(rnd(-10, 0), rnd(-10, 10)); c.lineTo(rnd(0, 10), rnd(-10, 10)); c.stroke(); } c.restore();
}));
const pennant = fac => memo("pen" + fac, () => sheet(18, 34, c => {
  c.beginPath(); c.moveTo(-7, -15); c.lineTo(7, -15.6); c.lineTo(6.4, 13); c.lineTo(.4, 7); c.lineTo(-6, 15); c.closePath();
  c.fillStyle = grad(c, -7, 0, 7, 0, CLOTH[fac][1], CLOTH[fac][0], CLOTH[fac][1], CLOTH[fac][0]); c.fill(); grain(c, 18, 34, 160, .28);
  c.lineWidth = 1; c.strokeStyle = "rgba(18,9,4,.8)"; c.stroke(); c.fillStyle = "#d8ae52"; c.fillRect(-7, -14, 14, 2.4); c.fillStyle = "rgba(60,34,6,.7)"; c.fillRect(-7, -11.8, 14, .8);
}));

// a shock front: a hard outer lip with heat trailing inside it, uneven all round
const shock = rgb => memo("w" + rgb, () => sheet(128, 128, c => {
  radial(c, 64, [0, rgba(rgb, 0)], [.55, rgba(rgb, .02)], [.8, rgba(rgb, .2)], [.885, rgba(rgb, .75)], [.905, "rgba(255,250,235,.9)"], [.925, rgba(rgb, .3)], [1, rgba(rgb, 0)]);
  c.globalCompositeOperation = "destination-out"; for (let i = 0; i < 22; i++) { const a = rnd(0, TAU); c.save(); c.translate(cos(a) * 58, sin(a) * 58); radial(c, rnd(8, 22), [0, `rgba(0,0,0,${rnd(.3, .9)})`], [1, "rgba(0,0,0,0)"]); c.restore(); }
}, 1.5));

const ripple = rgb => memo("rp" + rgb, () => sheet(190, 220, c => {
  c.lineJoin = "round"; for (let i = 0; i < 16; i++) { shieldPath(c, 92 - i * 2.1); c.lineWidth = 3.4; c.strokeStyle = rgba(rgb, .3 * (1 - i / 16) ** 2); c.stroke(); }
  for (const [w, a] of [[9, .12], [5, .3]]) { shieldPath(c, 93); c.lineWidth = w; c.strokeStyle = rgba(rgb, a); c.stroke(); } shieldPath(c, 93); c.lineWidth = 1.8; c.strokeStyle = "rgba(240,247,255,.95)"; c.stroke();
}, 1.5));

function heartPath(c, s) { c.beginPath(); c.moveTo(0, .92 * s); c.bezierCurveTo(-.5 * s, .5 * s, -1.02 * s, .14 * s, -1 * s, -.34 * s); c.bezierCurveTo(-.97 * s, -.94 * s, -.24 * s, -1.02 * s, 0, -.46 * s); c.bezierCurveTo(.24 * s, -1.02 * s, .97 * s, -.94 * s, 1 * s, -.34 * s); c.bezierCurveTo(1.02 * s, .14 * s, .5 * s, .5 * s, 0, .92 * s); c.closePath(); }
const heart = () => memo("heart", () => sheet(56, 56, c => {
  heartPath(c, 25); c.fillStyle = "#1c0605"; c.fill(); heartPath(c, 23); c.fillStyle = grad(c, -16, -20, 16, 20, "#f0c179", "#a8662c", "#5e3212"); c.fill();
  heartPath(c, 20.4); c.fillStyle = "#2c0806"; c.fill(); heartPath(c, 19); c.fillStyle = grad(c, -14, -18, 10, 18, "#f0604a", [.45, "#c02a20"], [1, "#6d110d"]); c.fill();
  c.save(); c.clip(); c.fillStyle = "rgba(60,4,4,.35)"; c.beginPath(); c.moveTo(0, -12); c.lineTo(22, -22); c.lineTo(22, 22); c.lineTo(0, 18); c.fill();
  c.lineWidth = 3; c.lineCap = "round"; c.strokeStyle = "rgba(255,206,184,.75)"; c.beginPath(); c.arc(-8.4, -7, 6.2, Math.PI * .95, Math.PI * 1.55); c.stroke(); c.restore();
  grain(c, 56, 56, 500, .22);
}));
const CRACK = [[1, -30], [-1, -13], [4.5, -7], [-4, 0], [3.4, 6], [-1.6, 12], [1, 30]];
function crackPath(c, k = 1) { c.beginPath(); const n = (CRACK.length - 1) * k; CRACK.forEach(([x, y], i) => { if (i <= n) c.lineTo(x, y); else if (i - 1 < n) { const f = n - i + 1, q = CRACK[i - 1]; c.lineTo(lerp(q[0], x, f), lerp(q[1], y, f)); } }); }

function shieldPath(c, s) { c.beginPath(); c.moveTo(0, -1 * s); c.quadraticCurveTo(-.36 * s, -.8 * s, -.82 * s, -.84 * s); c.lineTo(-.82 * s, -.12 * s); c.bezierCurveTo(-.8 * s, .46 * s, -.4 * s, .82 * s, 0, 1.06 * s); c.bezierCurveTo(.4 * s, .82 * s, .8 * s, .46 * s, .82 * s, -.12 * s); c.lineTo(.82 * s, -.84 * s); c.quadraticCurveTo(.36 * s, -.8 * s, 0, -1 * s); c.closePath(); }
const shield = () => memo("shield", () => sheet(120, 144, c => {
  shieldPath(c, 65); c.fillStyle = "#070a10"; c.fill(); shieldPath(c, 62.5); c.fillStyle = grad(c, -40, -60, 40, 60, "#dfeaf8", [.3, "#8ea3bf"], [.6, "#4c5e78"], [1, "#8094b0"]); c.fill();
  shieldPath(c, 56); c.fillStyle = "#0b111c"; c.fill(); shieldPath(c, 54); c.save(); c.clip();
  c.fillStyle = grad(c, -44, -54, 0, 58, "#6f9ad8", "#34548a"); c.fillRect(-60, -70, 60, 140); c.fillStyle = grad(c, 0, -54, 44, 58, "#36568c", "#182a4c"); c.fillRect(0, -70, 60, 140);
  c.fillStyle = "rgba(214,232,255,.55)"; c.fillRect(-1.4, -70, 1.6, 140); c.restore();
  shieldPath(c, 46); c.lineWidth = 1.4; c.strokeStyle = "rgba(176,206,248,.4)"; c.stroke(); grain(c, 120, 144, 2200, .2);
}));
// cut a sprite along a polygon into its own small sprite, remembering where it sat
function cut(spr, poly) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of poly) { x0 = min(x0, x); y0 = min(y0, y); x1 = max(x1, x); y1 = max(y1, y); }
  x0 = max(x0, -spr.w / 2); y0 = max(y0, -spr.h / 2); x1 = min(x1, spr.w / 2); y1 = min(y1, spr.h / 2);
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, s = sheet(x1 - x0 + 2, y1 - y0 + 2, c => {
    c.translate(-mx, -my); c.beginPath(); for (const p of poly) c.lineTo(p[0], p[1]); c.closePath(); c.save(); c.clip(); c.drawImage(spr.img, -spr.w / 2, -spr.h / 2, spr.w, spr.h); c.restore();
    c.globalCompositeOperation = "source-atop"; c.lineWidth = 1.6; c.strokeStyle = "rgba(235,244,255,.55)"; c.stroke();
  });
  s.ox = mx; s.oy = my; return s;
}
const halves = () => memo("halves", () => [cut(heart(), [...CRACK, [-30, 30], [-30, -30]]), cut(heart(), [...CRACK, [30, 30], [30, -30]])]);
const shards = () => memo("shards", () => {
  const P = [], c0 = [4, -8], ring = [], N = 9; for (let i = 0; i < N; i++) { const a = (i + rnd(-.25, .25)) / N * TAU; ring.push([a, rnd(24, 34)]); }
  const at = (a, r) => [c0[0] + cos(a) * r, c0[1] + sin(a) * r];
  for (let i = 0; i < N; i++) { const [a, r] = ring[i], [b0, r2] = ring[(i + 1) % N], b = b0 < a ? b0 + TAU : b0, m = (a + b) / 2; P.push(cut(shield(), [c0, at(a, r), at(b, r2)])); P.push(cut(shield(), [at(a, r), at(a, 110), at(m, 110), at(b, 110), at(b, r2)])); }
  return P;
});

const crownSpr = () => memo("crown", () => sheet(140, 112, c => {
  const back = () => { c.beginPath(); c.moveTo(-50, 26); for (const [x, y] of [[-46, -14], [-34, 8], [-23, -26], [-10, 4], [0, -30], [10, 4], [23, -26], [34, 8], [46, -14], [50, 26]]) c.lineTo(x, y); c.closePath(); };
  back(); c.fillStyle = grad(c, 0, -30, 0, 30, "#8a621f", "#3a2409"); c.fill(); c.lineWidth = 2.5; c.lineJoin = "round"; c.strokeStyle = "#1c1005"; c.stroke();
  c.beginPath(); c.ellipse(0, 24, 51, 12, 0, 0, TAU); c.fillStyle = "#2a1906"; c.fill();
  const tips = [[-62, -24], [-34, -36], [0, -42], [34, -36], [62, -24]], dips = [[-45, 12], [-17, 14], [17, 14], [45, 12]];
  const front = () => { c.beginPath(); c.moveTo(-53, 24); tips.forEach(([x, y], i) => { c.lineTo(x, y); if (dips[i]) c.quadraticCurveTo(lerp(x, dips[i][0], .72), lerp(y, dips[i][1], .5), dips[i][0], dips[i][1]); }); c.lineTo(53, 24); c.quadraticCurveTo(52, 34, 50, 42); c.quadraticCurveTo(0, 62, -50, 42); c.quadraticCurveTo(-52, 34, -53, 24); c.closePath(); };
  front(); c.fillStyle = grad(c, -60, -30, 60, 40, "#fbe6a2", [.22, "#d9a93f"], [.45, "#f4d57e"], [.66, "#b07d25"], [1, "#6d4712"]); c.fill();
  c.save(); c.clip(); c.lineWidth = 1.5; tips.forEach(([x, y]) => { c.strokeStyle = "rgba(70,40,6,.6)"; c.beginPath(); c.moveTo(x, y + 4); c.lineTo(x * .82, 30); c.stroke(); c.strokeStyle = "rgba(255,246,206,.65)"; c.beginPath(); c.moveTo(x - 1.6, y + 4); c.lineTo(x * .82 - 1.6, 30); c.stroke(); });
  c.fillStyle = grad(c, -53, 0, 53, 0, "#e8c263", [.3, "#fff0b8"], [.6, "#b9862c"], [1, "#6a4512"]); c.beginPath(); c.moveTo(-56, 21); c.quadraticCurveTo(0, 43, 56, 21); c.lineTo(56, 60); c.lineTo(-56, 60); c.fill();
  c.lineWidth = 1.6; for (const [o, s] of [[21, "rgba(60,34,4,.85)"], [22.8, "rgba(255,246,206,.8)"], [36.6, "rgba(60,34,4,.7)"], [38.2, "rgba(255,240,190,.6)"]]) { c.strokeStyle = s; c.beginPath(); c.moveTo(-56, o); c.quadraticCurveTo(0, o + 22, 56, o); c.stroke(); } c.restore();
  front(); c.lineWidth = 3; c.lineJoin = "round"; c.strokeStyle = "#1f1204"; c.stroke();
  [[-40, 33.5, "#a85a2c"], [-21, 39, "#6c4c99"], [0, 41, "#c8372d"], [21, 39, "#33805a"], [40, 33.5, "#4f7fc0"]].forEach(([x, y, f]) => { const r = x ? 4.4 : 6; c.beginPath(); c.ellipse(x, y, r * .92, r, 0, 0, TAU); c.fillStyle = "#1f1204"; c.fill(); c.beginPath(); c.ellipse(x, y, r * .7, r * .78, 0, 0, TAU); c.fillStyle = f; c.fill(); c.beginPath(); c.arc(x - r * .22, y - r * .28, r * .24, 0, TAU); c.fillStyle = "rgba(255,255,255,.85)"; c.fill(); });
  tips.forEach(([x, y]) => { c.beginPath(); c.arc(x, y - 3, 6.2, 0, TAU); c.fillStyle = "#1f1204"; c.fill(); c.beginPath(); c.arc(x, y - 3, 4.6, 0, TAU); c.fillStyle = "#d9a93f"; c.fill(); c.beginPath(); c.arc(x - 1.3, y - 4.4, 2, 0, TAU); c.fillStyle = "#fff6d4"; c.fill(); });
  grain(c, 140, 112, 1500, .16);
}));

const coin = side => memo("coin" + side, () => sheet(48, 48, c => {
  const edge = (r, w) => { c.beginPath(); for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, q = r + w * (sin(a * 3 + side * 2) + sin(a * 5 + 1) * .7); c.lineTo(cos(a) * q, sin(a) * q); } c.closePath(); };
  edge(22.4, .35); c.fillStyle = "#3b2407"; c.fill(); edge(21.2, .35); c.fillStyle = grad(c, -15, -15, 15, 15, "#fff0b0", [.35, "#e5b548"], [.7, "#b17c22"], [1, "#7d5212"]); c.fill();
  edge(17.2, .2); c.fillStyle = "#6d470f"; c.fill(); edge(16.4, .2); c.fillStyle = grad(c, 14, 14, -14, -14, "#f3cd6a", [.5, "#cf9a34"], [1, "#a8741f"]); c.fill();
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; c.fillStyle = "rgba(80,48,8,.75)"; c.beginPath(); c.arc(cos(a) * 19.2, sin(a) * 19.2, .75, 0, TAU); c.fill(); }
  const stamp = () => { c.beginPath(); if (side) { for (const [x, y] of [[-3, -10], [3, -10], [2, -2], [10, -3], [10, 3], [2, 2], [3, 10], [-3, 10], [-2, 2], [-10, 3], [-10, -3], [-2, -2]]) c.lineTo(x, y); } else for (const [x, y] of [[-9, 7], [-11, -6], [-5, 0], [0, -9.5], [5, 0], [11, -6], [9, 7]]) c.lineTo(x, y); c.closePath(); };
  c.save(); c.translate(1, 1.2); stamp(); c.fillStyle = "#fff0b4"; c.fill(); c.restore(); c.save(); c.translate(-.8, -.8); stamp(); c.fillStyle = "#4f300a"; c.fill(); c.restore(); stamp(); c.fillStyle = grad(c, -8, -8, 8, 8, "#c08a2a", "#e9bd55"); c.fill();
  grain(c, 48, 48, 500, .25);
}));

// ------------------------------------------------------------------------------------------------
export function createFx(canvas, app = {}) {
  const ctx = canvas.getContext("2d");
  let W = 0, H = 0, D = 1, U = 1, raf = 0, last = 0, now = 0, q = 1, slow = 0, flip = 1;
  const effects = [], pending = new Set(), burning = new Map(), pool = [];
  const SMOKE = [], SOLID = [], LIGHT = [], LAYERS = [SMOKE, SOLID, LIGHT];
  const CAP = 640; let alive = 0;

  function size() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight, d = min(devicePixelRatio || 1, q < .7 ? 1.25 : 2);
    if (w === W && h === H && d === D && canvas.width) return;
    W = w; H = h; D = d; U = clamp(min(W, H) / 390, .86, 1.5); canvas.width = Math.round(W * D); canvas.height = Math.round(H * D);
  }
  addEventListener("resize", () => { W = 0; if (raf) size(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) clear(); });

  // ---- time ----
  const speedOf = o => clamp((+app.settings?.get?.("speed") || 1) * (+o?.rate || 1), .1, 12);
  const still = () => !!app.reduced?.();
  function beat(ms, done) {
    return new Promise(res => {
      const b = { end() { if (!pending.delete(b)) return; clearTimeout(b.t); try { done?.(); } catch (e) { console.error(e); } res(); } };
      pending.add(b); b.t = setTimeout(b.end, ms);
    });
  }
  // one call: skip it when nobody can see it, show a still mark when motion is off, else play it
  function perform(o, ms, play, mark, done) {
    if (document.hidden) { done?.(); return Promise.resolve(); }
    const s = speedOf(o); size();
    if (still()) { mark?.(s); wake(); return beat(min(ms, 180) / s, done); }
    play(s); wake(); return beat(ms / s, done);
  }
  const add = (s, dur, e) => { e.s = s; e.dur = dur; e.t = 0; e.cue ||= []; e.next = 0; e.hold = 0; effects.push(e); return e; };
  function wake() { if (raf) return; canvas.style.visibility = ""; last = performance.now(); raf = requestAnimationFrame(frame); }
  function sleep() { cancelAnimationFrame(raf); raf = 0; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); canvas.style.visibility = "hidden"; }

  function point(p) {
    if (p?.getBoundingClientRect) { const r = p.getBoundingClientRect(); if (r.width || r.height) return { x: r.left + r.width / 2 - (p.closest?.("#stage") ? shakeX : 0), y: r.top + r.height / 2 - (p.closest?.("#stage") ? shakeY : 0) }; }
    else if (p && isFinite(p.x) && isFinite(p.y)) return { x: +p.x, y: +p.y };
    return { x: W / 2, y: H / 2 };
  }

  // ---- particles: x, y in px; speeds in px/s; life in s ----
  function emit(layer, spr, s, x, y, vx, vy, life, scale, o) {
    if (alive >= CAP) return null;
    const p = pool.pop() || {}; alive++;
    p.spr = spr; p.s = s; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.life = life; p.age = 0; p.k = scale;
    p.g = 0; p.drag = 0; p.rot = 0; p.vr = 0; p.grow = 0; p.a = 1; p.tum = 0; p.vt = 0; p.sway = 0; p.ph = 0; p.line = false; p.fadeIn = 0; p.floor = 0; p.shine = null;
    if (o) for (const k in o) p[k] = o[k];
    layer.push(p); return p;
  }
  const count = n => Math.max(1, Math.round(n * q / (1 + .14 * max(0, effects.length - 1))));   // a crowded moment shares the budget
  function sparks(s, n, x, y, rgb, { dir = 0, spread = TAU, v0 = 120, v1 = 520, g = 900, life = .5, k = 1, r = 0 } = {}) {
    const a = streak(rgb), b = streak(STRAW);
    for (let i = count(n); i--;) { const t = dir + (random() + random() - 1) * spread / 2, v = lerp(v0, v1, random() ** 1.6) * U; emit(LIGHT, random() < .3 && rgb !== BLUE ? b : a, s, x + cos(t) * r, y + sin(t) * r, cos(t) * v, sin(t) * v, life * rnd(.5, 1.15), k * U * rnd(.7, 1.25), { g: g * U, drag: 2.4, line: true }); }
  }
  function embers(s, n, x, y, rgb, { rx = 10, ry = 10, up = 60, out = 40, life = 1, k = .16 } = {}) {
    for (let i = count(n); i--;) emit(LIGHT, hot(rgb), s, x + rnd(-rx, rx), y + rnd(-ry, ry), rnd(-out, out) * U, -up * U * rnd(.4, 1.4), life * rnd(.5, 1.2), k * U * rnd(.5, 1.3), { sway: rnd(14, 40), ph: rnd(0, TAU), drag: .6, g: -20, tw: 1 });
  }
  function dust(s, n, x, y, { v = 160, flat = .4, life = .9, k = .5, a = .55, up = 0, tone = 0 } = {}) {
    for (let i = count(n); i--;) { const t = rnd(0, TAU), w = v * U * rnd(.35, 1); emit(SMOKE, smoke((i % 2) + tone), s, x + cos(t) * 8, y + sin(t) * 5, cos(t) * w, sin(t) * w * flat - up * U * random(), life * rnd(.7, 1.2), k * U * rnd(.6, 1.1), { drag: 3.4, grow: 1.5, rot: rnd(0, TAU), vr: rnd(-.7, .7), a, fadeIn: .06 }); }
  }
  function flakes(s, n, x, y, { v = 300, g = 520, life = 1.1, k = 1, up = 120 } = {}) {
    for (let i = count(n); i--;) { const t = rnd(0, TAU), w = v * U * rnd(.2, 1); emit(SOLID, ash(i), s, x, y, cos(t) * w, sin(t) * w * .7 - up * U, life * rnd(.6, 1.2), k * U * rnd(.35, .95), { drag: 2.6, g: g * U, rot: rnd(0, TAU), vr: rnd(-6, 6), tum: rnd(0, TAU), vt: rnd(4, 13), sway: 30, ph: rnd(0, TAU) }); }
  }
  function integrate(dt) {
    alive = 0;
    for (const L of LAYERS) {
      let n = 0;
      for (let i = 0; i < L.length; i++) {
        const p = L[i], d = dt * p.s; p.age += d;
        if (p.age >= p.life || p.y > H + 80) { if (pool.length < CAP) pool.push(p); continue; }
        const f = p.drag ? Math.exp(-p.drag * d) : 1; p.vx *= f; p.vy = p.vy * f + p.g * d;
        p.x += (p.vx + (p.sway ? sin(p.age * 3.1 + p.ph) * p.sway : 0)) * d; p.y += p.vy * d; p.rot += p.vr * d; p.tum += p.vt * d;
        if (p.floor && p.y > p.floor && p.vy > 0) { p.y = p.floor; p.vy *= -.36; p.vx *= .6; p.vr *= .4; p.vt *= .4; }
        L[n++] = p;
      }
      L.length = n; alive += n;
    }
  }

  // ---- drawing ----
  const base = () => { ctx.setTransform(D, 0, 0, D, 0, 0); ctx.globalAlpha = 1; };
  function put(spr, x, y, rot, sx, sy, a) {
    if (a <= .004) return; const c = cos(rot) * D, s = sin(rot) * D;
    ctx.setTransform(c * sx, s * sx, -s * sy, c * sy, x * D, y * D); ctx.globalAlpha = min(1, a); ctx.drawImage(spr.img, -spr.w / 2, -spr.h / 2, spr.w, spr.h);
  }
  function drawLayer(L) {
    for (const p of L) {
      const u = p.age / p.life; let a = p.a * (u < .55 ? 1 : (1 - u) / .45); if (p.fadeIn) a *= min(1, p.age / p.fadeIn);
      if (p.line) { const v = hypot(p.vx, p.vy), len = clamp(v * .06, 6, 60 * p.k); put(p.spr, p.x, p.y, atan2(p.vy, p.vx), len / 64, .4 * min(p.k, .8 + p.k * .25) * (1 - u * .5), a); }
      else if (L === LIGHT) { const k = p.k * (1 + p.grow * u) * (p.tw ? .75 + .25 * sin(p.age * 17 + p.ph) : 1); put(p.spr, p.x, p.y, p.rot, k, k * (p.tall || 1), a); }
      else { const k = p.k * (1 + p.grow * out3(u)), t = p.vt || p.tum ? cos(p.tum) : 1; put(p.spr, p.x, p.y, p.rot, k, k * (abs(t) < .1 ? .1 : t), L === SMOKE ? a * (1 - u * .4) : a); if (p.shine && t > .86) p.lit = 1; else p.lit = 0; }
    }
  }
  function frame(ts) {
    raf = requestAnimationFrame(frame);
    const real = clamp(ts - last, 0, 250); last = ts; now += real;
    // a slow device gets fewer particles, then a coarser canvas
    if (real > 24) { if (++slow > 14 && q > .5) { q = max(.5, q - .2); slow = 0; if (q < .7) size(); } } else if (slow > 0) slow -= .5;
    for (let i = 0; i < effects.length; i++) {
      const e = effects[i]; let d = real * e.s;
      if (e.hold > 0) { const h = min(d, e.hold); e.hold -= h; d -= h; }
      e.t += d;
      while (e.next < e.cue.length && e.t >= e.cue[e.next][0]) { const h = e.cue[e.next++][1](e); if (h > 0) { e.hold = h; e.t = e.cue[e.next - 1][0]; break; } }
      e.step?.(e.t, d);
    }
    let n = 0; for (const e of effects) if (e.t < e.dur) effects[n++] = e; else e.end?.(); effects.length = n;
    integrate(min(real, 120) / 1000); moveStage(real);
    if (!n && !alive && !shakes.length) return sleep();

    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; ctx.clearRect(0, 0, canvas.width, canvas.height);
    let dim = 0; for (const e of effects) if (e.dim) dim = max(dim, e.dim(e.t));
    if (dim > .004) { ctx.fillStyle = `rgba(7,3,2,${dim.toFixed(3)})`; ctx.fillRect(0, 0, canvas.width, canvas.height); }
    ctx.globalCompositeOperation = "lighter"; for (const e of effects) if (e.behind) { base(); e.behind(e.t); }
    ctx.globalCompositeOperation = "source-over"; drawLayer(SMOKE); for (const e of effects) if (e.draw) { base(); e.draw(e.t); } drawLayer(SOLID);
    ctx.globalCompositeOperation = "lighter"; for (const p of SOLID) if (p.lit) put(p.shine, p.x, p.y, p.rot, p.k * .8, p.k * .8, .8 * min(1, (p.life - p.age) * 3));
    for (const e of effects) if (e.light) { base(); e.light(e.t); } drawLayer(LIGHT);
  }

  // a still mark for reduced motion: it only fades
  const mark = (s, dur, draw, light, dim) => add(s, dur, { fade: 0, draw() { const a = 1 - smooth((this.t / dur - .45) / .55); draw?.(a); }, light() { light?.(1 - smooth((this.t / dur - .3) / .7)); }, dim: dim && (t => dim * (1 - smooth((t / dur - .5) * 2))) });

  // ---- shake: #stage, with the separate `translate`/`rotate` properties so any transform on it is never touched ----
  const shakes = []; let stage = null, stageWas = null, shakeX = 0, shakeY = 0;
  function jolt(power, s, dx = 0, dy = 0) { if (power > 0 && !still() && !document.hidden) shakes.push({ p: clamp(power), s, t: 0, a: rnd(0, 99), dx, dy, dur: 240 + 260 * clamp(power) }); }
  function moveStage(real) {
    if (!shakes.length) { if (stage) settle(); return; }
    if (!stage) { stage = document.getElementById("stage"); if (stage) { stageWas = [stage.style.translate, stage.style.rotate, stage.style.willChange]; stage.style.willChange = "translate, rotate"; } }
    let x = 0, y = 0, r = 0, top = 0, n = 0;
    for (const k of shakes) {
      k.t += real * k.s; const u = k.t / k.dur; if (u >= 1) continue; shakes[n++] = k;
      const e = (1 - u) ** 2 * k.p; if (e <= top) continue; top = e; const t = k.t / 1000, kick = Math.exp(-k.t / 45) * 1.3;   // the strongest one leads, so six at once don't add up
      x = e * 13 * (sin(t * 91 + k.a) * .65 + sin(t * 143 + k.a * 2) * .35 + k.dx * kick); y = e * 13 * (sin(t * 103 + k.a * 3) * .65 + sin(t * 157 + k.a) * .35 + k.dy * kick); r = e * .5 * sin(t * 71 + k.a);
    }
    shakes.length = n; if (!n) return settle();
    shakeX = x * U; shakeY = y * U; if (stage) { stage.style.translate = `${shakeX.toFixed(2)}px ${shakeY.toFixed(2)}px`; stage.style.rotate = `${r.toFixed(3)}deg`; }
  }
  function settle() { if (stage) { stage.style.translate = stageWas[0]; stage.style.rotate = stageWas[1]; stage.style.willChange = stageWas[2]; } stage = null; shakeX = shakeY = 0; }

  // ---- slash ----
  const RN = 22, RX = new Float32Array(RN + 1), RY = new Float32Array(RN + 1), RU = new Float32Array(RN + 1), RV = new Float32Array(RN + 1), RW = new Float32Array(RN + 1);
  // the shape between two offsets of the sampled path, both measured in local blade widths
  function band(lo, hi, extra = 0) { ctx.beginPath(); for (let i = 0; i <= RN; i++) { const o = RW[i] * lo - (RW[i] ? extra : 0); ctx.lineTo(RX[i] + RU[i] * o, RY[i] + RV[i] * o); } for (let i = RN; i >= 0; i--) { const o = RW[i] * hi + (RW[i] ? extra : 0); ctx.lineTo(RX[i] + RU[i] * o, RY[i] + RV[i] * o); } ctx.closePath(); }
  const lens = (l, w) => { ctx.beginPath(); ctx.moveTo(-l, 0); ctx.quadraticCurveTo(l * .1, -w, l, 0); ctx.quadraticCurveTo(-l * .1, w, -l, 0); ctx.fill(); };
  function gash(B, ang, len, w, a) {   // the cut left on the target: dark, red-hot, white
    const c = cos(ang), s = sin(ang); ctx.setTransform(D * c, D * s, -D * s, D * c, B.x * D, B.y * D); ctx.globalAlpha = a;
    ctx.fillStyle = "rgba(20,4,2,.7)"; lens(len * 1.04, w * 2.3); ctx.fillStyle = "#b31d10"; lens(len, w * 1.6); ctx.fillStyle = "#ff7a26"; lens(len * .92, w); ctx.fillStyle = "#fff3cf"; lens(len * .8, w * .5);
  }
  function slash(from, to, o = {}) {
    size(); const n = clamp(+o.n || 1, 1, 20), B = point(to); let A = point(from), d = hypot(B.x - A.x, B.y - A.y); const pierce = !!o.pierce;
    if (d < 40) { A = { x: B.x - 84 * U, y: B.y - 72 * U }; d = 110 * U; }
    const heavy = clamp((n - 1) / 9), wd = U * min(46, 9 + 8.6 * sqrt(n - 1)) * (pierce ? .82 : 1), tx = (B.x - A.x) / d, ty = (B.y - A.y) / d;
    flip = -flip; const side = abs(tx) > .5 ? (tx > 0 ? -1 : 1) : flip, nx = -ty * side, ny = tx * side, bow = clamp(d * .25, 30 * U, 130 * U) * rnd(.85, 1.15);
    const C = { x: (A.x + B.x) / 2 + nx * bow, y: (A.y + B.y) / 2 + ny * bow };
    const wind = 95 + 95 * heavy, travel = 165 + clamp(d / 6, 0, 70), hit = wind + travel, lag = 105 + 55 * heavy;
    const over = clamp((24 * U + wd * 1.3) / d, .05, .6), back = clamp(20 * U / d, .02, .2);
    const head = t => t < 0 ? 0 : t < wind ? -back * smooth(t / wind) : t < hit ? lerp(-back, 1, ((t - wind) / travel) ** 2.1) : 1 + over * (1 - Math.exp((hit - t) / 55));
    const ex = B.x - C.x, ey = B.y - C.y, ed = hypot(ex, ey) || 1, ang = atan2(ey, ex), cut1 = ang + side * .5, len = U * (34 + 15 * sqrt(n) + 34 * heavy);
    const sample = (t0, t1) => { for (let i = 0; i <= RN; i++) { const p = i / RN, t = lerp(t0, t1, p), m = 1 - t; RX[i] = m * m * A.x + 2 * m * t * C.x + t * t * B.x; RY[i] = m * m * A.y + 2 * m * t * C.y + t * t * B.y; let ux = 2 * m * (C.x - A.x) + 2 * t * (B.x - C.x), uy = 2 * m * (C.y - A.y) + 2 * t * (B.y - C.y); const l = hypot(ux, uy) || 1; RU[i] = -uy / l * side; RV[i] = ux / l * side; RW[i] = p ** 1.3 * (1 - p) ** .74 * 2.55; } let l = 0; for (let i = 1; i <= RN; i++) l += hypot(RX[i] - RX[i - 1], RY[i] - RY[i - 1]); const w = min(wd, l * .24); for (let i = 0; i <= RN; i++) RW[i] *= w; };
    const guard = (t, a) => { const k = (.42 + .06 * outBack(t / 120)) * U; put(shield(), B.x, B.y, 0, k, k, a); };
    return perform(o, hit, s => add(s, hit + 420 + 160 * heavy, {
      cue: [
        [wind * .15, () => { if (heavy > .2) for (let i = count(10 * heavy + 4); i--;) { const a = rnd(0, TAU), r = rnd(40, 80) * U; emit(LIGHT, streak(HOT), s, A.x + cos(a) * r, A.y + sin(a) * r, -cos(a) * r * 6, -sin(a) * r * 6, .16, U * .9, { line: true }); } }],
        [hit - (pierce ? 22 : 0), () => { if (pierce) { const k = .48 * U; for (const h of shards()) { const v = rnd(150, 420) * U, a = atan2(h.oy + 8, h.ox - 4), m = rnd(.2, .8); emit(SOLID, h, s, B.x + h.ox * k, B.y + h.oy * k, cos(a) * v * m + ex / ed * v, sin(a) * v * m + ey / ed * v - 60 * U, rnd(.45, .8), k, { g: 1100 * U, drag: 1.3, vr: rnd(-9, 9), vt: rnd(-9, 9), tum: 0 }); } sparks(s, 14, B.x, B.y, BLUE, { v1: 420, life: .4 }); } }],
        [hit, e => {
          jolt(.1 + .13 * sqrt(n - 1) + .3 * heavy, s, ex / ed, ey / ed);
          sparks(s, 13 + min(46, n * 4.6), B.x, B.y, HOT, { dir: ang, spread: 2.3, v0: 160, v1: 560 + 420 * heavy, life: .5 + .2 * heavy, k: 1 + .5 * heavy });
          sparks(s, 6 + 12 * heavy, B.x, B.y, EMBER, { dir: ang + Math.PI, spread: 2.6, v1: 320 + 260 * heavy, life: .42 });
          if (n >= 3) embers(s, 4 + 14 * heavy, B.x, B.y, EMBER, { rx: 20, ry: 20, up: 70, out: 90, life: .9 });
          if (n >= 4) { dust(s, 4 + 5 * heavy, B.x, B.y, { v: 240 + 220 * heavy, flat: .8, k: .42 + .2 * heavy, a: .42, life: .62 }); flakes(s, 4 + 12 * heavy, B.x, B.y, { v: 420, life: .8 }); }
          return 60 * heavy;
        }],
      ],
      dim: heavy > .3 ? t => .42 * heavy * smooth(t / wind) * (1 - smooth((t - hit - 60) / 260)) : null,
      draw(t) {
        if (pierce && t < hit - 22) guard(t, .92 * smooth(t / 90));
        const after = t - hit, a = 1 - smooth((after - 20) / 150);
        if (after >= 0) put(shade(), B.x, B.y, 0, (1.3 + heavy * 1.6) * U, (1.3 + heavy * 1.6) * U, .75 * (1 - after / 300));
        if (t > wind && a > 0) {
          const h = head(t), l = max(-back, head(t - lag)); sample(l, h); base(); ctx.globalAlpha = a;
          const g = (...st) => grad(ctx, RX[0], RY[0], RX[RN], RY[RN], ...st);
          ctx.fillStyle = g("rgba(12,5,3,0)", [.5, "rgba(12,5,3,.5)"], [1, "rgba(12,5,3,.7)"]); band(-.42, .72, 1.6 * U);  ctx.fill();
          ctx.fillStyle = g("rgba(98,104,114,0)", [.4, "rgba(120,128,140,.6)"], [.78, "rgba(212,220,230,.97)"], [1, "#fff"]); band(-.4, .62); ctx.fill();
          ctx.fillStyle = g("rgba(40,44,54,0)", [.5, "rgba(48,54,66,.55)"], [.9, "rgba(76,86,102,.75)"], [1, "rgba(120,130,150,.2)"]); band(-.4, -.02); ctx.fill();
          ctx.fillStyle = g("rgba(255,255,255,0)", [.6, "rgba(255,255,255,.45)"], [1, "#fff"]); band(.02, .08, .2); ctx.fill();
          ctx.fillStyle = g("rgba(150,14,4,0)", [.3, "rgba(196,30,12,.85)"], [.75, "#ff6a1c"], [1, "#ffe2a0"]); band(.42, .74); ctx.fill();
        }
        if (after >= 0) {
          const f = after / (250 + 130 * heavy), op = out3(after / 45), w = U * (3.6 + 1.5 * sqrt(n) + 5 * heavy) * op * max(0, 1 - f) ** 1.4;
          if (f < 1) { gash(B, cut1, len * lerp(.5, 1.12, op) * (1 + f * .12), w, 1); if (n >= 5) { const o2 = after - 45; if (o2 > 0) gash({ x: B.x + 5 * U, y: B.y }, cut1 - side * 1.25, len * .82 * out3(o2 / 45), w * .75, 1); } }
        }
      },
      light(t) {
        const after = t - hit;
        if (t < wind + 60) { const k = smooth(t / wind) * (1 - smooth((t - wind) / 60)), sz = (.42 + .7 * heavy) * U * k; put(star(HOT), A.x - tx * back * d * .5, A.y - ty * back * d * .5, .5 + t / 260, sz, sz, k); put(glow(EMBER), A.x, A.y, 0, sz * 2.2, sz * 2.2, k * .6); }
        const a = 1 - smooth((after - 20) / 150);
        if (t > wind && a > 0) {
          const h = head(t), l = max(-back, head(t - lag)); sample(l, h);
          for (let i = 4; i < RN; i += 3) { const k = (RW[i] / 17 + .16 * U), o = RW[i] * .6; put(glow(EMBER), RX[i] + RU[i] * o, RY[i] + RV[i] * o, 0, k, k, a * .42 * i / RN); }
          const k = (.3 + wd / 60); put(hot(HOT), RX[RN], RY[RN], 0, k, k, a * .85);
        }
        if (after >= 0 && after < 240) {
          const f = after / 240, k = (1 + 1.9 * heavy + .1 * n ** .5) * U * (1 + f * .5); flash(HOT, B.x, B.y, k * (1.15 - .25 * heavy), k * (1.15 - .25 * heavy), (1 - f) ** 2); const w = k * (1.2 - f * .5), z = min(w, 1.5 * U); put(star(HOT), B.x, B.y, cut1 + .5, z, z, (1 - f) ** 1.5); put(flare(HOT), B.x, B.y, cut1, w * .95, w * (.7 - .2 * heavy), (1 - f) ** 1.4);
        }
        if (after >= 0 && n >= 4) ring(B, after / 340, 20, 90 + 110 * heavy, 5 + 7 * heavy, HOT);
      },
    }), s => mark(s, 620, a => { put(shade(), B.x, B.y, 0, 1.6 * U, 1.6 * U, .7 * a); if (pierce) for (const h of shards()) put(h, B.x + h.ox * .56 * U, B.y + h.oy * .56 * U, 0, .46 * U, .46 * U, a); gash(B, cut1, len, U * (3 + 1.4 * sqrt(n) + 4 * heavy), a); if (n >= 5) gash(B, cut1 - side * 1.25, len * .8, U * (3 + 4 * heavy), a); }, a => put(glow(EMBER), B.x, B.y, 0, (1.6 + heavy) * U, (1.6 + heavy) * U, a * .8)));
  }
  function ring(at, f, r0, r1, w, rgb, flat = 1) { if (f < 0 || f >= 1) return; const k = lerp(r0, r1, out3(f)) * U / 58; put(shock(rgb), at.x, at.y, flat < 1 ? 0 : f, k, k * flat, (1 - f) ** 1.8 * min(1, w / 7)); }
  // a flash that dies by shrinking and cooling, never by going grey
  const flash = (rgb, x, y, kx, ky, f) => { if (f > 0) { put(glow(rgb), x, y, 0, kx * 1.15, ky * 1.15, f); put(hot(rgb), x, y, 0, kx * (.25 + .75 * f), ky * (.25 + .75 * f), min(1, f * 2.2)); } };

  // ---- block ----
  function block(at, o = {}) {
    size(); const P = point(at), hit = 130, k0 = .56 * U;
    const outline = (k, a, rgb) => put(ripple(rgb), P.x, P.y, 0, k * .7, k * .7, a);
    return perform(o, 260, s => add(s, 760, {
      cue: [[hit, () => {
        jolt(.16, s);
        for (let i = count(26); i--;) { const a = rnd(0, TAU), c = cos(a), n = sin(a), v = rnd(180, 430) * U; emit(LIGHT, streak(i % 3 ? BLUE : ICE), s, P.x + c * 30 * U, P.y + n * 34 * U, c * v, n * v, rnd(.25, .55), U * rnd(.8, 1.3), { drag: 3.4, g: 420 * U, line: true }); }
        return 28;
      }]],
      draw(t) {
        let k, a = 1;
        if (t < hit) { const u = t / hit; k = lerp(1.5, .96, u * u); a = smooth(u * 1.7); }   // it drops into place…
        else { const u = (t - hit) / 1000; k = 1 - .15 * Math.exp(-u * 9) * cos(u * 34); a = 1 - smooth((t - 430) / 300); }   // …gives, and springs back
        put(shade(), P.x, P.y + 4, 0, 1.75 * U, 1.9 * U, a * .6); put(shield(), P.x, P.y, 0, k0 * k, k0 * k, a);
      },
      light(t) {
        const u = t - hit; if (u < 0) return; const f = u / 460;
        if (f < 1) { outline(k0 * lerp(1, 2.15, out3(f)), (1 - f) ** 1.3, BLUE); }
        const f2 = (u - 70) / 420; if (f2 > 0 && f2 < 1) outline(k0 * lerp(1, 1.65, out3(f2)), (1 - f2) ** 1.4 * .7, ICE);
        const fl = 1 - u / 170; if (fl > 0) { flash(BLUE, P.x, P.y, 2.1 * U, 2.1 * U, fl * fl); put(star(ICE), P.x, P.y - 6 * U, 0, 1.6 * U * (1.3 - fl * .4), 1.2 * U, fl); outline(k0, fl, ICE); }
        put(glow(BLUE), P.x, P.y, 0, 2.6 * U, 2.6 * U, .4 * (1 - smooth(u / 420)));
      },
    }), s => mark(s, 640, a => { put(shade(), P.x, P.y, 0, 1.75 * U, 1.9 * U, a * .6); put(shield(), P.x, P.y, 0, k0, k0, a); }, a => { put(glow(BLUE), P.x, P.y, 0, 2.4 * U, 2.4 * U, a * .5); }));
  }

  // ---- coins ----
  function drawCoin(x, y, r, th, ax, a) {
    const m = cos(th), e = r * .24 * abs(sin(th)), f = max(.05, abs(m)), c = cos(ax) * D, s = sin(ax) * D; ctx.setTransform(c, s, -s, c, x * D, y * D); ctx.globalAlpha = a;
    if (e > .6) {
      ctx.fillStyle = "#2f1c05"; ctx.beginPath(); ctx.ellipse(0, e / 2, r * 1.03, r * f * 1.03, 0, 0, TAU); ctx.rect(-r * 1.03, -e / 2, r * 2.06, e); ctx.fill();
      ctx.fillStyle = "#a87825"; ctx.beginPath(); ctx.ellipse(0, e / 2 - .6, r * .97, r * f * .97, 0, 0, TAU); ctx.rect(-r * .97, -e / 2, r * 1.94, e - .6); ctx.fill();
      ctx.lineWidth = .8; ctx.strokeStyle = "rgba(255,232,160,.6)"; ctx.beginPath(); for (let i = -4; i <= 3; i++) { const px = sin(i * .36 + .1) * r * .96, py = cos(i * .36 + .1) * r * f * .94; ctx.moveTo(px, py - e / 2 + .5); ctx.lineTo(px, py + e / 2 - 1.4); } ctx.stroke();
    }
    ctx.transform(1, 0, 0, f, 0, -e / 2); ctx.drawImage(coin(m > 0 ? 0 : 1).img, -r * 1.05, -r * 1.05, r * 2.1, r * 2.1);
  }
  function coins(from, to, n = 1, o = {}) {
    if (typeof n === "object" && n) { o = n; n = o.n; } size(); n = +n; if (n === 0) return Promise.resolve(); n = max(1, n || 1);
    const A = point(from), B = point(to), k = min(14, Math.round(n)), d = hypot(B.x - A.x, B.y - A.y), T = 400 + clamp(d / 8, 0, 60), gap = min(58, 400 / max(1, k - 1)), r0 = 11.5 * U * (n > 14 ? 1.15 : 1), spread = min(16, 4 + k * 1.2) * U;
    const list = Array.from({ length: k }, (_, i) => { const x0 = A.x + rnd(-1, 1) * spread * .8, y0 = A.y + rnd(-1, 1) * spread * .5, x1 = B.x + rnd(-1, 1) * spread, y1 = B.y + rnd(-1, 1) * spread * .6; return { at: i * gap + (i ? rnd(-12, 12) : 0), x0, y0, x1, y1, h: max(22 * U, min((46 + rnd(0, 34)) * U + d * .15, min(y0, y1) - 16)), th: rnd(0, TAU), w: (random() < .5 ? -1 : 1) * rnd(11, 17), ax: rnd(-.5, .5), wa: rnd(-1.4, 1.4), r: r0 * rnd(.92, 1.08), down: false }; });
    const total = max(...list.map(c => c.at)) + T;
    return perform(o, min(890, total), s => add(s, total + 260, {
      step(t) { for (const c of list) if (!c.down && t >= c.at + T) { c.down = true; c.near = Math.round((c.th + c.w * T / 1000) / Math.PI) * Math.PI; sparks(s, 3, c.x1, c.y1 + c.r * .5, STRAW, { dir: -Math.PI / 2, spread: 2.6, v0: 60, v1: 230, life: .3, k: .75 }); emit(LIGHT, star(STRAW), s, c.x1, c.y1, 0, 0, .16, .4 * U, { rot: rnd(0, 1), grow: -.6 }); } },
      draw(t) {
        for (const c of list) {
          const u = (t - c.at) / T; if (u < 0) continue; let x, y, th, k2 = 1, a = 1, ax = c.ax + c.wa * min(u, 1) * T / 1000;
          if (u < 1) { x = lerp(c.x0, c.x1, u); y = lerp(c.y0, c.y1, u) - 4 * c.h * u * (1 - u); th = c.th + c.w * u * T / 1000; k2 = min(1, .3 + (t - c.at) / 70) * (1 + .32 * 4 * u * (1 - u)); }
          else { const v = (t - c.at - T) / 230; if (v >= 1) continue; x = c.x1; y = c.y1 - 4 * 10 * U * v * (1 - v) + 3 * v; th = lerp(c.th + c.w * T / 1000, c.near + .5, out3(v * 1.6)); a = 1 - smooth((v - .45) / .55); k2 = 1 - .25 * v; }
          c.x = x; c.y = y; c.c = cos(th); c.a = a; c.k = k2; drawCoin(x, y, c.r * k2, th, ax, a);
        }
      },
      light(t) {
        for (const c of list) if (t >= c.at && c.a > 0 && t < c.at + T + 230) { put(glow(HOT), c.x, c.y, 0, .8 * U, .8 * U, .16 * c.a); const g = max(0, abs(c.c) - .82) / .18; if (g > 0) put(star(STRAW), c.x - c.r * .35, c.y - c.r * .4, .4, .5 * U * g, .5 * U * g, g * .9 * c.a); }
        const f = (t - T) / (total - T + 180); if (f > 0 && f < 1) put(glow(STRAW), B.x, B.y, 0, 1.6 * U, 1.6 * U, .4 * sin(f * Math.PI));
      },
    }), s => { const m = min(5, k); mark(s, 620, a => { put(shade(), B.x, B.y, 0, 1.3 * U, 1.1 * U, a * .5); for (let i = 0; i < m; i++) drawCoin(B.x + (i - (m - 1) / 2) * 11 * U, B.y - (i % 2) * 6 * U, 11 * U, .45, 0, a); }, a => put(glow(STRAW), B.x, B.y, 0, 1.7 * U, 1.7 * U, a * .5)); });
  }

  // ---- hearts lost, hearts gained ----
  const fan = (P, k, gap) => Array.from({ length: k }, (_, i) => { const u = i - (k - 1) / 2; return { x: P.x + u * gap * U, y: P.y + u * u * 2.4 * U - (k > 1 ? 4 : 0) * U, i, off: false }; });
  function hearts(at, n = 1, o = {}) {
    if (typeof n === "object" && n) { o = n; n = o.n; } size(); if (+n === 0) return Promise.resolve(); n = max(1, +n || 1);
    const P = point(at), k = min(6, Math.round(n)), z = (.66 + (n > 6 ? .14 : 0) + (k === 1 ? .12 : 0)) * U, list = fan(P, k, k > 4 ? 25 : 32), gap = 42, brk = 230, total = brk + gap * (k - 1);
    return perform(o, total + 40, s => add(s, total + 60, {
      step(t) {
        for (const h of list) if (!h.off && t >= brk + h.i * gap) {
          h.off = true; halves().forEach((p, i) => { const sd = i ? 1 : -1; emit(SOLID, p, s, h.x + (p.ox + sd * 2) * z, h.y + p.oy * z, sd * rnd(45, 95) * U, -rnd(90, 170) * U, .85, z, { g: 1150 * U, vr: sd * rnd(1.6, 4), drag: .4 }); });
          for (let i = count(6); i--;) emit(SOLID, cutlet(i), s, h.x, h.y + rnd(-9, 9) * U, rnd(-150, 150) * U, rnd(-240, -30) * U, rnd(.4, .7), rnd(.5, 1) * U, { g: 1200 * U, vr: rnd(-12, 12), vt: 9 });
          sparks(s, 5, h.x, h.y, RED, { v1: 260, life: .35, k: .8 }); emit(LIGHT, hot(RED), s, h.x, h.y, 0, 0, .15, 1.1 * U, { grow: -.7 });
        }
      },
      draw(t) {
        for (const h of list) {
          const u = t - h.i * gap; if (h.off || u < 0) continue; const shiver = smooth((u - 110) / 120), x = h.x + sin(u * .19) * 1.8 * U * shiver, k2 = z * outBack(u / 120) * (1 + .08 * shiver);
          put(shade(), x, h.y + 3 * U, 0, 1.05 * U, 1 * U, .55 * min(1, u / 90)); put(heart(), x, h.y, 0, k2, k2, min(1, u / 50));
          if (u > 120) { const c = clamp((u - 120) / 85); ctx.lineJoin = "round"; ctx.save(); heartPath(ctx, 24); ctx.clip(); crackPath(ctx, .15 + .85 * c); ctx.globalAlpha = 1; ctx.lineWidth = 4.4; ctx.strokeStyle = "#220403"; ctx.stroke(); ctx.lineWidth = 1.5; ctx.strokeStyle = "#ffd9b0"; ctx.stroke(); ctx.restore(); }
        }
      },
    }), s => mark(s, 640, a => list.forEach(h => { put(shade(), h.x, h.y, 0, 1.1 * U, 1.1 * U, a * .55); halves().forEach((p, i) => { const sd = i ? 1 : -1; put(p, h.x + (p.ox + sd * 3.5) * z, h.y + p.oy * z, sd * .14, z, z, a); }); })));
  }
  const cutlet = i => memo("cutlet" + (i % 3), () => sheet(12, 12, c => { c.beginPath(); for (let k = 0; k < 4; k++) c.lineTo(cos(k * 1.6 + i) * rnd(3, 6), sin(k * 1.6 + i) * rnd(2, 5)); c.closePath(); c.fillStyle = ["#d23a2b", "#8f1a14", "#c98a45"][i % 3]; c.fill(); c.lineWidth = .9; c.strokeStyle = "#240504"; c.stroke(); }));

  function heal(at, n = 1, o = {}) {
    if (typeof n === "object" && n) { o = n; n = o.n; } size(); if (+n === 0) return Promise.resolve(); n = max(1, +n || 1);
    const P = point(at), k = min(4, Math.round(n)), list = fan(P, k, 30), z = .62 * U, wide = (18 + k * 9) * U;
    const mote = s => emit(LIGHT, random() < .3 ? hot(STRAW) : hot(LEAF), s, P.x + rnd(-1, 1) * wide, P.y + rnd(8, 34) * U, 0, -rnd(50, 130) * U, rnd(.55, 1), U * rnd(.1, .26), { sway: rnd(10, 26), ph: rnd(0, TAU), drag: .7, fadeIn: .12, tw: 1 });
    return perform(o, 430, s => { let owed = 0; const rate = count(12 + min(16, n * 4)) / 420; add(s, 900, {
      step(t, d) { if (t < 420) for (owed += d * rate; owed >= 1; owed--) mote(s); },
      behind(t) { const a = sin(clamp(t / 800) * Math.PI); put(glow(LEAF), P.x, P.y + 8 * U, 0, wide / 18, wide / 20, .55 * a); put(glow(LEAF), P.x, P.y + 26 * U, 0, wide / 15, .5 * U, .6 * a); },
      draw(t) { for (const h of list) { const u = t - h.i * 60; if (u < 0) continue; const a = min(1, u / 110) * (1 - smooth((t - 600) / 280)), y = h.y + lerp(24, -10, out3(u / 520)) * U, b = 1 + .16 * Math.exp(-(((u - 400) / 70) ** 2)), kk = z * (.5 + .5 * out3(u / 260)) * b; put(shade(), h.x, y + 2, 0, .95 * U, .9 * U, a * .45); put(heart(), h.x, y, 0, kk, kk, a); h.y1 = y; h.a = a; } },
      light(t) { for (const h of list) if (h.a) { put(glow(LEAF), h.x, h.y1, 0, 1.25 * U, 1.25 * U, h.a * .34); const f = 1 - abs(t - h.i * 60 - 410) / 130; if (f > 0) put(star(STRAW), h.x - 5 * U, h.y1 - 6 * U, .3, .6 * U * f, .6 * U * f, f); } },
    }); }, s => mark(s, 640, a => list.forEach(h => { put(shade(), h.x, h.y, 0, U, U, a * .5); put(heart(), h.x, h.y, 0, z, z, a); }), a => put(glow(LEAF), P.x, P.y, 0, wide / 14, 2.2 * U, a * .7)));
  }

  // ---- burn: the element's own clip-path is eaten away; the canvas draws char, ember line, flames and ash along the same edge ----
  function burn(el, o = {}) {
    if (!el?.style) return Promise.resolve(); if (burning.has(el)) return burning.get(el);
    size(); const was = { clip: el.style.clipPath, op: el.style.opacity, tr: el.style.transition }; let gone = false;
    const done = () => { if (gone) return; gone = true; el.style.visibility = "hidden"; el.style.clipPath = was.clip; el.style.opacity = was.op; el.style.transition = was.tr; burning.delete(el); };
    const rc = el.getBoundingClientRect(); if (!rc.width || !rc.height) { done(); return Promise.resolve(); }
    const T = 700, N = 34, w = el.offsetWidth || rc.width, h = el.offsetHeight || rc.height, tilt = (random() < .5 ? -1 : 1) * rnd(.2, .34), ph = [rnd(0, TAU), rnd(0, TAU), rnd(0, TAU)], jag = Float32Array.from({ length: N + 1 }, () => rnd(-.011, .011)), speed = h * 1.68 / (T / 1000), ys = new Float32Array(N + 1);
    // the element may sit at an angle in a fan: follow its own frame of reference
    let M = new DOMMatrix(); for (let e = el; e && e !== document.documentElement; e = e.parentElement) { const cs = getComputedStyle(e); let m = new DOMMatrix(); if (cs.scale && cs.scale !== "none") { const [a, b = a] = cs.scale.split(" ").map(Number); m.scaleSelf(a, b); } if (cs.rotate && cs.rotate !== "none") m = new DOMMatrix().rotate(parseFloat(cs.rotate) || 0).multiply(m); if (cs.transform && cs.transform !== "none") try { m.multiplySelf(new DOMMatrix(cs.transform)); } catch (x) {} M = m.multiply(M); }
    let cx = 0, cy = 0; const locate = () => { const r = el.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; }; locate();
    const local = () => ctx.setTransform(D * M.a, D * M.b, D * M.c, D * M.d, D * (cx - M.a * w / 2 - M.c * h / 2), D * (cy - M.b * w / 2 - M.d * h / 2));
    const toX = (x, y) => cx + M.a * (x - w / 2) + M.c * (y - h / 2), toY = (x, y) => cy + M.b * (x - w / 2) + M.d * (y - h / 2);
    const front = t => { const u = clamp(t / T), p = lerp(u, u * u, .3); for (let i = 0; i <= N; i++) { const x = i / N; ys[i] = h * (1.32 - p * 1.68 + tilt * (x - .5) + .05 * sin(x * 7 + ph[0] + p * 3) + .026 * sin(x * 17 + ph[1] - p * 6) + .011 * sin(x * 41 + ph[2] + p * 9) + jag[i]); } };
    const edge = dy => { ctx.beginPath(); for (let i = 0; i <= N; i++) ctx.lineTo(i / N * w, ys[i] + dy); };
    const live = f => { local(); ctx.save(); ctx.beginPath(); ctx.rect(-1, -1, w + 2, h + 2); ctx.clip(); f(); ctx.restore(); };
    const kept = () => { edge(0); ctx.lineTo(w + 9, -9); ctx.lineTo(-9, -9); ctx.closePath(); };
    const job = perform(o, T, s => { el.style.transition = "none"; let owed = 0; add(s, T, {
      step(t, d) {
        if (gone) { this.t = this.dur; return; } front(t); locate();
        let c = `polygon(-40px -40px,${w + 40}px -40px,${w + 40}px ${ys[N].toFixed(1)}px`; for (let i = N; i >= 0; i--) c += `,${(i / N * w).toFixed(1)}px ${ys[i].toFixed(1)}px`; el.style.clipPath = c + `,-40px ${ys[0].toFixed(1)}px)`;
        for (owed += d * .24 * q * clamp(w / 90, .5, 1.8); owed >= 1; owed--) {
          const i = random() * N | 0, y = ys[i]; if (y < 0 || y > h) continue; const x = toX((i + random()) / N * w, y), yy = toY(i / N * w, y), r = random();
          if (r < .5) emit(LIGHT, flame(), s, x, yy - 8 * U, rnd(-14, 14), -speed * rnd(.75, 1.2), rnd(.12, .24), U * rnd(.35, .95), { tall: rnd(.9, 1.5), rot: rnd(-.22, .22), life: min(rnd(.12, .24), (T - t) / 1000 + .05), grow: -.55, fadeIn: .035, a: .9 });
          else if (r < .74) emit(LIGHT, hot(r < .6 ? HOT : EMBER), s, x, yy, rnd(-40, 40) * U, -rnd(50, 190) * U, rnd(.4, 1.1), U * rnd(.07, .17), { sway: rnd(20, 60), ph: rnd(0, TAU), drag: .8, tw: 1 });
          else if (r < .93) emit(SOLID, ash(r < .8 ? 3 : i), s, x, yy, rnd(-40, 40) * U, -rnd(30, 120) * U, rnd(.6, 1.2), U * rnd(.35, .85), { sway: rnd(20, 60), ph: rnd(0, TAU), drag: .8, vr: rnd(-4, 4), vt: rnd(3, 9), g: 30 });
          else emit(SMOKE, smoke(2), s, x, yy, rnd(-10, 10), -rnd(40, 80) * U, rnd(.6, 1), U * rnd(.2, .34), { grow: 1.6, rot: rnd(0, 6), vr: rnd(-1, 1), a: .4, fadeIn: .1 });
        }
      },
      draw() {
        if (gone) return; live(() => { ctx.save(); kept(); ctx.clip(); ctx.lineJoin = "round"; for (const [lw, st] of [[70, "rgba(70,26,6,.1)"], [58, "rgba(60,22,6,.13)"], [47, "rgba(48,16,5,.17)"], [37, "rgba(36,12,4,.22)"], [28, "rgba(24,8,3,.3)"], [20, "rgba(14,5,2,.42)"], [12, "rgba(8,3,1,.7)"]]) { edge(0); ctx.lineWidth = lw; ctx.strokeStyle = st; ctx.stroke(); } ctx.restore();
          ctx.lineJoin = "round"; edge(0); ctx.lineWidth = 3.4; ctx.strokeStyle = "#c8330a"; ctx.stroke(); edge(.6); ctx.lineWidth = 1.6; ctx.strokeStyle = "#ff8a2c"; ctx.stroke(); ctx.setLineDash([9, 5, 17, 11, 4, 8]); ctx.lineDashOffset = this.t * .09; edge(.8); ctx.lineWidth = 1.5; ctx.strokeStyle = "#fff0bf"; ctx.stroke(); ctx.setLineDash([]); });
      },
      light(t) {
        if (gone) return; const fl = .8 + .2 * sin(t * .06); live(() => { for (const [lw, a] of [[40, .06], [28, .08], [18, .11], [10, .17], [5, .25]]) { edge(-2); ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.strokeStyle = `rgba(255,84,18,${a * fl})`; ctx.stroke(); } });
        for (let i = 1; i < N; i += 5) if (ys[i] > 0 && ys[i] < h) put(glow(EMBER), toX(i / N * w, ys[i]), toY(i / N * w, ys[i]), 0, 1.3 * U, 1.3 * U, .3 * fl);
      },
    }); }, s => { el.style.transition = "none"; add(s, 180, { step(t) { if (!gone) el.style.opacity = String(max(0, 1 - t / 170)); } }); }, done);
    if (!gone) { burning.set(el, job); } return job;
  }

  // ---- knockout ----
  function knockout(at, o = {}) {
    size(); const P = point(at), slam = 170, z = .5 * U, dir = P.x > W * .62 ? -1 : P.x < W * .38 ? 1 : random() < .5 ? -1 : 1, ground = P.y + 40 * U, y0 = P.y - 28 * U;
    const g = 1700 * U, vy = -330 * U, t1 = (-vy + sqrt(vy * vy + 2 * g * (ground - y0))) / g, land = slam + t1 * 1000, b = [t1, .26, .13];
    return perform(o, min(880, land), s => add(s, land + 1050, {
      cue: [
        [20, () => { for (let i = count(14); i--;) { const a = rnd(0, TAU), r = rnd(50, 95) * U; emit(SOLID, ash(i), s, P.x + cos(a) * r, P.y + sin(a) * r, -cos(a) * r * 5.5, -sin(a) * r * 5.5, .17, U * rnd(.3, .6), { vr: 6, fadeIn: .06 }); } }],
        [slam, () => {
          jolt(.75, s, 0, 1); dust(s, 13, P.x, P.y + 22 * U, { v: 430, flat: .3, k: .55, a: .62, life: 1 }); dust(s, 9, P.x, P.y + 6 * U, { v: 170, flat: .5, k: .7, a: .6, up: 190, life: 1.15, tone: 1 });
          flakes(s, 26, P.x, P.y, { v: 460, up: 190, life: 1.3, k: 1.1 }); sparks(s, 14, P.x, P.y + 10 * U, EMBER, { dir: -Math.PI / 2, spread: 3.6, v0: 120, v1: 520, life: .6 }); embers(s, 12, P.x, P.y, EMBER, { rx: 30, ry: 16, up: 90, out: 70, life: 1.3, k: .13 }); return 55;
        }],
        [land, () => { jolt(.22, s, 0, 1); dust(s, 5, P.x + dir * 58 * U, ground + 6 * U, { v: 130, flat: .3, k: .26, a: .55, life: .55 }); sparks(s, 6, P.x + dir * 58 * U, ground, STRAW, { dir: -Math.PI / 2, spread: 2.8, v1: 260, life: .3, k: .8 }); }],
      ],
      dim: t => .34 * smooth(t / slam) * (1 - smooth((t - slam - 200) / 500)),
      draw(t) {
        put(shade(), P.x, P.y + 6 * U, 0, 2.6 * U * smooth(t / slam), 2.2 * U * smooth(t / slam), .85 * (1 - smooth((t - slam - 150) / 700)));
        let x = P.x, y = y0, r = 0, a = 1;
        if (t < slam) { const u = t / slam; y = y0 - 5 * U * smooth(u); r = sin(t * .11) * .1 * u + dir * .16 * u * u; a = smooth(u * 2.4); }
        else {   // thrown, falls, bounces twice, lies on its side
          let v = (t - slam) / 1000; const lie = dir * 1.92;
          if (v < b[0]) { x += dir * 58 * U * v / b[0]; y = y0 + vy * v + g * v * v / 2; r = lerp(dir * .16, dir * 2.2, (v / b[0]) ** 1.3); }
          else { v -= b[0]; x += dir * 58 * U; let hop = 0; if (v < b[1]) { hop = 14; x += dir * 16 * U * v / b[1]; r = lerp(dir * 2.2, dir * 1.7, v / b[1]); hop *= 4 * (v / b[1]) * (1 - v / b[1]); } else { v -= b[1]; x += dir * 16 * U; const u = min(1, v / b[2]); hop = 4 * 4 * u * (1 - u); x += dir * 4 * U * out3(v * 4); r = lie + (dir * 1.7 - lie) * Math.exp(-v * 11) * cos(v * 26); } y = ground - hop * U; }
          a = 1 - smooth((t - land - 640) / 380);
        }
        if (t > slam) put(shade(), x, ground + 16 * U, 0, 1.2 * U, .28 * U, .7 * a * clamp(1 - (ground - y) / (110 * U), .15, 1));
        put(crownSpr(), x, y, r, z, z, a);
      },
      light(t) { const u = t - slam; if (u < 0) return; const f = 1 - u / 200; if (f > 0) flash(EMBER, P.x, P.y + 12 * U, 3 * U, 2 * U, f * f); ring({ x: P.x, y: P.y + 24 * U }, u / 420, 18, 150, 9, [210, 150, 100], .32); },
    }), s => mark(s, 900, a => { put(shade(), P.x, P.y, 0, 2.4 * U, 2.2 * U, .85 * a); put(smoke(1), P.x, P.y + 16 * U, 0, 1.1 * U, .55 * U, .7 * a); put(crownSpr(), P.x, P.y + 8 * U, dir * 1.92, z, z, a); }));
  }

  // ---- crown: the win ----
  function crown(at, faction, o = {}) {
    if (faction && typeof faction === "object") { o = faction; faction = o.faction; } size(); const at0 = point(at), key = String(faction || "").toLowerCase(), F = FACTION[key] || STRAW, set = 780, z = .92 * U, half = 74 * z, P = { x: max(half, min(W - half, at0.x)), y: at0.y }, drop = min(230 * U, P.y + 70 * U), R = .9 + max(W, H) / 900;
    const rays = Array.from({ length: 13 }, (_, i) => ({ a: (i + rnd(-.3, .3)) / 13 * TAU, l: rnd(.72, 1.25), w: rnd(.55, 1.4), v: rnd(-.06, .06) + .07, p: rnd(0, TAU) }));
    const height = t => { if (t < set) { const u = t / set; return u < .78 ? lerp(drop, 15 * U, out3(u / .78)) : 15 * U * (1 - ((u - .78) / .22) ** 2); } const v = (t - set) / 1000; return abs(sin(v * 17)) * 5 * U * Math.exp(-v * 9); };
    const light = (t, k) => { for (const r of rays) { const l = R * r.l * U * (.75 + .25 * k), a = r.a + r.v * t / 1000, m = 150 * l; put(ray(r.w > 1 ? STRAW : F), P.x + cos(a) * m, P.y + sin(a) * m, a, l, r.w * U * (.9 + .3 * k), k * (.72 + .28 * sin(t / 230 + r.p))); } put(glow(F), P.x, P.y, 0, 5.5 * U, 5.5 * U, k * .5); };
    return perform(o, 800, s => { let owed = 0; add(s, 3000, {
      dim: t => .52 * smooth(t / 260) * (1 - smooth((t - 1900) / 900)),
      cue: [[set, () => {
        jolt(.42, s, 0, 1); const y = P.y + 30 * U; sparks(s, 30, P.x, y, F, { dir: -Math.PI / 2, spread: 5.2, v0: 180, v1: 640, life: .8, k: 1.3 }); sparks(s, 14, P.x, y, STRAW, { v1: 480, life: .6 });
        embers(s, 26, P.x, P.y, F, { rx: 60, ry: 30, up: 120, out: 130, life: 1.7, k: .2 }); dust(s, 6, P.x, y + 8 * U, { v: 260, flat: .25, k: .36, a: .35, life: .8 }); return 45;
      }]],
      step(t, d) { if (t < 1900) for (owed += d * (t < set ? .022 : .04) * q; owed >= 1; owed--) emit(LIGHT, hot(random() < .72 ? F : STRAW), s, P.x + rnd(-120, 120) * U, P.y + rnd(20, 120) * U, rnd(-14, 14), -rnd(50, 150) * U, rnd(.9, 1.8), U * rnd(.08, .2), { sway: rnd(14, 44), ph: rnd(0, TAU), fadeIn: .2, tw: 1 }); },
      behind(t) { const k = t < set ? .5 * smooth(t / 500) : lerp(1, .78, smooth((t - set) / 300)); light(t, k * (1 - smooth((t - 1800) / 1100))); },
      draw(t) { const y = P.y - height(t), sq = t > set ? 1 - .1 * Math.exp((set - t) / 60) * cos((t - set) / 28) : 1, a = smooth(t / 200) * (1 - smooth((t - 2350) / 600)); put(shade(), P.x, P.y + 40 * U, 0, 2.2 * U, .5 * U, a * .7 * smooth(t / set)); put(crownSpr(), P.x, y + (1 - sq) * 40 * U, sin(t / 300) * .035 * (1 - clamp(t / set)), z * (2 - sq), z * sq, a); this.y = y; this.a = a; },
      light(t) {
        const u = t - set; if (u > 0) { const f = 1 - u / 260; if (f > 0) { flash(F, P.x, P.y + 10 * U, 4.4 * U, 3.2 * U, f * f); put(star(STRAW), P.x, P.y + 6 * U, 0, 4 * U * (1.2 - f * .4), 1.6 * U, f); } ring({ x: P.x, y: P.y + 32 * U }, u / 560, 40, 230, 8, F, .34); ring(P, (u - 60) / 700, 40, 210, 3.5, STRAW); }
        [[0, -42], [-34, -36], [62, -24], [0, 41]].forEach(([x, y], i) => { const f = 1 - abs(((t + i * 310) % 900) - 130) / 130; if (f > 0 && t > 150) put(star(STRAW), P.x + x * z, this.y + y * z, .3, .7 * U * f, .7 * U * f, f * (this.a || 0)); });
      },
    }); }, s => { const e = mark(s, 1700, a => put(crownSpr(), P.x, P.y, 0, z, z, a), a => { for (const r of rays) { const l = R * r.l * U, m = 150 * l; put(ray(r.w > 1 ? STRAW : F), P.x + cos(r.a) * m, P.y + sin(r.a) * m, r.a, l, r.w * U, a * .6); } put(glow(F), P.x, P.y, 0, 5 * U, 5 * U, a * .5); }, .5); e.behind = e.light; e.light = null; });
  }

  // ---- small things ----
  const paint = document.createElement("canvas").getContext("2d");
  function rgbOf(c) {
    if (Array.isArray(c)) return c.slice(0, 3); c = String(c || "").trim(); const f = FACTION[c.toLowerCase()]; if (f || !c) return f || STRAW;
    const v = /^var\((--[\w-]+)/.exec(c) || /^(--[\w-]+)$/.exec(c); if (v) c = getComputedStyle(document.documentElement).getPropertyValue(v[1]).trim();
    paint.fillStyle = "#ffd684"; paint.fillStyle = c; const s = paint.fillStyle; return s[0] === "#" ? [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)) : s.match(/[\d.]+/g).slice(0, 3).map(Number);
  }
  function spark(at, colour, o = {}) {
    size(); const P = point(at), c = rgbOf(colour);
    return perform(o, 130, s => { sparks(s, 13, P.x, P.y, c, { v0: 90, v1: 340, life: .45, g: 600 }); embers(s, 3, P.x, P.y, c, { life: .6 }); add(s, 220, { light(t) { const f = 1 - t / 220; flash(c, P.x, P.y, 1.1 * U, 1.1 * U, f * f); put(star(c), P.x, P.y, .4, U * (1.2 - f * .5), U * (1.2 - f * .5), f); } }); },
      s => mark(s, 420, null, a => { put(hot(c), P.x, P.y, 0, U, U, a * .8); put(star(c), P.x, P.y, 0, U, U, a); }));
  }
  function shake(power = .5, o = {}) { power = clamp(+power || 0); if (!power) return Promise.resolve(); return perform(o, 140, s => jolt(power, s, 0, 1), null); }
  function confetti(o = {}) {
    size(); const total = clamp(W * H / 6200, 46, 110) * q, span = 1700;
    return perform(o, 500, s => { let owed = 8; add(s, span, { step(t, d) {
      for (owed += d * total / span; owed >= 1; owed--) {
        const f = { drag: 1.1, rot: rnd(0, TAU), vr: rnd(-2, 2), tum: rnd(0, TAU), vt: rnd(3, 7) * (random() < .5 ? -1 : 1), sway: rnd(30, 85) * U, ph: rnd(0, TAU) }, depth = rnd(.6, 1.15);
        if (random() < .74) emit(SOLID, leaf(random() * 6 | 0), s, rnd(-20, W + 20), -14, rnd(-30, 30), rnd(60, 150) * U, rnd(2.6, 4), depth * U * .85, { ...f, g: 150 * depth * U, shine: glow(STRAW) });
        else emit(SOLID, pennant(pick(["helmet", "castle", "chest"])), s, rnd(0, W), -24, rnd(-20, 20), rnd(80, 160) * U, rnd(2.6, 3.8), depth * U, { ...f, vt: f.vt * .5, rot: rnd(-.7, .7), vr: rnd(-.8, .8), g: 180 * depth * U });
      }
    } }); }, s => mark(s, 900, a => { for (let i = 0; i < 26; i++) put(i % 5 ? leaf(i % 6) : pennant(["helmet", "castle", "chest"][i % 3]), (i * .7549 % 1) * W, (.03 + (i * .5698 % 1) * .4) * H, i * 1.7, U * .9, U * .9, a * .9); }));
  }
  function clear() {
    for (const b of [...pending]) b.end();
    shakes.length = 0; settle(); effects.length = 0; for (const L of LAYERS) { for (const p of L) if (pool.length < CAP) pool.push(p); L.length = 0; } alive = 0; if (raf) sleep(); return Promise.resolve();
  }

  // draw the sprites ahead of time, a few at a time, so the first hit doesn't stutter
  const warm = [heart, halves, shield, shards, crownSpr, () => coin(0), () => coin(1), flame, shade, () => smoke(0), () => smoke(1), () => smoke(2), () => [0, 1, 2, 3].map(ash), () => [HOT, EMBER, STRAW, BLUE, ICE, RED].map(streak), () => [HOT, EMBER, STRAW, BLUE, RED, LEAF].map(hot), () => [HOT, EMBER, STRAW, BLUE, LEAF].map(glow), () => [HOT, STRAW, ICE].map(star)];
  const idle = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 2000 }) : f => setTimeout(f, 60);
  (function next() { const f = warm.shift(); if (f) idle(() => { try { f(); } catch (e) {} next(); }); })();
  canvas.style.visibility = "hidden";
  return { slash, block, coins, hearts, heal, burn, knockout, crown, spark, shake, confetti, clear };
}

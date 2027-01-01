// Folio: the classic table with an old chart of the realm spread over its middle, and a scribe at work on it.
// Blows are strokes of red ink that stay until the cards are cleared, a number that changes is struck through with the new one beside it,
// wax seals what has been decided, and the lords speak on ribbons.
import { mountTable, el, esc, clamp, heartsHtml, goldHtml } from "../table.js";
import { Board } from "../board.js";
import { statIcon } from "../cards.js";

// ---------- the pen: the same hand that drew the campaign's map (js/campaign.js) ----------
const INK = "#3b2413", RED = "#8f2116";
let rn = null; const seed = n => { let s = n >>> 0; rn = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }; seed(7);
const jit = a => (rn() - .5) * 2 * a;
function trace(pts, amp = .7, close) {
  const src = close ? [...pts, pts[0]] : pts; let d = "";
  src.forEach(([x, y], i) => { if (!i) { d = `M${x.toFixed(1)} ${y.toFixed(1)}`; return; } const [a, b] = src[i - 1], n = Math.max(1, Math.round(Math.hypot(x - a, y - b) / 9)); for (let k = 1; k <= n; k++) { const t = k / n, e = k === n ? .35 : 1; d += `L${(a + (x - a) * t + jit(amp) * e).toFixed(1)} ${(b + (y - b) * t + jit(amp) * e).toFixed(1)}`; } });
  return d + (close ? "Z" : "");
}
const pen = (pts, { fill = "none", w = 1.5, close = fill !== "none", amp, op = 1, ink = INK } = {}) => `<path d="${trace(pts, amp, close)}" fill="${fill}" stroke="${ink}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"${op < 1 ? ` opacity="${op}"` : ""}/>`;
const arc = (cx, cy, rx, ry, a0, a1, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const hatch = (x, y, dx, dy, n, sx, sy, op = .5) => Array.from({ length: n }, (_, i) => pen([[x + i * sx, y + i * sy], [x + i * sx + dx, y + i * sy + dy]], { w: .9, op, amp: .5 })).join("");
const at = (x, y, s, body) => ({ y, svg: `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(3)})">${body}</g>` });
const sheet = (w, h, body, cls = "") => `<svg class="${cls}" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">${body}</svg>`;
const crenel = (x0, x1, y, h, n) => { const o = [], w = (x1 - x0) / (n * 2 - 1); for (let i = 0; i < n * 2 - 1; i++) { const top = i % 2 ? y : y - h; o.push([x0 + i * w, top], [x0 + (i + 1) * w, top]); } return o; };
const mountain = (x, y, s) => { const h = 46 + jit(7), k = jit(6); return at(x, y, s, pen([[-34, 0], [-14, -h * .55], [k, -h], [13, -h * .6], [34, 0]], { fill: "#cdb087", close: false }) + pen([[k, -h], [k + 4, -h * .72], [k - 2, -h * .5], [k + 5, -h * .25]], { w: 1.1 }) + hatch(k + 8, -h * .72, 7, 14, 4, 4.6, 10)); };
const hill = (x, y, s) => at(x, y, s, pen(arc(0, 0, 30, 17, 180, 360), { fill: "#cfb98a", close: false }) + hatch(12, -12, 5, 7, 3, 5, 3.6, .45));
const pine = (x, y, s) => at(x, y, s, pen([[0, 0], [0, -6]], { w: 1.8 }) + pen([[-8, -5], [-3, -13], [-6, -13], [0, -27], [6, -13], [3, -13], [8, -5]], { fill: "#97946a", w: 1.2, amp: .4 }));
const tree = (x, y, s) => at(x, y, s, pen([[0, 0], [0, -8]], { w: 1.8 }) + pen(arc(0, -15, 8.5, 8.5, 0, 340, 10), { fill: "#a5a06e", w: 1.2, amp: .9 }));
const cypress = (x, y, s) => at(x, y, s, pen([[0, 0], [-6, -10], [-5, -28], [0, -42], [5, -28], [6, -10]], { fill: "#7d8560", w: 1.2, amp: .5 }) + hatch(1, -30, 3, 6, 3, 0, 8, .4));
const house = (x, y, s) => at(x, y, s, pen(box(-9, -10, 9, 0), { fill: "#d9c39a", w: 1.2, amp: .4 }) + pen([[-12, -10], [0, -20], [12, -10]], { fill: "#a97a52", w: 1.2, amp: .4 }) + pen([[-2, 0], [-2, -6], [3, -6], [3, 0]], { w: 1, amp: .2 }));
const tuft = (x, y) => at(x, y, 1, pen([[-4, 0], [-6, -5]], { w: 1, op: .6 }) + pen([[0, 0], [0, -7]], { w: 1, op: .6 }) + pen([[4, 0], [6, -5]], { w: 1, op: .6 }));
const SEAT = `<path d="M-26-20-24-78-15-68-10-92-4-76 0-102 4-76 10-92 15-68 24-78 26-20Z" fill="#c9a24b" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M-17-26-16-62 0-72 16-62 17-26Z" fill="#7d2a1f" stroke="${INK}" stroke-width="1.4"/><path d="M-9-34-8-56 0-61 8-56 9-34Z" fill="none" stroke="#c9a24b" stroke-width="1.2" opacity=".8"/><circle cy="-81" r="3.4" fill="#efe0b4" stroke="${INK}"/><path d="M-34-24h68v9h-68Z" fill="#b28a36" stroke="${INK}" stroke-width="1.6"/><path d="M-36-44q9-5 13 1l-1 19h-9Z M36-41q-9-5-13 1l1 16h9Z" fill="#d9b65c" stroke="${INK}" stroke-width="1.6"/><path d="M-32-15l-3 15h10l2-15Z M32-15l3 15h-10l-2-15Z" fill="#9b7429" stroke="${INK}" stroke-width="1.6"/><path d="M-22-15h44l-2 8h-40Z" fill="#5d1d15" stroke="${INK}" stroke-width="1.2"/>`;
const throne = (x, y, s) => at(x, y, s, Array.from({ length: 17 }, (_, i) => { const a = (190 + i * 10) * Math.PI / 180, r = i % 2 ? 122 : 134; return pen([[104 * Math.cos(a), -58 + 104 * Math.sin(a)], [r * Math.cos(a), -58 + r * Math.sin(a)]], { w: 1.3, op: .55, ink: "#8d6420" }); }).join("") +
  pen([[-92, 0], [-92, -74], [-66, -74], [-66, 0]], { fill: "#bda57c" }) + pen([[-97, -74], ...crenel(-97, -61, -80, 7, 3), [-61, -74]], { fill: "#c9b48a" }) + pen([[66, 0], [66, -74], [92, -74], [92, 0]], { fill: "#bda57c" }) + pen([[61, -74], ...crenel(61, 97, -80, 7, 3), [97, -74]], { fill: "#c9b48a" }) + hatch(-88, -62, 10, 0, 6, 4, 9, .35) + hatch(74, -62, 10, 0, 6, 2, 9, .35) +
  pen([[-68, 0], [-68, -84], [-52, -122], [-26, -146], [0, -156], [26, -146], [52, -122], [68, -84], [68, 0]], { fill: "#cbb48a", w: 2 }) + pen([[-54, 0], [-54, -82], [-40, -112], [-20, -130], [0, -138], [20, -130], [40, -112], [54, -82], [54, 0]], { fill: "#2a1b12", w: 1.6 }) + `<ellipse cy="-54" rx="46" ry="62" fill="url(#foGlow)"/><g transform="translate(0 -6)">${SEAT}</g>` +
  pen([[-74, 0], [74, 0], [80, 9], [-80, 9]], { fill: "#d8c59b" }) + pen([[-80, 9], [80, 9], [88, 19], [-88, 19]], { fill: "#c8b286" }));
// the country round the empty throne, as on the map, along the foot of a page
function land(w, h) {
  seed(31 + (w > 420 ? 5 : 0)); const s = Math.min(h / 186, w / 300), cx = w / 2, y = h - 20 * s, out = [throne(cx, y, s)], k = Math.min(1.15, s * 1.25), edge = 100 * s, row = (from, to, step, make) => { for (let x = from; from < to ? x < to : x > to; x += step * (.8 + rn() * .4)) make(x); };
  row(cx - edge - 26 * k, 20 * k, -38 * k, x => out.push(mountain(x, y - 14 * k - rn() * 12 * k, k * (.8 + rn() * .5)))); row(cx - edge - 12 * k, 8, -27 * k, x => out.push(rn() > .35 ? pine(x, y + 2 + rn() * 12 * k, k * 1.1) : tuft(x, y + 10 * k)));
  row(cx + edge + 30 * k, w - 22 * k, 46 * k, x => out.push(hill(x, y - 12 * k - rn() * 14 * k, k * (.9 + rn() * .4)))); row(cx + edge + 14 * k, w - 8, 29 * k, x => { const r = rn(); out.push(r > .62 ? house(x, y + 4 + rn() * 9 * k, k * 1.15) : r > .22 ? tree(x, y + 3 + rn() * 11 * k, k * 1.15) : cypress(x, y + 8 * k, k * .8)); });
  out.sort((a, b) => a.y - b.y);
  return sheet(w, h, `<defs><radialGradient id="foGlow"><stop offset="0" stop-color="#ffd87a" stop-opacity=".8"/><stop offset="1" stop-color="#ffb84a" stop-opacity="0"/></radialGradient><radialGradient id="foWa"><stop offset="0" stop-color="#b4572a" stop-opacity=".3"/><stop offset="1" stop-color="#b4572a" stop-opacity="0"/></radialGradient><radialGradient id="foWb"><stop offset="0" stop-color="#2f7a53" stop-opacity=".3"/><stop offset="1" stop-color="#2f7a53" stop-opacity="0"/></radialGradient></defs>
    <ellipse cx="${w * .17}" cy="${y - 12}" rx="${w * .24}" ry="${h * .46}" fill="url(#foWa)"/><ellipse cx="${w * .83}" cy="${y - 12}" rx="${w * .24}" ry="${h * .46}" fill="url(#foWb)"/>${out.map(o => o.svg).join("")}`);
}
// one pull of the pen across `w`: strikes out a number, a card, a lord
const pull = (pts, w, k = 1) => pen(pts, { w, ink: RED, amp: 1.1 * k });
const strikeOut = () => { const a = rn() * 3; return `<svg viewBox="0 0 30 20" preserveAspectRatio="none" aria-hidden="true">${pen([[1, 13 + a], [15, 9.5], [29, 7 - a]], { w: 2.6, ink: RED, amp: .8 })}</svg>`; };
const cuts = n => { seed(n * 17 + 3); return `<svg viewBox="0 0 60 60" aria-hidden="true">${Array.from({ length: Math.min(4, n) }, (_, i, c = (i - (Math.min(4, n) - 1) / 2) * 13) => { const x = 44 + c, y = 8 + jit(2), x2 = 16 + c, y2 = 52 + jit(2), m = 3.4; return `<path d="M${x} ${y}Q${(x + x2) / 2 + m + 3} ${(y + y2) / 2 + m} ${x2} ${y2}Q${(x + x2) / 2 - m + 3} ${(y + y2) / 2 - m} ${x} ${y}Z" fill="#b3261c" stroke="#4d0e07" stroke-width="1.1" stroke-linejoin="round"/>`; }).join("")}</svg>`; };
const WAX = `<svg viewBox="-20 -20 40 40" aria-hidden="true"><defs><radialGradient id="foWax" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="#cf4a35"/><stop offset=".5" stop-color="#a32a1d"/><stop offset="1" stop-color="#74170d"/></radialGradient></defs><path class="bed" d="M0-17C6-19 9-15 13-12 18-9 16-4 18 1 19 7 14 9 12 13 8 18 3 16-2 17-8 19-10 14-14 11-19 7-16 2-18-3-18-9-13-10-10-14-7-18-4-16 0-17Z"/><g class="wax"><path d="M0-17C6-19 9-15 13-12 18-9 16-4 18 1 19 7 14 9 12 13 8 18 3 16-2 17-8 19-10 14-14 11-19 7-16 2-18-3-18-9-13-10-10-14-7-18-4-16 0-17Z" fill="url(#foWax)" stroke="#4d0e07" stroke-width=".9"/><circle r="13.600" fill="#932115" stroke="#5f130b" stroke-width=".7"/><path d="M-13.100 3.400A13.600 13.600 0 0 0 13.100 3.400" fill="none" stroke="#e0705a" stroke-width=".8" opacity=".75"/><path d="M-13.500-8Q-10-13.500-4-15" fill="none" stroke="#f0a08c" stroke-width="1.100" stroke-linecap="round" opacity=".8"/></g></svg>`;
const CROWN = `<path d="M-9 6-11-6-4.500-.5 0-9 4.500-.5 11-6 9 6Z" fill="#ffdcae"/>`, BLANKWAX = WAX.replace("</g></svg>", `<g class="mark">${CROWN}</g></g></svg>`);
const GUARD = `<svg viewBox="0 0 40 46" aria-hidden="true"><path d="M20 2.500C26 6 31.500 7.500 37.500 7.500 37.500 25 33.500 36.500 20 43.500 6.500 36.500 2.500 25 2.500 7.500 8.500 7.500 14 6 20 2.500Z" fill="#4f6f9f" stroke="#1d2a40" stroke-width="2.600" stroke-linejoin="round"/><path d="M20 7.500V38C30 32 33 23.500 33.300 11.500 28 11.300 24 10 20 7.500Z" fill="#35507c"/><path d="M10 15l2 11M13.500 13.500l1 6M10.500 30l4 5" fill="none" stroke="#b9cbe6" stroke-width="1.600" stroke-linecap="round"/></svg>`;

// the chart's edge: two ruled lines, as round the maps of the campaign
const edge = (w, h) => { seed(w * 7 + h); return pen(box(7, 7, w - 7, h - 7), { w: 1.8, close: true, amp: .5, op: .7 }) + pen(box(11.5, 11.5, w - 11.5, h - 11.5), { w: .9, close: true, amp: .5, op: .5 }); };

class Folio extends Board {
  constructor(t, root) { super(t, root); this.kind = "fo"; this.guard = GUARD; this.was = {}; this.blows = []; }
  dress() { this.under.innerHTML = `<div class="fo-chart"><svg class="fo-edge" aria-hidden="true"></svg><div class="fo-land"></div></div>`; this.ink = el(`<svg class="fo-ink" aria-hidden="true"></svg>`); this.el.append(this.ink); this.drawn = ""; this.blows = []; }
  // the chart lies under the decks and the words, and under everyone's cards while those are on the table
  size(L) {
    const c = this.under.firstChild, { W, H } = L, tall = L.shape === "tall", play = L.comp === "B" || L.comp === "D", low = Math.max(...L.rv.map(i => L.seat[i].y + L.seat[i].h)), high = Math.min(...L.rv.map(i => L.seat[i].y + L.seat[i].h / 2)), me = L.mine ? L.seat[this.t.seat] : null;
    const y = play ? high : low - (tall ? 12 : 26), b = tall ? play ? (me ? me.y - 4 : H - 10) : L.comp === "C" ? (L.hand.y > H ? H - 12 : L.hand.y + 8) : L.say.y + L.say.h + 12 : play ? H + 30 : L.comp === "C" ? (L.shop ? L.shop.y + L.shop.h + 12 : H) : Math.max(L.decks.off ? 0 : L.decks.at[0].y + L.decks.at[0].h + 16, y + 40), w = tall ? W - 8 : play ? W - 156 : L.comp === "C" && L.shop ? L.shop.w + 60 : Math.min(W * .62, 760), x = L.shape === "short" && !play ? (L.comp === "C" ? L.shop.x - 8 : L.decks.at[0].x - 16) : (W - w) / 2, ww = L.shape === "short" && !play ? (L.comp === "C" ? L.shop.w + 14 : L.seat[this.t.seat]?.w || w) : w, h = Math.max(40, b - y);
    c.classList.toggle("none", L.shape === "short" && L.comp === "A"); Object.assign(c.style, { left: x + "px", top: y + "px", width: ww + "px", height: h + "px" }); const key = [ww, h].map(Math.round).join(); if (this.drawn !== key) { this.drawn = key; const e = c.firstChild; e.setAttribute("viewBox", `0 0 ${ww} ${h}`); e.innerHTML = edge(ww, h); const lh = Math.min(h * .62, ww * .42, 210); c.lastChild.innerHTML = lh >= 72 ? land(Math.floor(ww - 24), Math.floor(lh)) : ""; }
    this.ink.setAttribute("viewBox", `0 0 ${W} ${H}`); this.redraw();
  }
  playLabel(text) { return `<i class="fo-wax">${BLANKWAX}</i>${esc(text)}`; }
  // ---------- numbers, as a scribe corrects them ----------
  sync() { if (this.t.phase !== "reveal") for (const p of this.t.g.players) this.was[p.id] = { h: p.h, g: p.g }; super.sync(); }
  corrected(e, icon, was, now, plain) { e.innerHTML = was === now ? plain : `${statIcon(icon)}<s>${was}${strikeOut()}</s><b class="${now > was ? "up" : "down"}">${now}</b>`; e.classList.toggle("fixed", was !== now); e.classList.toggle("long", `${was}${now}`.length > 2); }
  drawHearts(s, n) { s.hearts.dataset.n = n; this.corrected(s.hearts, "heart", this.was[s.i]?.h ?? n, n, heartsHtml(n)); }
  drawGold(s, n) { this.corrected(s.gold, "gold", this.was[s.i]?.g ?? n, n, goldHtml(n)); }
  preview(d) { const mine = this.seats[this.t.seat]; if (mine) { this.drawHearts(mine, mine.h); this.drawGold(mine, mine.g); } super.preview(d); }
  previewMine(mine, me, d) { this.corrected(mine.hearts, "heart", me.h, d.hearts, heartsHtml(me.h)); this.corrected(mine.gold, "gold", me.g, d.gold, goldHtml(me.g)); }
  hitMark(d) { return el(`<i class="bd-pre fo-cut${d.sure >= d.hit ? " sure" : ""}">${cuts(d.hit)}<b>−${d.hit}</b></i>`); }
  status(i, v) { super.status(i, v); const s = this.seats[i]; if (s && !s.me && v === "ready") { s.badge.innerHTML = BLANKWAX; this.t.anim(s.badge, [{ transform: "scale(2.2) rotate(-14deg)", opacity: 0 }, { transform: "none", opacity: 1 }], 260); } }

  // ---------- red ink ----------
  centre(e) { const r = e.getBoundingClientRect(), o = this.el.getBoundingClientRect(); return { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2, w: r.width, h: r.height }; }
  // a stroke of the pen from one lord to another: thin where it starts, a barbed head where it lands. k: how much of it is drawn
  shape(a, b, k, n) {
    const A = this.centre(a), B = this.centre(b), mid = this.L.W / 2;
    // one above the other: the stroke goes round the cards that lie between, on the side of the page's middle
    const steep = Math.abs(B.x - A.x) < A.w * .5, side = steep ? (A.x < mid - 4 || Math.abs(A.x - mid) < 5 && A.y < B.y ? 1 : -1) : 0, out = side * Math.min(A.w, B.w) * .44; A.x += out; B.x += out;
    const far = Math.abs(B.y - A.y) > Math.min(A.h, B.h) * .8, turn = Math.sign(B.x - A.x); if (!steep && far) { A.x += turn * A.w * .34; B.x -= turn * B.w * .34; }
    // along a row, past others: over their heads
    const over = !far && Math.abs(B.x - A.x) > A.w * 1.5; if (over) { A.y -= A.h * .33; B.y -= B.h * .33; }
    const dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, edge = q => Math.min(q.w / 2 / (Math.abs(ux) || 1e-6), q.h / 2 / (Math.abs(uy) || 1e-6)), s0 = edge(A) * (steep ? .8 : .62), s1 = edge(B) * .7, x0 = A.x + ux * s0, y0 = A.y + uy * s0, x1 = B.x - ux * s1, y1 = B.y - uy * s1, D = Math.hypot(x1 - x0, y1 - y0), bow = steep ? side * (uy > 0 ? -1 : 1) * Math.min(60, D * .2) : over ? Math.min(A.h * .5, 10 + D * .14) * (dx > 0 ? -1 : 1) : Math.min(46, D * .13) * (dx + dy * .3 >= 0 ? 1 : -1), mx = (x0 + x1) / 2 - uy * bow, my = (y0 + y1) / 2 + ux * bow, wide = (this.L.W > 700 ? 8 : 6.5) + Math.min(4, n) * 1.6, head = Math.min(38, 17 + wide * 1.600, D * .55);
    const pt = t => [(1 - t) ** 2 * x0 + 2 * t * (1 - t) * mx + t * t * x1, (1 - t) ** 2 * y0 + 2 * t * (1 - t) * my + t * t * y1], tan = t => { const x = 2 * (1 - t) * (mx - x0) + 2 * t * (x1 - mx), y = 2 * (1 - t) * (my - y0) + 2 * t * (y1 - my), l = Math.hypot(x, y) || 1; return [x / l, y / l]; }; seed(A.x * 3 + B.y * 7); const N = 16, up = [], down = [], end = Math.max(.02, k), hk = Math.min(1, head / D), stop = Math.max(.01, end - hk * .72);
    for (let i = 0; i <= N; i++) { const t = stop * i / N, [x, y] = pt(t), [tx, ty] = tan(t), w = (.5 + (wide - .5) * (i / N) ** .8) * (1 + jit(.13)) / 2; up.push([x - ty * w, y + tx * w]); down.unshift([x + ty * w, y - tx * w]); }
    const [x, y] = pt(end), [tx, ty] = tan(end), hw = head * .46, bx = x - tx * head, by = y - ty * head, f = p => p.map(v => v.toFixed(1)).join(" "); return { d: `M${[...up, [bx - ty * hw, by + tx * hw], [x, y], [bx + ty * hw, by - tx * hw], ...down].map(f).join("L")}Z`, x, y };
  }
  redraw() { if (!this.blows.length) return this.ink.replaceChildren(); this.ink.innerHTML = this.blows.map(b => `<path class="fo-blow${b.old ? " old" : ""}${b.n ? "" : " stopped"}" d="${this.shape(b.a.face, b.b.face, 1, b.n).d}"/>`).join(""); }
  mark(s, cls, html) { let m = s.face.querySelector("." + cls); if (!m) { m = el(`<i class="fo-mark ${cls}"></i>`); s.face.append(m); } m.innerHTML = html; this.t.anim(m, [{ transform: "scale(1.7)", opacity: 0 }, { transform: "none", opacity: 1 }], 200); }
  strike(g) { for (const b of this.blows) b.old = true; this.redraw(); return super.strike(g); }
  async blow(card, from, to, x) {
    const t = this.t, b = { a: from, b: to, n: x.n }, p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("class", `fo-blow${x.n ? "" : " stopped"}`); this.ink.append(p); this.blows.push(b); const draw = k => p.setAttribute("d", this.shape(from.face, to.face, k, x.n).d);
    if (t.still || t.skipping) draw(1); else { const ms = 190 / t.rate(), from_ = performance.now(); await new Promise(done => { let over = false; const end = () => { if (!over) { over = true; draw(1); done(); } }; setTimeout(end, ms + 120); const step = () => { if (over || t.dead) return end(); const k = (performance.now() - from_) / ms; if (k >= 1 || t.skipping) return end(); draw(k * k * (3 - 2 * k)); requestAnimationFrame(step); }; step(); }); }
    if (x.n) { to.cut = (to.cut || 0) + x.n; this.mark(to, "fo-gash", cuts(to.cut)); } else this.mark(to, "fo-held", GUARD);
  }
  async out(list) { await Promise.all(list.map(i => { const s = this.seats[i]; if (!s) return; s.el.classList.add("out"); s.face.querySelector(".fo-gash")?.remove(); seed(i + 3); this.mark(s, "fo-gone", `<svg viewBox="0 0 60 60" aria-hidden="true">${pull([[6, 7], [30, 31], [55, 54]], 5, 1.6) + pull([[54, 6], [29, 30], [5, 55]], 5, 1.6)}</svg>`); return this.t.sleep(360); })); }
  sweep() { super.sweep(); this.blows = []; this.ink?.replaceChildren(); for (const i in this.seats) { const s = this.seats[i]; s.cut = 0; for (const m of s.face.querySelectorAll(".fo-gash,.fo-held")) m.remove(); } }

  // ---------- a ribbon with what a lord says ----------
  bubble(i, text) { return el(`<p class="fo-say" aria-live="polite"><span>${esc(text)}</span></p>`); }
  shapeBubble(b, tail) {
    b.querySelector(".fo-scroll")?.remove(); const w = b.offsetWidth, h = b.offsetHeight; seed(w + h); const up = [[clamp(tail - 8, 16, w - 26), 1.5], [clamp(tail, 12, w - 12), -9], [clamp(tail + 8, 26, w - 14), 1.5]], end = { fill: "#c9ae7c", w: 1.4 };
    b.insertAdjacentHTML("afterbegin", `<svg class="fo-scroll" viewBox="-12 -12 ${w + 24} ${h + 24}" aria-hidden="true">${pen([[2, 8], [-9, 11], [-3, h * .55 + 4], [-9, h + 5], [10, h + 3]], end) + pen([[w - 2, 8], [w + 9, 11], [w + 3, h * .55 + 4], [w + 9, h + 5], [w - 10, h + 3]], end) + pen([[1.5, 1.5], ...up, [w - 1.5, 1.5], [w - 1.5, h - 1.5], [1.5, h - 1.5]], { fill: "#f4e8cb", w: 1.7, amp: .5 })}</svg>`);
  }
}
export const battle = (root, app, params) => mountTable(root, app, params, Folio);

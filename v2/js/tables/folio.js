// Folio: an old chronicle lying open in the hall. Every step of the round is its own page with one thing to do, and the pages turn.
//   "cards"  the rivals in ink medallions, the empty throne between them and you, your three cards, your hearts and gold in the margin, one wax seal to press
//   "plate"  the round as a picture: a panel for every lord, what they played beneath, the blows in red ink. It stays until the page is turned
//   "shop"   four equal plates: three decks and a purse; the cards you hold at the foot
// A wide screen shows two pages side by side, a narrow one a single page. The parts of a page are laid into whichever leaves there are (arrange).
// A number that changes is written as a scribe would: the old one struck through, the new one beside it.
import { mountTable, el, esc, fit, clamp, READABLE, PURSE } from "../table.js";
import { cardEl, backEl, emblem, flip, setCard, statIcon, RATIO } from "../cards.js";
import ET from "../../../js/engine.js";

const { INFO, FACTIONS } = ET, PAGE = { choose: "cards", discard: "cards", locked: "cards", reveal: "plate", buy: "shop", bought: "shop" };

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
// the lines a scribe rules before writing: they cross at the corners and run off the sheet
function rules(w, h, m) { seed(w * 3 + h); const l = (a, b, o) => pen([a, b], { w: o ? .8 : 1.1, op: o ? .34 : .5, amp: .45, ink: "#7d3a22" }); return sheet(w, h, [0, 1].map(o => { const q = m + o * 3.5; return l([q, 0], [q, h], o) + l([w - q, 0], [w - q, h], o) + l([0, q], [w, q], o) + l([0, h - q], [w, h - q], o); }).join(""), "fo-rules"); }
const frame = (w, h, n = 1) => { seed(w * 7 + h + n); return sheet(w, h, pen(box(1.5, 1.5, w - 1.5, h - 1.5), { w: 2.4, close: true, amp: .5 }) + pen(box(5.5, 5.5, w - 5.5, h - 5.5), { w: 1, close: true, amp: .5, ink: "#ecdcb9", op: .75 }), "fo-frame"); };
const ring = (d, n = 1) => { seed(d + n * 31); const r = d / 2; return sheet(d, d, pen(arc(r, r, r - 2, r - 2, 0, 352, 30), { w: 3, close: true, amp: .5 }) + pen(arc(r, r, r - 5.500, r - 5.500, 0, 352, 30), { w: 1.1, close: true, amp: .4, ink: "#ecdcb9", op: .8 }), "fo-frame"); };
// one pull of the pen across `w`: strikes out a number, a card, a lord
const pull = (pts, w, k = 1) => pen(pts, { w, ink: RED, amp: 1.1 * k });
const strikeOut = () => { const a = rn() * 3; return `<svg viewBox="0 0 30 20" preserveAspectRatio="none" aria-hidden="true">${pen([[1, 13 + a], [15, 9.5], [29, 7 - a]], { w: 2.6, ink: RED, amp: .8 })}</svg>`; };
const cuts = n => { seed(n * 17 + 3); return `<svg viewBox="0 0 60 60" aria-hidden="true">${Array.from({ length: Math.min(4, n) }, (_, i, c = (i - (Math.min(4, n) - 1) / 2) * 13) => { const x = 44 + c, y = 8 + jit(2), x2 = 16 + c, y2 = 52 + jit(2), m = 3.4; return `<path d="M${x} ${y}Q${(x + x2) / 2 + m + 3} ${(y + y2) / 2 + m} ${x2} ${y2}Q${(x + x2) / 2 - m + 3} ${(y + y2) / 2 - m} ${x} ${y}Z" fill="#b3261c" stroke="#4d0e07" stroke-width="1.1" stroke-linejoin="round"/>`; }).join("")}</svg>`; };
const WAX = `<svg viewBox="-20 -20 40 40" aria-hidden="true"><defs><radialGradient id="foWax" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="#cf4a35"/><stop offset=".5" stop-color="#a32a1d"/><stop offset="1" stop-color="#74170d"/></radialGradient></defs><path class="bed" d="M0-17C6-19 9-15 13-12 18-9 16-4 18 1 19 7 14 9 12 13 8 18 3 16-2 17-8 19-10 14-14 11-19 7-16 2-18-3-18-9-13-10-10-14-7-18-4-16 0-17Z"/><g class="wax"><path d="M0-17C6-19 9-15 13-12 18-9 16-4 18 1 19 7 14 9 12 13 8 18 3 16-2 17-8 19-10 14-14 11-19 7-16 2-18-3-18-9-13-10-10-14-7-18-4-16 0-17Z" fill="url(#foWax)" stroke="#4d0e07" stroke-width=".9"/><circle r="13.600" fill="#932115" stroke="#5f130b" stroke-width=".7"/><path d="M-13.100 3.400A13.600 13.600 0 0 0 13.100 3.400" fill="none" stroke="#e0705a" stroke-width=".8" opacity=".75"/><path d="M-13.500-8Q-10-13.500-4-15" fill="none" stroke="#f0a08c" stroke-width="1.100" stroke-linecap="round" opacity=".8"/></g></svg>`;
const CROWN = `<path d="M-9 6-11-6-4.500-.5 0-9 4.500-.5 11-6 9 6Z" fill="#ffdcae"/>`, BLANKWAX = WAX.replace("</g></svg>", `<g class="mark">${CROWN}</g></g></svg>`);
const GUARD = `<svg viewBox="0 0 40 46" aria-hidden="true"><path d="M20 2.500C26 6 31.500 7.500 37.500 7.500 37.500 25 33.500 36.500 20 43.500 6.500 36.500 2.500 25 2.500 7.500 8.500 7.500 14 6 20 2.500Z" fill="#4f6f9f" stroke="#1d2a40" stroke-width="2.600" stroke-linejoin="round"/><path d="M20 7.500V38C30 32 33 23.500 33.300 11.500 28 11.300 24 10 20 7.500Z" fill="#35507c"/><path d="M10 15l2 11M13.500 13.500l1 6M10.500 30l4 5" fill="none" stroke="#b9cbe6" stroke-width="1.600" stroke-linecap="round"/></svg>`;

// a flourish at the head of a page
const SWASH = `<svg viewBox="0 0 240 40" aria-hidden="true"><g fill="none" stroke="${INK}" stroke-width="1.500" stroke-linecap="round">${["", "translate(240 0) scale(-1 1)"].map(m => `<g transform="${m}"><path d="M98 23C78 8 58 10 50 20S58 35 64 27 52 13 34 21 14 27 6 21"/><path d="M98 26C80 34 70 33 62 30" stroke-width="1"/><path d="M42 18q-4-9-13-7 3 8 13 7Z" fill="#a5a06e" stroke-width="1.200"/><path d="M26 24q-6 8-14 5 5-7 14-5Z" fill="#a5a06e" stroke-width="1.200"/></g>`).join("")}</g><path d="M108 32 105 16l8 6 7-12 7 12 8-6-3 16Z" fill="#c9a24b" stroke="${INK}" stroke-width="1.500" stroke-linejoin="round"/><path d="M109 28.500h22" stroke="${INK}" stroke-width="1"/><circle cx="120" cy="8" r="2" fill="${RED}"/></svg>`;

class Folio {
  constructor(t, root) { this.t = t; this.root = root; this.seats = {}; this.cards_ = []; this.leaves = []; this.blows = []; try { document.fonts.load('italic 600 18px "Crimson Text"').catch(() => {}); } catch (e) {} }
  // ---------- the book ----------
  build() {
    this.el?.remove(); this.leaves = []; this.seats = {}; this.cards_ = []; this.kind = null;
    const c = this.el = el(`<div class="fo"><div class="fo-board"><i></i><i></i><i></i><i></i></div><div class="fo-book"></div></div>`); this.book = c.querySelector(".fo-book"); this.root.prepend(c);
    this.open(PAGE[this.t.phase] || (this.t.phase === "watch" || this.t.phase === "over" ? "plate" : "cards"), false);
  }
  // nothing left for you to do but look on: you're out, or nobody here is still in the game
  get idle() { const t = this.t; return t.seat >= 0 ? !t.here : t.g.players.every(p => !p.alive || t.meta(p.id).bot); }
  get wide() { return this.root.clientWidth > this.root.clientHeight * 1.15; }
  // turn to a new page. The old one is already over the new, so what's on the new one can be used at once; the promise ends when it lies flat
  async open(kind, turn = true) {
    const t = this.t, old = this.leaves, me = t.seat >= 0; this.kind = kind; this.el.dataset.page = kind; this.seats = {}; this.cards_ = []; this.blows = []; this.parts = {}; this.was = {};
    for (const p of t.g.players) this.was[p.id] = { h: t.h[p.id] ?? p.h, g: t.gold[p.id] ?? p.g };
    if (kind === "plate") { const g = t.g.players.filter(p => p.alive).map(p => p.id); this.cast = [...t.rivals().filter(i => g.includes(i)), ...(g.includes(t.seat) ? [t.seat] : [])]; this.parts.panels = this.cast.map(i => this.panel(i)); this.parts.leave = this.make("fo-leave", ""); }
    else { this.parts.lords = this.make("fo-lords", `<div class="fo-ring"></div><div class="fo-land"></div>`); for (const i of t.rivals()) this.parts.lords.firstElementChild.append(this.medallion(i)); this.parts.desk = this.make("fo-desk " + kind, `${kind === "shop" ? `<div class="fo-head">${SWASH}</div><div class="fo-shop"></div>` : ""}<div class="fo-me"></div><div class="fo-hand hand"></div><div class="fo-act"></div>`); if (me) this.parts.desk.querySelector(".fo-me").append(this.mine()); this.hand = this.parts.desk.querySelector(".hand"); this.act = this.parts.desk.querySelector(".fo-act"); this.shop = this.parts.desk.querySelector(".fo-shop"); if (this.shop) this.choices(); }
    this.parts.menu = el(`<button type="button" class="fo-menu" aria-label="Menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7.500q7-1 14 0M5 12.500q7 .8 14 0M5 17.500q7-.8 14 0" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" fill="none"/></svg></button>`); this.parts.menu.onclick = () => t.menu();
    this.leaves = []; this.size = ""; this.layout(); for (const i in this.seats) this.mood(+i, t.g.players[i].alive ? "calm" : "out"); for (const i in t.statusOf) this.status(+i, t.statusOf[i]);
    if (turn && old.length) { t.sfx("page"); await this.over_(old); } else for (const l of old) l.remove(); this.rehang?.();
  }
  make(cls, html) { return el(`<div class="${cls}">${html}</div>`); }
  async over_(old) {
    const t = this.t, ms = 350, now = this.leaves; for (const l of old) { l.inert = true; l.classList.add("gone"); for (const x of l.querySelectorAll("[data-seat],[data-act],[data-deck],[data-card],.hand")) { for (const k of ["seat", "act", "deck", "card"]) delete x.dataset[k]; x.classList.remove("hand"); } }
    const first = old[old.length - 1], shade = (l, a, b, d, o) => t.anim(l.lastElementChild, [{ opacity: a }, { opacity: b }], d, { easing: "linear", fill: "both", ...o });
    if (now.length === 1 || old.length !== now.length) { shade(first, 0, .9, ms); shade(now[now.length - 1], .7, 0, ms); await t.anim(first, [{ transform: "none" }, { transform: "rotateY(-38deg) skewY(-2.500deg)", offset: .4 }, { transform: "rotateY(-97deg) skewY(-1deg)" }], ms, { easing: "cubic-bezier(.45,.05,.6,.95)", fill: "forwards" }); }
    else {   // the right leaf goes over, and its other side comes down on the left
      const [L, R] = now, [oL, oR] = old; L.style.zIndex = 4; shade(R, .7, 0, ms); shade(oR, 0, .8, ms / 2); const down = t.anim(L, [{ transform: "rotateY(92deg) skewY(2deg)" }, { transform: "rotateY(34deg) skewY(1.500deg)", offset: .5 }, { transform: "none" }], ms / 2, { delay: ms / 2, easing: "cubic-bezier(.3,.6,.5,1)", fill: "backwards" }); shade(L, .8, 0, ms / 2, { delay: ms / 2 }); shade(oL, 0, .7, ms / 2, { delay: ms / 2 });
      await t.anim(oR, [{ transform: "none" }, { transform: "rotateY(-34deg) skewY(-1.500deg)", offset: .5 }, { transform: "rotateY(-92deg) skewY(-2deg)" }], ms / 2, { easing: "cubic-bezier(.5,0,.75,.6)", fill: "forwards" }); oR.style.visibility = "hidden"; await down; L.style.zIndex = "";
    }
    for (const l of old) l.remove(); for (const l of now) for (const a of l.lastElementChild.getAnimations()) a.cancel();
  }
  leaf(side) { return el(`<section class="fo-leaf ${side}"><div class="fo-back"></div><div class="fo-body"></div><svg class="fo-ink" aria-hidden="true"></svg><i class="fo-shade"></i></section>`); }

  // ---------- laying it out ----------
  layout() {
    if (!this.el) return; const W = this.root.clientWidth, H = this.root.clientHeight; if (!W || !H) return; const n = this.wide ? 2 : 1; this.el.classList.toggle("two", n === 2); this.el.classList.toggle("low", H < 480); this.el.classList.toggle("small", n === 1 && H < 700);
    if (this.leaves.length !== n) { const f = this.leaves; this.leaves = n === 2 ? [this.leaf("l"), this.leaf("r")] : [this.leaf("r one")]; this.book.prepend(...this.leaves); this.place(); for (const l of f) l.remove(); }
    const s = W + "x" + H; if (this.size !== s) { this.size = s; for (const l of this.leaves) { const w = l.clientWidth, h = l.clientHeight; l.firstElementChild.innerHTML = rules(w, h, H < 480 ? 7 : 9); l.querySelector(".fo-ink").setAttribute("viewBox", `0 0 ${w} ${h}`); } }
    if (this.kind === "plate") this.plate(); else { const b = this.leaves.map(l => this.room(l)), d = b[b.length - 1]; this.kind === "shop" ? this.counter(d.w, d.h) : this.desk(d.w, d.h, n); if (n === 2) this.lords(b[0].w, b[0].h); }
    this.rehang?.();
  }
  place() { const b = this.leaves.map(l => l.querySelector(".fo-body")), p = this.parts, last = b[b.length - 1]; if (p.panels) { const k = b.length === 2 ? Math.ceil(p.panels.length / 2) : 0; p.panels.forEach((x, i) => (i < k ? b[0] : last).append(x)); last.append(p.leave); } else { if (b.length === 2 || this.kind === "cards") b[0].append(p.lords); last.append(p.desk); } last.append(p.menu); }
  room(l) { const b = l.querySelector(".fo-body"); return { w: b.clientWidth, h: b.clientHeight }; }
  // your page: as large as the three cards can be, in a row or two over one with the numbers and the seal in the margins beside the third
  desk(w, h, n) {
    const d = this.parts.desk, k = Math.max(3, this.hand.children.length || 3), rv = this.t.rivals().length, gap = w < 400 ? 10 : 14, seal = h < 480 ? 84 : n === 2 ? 112 : w < 350 ? 86 : w < 420 ? 92 : 108, medal = clamp(w / rv - 12, 44, h < 660 ? 58 : 84), top = n === 2 ? 0 : medal + (h < 660 ? 90 : 98);
    const row = Math.min((w - gap * (k - 1)) / k, (h - top - seal - 18) / RATIO, 230), duo = k > 3 ? 0 : Math.min((w - gap) / 2, w - 2 * (seal + (n === 2 ? 10 : 0)), (h - top - gap) / 2 / RATIO, 236), two = duo > row * 1.06, cw = Math.floor(two ? duo : row);
    d.classList.toggle("trio", two); d.style.setProperty("--card-w", cw + "px"); d.style.setProperty("--gap", gap + "px"); d.style.setProperty("--seal", seal + "px"); d.style.setProperty("--side", Math.floor((w - cw) / 2) + "px"); d.style.height = two || n === 1 ? "" : "auto";
    if (n === 1) this.lords(w, h - (two ? 2 * cw * RATIO + gap : cw * RATIO + seal + 18) - 8); this.cw = cw;
  }
  lords(w, h) {
    const q = this.parts.lords, rv = this.t.rivals().length, two = this.wide, text = two && h > 480 ? 56 : 50, rg = two && h > 480 ? 40 : 12; let best = { d: 0 };
    for (let r = 1; r <= (two && h >= 480 ? rv : 1); r++) { const c = Math.ceil(rv / r), d = Math.min(w / c - (two ? 22 : 10), ((two ? (h < 480 ? h - (r > 1 ? 44 : 0) : h * .74) : h - 30) - rg * (r - 1)) / r - text, two ? 210 : rv === 1 ? 128 : 112); if (d > best.d * (r > 1 ? 1.25 : 1)) best = { d, c, r }; }
    const d = Math.floor(Math.max(44, best.d)), low = h - (best.r || 1) * (d + text) - rg * ((best.r || 1) - 1) - 10, g = q.querySelector(".fo-land"); q.style.setProperty("--d", d + "px"); q.style.setProperty("--rg", rg + "px"); q.style.setProperty("--cell", Math.floor(w / best.c) + "px"); q.style.height = h + "px"; q.classList.toggle("tight", d < 62);
    for (const i in this.seats) { const s = this.seats[i]; if (s.round) { s.face.querySelector(".fo-frame")?.remove(); s.face.insertAdjacentHTML("beforeend", ring(d, +i)); s.el.querySelector(".fo-name").textContent = short(this.t.name(+i), w / best.c < 104 ? 0 : 11); this.squeeze(s); } }
    const lh = Math.min(low, w * (two ? .56 : .46)); g.innerHTML = lh >= 72 ? land(Math.floor(w), Math.floor(lh)) : "";
  }
  counter(w, h) {
    const d = this.parts.desk, low = h < 480, wing = this.wide && h > 560, g = w < 400 ? 10 : 16, k = Math.max(2, this.cards_.length), head = low ? 0 : clamp(h * .08, 46, 64); d.classList.toggle("low", low); d.classList.toggle("wing", wing);
    const held = wing ? Math.min(132, w * .24, (h - head - 200 - 10 * (k - 1)) / k / RATIO) : clamp(Math.min(h * .25 / RATIO, (w - (low ? 134 : 78) - (w < 400 ? 34 : 50) - 8 * (k - 1)) / k), 92, 130), f = wing ? fit(w - held - 42, h - head - 10, 4, { gap: g, max: 220 }) : fit(w, h - head - held * RATIO - 24, 4, { gap: g, max: 200 });
    for (const [n, v] of Object.entries({ "card-w": f.w + "px", n: f.cols, gap: g + "px", held: Math.floor(held) + "px", head: head + "px" })) d.style.setProperty("--" + n, v); d.style.height = h + "px";
  }
  // everyone's panels: try each number of rows, and portraits above or beside the cards, and keep what gives the largest cards
  plate() {
    const t = this.t, two = this.leaves.length === 2, P = this.parts.panels, bar = this.idle && t.phase !== "over" ? 58 : 0, cut = two ? Math.ceil(P.length / 2) : 0, sets = two ? [P.slice(0, cut), P.slice(cut)] : [P], all = [];
    this.parts.leave.style.height = bar + "px"; const most = this.leaves.map(l => this.room(l)), named = most[0].h / Math.ceil(P.length / sets.length / 2) > 230;
    sets.forEach((set, leaf) => {
      const { w, h } = most[leaf], H = h - bar, n = set.length, gap = H < 480 ? 10 : 14, label = named ? 50 : 30; let best = null; if (!n) return;
      for (let r = 1; r <= n; r++) for (let flip = 0; flip < 2; flip++) {
        const per = Array.from({ length: r }, (_, i) => Math.floor(n / r) + (i < n % r ? 1 : 0)); if (flip) { if (!(n % r)) break; per.reverse(); } const rh = (H - gap * (r - 1)) / r, out = []; let k = 0, low = 1e9, art = 1e9;
        per.forEach((c, i) => { const pw0 = (w - gap * (c - 1)) / c, pw = Math.min(pw0, Math.max(190, rh * .52)); for (let j = 0; j < c; j++, k++) {
          const s = this.seats[set[k].dataset.seat], m = Math.max(1, s.due), roomy = fit(pw - 4, rh * .6 - label, m, { max: 176 }), low_ = fit(pw - 4, rh - label - 92, m, { max: 104 }), up = low_.w > roomy.w ? low_ : roomy, side = fit(pw0 * .6 - 10, rh - 4, m, { max: m > 1 ? 130 : 156 }), beside = pw0 > rh * .8 && side.w > up.w && pw0 - side.cols * (side.w + 6) - 12 > 96, cf = beside ? side : up;
          const rowsOf = Math.ceil(m / cf.cols), ch = rowsOf * (cf.w * RATIO) + (rowsOf - 1) * 6, ph = beside ? Math.min(rh - label, (pw0 - cf.cols * (cf.w + 6) - 12) * 1.55) : Math.min(rh - label - ch - 4, pw * 1.55), a = beside ? Math.min(pw0 - cf.cols * (cf.w + 6) - 12, ph * .98) : pw, own = beside ? a + cf.cols * (cf.w + 6) + 12 : pw; low = Math.min(low, m > 1 ? Math.min(150, cf.w * 1.5) : Math.min(150, cf.w) - (cf.w < READABLE ? 60 : 0)); art = Math.min(art, Math.sqrt(Math.max(0, a) * Math.max(0, ph)));
          out.push({ s, beside, x: beside ? j * (pw0 + gap) + (pw0 - own) / 2 : (w - (pw * c + gap * (c - 1))) / 2 + j * (pw + gap), y: i * (rh + gap) + (beside ? (rh - label - ph) / 2 : (rh - label - ch - 4 - ph) / 2), line: r + ":" + i, pw: own, rh, ph, a, cf, ch, label, m });
        } });
        const score = low + art * .62; if (!best || score > best.score) best = { score, out };
      }
      all.push(...best.out);
    });
    // one size of card for every lord who played as many
    const by = {}; for (const o of all) by[o.m] = Math.min(by[o.m] ?? 999, o.cf.w);
    const line = {}; for (const o of all) if (!o.beside) line[o.line] = Math.min(line[o.line] ?? 1e9, o.y);   // portraits in a row hang from one line
    for (const o of all) {
      const { s } = o, cw = by[o.m], less = o.beside ? (o.cf.w - cw) * o.cf.cols : 0; if (!o.beside) o.y = line[o.line]; o.x += less / 2; o.pw -= less; const e = s.el, st = e.style; e.classList.toggle("beside", o.beside); e.classList.toggle("over", o.ch > o.ph); e.classList.toggle("named", named); st.cssText = `left:${o.x.toFixed(1)}px;top:${o.y.toFixed(1)}px;width:${o.pw.toFixed(1)}px;height:${(o.beside ? o.ph + o.label : o.ph + o.label + o.ch + 4).toFixed(1)}px;--card-w:${cw}px;--n:${o.cf.cols};--pw:${o.a.toFixed(1)}px;--ph:${o.ph.toFixed(1)}px`;
      s.box = { w: Math.round(o.a), h: Math.round(o.ph) }; s.face.querySelector(".fo-frame")?.remove(); s.face.insertAdjacentHTML("beforeend", frame(s.box.w, s.box.h, s.id)); this.pose(s); this.squeeze(s); for (const c of s.played) c.classList.toggle("mini", cw < READABLE);
    }
    this.redraw();
  }
  // a bust stands on the lower edge of its panel; in a low panel it comes closer
  pose(s) { const g = s.bust.firstElementChild; if (!g || !s.box) return; const { w, h } = s.box, sq = g.getAttribute("viewBox") === "0 0 200 200", k = sq ? Math.min(w * 1.06, h * .9) : h > w * 1.35 ? w * 1.4 : Math.max(h, Math.min(h * 1.32, w * 1.25)); g.style.cssText = sq ? `width:${k}px;height:${k}px;left:${(w - k) / 2}px;top:${h - k}px` : `height:${k}px;width:${k * .8}px;left:${(w - k * .8) / 2}px;top:${k > h ? 0 : h - k}px`; }

  // ---------- the people ----------
  seat(i, cls, html) {
    const t = this.t, name = t.name(i), e = el(`<div class="fo-lord ${cls}${i === t.seat ? " you" : ""}" data-seat="${i}"><button type="button" class="fo-pic" style="--back:${t.back(i)}" aria-label="${esc(name)}"><span class="fo-bust"></span></button>${html}</div>`), q = s => e.querySelector(s);
    q(".fo-pic").onclick = () => { if (!["reveal", "over"].includes(t.phase)) t.lord(i); }; const s = this.seats[i] = { id: i, el: e, face: q(".fo-pic"), bust: q(".fo-bust"), hearts: q(".hearts"), gold: q(".gold"), nums: q(".fo-nums"), note: q(".fo-note"), spot: q(".fo-spot"), played: [], due: 1, round: !q(".fo-spot") }; if (!t.g.players[i].alive) e.classList.add("out"); this.write(i); return e;
  }
  medallion(i) { return this.seat(i, "fo-medal", `<b class="fo-name"></b><span class="fo-nums"><span class="hearts" role="img"></span><span class="gold" role="img"></span></span><span class="fo-note" hidden></span>`); }
  mine() { const e = this.seat(this.t.seat, "fo-self", `<span class="fo-nums"><span class="hearts" role="img"></span><span class="gold" role="img"></span></span>`), s = this.seats[this.t.seat]; s.face.insertAdjacentHTML("beforeend", ring(56, 9)); s.round = false; s.small = true; return e; }
  panel(i) { const r = this.t.phase === "reveal" || this.t.phase === "over" ? this.t.reveals?.rows.find(x => x.id === i) : null, e = this.seat(i, "fo-panel", `<div class="fo-label"><b class="fo-name">${esc(short(this.t.name(i), 16))}</b><span class="fo-nums"><span class="hearts" role="img"></span><span class="gold" role="img"></span></span></div><div class="fo-spot"></div>`); this.seats[i].due = r?.cards.length || 1; return e; }
  mood(i, m) { const s = this.seats[i]; if (!s || s.mood === m) return; s.mood = m; s.bust.innerHTML = this.t.face(i, m, s.spot ? "bust" : "face"); if (s.spot) this.pose(s); }
  // a number as it stands: what it was when the page was opened, struck out if it isn't so any more
  num(e, icon, was, now, what, pop) {
    if (!e) return; const d = now - was; e.innerHTML = `${statIcon(icon)}${d ? `<s>${was}${strikeOut()}</s>` : ""}<b class="${d > 0 ? "up" : d < 0 ? "down" : ""}">${now}</b>`; e.classList.toggle("nil", !now); e.classList.toggle("changed", !!d); e.setAttribute("aria-label", d ? `${what}: ${was}, now ${now}` : `${now} ${what}`);
    if (pop) { this.t.anim(e.lastElementChild, [{ transform: "scale(2)", opacity: 0 }, { transform: "scale(.94)", opacity: 1, offset: .7 }, { transform: "none" }], 320); const s = e.querySelector("s svg"); if (s) this.t.anim(s, [{ clipPath: "inset(-20% 100% -20% 0)" }, { clipPath: "inset(-20% 0 -20% 0)" }], 220, { easing: "ease-out" }); }
  }
  squeeze(s) { const n = s?.nums, most = s?.spot ? s.box?.w : n?.parentNode.classList.contains("fo-medal") ? n.parentNode.clientWidth - 2 : 0; if (!n || !most) return; n.classList.remove("sq", "sq2"); if (n.scrollWidth > most) n.classList.add("sq"); if (n.scrollWidth > most) n.classList.add("sq2"); }
  write(i, h = this.t.h[i] ?? this.was[i].h, g = this.t.gold[i] ?? this.was[i].g, ph, pg) { const s = this.seats[i], w = this.was[i]; if (!s || !w) return; h = Math.max(0, h); g = Math.max(0, g); this.num(s.hearts, "heart", w.h, h, "hearts", ph); this.num(s.gold, "gold", w.g, g, "gold", pg); s.gold?.classList.toggle("rich", g >= 12); this.squeeze(s); }
  setHearts(i, n, by) { const s = this.seats[i], w = this.was[i]; if (s && w) { this.num(s.hearts, "heart", w.h, n, "hearts", !!by); this.squeeze(s); } }
  setGold(i, n, by) { const s = this.seats[i], w = this.was[i]; if (!s || !w) return; this.num(s.gold, "gold", w.g, n, "gold", !!by); s.gold.classList.toggle("rich", n >= 12); this.squeeze(s); }
  sync() { for (const p of this.t.g.players) { const s = this.seats[p.id]; if (this.kind === "cards") this.was[p.id] = { h: p.h, g: p.g }; if (!s) continue; this.write(p.id, p.h, p.g); s.el.classList.toggle("out", !p.alive); } }
  status(i, s) { const e = this.seats[i]; if (!e?.round) return; const own = s && !["ready", "thinking"].includes(s), on = s === "ready"; if (e.note) { e.note.hidden = !own; e.note.textContent = own ? s : ""; } const w = e.face.querySelector(".fo-drop"); if (on && !w) { e.face.insertAdjacentHTML("beforeend", `<i class="fo-drop">${BLANKWAX}</i>`); this.t.anim(e.face.lastElementChild, [{ transform: "scale(2.200) rotate(-14deg)", opacity: 0 }, { transform: "none", opacity: 1 }], 260); } else if (!on) w?.remove(); e.face.setAttribute("aria-label", this.t.name(i) + (on ? ", ready" : "")); }

  // ---------- steps ----------
  phase(p, was) {
    const t = this.t, want = PAGE[p] || (p === "watch" && this.kind !== "plate" ? "plate" : this.kind); let job = null; this.el.dataset.phase = p;
    if (p === "reveal" || want !== this.kind) job = this.open(want, !(p === "watch" && !this.kind)); else if (p === "over" || p === "watch") this.layout();
    const l = this.parts.leave; if (l) { l.replaceChildren(); if (this.idle && (p === "watch" || p === "reveal")) { const b = el(`<button type="button" class="fo-pen" data-act="leave" data-noskip>Leave</button>`); b.onclick = () => t.app.quit(); l.append(b); } }
    this.actions(); return p === "reveal" ? job : undefined;
  }

  // ---------- your hand ----------
  cards(why) {
    const t = this.t; if (this.kind === "plate") return;
    if (why === "new") { this.hand.replaceChildren(...(this.cards_ = t.hand.map((n, i) => { const b = cardEl(n, { button: this.kind === "cards" }); b.style.setProperty("--tilt", [-.9, .8, -.4][i % 3] + "deg"); if (this.kind === "cards") b.onclick = () => t.tap(i); return b; }))); this.layout(); }
    if (this.kind !== "cards") return; const d = t.phase === "choose" || t.phase === "discard" || why === "lock" ? t.preview() : null, pick = t.phase === "choose", disc = t.phase === "discard";
    this.cards_.forEach((b, i) => {
      const on = t.sel.has(i), c = INFO[t.hand[i]], poor = pick && !t.can(i), give = disc && t.picks.includes(i); setCard(b, { selected: on, disabled: poor });
      b.classList.toggle("off", pick && t.sel.size > 0 && !on && !t.goes(i) || why === "lock" && !on || t.phase === "locked" && !on); b.classList.toggle("poor", poor); b.classList.toggle("kept", disc && on); b.classList.toggle("giving", give);
      b.classList.toggle("wins", on && !!c.throne && d?.win === "yes"); b.classList.toggle("unmet", on && !!c.throne && d?.win === "no"); b.disabled = !pick && !disc; b.tabIndex = pick || disc ? 0 : -1;
      const x = b.querySelector(".fo-x"); if (give && !x) { seed(5); b.insertAdjacentHTML("beforeend", `<svg class="fo-x" viewBox="0 0 100 152" aria-hidden="true">${pull([[14, 18], [50, 78], [88, 136]], 4, 1.4) + pull([[86, 20], [50, 74], [13, 134]], 4, 1.4)}</svg>`); } else if (!give) x?.remove();
    });
    this.preview(d); this.actions();
  }
  // what the choice does, written onto the numbers themselves
  preview(d) {
    const t = this.t, me = t.me(), mine = this.seats[t.seat]; for (const b of this.el.querySelectorAll(".fo-pre")) b.remove(); if (!mine || !me || this.kind !== "cards") return;
    const last = this.shown || {}, now = { h: d ? d.hearts : me.h, g: d ? d.gold : me.g }; this.write(t.seat, now.h, now.g, d && now.h !== me.h && last.h !== now.h, d && now.g !== me.g && last.g !== now.g); this.shown = now; if (!d) return;
    if (d.shield) mine.face.append(el(`<i class="fo-pre fo-guard">${GUARD}</i>`));
    if (d.hit) for (const i of t.rivals()) if (t.g.players[i].alive) { const s = this.seats[i]; s.face.append(el(`<i class="fo-pre fo-cut${d.sure >= d.hit ? " sure" : ""}">${cuts(d.hit)}<b>−${d.hit}</b></i>`)); const c = s.face.lastElementChild.firstElementChild; if (this.hitWas !== d.hit) t.anim(c, [{ clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0 0)" }], 200, { easing: "ease-out" }); } this.hitWas = d.hit;
  }
  actions() {
    const t = this.t, a = this.act, p = t.phase, n = t.need; if (!a || this.kind !== "cards") return; const seal = (txt, off) => `<button type="button" class="fo-seal${txt.length > 15 ? " longer" : txt.length > 8 ? " long" : ""}" data-act="play"${off ? " disabled" : ""}>${WAX}<span>${txt}</span></button>`; let h = "";
    if (p === "choose") h = seal(t.stuck ? "Sit this round out" : "Play", !(t.sel.size || t.stuck));
    if (p === "discard") h = `<button type="button" class="fo-pen" data-act="back">Back</button>` + seal(n > 1 ? `Discard ${t.picks.length} of ${n}` : "Discard a card", t.picks.length < n);
    if (p === "locked") h = `<span class="fo-seal set">${BLANKWAX}</span>`;
    if (a.dataset.h === h) return; const f = a.contains(document.activeElement), old = a.querySelector(".fo-seal"), had = old && !old.disabled; a.dataset.h = h; a.innerHTML = h; const play = a.querySelector("[data-act=play]"), back = a.querySelector("[data-act=back]");
    if (play) { play.onclick = () => t.go(); if (!play.disabled && !had && p === "choose") t.anim(play.querySelector(".wax"), [{ transform: "scale(.5)", opacity: 0 }, { transform: "scale(1.08)", opacity: 1, offset: .7 }, { transform: "none" }], 240); } if (back) back.onclick = () => t.back_(); if (p === "locked") t.anim(a.firstElementChild, [{ transform: "scale(1.16)" }, { transform: "scale(.94)", offset: .5 }, { transform: "none" }], 240); if (f) (play && !play.disabled ? play : back)?.focus({ preventScroll: true });
  }
  refuse(i) { const b = this.cards_[i]; if (!b) return; this.t.anim(b, [0, -6, 6, -4, 4, 0].map(x => ({ transform: `translateX(${x}px)` })), 300); const g = this.seats[this.t.seat]?.gold; this.t.anim(g, [{ transform: "none" }, { transform: "scale(1.25)", color: RED, offset: .4 }, { transform: "none" }], 460); }

  // ---------- the plate ----------
  async lay(rows) {
    const t = this.t, jobs = []; for (const r of rows) { const s = this.seats[r.id]; if (!s?.spot) continue; s.due = r.cards.length || 1; s.played = r.cards.map(() => backEl(null)); s.spot.replaceChildren(...s.played); } this.plate(); let k = 0;
    for (const r of rows) for (const c of this.seats[r.id]?.played || []) jobs.push(t.anim(c, [{ transform: "translateY(-26px) scale(1.18) rotate(3deg)", opacity: 0 }, { transform: "none", opacity: 1 }], 240, { delay: k++ * 45, fill: "backwards" })); await Promise.all(jobs);
  }
  async turn(rows) { const t = this.t; await Promise.all(rows.flatMap(r => (this.seats[r.id]?.played || []).map((c, k) => flip(c, r.cards[k], t.skipping || t.still ? 0 : 340 / t.rate())))); this.plate(); }
  find(i, card, nth = 0) { const s = this.seats[i], a = (s?.played || []).filter(c => c.dataset.card === card); return a[nth] || a[0] || s?.face; }
  pay(list) { for (const x of list) { const s = this.seats[x.seat]; for (const c of s?.played || []) { const k = c.querySelector(".kc-cost"); if (k) this.t.anim(k, [{ transform: "scale(1.500)" }, { transform: "none" }], 320); } } }
  // where a thing rests, whatever movement it is in: its middle, its size
  centre(e, top = this.book) { const w = e.offsetWidth, h = e.offsetHeight; if (!w) { const b = top.getBoundingClientRect(), r = e.getBoundingClientRect(); return { x: r.left - b.left + r.width / 2, y: r.top - b.top + r.height / 2, w: r.width, h: r.height }; } let x = w / 2, y = h / 2; for (let n = e; n && n !== top; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; } return { x, y, w, h }; }
  // a stroke of the pen from one lord to another: thin where it starts, a barbed head where it lands. k: how much of it is drawn
  shape(a, b, k, n) {
    const A = this.centre(a), B = this.centre(b), mid = this.book.clientWidth / 2;
    // one above the other: the stroke goes round the cards that lie between, on the side of the page's middle
    const steep = Math.abs(B.x - A.x) < A.w * .5, side = steep ? (A.x < mid - 4 || Math.abs(A.x - mid) < 5 && A.y < B.y ? 1 : -1) : 0, out = side * Math.min(A.w, B.w) * .44; A.x += out; B.x += out;
    const far = Math.abs(B.y - A.y) > Math.min(A.h, B.h) * .8, turn = Math.sign(B.x - A.x); if (!steep && far) { A.x += turn * A.w * .34; B.x -= turn * B.w * .34; }
    // along a row, past others: over their heads
    const over = !far && Math.abs(B.x - A.x) > A.w * 1.5; if (over) { A.y -= A.h * .33; B.y -= B.h * .33; }
    const dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, edge = q => Math.min(q.w / 2 / (Math.abs(ux) || 1e-6), q.h / 2 / (Math.abs(uy) || 1e-6)), s0 = edge(A) * (steep ? .8 : .62), s1 = edge(B) * .7, x0 = A.x + ux * s0, y0 = A.y + uy * s0, x1 = B.x - ux * s1, y1 = B.y - uy * s1, D = Math.hypot(x1 - x0, y1 - y0), bow = steep ? side * (uy > 0 ? -1 : 1) * Math.min(60, D * .2) : over ? Math.min(A.h * .5, 10 + D * .14) * (dx > 0 ? -1 : 1) : Math.min(46, D * .13) * (dx + dy * .3 >= 0 ? 1 : -1), mx = (x0 + x1) / 2 - uy * bow, my = (y0 + y1) / 2 + ux * bow, wide = (this.leaves.length > 1 ? 8 : 6.5) + Math.min(4, n) * 1.6, head = Math.min(38, 17 + wide * 1.600, D * .55);
    const pt = t => [(1 - t) ** 2 * x0 + 2 * t * (1 - t) * mx + t * t * x1, (1 - t) ** 2 * y0 + 2 * t * (1 - t) * my + t * t * y1], tan = t => { const x = 2 * (1 - t) * (mx - x0) + 2 * t * (x1 - mx), y = 2 * (1 - t) * (my - y0) + 2 * t * (y1 - my), l = Math.hypot(x, y) || 1; return [x / l, y / l]; }; seed(A.x * 3 + B.y * 7); const N = 16, up = [], down = [], end = Math.max(.02, k), hk = Math.min(1, head / D), stop = Math.max(.01, end - hk * .72);
    for (let i = 0; i <= N; i++) { const t = stop * i / N, [x, y] = pt(t), [tx, ty] = tan(t), w = (.5 + (wide - .5) * (i / N) ** .8) * (1 + jit(.13)) / 2; up.push([x - ty * w, y + tx * w]); down.unshift([x + ty * w, y - tx * w]); }
    const [x, y] = pt(end), [tx, ty] = tan(end), hw = head * .46, bx = x - tx * head, by = y - ty * head, f = p => p.map(v => v.toFixed(1)).join(" "); return { d: `M${[...up, [bx - ty * hw, by + tx * hw], [x, y], [bx + ty * hw, by - tx * hw], ...down].map(f).join("L")}Z`, x, y };
  }
  // draw `html` on every leaf, where it lies on the book
  ink(html) { const b = this.book.getBoundingClientRect(); return this.leaves.map(l => { const r = l.getBoundingClientRect(), g = document.createElementNS("http://www.w3.org/2000/svg", "g"); g.setAttribute("transform", `translate(${(b.left - r.left).toFixed(1)} ${(b.top - r.top).toFixed(1)})`); g.innerHTML = html; l.querySelector(".fo-ink").append(g); return g; }); }
  redraw() { for (const l of this.leaves) l.querySelector(".fo-ink").replaceChildren(); for (const b of this.blows) b.on = this.ink(`<path class="fo-blow${b.old ? " old" : ""}${b.n ? "" : " stopped"}" d="${this.shape(b.a.face, b.b.face, 1, b.n).d}"/>`); }
  async blow(b) {
    const t = this.t; b.on = this.ink(`<path class="fo-blow${b.n ? "" : " stopped"}" d=""/>`); this.blows.push(b); const draw = k => { const d = this.shape(b.a.face, b.b.face, k, b.n).d; for (const g of b.on) g.firstElementChild?.setAttribute("d", d); };
    if (t.still || t.skipping) return draw(1); const ms = 170 / t.rate(), from = performance.now(); await new Promise(done => { let over = false; const end = () => { if (!over) { over = true; draw(1); done(); } }; setTimeout(end, ms + 120); const step = () => { if (over || t.dead) return end(); const k = (performance.now() - from) / ms; if (k >= 1 || t.skipping) return end(); draw(k * k * (3 - 2 * k)); requestAnimationFrame(step); }; step(); });
  }
  mark(s, cls, html, pop = true) { let m = s.face.querySelector("." + cls); if (!m) { m = el(`<i class="fo-mark ${cls}"></i>`); s.face.append(m); } m.innerHTML = html; if (pop) this.t.anim(m, [{ transform: "scale(1.700)", opacity: 0 }, { transform: "none", opacity: 1 }], 200); return m; }
  async strike(g) {
    const t = this.t, hits = g.volleys.filter(v => v.shots.length), from = [...new Set(hits.map(v => this.find(g.from, v.card, v.nth)))], who = this.seats[g.from]; if (!who) return; who.el.classList.add("acting"); for (const b of this.blows) if (!b.old) { b.old = true; for (const x of b.on) x.firstElementChild?.classList.add("old"); }
    for (const c of from) t.anim(c, [{ transform: "none" }, { transform: "scale(1.090)" }, { transform: "scale(1.090)", offset: .7 }, { transform: "none" }], 560); await t.sleep(130); let first = true;
    await Promise.all(g.targets.map(async x => {
      const to = this.seats[x.to]; if (!to) return; await this.blow({ a: who, b: to, n: x.n }); if (t.dead) return;
      if (x.n) { to.cut = (to.cut || 0) + x.n; this.mark(to, "fo-gash", cuts(to.cut)); if (x.to === t.seat && !t.still) t.app.fx.shake?.(Math.min(.7, .2 + x.n * .14)); } else this.mark(to, "fo-held", GUARD);
      if (first || x.to === t.seat) { first = false; t.land(g.from, x.to, x.n, x.pierce); } else if (x.n) { t.setHearts(x.to, t.h[x.to] - x.n); this.mood(x.to, "hurt"); } else this.mood(x.to, "smug");
      if (x.n) await t.anim(to.face, [0, -5, 4, -3, 0].map(d => ({ transform: `translateX(${d}px)` })), 240);
    })); await t.sleep(200); who.el.classList.remove("acting");
  }
  // coins and hearts go from the card that gave them to where they are written
  async fly(list, icon, at_, n) {
    const t = this.t; if (t.still || t.skipping) return; await Promise.all(list.map(x => { const s = this.seats[x.seat], from = s && at_(x), to = s && (icon === "gold" ? s.gold : s.hearts)?.firstElementChild; if (!from || !to) return; const A = this.centre(from), B = this.centre(to);
      return Promise.all(Array.from({ length: Math.min(6, n(x)) }, async (_, k) => { const c = el(`<i class="fo-fly ${icon}">${statIcon(icon)}</i>`); c.style.cssText = `left:${B.x}px;top:${B.y}px`; this.book.append(c); const dx = A.x - B.x + (k % 3 - 1) * 14, dy = A.y - B.y + (k % 2) * 10; await t.anim(c, [{ transform: `translate(${dx}px,${dy}px) scale(.5)`, opacity: 0 }, { transform: `translate(${dx}px,${dy - 16}px) scale(1.300)`, opacity: 1, offset: .35 }, { transform: "translate(0,0) scale(.9)", opacity: 1 }], 480, { delay: k * 55, fill: "backwards", easing: "cubic-bezier(.5,0,.4,1)" }); c.remove(); })); }));
  }
  gold(list) { return this.fly(list, "gold", x => this.find(x.seat, x.cards[0] || x.bonus[0]?.card), x => x.total); }
  heal(list) { return this.fly(list, "heart", x => this.find(x.seat, x.cards[0]?.card), x => x.n); }
  async out(list) { await Promise.all(list.map(i => { const s = this.seats[i]; if (!s?.box) return; const { w, h } = s.box; s.el.classList.add("out"); s.face.querySelector(".fo-gash")?.remove(); seed(i + 3); const m = this.mark(s, "fo-gone", `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${pull([[w * .1, h * .12], [w * .5, h * .52], [w * .92, h * .9]], 5, 1.6) + pull([[w * .9, h * .1], [w * .48, h * .5], [w * .08, h * .92]], 5, 1.6)}</svg>`, false); return this.t.anim(m, [{ clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0 0)" }], 360, { easing: "ease-in-out" }); })); }
  async burn(list) { await Promise.all(list.map(async x => { const c = this.find(x.seat, x.card); if (!c?.dataset?.card) return; await this.t.fx("burn", c); c.classList.add("burnt"); })); }
  async won(w) { const t = this.t, c = w.card && this.find(w.seats[0], w.card); for (const i of w.seats) { const s = this.seats[i]; if (!s) continue; s.el.classList.add("king"); this.mark(s, "fo-crown", `<svg viewBox="-14 -12 28 22" aria-hidden="true"><path d="M-10 7-12-6-5-.500 0-10 5-.500 12-6 10 7Z" fill="#e2b64a" stroke="${INK}" stroke-width="1.500" stroke-linejoin="round"/></svg>`); } if (c) { c.classList.add("crowned"); await t.anim(c, [{ transform: "none" }, { transform: "scale(1.120)" }, { transform: "none" }], 600); } else await t.sleep(400); }
  async clear() { await this.t.sleep(260); }   // the picture stays until the page is turned

  // ---------- buying: four plates, all the same size ----------
  choices() {
    const t = this.t; this.shop.replaceChildren(...FACTIONS.map(f => { const n = t.left(f), b = backEl(f, { button: true }); b.dataset.deck = f; b.setAttribute("aria-label", n ? `Buy a ${f} card for 2 gold` : `The ${f} deck is empty`); if (!n) { b.disabled = true; b.classList.add("disabled"); } else b.firstElementChild.insertAdjacentHTML("beforeend", emblem("cost-2", "kc-cost")); b.onclick = () => t.buy(f); return b; }),
      (() => { const b = el(`<button type="button" class="kc fo-none" data-act="nobuy"><span class="kc-obj">${PURSE}<b>Don’t buy</b></span></button>`); b.onclick = () => t.buy(null); return b; })());
  }
  async bought(log, mine) {
    const t = this.t; if (this.kind !== "shop") return t.sleep(log.length ? 250 : 150); const jobs = [], stamped = {}; for (const b of this.shop.children) { b.disabled = true; b.classList.toggle("off", mine ? b.dataset.deck !== mine.fac : b.dataset.act !== "nobuy"); }
    // who else took from which deck: their faces, pressed beside it
    for (const b of log) if (b.id !== t.seat) { const deck = this.shop.querySelector(`[data-deck="${b.fac}"]`), k = stamped[b.fac] = (stamped[b.fac] || 0) + 1; if (!deck) continue; const m = el(`<i class="fo-took" role="img" aria-label="${esc(t.name(b.id))} bought here" style="--back:${t.back(b.id)};">${t.face(b.id)}</i>`), q = deck.getBoundingClientRect(), o = this.parts.desk.getBoundingClientRect(); m.style.left = q.left - o.left + 8 + (k - 1) * Math.min(38, (q.width - 48) / 3) + "px"; m.style.top = q.bottom - o.top - 18 + "px"; this.parts.desk.append(m); jobs.push(t.anim(m, [{ transform: "scale(2)", opacity: 0 }, { transform: "none", opacity: 1 }], 240, { delay: k * 90, fill: "backwards" })); }
    if (mine) {
      const deck = this.shop.querySelector(`[data-deck="${mine.fac}"]`), at = deck?.getBoundingClientRect(), c = backEl(mine.fac), body = this.parts.desk, o = body.getBoundingClientRect(); c.classList.add("fo-new"); if (at) { c.style.cssText = `left:${at.left - o.left}px;top:${at.top - o.top}px;--card-w:${at.width}px`; body.append(c); const throne = INFO[mine.card].throne; t.sfx(throne ? "throne" : "flip");
        await t.anim(c, [{ transform: "none" }, { transform: "translateY(-8px) scale(1.050)" }], 150); await flip(c, mine.card, t.still || t.skipping ? 0 : 400 / t.rate()); if (throne) c.classList.add("crowned"); await t.sleep(950); }
      const from = c.getBoundingClientRect(); t.hand = t.me().hand.slice(); this.cards("new"); c.remove(); const last = this.cards_[t.hand.lastIndexOf(mine.card)]; if (last) await t.from(last, from, 320);
    }
    await Promise.all(jobs); if (!mine) await t.sleep(log.length ? 800 : 150); else if (jobs.length) await t.sleep(150);
  }
  async deal(names, kept) {
    const t = this.t, job = this.kind === "cards" ? null : this.open("cards"); this.cards("new"); await Promise.all([job, ...this.cards_.slice(kept).map((c, k) => { t.later((120 + k * 80) / t.rate(), () => t.sfx("deal")); return t.anim(c, [{ transform: "translateY(60px) rotate(6deg) scale(1.080)", opacity: 0 }, { transform: "none", opacity: 1 }], 300, { delay: 120 + k * 80, fill: "backwards" }); })]);
  }

  // ---------- what a lord says: a small banner by their medallion, or a note at the head of the page if they aren't on it ----------
  speak(i, text) {
    const t = this.t, b = el(`<p class="fo-say" aria-live="polite"><i style="--back:${t.back(i)}">${t.face(i, "calm")}</i><span>${esc(text)}</span></p>`); this.root.append(b);
    const hang = this.rehang = () => {
      const s = this.seats[i]?.el.isConnected && this.seats[i], c = { left: 0, top: 0, width: this.root.clientWidth, height: this.root.clientHeight }, spot = e => { const q = this.centre(e, this.root); return { left: q.x - q.w / 2, top: q.y - q.h / 2, right: q.x + q.w / 2, bottom: q.y + q.h / 2, width: q.w, height: q.h }; }, words = b.querySelector("span"); b.classList.toggle("note", !s); b.querySelector(".fo-scroll")?.remove(); b.style.maxWidth = Math.min(290, c.width - 52) + "px"; words.style.width = ""; const rg = document.createRange(); rg.selectNodeContents(words); words.style.width = Math.ceil(rg.getBoundingClientRect().width) + 2 + "px"; const w = b.offsetWidth, h = b.offsetHeight; let x, y, tail = null;
      if (s) { const r = spot(s.face), mid = r.left - c.left + r.width / 2, L = this.leaves.map(spot).find(q => q.left <= r.left + 4 && q.right >= r.right - 4) || c; x = clamp(mid - w / 2, L.left - c.left + 20, L.right - c.left - w - 18); const under = spot(s.el); y = s.spot ? r.top - c.top + Math.max(10, r.height - h - 12) : under.bottom - c.top + 11; tail = s.spot ? null : mid - x; if (!s.spot && y + h > c.height - 12) { y = c.height - h - 12; tail = null; } }
      else { const L = spot(this.leaves[this.leaves.length - 1]); x = L.left - c.left + (L.width - w) / 2; y = L.top - c.top + 12; }
      b.style.left = x + "px"; b.style.top = y + "px"; seed(w + h); const up = tail == null ? [] : [[clamp(tail - 8, 16, w - 26), 1.5], [clamp(tail, 12, w - 12), -9], [clamp(tail + 8, 26, w - 14), 1.5]];
      b.insertAdjacentHTML("afterbegin", `<svg class="fo-scroll" viewBox="-12 -12 ${w + 24} ${h + 24}" aria-hidden="true">${pen([[2, 8], [-9, 11], [-3, h * .55 + 4], [-9, h + 5], [10, h + 3]], { fill: "#c9ae7c", w: 1.400 }) + pen([[w - 2, 8], [w + 9, 11], [w + 3, h * .55 + 4], [w + 9, h + 5], [w - 10, h + 3]], { fill: "#c9ae7c", w: 1.400 }) + pen([[1.5, 1.5], ...up, [w - 1.5, 1.5], [w - 1.5, h - 1.5], [1.5, h - 1.5]], { fill: "#f4e8cb", w: 1.700, amp: .5 })}</svg>`);
    }; hang(); document.fonts?.ready.then(() => { if (this.rehang === hang) hang(); }); t.anim(b, [{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], 200); return () => { if (this.rehang === hang) this.rehang = null; b.remove(); };
  }
}
// without the title, where there's no room for it
const short = (n, most = 11) => { const a = n.split(" "); return n.length > most && a.length > 1 && /^(The|Sir|Lady|Lord|Baron|Dame|Brother|Master|Mistress|Old)$/.test(a[0]) ? a.slice(1).join(" ") : n; };
export const battle = (root, app, params) => mountTable(root, app, params, Folio);

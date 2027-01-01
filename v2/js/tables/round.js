// Round: the classic table, seen from above. The plates stand on real oak with an iron rim, hearts are tokens that crack and are swept off,
// gold lies in stacks of coins that slide across the wood, and your cards go onto an inlay with a crown cut into it.
import { mountTable, el, clamp } from "../table.js";
import { Board } from "../board.js";

const CROWN = "M8 34 5 15l11 8 8-14 8 14 11-8-3 19z";   // the crown on the card backs (48 × 48), carved here

// ---------- the tokens, drawn once ----------
const uri = s => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
const HEART = "M20 33C8.500 25 3 18.500 3 12 3 6.800 6.800 3.200 11.300 3.200c3.600 0 6.900 2 8.700 5.300 1.800-3.300 5.100-5.300 8.700-5.300C33.200 3.200 37 6.800 37 12c0 6.500-5.500 13-17 21Z", CRACK = "M20.500 7.500 16 14.500l7.500 5L17 26l3.500 7";
const heart = (red, dark, low, more = "") => uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><g stroke="#1c0d07" stroke-width="2.400" stroke-linejoin="round"><path transform="translate(0 4)" d="${HEART}" fill="${low}"/><path d="${HEART}" fill="${red}"/></g><path d="M28.700 4.600c3.800 0 7 3 7 7.400C35.700 18 30.500 24 20 31.400c6.500-8 9.500-15.400 8.700-26.800Z" fill="${dark}"/><path d="M7 12c0-3 1.800-5 4.300-5.200" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2.400" stroke-linecap="round"/>${more}</svg>`);
const ART = {
  "--rd-heart": heart("#d8402f", "#a92a1e", "#5e1710"),
  "--rd-crack": heart("#a5382b", "#7c2219", "#47120c", `<path d="${CRACK}" fill="none" stroke="#1c0d07" stroke-width="6" stroke-linejoin="bevel"/><path d="${CRACK}" fill="none" stroke="#f3c7a4" stroke-width="1.800" stroke-linejoin="bevel"/>`),
  "--rd-coin": uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffe9a3"/><stop offset=".45" stop-color="#e3b04a"/><stop offset="1" stop-color="#a86f1e"/></linearGradient></defs><circle cx="20" cy="20" r="19" fill="url(#a)" stroke="#2a1807" stroke-width="2"/><circle cx="20" cy="20" r="15.800" fill="none" stroke="#7d5114" stroke-width="2.200" stroke-dasharray="1.400 2"/><circle cx="20" cy="20" r="13" fill="#d9a441" stroke="#8a5a17" stroke-width="1.200"/><path transform="translate(8.200 8.400) scale(.49)" d="${CROWN}" fill="#8a5a17" stroke="#8a5a17" stroke-width="2.500" stroke-linejoin="round"/></svg>`),
};
const px = v => Math.round(v * 10) / 10 + "px", CUT = `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="${CROWN}M8.500 37.500h31v3h-31z"/></svg>`;

class Round extends Board {
  constructor(t, root) { super(t, root); this.kind = "rd"; this.price = `<span class="rd-price"><i class="rd-c"></i><i class="rd-c"></i></span>`; }
  dress() { for (const k in ART) this.el.style.setProperty(k, ART[k]); this.under.innerHTML = `<canvas></canvas><div class="rd-tray">${CUT}</div>`; this.painted = ""; this.t.app.scene.pause?.(true); }   // the hall is out of sight from here
  gone() { super.gone(); this.t.app.scene.pause?.(false); }
  // the wood is drawn once for each size of the screen; its rim runs under the plates
  size(L) {
    const { W, H } = L, a = L.spot[this.t.seat], tray = this.under.lastChild, ys = L.rv.map(i => L.seat[i].y + L.seat[i].h / 2), on = L.comp === "B" && a && !a.cell && L.plays; tray.classList.toggle("on", !!on); if (on) Object.assign(tray.style, { left: px(a.x - 4), top: px(a.y - 6), width: px(a.w + 8), height: px(a.h + 2) });
    const key = [W, H, L.n].join(); if (this.painted === key) return; this.painted = key; const wide = W > H, cv = this.under.firstChild, r = Math.min(2, devicePixelRatio || 1); cv.width = W * r; cv.height = H * r; const x = cv.getContext("2d"); x.scale(r, r);
    try { wood(x, W, H, { T: { cx: W / 2, rx: wide ? W / 2 - 14 : W * .57, y0: Math.min(...ys, H * .2), ry: wide ? H * .36 : W * .42, y1: H - 5, rb: wide ? H * .34 : W * .2 } }); } catch (e) { console.error("table:", e); }
  }
  // ---------- hearts and gold, as things on the table ----------
  drawHearts(s, n) {
    const d = this.look, p = this.t.g.players[s.i], hit = d && !s.me && p.alive ? Math.min(n, d.hit) : 0, more = d && s.me ? Math.max(0, d.hearts - n) : 0, all = n + more; s.hearts.dataset.n = all;
    s.hearts.innerHTML = all > 5 ? `<i class="rd-h"></i><b>${n}</b>` : Array.from({ length: all }, (_, k) => `<i class="rd-h${k >= n ? " ghost" : k >= n - hit ? " crack" : ""}"></i>`).join("") || `<i class="rd-h none"></i>`;
  }
  drawGold(s, n) { const k = clamp(Math.ceil(n / 2), 1, 7); s.gold.innerHTML = `<span class="rd-pile" style="--k:${k}">${Array.from({ length: k }, (_, j) => `<i class="rd-c${n ? "" : " none"}" style="--j:${j}"></i>`).join("")}</span><b>${n}</b>`; }
  preview(d) { this.look = d; super.preview(null); for (const i in this.seats) { const s = this.seats[i]; this.drawHearts(s, s.h); this.drawGold(s, s.g); } super.preview(d); }
  setHearts(i, n, by) {
    const s = this.seats[i], t = this.t; if (!s) return; const lost = by < 0 && !t.still && !t.skipping ? [...s.hearts.querySelectorAll(".rd-h:not(.none)")].slice(by).map(e => this.box(e)) : []; if (by) this.look = null; super.setHearts(i, n, by);
    // the token cracks in two and the halves are swept off the table
    lost.forEach((b, k) => { for (const side of [-1, 1]) { const e = el(`<i class="rd-half ${side < 0 ? "l" : "r"}" style="left:${px(b.x - b.w / 2)};top:${px(b.y - b.w / 2)};width:${px(b.w)};height:${px(b.w)}"></i>`); this.fly.append(e); t.anim(e, [{ transform: "scale(1.5)" }, { transform: `translate(${side * 3}px,0) scale(1.5) rotate(${side * 9}deg)`, offset: .35 }, { transform: `translate(${side * 16 + 30}px,${s.me ? 26 : -26}px) rotate(${side * 70}deg)`, opacity: 0 }], 900, { delay: k * 60, fill: "both", easing: "ease-in" }).then(() => e.remove()); } });
  }
  setGold(i, n, by) {
    const s = this.seats[i]; super.setGold(i, n, by); if (!s || !(by < 0)) return; const t = this.t, a = this.box(s.gold.firstElementChild), pile = i === t.seat && t.phase === "bought" && this.shop.querySelector(`[data-deck="${t.choice}"] .card-obj`), b = pile ? this.box(pile) : { x: this.L.W / 2, y: this.L.H * .45 };
    for (let k = 0; k < Math.min(4, -by); k++) this.slide(a, { x: b.x + (k - .5) * 16, y: b.y }, 380, k * 70);
  }
  box(e) { const r = e.getBoundingClientRect(), o = this.el.getBoundingClientRect(); return { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2, w: r.width, h: r.height }; }
  // one coin slides across the wood
  slide(a, b, ms, delay = 0) {
    const t = this.t, w = 22; if (t.still || t.skipping) return Promise.resolve(); const e = el(`<i class="rd-c rd-fly" style="width:${w}px;height:${w}px;left:${px(b.x - w / 2)};top:${px(b.y - w / 2)}"></i>`); this.fly.append(e);
    return t.anim(e, [{ transform: `translate(${a.x - b.x}px,${a.y - b.y}px) rotate(-240deg)`, opacity: 0 }, { opacity: 1, offset: .12 }, { transform: "none", opacity: 1 }], ms, { delay, fill: "backwards", easing: "cubic-bezier(.3,.1,.25,1)" }).then(() => e.remove());
  }
  async gold(list) { await Promise.all(list.flatMap(x => { const s = this.seats[x.seat]; if (!s) return []; const a = this.box(this.find(x.seat, x.cards[0] || x.bonus[0]?.card)), b = this.box(s.gold.firstElementChild); return Array.from({ length: Math.min(8, x.total) }, (_, j) => this.slide({ x: a.x + (j % 3 - 1) * 9, y: a.y + (j % 2) * 8 }, b, 520, j * 90)); })); }
}

// ---------- the table, seen from above ----------
// flagstones, an oak top in planks, an iron rim with rivets, a brass line, and a crown cut into the middle by someone with time and a knife
function wood(c, W, H, { T }) {
  let seed = 7919; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, r = (a, b) => a + rnd() * (b - a), TAU = Math.PI * 2;
  const shape = d => { const p = new Path2D(), rx = T.rx - d, ry = T.ry - d, rb = Math.max(20, T.rb - d), a = T.y0 + T.ry, b = Math.max(a, T.y1 - T.rb); p.ellipse(T.cx, a, rx, ry, 0, Math.PI, TAU); p.lineTo(T.cx + rx, b); p.ellipse(T.cx, b, rx, rb, 0, 0, Math.PI); p.closePath(); return p; };
  // the floor
  c.fillStyle = "#0e0b09"; c.fillRect(0, 0, W, H); const fs = clamp(W / 5, 74, 150); for (let y = -fs / 2, k = 0; y < H + fs; y += fs * .8, k++) for (let x = -fs * (k % 2 ? .5 : 1); x < W + fs; x += fs * 1.25) { const v = r(18, 30); c.fillStyle = `rgb(${v + 8},${v + 3},${v})`; c.beginPath(); c.roundRect(x + 2, y + 2, fs * 1.25 - 4, fs * .8 - 4, 5); c.fill(); c.strokeStyle = "rgba(255,210,150,.05)"; c.lineWidth = 1; c.stroke(); }
  c.save(); c.shadowColor = "rgba(0,0,0,.9)"; c.shadowBlur = 46; c.shadowOffsetY = 16; c.fillStyle = "#1c110a"; c.fill(shape(-8)); c.fill(shape(-8)); c.restore();
  // the planks run the long way
  c.save(); c.clip(shape(0)); const across = W > H; if (across) c.transform(0, 1, 1, 0, 0, 0); const B = across ? H : W, L = across ? W : H, pw = clamp(B / 6.500, 58, 104);
  for (let u = -r(10, pw * .6), k = 0; u < B; k++) {
    const w = pw * r(.86, 1.14), hue = r(20, 27), lit = r(14, 20), sat = r(36, 46), cuts = [0, r(.25, .75) * L, L + 10].filter((_, j) => k % 2 || j !== 1);
    for (let s = 0; s < cuts.length - 1; s++) {
      const a = cuts[s], b = cuts[s + 1], dl = s ? r(-2.500, 2.500) : 0; c.save(); c.beginPath(); c.rect(u, a, w, b - a); c.clip(); const g = c.createLinearGradient(u, 0, u + w, 0); g.addColorStop(0, `hsl(${hue},${sat}%,${lit + dl + 2}%)`); g.addColorStop(.5, `hsl(${hue},${sat}%,${lit + dl}%)`); g.addColorStop(1, `hsl(${hue - 2},${sat}%,${lit + dl - 2.500}%)`); c.fillStyle = g; c.fillRect(u, a, w, b - a);
      const knots = Array.from({ length: rnd() < .55 ? 1 : 0 }, () => ({ u: u + w * r(.25, .75), v: r(a, b), a: r(5, 10), l: r(26, 52) })), f = r(.004, .009), ph = r(0, 9), amp = r(2, 7), ph2 = r(0, 9);
      for (let q = 0, m = Math.round(w / 2.300); q < m; q++) {
        const u0 = u + (q + r(-.4, .4)) * w / m, dark = rnd() < .68; c.beginPath(); for (let v = a - 6; v <= b + 8; v += 9) { let x = u0 + Math.sin(v * f + ph) * amp + Math.sin(v * f * 2.700 + ph2) * amp * .35; for (const n of knots) { const d = x - n.u; x += Math.sign(d || 1) * n.a * 1.500 * Math.exp(-(((v - n.v) / n.l) ** 2)) * Math.exp(-Math.abs(d) / (n.a * 2.200)); } v < a ? c.moveTo(x, v) : c.lineTo(x, v); }
        c.strokeStyle = dark ? `rgba(18,8,3,${r(.1, .38)})` : `rgba(232,164,96,${r(.03, .13)})`; c.lineWidth = r(.5, 1.700); c.stroke();
      }
      for (const n of knots) for (let j = 4; j > 0; j--) { c.beginPath(); c.ellipse(n.u, n.v, n.a * j / 4.600, n.a * j / 2.900, 0, 0, TAU); c.fillStyle = j === 4 ? "rgba(40,18,8,.5)" : j % 2 ? "rgba(20,8,3,.55)" : "rgba(96,52,24,.5)"; c.fill(); }
      c.restore();
      if (s) { c.fillStyle = "rgba(8,4,2,.85)"; c.fillRect(u, a - 1, w, 2.400); c.fillStyle = "rgba(255,200,140,.12)"; c.fillRect(u, a + 1.400, w, 1); for (const [q, d] of [[.2, -11], [.8, -11], [.2, 11], [.8, 11]]) nail(c, u + w * q, a + d, 2.600); }
    }
    c.fillStyle = "rgba(7,3,1,.9)"; c.fillRect(u + w - 1.300, 0, 2.600, L); c.fillStyle = "rgba(255,200,140,.11)"; c.fillRect(u + w + 1.300, 0, 1.100, L); u += w;
  }
  // what years of use left behind: cuts, and rings from wet cups
  for (let k = 0; k < 34; k++) { const x = r(0, B), y = r(0, L), a = r(0, TAU), l = r(8, 46); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.strokeStyle = `rgba(12,5,2,${r(.15, .4)})`; c.lineWidth = r(.6, 1.300); c.stroke(); c.translate(.9, .9); c.strokeStyle = "rgba(255,205,150,.08)"; c.stroke(); c.translate(-.9, -.9); }
  for (const [x, y, q] of [[.16, .5, 21], [.87, .6, 24], [.8, .31, 19]]) { const X = x * B, Y = y * L; for (let j = 0; j < 3; j++) { c.beginPath(); c.arc(X + r(-1, 1), Y + r(-1, 1), q + j * .7, r(0, 2), r(3.800, 6.200)); c.strokeStyle = `rgba(20,8,4,${r(.14, .3)})`; c.lineWidth = r(1, 2.800); c.stroke(); } }
  c.restore();
  // torches stand at both ends
  c.save(); c.clip(shape(0)); for (const [x, y, q, a] of [[-.04 * W, H * .3, Math.max(W, H) * .52, .5], [1.040 * W, H * .24, Math.max(W, H) * .48, .44]]) { const g = c.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, `rgba(255,164,74,${a})`); g.addColorStop(.35, `rgba(240,130,50,${a * .42})`); g.addColorStop(1, "rgba(200,90,30,0)"); c.globalCompositeOperation = "soft-light"; c.fillStyle = g; c.fillRect(0, 0, W, H); c.globalCompositeOperation = "screen"; c.globalAlpha = .2; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  c.globalCompositeOperation = "source-over"; const v = c.createRadialGradient(W / 2, H * .42, Math.min(W, H) * .22, W / 2, H * .46, Math.max(W, H) * .68); v.addColorStop(0, "rgba(10,5,2,0)"); v.addColorStop(1, "rgba(8,4,2,.66)"); c.fillStyle = v; c.fillRect(0, 0, W, H);
  c.lineWidth = 30; c.strokeStyle = "rgba(0,0,0,.28)"; c.stroke(shape(4)); c.restore();
  // the rim: a hoop of beaten iron, riveted down, and a brass line inside it
  for (const [d, w, s] of [[17, 1.600, "rgba(10,5,2,.9)"], [18.500, 1.500, "#8d6a2c"], [0, 21, "#0b0908"], [0, 17, "#37322d"], [-4.500, 5, "#544c43"], [5.500, 3, "#1e1b18"], [-6.800, 1.300, "rgba(255,206,146,.42)"], [7.600, 1.200, "rgba(0,0,0,.7)"]]) { c.lineWidth = w; c.strokeStyle = s; c.stroke(shape(d)); }
  const a0 = T.y0 + T.ry, turns = Math.max(7, Math.round((Math.PI * (T.rx + T.ry) / 2) / 64)); for (let k = 0; k <= turns; k++) { const a = Math.PI + Math.PI * k / turns; nail(c, T.cx + Math.cos(a) * T.rx, a0 + Math.sin(a) * T.ry, 3.400, 1); } const b0 = Math.max(a0, T.y1 - T.rb); for (let k = 0; k <= turns; k++) { const a = Math.PI * k / turns; nail(c, T.cx + Math.cos(a) * T.rx, b0 + Math.sin(a) * T.rb, 3.400, 1); }
}
function nail(c, x, y, q, iron) { c.beginPath(); c.arc(x + .6, y + 1.200, q + .8, 0, 7); c.fillStyle = "rgba(0,0,0,.75)"; c.fill(); c.beginPath(); c.arc(x, y, q, 0, 7); c.fillStyle = iron ? "#7a6d5e" : "#4a4038"; c.fill(); c.beginPath(); c.arc(x - q * .3, y - q * .35, q * .42, 0, 7); c.fillStyle = iron ? "rgba(255,226,180,.75)" : "rgba(255,220,170,.35)"; c.fill(); }
export const battle = (root, app, params) => mountTable(root, app, params, Round);

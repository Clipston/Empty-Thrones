// The cards act on each other: what a reveal looks like on the tables of the new versions (v2/js/board.js calls this, table.js gives the order).
// A sword leaves its Strike card and flies at the cards of the others. A Shield card lifts its shield in front of itself: the sword stops there and is thrown back.
// With no shield it cuts through the card and takes a heart from the lord behind it. Coins go into a card that costs gold, and pour out of one that gives it.
// Cards that work together knock against each other first. Everything here is for show: numbers come from table.js, and with no movement wanted only the marks are left.
import ET from "../../js/engine.js";
import { partner } from "../../js/reveal.js";

const { INFO } = ET, RAD = Math.PI / 180;
const el = html => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), px = v => v.toFixed(1) + "px";
const is = (c, move) => INFO[c?.dataset?.card]?.move === move;
// where things are printed on a card (440 × 669): the move's round picture, and the price
const MOVE = [.5, 288 / 669], PRICE = [354 / 440, 87 / 669], SMALL = { Strike: .31, Shield: .24 };   // how wide (the sword: how long) the printed thing is, in card widths

// ---------- the things that leave the cards, drawn after the cards' own pictures ----------
const SWORD = `<svg viewBox="0 0 60 160" aria-hidden="true"><g stroke="#2b0705" stroke-width="3.400" stroke-linejoin="round" stroke-linecap="round"><path d="M30 3 41 24V104H19V24Z" fill="#d9564b"/><path d="M26 116h8v25h-8Z" fill="#a22a24"/><path d="M6 99q6 5 12 4h24q6 1 12-4 3 9-3 15-9 2-21 2t-21-2Q3 108 6 99Z" fill="#c43d35"/><circle cx="30" cy="148" r="8.500" fill="#c43d35"/></g><path d="M30 5 39.500 24.500V102H30Z" fill="#a92c26"/><path d="M29 8 20.800 25V102h3V27Z" fill="#ffb3a6"/><path d="M30 24V101" stroke="#5c110d" stroke-width="2"/><path d="M26 122h8M26 128h8M26 134h8" stroke="#5c110d" stroke-width="2"/><path d="M9 104q20 7 42 0M25 145q2-4 6-4" fill="none" stroke="#ffa497" stroke-width="2" stroke-linecap="round"/></svg>`;
const SHIELD = `<svg viewBox="0 0 106 132" aria-hidden="true"><path d="M53 3C38 12 21 15 4 14V58C4 92 25 116 53 129 81 116 102 92 102 58V14C85 15 68 12 53 3Z" fill="#6d87ad" stroke="#0c1422" stroke-width="5" stroke-linejoin="round"/><path d="M53 13C40 20 27 22.500 13 22.500V58C13 86 29 106 53 118Z" fill="#3e5d8d"/><path d="M53 13C66 20 79 22.500 93 22.500V58C93 86 77 106 53 118Z" fill="#253c62"/><path d="M8.500 18.500C25 18.500 39 15.500 53 7.500 67 15.500 81 18.500 97 18.500" fill="none" stroke="#c9dbf5" stroke-width="2.200" stroke-linecap="round"/><path d="M53 14V117" stroke="#16253f" stroke-width="1.600"/></svg>`;
const HEART = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.500C5.500 16.600 2 13 2 8.400 2 5.200 4.400 3 7.200 3 9.200 3 11 4 12 5.800 13 4 14.800 3 16.800 3 19.600 3 22 5.200 22 8.400c0 4.600-3.500 8.200-10 13.100Z" fill="#dc4436" stroke="#35090a" stroke-width="1.400" stroke-linejoin="round"/><path d="M5 8.300c0-1.700 1.100-2.800 2.500-2.900" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.500" stroke-linecap="round"/></svg>`;
const NICKS = `<svg class="cl-nicks" viewBox="0 0 106 132" aria-hidden="true">${["M28 34 50 60 47 63Z", "M80 40 58 78 62 80Z", "M30 84 54 92 52 96Z"].map(d => `<path d="${d}" fill="#dce9ff" stroke="#0c1422" stroke-width="2.400" stroke-linejoin="round"/>`).join("")}</svg>`;
const CUT = `<svg viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true"><path d="M0 11Q30 3 54 6T100 9Q72 15 50 15T0 11Z" fill="#ffb58f"/><path d="M4 11Q32 5 54 7.500T95 9.500Q72 13 50 13.500T4 11Z" fill="#190604"/></svg>`;
export const ART = { sword: SWORD, shield: SHIELD, heart: HEART, cut: CUT };

export class Clash {
  constructor(board, art) { this.b = board; this.t = board.t; this.art = { ...ART, ...art }; }
  get quiet() { return this.t.still || this.t.skipping || this.t.dead; }
  // ---------- where things are ----------
  box(e) { const r = e.getBoundingClientRect(), o = this.b.el.getBoundingClientRect(); return { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2, w: r.width, h: r.height }; }
  // a place on a card, seen from the board; `page` seen from the page, for the canvas effects
  spot(c, [u, v] = MOVE) { const q = this.box(c); return c.dataset?.card ? { x: q.x + (u - .5) * q.w, y: q.y + (v - .5) * q.h, w: q.w } : { ...q, w: Math.max(q.w, 60) }; }
  page(p) { const o = this.b.el.getBoundingClientRect(); return { x: p.x + o.left, y: p.y + o.top }; }
  spark(p, colour) { return this.t.fx("spark", this.page(p), colour); }
  coins(a, b, n) { return this.b.coins(a, b, n); }
  // the nth of a lord's cards with that name
  counter(seat) { const seen = {}; return name => this.b.find(seat, name, (seen[name] = (seen[name] ?? -1) + 1)); }
  // while its sword, shield or coins are away the round picture on a card is empty
  hollow(c, ms) {
    if (!c.dataset?.card || this.quiet) return; let h = c.querySelector(".cl-hollow"); if (!h) { h = el(`<i class="cl-hollow" data-move="${INFO[c.dataset.card].move}"></i>`); c.append(h); } clearTimeout(h.timer);
    if (ms) h.timer = setTimeout(() => { h.classList.add("back"); h.timer = setTimeout(() => h.remove(), 260); }, ms / this.t.rate());
  }
  // two cards that work together knock against each other
  async touch(a, b) {
    if (this.quiet || a === b || !a?.dataset?.card || !b?.dataset?.card) return; const A = this.box(a), B = this.box(b), dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy) || 1, reach = Math.max(7, (L - (Math.abs(dx) > Math.abs(dy) ? A.w : A.h)) / 2 + 4), ux = dx / L, uy = dy / L, mid = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
    const go = (c, s) => this.t.anim(c, [{ transform: "none" }, { transform: `translate(${-s * ux * 9}px,${-s * uy * 9}px) rotate(${s * -2.500}deg)`, offset: .3 }, { transform: `translate(${s * ux * reach}px,${s * uy * reach}px) rotate(${s * 2}deg)`, offset: .55, easing: "ease-out" }, { transform: "none" }], 400, { easing: "ease-in" });
    const both = Promise.all([go(a, 1), go(b, -1)]); await this.t.sleep(215); this.t.sfx("deselect", { pitch: 1.3 }); this.spark(mid, "#ffd88a"); await Promise.race([both, this.t.sleep(90)]);
  }

  // ---------- paying: coins drop into the price on the card ----------
  async pay(list) {
    if (this.quiet) return; await Promise.all(list.map(async x => {
      const s = this.b.seats[x.seat], cards = s?.played.filter(c => INFO[c.dataset.card]?.pc) || []; if (!cards.length) return;
      await Promise.all(cards.map(async c => { await this.coins(this.box(s.gold.firstElementChild || s.gold), this.spot(c, PRICE), INFO[c.dataset.card].pc); this.spark(this.spot(c, PRICE), "#ffd88a"); this.t.sfx("coin"); await this.t.anim(c, [{ transform: "none" }, { transform: "scale(1.07)" }, { transform: "none" }], 220); }));
    }));
  }

  // ---------- shields up, and down ----------
  async raise(seats) {
    await Promise.all(seats.flatMap(i => (this.b.seats[i]?.played || []).filter(c => is(c, "Shield") && !c.querySelector(".cl-guard")).map(async c => {
      const g = el(`<i class="cl-guard" aria-hidden="true">${this.art.shield}${NICKS}</i>`); this.hollow(c); c.append(g); this.t.anim(c, [{ transform: "none" }, { transform: "translateY(-5px) scale(1.05)" }, { transform: "none" }], 420);
      await this.t.anim(g, [{ transform: "scale(.46)" }, { transform: "translateY(-8%) scale(1.16)", offset: .6 }, { transform: "none" }], 340);
    })));
  }
  // one that stopped something stays up, with its nicks, until the cards are cleared
  async lower() { await Promise.all([...this.b.el.querySelectorAll(".cl-guard:not([data-held])")].map(async g => { const c = g.closest(".card"); await this.t.anim(g, [{ transform: "none" }, { transform: "scale(.46)" }], 200, { easing: "ease-in" }); g.remove(); c?.querySelector(".cl-hollow")?.remove(); })); }

  // ---------- a lord's Strikes ----------
  // how hard one Strike card hits, as far as the cards beside it say: only for the size of its sword
  might(names, card) { return 1 + names.filter(c => c === "Battle Standard").length + (card === "Hired Blades" && names.filter(c => INFO[c].move === "Strike").length > 1 ? 9 : 0); }
  async strike(g) {
    const t = this.t, b = this.b, who = b.seats[g.from]; if (!who) return; const names = who.played.map(c => c.dataset.card).filter(Boolean), swords = who.played.filter(c => is(c, "Strike")), up = who.spot.style; who.el.classList.add("acting"); up.zIndex = 8;
    // the cards that lend a Strike their strength
    for (const c of who.played) { const to = c.dataset.card === "Battle Standard" ? swords : c.dataset.card === "Hired Blades" ? swords.filter(x => x !== c).slice(0, 1) : []; for (const s of to) { await this.touch(c, s); if (!this.quiet) t.anim(s.querySelector(".card-obj"), [{ boxShadow: "0 0 0 2px #ffcf8a,0 0 26px 8px rgba(240,140,50,.95)" }, { boxShadow: "0 0 0 2px #ffcf8a,0 0 20px 4px rgba(240,140,50,0)" }], 900); } if (to.length && c.dataset.card === "Hired Blades") break; }
    const first = new Set(); await Promise.all(g.volleys.map(async (v, k) => { if (k) await t.sleep(k * 260); if (!t.dead) await this.volley(g, v, who, this.might(names, v.card), first, k); }));
    await t.sleep(60); who.el.classList.remove("acting"); up.zIndex = "";
  }
  async volley(g, v, who, might, first, k) {
    const t = this.t, b = this.b, card = b.find(g.from, v.card, v.nth), E = this.spot(card); if (v.fizzle) return this.droop(card, E); const pace = g.pace || 1, len = clamp(E.w, 62, 140) * (might > 4 ? 1.55 : 1 + .2 * (might - 1));
    const shots = v.shots.map(x => { const s = b.seats[x.to]; if (!s) return null; const shields = s.played.filter(c => is(c, "Shield")), on = (x.n && !x.pierce ? s.played[k % s.played.length] : shields[k % shields.length]) || s.played[0] || s.face, P = this.spot(on), d = Math.atan2(P.y - E.y, P.x - E.x); return { ...x, s, on, P, d, guard: on.querySelector?.(".cl-guard") }; }).filter(Boolean); if (!shots.length) return;
    if (!this.quiet) {   // the card draws back and lunges at whoever is there; the further it can go, the fewer they are
      const ux = shots.reduce((a, x) => a + Math.cos(x.d), 0) / shots.length, uy = shots.reduce((a, x) => a + Math.sin(x.d), 0) / shots.length, far = shots.length === 1 ? Math.min(70, Math.hypot(shots[0].P.x - E.x, shots[0].P.y - E.y) * .25) : 20;
      t.anim(card, [{ transform: "none" }, { transform: `translate(${-ux * 11}px,${-uy * 11}px) rotate(-3deg) scale(1.04)`, offset: .36 }, { transform: `translate(${ux * far}px,${uy * far}px) rotate(2deg) scale(1.08)`, offset: .62 }, { transform: "none" }], 640 * pace, { easing: "ease-in-out" }); this.hollow(card, 900 * pace); t.sfx("deal", { pitch: .75 });
    }
    await Promise.all(shots.map(x => this.blow(x, E, len, pace, g.from, first)));
  }
  // one sword, from its card to another's
  async blow(x, E, len, pace, from, first) {
    const t = this.t, { s, on, P } = x, stopped = !x.n, w = len * .375, dist = Math.hypot(P.x - E.x, P.y - E.y) || 1, side = Math.abs(P.y - E.y) < E.w && dist > E.w * 1.7;
    let sw = null; const put = (p, a, k = 1) => `translate(${px(p.x - w / 2)},${px(p.y - len / 2)}) rotate(${a.toFixed(1)}deg) scale(${k.toFixed(3)})`;
    // it comes to rest with its point on the shield, or goes on through the card. Along a row it goes over the cards between
    const C = { x: (E.x + P.x) / 2 + (side ? 0 : (P.y - E.y) * .1), y: (E.y + P.y) / 2 - (side ? Math.min(E.w * 1.3, dist * .34) : (P.x - E.x) * .06) }, near = Math.atan2(P.y - C.y, P.x - C.x), R = stopped ? len * .5 + P.w * .1 : len * .1, Z = { x: P.x - Math.cos(near) * R, y: P.y - Math.sin(near) * R };
    const at = u => ({ x: (1 - u) ** 2 * E.x + 2 * u * (1 - u) * C.x + u * u * Z.x, y: (1 - u) ** 2 * E.y + 2 * u * (1 - u) * C.y + u * u * Z.y }), turn = u => { const q = Math.atan2((1 - u) * (C.y - E.y) + u * (Z.y - C.y), (1 - u) * (C.x - E.x) + u * (Z.x - C.x)) / RAD + 90; return q > 225 ? q - 360 : q; }, a0 = turn(0), a1 = turn(1);
    if (!this.quiet) {
      sw = el(`<i class="cl-sword" style="width:${px(w)};height:${px(len)}">${this.art.sword}</i>`); this.b.fly.append(sw); const back = { x: E.x - Math.cos((a0 - 90) * RAD) * 16, y: E.y - Math.sin((a0 - 90) * RAD) * 16 };
      await t.anim(sw, [{ transform: put(E, 45, E.w * SMALL.Strike / len) }, { transform: put({ x: E.x, y: E.y - 10 }, (45 + a0) / 2, 1.08), offset: .55 }, { transform: put(back, a0) }], 220 * pace, { fill: "forwards", easing: "ease-out" });
      const N = 10; await t.anim(sw, Array.from({ length: N + 1 }, (_, i) => { const u = (i / N) ** 1.7, p = at(u), k = Math.min(1, i / 3); return { transform: put({ x: back.x + (p.x - back.x) * k, y: back.y + (p.y - back.y) * k }, turn(u)) }; }), clamp(150 + dist * .32, 190, 300) * pace, { fill: "forwards", easing: "linear" });
    }
    if (t.dead) return sw?.remove(); const ux = Math.cos(near), uy = Math.sin(near), tip = { x: P.x - ux * P.w * .12, y: P.y - uy * P.w * .12 }, knock = (c, f, a) => t.anim(c, [{ transform: "none" }, { transform: `translate(${px(ux * f)},${px(uy * f)}) rotate(${a}deg)`, offset: .2 }, { transform: `translate(${px(-ux * f * .3)},${px(-uy * f * .3)}) rotate(${-a * .4}deg)`, offset: .55 }, { transform: "none" }], 420);
    if (stopped) {
      // the shield takes it: the sword is thrown back, turning over as it falls
      if (x.guard) { x.guard.dataset.held = Math.min(3, (+x.guard.dataset.held || 0) + 1); knock(x.guard, 9, 7); } t.land(from, x.to, 0, false); knock(on, 12, ux >= 0 ? 3 : -3); this.spark(tip, "#a9d0ff"); this.spark({ x: tip.x + uy * 9, y: tip.y - ux * 9 }, "#fff2cf"); if (s.me) t.app.fx.shake?.(.16);
      if (sw) { const o = ux >= 0 ? -1 : 1, q = f => ({ x: Z.x - ux * f, y: Z.y - uy * f }); t.anim(sw, [{ transform: put(Z, a1), opacity: 1 }, { transform: put({ x: q(38).x + o * 14, y: q(38).y - 12 }, a1 + o * 150), opacity: 1, offset: .45 }, { transform: put({ x: q(58).x + o * 30, y: q(58).y + 46 }, a1 + o * 330, .9), opacity: 0 }], 620, { fill: "forwards", easing: "cubic-bezier(.2,.7,.5,1)" }).then(() => sw.remove()); }
      return t.sleep(180 * pace);
    }
    // nothing in the way, or a blade that no shield stops: through the card, and on to the hearts behind it
    if (x.pierce && x.guard) t.anim(x.guard, [{ transform: "none" }, { transform: "translate(46%,10%) rotate(38deg) scale(.94)", offset: .25 }, { transform: "translate(46%,12%) rotate(34deg) scale(.94)", offset: .6 }, { transform: "none" }], 900);
    if (on !== s.face) { knock(on, 10, ux >= 0 ? 5 : -5); this.cut(on, near / RAD); this.spark(P, x.pierce ? "#d9b3ff" : "#ff9a6a"); }
    const H = this.box(s.hearts); let a2 = Math.atan2(H.y - Z.y, H.x - Z.x) / RAD + 90; while (a2 - a1 > 180) a2 -= 360; while (a2 - a1 < -180) a2 += 360; const K = Math.atan2(H.y - Z.y, H.x - Z.x), T = { x: H.x - Math.cos(K) * len * .36, y: H.y - Math.sin(K) * len * .36 };
    if (sw) await t.anim(sw, [{ transform: put(Z, a1) }, { transform: put(T, a2, .8) }], 170 * pace, { fill: "forwards", easing: "cubic-bezier(.5,0,.9,.7)" });
    if (t.dead) return sw?.remove(); t.land(from, x.to, x.n, x.pierce); if (s.me && !first.has(1)) { first.add(1); t.app.fx.shake?.(Math.min(.8, .25 + x.n * .15)); } this.b.struck(s, x.n); t.anim(s.face, [0, -6, 5, -3, 0].map(d => ({ transform: `translateX(${d}px)` })), 260);
    if (sw) t.anim(sw, [{ transform: put(T, a2, .8), opacity: 1 }, { transform: put(T, a2 + 4, .8), opacity: 1, offset: .35 }, { transform: put(T, a2, .7), opacity: 0 }], 340, { fill: "forwards" }).then(() => sw.remove());
    return t.sleep(180 * pace);
  }
  // the mark a blade leaves on a card, over its picture and never over its words
  cut(c, deg) { const n = c.querySelectorAll(".cl-cut").length; if (n > 2 || !c.dataset?.card) return; const a = ((deg % 180) + 180) % 180, lean = a > 60 && a < 120 ? (n % 2 ? 60 : 118) : a, m = el(`<i class="cl-cut" aria-hidden="true" style="--a:${lean.toFixed(0)}deg;--o:${[0, -11, 11][n]}%">${this.art.cut}</i>`); c.append(m); this.t.anim(m, [{ clipPath: "inset(-20% 100% -20% 0)" }, { clipPath: "inset(-20% 0 -20% 0)" }], 130); }
  // a Strike that can't hit alone: the sword comes up, finds no strength, and drops
  async droop(card, E) {
    if (this.quiet || !card.dataset?.card) return; const t = this.t, len = clamp(E.w * .7, 50, 100), w = len * .375, sw = el(`<i class="cl-sword" style="width:${px(w)};height:${px(len)}">${this.art.sword}</i>`), put = (dy, a, k = 1) => `translate(${px(E.x - w / 2)},${px(E.y + dy - len / 2)}) rotate(${a}deg) scale(${k})`; this.hollow(card, 800); this.b.fly.append(sw); t.later(330 / t.rate(), () => t.sfx("deselect", { pitch: .7 }));
    await t.anim(sw, [{ transform: put(0, 45, .4), opacity: 1 }, { transform: put(-16, 20), offset: .35 }, { transform: put(-12, 70), offset: .55 }, { transform: put(-4, 120), opacity: 1, offset: .7 }, { transform: put(50, 185, .9), opacity: 0 }], 760, { fill: "forwards", easing: "ease-in-out" }); sw.remove();
  }

  // ---------- gold and hearts come out of the cards that give them ----------
  async pour(c, s, n, delay = 0) {
    if (this.quiet) return; if (delay) await this.t.sleep(delay); const to = this.box(s.gold.firstElementChild || s.gold), E = this.spot(c), a = to.x < E.x ? -8 : 8; if (is(c, "Gather")) this.hollow(c, 700);
    this.t.anim(c, [{ transform: "none" }, { transform: `translateY(-6px) rotate(${a}deg) scale(1.05)`, offset: .3 }, { transform: `translateY(-4px) rotate(${a * .8}deg) scale(1.05)`, offset: .65 }, { transform: "none" }], 560); await this.t.sleep(110); await this.coins(E, to, n);
  }
  // each amount is counted as it arrives
  async gold(list) {
    const jobs = list.map(async x => {
      const s = this.b.seats[x.seat]; if (!s) return; await this.tolled?.get(x.seat); if (this.t.dead) return; const base = this.counter(x.seat), more = this.counter(x.seat), names = s.played.map(c => c.dataset.card);
      await Promise.all(x.cards.map(async (n, k, a) => { const q = Math.round(x.base / a.length); await this.pour(base(n), s, q, k * 120); this.t.gain(x.seat, q); }));
      for (const y of x.bonus) { const c = more(y.card); await this.help(s, c, names); this.t.sfx("coins", { n: y.n }); await this.pour(c, s, y.n); this.t.gain(x.seat, y.n); }
    }); this.poured = new Map(list.map((x, k) => [x.seat, jobs[k]])); await Promise.all(jobs);
  }
  // the card that makes this one pay out knocks on it
  async help(s, c, names) { const n = c.dataset?.card, p = n && n !== "Hired Blades" && partner(names, n); if (!p) return; await this.touch(s.played.find(x => x !== c && x.dataset.card === p), c); }
  async heal(list) {
    await Promise.all(list.map(async x => {
      const s = this.b.seats[x.seat]; if (!s) return; await this.poured?.get(x.seat); const next = this.counter(x.seat), names = s.played.map(c => c.dataset.card);
      for (const y of x.cards) { const c = next(y.card); await this.help(s, c, names); if (this.quiet) break; const E = this.spot(c), H = this.box(s.hearts), w = clamp(E.w * .3, 22, 42);
        this.t.anim(c, [{ transform: "none" }, { transform: "scale(1.07)" }, { transform: "none" }], 420);
        await Promise.all(Array.from({ length: Math.min(4, y.n) }, async (_, k, off = (k - (Math.min(4, y.n) - 1) / 2) * w * .9) => { const h = el(`<i class="cl-heart" style="width:${px(w)};height:${px(w)}">${this.art.heart}</i>`), put = (X, Y, z) => `translate(${px(X - w / 2)},${px(Y - w / 2)}) scale(${z})`; this.b.fly.append(h);
          await this.t.anim(h, [{ transform: put(E.x, E.y, .2), opacity: 0 }, { transform: put(E.x + off, E.y - w * .9, 1.2), opacity: 1, offset: .38 }, { transform: put(E.x + off, E.y - w, 1.1), opacity: 1, offset: .5 }, { transform: put(H.x, H.y, .6), opacity: 1 }], 640, { delay: k * 90, fill: "both", easing: "ease-in-out" }); h.remove(); })); }
      this.t.fx("heal", s.hearts, x.n);
    }));
  }

  // ---------- leaving ----------
  // a toll: the card is shown, handed to the card that asks for it, and lands on its owner's discards
  async toll(list) {
    if (this.quiet) return; const jobs = list.map(async x => {
      const s = this.b.seats[x.seat]; if (!s || !INFO[x.card]) return; const gate = this.b.find(x.seat, x.by), G = this.box(gate), from = s.me ? s.face : s.el.querySelector(".c-hand") || s.face, w = clamp(G.w * .8, 44, 110), c = this.b.card(x.card, w, G.x + (G.x > this.b.L.W * .6 ? -1 : 1) * (G.w * .5 + w * .35), G.y - 8);
      await this.t.from(c, from, 300, { scale: .3 }); await this.t.sleep(260); if (!gate.dataset?.card) return this.t.away(c, s.el.querySelector(".bt-disc"), 240);
      const q = this.box(c); this.t.sfx("deal"); await this.t.anim(c, [{ transform: "none" }, { transform: `translate(${px(G.x - q.x)},${px(G.y - q.y)}) scale(.5)` }], 220, { fill: "forwards", easing: "ease-in" }); this.spark(this.spot(gate), "#ffd88a");
      await this.t.anim(gate, [{ transform: "none" }, { transform: "scale(.93)" }, { transform: "scale(1.05)" }, { transform: "none" }], 240); const d = this.box(s.el.querySelector(".bt-disc")); this.t.anim(c, [{ transform: `translate(${px(G.x - q.x)},${px(G.y - q.y)}) scale(.5)`, opacity: 1 }, { transform: `translate(${px(d.x - q.x)},${px(d.y - q.y)}) scale(.25)`, opacity: .2 }], 260, { fill: "forwards" }).then(() => c.remove());
    }); this.tolled = new Map(list.map((x, k) => [x.seat, jobs[k]])); await Promise.all(jobs);
  }
  // the cards of a lord who is out fall where they stand
  async fall(seats) { await Promise.all(seats.flatMap(i => (this.b.seats[i]?.played || []).map(async (c, k) => { c.classList.add("cl-fallen"); await this.t.anim(c, [{ transform: "none" }, { transform: "rotate(-5deg) scale(1.03)", offset: .25 }, { transform: `translateY(10px) rotate(${k % 2 ? -13 : 13}deg) scale(.94)`, offset: .7 }, { transform: `translateY(7px) rotate(${k % 2 ? -9 : 9}deg) scale(.95)` }], 460, { fill: "forwards", delay: k * 60 }); }))); }
  // a Throne whose goal wasn't met goes dark
  async unmet(list) { await Promise.all(list.map(async x => { const c = this.b.find(x.seat, x.card); if (!c.dataset?.card) return; const a = this.t.anim(c, [{ transform: "none" }, { transform: "translateY(-7px) scale(1.07)", offset: .4 }, { transform: "scale(.97)", offset: .75 }, { transform: "none" }], 620); await this.t.sleep(330); c.classList.add("cl-dark"); await a; })); }
}

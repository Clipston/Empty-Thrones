// Round: the table from straight above. Everything is an object with a place, and the same object goes from place to place:
// cards slide forward onto the inlay, coins lie in stacks, hearts are tokens that crack and are swept off, piles have the thickness of what is left in them.
import { mountTable, el, esc, clamp, READABLE, PURSE } from "../table.js";
import { cardEl, backEl, emblem, flip, setCard, RATIO } from "../cards.js";
import ET from "../../../js/engine.js";

const { INFO, FACTIONS } = ET;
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
const BACKS = new Map(); // kept, so that a pile is never seen without its picture
const px = v => Math.round(v * 10) / 10 + "px";

class Round {
  constructor(t, root) { this.t = t; this.root = root; this.seats = {}; this.cards_ = []; this.mine = []; this.arr = "pick"; }

  // ---------- drawing ----------
  build() {
    const t = this.t; this.root.querySelector(".rd")?.remove(); this.seats = {}; this.cards_ = []; this.mine = []; this.pre = null; this.painted = ""; this.hang = null;
    this.ids = t.rivals(); for (const f of FACTIONS) if (!BACKS.has(f)) { const i = new Image(); i.src = backEl(f).querySelector("img").src; BACKS.set(f, i); } t.app.scene.pause?.(true);   // the hall is out of sight from here
    const c = this.el = el(`<div class="rd"><canvas class="rd-wood" aria-hidden="true"></canvas><canvas class="rd-wood rd-tray" aria-hidden="true"></canvas><div class="rd-light" aria-hidden="true"></div><div class="rd-board"><div class="rd-glow" aria-hidden="true"></div>
      <div class="rd-shop" hidden></div><div class="rd-seats"></div><div class="rd-played"></div><div class="rd-hand hand"></div><div class="rd-act"></div>
      <button type="button" class="rd-menu" aria-label="Menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6.500h16M4 12h16M4 17.500h16" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/></svg></button></div></div>`);
    for (const k in ART) c.style.setProperty(k, ART[k]); const q = s => c.querySelector(s);
    this.board = q(".rd-board"); this.hand = q(".rd-hand"); this.act = q(".rd-act"); this.shop = q(".rd-shop"); this.table = q(".rd-played"); this.glow = q(".rd-glow"); q(".rd-menu").onclick = () => t.menu();
    for (const i of this.ids) q(".rd-seats").append(this.seat(i)); if (t.seat >= 0) q(".rd-seats").append(this.seat(t.seat));
    this.root.prepend(c); this.layout();
  }
  seat(i) {
    const t = this.t, you = i === t.seat, name = t.name(i), e = el(`<div class="rd-seat${you ? " you" : ""}" data-seat="${i}"><button type="button" class="rd-medal" style="--back:${t.back(i)}" aria-label="${esc(name)}"><span></span>${you ? "" : `<i class="rd-down"></i>`}</button>${you ? "" : `<span class="rd-name">${esc(name)}</span>`}${you ? "" : `<span class="rd-tok">`}<span class="hearts" role="img"></span><span class="gold" role="img"></span>${you ? "" : `</span><span class="rd-note" hidden></span>`}</div>`);
    const q = s => e.querySelector(s), s = this.seats[i] = { i, you, el: e, medal: q(".rd-medal"), name: q(".rd-name"), hearts: q(".hearts"), gold: q(".gold"), down: q(".rd-down"), note: q(".rd-note"), played: [], h: t.g.players[i].h, g: t.g.players[i].g };
    s.medal.onclick = () => { if (!["reveal", "over"].includes(t.phase)) t.lord(i); }; this.mood(i, t.g.players[i].alive ? "calm" : "out"); return e;
  }
  mood(i, m) { const s = this.seats[i]; if (!s || s.mood === m) return; s.mood = m; s.medal.firstElementChild.innerHTML = this.t.face(i, m, "face"); }
  sync() { for (const p of this.t.g.players) { const s = this.seats[p.id]; if (!s) continue; s.h = p.h; s.g = p.g; s.el.classList.toggle("out", !p.alive); this.tokens(p.id); } }
  status(i, v) { const s = this.seats[i]; if (!s || s.you) return; const own = v && !["ready", "thinking"].includes(v); s.el.classList.toggle("ready", v === "ready"); s.note.hidden = !own; s.note.textContent = own ? v : ""; }

  // ---------- hearts and gold, as things on the table ----------
  tokens(i) { this.heartsOf(i); this.goldOf(i); }
  heartsOf(i) {
    const s = this.seats[i], G = this.G; if (!s || !G) return; const S = s.you ? G.meHeart : G.heart, n = Math.max(0, s.h), d = this.pre, hit = d && !s.you && this.t.g.players[i].alive ? Math.min(n, d.hit) : 0, more = d && s.you ? Math.max(0, d.hearts - n) : 0, all = n + more, tiny = !s.you && G.tiny;
    const per = s.you ? all > 6 ? 4 : 3 : 99, shown = tiny ? Math.min(1, all) : all, many = s.you ? all > 6 : all > G.most || tiny, sx = s.you ? all > 6 ? S * .8 : S * 1.04 : shown > G.most ? S * 1.250 / (shown - 1) : S * .98, sy = all > 6 ? S * .7 : S * .98, rows = Math.max(1, Math.ceil(shown / per)), cols = Math.min(per, Math.max(1, shown));
    let h = ""; for (let k = 0; k < shown; k++) { const row = Math.floor(k / per), inRow = Math.min(per, shown - row * per), off = s.you ? (cols - inRow) * sx / 2 : 0; h += `<i class="rd-h${k >= n ? " ghost" : k >= (tiny ? 1 - Math.min(1, hit) : n - hit) ? " crack" : ""}" style="left:${px(off + (k % per) * sx)};top:${px(row * sy)}"></i>`; }
    if (!shown) h = `<i class="rd-h none"></i>`; if (s.you) { const g = s.medal.querySelector(".rd-guard"); if (!d?.shield) g?.remove(); else if (!g) s.medal.append(el(`<i class="rd-guard">${emblem("move-shield")}</i>`)); }
    const w = (cols - 1) * sx + S, tall = (rows - 1) * sy + S * 1.1; s.hearts.style.setProperty("--s", px(S)); s.hearts.innerHTML = `<span class="rd-set" style="width:${px(w)};height:${px(tall)}">${h}</span>${many ? hit || more ? `<b class="${hit ? "down" : "up"}">${hit ? n - hit : all}</b>` : `<b>${n}</b>` : ""}`;
    s.hearts.setAttribute("aria-label", `${n} heart${n === 1 ? "" : "s"}`); s.heartsH = tall + (many && s.you ? 26 : 0);
  }
  goldOf(i) {
    const s = this.seats[i], G = this.G; if (!s || !G) return; const S = s.you ? G.meCoin : G.coin, n = Math.max(0, s.g), d = s.you ? this.pre : null, to = d ? Math.max(0, d.gold) : n, all = Math.max(n, to), tiny = !s.you && G.tiny, shown = tiny ? Math.min(1, all) : all, most = s.you ? G.short ? 30 : 46 : Math.max(6, G.tok - S - (shown > 10 ? S * .12 : 0)), up = Math.min(S * .17, most / Math.max(1, Math.min(10, shown) - 1)), piles = Math.max(1, Math.ceil(shown / 10)), sx = piles > 2 ? S * .5 : s.you ? S * .74 : S * .56;
    let h = ""; for (let k = 0; k < shown; k++) { const p = Math.floor(k / 10), r = k % 10; h += `<i class="rd-c${k >= n ? " ghost" : k >= to ? " going" : ""}" style="left:${px(p * sx + [0, .7, -.5, .3, -.8, .6, -.2, .8, -.6, .2][(k * 7 + i) % 10] * S / 26)};bottom:${px(r * up + (piles - 1 - p) * S * .12)};z-index:${p * 10 + r}"></i>`; }
    if (!shown) h = `<i class="rd-c none"></i>`; const w = (piles - 1) * sx + S, tall = (Math.min(10, Math.max(1, shown)) - 1) * up + S + (piles - 1) * S * .12;
    s.gold.style.setProperty("--s", px(S)); s.gold.style.setProperty("--e", px(Math.max(1.500, up * .85))); s.gold.innerHTML = `<span class="rd-set" style="width:${px(w)};height:${px(tall)}">${h}</span><span class="rd-n"><b>${n}</b>${to !== n ? `<b class="${to > n ? "up" : "down"}">${to}</b>` : ""}</span>`;
    s.gold.setAttribute("aria-label", `${n} gold`); s.gold.classList.toggle("rich", n >= 12); s.goldH = tall;
  }
  by(e, n) { if (n) e.append(el(`<i class="rd-by ${n > 0 ? "up" : "down"}">${n > 0 ? "+" : "−"}${Math.abs(n)}</i>`)); }
  setHearts(i, n, by) {
    const s = this.seats[i]; if (!s) return; const t = this.t, move = by && !t.still && !t.skipping, lost = by < 0 ? [...s.hearts.querySelectorAll(".rd-h:not(.none)")].slice(by).map(e => this.box(e)) : []; s.h = n; this.heartsOf(i); if (!by) return; this.by(s.you ? s.hearts : s.medal, by);
    if (!move) return; if (by > 0) { for (const e of [...s.hearts.querySelectorAll(".rd-h")].slice(-by)) t.anim(e, [{ transform: "scale(0)" }, { transform: "scale(1.5)", offset: .6 }, { transform: "none" }], 460); return; }
    // the token cracks in two and the halves are swept off the table
    const out = s.you ? 1 : -1; lost.slice(0, 6).forEach((b, k) => { for (const side of [-1, 1]) { const e = el(`<i class="rd-half ${side < 0 ? "l" : "r"}" style="left:${px(b.x - b.w / 2)};top:${px(b.y - b.w / 2)};--s:${px(b.w)}"></i>`); this.board.append(e); t.anim(e, [{ transform: "scale(1.5)" }, { transform: `translate(${side * 3}px,0) scale(1.5) rotate(${side * 9}deg)`, offset: .35 }, { transform: `translate(${side * 16 + 30}px,${out * 26}px) rotate(${side * 70}deg)`, opacity: 0 }], 900, { delay: k * 60, fill: "both", easing: "ease-in" }).then(() => e.remove()); } });
  }
  setGold(i, n, by) {
    const s = this.seats[i]; if (!s) return; const t = this.t, gone = by < 0 ? [...s.gold.querySelectorAll(".rd-c:not(.none)")].slice(by).map(e => this.box(e)) : []; s.g = n; this.goldOf(i); if (!by) return; this.by(s.gold, by);
    if (by < 0) { const to = i === t.seat && t.phase === "bought" && this.shop.querySelector(`[data-deck="${t.choice}"]`), at = to ? this.box(to) : this.middle(); gone.forEach((b, k) => this.slide(b, { x: at.x + (k - .5) * b.w * .8, y: at.y + (to ? at.h * .26 : 0) }, b.w, 380, k * 70, !!to)); }
  }
  // one coin slides across the wood
  slide(a, b, size, ms, delay = 0, over = false) {
    const t = this.t; if (t.still || t.skipping) return Promise.resolve(); const e = el(`<i class="rd-c rd-fly${over ? " over" : ""}" style="--s:${px(size)};--e:3px;left:${px(b.x - size / 2)};top:${px(b.y - size / 2)}"></i>`); this.board.append(e);
    return t.anim(e, [{ transform: `translate(${a.x - b.x}px,${a.y - b.y}px) rotate(-240deg)`, opacity: 0 }, { opacity: 1, offset: .12 }, { transform: "none", opacity: 1 }], ms, { delay, fill: "backwards", easing: "cubic-bezier(.3,.1,.25,1)" }).then(() => e.remove());
  }
  box(e) { const r = e.getBoundingClientRect(), o = this.board.getBoundingClientRect(); return { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2, w: r.width, h: r.height }; }
  middle() { const p = this.G.place; return { x: p.x + p.w / 2, y: p.y + p.h / 2, w: 0, h: 0 }; }

  // ---------- where everything lies ----------
  // three arrangements of the same things: "pick" (choosing), "show" (the cards on the table), "shop" (the piles in the middle)
  geo() {
    const t = this.t, W = this.board.clientWidth, H = this.board.clientHeight; if (!W || !H) return null;
    const ids = this.ids, n = Math.max(1, ids.length), wide = W > H * 1.15, short = H < 500, small = !wide && H < 720, me = t.seat >= 0, arr = this.arr, pad = short ? 6 : 10, G = { W, H, wide, short, small, arr, pad, mid: W / 2 };
    const two = !wide && n > 3, side = wide && short, many = short && wide && n > 4, m0 = wide ? short ? many ? n > 5 ? 40 : 44 : 52 : clamp(W / n * .36, 78, 112) : n === 1 ? small ? 84 : 112 : n === 2 ? small ? 74 : 96 : two ? small ? 46 : 62 : small ? 62 : 78;
    G.side = side; G.m = arr === "pick" ? m0 : arr === "show" ? wide ? side ? Math.min(m0, 50) : Math.min(m0, 84) : Math.min(m0, small ? 54 : 70) : wide ? side ? Math.min(m0, 48) : Math.min(m0, 76) : Math.min(m0, n > 3 ? 46 : small ? 50 : 62);
    G.tiny = arr === "shop" && !wide && n > 3; G.most = wide && !short ? 6 : many && n > 5 ? 3 : 4; G.many = many; G.heart = many ? 13 : side ? 15 : wide ? 23 : small && two ? 14 : small || two ? 15 : 17; G.coin = G.tiny || many ? 17 : side ? 19 : wide ? 28 : small || two ? 19 : 22; G.meHeart = short ? 22 : small ? 20 : wide ? 28 : 24; G.meCoin = short ? 27 : small ? 28 : wide ? 38 : 33; const mm = G.mm = short ? 44 : small ? 46 : wide ? 64 : 52;
    // the table itself: a long oval whose rim runs under the medals
    const T = G.T = { cx: W / 2, rx: wide ? W / 2 - (short ? 4 : 14) : W * .57, y0: pad + m0 / 2 + 5, ry: wide ? short ? 96 : H * .4 : W * .5, y1: H - (short ? 2 : 5), rb: wide ? short ? 110 : H * .34 : W * .2 };
    const sag = (x, k = 1) => T.ry * k * (1 - Math.sqrt(Math.max(0, 1 - ((x - T.cx) / T.rx) ** 2)));
    // who sits where: clockwise from your left
    const rows = two && arr !== "shop" ? [ids.slice(1, n === 4 ? 3 : 4), n === 6 ? [ids[0], ids[5], ids[4]] : [ids[0], ids[n - 1]]] : [ids.slice()], X = {}; G.cell = {};
    rows.forEach((r, k) => { const c = wide ? Math.min((W - 16) / r.length, short ? 250 : 320) : r.length === 2 ? k ? W - 112 : Math.min(W * .46, 190) : (W - 6) / Math.max(1, r.length); r.forEach((i, j) => { X[i] = W / 2 + (j - (r.length - 1) / 2) * c; G.cell[i] = k && r.length === 2 ? 112 : Math.min(c, wide ? 300 : 210); }); });
    const names = arr !== "shop" || wide, tok = G.tok = G.tiny ? 26 : small || two ? 30 : wide ? 44 : 37, under = side ? 6 : (names ? 27 : 9) + 3 + tok; G.names = names;
    const half = side ? G.m / 2 + 4 : G.m / 2, flat = arr === "shop" && !wide ? n > 3 ? .68 : .45 : two && small ? .62 : 1, Y = {}, low = i => Y[i] + half + under;
    for (const i of rows[0]) Y[i] = T.y0 + sag(X[i], flat); let top = Math.max(...rows[0].map(low));

    // your side: the hand, and before it the inlay that cards are put forward onto
    const gap = 8, hw = Math.floor(Math.min((W - 14 - 2 * gap) / 3, H * (wide ? short ? .4 : .3 : .25) / RATIO, 176)), hh = hw * RATIO, col = wide ? 96 : small ? 72 : 78, row = wide ? 0 : small ? 48 : 56, handTop = H - pad - hh, base = handTop - (wide ? 8 : 10), pw = wide ? 0 : W - 2 * col - 10;
    const ub = Math.max(...rows[0].filter(i => Math.abs(X[i] - W / 2) < (wide ? hw * 1.6 : 999)).map(i => T.y0 + sag(X[i], flat) + (side ? m0 / 2 + 8 : m0 / 2 + 30 + tok)), 0);
    const aside = two ? ub + m0 + 30 + tok + 10 : 0, pb = base - (row ? row + 10 : 0), tight = aside && (pb - aside - 14) / RATIO >= 74, room = pb - (tight ? aside : ub) - (tight ? 14 : short ? 15 : 22), wf = Math.floor(clamp(room / RATIO, 60, Math.min(hw, wide ? 168 : 128))), pw2 = wide ? Math.min(wf * 3 + 40, W * .5) : pw, ph = wf * RATIO + 14;
    G.place = { x: (W - pw2) / 2, y: pb - ph, w: pw2, h: ph, cw: wf }; G.hw = hw; G.hh = hh; G.tight = !!tight;

    // hand: which cards lie where
    const k = this.cards_.length, lay = (list, w, y, room, x0 = W / 2, g = gap) => { const step = list.length > 1 ? Math.min(w + g, (room - w) / (list.length - 1)) : 0; return list.map((c, j) => ({ c, w, x: x0 + (j - (list.length - 1) / 2) * step - w / 2, y })); };
    G.cards = []; const held = this.cards_.filter(c => !this.mine.includes(c)), bottom = { pick: base, show: H - pad, shop: H - pad }[arr];
    if (arr === "pick") {
      const spot = lay(this.cards_, hw, handTop, W - 14), on = new Set(t.phase === "discard" || t.phase === "choose" || t.phase === "locked" ? t.sel : []), fw = this.cards_.filter((c, j) => on.has(j)), fk = Math.max(1, fw.length), fw0 = Math.min(wf, (pw2 - 14) / (1 + (fk - 1) * .84)), even = Math.min(wf, (pw2 - 14 - 6 * (fk - 1)) / fk), fwW = Math.floor(even >= READABLE - 4 || fw0 < 80 ? even : fw0);
      G.cards.push(...spot.filter(s => !fw.includes(s.c)).map(s => this.t.phase === "locked" ? { ...s, y: s.y + hh * .3 } : s), ...lay(fw, fwW, G.place.y + (ph - fwW * RATIO) / 2, pw2 - 14, W / 2, 6));
      G.base = wide ? H - pad : base; G.colX = wide ? hw * 1.5 + gap + 22 + col / 2 : W / 2 - 5 - col / 2;
    } else if (arr === "shop") {
      const bw = Math.floor(wide ? short ? 104 : Math.min(hw, 138) : Math.min(hw, small ? 92 : 104, held.length > 2 ? (pw - 8) / 2.3 : 999)), bh = bw * RATIO, hv = k ? short || small ? bh * .5 : Math.min(bh + pad, Math.max(small ? 104 : 120, (H - top) * (wide ? .37 : .27))) : 0, y = H - hv;
      G.cards.push(...lay(held, bw, y, wide ? W * .5 : pw)); G.base = H - pad; G.colX = wide ? Math.max(bw * 1.5 + 30 + col / 2, 0) : W / 2 - 5 - col / 2;
      if (wide) top = Math.max(...ids.filter(i => Math.abs(X[i] - W / 2) < (short ? 999 : 480)).map(low), 0);
      const s = this.seats[t.seat], mh = mm, tall = s ? Math.max(mh + 14 + (s.heartsH || 30), 36 + (s.goldH || 40)) : 0, ab = Math.min(y, wide ? H : H - pad - tall) - (short ? 8 : 14), at = top + 8, ah = ab - at, aw = Math.min(W - (wide && s ? 2 * col + 40 : 24), 980), th = 20; let best = { w: 0 };
      for (const c of [4, 2]) { const r = 4 / c, g = short ? 14 : 18, w = Math.min((aw - g * (c - 1)) / c, (ah - g * .6 * (r - 1) - th * r) / r / RATIO, 186); if (w > best.w) best = { w: Math.floor(w), c, r, g }; }
      const sh = best.r * (best.w * RATIO + th) + (best.r - 1) * best.g * .6; if (wide && at + ah > H - pad - tall) G.colX = Math.max(G.colX, (best.w * best.c + best.g * (best.c - 1)) / 2 + 14 + col / 2); G.pile = best; G.piles = [0, 1, 2, 3].map(j => ({ x: W / 2 + (j % best.c - (best.c - 1) / 2) * (best.w + best.g) - best.w / 2, y: at + Math.max(0, (ah - sh) / 2) + Math.floor(j / best.c) * (best.w * RATIO + th + best.g * .6) }));
    } else {
      // how large can every card on the table be? Yours stay on the inlay if they can, and the rest of your hand gives way to what is played
      const kOf = i => this.seats[i]?.played.length || 0, km = this.mine.length, leave = this.leaving(), max = Math.floor(Math.min(wide ? short ? 110 : 168 : n === 1 ? 156 : 126, 999)), mw = wide ? W * .42 : pw, tall = mm + 14 + Math.max(this.seats[t.seat]?.heartsH || 24, 24); let found = null;
      const attempt = (w, keep) => {
        const h = w * RATIO, mc = clamp(Math.floor((mw + 4) / (w + 4)), 1, Math.max(1, km)), mr = Math.ceil(km / mc), mh = km ? mr * (h + 4) : leave ? 62 : me ? 20 : 0, b = H - pad - keep, y = {}, spots = {}, mine = km ? Math.min(km, mc) * (w + 6) / 2 : leave ? 84 : 0, cx0 = wide ? mine + 20 : W / 2 - col - 5, cx1 = wide ? cx0 + col + 10 : W / 2; let t0 = 0, end = 0, inner = 0;
        for (const [q, r] of rows.entries()) {
          for (const i of r) y[i] = q ? t0 + 12 + G.m / 2 : Y[i]; const lowOf = i => y[i] + half + under + 6; let R = 1, need; for (; R < 4; R++) { need = r.map(i => Math.ceil(kOf(i) / R) * (w + 4) + (kOf(i) ? 4 : 0)); if (need.reduce((a, x) => a + x, 0) <= W - 2) break; } if (R > 3) return null;
          const cx = r.map(i => X[i]); for (let p = 0; p < 2; p++) { cx.forEach((x, j) => { cx[j] = Math.max(x, j ? cx[j - 1] + (need[j - 1] + need[j]) / 2 : 1 + need[0] / 2); }); for (let j = r.length - 1; j >= 0; j--) cx[j] = Math.min(cx[j], j < r.length - 1 ? cx[j + 1] - (need[j + 1] + need[j]) / 2   : W - 1 - need[j] / 2); }
          r.forEach((i, j) => { const c = Math.ceil(kOf(i) / R) || 1, rr = Math.ceil(kOf(i) / c), yy = lowOf(i), e = yy + rr * (h + 4); spots[i] = { cx: cx[j], y: yy, c, e }; t0 = Math.max(t0, e); const l = Math.abs(cx[j] - W / 2) - need[j] / 2, rt = Math.abs(cx[j] - W / 2) + need[j] / 2; if (l < mine) inner = Math.max(inner, e); if (e > (l < mine ? b - mh - 8 : me && l < cx1 && rt > cx0 ? b - tall - 8 : H - 4)) end = 1; });
        }
        return end ? null : { w, h, y, spots, mc, mh, b, inner };
      };
      const keeps = held.length && km ? [H - pad - base, hh * .55, short ? 0 : hh * .3, 0] : [0], good = Math.min(max, wide && !short ? 140 : 108); for (const keep of keeps) { for (let w = max; w >= 36 && !found; w -= 2) { const f = attempt(w, keep); if (f && (w >= good || keep === 0)) found = { ...f, keep }; } if (found) break; } found ||= attempt(36, 0) || { w: 36, h: 55, y: Y, spots: {}, mc: 3, mh: 60, b: H - pad, inner: top, keep: 0 };
      const f = found; if (!me && rows[1] && !leave) { const ends = rows[1].map(i => f.spots[i]?.e || 0), d = clamp((H - pad - Math.max(...ends)) * .4, 0, 70); for (const i of rows[1]) if (f.spots[i]) { f.y[i] += d; f.spots[i].y += d; } }
      for (const i in f.y) Y[i] = f.y[i]; G.played = []; G.cw = f.w;
      const inner = f.inner, slack = rows.length > 1 || n > 3 || f.keep < hh * .9 ? 0 : clamp((f.b - f.mh - inner) * .3, 0, 30);
      for (const i of ids) { const p = f.spots[i], cs = this.seats[i].played; if (p) cs.forEach((c, j) => { const r = Math.floor(j / p.c), inRow = Math.min(p.c, cs.length - r * p.c); G.played.push({ c, w: f.w, x: p.cx + (j % p.c - (inRow - 1) / 2) * (f.w + 4) - f.w / 2, y: p.y + r * (f.h + 4) + slack }); }); }
      const mineH = km ? f.mh - 4 : 0, my = km ? Math.min(G.place.y + (G.place.h - mineH) / 2, f.b - mineH) : 0, y = Math.max(my, Math.min(inner + slack + 10, f.b - mineH));
      this.mine.forEach((c, j) => { const r = Math.floor(j / f.mc), inRow = Math.min(f.mc, km - r * f.mc); G.cards.push({ c, w: f.w, x: W / 2 + (j % f.mc - (inRow - 1) / 2) * (f.w + 4) - f.w / 2, y: y + r * (f.h + 4) }); });
      const hy = f.keep ? H - f.keep + (f.keep > hh * .9 ? 0 : 8) : H + 12; G.cards.push(...lay(held, hw, f.keep > hh * .9 ? handTop : hy, W - 14)); G.base = f.b; G.colX = wide ? Math.max(Math.min(km, f.mc) * (f.w + 6) / 2, leave ? 80 : 20) + 24 + col / 2 : W / 2 - 5 - col / 2;
    }
    if (rows[1] && arr !== "show") { const s = this.seats[t.seat], tall = s ? mm + 12 + (s.heartsH || 30) : 0, bh = G.m + under, from = top + 4, to = (me ? G.base - tall : H) - bh; for (const i of rows[1]) Y[i] = from + Math.max(0, (G.tight ? G.place.y - 4 - bh : to) - from) * (G.tight ? .55 : .4) + G.m / 2; }
    G.X = X; G.Y = Y; G.lower = rows[1] || []; G.under = under; G.low = Math.max(...ids.map(low)); G.col = col;
    G.btn = arr === "pick" ? wide ? { x: W / 2 + pw2 / 2 + 18, y: G.place.y + ph / 2 - 30, w: Math.min(210, W / 2 - pw2 / 2 - 30), h: short ? 54 : 62 } : { x: (W - pw) / 2, y: base - row, w: pw, h: row } : { x: W / 2 - 80, y: G.base - 52, w: 160, h: 48 };
    return G;
  }
  leaving() { const t = this.t, g = t.g; return t.seat >= 0 ? !t.here : !(t.session.mode === "hotseat" && g.players.some(p => p.human && p.alive)) && ["watch", "reveal"].includes(t.phase); }
  put(e, x, y, w, ms, o) {
    const key = [x, y, w].map(Math.round).join(); if (e._at === key) return; const from = e._at && ms && e.isConnected ? e.getBoundingClientRect() : null; e._at = key; for (const a of e.getAnimations?.() || []) a.cancel();
    e.style.left = px(x); e.style.top = px(y); if (w != null) e.style.setProperty(e.classList.contains("kc") ? "--card-w" : "width", px(w)); if (from) return this.t.from(e, from, ms, o);
  }
  layout(ms = 0) {
    if (!this.el) return; for (const i in this.seats) { const s = this.seats[i]; if (!s.heartsH && this.G) this.tokens(i); } let G = this.G = this.geo(); if (!G) return; const t = this.t, c = this.el, jobs = []; for (const i in this.seats) this.tokens(i); if (G.arr === "shop") { G = this.G = this.geo(); }
    c.classList.toggle("wide", G.wide); c.classList.toggle("short", G.short); c.classList.toggle("small", G.small); c.classList.toggle("side", G.side); c.classList.toggle("tiny", G.tiny); c.classList.toggle("many", G.many); c.classList.toggle("noname", !G.names); c.dataset.arr = G.arr; this.paint();
    for (const i of this.ids) { const s = this.seats[i], w = G.cell[i]; s.el.style.setProperty("--m", px(G.m)); s.el.style.setProperty("--tok", px(G.tok)); jobs.push(this.put(s.el, G.X[i] - w / 2, G.Y[i] - G.m / 2, w, ms, { scale: 1 })); }
    const s = this.seats[t.seat]; if (s) { const mm = G.mm, L = G.W / 2 - G.colX, R = G.W / 2 + G.colX, mt = s.el.classList.contains("out") ? 0 : ms; s.el.style.setProperty("--m", px(mm)); const o = { scale: 1 };
      jobs.push(this.put(s.medal, L - mm / 2, G.base - mm - 2, null, ms, o), this.put(s.hearts, L - G.col / 2, G.base - mm - 12 - (s.heartsH || 0), G.col, mt, o), this.put(s.gold, R - G.col / 2, G.base - 36 - (s.goldH || 0), G.col, mt, o)); }
    for (const p of G.cards) { p.c.style.zIndex = this.mine.includes(p.c) || p.w !== G.hw ? 2 : 1; jobs.push(this.put(p.c, p.x, p.y, p.w, ms)); p.c.classList.toggle("mini", p.w < (G.arr === "show" ? READABLE - 4 : 80)); }
    for (const p of G.played || []) { p.c.classList.toggle("mini", p.w < READABLE - 4); jobs.push(this.put(p.c, p.x, p.y, p.w, ms)); }
    const b = G.btn; Object.assign(this.act.style, { left: px(b.x), top: px(b.y), width: px(b.w), height: px(b.h) }); const q = G.place; Object.assign(this.glow.style, { left: px(q.x), top: px(q.y), width: px(q.w), height: px(q.h) });
    if (G.piles) [...this.shop.children].forEach((e, k) => { e.style.left = px(G.piles[k].x); e.style.top = px(G.piles[k].y); e.style.setProperty("--card-w", px(G.pile.w)); });
    this.hang?.(); return Promise.all(jobs);
  }
  // the wood is drawn once for each size of the screen
  paint() {
    const W = this.root.clientWidth, H = this.root.clientHeight, key = [W, H, this.ids.length].join(); if (this.painted === key) return; this.painted = key; const r = Math.min(2, devicePixelRatio || 1);
    this.el.querySelectorAll("canvas").forEach((cv, k) => { cv.width = W * r; cv.height = H * r; const x = cv.getContext("2d"); x.scale(r, r); x.translate(this.board.offsetLeft, 0); try { (k ? inlay : wood)(x, W, H, this.G, this.board.offsetTop); } catch (e) { console.error("table:", e); } });
  }

  // ---------- the arrangement follows the step ----------
  phase(p, was) {
    const t = this.t; this.el.dataset.phase = p; if (p === "over") t.app.fx.clear?.(); if (p === "reveal") { this.pre = null; this.el.classList.remove("put"); }
    this.arr = { choose: "pick", discard: "pick", locked: "pick", reveal: "show", over: "show", watch: "show", buy: "shop", bought: "shop" }[p] || (was === "reveal" ? "shop" : this.arr);
    if (["choose", "buy", "watch", "wait"].includes(p)) this.sweep(); this.shop.hidden = p !== "buy" && p !== "bought"; if (p === "buy") this.choices();
    this.actions(); this.layout(p === was ? 0 : 340); if (p === "buy") [...this.shop.children].forEach((e, k) => t.anim(e, [{ transform: "translateY(-40px) scale(.86)", opacity: 0 }, { transform: "none", opacity: 1 }], 360, { delay: k * 50, fill: "backwards" }));
  }
  sweep() { for (const i in this.seats) { for (const c of this.seats[i].played) if (!this.mine.includes(c)) c.remove(); this.seats[i].played = []; } for (const c of this.mine) { c.remove(); this.cards_ = this.cards_.filter(x => x !== c); } this.mine = []; }

  // ---------- your hand ----------
  cards(why) {
    const t = this.t, pick = t.phase === "choose", disc = t.phase === "discard";
    if (why === "new") {
      const pool = this.cards_.filter(c => !this.mine.includes(c)); this.cards_ = t.hand.map((n, i) => { const k = pool.findIndex(c => c.dataset.card === n), b = k >= 0 ? pool.splice(k, 1)[0] : cardEl(n, { button: true }); b.onclick = () => t.tap(i); b.style.rotate = [-.8, .5, 1.1, -.4][i % 4] + "deg"; return b; });
      for (const c of pool) this.off(c); this.cards_.forEach((c, i) => { if (this.hand.children[i] !== c) this.hand.insertBefore(c, this.hand.children[i] || null); });
    }
    const d = pick || disc || why === "lock" ? t.preview() : null;
    this.cards_.forEach((b, i) => {
      const on = t.sel.has(i), c = INFO[t.hand[i]], L = b.classList; if (!c) return; setCard(b, { selected: on, disabled: pick && !t.can(i) }); L.toggle("off", pick && t.sel.size > 0 && !on && !t.goes(i) || why === "lock" && !on); L.toggle("poor", pick && !t.can(i)); L.toggle("giving", disc && t.picks.includes(i)); L.toggle("asked", disc && !on);
      L.toggle("wins", on && !!c.throne && d?.win === "yes"); L.toggle("unmet", on && !!c.throne && d?.win === "no"); b.disabled = !pick && !disc; b.tabIndex = pick || disc ? 0 : -1;
    });
    this.pre = d && { ...d, hearts: d.hearts }; this.el.classList.toggle("put", t.sel.size > 0 && (pick || disc)); this.actions(); this.layout(why === "new" && !this.cards_.some(c => c._at) ? 0 : 280);
  }
  // a card leaves over the near edge of the table
  off(c) { this.t.anim(c, [{ transform: "none", opacity: 1 }, { transform: "translateY(90px)", opacity: 0 }], 240, { fill: "forwards" }).then(() => c.remove()); }
  actions() {
    const t = this.t, a = this.act, p = t.phase, n = t.need; let h = "";
    if (p === "choose") h = `<button type="button" class="btn primary${t.stuck ? " long" : ""}" data-act="play"${t.sel.size || t.stuck ? "" : " disabled"}>${t.stuck ? "Sit this round out" : "Play"}</button>`;
    else if (p === "discard") h = `<button type="button" class="btn" data-act="back">Back</button><button type="button" class="btn primary" data-act="play"${t.picks.length < n ? " disabled" : ""}>Discard ${n > 1 ? `${t.picks.length} of ${n}` : "a card"}</button>`;
    else if (["watch", "reveal", "wait"].includes(p) && this.leaving()) h = `<button type="button" class="btn" data-act="leave" data-noskip>Leave</button>`;
    if (a.dataset.h === h) return; const f = a.contains(document.activeElement); a.dataset.h = h; a.innerHTML = h; const q = s => a.querySelector(`[data-act=${s}]`), play = q("play"), back = q("back"), leave = q("leave");
    if (play) play.onclick = () => t.go(); if (back) back.onclick = () => t.back_(); if (leave) leave.onclick = () => t.app.quit(); if (f) (play || back)?.focus({ preventScroll: true });
  }
  refuse(i) { const t = this.t, b = this.cards_[i], g = this.seats[t.seat]?.gold; if (!b) return; t.anim(b, [0, -7, 7, -4, 4, 0].map(x => ({ transform: `translateX(${x}px)` })), 300); if (g) t.anim(g, [{ transform: "scale(1)" }, { transform: "scale(1.25)" }, { transform: "scale(1)" }], 420); }

  // ---------- the reveal ----------
  async lay(rows) {
    const t = this.t, come = [];
    for (const r of rows) {
      const s = this.seats[r.id]; if (!s) continue;
      if (s.you) { const left = r.cards.slice(), keep = []; this.cards_.forEach((c, i) => { const k = !t.sel.size || t.sel.has(i) ? left.indexOf(c.dataset.card) : -1; if (k >= 0) { left.splice(k, 1); keep.push(c); } }); for (const n of left) { const c = cardEl(n, { button: true }); this.hand.append(c); this.cards_.push(c); keep.push(c); }
        for (const c of this.cards_) { c.classList.remove("selected", "off", "asked", "giving", "poor", "disabled", "wins", "unmet"); c.disabled = true; c.classList.toggle("rest", !keep.includes(c)); } s.played = this.mine = keep; continue; }
      const from = s.el.classList.contains("ready") || !t.still && getComputedStyle(s.down).opacity > .3 ? s.down.getBoundingClientRect() : s.medal.getBoundingClientRect(); s.el.classList.remove("ready");
      s.played = r.cards.map((_, k) => { const c = backEl(null); c.style.rotate = [.9, -1.1, .6, -.5][(r.id + k) % 4] + "deg"; come.push([c, from, k]); return c; }); this.table.append(...s.played);
    }
    const moved = this.layout(300); await Promise.all([moved, ...come.map(([c, from, k]) => t.from(c, from, 420, { delay: k * 80 }))]);
  }
  async turn(rows) { const t = this.t; await Promise.all(rows.filter(r => r.id !== t.seat).flatMap(r => (this.seats[r.id]?.played || []).map((c, k) => flip(c, r.cards[k], t.skipping || t.still ? 0 : 380 / t.rate())))); }
  find(i, card, nth = 0) { const s = this.seats[i], a = (s?.played || []).filter(c => c.dataset.card === card); return a[nth] || a[0] || s?.medal; }
  async pay() { await this.t.sleep(200); }
  async strike(g) {
    const t = this.t, from = [...new Set(g.volleys.filter(v => v.shots.length).map(v => this.find(g.from, v.card, v.nth)))], who = this.seats[g.from], c0 = from[0] || who?.medal; who?.el.classList.add("acting");
    for (const c of from) t.anim(c, [{ transform: "none" }, { transform: "scale(1.09)" }, { transform: "scale(1.09)", offset: .7 }, { transform: "none" }], 620); await t.sleep(140); let first = true;
    await Promise.all(g.targets.map(async x => {
      const s = this.seats[x.to], at = s?.medal; if (!at) return; await t.fx("slash", c0, at, { n: x.n || 1, pierce: x.pierce }); if (!x.n) t.fx("block", at); if (x.n && s.you) t.app.fx.shake?.(Math.min(.8, .25 + x.n * .15));
      if (first || s.you) { first = false; t.land(g.from, x.to, x.n, x.pierce); } else if (x.n) { t.setHearts(x.to, t.h[x.to] - x.n); this.mood(x.to, "hurt"); } else this.mood(x.to, "smug");
      if (x.n) await t.anim(at, [0, -6, 5, -3, 0].map(d => ({ transform: `translateX(${d}px)` })), 260);
    })); await t.sleep(260); who?.el.classList.remove("acting");
  }
  // from the middle of the table, one coin after the other, onto the owner's stack
  async gold(list) {
    const t = this.t, m = this.middle(), S = this.G.meCoin * .9; if (t.still || t.skipping) return;
    await Promise.all(list.map(async (x, q) => { const s = this.seats[x.seat]; if (!s) return; const was = s.g, k = Math.min(8, x.total), b = this.box(s.gold.querySelector(".rd-set")); await Promise.all(Array.from({ length: k }, (_, j) => this.slide({ x: m.x + (j % 3 - 1) * 9 + q * 4, y: m.y + (j % 2) * 8 }, { x: b.x, y: b.y }, S, 520, j * 110 + q * 30).then(() => { s.g = was + j + 1; this.goldOf(x.seat); }))); }));
  }
  async heal(list) { await Promise.all(list.map(x => this.seats[x.seat] && this.t.fx("heal", this.seats[x.seat].hearts, x.n))); }
  async drop(list) {   // a card thrown away is seen, then goes to its owner's discards
    const t = this.t; if (t.still || t.skipping) return; await Promise.all(list.map(async x => { const s = this.seats[x.seat]; if (!s || !INFO[x.card] || s.you) return; const b = this.box(s.medal), c = cardEl(x.card, { mini: true }), w = 58; this.table.append(c); this.put(c, clamp(b.x + b.w * .2, 4, this.G.W - w - 4), b.y - 10, w); c.style.zIndex = 9; await t.from(c, s.medal, 260); await t.sleep(520); await t.away(c, s.medal, 240); }));
  }
  async out(list) { await Promise.all(list.map(i => { const s = this.seats[i]; if (!s) return; s.el.classList.add("out"); return this.t.fx("knockout", s.medal); })); }
  async burn(list) { await Promise.all(list.map(async x => { const c = this.find(x.seat, x.card); if (!c?.dataset?.card) return; await this.t.fx("burn", c); c.style.visibility = "hidden"; })); }
  async won(w) { for (const i of w.seats) this.seats[i]?.el.classList.add("king"); const s = this.seats[w.seats[0]], c = w.card && this.find(w.seats[0], w.card); if (c) { c.style.zIndex = 9; this.t.anim(c, [{ transform: "none" }, { transform: "scale(1.16)" }, { transform: "scale(1.1)" }], 700, { fill: "forwards" }); } if (s) await this.t.fx("crown", s.medal, INFO[w.card]?.fac); }
  async clear() { const t = this.t; await Promise.all(Object.values(this.seats).flatMap(s => s.played.map(c => c.style.visibility === "hidden" ? c.remove() : t.away(c, s.medal, 300)))); for (const c of this.mine) this.cards_ = this.cards_.filter(x => x !== c); this.mine = []; for (const i in this.seats) this.seats[i].played = []; for (const c of this.cards_) c.classList.remove("rest"); }

  // ---------- buying: three piles and your purse, all the same size ----------
  choices() {
    const t = this.t; this.shop.replaceChildren(...FACTIONS.map(f => {
      const n = t.left(f), b = el(`<button type="button" class="rd-pile" data-deck="${f}" aria-label="${n ? `Buy a ${f} card for 2 gold` : `The ${f} deck is empty`}"></button>`); if (n) { b.append(el(`<i class="rd-edge"></i>`), backEl(f), el(`<span class="rd-price"><i class="rd-c"></i><i class="rd-c"></i></span>`)); b.lastElementChild.previousElementSibling.removeAttribute("aria-label"); } else b.disabled = true; this.thick(b, n); b.onclick = () => t.buy(f); return b;
    }), (() => { const b = el(`<button type="button" class="rd-pile rd-none" data-act="nobuy"><span class="rd-purse">${PURSE}<b>Don’t buy</b></span></button>`); b.onclick = () => t.buy(null); return b; })());
  }
  thick(b, n) { b.style.setProperty("--t", n ? px(2 + n * 1.350) : "0px"); b.dataset.n = n; }
  async bought(log, mine) {
    const t = this.t, jobs = [], deckOf = f => this.shop.hidden ? null : this.shop.querySelector(`[data-deck="${f}"]`), board = this.board.getBoundingClientRect();
    for (const b of this.shop.children) { b.disabled = true; b.classList.toggle("off", b !== deckOf(mine?.fac)); }
    await t.sleep(mine ? 260 : 60); if (mine) deckOf(mine.fac)?.querySelector(".rd-price")?.remove();
    for (const b of log) if (b.id !== t.seat) { const s = this.seats[b.id], deck = deckOf(b.fac); if (!s) continue; const c = backEl(b.fac), at = this.box(s.medal); c.style.setProperty("--card-w", "40px"); c.style.left = px(at.x + at.w * .22); c.style.top = px(at.y - 14); c.style.zIndex = 9; this.table.append(c); jobs.push((deck ? t.from(c, deck, 560) : t.anim(c, [{ opacity: 0, transform: "scale(.6)" }, { opacity: 1, transform: "none" }], 260)).then(() => t.sleep(420)).then(() => t.away(c, s.medal, 200))); }
    if (mine) {
      const deck = deckOf(mine.fac), G = this.G, c = backEl(mine.fac); let from = null;
      if (deck) {
        const a = deck.querySelector(".kc")?.getBoundingClientRect(), w = Math.floor(clamp(G.pile.w * 1.15, Math.min(150, (G.H - 30) / RATIO), 210)); this.thick(deck, t.left(mine.fac)); if (!t.left(mine.fac)) deck.querySelector(".kc")?.remove();
        c.classList.add("rd-new"); this.board.append(c); this.put(c, (G.W - w) / 2, clamp((G.H - w * RATIO) * .62, 8, G.H - w * RATIO - 8), w); if (a) await t.from(c, a, 420); t.sfx(INFO[mine.card].throne ? "throne" : "flip"); await flip(c, mine.card, t.still || t.skipping ? 0 : 420 / t.rate()); if (INFO[mine.card].throne) t.fx("spark", c, "#f0d68a"); await t.sleep(1050); from = c.getBoundingClientRect();
      }
      t.hand = t.me().hand.slice(); this.shop.hidden = true; this.arr = "pick"; this.cards("new"); c.remove(); const last = this.cards_[t.hand.lastIndexOf(mine.card)]; if (last && from) await t.from(last, from, 400);
    }
    await Promise.all(jobs); if (!mine) await t.sleep(log.length ? 250 : 150);
  }
  async deal(names, kept) {
    const t = this.t; this.arr = "pick"; this.shop.hidden = true; this.cards("new"); await Promise.all(this.cards_.slice(kept).map((c, k) => { t.later(k * 90 / t.rate(), () => t.sfx("deal")); return t.anim(c, [{ transform: "translate(40px,170px) rotate(14deg)", opacity: 0 }, { transform: "none", opacity: 1 }], 420, { delay: k * 90, fill: "backwards" }); }));
  }

  // ---------- what a lord says ----------
  speak(i, text) {
    const s = this.seats[i]; if (!s || s.you) return null; const b = el(`<p class="tb-say" aria-live="polite">${esc(text)}</p>`); this.root.append(b);
    const hang = this.hang = () => {
      const G = this.G, o = this.board, m = this.box(s.medal), up = !G.side && G.arr === "pick" && G.lower.includes(i); b.classList.toggle("rd-low", !!G.side); const w = b.offsetWidth, h = b.offsetHeight;
      // on a low wide table the names stand beside the faces, so words hang under both
      const at = G.side ? m.x : G.X[i], l = clamp(G.side ? at < G.W / 2 ? at - 24 : at - w + 24 : at - w / 2, 8, G.W - w - 8), y = G.side ? G.Y[i] + G.m / 2 + 10 : up ? G.Y[i] - G.m / 2 - h - 16 : G.Y[i] + G.m / 2 + (G.arr === "pick" ? G.under : 0) + 12;
      b.classList.toggle("down", up); b.style.left = px(o.offsetLeft + l); b.style.top = px(o.offsetTop + y); b.style.setProperty("--tail", px(clamp(at - l, 18, w - 18)));
    };
    hang(); this.t.anim(b, [{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }], 220); return () => { if (this.hang === hang) this.hang = null; b.remove(); };
  }
  gone() { this.t.app.scene.pause?.(false); }
}

// ---------- the table, seen from above ----------
// flagstones, an oak top in planks, an iron rim with rivets, a brass line, and a crown cut into the middle by someone with time and a knife
function wood(c, W, H, G, oy) {
  let seed = 7919; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, r = (a, b) => a + rnd() * (b - a), T = { ...G.T, y0: G.T.y0 + oy, y1: G.T.y1 + oy }, TAU = Math.PI * 2;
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
// the marked place: a shallow tray let into the wood, brass at its corners, the worn crown at its bottom
function inlay(c, W, H, G, oy) {
  const p = { ...G.place, y: G.place.y + oy }, R = 12, box = d => { const q = new Path2D(); q.roundRect(p.x + d, p.y + d, p.w - d * 2, p.h - d * 2, R - Math.min(d, 6)); return q; };
  c.save(); c.fillStyle = "rgba(9,4,2,.42)"; c.fill(box(0)); c.save(); c.clip(box(0)); c.shadowColor = "rgba(0,0,0,.95)"; c.shadowBlur = 16; c.shadowOffsetY = 5; c.strokeStyle = "#000"; c.lineWidth = 3; c.stroke(box(-2)); c.stroke(box(-2));
  const s = Math.min(p.w * .5, p.h * .62) / 40, x = p.x + p.w / 2 - 24 * s, y = p.y + p.h / 2 - 23 * s, crown = (dx, dy, f, st, w) => { c.save(); c.translate(x + dx, y + dy); c.scale(s, s); const k = new Path2D(CROWN), b = new Path2D("M8.500 37.500h31v3h-31z"); c.lineJoin = "round"; for (const q of [k, b]) { if (f) { c.fillStyle = f; c.fill(q); } if (st) { c.strokeStyle = st; c.lineWidth = w / s; c.stroke(q); } } c.restore(); };
  c.shadowColor = "transparent"; crown(1.400, 1.600, null, "rgba(255,196,128,.3)", 2); crown(0, 0, "rgba(10,4,1,.5)", "rgba(6,2,1,.85)", 2.200); c.restore();
  c.lineWidth = 1.400; c.strokeStyle = "rgba(255,200,140,.16)"; c.stroke(box(-1.500)); c.lineWidth = 2; c.strokeStyle = "#8d6a2c"; c.stroke(box(5)); c.lineWidth = .8; c.strokeStyle = "rgba(255,226,160,.5)"; c.stroke(box(4.400));
  for (const [q, h] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const X = p.x + 5 + q * (p.w - 10), Y = p.y + 5 + h * (p.h - 10); c.save(); c.translate(X, Y); c.rotate(Math.PI / 4); c.fillStyle = "#1a0e06"; c.fillRect(-5.500, -5.500, 11, 11); c.fillStyle = "#b98f3f"; c.fillRect(-4, -4, 8, 8); c.fillStyle = "#f0d68a"; c.fillRect(-4, -4, 8, 1.500); c.restore(); }
  c.restore();
}
export const battle = (root, app, params) => mountTable(root, app, params, Round);

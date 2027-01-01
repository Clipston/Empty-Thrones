// Court: face to face. The rivals sit across from you as large as the screen allows; your three cards fill what is nearest your hand.
// When the cards turn, the faces draw back and each lord's cards lie right under them, so who did what needs no words.
import { mountTable, el, esc, fit, READABLE, PURSE, heartsHtml, goldHtml } from "../table.js";
import { cardEl, backEl, emblem, flip, setCard, statIcon, moveIcon } from "../cards.js";
import ET from "../../../js/engine.js";

const { INFO, FACTIONS } = ET, CLOSE = { buy: 1, bought: 1 };
class Court {
  constructor(t, root) { this.t = t; this.root = root; this.seats = {}; this.cards_ = []; }
  // ---------- drawing ----------
  build() {
    const t = this.t, rv = t.rivals(); this.seats = {}; this.cards_ = []; this.badge?.remove();
    this.root.querySelector(".ct")?.remove();
    const c = this.el = el(`<div class="ct" data-n="${rv.length}"><button type="button" class="ct-menu" aria-label="Menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6.500h16M4 12h16M4 17.500h16" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/></svg></button>
      <div class="ct-rivals"></div><div class="ct-buy" hidden></div><div class="ct-me"></div><div class="ct-hand hand"></div><div class="ct-act"></div></div>`);
    c.querySelector(".ct-menu").onclick = () => t.menu();
    for (const i of rv) c.querySelector(".ct-rivals").append(this.seat(i));
    if (t.seat >= 0) c.querySelector(".ct-me").append(this.seat(t.seat));
    this.hand = c.querySelector(".ct-hand"); this.act = c.querySelector(".ct-act"); this.shop = c.querySelector(".ct-buy"); this.root.prepend(c); this.mode(); this.layout();
  }
  seat(i) {
    const t = this.t, name = t.name(i), e = el(`<div class="ct-lord${i === t.seat ? " you" : ""}" data-seat="${i}"><button type="button" class="ct-face" style="--back:${t.back(i)}" aria-label="${esc(name)}"><span class="ct-bust"></span><span class="ct-medal"></span></button>
      <div class="ct-plate"><span class="ct-name">${esc(i === t.seat ? name : short(name))}</span><span class="ct-nums"><span class="hearts"></span><span class="gold"></span></span></div><div class="ct-spot"></div><span class="ct-note" hidden></span></div>`);
    e.querySelector(".ct-face").onclick = () => { if (!["reveal", "over"].includes(t.phase)) t.lord(i); };
    const q = s => e.querySelector(s); this.seats[i] = { el: e, face: q(".ct-face"), hearts: q(".hearts"), gold: q(".gold"), spot: q(".ct-spot"), note: q(".ct-note"), plate: q(".ct-plate"), played: [] }; this.mood(i, t.g.players[i].alive ? "calm" : "out"); return e;
  }
  mood(i, m) { const s = this.seats[i]; if (!s || s.mood === m) return; s.mood = m; s.face.querySelector(".ct-bust").innerHTML = this.t.face(i, m, "bust"); s.face.querySelector(".ct-medal").innerHTML = this.t.face(i, m, "face"); }
  sync() { for (const p of this.t.g.players) { this.setHearts(p.id, p.h, 0); this.setGold(p.id, p.g, 0); this.seats[p.id]?.el.classList.toggle("out", !p.alive); } }
  num(e, html, by, label) {
    if (!e) return; e.innerHTML = html; e.setAttribute("aria-label", label); if (!by) return;
    const d = el(`<i class="ct-by ${by > 0 ? "up" : "down"}">${by > 0 ? "+" : "−"}${Math.abs(by)}</i>`); e.append(d); this.t.anim(e, [{ transform: "scale(1.35)" }, { transform: "none" }], 380);
  }
  setHearts(i, n, by) { this.num(this.seats[i]?.hearts, heartsHtml(n, i === this.t.seat ? 6 : this.close ? 0 : 3), by, `${n} hearts`); }
  setGold(i, n, by) { const s = this.seats[i]; this.num(s?.gold, goldHtml(n), by, `${n} gold`); s?.gold.classList.toggle("rich", n >= 12); }
  status(i, s) { const e = this.seats[i]; if (!e || i === this.t.seat) return; const own = s && !["ready", "thinking"].includes(s); e.el.classList.toggle("ready", s === "ready"); e.el.classList.toggle("thinking", s === "thinking"); e.note.hidden = !own; e.note.textContent = own ? s : ""; }

  // ---------- the arrangement ----------
  mode() { const p = this.t.phase, on = !!CLOSE[p] || p === "wait" && !!this.close; this.el.classList.toggle("close", this.close = on); }
  phase(p, was) {
    const t = this.t, c = this.el, old = this.rects(), had = this.close; this.mode(); if (p === "reveal") this.preview(null);
    c.dataset.phase = p; this.shop.hidden = p !== "buy" && p !== "bought"; if (p === "buy") this.choices();
    if (p !== "locked" && p !== "reveal") this.seatsClear();
    this.actions(); this.layout(); if (had !== this.close) this.settle(old);
  }
  // the faces move to their new places
  settle(old) { const t = this.t; for (const q of t.g.players) this.setHearts(q.id, t.h[q.id], 0); for (const i in old) { const f = this.seats[i]?.face; if (f && +i !== t.seat) t.from(f, old[i], 300); } }
  rects() { const r = {}; for (const i in this.seats) r[i] = this.seats[i].face.getBoundingClientRect(); return r; }
  seatsClear() { for (const i in this.seats) { this.seats[i].spot.replaceChildren(); this.seats[i].spot.style.height = ""; this.seats[i].played = []; } }
  layout() {
    const c = this.el; if (!c) return; const t = this.t, W = c.clientWidth, H = c.clientHeight, wide = W > H * 1.15, n = Math.max(1, t.rivals().length), p = t.phase; if (!W || !H) return;
    c.classList.toggle("wide", wide); c.classList.toggle("nobody", p === "reveal" && !this.hand.children.length); c.classList.toggle("rows", !wide && n > 3 && !CLOSE[p]); const cols = wide || n < 4 || CLOSE[p] ? n : Math.ceil(n / 2); c.style.setProperty("--cols", cols); c.style.setProperty("--rows", Math.ceil(n / cols));
    const k = Math.max(1, this.hand.children.length || 3), side = wide ? Math.max(300, W * .3) : 0, share = p === "reveal" ? wide ? .37 : n > 3 ? .22 : .25 : p === "buy" || p === "bought" ? wide ? .4 : .24 : wide ? .47 : .42;
    const hw = Math.min((W - side - 20 - 8 * (Math.max(k, 3) - 1)) / Math.max(k, 3), H * share / 1.5205, 212); c.style.setProperty("--card-w", Math.floor(hw) + "px");
    this.cw = Math.floor(hw); if (!this.shop.hidden) { const b = this.shop.getBoundingClientRect(), f = fit(b.width, b.height, 4, { gap: 12, max: 176 }); this.shop.style.setProperty("--card-w", f.w + "px"); this.shop.style.setProperty("--n", f.cols); }
    this.spots(); this.hang?.();
  }
  // everyone's played cards: one size for all, as large as the tightest place allows. The faces keep the rest: whole figures if there's room, else just heads
  spots() {
    const on = Object.entries(this.seats).filter(([i, s]) => +i !== this.t.seat && s.played.length).map(x => x[1]); if (!on.length) return;
    const head = this.root.clientHeight < 480 ? 50 : 66, beside = this.el.classList.contains("wide") || this.el.classList.contains("rows"), free = s => s.el.clientHeight - (beside ? 0 : s.plate.offsetHeight) - 16; let w = 999; const fits = on.map(s => fit(s.el.clientWidth, free(s) - head, s.played.length, { gap: 6, max: 176 })); for (const f of fits) w = Math.min(w, f.w); w = Math.max(40, w);
    const most = Math.max(...on.map((s, k) => Math.ceil(s.played.length / fits[k].cols))) * (w * 1.5205 + 6), close = Math.min(...on.map(s => s.el.clientHeight - s.plate.offsetHeight - 16 - most)) < 130;
    this.el.classList.toggle("close", this.close = close); for (const i in this.seats) if (+i !== this.t.seat) this.seats[i].spot.style.height = most + "px";
    on.forEach((s, k) => { s.spot.style.setProperty("--card-w", w + "px"); s.spot.style.setProperty("--n", fits[k].cols); for (const c of s.played) c.classList.toggle("mini", w < READABLE); });
  }

  // ---------- your hand ----------
  cards(why) {
    const t = this.t; if (why === "new") { this.hand.replaceChildren(...(this.cards_ = t.hand.map((n, i) => { const b = cardEl(n, { button: true }); b.onclick = () => t.tap(i); return b; }))); this.layout(); }
    const d = t.phase === "choose" || t.phase === "discard" || why === "lock" ? t.preview() : null, pick = t.phase === "choose", disc = t.phase === "discard";
    this.cards_.forEach((b, i) => {
      const on = t.sel.has(i), c = INFO[t.hand[i]]; setCard(b, { selected: on, disabled: pick && !t.can(i) }); b.classList.toggle("off", (pick && t.sel.size > 0 && !on && !t.goes(i)) || why === "lock" && !on); b.classList.toggle("poor", pick && !t.can(i)); b.classList.toggle("giving", disc && t.picks.includes(i)); b.classList.toggle("asked", disc && !on);
      b.classList.toggle("wins", on && !!c.throne && d?.win === "yes"); b.classList.toggle("unmet", on && !!c.throne && d?.win === "no"); b.disabled = !pick && !disc && t.phase !== "buy" && t.phase !== "wait" ? true : false; b.tabIndex = pick || disc ? 0 : -1;
    });
    this.preview(d); this.actions();
  }
  // what the choice does, on the numbers themselves
  preview(d) {
    const t = this.t; for (const b of this.el.querySelectorAll(".ct-pre")) b.remove(); const mine = this.seats[t.seat], me = t.me(); if (!d || !mine || !me) return;
    for (const [e, was, now] of [[mine.hearts, me.h, d.hearts], [mine.gold, me.g, d.gold]]) if (was !== now) e.append(el(`<i class="ct-pre ct-to ${now > was ? "up" : "down"}">${now}</i>`));
    if (d.shield) mine.hearts.append(el(`<i class="ct-pre ct-guard">${emblem("move-shield")}</i>`));
    if (d.hit) for (const i of t.rivals()) if (t.g.players[i].alive) this.seats[i].face.append(el(`<i class="ct-pre ct-hit${d.sure >= d.hit ? " sure" : ""}"><b>−${d.hit}</b>${statIcon("heart")}</i>`));
  }
  actions() {
    const t = this.t, a = this.act, p = t.phase, n = t.need; let h = "";
    if (p === "choose") h = `<button type="button" class="btn primary" data-act="play"${t.sel.size || t.stuck ? "" : " disabled"}>${t.stuck ? "Sit out" : "Play"}</button>`;
    if (p === "discard") h = `<button type="button" class="btn" data-act="back">Back</button><button type="button" class="btn primary" data-act="play"${t.picks.length < n ? " disabled" : ""}>Discard ${n > 1 ? `${t.picks.length} of ${n}` : "a card"}</button>`;
    if (p === "watch") h = `<button type="button" class="btn" data-act="leave">Leave</button>`;
    if (a.dataset.h === h) return; const f = a.contains(document.activeElement); a.dataset.h = h; a.innerHTML = h; const play = a.querySelector("[data-act=play]"), back = a.querySelector("[data-act=back]"), leave = a.querySelector("[data-act=leave]");
    if (play) play.onclick = () => t.go(); if (back) back.onclick = () => t.back_(); if (leave) leave.onclick = () => t.app.quit(); if (f) (play || back)?.focus({ preventScroll: true });
  }
  refuse(i) { const b = this.cards_[i]; if (!b) return; this.t.anim(b, [0, -7, 7, -4, 4, 0].map(x => ({ transform: `translateX(${x}px)` })), 300); const g = this.seats[this.t.seat]?.gold; this.t.anim(g, [{ transform: "scale(1)" }, { transform: "scale(1.3)", color: "#ff9a86" }, { transform: "scale(1)" }], 420); }

  // ---------- the reveal ----------
  async lay(rows) {
    const t = this.t, jobs = [], old = this.rects();
    for (const r of rows) {
      const s = this.seats[r.id]; if (!s) continue;
      if (r.id === t.seat) { const old = this.cards_.slice(), left = r.cards.slice(), keep = []; for (const [i, c] of old.entries()) { const k = (t.sel.size ? t.sel.has(i) : true) ? left.indexOf(t.hand[i]) : -1; if (k >= 0) { left.splice(k, 1); keep.push(c); } else c.remove(); } for (const n of left) keep.push(cardEl(n)); const at = keep.map(c => c.isConnected ? c.getBoundingClientRect() : null); for (const c of keep) { c.classList.remove("selected", "off", "asked", "giving"); c.disabled = true; } s.played = keep; this.cards_ = keep; this.hand.replaceChildren(...keep); this.layout(); keep.forEach((c, i) => at[i] && jobs.push(t.from(c, at[i], 300))); continue; }
      s.played = r.cards.map(() => backEl(null)); s.spot.replaceChildren(...s.played);
    }
    this.spots(); this.settle(old); for (const r of rows) if (r.id !== t.seat) this.seats[r.id]?.played.forEach((c, k) => jobs.push(t.anim(c, [{ transform: "translateY(-46px) scale(.7)", opacity: 0 }, { transform: "none", opacity: 1 }], 300, { delay: k * 70, fill: "backwards" }))); await Promise.all(jobs);
  }
  async turn(rows) {
    await Promise.all(rows.filter(r => r.id !== this.t.seat).flatMap(r => (this.seats[r.id]?.played || []).map((c, k) => flip(c, r.cards[k], this.t.skipping || this.t.still ? 0 : 360 / this.t.rate())))); this.spots();
  }
  find(i, card, nth = 0) { const s = this.seats[i], a = (s?.played || []).filter(c => c.dataset.card === card); return a[nth] || a[0] || s?.face; }
  pay(list) { for (const x of list) { const s = this.seats[x.seat]; if (s) this.t.anim(s.gold, [{ transform: "scale(1.2)" }, { transform: "none" }], 300); } }
  async strike(g) {
    const t = this.t, hits = g.volleys.filter(v => v.shots.length), from = [...new Set(hits.map(v => this.find(g.from, v.card, v.nth)))], who = this.seats[g.from]; who?.el.classList.add("acting");
    for (const c of from) t.anim(c, [{ transform: "none" }, { transform: "scale(1.09)" }, { transform: "scale(1.09)", offset: .7 }, { transform: "none" }], 620);
    await t.sleep(140); let first = true; const jobs = [];
    for (const x of g.targets) { const at = this.seats[x.to]?.face; if (!at) continue; jobs.push((async () => { await t.fx("slash", from[0] || who.face, at, { n: x.n || 1, pierce: x.pierce, rate: 1.35 }); if (!x.n) { t.fx("block", at); } else t.fx("hearts", at, x.n); if (x.n && x.to === t.seat) t.app.fx.shake?.(Math.min(.8, .25 + x.n * .15)); if (first || x.to === t.seat) { first = false; t.land(g.from, x.to, x.n, x.pierce); } else { if (x.n) { t.setHearts(x.to, t.h[x.to] - x.n); this.mood(x.to, "hurt"); } else this.mood(x.to, "smug"); } if (x.n) await t.anim(at, [0, -6, 5, -3, 0].map(d => ({ transform: `translateX(${d}px)` })), 260); })()); }
    await Promise.all(jobs); await t.sleep(120); who?.el.classList.remove("acting");
  }
  async gold(list) { await Promise.all(list.map(x => { const s = this.seats[x.seat]; return s && this.t.fx("coins", this.find(x.seat, x.cards[0] || x.bonus[0]?.card), s.gold, x.total); })); }
  async heal(list) { await Promise.all(list.map(x => { const s = this.seats[x.seat]; return s && this.t.fx("heal", s.hearts, x.n); })); }
  async out(list) { await Promise.all(list.map(i => { const s = this.seats[i]; if (!s) return; s.el.classList.add("out"); return this.t.fx("knockout", s.face); })); }
  async burn(list) { await Promise.all(list.map(async x => { const c = this.find(x.seat, x.card); if (!c?.dataset?.card) return; await this.t.fx("burn", c); c.style.visibility = "hidden"; c.classList.add("bt-gone"); })); }
  async won(w, goal) { const s = this.seats[w.seats[0]]; this.el.classList.add("ending"); for (const i of w.seats) this.seats[i]?.el.classList.add("king"); const c = w.card && this.find(w.seats[0], w.card); if (c) this.t.anim(c, [{ transform: "none" }, { transform: "scale(1.14)" }, { transform: "scale(1.08)" }], 700, { fill: "forwards" }); if (s) await this.t.fx("crown", s.face, INFO[w.card]?.fac); }
  async clear() {
    const jobs = []; for (const i in this.seats) { const s = this.seats[i]; for (const c of s.played) if (c.style.visibility !== "hidden") jobs.push(this.t.away(c, s.face, 280)); s.played = []; } await Promise.all(jobs); this.hand.replaceChildren(); this.cards_ = [];
  }

  // ---------- buying: four choices, all the same size ----------
  choices() {
    const t = this.t; this.shop.replaceChildren(...FACTIONS.map(f => { const n = t.left(f), b = backEl(f, { button: true }); b.dataset.deck = f; b.setAttribute("aria-label", n ? `Buy a ${f} card for 2 gold` : `The ${f} deck is empty`); if (!n) { b.disabled = true; b.classList.add("disabled"); } else b.firstElementChild.insertAdjacentHTML("beforeend", emblem("cost-2", "kc-cost")); b.onclick = () => t.buy(f); return b; }),
      (() => { const b = el(`<button type="button" class="kc ct-none" data-act="nobuy"><span class="kc-obj">${PURSE}<b>Don’t buy</b></span></button>`); b.onclick = () => t.buy(null); return b; })());
    this.shop.classList.remove("done");
  }
  async bought(log, mine) {
    const t = this.t, jobs = []; for (const b of this.shop.children) { b.disabled = true; b.classList.toggle("off", b.dataset.deck !== mine?.fac); }
    for (const b of log) if (b.id !== t.seat) { const s = this.seats[b.id], deck = this.shop.hidden ? null : this.shop.querySelector(`[data-deck="${b.fac}"]`); if (!s) continue; const c = backEl(b.fac); c.classList.add("ct-got"); s.face.append(c); jobs.push((deck ? t.from(c, deck, 420) : t.anim(c, [{ opacity: 0, transform: "scale(.6)" }, { opacity: 1, transform: "none" }], 260)).then(() => t.sleep(220)).then(() => c.remove())); }
    if (mine) {
      const deck = this.shop.querySelector(`[data-deck="${mine.fac}"]`), at = deck?.getBoundingClientRect(), c = backEl(mine.fac); c.classList.add("ct-new"); if (at) { c.style.cssText = `left:${at.left}px;top:${at.top}px;--card-w:${at.width}px`; this.el.append(c); if (INFO[mine.card].throne) t.sfx("throne"); else t.sfx("flip");
        await t.anim(c, [{ transform: "none" }, { transform: "translateY(-10px) scale(1.06)" }], 160); await flip(c, mine.card, t.still || t.skipping ? 0 : 420 / t.rate()); if (INFO[mine.card].throne) t.fx("spark", c, "#f0d68a"); await t.sleep(1000); }
      t.hand = t.me().hand.slice(); const from = c.getBoundingClientRect(); this.cards("new"); c.remove(); const last = this.cards_[t.hand.lastIndexOf(mine.card)]; if (last) await t.from(last, from, 380);
    }
    await Promise.all(jobs); if (!mine) await t.sleep(log.length ? 250 : 150);
  }
  async deal(names, kept) {
    this.cards("new"); const t = this.t; await Promise.all(this.cards_.slice(kept).map((c, k) => { t.later(k * 90 / t.rate(), () => t.sfx("deal")); return t.anim(c, [{ transform: "translateY(120px) rotate(5deg)", opacity: 0 }, { transform: "none", opacity: 1 }], 380, { delay: k * 90, fill: "backwards" }); }));
  }

  // what a lord says hangs beside their face
  speak(i, text) {
    const s = this.seats[i]; if (!s) return null; const b = el(`<p class="tb-say" aria-live="polite">${esc(text)}</p>`); this.root.append(b);
    const hang = this.hang = () => {
      // measured from where the face stands, not where it is while it moves
      const c = this.root.getBoundingClientRect(), e = s.el.getBoundingClientRect(), w = b.offsetWidth, h = b.offsetHeight, top = e.top - c.top + s.face.offsetTop, low = top + s.face.offsetHeight, mid = e.left - c.left + s.face.offsetLeft + s.face.offsetWidth / 2, x = Math.max(8, Math.min(c.width - w - 8, mid - w / 2)), tall = !this.close && s.face.offsetHeight > s.face.querySelector(".ct-bust svg").clientHeight + h * .6;
      b.style.left = x + "px"; b.style.top = Math.max(8, this.close ? Math.max(low, e.top - c.top + s.plate.offsetTop + s.plate.offsetHeight) + 10 : tall ? top + 24 : low - h + (c.height < 480 ? 6 : -8)) + "px"; b.classList.toggle("down", tall); b.style.setProperty("--tail", Math.max(16, Math.min(w - 16, mid - x)) + "px");
      // a low niche has no room for words and a face: they go beside it
      const right = e.left - c.left + s.face.offsetLeft + s.face.offsetWidth + 14, side = !this.close && !tall && c.height < 480 && right + w < c.width - 8 && this.t.rivals().length === 1;
      b.classList.toggle("side", side); if (side) { b.style.left = right + "px"; b.style.top = top + (s.face.offsetHeight - h) / 2 + "px"; b.style.setProperty("--tail", h / 2 + "px"); }
    }; hang(); this.t.anim(b, [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], 220); return () => { if (this.hang === hang) this.hang = null; b.remove(); };
  }
}
const short = n => n.length > 13 ? n.replace(/^(The|Sir|Lady|Lord|Baron|Dame|Brother|Master|Magnate|Abbess|Warlord|Captain) /, "") : n;
export const battle = (root, app, params) => mountTable(root, app, params, Court);

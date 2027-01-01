// Learn by playing: Lady Morwen talks a new lord through one short, scripted game on the real battle screen.
// Hands, decks and rival plays are fixed; every result still comes from the engine. This is the coach and the scripted game; the script is js/tutorial.js.
import ET from "./engine.js";
import { Session } from "./session.js";
import { store, settings } from "./store.js";
import { ROSTER } from "./roster.js";

const clone = o => structuredClone(o);
const wait = ms => new Promise(r => setTimeout(r, ms));
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const morwen = (app, mood = "calm") => { const n = el("div", "tut-face"); n.setAttribute("aria-hidden", "true"); try { const s = app.parts?.portraits?.portrait?.("morwen", { mood }); if (typeof s === "string") n.innerHTML = s; } catch (e) {} if (!n.firstChild) n.hidden = true; return n; };

// ---------- where things are on the battle screen (js/battle.js) ----------
// Each hook lists selectors, best first. If none matches, the lesson runs without a spotlight.
const ROOT = ".screen.battle ";
const hook = (...sels) => () => { for (const s of sels) { const f = [...document.querySelectorAll(ROOT + s)].filter(seen); if (f.length) return f; } return []; };
const seen = n => { const r = n.getBoundingClientRect(); return r.width > 2 && r.height > 2 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth && getComputedStyle(n).visibility !== "hidden"; };
const AT = {
  hearts: i => hook(`[data-seat="${i}"] .hearts`, `[data-seat="${i}"]`),
  gold: i => hook(`[data-seat="${i}"] .gold`, `[data-seat="${i}"]`),
  seat: i => hook(`[data-seat="${i}"]`),
  hand: hook(".hand .card", ".hand [data-card]", ".hand"),
  card: name => hook(`.hand [data-card="${name}"]`),
  play: hook("[data-act=play]", ".play-btn"),
  deck: f => hook(`[data-deck="${f}"]`),
  decks: hook("[data-deck]"),
  gone: hook(".bt-gone"),
  back: hook("[data-act=back]"),
};
const both = (...fns) => () => fns.flatMap(f => f());
const isOn = name => { const c = AT.card(name)()[0]; return !!c && (c.classList.contains("selected") || c.getAttribute("aria-pressed") === "true" || !!c.closest(".selected,[aria-pressed=true]")); };

// ---------- the coach: speech, spotlight, and where to put them ----------
const SVG = "http://www.w3.org/2000/svg";
class Coach {
  constructor(app, { onSkip }) {
    this.app = app; this.live = null; this.over = 0; this.key = "";
    const L = this.layer = el("div", "coach"); L.hidden = true;
    const svg = this.svg = document.createElementNS(SVG, "svg"); svg.setAttribute("aria-hidden", "true");
    this.dim = document.createElementNS(SVG, "path"); this.dim.setAttribute("class", "coach-dim"); this.dim.setAttribute("fill-rule", "evenodd");
    this.rings = document.createElementNS(SVG, "path"); this.rings.setAttribute("class", "coach-ring");
    svg.append(this.dim, this.rings);
    const b = this.box = el("div", "coach-say"); b.setAttribute("role", "group"); b.setAttribute("aria-label", "Lady Morwen");
    this.text = el("p", "coach-text"); this.text.setAttribute("aria-live", "polite");
    const row = el("div", "coach-row");
    this.skip = el("button", "coach-skip", "Skip"); this.skip.append(el("span", "", " lessons")); this.skip.type = "button"; this.skip.onclick = e => { e.stopPropagation(); onSkip(); };
    this.next = el("button", "btn primary coach-next", "Next"); this.next.type = "button";
    row.append(this.skip, this.next); b.append(morwen(app), this.text, row); L.append(svg, b);
    // while Morwen explains, a tap anywhere goes on
    L.addEventListener("click", e => { if (e.target.closest(".coach-skip")) return; if (this.res && performance.now() - this.t0 > 280) this.advance(); });
    document.body.append(L);
    this.timer = setInterval(() => this.tick(), 90);
    this.onsize = () => { this.key = ""; this.tick(); }; addEventListener("resize", this.onsize);
  }
  advance() { const r = this.res; this.res = null; this.app.audio.play("tap"); r?.(); }
  // hold taps back while the table is being set, before the next words
  hold() { this.clear(); this.layer.hidden = false; this.layer.className = "coach holding"; }
  clear() { this.live = null; this.nudged = null; this.key = ""; this.layer.hidden = true; }
  // explain something: resolves when the player taps on
  tell(text, at) { return new Promise(res => { this.show({ text, at }, "telling"); this.res = res; this.t0 = performance.now(); this.app.audio.play("page"); this.next.focus({ preventScroll: true }); }); }
  // ask for something: fn() -> { text, at, keep } is asked again and again, so the words follow what the player does
  guide(fn) { this.show(fn, "asking"); this.app.audio.play("page"); }
  show(live, mode) { this.nudged = null; this.live = live; this.key = ""; this.layer.className = "coach " + mode; this.next.hidden = mode !== "telling"; this.layer.hidden = false; this.tick(); }
  // a kind word about why not, over the current words for a moment
  nudge(text) { this.nudged = { text, until: performance.now() + 3800 }; this.key = ""; this.tick(); this.app.audio.play("error"); this.box.classList.remove("nudge"); void this.box.offsetWidth; this.box.classList.add("nudge"); }
  tick() {
    if (!this.live || this.layer.hidden) return;
    let s; try { s = typeof this.live === "function" ? this.live() : this.live; } catch (e) { return; }
    let text = s.text; if (this.nudged) { this.nudged.base ??= text; if (performance.now() < this.nudged.until && text === this.nudged.base) text = this.nudged.text; else this.nudged = null; }
    if (this.text.textContent !== text) this.text.textContent = text;
    const rects = fn => { try { return (fn ? fn() : []).map(n => n.getBoundingClientRect()); } catch (e) { return []; } };
    const at = rects(s.at), keep = rects(s.keep), W = innerWidth, H = innerHeight, R = r => [r.left, r.top, r.right, r.bottom].map(v => Math.round(v / 3)).join();
    const key = [W, H, text, ...at.map(R), "|", ...keep.map(R)].join(" ");
    if (key === this.key) return; this.key = key;
    this.svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const holes = at.map(r => { const p = r.height < 40 ? 3 : 6; return roundRect(r.left - p, r.top - p, r.width + 2 * p, r.height + 2 * p, 12); }).join("");
    this.dim.setAttribute("d", `M0 0H${W}V${H}H0Z${holes}`); this.rings.setAttribute("d", holes);
    this.layer.classList.toggle("nospot", !at.length);
    place(this.box, at, keep);
  }
  destroy() { clearInterval(this.timer); removeEventListener("resize", this.onsize); this.layer.remove(); this.live = null; this.res = null; }
}
const roundRect = (x, y, w, h, r) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`;
// put the box near what it's about, never over it, and off anything the player needs (keep)
function place(box, at, keep) {
  const W = innerWidth, H = innerHeight, m = 8, gap = 12;
  const area = (x, y, w, h, r, g) => Math.max(0, Math.min(x + w, r.right + g) - Math.max(x, r.left - g)) * Math.max(0, Math.min(y + h, r.bottom + g) - Math.max(y, r.top - g));
  const u = at.length ? { l: Math.min(...at.map(r => r.left)), t: Math.min(...at.map(r => r.top)), r: Math.max(...at.map(r => r.right)), b: Math.max(...at.map(r => r.bottom)) } : { l: W / 2, r: W / 2, t: H / 2, b: H / 2 };
  let best = null;
  for (const width of new Set([Math.min(400, W - 2 * m), Math.min(320, W - 2 * m), 270, 212])) {
    box.classList.toggle("slim", width < 260); box.style.width = width + "px"; const h = box.offsetHeight; if (h > H - 2 * m) continue;
    const xs = [], ys = [];
    for (let x = m; x < W - m - width; x += 14) xs.push(x); xs.push(W - m - width, (W - width) / 2);
    for (let y = m; y < H - m - h; y += 14) ys.push(y); ys.push(H - m - h);
    for (const x of xs) for (const y of ys) {
      let c = 0; for (const r of at) c += area(x, y, width, h, r, gap) * 60; for (const r of keep) c += area(x, y, width, h, r, 4) * 12;
      const dx = Math.max(0, u.l - x - width, x - u.r), dy = Math.max(0, u.t - y - h, y - u.b);
      c += (dx + dy) + Math.abs(x + width / 2 - (u.l + u.r) / 2) * 0.15 + (400 - width) * 0.25;
      if (!best || c < best.c) best = { c, x, y, width };
    }
  }
  if (!best) best = { x: m, y: m, width: Math.min(400, W - 2 * m) };
  box.classList.toggle("slim", best.width < 260); box.style.width = best.width + "px"; box.style.transform = `translate(${Math.round(best.x)}px,${Math.round(best.y)}px)`;
}

const only = (name, why) => cards => cards.length === 1 && cards[0] === name ? null : why[cards.find(c => c !== name)] || why.other;

export class TutorialSession extends Session {
  constructor(app, lessons) {
    super("tutorial"); this.app = app; this.open = null; this.lessons = lessons;
    const s = settings.all();
    this.metas = [{ name: s.name, crest: s.crest, you: true, bot: false }, ...["garrick", "osric"].map(id => ({ ...ROSTER[id], rosterId: id, bot: true }))];
    this.g = ET.newGame(this.metas.map(m => m.name), { seed: 131 });
    this.g.players.forEach((p, i) => { p.human = i === 0; });
  }
  get me() { return this.g.players[0]; }
  reveal(i) { return this.g.reveal.rows.find(r => r.id === i); }
  gained(i) { return this.g.reveal.events.filter(e => e.type === "gold" && e.seat === i).reduce((t, e) => t + e.n, 0); }
  // the player's choices: anything that would derail the lesson is turned down kindly
  submitPlay(play) {
    const L = this.open; if (!L || this.ask?.kind !== "play") return false;
    const idxs = play?.idxs || [], legal = ET.legalPlay(this.me, idxs);
    const why = legal.ok ? L.no(legal.cards) : legal.why;
    if (why) { this.coach.nudge(why); return false; }
    this.open = null; this.coach.clear(); return super.submitPlay(play);
  }
  submitBuy(fac) {
    const L = this.open; if (!L || this.ask?.kind !== "buy") return false;
    if (fac !== L.buy) { this.coach.nudge(L.buyNo); return false; }
    this.open = null; this.coach.clear(); return super.submitBuy(fac);
  }
  leave() { super.leave(); this.coach?.destroy(); this.coach = null; }
  skip() { const app = this.app; if (this.dead) return; this.leave(); if (app.session === this) app.session = null; store.set("tutorialDone", true); app.go("tutorial", { done: true, skipped: true }); }
  async start() {
    this.coach = new Coach(this.app, { onSkip: () => this.skip() });
    await this.emit("start");
    for (const L of this.lessons) { if (this.dead) return; await this.lesson(L); }
  }
  // the words around a step; if the player leaves meanwhile, whatever is left never runs
  async say(fn) { if (fn && !this.dead) await fn(this.coach, this); }
  async lesson(L) {
    const g = this.g, c = this.coach;
    const w = this.waitFor("play"); c.hold(); await this.emit("choose"); if (this.dead) return;
    if (L.seats) await this.emit("status", { text: "", seats: L.seats });
    await this.say(L.before); if (this.dead) return;
    this.open = L;
    const need = L.need || L.want;
    c.guide(() => {
      const left = L.want.filter(n => !isOn(n)), keep = both(AT.hand, AT.play), extra = this.me.hand.find(n => !L.want.includes(n) && isOn(n));
      if (AT.back().length) return { text: "You need all three cards this time. Tap Back, then choose them all.", at: AT.back, keep: AT.play };   // on the discard screen, where a tapped card is one to give up
      if (extra && !L.need) return { text: `Tap the ${extra} again to put it back.`, at: AT.card(extra), keep };
      if (!left.length) return { text: L.press, at: AT.play, keep };
      return { text: left.length < L.want.length && L.more && !L.need?.some(n => left.includes(n)) ? L.more : L.ask, at: need.some(n => left.includes(n)) || L.more ? both(...left.map(AT.card)) : AT.play, keep };
    });
    const mine = await w; if (this.dead) return;
    const plays = [mine];
    for (const p of g.players) if (p.id && p.alive) { const hand = p.hand.slice(), idxs = L.rivals[p.id].map(n => { const i = hand.indexOf(n); hand[i] = null; return i; }); plays[p.id] = { idxs, picks: {} }; }
    const before = clone(g);
    ET.resolveCards(g, plays);
    await this.emit("reveal", { before, reveal: g.reveal }); if (this.dead) return;
    if (g.phase === "over") return this.finish();
    c.hold(); await this.say(L.after); if (this.dead) return;
    if (L.skipTo) { c.hold(); L.skipTo(this); await this.emit("resync", { fresh: true }); return; }
    // stack the face-down decks so that the right card is on top
    for (const f in L.tops || {}) for (const n of L.tops[f].slice().reverse()) { const d = g.decks[f], i = d.indexOf(n); if (i >= 0) d.unshift(...d.splice(i, 1)); }
    let fac = null;
    if (L.buy && this.canBuy()) {
      const b = this.waitFor("buy"); c.hold(); await this.emit("buy"); if (this.dead) return;
      if (L.buyInfo) await c.tell(L.buyInfo, AT.decks); if (this.dead) return;
      this.open = L; c.guide(() => ({ text: L.buyAsk, at: AT.deck(L.buy), keep: both(AT.decks, AT.hand) }));
      fac = await b; if (this.dead) return;
    }
    const b2 = clone(g), was = ET.hooks.buy;
    ET.hooks.buy = (g, p) => { const f = L.buys?.[p.id]; return f && ET.canBuy(g, p, f) ? f : null; };
    try { ET.buyAll(g, () => fac); } finally { ET.hooks.buy = was; }
    c.hold(); await this.emit("bought", { before: b2, log: clone(g.buyLog) }); if (this.dead) return;
    await this.say(fac && L.bought); if (this.dead) return;
    // a lord with an empty deck shuffles the discard pile back in: here, in a fixed order
    const b3 = clone(g);
    for (const p of g.players) if (p.alive && p.hand.length < ET.HAND && !p.deck.length && L.draws?.[p.id]) { p.deck = p.disc.sort((a, b) => rank(L.draws[p.id], a) - rank(L.draws[p.id], b)); p.disc = []; }
    ET.endRound(g);
    c.hold(); await this.emit("draw", { before: b3 }); if (this.dead) return;
    await this.say(L.drawn);
  }
  finish() {
    // the shell clears the saved game when any session ends: a lesson must not cost anyone their campaign
    const kept = store.get("save"); store.set("tutorialDone", true); this.coach.destroy();
    const p = this.emit("over", { winner: this.g.winner }); if (kept) store.set("save", kept);
    return p;
  }
}
export { AT, both, only };
const rank = (order, c) => { const i = order.indexOf(c); return i < 0 ? 99 : i; };

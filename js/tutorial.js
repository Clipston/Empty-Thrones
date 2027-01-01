// Learn by playing: Lady Morwen talks a new lord through one short, scripted game on the real battle screen.
// Hands, decks and rival plays are fixed; every result still comes from the engine. Also exports tip() for one-time hints.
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

// ---------- the script ----------
const GARRICK = 1, OSRIC = 2;
const only = (name, why) => cards => cards.length === 1 && cards[0] === name ? null : why[cards.find(c => c !== name)] || why.other;
export const LESSONS = [
  { // Gather, and a first purchase
    rivals: { [GARRICK]: ["Gather"], [OSRIC]: ["Gather"] },
    async before(c) {
      await c.tell("This is you. You have 3 hearts, and a lord with no hearts is out.", AT.hearts(0));
      await c.tell("You also have 3 gold. Gold pays for cards.", AT.gold(0));
      await c.tell("These three cards are your hand. Every lord chooses in secret, then all cards are revealed together.", AT.hand);
    },
    want: ["Gather"], ask: "Gather gives you 2 gold and is free to play. Tap it.", press: "Good. Now play it.",
    no: only("Gather", { Strike: "The Strike can wait. Try the Gather this time.", Shield: "Nobody is striking yet. Try the Gather this time.", other: "Just the Gather this time." }),
    async after(c, s) { await c.tell(`You gained 2 gold, so now you have ${s.me.g}.`, AT.gold(0)); },
    tops: { Chest: ["War Loan"], Helmet: ["Battle Standard"], Castle: ["Harvest"] }, buys: { [GARRICK]: "Helmet", [OSRIC]: "Castle" },
    buy: "Chest", buyInfo: "Now you may buy. 2 gold gets you the top card of a face-down faction deck, and it goes in your hand.", buyAsk: "Buy from the Chest deck.",
    buyNo: "The Chest deck this time. I know what's on top.",
    async bought(c) { await c.tell("A War Loan! It works best with another Gather, so keep it for now.", AT.card("War Loan")); },
  },
  { // Shield
    rivals: { [GARRICK]: ["Strike"], [OSRIC]: ["Harvest"] }, seats: { [GARRICK]: "Will Strike" },
    async before(c) { await c.tell("Sir Garrick has let it slip: he will Strike this round. Every other lord who doesn't Shield loses 1 heart.", AT.seat(GARRICK)); },
    want: ["Shield"], ask: "Shield is free, and it blocks Strikes. Tap it.", press: "Now play it, and let him come.",
    no: only("Shield", { Strike: "He'd hit you too. Try the Shield this time.", other: "Garrick is about to Strike. Try the Shield this time." }),
    async after(c) { await c.tell("Your Shield blocked him. Baron Osric didn't Shield, and lost a heart.", AT.hearts(OSRIC)); },
    tops: { Helmet: ["Battle Standard"] }, draws: { [GARRICK]: ["Gather", "Strike"], [OSRIC]: ["Gather", "Harvest"] },
    buy: "Helmet", buyAsk: "You have 3 gold. Buy from the Helmet deck: Helmet cards help you Strike.", buyNo: "The Helmet deck this time. It will help you Strike.",
    async bought(c) { await c.tell("Battle Standard makes each of your Strikes hit harder. We'll use it soon.", AT.card("Battle Standard")); },
  },
  { // Strike
    rivals: { [GARRICK]: ["Shield"], [OSRIC]: ["Gather"] },
    async before() {},
    want: ["Strike"], ask: "Your turn to attack. Strike costs 1 gold to play and hits every other lord who doesn't Shield. Tap it.", press: "Now play it.",
    no: only("Strike", { "War Loan": "Keep the War Loan one more round. Try the Strike.", "Battle Standard": "Save the Battle Standard for now. Play the Strike alone.", other: "Just the Strike this time." }),
    async after(c) {
      await c.tell("Garrick had his Shield up, but Osric lost another heart.", both(AT.seat(GARRICK), AT.seat(OSRIC)));
      await c.tell("You have no gold left, so you can't buy this round. If you can't pay for any card in your hand, you discard them all and sit the round out.", AT.gold(0));
    },
    tops: { Chest: ["Toll Gate"] }, draws: { 0: ["Gather", "Strike", "Shield"] }, buys: { [OSRIC]: "Chest" },
    async drawn(c) { await c.tell("Each round you draw back up to three cards. When your deck is empty, your discard pile is shuffled into it.", AT.hand); },
  },
  { // combos, and one-use cards
    rivals: { [GARRICK]: ["Battle Standard"], [OSRIC]: ["Strike"] },
    async before(c) { await c.tell("You can play several cards together if they share a faction. You pay for all of them.", both(AT.card("Gather"), AT.card("War Loan"))); },
    want: ["Gather", "War Loan"], ask: "Gather and War Loan are both Chest cards. Tap them both.", more: "Good. Now the other one too.", press: "Now play them together.",
    no: cards => cards.includes("Gather") && cards.includes("War Loan") ? null : cards.includes("Battle Standard") ? "Battle Standard is a Helmet card. Play the two Chest cards together." : "Play them together: Gather and War Loan.",
    async after(c, s) {
      await c.tell(`${s.gained(0)} gold from two cards! That's the power of a faction.`, AT.gold(0));
      await c.tell("The War Loan is a one-use card, so it has left the game. Your other cards come back to you.", AT.gone);
      if (s.reveal(0).taken) await c.tell("But Osric struck while you had no Shield. Watch your hearts.", AT.hearts(0));
    },
    tops: { Helmet: ["Assassin"] }, draws: { 0: ["Strike", "Shield"], [GARRICK]: ["Strike"], [OSRIC]: ["Gather"] },
    buy: "Helmet", buyAsk: "Buy from the Helmet deck again. There's something sharp in there.", buyNo: "The Helmet deck this time. Trust me.",
    async bought(c) { await c.tell("An Assassin. Players can't block this one.", AT.card("Assassin")); },
  },
  { // cards that can't be blocked, and a lord knocked out
    rivals: { [GARRICK]: ["Shield"], [OSRIC]: ["Shield"] }, seats: { [GARRICK]: "Will Shield", [OSRIC]: "Will Shield" },
    async before(c) { await c.tell("Both lords mean to Shield this round, so a plain Strike would do nothing.", both(AT.seat(GARRICK), AT.seat(OSRIC))); },
    want: ["Assassin", "Battle Standard"], need: ["Assassin"], ask: "The Assassin costs 2 gold and gets past Shields. Tap it, and add Battle Standard for 1 more damage.", more: "Now the Battle Standard too, for 1 more damage.", press: "Now play them.",
    no: cards => cards.includes("Assassin") ? null : "They will both Shield. You need the Assassin for this.",
    async after(c, s) {
      if (!s.g.players[OSRIC].alive) await c.tell("Straight past their Shields. Osric has no hearts left, so he is out of the game.", AT.seat(OSRIC));
      await c.tell("If every other lord is out, you win as the last lord standing. But there's a grander way.");
    },
    skipTo(s) {   // later that night: the board is laid out afresh, then the real engine takes over again
      const g = s.g, me = g.players[0], ga = g.players[GARRICK];
      const take = (f, ...names) => { for (const n of names) { const i = g.decks[f].indexOf(n); if (i >= 0) g.decks[f].splice(i, 1); } };
      take("Chest", "The Chest Throne", "Toll Gate"); take("Helmet", "Plunder");
      me.hand = ["Gather", "Toll Gate", "The Chest Throne"]; me.deck = ["Shield"]; me.disc = ["Strike", "Battle Standard"]; me.g = 11;
      ga.hand = ["Strike", "Plunder", "Shield"]; ga.deck = ["Gather"]; ga.disc = ["Battle Standard"]; ga.g = 4;
      g.round = 11; g.phase = "choose"; g.reveal = null; g.buyLog = []; for (const p of g.players) p.buysLeft = 0;
    },
  },
  { // the Thrones
    rivals: { [GARRICK]: ["Strike"] },
    async before(c, s) {
      await c.tell(`The night wears on. It's round ${s.g.round}, you've saved up ${s.me.g} gold, and look what you drew.`, AT.card("The Chest Throne"));
      await c.tell("Each faction deck hides one Throne. Play a Throne with its goal met at the end of the turn, and you win.", AT.card("The Chest Throne"));
      await c.tell("The Chest Throne needs 15 gold. You're 4 short, but Gather gives 2 and Toll Gate gives 3.", both(AT.card("Gather"), AT.card("Toll Gate")));
    },
    want: ["Gather", "Toll Gate", "The Chest Throne"], ask: "All three are Chest cards. Tap all three.", more: "Yes. And the rest.", press: "Now take your Throne.",
    no: cards => cards.length === 3 ? null : cards.includes("The Chest Throne") ? "That wouldn't reach 15 gold. Play all three together." : "Play the Throne as well, or you can't win with it. All three together.",
  },
];

export class TutorialSession extends Session {
  constructor(app, lessons = LESSONS) {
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

// ---------- the pages before and after ----------
const THRONES = [["The Chest Throne", "You have 15 or more gold."], ["The Castle Throne", "You have 3 more hearts than each other player."], ["The Conqueror's Throne", "You dealt 2 damage to a player this turn."]];
export const screens = {
  tutorial(root, app, params = {}) {
    const sheet = el("div", "tut-sheet sheet"); root.append(sheet);
    const button = (text, cls, fn) => { const b = el("button", "btn " + cls, text); b.type = "button"; b.onclick = () => { app.audio.play("tap"); fn(); }; return b; };
    const row = el("div", "tut-row");
    const begin = () => app.play(new TutorialSession(app), { onEnd: () => app.go("tutorial", { done: true }) });
    if (!params.done) {
      app.scene.set("title");
      sheet.classList.add("intro");
      row.append(button("Begin", "primary", begin), button("Back", "", () => app.go("title")));
      sheet.append(morwen(app), el("h1", "", "Learn to play"), el("p", "", "I am Lady Morwen. Sit beside me for one short game, about four minutes, and I'll show you how a Throne is won."), row);
    } else {
      app.scene.set(params.skipped ? "title" : "victory");
      const head = el("div", "tut-head"); head.append(morwen(app, params.skipped ? "calm" : "smug"));
      const words = el("div"); words.append(el("h1", "", params.skipped ? "How to win" : "You're ready"), el("p", "", params.skipped ? "You can take the lessons again whenever you like. Play a Throne, and you win if this is true at the end of the turn:" : "Your first Throne, well won. Play any Throne, and you win if this is true at the end of the turn:")); head.append(words);
      const list = el("ul", "tut-thrones");
      for (const [name, goal] of THRONES) { const li = el("li"), img = el("img"); img.src = `cards/${name.toLowerCase().replace(/'/g, "").replace(/ /g, "-")}.webp`; img.alt = ""; img.width = 440; img.height = 669; const d = el("div"); d.append(el("h3", "", name), el("p", "", goal)); li.append(img, d); list.append(li); }
      row.append(button("Campaign", "primary", () => app.go("campaign")), button("Quick game", "", () => app.go("setup")), button("Title", "", () => app.go("title")));
      sheet.append(head, list, el("p", "tut-tie", "Two winners at once? More gold wins. The same gold is a tie, and they share the win."), row);
    }
    row.querySelector("button").focus({ preventScroll: true });
  },
};

// ---------- one-time tips in normal play ----------
// tip(app, "first-throne", "You drew a Throne…", el) shows once ever, near el if given. Returns true if it was shown.
let tipOpen = null;
export function tip(app, key, text, targetEl) {
  const had = store.get("tips", {});
  if (had[key] || tipOpen || app.session?.mode === "tutorial") return false;
  store.set("tips", { ...had, [key]: true });
  const box = el("div", "coach-say tut-tip"); box.setAttribute("role", "status");
  const ok = el("button", "btn coach-next", "Got it"); ok.type = "button";
  const row = el("div", "coach-row"); row.append(ok); box.append(el("p", "coach-text", text), row);
  document.body.append(box);
  const put = () => { const on = targetEl?.isConnected && seen(targetEl); place(box, on ? [targetEl.getBoundingClientRect()] : [], [...document.querySelectorAll(".screen.battle :is(.hand .card,.bt-act)")].filter(seen).map(n => n.getBoundingClientRect())); };
  const screen = app.screen, session = app.session;
  const close = () => { if (tipOpen !== close) return; tipOpen = null; clearInterval(t); removeEventListener("resize", put); box.remove(); };
  tipOpen = close; ok.onclick = close; put(); addEventListener("resize", put);
  const end = performance.now() + 14000;
  const t = setInterval(() => { if (performance.now() > end || app.screen !== screen || app.session !== session) close(); }, 300);
  app.audio.play("page"); return true;
}

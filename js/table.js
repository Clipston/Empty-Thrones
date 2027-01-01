// The battle screen's course: following the session, choosing, discarding, buying, the order of a reveal, and the end.
// The View (js/board.js) draws and moves things, and calls back with taps. It never touches the rules.
//
// mountTable(root, app, { session, onEnd }, View) makes `t` (this class) and `new View(t, root)`. What a View may do with `t`:
//   t.g the state to draw · t.seat whose hand this is (-1: nobody's) · t.phase · t.rivals() seats in order · t.name(i) · t.face(i, mood, crop) · t.back(i) backdrop colour
//   t.hand [names] · t.sel Set of chosen indexes · t.picks indexes to discard · t.need how many · t.can(i) affordable · t.goes(i) fits what's chosen · t.preview()
//   t.tap(i) choose or un-choose a card · t.go() play it · t.back_() leave the discard step · t.buy(fac | null) · t.lord(i) a lord's sheet · t.menu()
//   t.sleep(ms) · t.anim(el, frames, ms, opts) -> promise (both end early on a skip) · t.still no movement wanted · t.sfx(name, opts)
// What a View must have (all may be async; the game waits):
//   build() draw everything from t.g · sync() put t.g's numbers on screen, no animation · phase(p, was) arrange the screen for:
//     "wait" between steps · "choose" · "discard" (pick t.need cards, the chosen ones stay chosen) · "locked" played, others still choosing · "reveal" · "buy" · "bought" · "watch" you're out · "over"
//   cards(why) redraw hand, choice and preview after any change; why = "new" | "tap" | "discard" | "lock" · refuse(i, text) that tap isn't possible (i may be null)
//   lay(rows) everyone's cards face down · turn(rows) face up · pay(list) · raise(seats) shields up · strike(group) · lower() · drop(list) discards · gold(list) · heal(list) · out(seats) · burn(list) one-use cards leave · unmet(list) Thrones that missed their goal · won(win) · clear() cards to the discard piles
//   setHearts(i, n, by) · setGold(i, n, by) · mood(i, m) · status(i, "" | "thinking" | "ready")
//   bought(log, mine) · deal(names, kept) new hand, the first `kept` were already held · speak(i, text) -> element or function that removes the bubble · layout() the screen changed size
// Hooks the lesson and tests look for: [data-seat=i] with .hearts and .gold inside · .hand [data-card=Name] buttons with aria-pressed · [data-act=play] · [data-act=back] · [data-deck=Faction] · [data-act=nobuy]
import ET from "./engine.js";
import { describe } from "./describe.js";
import { plan, goal } from "./reveal.js";
import { bark } from "./barks.js";
import { HotseatSession } from "./hotseat.js";
import { tension } from "./tension.js";
import { follow, meet, howWon } from "./tale.js";
import { cardEl, backEl, emblem, statIcon, holdToInspect, inspect, RATIO } from "./cards.js";

const { INFO, FACTIONS } = ET;
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const el = html => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; };
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const uniq = a => [...new Set(a)];
export const many = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
// hearts as hearts while they can be counted at a glance, then as a number
export const heartsHtml = (n, most = 5) => n > most ? `${statIcon("heart")}<b>${n}</b>` : n > 0 ? statIcon("heart").repeat(n) : `<span class="nil">${statIcon("heart")}</span>`;
export const goldHtml = n => `${statIcon("gold")}<b>${n}</b>`;
// the fourth choice: a card-sized purse, drawn shut
export const PURSE = `<svg viewBox="0 0 120 130" aria-hidden="true"><path d="M44 40C18 58 8 84 14 104c5 15 24 20 46 20s41-5 46-20c6-20-4-46-30-64Z" fill="#8a5a33"/><path d="M76 40c26 18 36 44 30 64-5 15-24 20-46 20 30-14 34-50 16-84Z" fill="#6d4426"/><path d="M40 12c6 5 9 5 13 0 4 6 10 6 14 0 4 5 8 5 14 0l-7 26H47Z" fill="#a9713f"/><path d="M67 12c4 5 8 5 14 0l-7 26H62Z" fill="#8a5a33"/><path d="M42 36h37q4 4 0 8H42q-4-4 0-8Z" fill="#d9b65c"/><path d="M78 42q14 4 14 20M74 44q6 8 4 20" fill="none" stroke="#d9b65c" stroke-width="3.500" stroke-linecap="round"/><path d="M14 104c-6-20 4-46 30-64h32c26 18 36 44 30 64-5 15-24 20-46 20s-41-5-46-20Z" fill="none" stroke="#241709" stroke-width="3"/><path d="M47 36 40 12c6 5 9 5 13 0 4 6 10 6 14 0 4 5 8 5 14 0l-7 24" fill="none" stroke="#241709" stroke-width="3" stroke-linejoin="round"/></svg>`;

// the decks to buy from: three piles that hover in one row, each with how many cards are left in it, and "Don't buy" right under them
export function stall(t) {
  const row = el(`<div class="pl-row"></div>`); for (const f of ET.FACTIONS) {
    const b = el(`<button type="button" class="pl" data-deck="${f}"><span class="pl-up"><i class="pl-edge"></i></span><span class="pl-n"></span></button>`), c = backEl(f); c.removeAttribute("aria-label"); c.querySelector(".card-obj").insertAdjacentHTML("beforeend", emblem("cost-2", "pl-price")); b.firstElementChild.append(c); b.onclick = () => t.buy(f); row.append(b);
  }
  const no = el(`<button type="button" class="btn pl-no" data-act="nobuy">${PURSE}<span>Don’t buy</span></button>`); no.onclick = () => t.buy(null); stock(t, row); return [row, no];
}
// the room that takes: how wide a pile can be in w × h, with the button under the row or, where it's low, beside it
export function stallFit(w, h, max, gap = 14) { const extra = 52, under = Math.min((w - 2 * gap) / 3, (h - extra - 72) / RATIO, max), side = Math.min((w - 3 * gap - 220) / 3, (h - extra) / RATIO, max), beside = side > under * 1.2; return { w: Math.floor(Math.max(40, beside ? side : under)), beside }; }
// how many are left, in the number and in the thickness of the pile
export function stock(t, root) { for (const b of root.querySelectorAll(".pl")) { const f = b.dataset.deck, n = t.left(f); b.style.setProperty("--t", n ? 2 + Math.round(n * .8) + "px" : "0px"); b.classList.toggle("none", !n); if (!n) b.disabled = true; b.querySelector(".pl-n").textContent = `${n} left`; b.setAttribute("aria-label", n ? `Buy a ${f} card for 2 gold, ${n} left` : `The ${f} deck is empty`); } }
// the choice is made: the others step back
export function settled(root, fac) { for (const b of root.querySelectorAll("button")) { b.disabled = true; b.classList.toggle("off", fac ? b.dataset.deck !== fac : b.dataset.act !== "nobuy"); } }
export class Table {
  constructor(root, app, { session, onEnd }, View) {
    Object.assign(this, { root, app, session, onEnd, g: session.g, seat: session.seat, phase: "wait", hand: [], sel: new Set(), picks: [], need: 0, dead: false, skipping: false, h: {}, gold: {}, timers: new Set(), anims: new Set(), statusOf: {}, rounds: [] });
    this.live = el(`<div class="tb-live" aria-live="polite"></div>`);
    this.v = new View(this, root); root.append(this.live);
  }
  // ---------- small things ----------
  get still() { return !!this.app.reduced(); }
  rate() { return this.skipping ? 40 : Math.max(.25, (+this.app.settings.get("speed") || 1) * (this.session.fast ? 3 : this.phase === "watch" || this.watching ? 1.7 : 1)); }
  sleep(ms) { return new Promise(res => { const t = { done: () => { clearTimeout(t.id); this.timers.delete(t); res(); } }; t.id = setTimeout(t.done, ms / this.rate()); this.timers.add(t); }); }
  later(ms, fn) { const t = { keep: true, done() {} }; t.id = setTimeout(() => { this.timers.delete(t); if (!this.dead) fn(); }, ms); this.timers.add(t); return t; }
  async anim(e, frames, ms, o = {}) {
    if (this.still || this.skipping || !e?.isConnected) return; const a = e.animate(frames, { duration: ms / this.rate(), easing: "cubic-bezier(.2,.8,.2,1)", ...o, delay: (o.delay || 0) / this.rate() }); this.anims.add(a);
    await Promise.race([a.finished.catch(() => {}), new Promise(r => setTimeout(r, (ms + (o.delay || 0)) / this.rate() + 400))]); this.anims.delete(a);
  }
  // a canvas effect, over when its main beat is; nothing when things shouldn't move
  async fx(name, ...a) { if (this.still || this.skipping || this.dead) return; try { await Promise.race([this.app.fx[name]?.(...a), this.sleep(1200)]); } catch (e) {} }
  // move `e` from where `a` is (an element or a rect) to where it stands now
  from(e, a, ms = 340, o = {}) { const r = a?.getBoundingClientRect ? a.getBoundingClientRect() : a, b = e.getBoundingClientRect(); if (!r || !r.width || !b.width) return Promise.resolve(); return this.anim(e, [{ transform: `translate(${r.left + r.width / 2 - b.left - b.width / 2}px,${r.top + r.height / 2 - b.top - b.height / 2}px) scale(${o.scale ?? r.width / b.width})`, opacity: o.opacity ?? 1 }, { transform: "none", opacity: 1 }], ms, { fill: "backwards", ...o }); }
  // send `e` to where `to` is, and take it away
  async away(e, to, ms = 300, o = {}) { const r = to?.getBoundingClientRect?.(), b = e.getBoundingClientRect(); if (r?.width) await this.anim(e, [{ transform: "none", opacity: 1 }, { transform: `translate(${r.left + r.width / 2 - b.left - b.width / 2}px,${r.top + r.height / 2 - b.top - b.height / 2}px) scale(.25)`, opacity: .2 }], ms, { easing: "cubic-bezier(.5,0,.8,.5)", ...o }); e.remove(); }
  skip() { this.skipping = true; for (const t of [...this.timers]) if (!t.keep) t.done(); for (const a of this.anims) try { a.finish(); } catch (e) {} }
  sfx(n, o) { try { this.app.audio.play(n, o); } catch (e) {} }
  say(t) { this.live.textContent = t; }   // for screen readers only
  me() { return this.seat >= 0 ? this.g.players[this.seat] || null : null; }
  get here() { return !!this.me()?.alive; }
  meta(i) { return this.session.meta(i) || { name: this.g.players[i]?.name || "A lord", bot: true }; }
  name(i) { return String(this.meta(i).name || "A lord"); }
  face(i, mood = "calm", crop = "face") { const P = this.app.parts.portraits; try { return P.face(this.meta(i), mood, crop) || ""; } catch (e) { return `<svg viewBox="0 0 10 10"><text x="5" y="8" text-anchor="middle" font-size="8">${esc(this.name(i)[0])}</text></svg>`; } }
  back(i) { const m = this.meta(i), B = this.app.parts.portraits.BACK || {}; return B[m.rosterId] || B[m.crest] || { Helmet: "#7c4220", Castle: "#4a3369", Chest: "#235540" }[m.faction] || "#4b3a2a"; }
  rivals() { const n = this.g.players.length, from = this.seat < 0 ? n - 1 : this.seat, a = []; for (let k = 1; k <= n; k++) { const i = (from + k) % n; if (i !== this.seat) a.push(i); } return a; }
  setPhase(p) { const was = this.phase; this.phase = p; this.root.dataset.phase = p; return this.v.phase?.(p, was); }
  async call(name, ...a) { if (this.dead) return; try { return await this.v[name]?.(...a); } catch (e) { console.error("table view:", name, e); } }
  setHearts(i, n) { const was = this.h[i] ?? n, by = was <= 0 && n <= 0 ? 0 : n - was;   // below nothing there is nothing more to count
    this.h[i] = n; this.v.setHearts?.(i, Math.max(0, n), by); if (this.phase === "reveal") this.music(); }
  setGold(i, n) { const by = n - (this.gold[i] ?? n); this.gold[i] = n; this.v.setGold?.(i, Math.max(0, n), by); if (this.phase === "reveal") this.music(); }
  gain(i, n) { if (n && !this.dead) this.setGold(i, this.gold[i] + n); }
  status(i, s) { if (this.statusOf[i] === s) return; this.statusOf[i] = s; this.v.status?.(i, s); }
  quiet() { for (const p of this.g.players) this.status(p.id, ""); }
  show(g) { this.g = g; for (const p of g.players) { this.h[p.id] = p.h; this.gold[p.id] = p.g; } this.v.sync?.(); for (const p of g.players) this.v.mood?.(p.id, !p.alive ? "out" : p.h <= 1 ? "hurt" : "calm"); }
  rebuild() { this.hush?.(); this.g = this.session.g; this.seat = this.g.players[this.session.seat] ? this.session.seat : -1; this.sel = new Set(); this.picks = []; this.hand = this.here ? this.me().hand.slice() : []; this.statusOf = {}; this.v.build(); this.show(this.g); const r = this.g.reveal; if (r && !this.rounds.length && this.g.phase !== "over") this.rounds.push({ round: r.round, rows: r.rows, buys: (this.g.buyLog || []).map(b => ({ id: b.id, fac: b.fac })) }); }

  // ---------- choosing ----------
  can(i) { return ET.playCost(this.hand[i]) <= (this.me()?.g ?? 0); }
  goes(i) { const a = [...this.sel]; return !a.length || this.sel.has(i) || INFO[this.hand[a[0]]].fac === INFO[this.hand[i]].fac && ET.legalPlay(this.me(), [...a, i]).ok; }
  get stuck() { return this.here && !ET.legalSets(this.me()).length; }   // nothing can be paid for: the hand goes and the round is sat out
  chosen() { return [...this.sel].sort((a, b) => a - b); }
  // what the chosen cards do if they go through: { cost, gold: your gold after, hearts: your hearts after, hit: hearts each rival loses, sure: how much of that no Shield stops, shield, drops, win: null | "yes" | "no" }
  preview() {
    const p = this.me(); if (!p || !this.sel.size) return null; const cards = this.chosen().map(i => this.hand[i]), rv = ET.rivalsOf(this.g, p), d = describe(cards, p, rv, this.hand.length - cards.length), gold = p.g - d.cost + d.gold, hearts = p.h + d.heal;
    const met = { "The Chest Throne": () => gold >= ET.COIN_GOAL, "The Conqueror's Throne": () => d.total >= ET.WARLORD_DMG, "The Castle Throne": () => rv.every(r => hearts >= r.h - d.total + ET.STONE_LEAD) }, th = cards.filter(c => INFO[c].throne);
    return { cards, cost: d.cost, gold, hearts, hit: d.total, sure: d.sure, shield: d.shield, drops: d.drops, win: th.length ? th.some(c => met[c]()) ? "yes" : "no" : null };
  }
  tap(i) { if (innerHeight < 480) this.hush?.();
    const c = this.hand[i]; if (!c || this.busy) return;
    if (this.phase === "discard") {
      if (this.sel.has(i)) return this.back_();
      if (this.picks.includes(i)) this.picks = this.picks.filter(x => x !== i); else { this.picks.push(i); if (this.picks.length > this.need) this.picks.shift(); }
      this.sfx(this.picks.includes(i) ? "select" : "deselect"); this.app.haptic(8); return this.v.cards("discard");
    }
    if (this.phase !== "choose") return;
    if (this.sel.has(i)) { this.sel.delete(i); this.sfx("deselect"); }
    else {
      if (!this.can(i)) { this.sfx("error"); this.app.haptic(20); const why = `${c} costs ${ET.playCost(c)} gold`; this.say(why); return this.v.refuse?.(i, why); }
      const all = [...this.sel, i], ok = ET.legalPlay(this.me(), all).ok; this.sel = new Set(ok ? all : [i]); this.sfx("select"); this.app.haptic(8);   // another faction, or too dear together: it takes the place of what was chosen
    }
    this.v.cards("tap"); const d = this.preview(); if (d) this.say(`${d.cards.join(" and ")}. ${d.hit ? `Others lose ${many(d.hit, "heart")}. ` : ""}${d.shield ? "You block. " : ""}You will have ${d.gold} gold and ${many(d.hearts, "heart")}.`);
  }
  back_() { this.sfx("deselect"); this.picks = []; this.setPhase("choose"); this.v.cards("tap"); }
  go() {
    if (this.phase !== "choose" && this.phase !== "discard" || this.busy) return; const idxs = this.chosen(); if (!idxs.length) return this.stuck ? this.lock([], {}) : undefined;
    const rest = this.hand.map((_, i) => i).filter(i => !this.sel.has(i)), wants = idxs.map(i => this.hand[i]).filter(c => c in ET.DISCARD);
    if (this.phase === "choose") {
      this.need = Math.min(wants.length, rest.length);
      if (this.need && this.need < rest.length) { this.picks = []; this.sfx("tap"); this.setPhase("discard"); this.v.cards("discard"); return this.say(`Discard ${this.need > 1 ? this.need + " cards" : "a card"}.`); }
      this.picks = rest.slice(0, this.need);
    } else if (this.picks.length < this.need) return;
    const out = {}, seen = {}; let k = 0; for (const c of wants) { seen[c] = (seen[c] || 0) + 1; if (k < this.picks.length) out[ET.discardKey(c, seen[c])] = [rest.indexOf(this.picks[k++])]; }
    this.lock(idxs, out);
  }
  async ask(title, yes) { this.busy = true; const a = await this.app.modal(`<div class="tb-ask"><h2>${esc(title)}</h2><div><button class="btn" data-close="no">No</button><button class="btn primary" data-close="yes" autofocus>${esc(yes)}</button></div></div>`); this.busy = false; return a === "yes" && !this.dead; }
  async lock(idxs, out) {
    if (this.app.settings.get("confirmPlay")) { const was = this.phase; if (!await this.ask(idxs.length ? `Play ${idxs.map(i => this.hand[i]).join(" and ")}?` : "Sit this round out?", "Yes") || this.phase !== was) return; }
    if (this.session.submitPlay({ idxs, picks: out }) === false) return;   // a lesson may turn a play down
    this.sfx("lock"); this.app.haptic(18); if (this.session.mode !== "online") this.status(this.seat, ""); this.v.cards("lock"); this.setPhase("locked"); this.say("Played.");
  }

  // ---------- the round ----------
  async start() { this.rebuild(); this.music(); await this.call("phase", "wait"); this.v.layout?.(); if (this.g.round === 1) { if (this.here) await this.call("deal", this.hand, 0); this.later(300, () => this.bark("intro", 1)); } }
  async choose() {
    if (this.seat !== this.session.seat || this.g.players.length !== this.session.g.players.length) this.rebuild(); this.skipping = false;
    this.show(this.session.g); this.hand = this.me().hand.slice(); this.sel = new Set(); this.picks = []; this.setPhase("choose"); this.v.cards("new"); this.music(); this.say(`Round ${this.g.round}. Choose a card.`);
    if (!["hotseat", "online"].includes(this.session.mode)) for (const i of this.rivals()) if (this.g.players[i].alive) { const r = this.g.round; this.status(i, "thinking"); this.later(500 + Math.random() * 2600, () => { if (this.g.round === r && this.statusOf[i] === "thinking") this.status(i, "ready"); }); }
    if (this.app.byKey && !this.modalUp()) this.root.querySelector(".hand [data-card]")?.focus({ preventScroll: true });
    if (this.g.round > 1) this.later(1500, () => { if (this.phase === "choose") this.bark("taunt", .3); });
  }
  async spectate() { if (this.seat !== this.session.seat) this.rebuild(); this.skipping = false; this.show(this.session.g); this.hand = []; this.setPhase("watch"); this.v.cards("new"); this.music(); await this.sleep(500); }
  async reveal({ before, reveal }) {
    this.closeOwn(); this.hush?.(); this.quiet(); if (this.phase === "choose" || this.phase === "discard") { this.sel = new Set(); this.picks = []; this.v.cards("new"); } this.show(before); this.skipping = false;
    const v = this.v, p = plan(reveal), watching = this.watching = this.phase === "watch", add = (list, k, f) => { for (const x of list) this[k](x.seat, this[k === "setGold" ? "gold" : "h"][x.seat] + f(x)); }; this.reveals = p;
    await this.setPhase("reveal"); const from = performance.now(), tap = e => { if (performance.now() - from > 250 && !e.target.closest?.("#modal,[data-noskip]") && !["Tab", "Shift", "Escape"].includes(e.key)) this.skip(); }; addEventListener("pointerdown", tap, true); addEventListener("keydown", tap, true);
    try {
      await this.call("lay", p.rows); this.sfx("drum"); await this.sleep(300);
      this.sfx("flip"); await this.call("turn", p.rows); if (p.thrones.length) { this.sfx(this.fanfare(p.thrones, p.win)); this.app.scene.pulse?.("throne"); }
      for (const s of p.stuck) this.v.refuse?.(null, `${s.seat === this.seat ? "You" : this.name(s.seat)} can’t pay`);
      if (p.pay.length) { add(p.pay, "setGold", x => -x.n); }
      await Promise.all([p.pay.length && this.call("pay", p.pay), this.sleep(p.thrones.length ? 1000 : 600)]);
      // the blows on you come last
      const order = [...p.groups].sort((a, b) => this.hits(a) - this.hits(b));
      if (order.length) this.app.scene.pulse?.("strike"); const blows = order.some(x => x.targets.length); if (blows && p.shields.length) await this.call("raise", p.shields);
      for (const x of order) { if (this.dead) return; x.pace = order.length > 3 ? .75 : 1; await this.call("strike", x); await this.sleep(order.length > 2 ? 90 : 160); }
      if (blows) this.call("lower"); if (p.gold.length || p.heal.length || p.discard.length) {   // all together, but for one lord in this order: a toll is paid, its gold comes, hearts heal
        const due = Object.fromEntries(p.gold.map(x => [x.seat, this.gold[x.seat] + x.total])); if (p.gold.length) this.sfx("coins", { n: Math.max(...p.gold.map(x => x.total)) });
        await Promise.all([p.discard.length && this.call("drop", p.discard), p.gold.length && this.call("gold", p.gold), p.heal.length && this.call("heal", p.heal).then(() => { if (!this.dead) this.sfx("heal"); add(p.heal, "setHearts", x => x.n); })]);
        for (const i in due) if (this.gold[i] !== due[i]) this.setGold(+i, due[i]); await this.sleep(p.out.length || p.win ? 420 : 250);
      }
      if (p.out.length) { for (const i of p.out) { this.setHearts(i, 0); this.v.mood?.(i, "out"); } this.sfx("knockout"); if (p.out.includes(this.seat)) this.app.haptic(160); await this.call("out", p.out); await this.sleep(700); }
      const missed = p.thrones.filter(x => !p.out.includes(x.seat) && !(p.win?.card === x.card && p.win.seats.includes(x.seat)) && !goal(p, x.seat, x.card)?.met); if (p.remove.length) this.sfx("burn"); await Promise.all([p.remove.length && this.call("burn", p.remove), missed.length && this.call("unmet", missed)]);
      if (p.win) { this.sfx("throne"); await this.call("won", p.win, goal(p, p.win.seats[0], p.win.card)); await this.sleep(900); }
      else await this.sleep(350);
      if (!this.dead && !p.win) await this.call("clear");
    } finally { removeEventListener("pointerdown", tap, true); removeEventListener("keydown", tap, true); this.skipping = false; }
    if (this.dead) return; this.rounds.push({ round: reveal.round, rows: reveal.rows, buys: [] }); this.show(this.session.g); this.say(this.words(reveal)); if (this.g.phase === "over") return;
    this.hand = this.here ? this.me().hand.slice() : []; this.sel = new Set(); this.picks = []; this.setPhase(this.here ? "wait" : "watch"); this.v.cards("new"); if (!watching) this.remark(reveal);
  }
  // a Throne sounds in full when it is first seen with a lord, and in a play that wins with it; any other time it has a smaller sound
  fanfare(list, win) { const t = this.session.tale || follow(this.session); return list.map(x => meet(t, x.seat, x.card) || win?.card === x.card && win.seats.includes(x.seat)).some(Boolean) ? "throne" : "throneSoft"; }
  hits(g) { return g.targets.some(t => t.to === this.seat && t.n) ? 1 : 0; }
  // for a View's strike(): one blow lands. Numbers, sound and mood
  land(from, to, n, pierce) { const mine = to === this.seat; if (n) { this.setHearts(to, this.h[to] - n); this.v.mood?.(to, "hurt"); this.v.mood?.(from, "smug"); this.sfx(pierce ? "pierce" : "strike", { n }); if (mine) { this.sfx("hurt", { n }); this.app.haptic(n > 1 ? 70 : 35); } } else { this.sfx("block"); this.v.mood?.(to, "smug"); if (mine) this.app.haptic(12); } }
  words(r) { return r.rows.map(x => `${x.id === this.seat ? "You" : this.name(x.id)} played ${x.cards.join(" and ") || "nothing"}: ${many(x.h1, "heart")}, ${x.g1} gold${x.out ? ", out" : ""}.`).join(" "); }

  async buying() {
    if (this.seat !== this.session.seat) this.rebuild(); this.skipping = false; this.show(this.session.g); this.hand = this.me().hand.slice(); this.sel = new Set(); this.picks = []; this.setPhase("buy"); this.v.cards("new"); this.sfx("turn"); this.say("Buy a card for 2 gold, or don't buy.");
    if (this.app.byKey && !this.modalUp()) this.root.querySelector("[data-deck]:not([disabled])")?.focus({ preventScroll: true });
  }
  left(f) { return this.g.decks[f].length; }
  async buy(f) {
    if (this.phase !== "buy" || this.busy) return; if (f && !this.left(f)) return this.sfx("error");
    if (f && this.app.settings.get("confirmPlay") && (!await this.ask(`Buy from ${f}?`, "Buy") || this.phase !== "buy")) return;
    if (this.session.submitBuy(f) === false) return; this.sfx(f ? "buy" : "tap"); this.app.haptic(12); this.choice = f; this.setPhase("bought");
  }
  async bought(e) {
    this.closeOwn(); this.quiet(); const log = e.log || []; if (this.rounds.length) this.rounds.at(-1).buys = log.map(b => ({ id: b.id, fac: b.fac })); const mine = this.seat >= 0 ? log.filter(b => b.id === this.seat) : []; this.g = this.session.g; for (const b of log) this.setGold(b.id, this.g.players[b.id].g);
    if (e.missed?.length) this.app.toast(`The ${e.missed[0].fac} deck ran out. ${e.missed.map(m => m.id === this.seat ? "You" : this.name(m.id)).join(" and ")} kept the gold.`);
    if (mine[0]) this.say(`You bought ${mine[0].card}.`); await this.call("bought", log, mine[0] || null); this.show(this.g);
  }
  async draw({ before }) {
    this.quiet(); this.g = this.session.g; const was = this.seat >= 0 ? before.players[this.seat] : null; if (this.phase !== "watch") this.setPhase("wait"); this.show(this.g); if (!was?.alive) return this.sleep(250);
    if (was.deck.length < this.me().hand.length - was.hand.length && was.disc.length) this.sfx("shuffle"); this.hand = this.me().hand.slice(); await this.call("deal", this.hand, was.hand.length);
  }
  onStatus(e) { for (const k in e.seats || {}) { const s = e.seats[k]; this.status(+k, !s || s === "Bot" ? "" : /^(locked|done|ready)/i.test(s) ? "ready" : /choos|buy/i.test(s) ? "thinking" : s); } }   // a lesson may say what a lord will do: that is passed on as it is
  seatTurned() { this.phase = "wait"; this.rebuild(); this.v.phase?.("wait"); this.v.cards("new"); }
  resync(e) {
    this.closeOwn(); this.hush?.(); if (e?.fresh) this.rounds = []; this.rebuild(); const p = this.me(), ask = this.session.ask?.kind; this.music();
    if (p && !p.alive) { this.setPhase("watch"); return this.v.cards("new"); }
    if (this.g.phase === "buy" && ask === "buy") return this.buying(); if (this.g.phase === "choose" && ask === "play") return this.choose();
    this.setPhase("wait"); this.v.cards("new");
  }
  handoff(e) { return new Promise(res => { const c = el(`<div class="tb-cover" data-noskip><div class="tb-medal" style="background:${this.back(e.seat)}">${this.face(e.seat)}</div><h2>${esc(this.name(e.seat))}</h2><button type="button" class="btn primary">I’m ready</button></div>`), b = c.querySelector("button"); b.onclick = () => { b.onclick = null; this.sfx("tap"); this.app.haptic(); c.classList.add("go"); setTimeout(() => c.remove(), this.still ? 0 : 260); res(); }; this.root.querySelector(".tb-cover")?.remove(); this.root.append(c); this.sfx("turn"); b.focus({ preventScroll: true }); }); }

  // ---------- the end: who won, what they say, and what next ----------
  async over(e) {
    if (this.ended) return; this.ended = true; this.closeOwn(); this.hush?.(); if (this.seat !== this.session.seat) this.rebuild(); const g = this.g = this.session.g, w = e.winner || g.winner, won = this.seat >= 0 && w.ids.includes(this.seat), glad = won || this.seat < 0, lords = w.ids;
    this.show(g); this.quiet(); for (const i of lords) this.v.mood?.(i, "smug"); await this.setPhase("over"); if (this.dead) return;
    this.app.scene.set(glad ? "victory" : "defeat"); this.app.audio.music(glad ? "victory" : "defeat"); this.sfx(glad ? "win" : "lose"); const head = won ? lords.length > 1 ? "You share the throne" : "The throne is yours" : lords.length > 1 ? "The throne is shared" : `${this.name(lords[0])} takes the throne`;
    const campaign = this.session.mode === "campaign", how = howWon(w, this.seat, i => this.name(i));   // a campaign goes on to a page of its own, where the lords have their say
    const talker = campaign ? null : won ? g.players.map(p => p.id).filter(i => i !== this.seat && !lords.includes(i) && this.meta(i).rosterId)[0] : lords.find(i => this.meta(i).rosterId), line = talker != null ? bark(this.meta(talker).rosterId, won ? "out" : "win") : null;
    let deeds = []; try { deeds = this.app.parts.records.lastDeeds() || []; } catch (e) {}
    const acts = this.nextSteps({ session: this.session, winner: w, won, tie: lords.length > 1 });
    const quote = line ? `<p class="tb-quote"><q>${esc(line)}</q>${lords.includes(talker) ? "" : ` <span>${esc(this.name(talker))}</span>`}</p>` : "";
    const d = el(`<div class="tb-end ${glad ? "won" : "lost"}" data-noskip><header class="tb-top"><div class="tb-crowned">${lords.slice(0, 3).map(i => `<i class="tb-medal" style="background:${this.back(i)}">${this.face(i, "smug")}<span>${statIcon("crown")}</span></i>`).join("")}</div><h1>${esc(head)}</h1><p class="tb-how">${esc(how)}</p>${quote}</header>
      ${this.session.mode === "tutorial" ? "" : this.summary(w)}
      ${deeds.length ? `<p class="tb-deeds">${deeds.map(x => `<span>${this.app.parts.records.seal?.(x.id) || ""}${esc(x.name || "")}</span>`).join("")}</p>` : ""}<div class="tb-next"></div></div>`);
    d.querySelector(".tb-rounds")?.addEventListener("click", () => this.log());
    acts.forEach(([label, fn], k) => { const b = el(`<button type="button" class="btn ${k ? "" : "primary"}">${esc(label)}</button>`); b.dataset.act = k ? "leave" : "continue"; b.onclick = () => { if (this.left_) return; this.left_ = true; this.sfx("tap"); fn(); }; d.querySelector(".tb-next").append(b); });
    this.root.append(d); document.querySelector("#toasts")?.replaceChildren(); this.say(`${head}. ${how}`); if (!this.modalUp()) d.querySelector(".btn").focus({ preventScroll: true }); if (won) try { this.app.fx.confetti(); } catch (e) {}
  }
  // what everybody did: the winner first, then whoever lasted longest
  summary(w) {
    const g = this.g, t = this.session.tale || follow(this.session), who = i => i === this.seat ? "You" : this.name(i), L = i => t.lords[i], won = p => w.ids.includes(p.id);
    const order = [...g.players].sort((a, b) => won(b) - won(a) || b.alive - a.alive || L(b.id).out - L(a.id).out || b.h - a.h || b.g - a.g), by = x => x.by.length === 1 ? `<span class="tb-by">, by ${x.by[0] === this.seat ? "you" : esc(this.name(x.by[0]))}</span>` : "";
    return `<section class="tb-tale"><header><h2>After ${many(g.round, "round")}</h2><button type="button" class="tb-rounds">Round by round</button></header>
      <table><thead><tr><th scope="col"><span class="tb-sr">Lord</span></th><th scope="col">Damage</th><th scope="col">Blocks</th><th scope="col">Earned</th><th scope="col">Bought</th></tr></thead><tbody>${order.map(p => { const x = L(p.id); return `
        <tr class="${won(p) ? "won" : p.alive ? "" : "out"}"><th scope="row"><div><i class="tb-medal" style="background:${this.back(p.id)}">${this.face(p.id, won(p) ? "smug" : p.alive ? "calm" : "out")}</i><p><b>${esc(who(p.id))}</b><small>${p.alive || won(p) ? `<span class="tb-h" aria-label="${many(Math.max(0, p.h), "heart")}">${statIcon("heart")}${Math.max(0, p.h)}</span><span class="tb-g" aria-label="${p.g} gold">${statIcon("gold")}${p.g}</span>` : x.out ? `Out in round ${x.out}${by(x)}` : "Out"}</small></p></div></th><td>${x.damage}</td><td>${x.blocks}</td><td>${x.earned}</td><td>${x.bought}</td></tr>`; }).join("")}</tbody></table>${t.rounds < g.round ? `<p>Counted from round ${g.round - t.rounds + 1} on.</p>` : ""}</section>`;
  }
  nextSteps(r) {
    const { app, session: s } = this, leave = () => { s.leave?.(); app.session = null; }, title = ["Title", () => app.quit()];
    if (s.mode === "quick" && s.cfg) { const { seed, player, ...cfg } = s.cfg; return [["Play again", () => app.startLocal(cfg)], ["Other lords", () => { leave(); app.go("setup"); }], title]; }
    if (s.mode === "hotseat") { const { seed, ...cfg } = s.cfg; return [["Play again", () => app.play(new HotseatSession(cfg))], title]; }
    if (s.mode === "online") return [["Back to the table", () => { leave(); app.go("online"); }], title];
    return [["Go on", () => this.onEnd?.(r)]];   // the campaign, and the lesson
  }

  // ---------- what the lords say ----------
  bark(occasion, chance, who) {
    if (this.dead || ["tutorial"].includes(this.session.mode) || this.hush || Math.random() > chance || performance.now() - (this.spoke || -1e9) < 6000) return;
    const can = this.rivals().filter(i => this.meta(i).rosterId && (this.g.players[i].alive || occasion === "out")), i = who ?? can[Math.floor(Math.random() * can.length)]; if (i == null || !this.meta(i).rosterId) return;
    const text = bark(this.meta(i).rosterId, occasion); if (!text) return; const b = this.v.speak?.(i, text); if (!b) return; this.spoke = performance.now();
    const off = () => { clearTimeout(t); this.hush = null; typeof b === "function" ? b() : b.remove(); }, t = setTimeout(off, 2200 + text.length * 35); this.hush = off;
  }
  remark(r) {
    const lord = i => i !== this.seat && !!this.meta(i).rosterId, row = f => r.rows.find(x => lord(x.id) && f(x))?.id, ev = r.events || [], me = this.seat;
    for (const [who, what, chance] of [[row(x => x.out), "out", 1], [row(x => x.cards.some(c => INFO[c].throne)), "throne", .9], [ev.find(e => e.type === "hit" && e.to === me && !e.pierce && lord(e.from))?.from, "hit", .6], [row(x => x.taken && !x.out), "hurt", .5], [ev.find(e => e.type === "block" && e.from === me && lord(e.to))?.to, "block", .6], [row(x => x.g1 >= 10), "rich", .4]]) if (who != null) return this.bark(what, chance, who);
  }
  music() {
    const a = this.app.audio, m = this.session.battle?.mood || "table"; if (this.hall !== m) { this.hall = m; this.app.scene.set(m); } a.music("table", m);
    a.intensity?.(tension(this.g, this.seat, { secret: this.session.mode !== "hotseat", shown: p => ({ h: this.h[p.id], g: this.gold[p.id] }) }));   // on one device everyone hears it
  }

  // ---------- sheets ----------
  modalUp() { return !!document.querySelector("#modal"); }
  closeOwn() { if (this.own) this.app.closeModal(); }
  async sheet(d, cls = "") { this.own = true; await this.app.modal(d, { cls: "sheet tb-sheet " + cls }); this.own = false; }
  // everything public about a lord; about you, your own deck too (in no order)
  lord(i) {
    const p = this.g.players[i], m = this.meta(i), pile = (title, names) => { const by = new Map(); for (const n of [...names].sort()) by.set(n, (by.get(n) || 0) + 1); return `<h3>${title} <b>${names.length}</b></h3><div class="tb-pile" data-pile="${title}">${[...by].map(([n, k]) => `<span data-n="${esc(n)}" data-k="${k}"></span>`).join("")}</div>`; };
    this.sfx("page"); const d = el(`<div class="tb-lord"><div class="tb-bust" style="background:${this.back(i)}">${this.face(i, p.alive ? "calm" : "out", "bust")}</div><div class="tb-about"><h2>${esc(this.name(i))}</h2>${m.epithet ? `<p>${esc(m.epithet)}</p>` : ""}<div class="tb-nums"><span class="tb-h">${heartsHtml(p.h, 6)}</span><span class="tb-g">${goldHtml(p.g)}</span></div></div>
      <div class="tb-piles">${pile("Discards", p.disc)}${i === this.seat && p.deck.length ? pile("Deck", p.deck) : ""}</div><button type="button" class="btn" data-close="ok">Close</button></div>`);
    for (const s of d.querySelectorAll("[data-n]")) this.fill(s); return this.sheet(d);
  }
  // a card in a sheet: its name beneath, how many, and a tap for a closer look
  fill(s) { const n = s.dataset.n, c = cardEl(n, { button: true, caption: true }); c.removeAttribute("aria-pressed"); c.onclick = () => { this.sfx("tap"); inspect(n, this.app); }; s.append(c); if (+s.dataset.k > 1) s.append(el(`<b>×${s.dataset.k}</b>`)); }
  // the cards that have left the game
  goneSheet() { const by = new Map(); for (const n of this.g.gone) by.set(n, (by.get(n) || 0) + 1); this.sfx("page"); const d = el(`<div class="tb-lord"><div class="tb-piles"><h3>Removed from the game <b>${this.g.gone.length}</b></h3><div class="tb-pile">${[...by].map(([n, k]) => `<span data-n="${esc(n)}" data-k="${k}"></span>`).join("")}</div></div><button type="button" class="btn" data-close="ok">Close</button></div>`); for (const s of d.querySelectorAll("[data-n]")) this.fill(s); return this.sheet(d); }
  // what happened, round by round, the latest first
  log() {
    this.sfx("page"); const ch = (a, b, icon, cls) => `<span class="${cls} ${a === b ? "same" : a < b ? "up" : "down"}">${statIcon(icon)} ${a === b ? b : `${a} to ${b}`}</span>`;
    const d = el(`<div class="tb-log"><h2>What happened</h2>${this.rounds.length ? "" : "<p>Nothing yet.</p>"}${[...this.rounds].reverse().map(r => `<section class="bt-rlog"><h3>Round ${r.round}</h3>${r.rows.map(x => { const b = r.buys.filter(q => q.id === x.id); return `<div class="bt-lrow"><div class="tb-medal" style="background:${this.back(x.id)}">${this.face(x.id, x.out ? "out" : "calm")}</div><div><p class="n"><b>${esc(x.id === this.seat ? "You" : this.name(x.id))}</b> played ${esc(x.cards.join(" and ") || "nothing")}</p><p class="d">${ch(x.h0, x.h1, "heart", "h")}${ch(x.g0, x.g1, "gold", "g")}</p>${b.length ? `<p class="w">Bought from ${esc(b.map(q => q.fac).join(" and "))}.</p>` : ""}</div></div>`; }).join("")}</section>`).join("")}<button type="button" class="btn" data-close="ok">Close</button></div>`);
    return this.sheet(d);
  }
  menu() { if (this.modalUp()) return; this.sfx("tap"); return this.app.parts.menus.openPause(this.app); }

  // ---------- wiring ----------
  key(e) {
    if (this.dead || e.repeat || e.ctrlKey || e.metaKey || e.altKey || this.modalUp() || e.target.closest?.("input,select,textarea")) return; const n = +e.key, picking = this.phase === "choose" || this.phase === "discard";
    if (e.key === "Escape") { e.preventDefault(); if (this.phase === "discard") this.back_(); else if (this.phase === "choose" && this.sel.size) { this.sel = new Set(); this.sfx("deselect"); this.v.cards("tap"); } else this.menu(); }
    else if (n >= 1 && n <= 8) { if (this.phase === "buy") { if (n <= 4) this.buy(FACTIONS[n - 1] || null); } else if (picking) this.tap(n - 1); }
    else if (e.key === "Enter" && picking && (this.sel.size || this.stuck) && !e.target.closest?.("button:not(.hand *)")) { e.preventDefault(); this.go(); }
  }
  run() {
    const on = { start: () => this.start(), choose: () => this.choose(), spectate: () => this.spectate(), reveal: e => this.reveal(e), buy: () => this.buying(), bought: e => this.bought(e), draw: e => this.draw(e), over: e => this.over(e), status: e => this.onStatus(e), seat: () => this.seatTurned(), resync: e => this.resync(e), handoff: e => this.handoff(e) };
    const key = e => this.key(e), off = this.session.on(e => this.dead ? undefined : on[e.type]?.(e)); addEventListener("keydown", key); let raf = 0, size = ""; const ro = new ResizeObserver(() => { const s = this.root.clientWidth + "x" + this.root.clientHeight; if (s === size) return; size = s; cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { if (!this.dead) try { this.v.layout?.(); } catch (e) { console.error(e); } }); }); ro.observe(this.root); const unhold = holdToInspect(this.root, this.app);
    this.session.start();
    return () => { this.dead = true; off?.(); unhold(); removeEventListener("keydown", key); ro.disconnect(); cancelAnimationFrame(raf); for (const t of [...this.timers]) { clearTimeout(t.id); t.done(); } this.hush?.(); this.v.gone?.(); try { this.app.fx.clear(); } catch (e) {} };
  }
}
export const mountTable = (root, app, params, View) => { const t = new Table(root, app, params, View); if (/^(localhost|127\.)/.test(location.hostname)) window.table = t; return t.run(); };

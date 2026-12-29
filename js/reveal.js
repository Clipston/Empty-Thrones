// The reveal: every lord's cards flip at once and the round plays out, beat by beat.
// This file owns order and timing; the battle screen owns where things are (ctx.stage). See docs/ARCHITECTURE.md.
// Whatever is skipped, missing or slow, it ends on each row's h1 and g1.
import ET from "./engine.js";

const INFO = ET.INFO;
const STOP = Symbol("stop");
const sum = a => a.reduce((t, x) => t + x, 0);
const uniq = a => [...new Set(a)];
const NUM = ["no", "one", "two", "three", "four", "five", "six"];
const num = n => NUM[n] || String(n);
const list = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const hearts = n => `${n} heart${n === 1 ? "" : "s"}`;
const ease = "cubic-bezier(.2,.8,.2,1)", easeIn = "cubic-bezier(.5,0,.9,.4)";

// ---------- what happened, sorted into beats ----------
// strikes: one group per attacker; a volley is one Strike card going out to its targets
export function plan(reveal) {
  const ev = reveal.events || [], of = t => ev.filter(e => e.type === t), rows = reveal.rows || [];
  const groups = [];
  for (const e of ev) {
    if (e.type !== "hit" && e.type !== "block" && e.type !== "fizzle") continue;
    const from = e.type === "fizzle" ? e.seat : e.from;
    let g = groups.find(x => x.from === from);
    if (!g) groups.push(g = { from, volleys: [] });
    let v = g.volleys[g.volleys.length - 1];
    if (!v || v.card !== e.card || e.type === "fizzle" || v.shots.some(s => s.to === e.to)) {
      const nth = g.volleys.filter(x => x.card === e.card).length;   // two copies of one card: which of them this is
      g.volleys.push(v = { card: e.card, nth, shots: [], fizzle: e.type === "fizzle" });
    }
    if (e.type !== "fizzle") v.shots.push({ to: e.to, n: e.type === "hit" ? e.n : 0, pierce: !!e.pierce });
  }
  for (const g of groups) {
    const T = new Map();
    for (const v of g.volleys) for (const s of v.shots) { const t = T.get(s.to) || { to: s.to, n: 0, pierce: false }; t.n += s.n; t.pierce ||= s.pierce; T.set(s.to, t); }
    g.targets = [...T.values()];
    g.pierce = g.volleys.find(v => v.shots.some(s => s.pierce))?.card || null;
  }
  const gold = [];
  for (const e of of("gold")) {
    let x = gold.find(y => y.seat === e.seat); if (!x) gold.push(x = { seat: e.seat, base: 0, bonus: [], total: 0, cards: [] });
    x.total += e.n; if (e.base) { x.base += e.n; x.cards.push(e.card); } else x.bonus.push({ n: e.n, card: e.card });
  }
  const taken = {}; for (const e of of("hit")) taken[e.to] = (taken[e.to] || 0) + e.n;
  const heal = [];
  for (const e of of("heal")) {
    let x = heal.find(y => y.seat === e.seat);
    if (!x) { const r = rows.find(r => r.id === e.seat) || {}; heal.push(x = { seat: e.seat, n: 0, cards: [], deadly: (r.h0 ?? 9) - (taken[e.seat] || 0) <= 0, saved: !r.out }); }
    x.n += e.n; x.cards.push({ card: e.card, n: e.n });
  }
  for (const x of heal) x.saved = x.deadly && x.saved;
  return {
    rows, groups, gold, heal, taken, pay: of("pay"), stuck: of("stuck"), discard: of("discard"), remove: of("remove"),
    out: of("knockout").map(e => e.seat), win: of("win")[0] || null,
    shields: rows.filter(r => r.cards.some(c => INFO[c]?.move === "Shield")).map(r => r.id),
    thrones: rows.flatMap(r => r.cards.filter(c => INFO[c]?.throne).map(card => ({ seat: r.id, card }))),
  };
}

// how far a Throne's goal got: n of need
export function goal(p, seat, card) {
  const me = p.rows.find(r => r.id === seat); if (!me) return null;
  if (card === "The Chest Throne") return { n: me.g1, need: ET.COIN_GOAL, met: !me.out && me.g1 >= ET.COIN_GOAL };
  if (card === "The Castle Throne") {
    const rv = p.rows.filter(r => r.id !== seat && !r.out), n = rv.length ? me.h1 - Math.max(...rv.map(r => r.h1)) : 0;
    return { n, need: ET.STONE_LEAD, met: !me.out && rv.length > 0 && n >= ET.STONE_LEAD };
  }
  if (card === "The Conqueror's Throne") {
    const best = (p.groups.find(g => g.from === seat)?.targets || []).reduce((b, t) => t.n > (b?.n || 0) ? t : b, null);
    return { n: best?.n || 0, to: best?.to, need: ET.WARLORD_DMG, met: !me.out && (best?.n || 0) >= ET.WARLORD_DMG };
  }
  return null;
}

// ---------- the words ----------
// one short line a beat; `viewer` is "You", with the verb to match
export function words(p, viewer, nameOf) {
  const you = i => i === viewer;
  const who = i => you(i) ? "you" : nameOf(i), Who = i => cap(who(i));
  const poss = i => you(i) ? "Your" : nameOf(i) + (/s$/.test(nameOf(i)) ? "’" : "’s");
  const v = (i, verb) => you(i) ? verb : verb + "s";
  const first = a => [...a].sort((x, y) => you(y) - you(x));   // the viewer is always named first
  const lords = (a, verb) => a.length === 1 ? `${Who(a[0])} ${v(a[0], verb)}` : a.length < 3 ? `${cap(list(first(a).map(who)))} ${verb}`
    : a.includes(viewer) ? `You and ${num(a.length - 1)} others ${verb}` : `${cap(num(a.length))} lords ${verb}`;
  const from = b => b.length ? `${b.length === 1 && b[0].all ? "" : `, ${sum(b.map(x => x.n))}`} from ${list(uniq(b.map(x => x.card)))}` : "";
  const gains = x => `${Who(x.seat)} ${v(x.seat, "gain")} ${x.total} gold${from(x.bonus.map(b => ({ ...b, all: x.bonus.length === 1 && !x.base })))}.`;
  const T = {
    who, Who, poss, you,
    lay: () => "All cards are face down.",
    flip: () => "The cards turn.",
    throne: a => a.length === 1 ? `${Who(a[0].seat)} ${v(a[0].seat, "play")} ${a[0].card}!` : `${cap(num(a.length))} Thrones are played!`,
    stuck: e => e.cards.length ? `${Who(e.seat)} can’t pay for a card. ${you(e.seat) ? "Your hand is" : "The hand is"} discarded.` : `${Who(e.seat)} ${you(e.seat) ? "have" : "has"} no card to play.`,
    pay: a => { const x = a.find(e => you(e.seat)) || (a.length === 1 ? a[0] : null); return x ? `${Who(x.seat)} ${v(x.seat, "pay")} ${x.n} gold.` : `${cap(num(a.length))} lords pay for their cards.`; },
    shields: (a, needed) => a.length === p.rows.length && a.length > 2 ? "Every lord raises a Shield." : lords(a, "raise") + (a.length === 1 ? " a Shield" : " Shields") + (needed ? "." : ", but no one strikes."),
    strike(g) {
      const A = Who(g.from), s = v(g.from, "strike"), fizz = g.volleys.some(x => x.fizzle);
      const hit = g.targets.filter(t => t.n), blk = g.targets.filter(t => !t.n).map(t => t.to);
      if (!g.targets.length) return fizz ? `${poss(g.from)} Hired Blades need another Strike.` : `${A} ${s}.`;
      const blocks = !blk.length ? "" : g.targets.length > 1 && blk.length === g.targets.length ? " Everyone blocks." : ` ${lords(blk, "block")}.`;
      if (!hit.length) return `${A} ${s}.${blocks}`;
      const all = hit.length === g.targets.length && hit.length > 1, me = hit.find(t => you(t.to)), same = hit.every(t => t.n === hit[0].n);
      const n = all && same ? hit[0].n : me ? me.n : same ? hit[0].n : 0;
      const whom = all && same ? "everyone" : me ? "you" : hit.length < 3 ? list(hit.map(t => who(t.to))) : `${num(hit.length)} lords`;
      return `${A} ${s} ${whom}${n > 1 ? ` for ${hearts(n)}` : ""}.` + (g.pierce ? ` ${blk.length ? "" : `Shields can’t stop ${g.pierce}.`}` : blocks).trimEnd();
    },
    gold() {
      const a = p.gold, me = a.find(x => you(x.seat));
      if (a.length === 1) return gains(a[0]);
      if (a.every(x => x.total === a[0].total && !x.bonus.length)) return a.length === p.rows.length && a.length > 2 ? `Everyone gains ${a[0].total} gold.` : `${lords(a.map(x => x.seat), "gain")} ${a[0].total} gold each.`;
      const top = me || a.reduce((b, x) => x.total > b.total ? x : b), rest = a.filter(x => x !== top);
      return `${gains(top)} ${rest.length === 1 ? `${Who(rest[0].seat)} ${v(rest[0].seat, "gain")} ${rest[0].total}.` : `${cap(num(rest.length))} others gain gold.`}`;
    },
    heal() {
      const a = p.heal, s = a.filter(x => x.saved), x = s.find(x => you(x.seat)) || s[0];
      const by = x => uniq(x.cards.map(c => c.card));
      if (x) return `${list(by(x))} ${by(x).length > 1 ? "save" : "saves"} ${who(x.seat)}!`;
      const y = a.find(x => you(x.seat)) || a.find(x => !x.deadly) || a[0];
      if (y.deadly) return `${list(by(y))} can’t save ${who(y.seat)}.`;
      const live = a.filter(x => !x.deadly);
      return live.length === 1 || you(y.seat) ? `${Who(y.seat)} ${v(y.seat, "gain")} ${hearts(y.n)}.` : `${lords(live.map(x => x.seat), "heal")}.`;
    },
    discard() { const a = p.discard, x = a.find(e => you(e.seat)) || (a.length === 1 ? a[0] : null); return x ? `${Who(x.seat)} ${v(x.seat, "discard")} ${list(a.filter(e => e.seat === x.seat).map(e => e.card))} for ${x.by}.` : `${lords(uniq(a.map(e => e.seat)), "discard")} ${a.length > 1 ? "cards" : "a card"}.`; },
    remove() { const a = p.remove; return a.length === 1 ? `${poss(a[0].seat)} ${a[0].card} leaves the game.` : `${cap(num(a.length))} cards leave the game.`; },
    out: a => a.length === 1 ? (you(a[0]) ? "You fall." : `${Who(a[0])} falls.`) : `${cap(list(first(a).map(who)))} fall.`,
    reach(seat, card) {
      const x = goal(p, seat, card); if (!x) return "";
      const have = you(seat) ? "You have" : `${nameOf(seat)} has`;
      if (card === "The Chest Throne") return `The Chest Throne needs ${x.need} gold. ${have} ${x.n}.`;
      if (card === "The Castle Throne") return `The Castle Throne needs ${x.need} more hearts than anyone. ${have} ${x.n} more.`;
      return `The Conqueror’s Throne needs ${x.need} damage. ${Who(seat)} dealt ${x.n}${x.to == null ? "" : ` to ${who(x.to)}`}.`;
    },
    win() {
      const w = p.win, S = first(w.seats);
      const all = p.rows.every(r => r.out);
      if (all) return w.tie ? `All have fallen. ${cap(list(S.map(who)))} tie on gold.` : `All have fallen. ${Who(S[0])} had the most gold.`;
      if (w.tie) return `${cap(list(S.map(who)))} share the throne.`;
      return `${Who(S[0])} ${you(S[0]) ? "are" : "is"} the last lord standing.`;
    },
    // after a skip: what the round came to
    result() {
      if (p.win) return p.win.card && !p.win.tie ? T.reach(p.win.seats[0], p.win.card) : T.win();
      const r = p.rows.find(r => you(r.id)), o = p.out.filter(i => !you(i)), fell = o.length ? ` ${T.out(o)}` : "";
      if (!r) return fell.trim() || "The round is done.";
      if (r.out) return "You fall." + fell;
      const dh = r.h1 - r.h0, dg = r.g1 - r.g0, bits = [];
      if (dh) bits.push(`${dh < 0 ? "lose" : "gain"} ${hearts(Math.abs(dh))}`);
      if (dg) bits.push(`${dg < 0 ? (dh < 0 ? "" : "lose ") : (dh > 0 ? "" : "gain ")}${Math.abs(dg)} gold`);
      return (bits.length ? `You ${bits.join(" and ")}.` : "Your hearts and gold are unchanged.") + fell;
    },
  };
  return T;
}

// "If played with …": the other card in this play that set a card's bonus off; null if there was none, undefined if the card asks for none.
// A Strike or a Gather is any card with that symbol, so the tags name the card: "+1 heart: Harvest, with Levy"
const NEEDS = { Levy: () => true, Plunder: c => INFO[c].move === "Strike", "War Loan": c => INFO[c].move === "Gather", Harvest: c => INFO[c].move !== "Shield", "Hired Blades": c => INFO[c].move === "Strike" };
export function partner(cards, card) { if (!NEEDS[card]) return undefined; const k = cards.indexOf(card); return cards.find((c, i) => i !== k && NEEDS[card](c)) ?? null; }

// ---------- one reveal being played ----------
let active = null;

class Run {
  constructor(ctx) {
    Object.assign(this, ctx);
    this.p = plan(ctx.reveal); this.t0 = performance.now(); this.wakers = new Set(); this.anims = new Set(); this.stop = null; this.skipped = false; this.ended = false;
    this.els = {}; this.cols = {}; this.wards = {}; this.burnt = new Set(); this.faceUp = new Set(); this.fallen = new Set();
    this.h = {}; this.g = {}; for (const r of this.p.rows) { this.h[r.id] = r.h0; this.g[r.id] = r.g0; }
    this.viewer = this.session?.seat ?? -1;
    this.w = words(this.p, this.viewer, i => this.session?.meta?.(i)?.name || this.p.rows.find(r => r.id === i)?.name || "A lord");
    this.still = !!this.app?.reduced?.();
    this.startFast = !!this.session?.fast;
    const n = this.p.rows.length; this.limit = n <= 4 ? 5600 : 5600 + (n - 4) * 850;   // the whole round, before any crown
    this.base = this.still ? .8 : 1; this.tempo = this.base;   // without motion each step stands a little longer
  }
  // battle passes the speed it reckons with; "faster" may be switched on or off half-way through
  get rate() { const own = +this.app?.settings?.get?.("speed") || 1, s = +this.speed || own * (this.startFast ? 3 : 1); return Math.max(.1, s * (this.session?.fast ? 3 : 1) / (this.startFast ? 3 : 1)); }
  get spent() { return (performance.now() - this.t0) * this.rate; }

  // ----- waiting: every wait ends early on a skip, and nothing outside is waited on without a limit
  halt(why) { if (this.stop === "dead" || (this.stop && why !== "dead")) return; this.stop = why; for (const w of [...this.wakers]) w(); for (const a of [...this.anims]) try { a.cancel(); } catch (e) {} this.anims.clear(); }
  check() { if (this.session?.dead) this.halt("dead"); if (this.stop) throw STOP; }
  wait(ms) {
    return new Promise((res, rej) => {
      if (this.stop) return rej(STOP);
      const w = () => { clearTimeout(t); this.wakers.delete(w); if (this.session?.dead) this.stop = "dead"; this.stop ? rej(STOP) : res(); };
      const t = setTimeout(w, Math.max(0, ms) / this.rate / this.tempo); this.wakers.add(w);
    });
  }
  async upTo(promise, ms) { let v; await Promise.race([Promise.resolve(promise).then(x => { v = x; }, () => {}), this.wait(ms)]); this.check(); return v; }
  bg(p) { p?.catch?.(e => { if (e !== STOP) console.error("reveal", e); }); return p; }

  // ----- the other parts: none of them may stop the round
  call(obj, name, ...a) { try { const v = obj?.[name]?.(...a); if (typeof v?.catch === "function") v.catch(() => {}); return v; } catch (e) { console.warn("reveal:", name, e); } }
  st(name, ...a) { if (this.session?.dead) return; return this.call(this.stage, name, ...a); }
  // effects know the player's speed setting but not "fast", so tell them the difference; quick is how much brisker than usual
  fx(name, quick, ...a) { if (a[0] == null || this.stop) return; const o = typeof a[a.length - 1] === "object" && !(a[a.length - 1] instanceof Element) ? a.pop() : {}; return this.call(this.app?.fx, name, ...a, { ...o, rate: this.rate * this.tempo * quick / (+this.app?.settings?.get?.("speed") || 1) }); }
  play(name, o) { this.call(this.app?.audio, "play", name, o); }
  pulse(kind) { if (!this.still) this.call(this.app?.scene, "pulse", kind); }
  buzz(ms) { this.call(this.app, "haptic", ms); }
  say(text, tone) { if (text) this.st("caption", text.replace(/'/g, "’"), tone); }
  mood(i, m) { if (!this.fallen.has(i)) this.st("setMood", i, m); }
  at(name, i) { const el = i === undefined ? this.st(name) : this.st(name, i); return el instanceof Element && el.isConnected ? el : null; }
  card(seat, name, nth = 0) { const r = this.p.rows.find(r => r.id === seat); let k = -1; for (let j = 0; j <= nth; j++) k = r ? r.cards.indexOf(name, k + 1) : -1; return this.els[seat]?.[k] || null; }

  anim(el, frames, ms, o = {}) {
    if (this.still || this.stop || !el?.animate) return null;
    try {
      const a = el.animate(frames, { duration: Math.max(1, ms / this.rate / this.tempo), easing: ease, ...o });
      this.anims.add(a); a.finished.then(() => { if (o.fill !== "forwards") this.anims.delete(a); }, () => {}); return a;
    } catch (e) { return null; }
  }
  // a few frames where everything stands still
  async freeze(ms) { if (this.still) return; const on = [...this.anims].filter(a => a.playState === "running"); on.forEach(a => a.pause()); try { await this.wait(ms); } finally { if (!this.stop) on.forEach(a => { try { a.play(); } catch (e) {} }); } }

  // ----- our own layer: tags, wards, the dimmed hall
  open() {
    link();
    const mk = (cls, css, to) => { const d = document.createElement("div"); d.className = cls; d.style.cssText = css; d.setAttribute("aria-hidden", "true"); to.append(d); return d; };
    this.veil = mk("rv-veil", "position:fixed;inset:0;z-index:5;pointer-events:none;opacity:0", document.body);
    this.layer = mk("rv-layer", "position:fixed;inset:0;z-index:55;pointer-events:none;overflow:hidden", document.body);
    this.vig = mk("rv-vig", "opacity:0", this.layer); this.red = mk("rv-red", "opacity:0", this.layer);
    const tap = e => {
      if (e.isTrusted === false && !e.rvTest || performance.now() - this.t0 < 250) return;   // not the tap that played the card
      if (e.target?.closest?.("#modal,[data-noskip],.pause")) return;
      if (e.type === "keydown" && (e.repeat || e.ctrlKey || e.metaKey || e.altKey || ["Escape", "Tab", "Shift"].includes(e.key) || document.getElementById("modal"))) return;
      this.halt("skip");
    };
    addEventListener("pointerdown", tap, true); addEventListener("keydown", tap, true);
    const poll = setInterval(() => { if (this.session?.dead) { this.halt("dead"); this.close(); } }, 80);
    const max = setTimeout(() => this.halt("skip"), 26000 / this.rate);   // whatever went wrong, move on
    this.off = () => { removeEventListener("pointerdown", tap, true); removeEventListener("keydown", tap, true); clearInterval(poll); clearTimeout(max); };
  }
  close() { this.off?.(); this.off = null; for (const a of this.anims) try { a.cancel(); } catch (e) {} this.anims.clear(); this.layer?.remove(); this.veil?.remove(); for (const k in this.els) for (const el of this.els[k]) el?.classList?.remove("rv-lit", "rv-guard", "rv-throne"); }
  dim(to, vig, ms) {
    for (const [el, v] of [[this.veil, to], [this.vig, vig]]) { const from = getComputedStyle(el).opacity; el.style.opacity = v; this.anim(el, [{ opacity: from }, { opacity: v }], ms); }
  }
  box(el) { const r = el?.getBoundingClientRect?.(); return r && r.width > 1 && r.height > 1 ? r : null; }
  spot(seat) {   // over the lord's cards, or the lord if nothing was laid
    const rs = (this.els[seat] || []).map(e => this.box(e)).filter(Boolean);
    if (rs.length) { const l = Math.min(...rs.map(r => r.left)), r = Math.max(...rs.map(r => r.right)), t = Math.min(...rs.map(r => r.top)), b = Math.max(...rs.map(r => r.bottom)); return { left: l, top: t, width: r - l, height: b - t, right: r, bottom: b }; }
    return this.box(this.at("seatEl", seat));
  }
  tag(seat, text, kind, ms = 950) {
    if (this.stop || !this.layer) return;
    let c = this.cols[seat];
    if (!c) {
      const r = this.spot(seat); if (!r) return;
      c = this.cols[seat] = document.createElement("div"); c.className = "rv-col"; this.layer.append(c);
      const room = Math.max(r.width, this.box(this.at("seatEl", seat))?.width || 0), w = Math.max(100, Math.min(200, room + 6));   // stay over this lord, not the next one
      if (w < 150) c.classList.add("rv-slim");
      const x = Math.max(6 + w / 2, Math.min(innerWidth - 6 - w / 2, r.left + r.width / 2));
      c.style.width = w + "px"; c.style.left = x - w / 2 + "px"; c.style.top = Math.max(8, Math.min(innerHeight - 40, r.top + r.height * .3)) + "px";
    }
    const t = document.createElement("div"); t.className = `rv-tag rv-${kind}`; t.textContent = text.replace(/'/g, "’");
    for (const o of [...c.children]) if (o.textContent === t.textContent || (/hit/.test(kind) && o.classList.contains("rv-hit"))) o.remove();   // say it once
    while (c.children.length > 2) c.firstChild.remove();
    c.append(t);
    this.anim(t, [{ opacity: 0, transform: "translateY(10px) scale(.7)" }, { opacity: 1, transform: "translateY(0) scale(1.1)", offset: .16 }, { opacity: 1, transform: "none", offset: .26 }, { opacity: 1, transform: "none", offset: .8 }, { opacity: 0, transform: "translateY(-8px)" }], ms, { easing: "linear", fill: "forwards" });
    this.bg(this.wait(ms).then(() => t.remove()));
    return t;
  }
  ward(seat) {   // the blue light around a lord behind a Shield
    const el = this.at("seatEl", seat), r = this.box(el); if (!r) return;
    const d = document.createElement("div"); d.className = "rv-ward"; Object.assign(d.style, { left: r.left - 3 + "px", top: r.top - 3 + "px", width: r.width + 6 + "px", height: r.height + 6 + "px" });
    this.layer.append(d); this.wards[seat] = d;
    this.anim(d, [{ opacity: 0, transform: "scale(1.1)" }, { opacity: 1, transform: "scale(.985)", offset: .6 }, { opacity: 1, transform: "none" }], 260);
  }
  unward(seat, broken) { const d = this.wards[seat]; if (!d) return; delete this.wards[seat]; if (broken) d.classList.add("rv-broken"); this.anim(d, [{ opacity: 1 }, { opacity: 0, transform: broken ? "scale(1.07)" : "none" }], broken ? 380 : 240, { fill: "forwards" }); this.bg(this.wait(this.still ? 500 : 390).then(() => d.remove())); }
  async flip(el, name) {
    if (!el || this.faceUp.has(el)) return; this.faceUp.add(el);
    const f = this.app?.parts?.cards?.flip; if (typeof f !== "function") return;
    try { await this.upTo(f(el, name, this.still || this.stop ? 1 : 330 / this.rate), 700); } catch (e) { if (e === STOP) throw e; console.warn("reveal flip", e); }
  }
  face(name) { try { return this.app?.parts?.cards?.cardEl?.(name, {}) || null; } catch (e) { return null; } }
  setH(i) { this.st("setHearts", i, Math.max(0, this.h[i])); }
  setG(i) { this.st("setGold", i, Math.max(0, this.g[i])); }

  // ---------- the beats ----------
  async all() {
    const p = this.p;
    await this.lay(); await this.turnUp();
    if (p.stuck.length) await this.stuckBeat();
    await this.strikes();
    this.tempo = this.base * Math.min(1.8, Math.max(1, this.after() / Math.max(1, this.limit - this.spent)));   // a long fight: the rest goes a little quicker
    if (p.gold.length) await this.goldBeat();
    if (p.heal.length) await this.healBeat();
    if (p.discard.length) await this.discardBeat();
    if (p.out.length) await this.outBeat();
    await this.burnBeat();
    this.tempo = this.base; if (p.win) await this.winBeat();
  }
  // roughly what the beats after the strikes will take, so the strikes can use what's left
  after() { const p = this.p; return (p.gold.length ? 470 + (p.gold.some(x => x.bonus.length) && p.gold.some(x => x.base) ? 380 : 0) : 0) + (p.heal.length ? 480 + (p.heal.some(x => x.saved) ? 260 : 0) : 0) + (p.discard.length ? 440 : 0) + (p.out.length ? 900 + 110 * (p.out.length - 1) : 0) + (p.remove.length ? 470 : p.thrones.length && !p.win ? 520 : 0) + 330; }

  async lay() {
    this.dim(.62, .75, 420); this.say(this.w.lay()); this.play("deal");
    const t = this.spent;
    await this.upTo(Promise.all(this.p.rows.map(async r => {
      if (!r.cards.length) { this.els[r.id] = []; return; }
      const els = await this.st("layCards", r.id, r.cards);
      this.els[r.id] = Array.from(els || []).map(e => e instanceof Element ? e : null);
    })), 900);
    await this.wait(Math.max(0, 330 - (this.spent - t)));
    // a held breath: the drum, and every card leans in
    this.play("drum", { pitch: 1 }); this.dim(.8, 1, 200); this.bg(this.wait(150).then(() => this.play("drum", { pitch: .85 })));   // the drum, twice, like a heart
    const all = Object.values(this.els).flat();
    for (const el of all) this.anim(el, [{ transform: "scale(1)" }, { transform: "scale(1.05)", offset: .55 }, { transform: "scale(1)" }], 300, { composite: "add" });
    await this.wait(all.length ? 300 : 100);
  }
  async turnUp() {
    const rows = [...this.p.rows].sort((a, b) => (b.id === this.viewer) - (a.id === this.viewer)).filter(r => r.cards.length);
    this.say(this.w.flip()); this.dim(.42, .35, 420);
    await Promise.all(rows.map(async (r, k) => {
      if (k && !this.still) await this.wait(k * 55);
      this.play("flip", { pitch: 1 + k * .05 });
      await Promise.all((this.els[r.id] || []).map(async (el, j) => { if (j && !this.still) await this.wait(j * 45); await this.flip(el, r.cards[j]); }));
    }));
    for (const r of this.p.rows) if (!r.cards.length && !this.p.stuck.some(e => e.seat === r.id)) this.tag(r.id, "No card", "note", 1200);
    // a moment to read; the coins go while you do, and a Throne on the table is worth a word
    if (this.p.thrones.length) {
      this.say(this.w.throne(this.p.thrones), "throne"); this.play("throne", { pitch: .8 }); this.pulse("throne");
      for (const t of this.p.thrones) this.card(t.seat, t.card)?.classList.add("rv-throne");
      this.payOut(); await this.wait(620);
    } else {
      if (this.p.pay.length) this.say(this.w.pay(this.p.pay));
      this.payOut(); await this.wait(this.p.pay.length ? 420 : 340);
    }
  }
  payOut() {
    const a = this.p.pay; if (!a.length) return; this.play(a.length > 1 ? "coins" : "coin", { n: Math.max(...a.map(e => e.n)), pitch: .85 });
    for (const e of a) {
      const row = this.p.rows.find(r => r.id === e.seat), c = row.cards.find(c => INFO[c].pc);
      this.g[e.seat] -= e.n; this.setG(e.seat);
      this.fx("coins", 1.5, this.at("goldEl", e.seat), this.card(e.seat, c) || this.at("centre"), e.n);
      this.tag(e.seat, `−${e.n} gold`, "cost", 700);
    }
  }
  async stuckBeat() {
    for (const e of this.p.stuck) {
      this.say(this.w.stuck(e)); this.play("error"); this.mood(e.seat, "angry");
      this.tag(e.seat, e.cards.length ? "Can’t pay for a card" : "No card to play", "bad", 1100);
      if (e.cards.length) await this.toss(e.seat, e.cards, 420);
      await this.wait(this.p.stuck.length > 1 ? 260 : 380);
    }
  }
  // show these cards face up by a lord, then send them to that lord's discard pile
  async toss(seat, cards, hold) {
    const r = this.box(this.at("seatEl", seat)); if (!r) return this.wait(hold);
    const w = Math.max(46, Math.min(84, innerWidth * .17)), row = document.createElement("div"); row.className = "rv-hand"; row.style.setProperty("--card-w", w + "px");
    const cs = cards.map(c => this.face(c)).filter(Boolean); if (!cs.length) return this.wait(hold);
    cs.forEach(c => { c.style.width = w + "px"; row.append(c); }); this.layer.append(row);
    const W = cs.length * (w + 6), x = Math.max(6, Math.min(innerWidth - W - 6, r.left + r.width / 2 - W / 2)), y = Math.max(6, Math.min(innerHeight - w * 1.55 - 6, r.top + r.height / 2 - w * .76));
    row.style.left = x + "px"; row.style.top = y + "px";
    this.anim(row, [{ opacity: 0, transform: "translateY(12px) scale(.8)" }, { opacity: 1, transform: "none" }], 160);
    await this.wait(hold);
    const d = this.box(this.at("discEl", seat)); this.play("deal", { pitch: .8 });
    if (d) cs.forEach((c, i) => { const b = c.getBoundingClientRect(); this.anim(c, [{ transform: "none", opacity: 1 }, { transform: `translate(${d.left + d.width / 2 - b.left - b.width / 2}px,${d.top + d.height / 2 - b.top - b.height / 2}px) scale(${Math.max(.15, d.width / b.width)}) rotate(${i % 2 ? 8 : -8}deg)`, opacity: .6 }], 220, { easing: easeIn, fill: "forwards" }); });
    this.bg(this.wait(this.still ? 120 : 220).then(() => row.remove()));
    await this.wait(this.still ? 60 : 160);
  }

  async strikes() {
    const { groups, shields } = this.p;
    if (shields.length) {
      this.say(this.w.shields(shields, groups.length > 0));
      this.play("block", { pitch: 1.35 }); this.pulse("shield");
      for (const i of shields) {
        this.ward(i);
        const row = this.p.rows.find(r => r.id === i);
        row.cards.forEach((c, k) => { if (INFO[c].move === "Shield") { const el = this.els[i]?.[k]; el?.classList.add("rv-guard"); this.anim(el, [{ transform: "none" }, { transform: "translateY(-6px) scale(1.07)", offset: .5 }, { transform: "none" }], 300, { composite: "add" }); } });
      }
      await this.wait(groups.length ? 300 : 430);
    }
    // the last blow on you comes last, if the order leaves it open: the order of attackers is only for show
    const order = [...groups].sort((a, b) => this.toMe(a) - this.toMe(b));
    for (let k = 0; k < order.length; k++) {
      const left = this.limit - this.spent - this.after(), me = this.toMe(order[k]), weight = g => 1 + (this.toMe(g) ? .3 : 0) + (g.volleys.length - 1) * .35;
      const per = left * weight(order[k]) / sum(order.slice(k).map(weight));
      await this.attack(order[k], Math.max(300 + 60 * (order[k].volleys.length - 1), Math.min(me ? 820 : 700, per) + (order[k].volleys.length - 1) * 60));
    }
    for (const i of shields) this.unward(i);
    if (this.p.rows.length) for (const k in this.els) for (const el of this.els[k]) el?.classList.remove("rv-guard", "rv-lit");
  }
  toMe(g) { return g.targets.some(t => t.to === this.viewer && t.n) ? 1 : 0; }
  async attack(g, ms) {
    const start = this.spent, hits = g.targets.some(t => t.n), room = ms / g.volleys.length, me = this.toMe(g);
    this.say(this.w.strike(g), me ? "danger" : "strike"); this.mood(g.from, "angry"); if (g.volleys.some(v => v.shots.length)) this.pulse("strike");
    // what made it stronger
    const row = this.p.rows.find(r => r.id === g.from), std = row ? row.cards.filter(c => ET.BOOST[c] && INFO[c].move !== "Strike") : [];
    if (hits && std.length) { std.forEach((c, i) => this.card(g.from, c, i)?.classList.add("rv-lit")); this.tag(g.from, `Battle Standard: +${sum(std.map(c => ET.BOOST[c]))} damage`, "boost", Math.max(600, ms)); }
    for (const v of g.volleys) await this.volley(g, v, room);
    if (hits) this.mood(g.from, "smug"); else this.mood(g.from, "angry");
    await this.wait(ms - (this.spent - start));
    std.forEach((c, i) => this.card(g.from, c, i)?.classList.remove("rv-lit"));
  }
  async volley(g, v, room) {
    const el = this.card(g.from, v.card, v.nth), src = el || this.at("seatEl", g.from), begin = this.spent;
    if (v.fizzle) {
      this.tag(g.from, "Needs another Strike", "bad", 900); this.play("error", { pitch: .8 });
      this.anim(el, [{ transform: "none" }, { transform: "translateX(-5px)" }, { transform: "translateX(5px)" }, { transform: "translateX(-3px)" }, { transform: "none" }], 260, { composite: "add" });
      return this.wait(Math.min(room, 480));
    }
    if (ET.NO_DMG_ALONE[v.card] && v.shots.some(s => s.n >= ET.BOOST[v.card])) this.tag(g.from, `${v.card}: +${ET.BOOST[v.card]} damage`, "boost", Math.max(600, room));
    // the card lunges at the table's middle (or at its one target)
    const a = this.box(src), tgt = v.shots.map(s => this.box(this.at("seatEl", s.to))).filter(Boolean);
    let dx = 0, dy = -16;
    if (a && tgt.length) { const x = sum(tgt.map(r => r.left + r.width / 2)) / tgt.length - a.left - a.width / 2, y = sum(tgt.map(r => r.top + r.height / 2)) / tgt.length - a.top - a.height / 2, d = Math.hypot(x, y) || 1, L = Math.min(34, d * .4); dx = x / d * L; dy = y / d * L; }
    if (el) this.anim(el, [{ transform: "none" }, { transform: `translate(${-dx * .35}px,${-dy * .35}px) scale(.96)`, offset: .2 }, { transform: `translate(${dx}px,${dy}px) scale(1.14)`, offset: .5, easing: "ease-out" }, { transform: "none" }], Math.min(420, room), { composite: "add", zIndex: 5 });
    const shots = [...v.shots].sort((x, y) => (x.to === this.viewer) - (y.to === this.viewer)), gap = this.still ? 0 : Math.min(60, room * .3 / Math.max(1, shots.length));
    if (this.still) await this.wait(120);
    await Promise.all(shots.map(async (s, i) => {
      const mine = s.to === this.viewer; await this.wait(i * gap + (mine && i ? 40 : 0));
      const to = this.at("seatEl", s.to), row = this.p.rows.find(r => r.id === s.to), sh = s.n ? null : this.els[s.to]?.[row?.cards.findIndex(c => INFO[c].move === "Shield")];
      const quick = Math.min(2.4, Math.max(1, 640 / room));
      if (s.n) {
        const cut = to && this.fx("slash", quick, src || to, to, { n: s.n, pierce: s.pierce });
        typeof cut?.then === "function" ? await this.upTo(cut, 480 / quick) : await this.wait(this.still ? 0 : 200 / quick);
      } else {   // a blocked blow: a streak that dies on the shield, which is there just before it
        this.dart(src, sh || to, 250 / quick); await this.wait(this.still ? 0 : 120 / quick);
        this.fx("block", quick, sh || to); await this.wait(this.still ? 0 : 130 / quick);
      }
      await this.land(s, v, mine, to, g, Math.min(1, room / 420));
    }));
    await this.wait(room * .92 - (this.spent - begin));
  }
  dart(from, to, ms) {
    const a = this.box(from), b = this.box(to); if (this.still || !a || !b) return;
    const x = a.left + a.width / 2, y = a.top + a.height / 2, dx = b.left + b.width / 2 - x, dy = b.top + b.height / 2 - y, d = document.createElement("div"), turn = `rotate(${Math.atan2(dy, dx)}rad)`;
    d.className = "rv-dart"; d.style.left = x - 70 + "px"; d.style.top = y - 2 + "px"; this.layer.append(d);
    this.anim(d, [{ transform: `${turn} scaleX(.2)`, opacity: 0 }, { transform: `translate(${dx * .25}px,${dy * .25}px) ${turn} scaleX(.8)`, opacity: 1, offset: .4 }, { transform: `translate(${dx * .92}px,${dy * .92}px) ${turn}`, opacity: 1 }], ms, { easing: "cubic-bezier(.5,0,.9,.6)", fill: "forwards" });
    this.bg(this.wait(ms).finally(() => d.remove()));
  }
  async land(s, v, mine, to, g, hold) {   // hold: shorter pauses on the blow when many are striking
    if (!s.n) {
      this.play("block", { pitch: mine ? 1 : 1.15 }); this.mood(s.to, "smug"); this.tag(s.to, "Blocked", "block", 760);
      this.anim(this.wards[s.to], [{ filter: "brightness(1)" }, { filter: "brightness(2.4)", transform: "scale(1.03)", offset: .2 }, { filter: "brightness(1)" }], 300);
      if (mine) { this.buzz(12); await this.wait(70); }
      return;
    }
    const big = s.n > 1;
    this.h[s.to] -= s.n; this.setH(s.to); this.mood(s.to, "hurt");
    this.play(s.pierce ? "pierce" : "strike", { n: s.n, pitch: big ? .85 : 1 }); if (mine) this.play("hurt", { n: s.n });
    if (s.pierce) { this.unward(s.to, true); this.tag(s.to, "Can’t be blocked", "bad", 820); }
    const so = (g.dealt ||= {})[s.to] = (g.dealt[s.to] || 0) + s.n;   // two cards from one lord add up in one tag
    this.tag(s.to, `−${hearts(so)}`, so > 1 ? "hit rv-big" : "hit", mine ? 1050 : 850);
    this.fx("hearts", 1.2, this.at("heartsEl", s.to) || to, Math.min(s.n, 10));
    const k = (mine ? 7 : 4) + Math.min(6, s.n * 1.5);
    this.anim(to, [{ transform: "none" }, { transform: `translate(${-k}px,${k * .4}px)` }, { transform: `translate(${k * .8}px,${-k * .3}px)` }, { transform: `translate(${-k * .4}px,0)` }, { transform: "none" }], mine ? 330 : 240, { composite: "add", easing: "linear" });
    if (mine) { this.buzz(big ? 70 : 35); this.flash(big ? 1 : .7); }
    if (big || mine) await this.freeze((big ? 85 : 55) * hold);
    if (mine) await this.wait((big ? 130 : 80) * hold * hold);
  }
  flash(v) { if (this.still) { this.red.style.opacity = v * .6; this.bg(this.wait(400).then(() => { this.red.style.opacity = 0; })); return; } this.anim(this.red, [{ opacity: 0 }, { opacity: v, offset: .15 }, { opacity: 0 }], 520, { easing: "ease-out" }); }

  async goldBeat() {
    const a = this.p.gold, base = a.filter(x => x.base), bonus = a.filter(x => x.bonus.length);
    this.say(this.w.gold(), "gold"); this.pulse("gold");
    const played = seat => this.p.rows.find(r => r.id === seat)?.cards || [];
    const pour = (seat, cards, n, reason) => {   // cards: every card that pays, copies included
      cards.forEach((c, i) => {
        const el = this.card(seat, c, cards.slice(0, i).filter(x => x === c).length);
        this.fx("coins", 1.7, el || this.at("seatEl", seat), this.at("goldEl", seat), n / cards.length);
        this.anim(el, [{ transform: "none" }, { transform: "scale(1.08)", offset: .35 }, { transform: "none" }], 300, { composite: "add" });
      });
      this.tag(seat, `+${n} gold: ${reason}`, "gold rv-why", 1150);
      return this.wait(this.still ? 0 : 245).then(() => { this.g[seat] += n; this.setG(seat); });
    };
    if (base.length) {
      this.play("coins", { n: Math.max(...base.map(x => x.base)) });
      await Promise.all(base.map(x => {   // the plain 2 gold of a Gather; and if a card's own bonus didn't come, that is said too
        const none = uniq(x.cards.filter(c => partner(played(x.seat), c) === null));
        return pour(x.seat, x.cards, x.base, "Gather" + (none.length ? `. No bonus from ${list(none)}` : ""));
      }));
      await this.wait(bonus.length ? 110 : 240);
    }
    if (bonus.length) {
      const why = (c, seat) => { const by = partner(played(seat), c); return c + (by ? `, with ${by === c ? "another" : by}` : ""); };
      this.play("coins", { n: Math.max(...bonus.map(x => sum(x.bonus.map(b => b.n)))), pitch: 1.12 });
      await Promise.all(bonus.map(async x => { const names = uniq(x.bonus.map(b => b.card)); for (let i = 0; i < names.length; i++) { const same = x.bonus.filter(b => b.card === names[i]); if (i) await this.wait(30); await pour(x.seat, same.map(b => b.card), sum(same.map(b => b.n)), why(names[i], x.seat)); } }));
      await this.wait(260);
    }
  }
  async healBeat() {
    const a = this.p.heal, saved = a.some(x => x.saved);
    if (saved) await this.wait(120);   // long enough to see the empty heart
    this.say(this.w.heal(), "heal"); this.play("heal", { n: Math.max(...a.map(x => x.n)) }); if (saved) this.pulse("shield");
    for (const x of a) {
      const names = x.cards.map(c => c.card), row = this.p.rows.find(r => r.id === x.seat)?.cards || [];
      this.h[x.seat] += x.n; names.forEach((c, i) => this.card(x.seat, c, names.slice(0, i).filter(y => y === c).length)?.classList.add("rv-lit"));
      this.fx("heal", 1.3, this.at("heartsEl", x.seat) || this.at("seatEl", x.seat), x.n);
      if (x.saved || !x.deadly) this.setH(x.seat);
      this.tag(x.seat, `+${hearts(x.n)}: ${list(uniq(names).map(c => { const by = partner(row, c); return c + (by ? `, with ${by === c ? "another" : by}` : ""); }))}`, "heal", 1100);
      if (x.saved) { this.tag(x.seat, "Saved!", "heal rv-big", 1250); this.mood(x.seat, "smug"); this.anim(this.at("seatEl", x.seat), [{ filter: "brightness(1)" }, { filter: "brightness(1.7)", offset: .3 }, { filter: "brightness(1)" }], 520); if (x.seat === this.viewer) this.buzz(40); }
      else if (x.deadly) this.tag(x.seat, "Not enough", "bad", 1100);
      else this.mood(x.seat, "calm");
    }
    await this.wait(saved ? 720 : 470);
    for (const x of a) for (const el of this.els[x.seat] || []) el?.classList.remove("rv-lit");
  }
  async discardBeat() {
    this.say(this.w.discard());
    const by = {}; for (const e of this.p.discard) (by[e.seat] ||= []).push(e.card);
    await Promise.all(Object.keys(by).map(i => this.toss(+i, by[i], +i === this.viewer ? 280 : 230)));
  }
  async outBeat() {
    const a = [...this.p.out].sort((x, y) => (x === this.viewer) - (y === this.viewer));
    this.say(this.w.out(a), "out");
    await Promise.all(a.map(async (i, k) => {
      await this.wait(k * 110); const mine = i === this.viewer, el = this.at("seatEl", i);
      const drop = this.fx("knockout", 1.6, el); if (typeof drop?.then === "function") await this.upTo(drop, 520);
      this.fall(i); this.play("knockout"); this.pulse("strike");
      if (mine) { this.buzz(160); this.flash(1); }
      await this.freeze(80);
    }));
    await this.wait(a.includes(this.viewer) ? 520 : 330);
  }
  fall(i) { if (this.fallen.has(i)) return; this.h[i] = 0; this.setH(i); this.mood(i, "out"); this.fallen.add(i); this.st("knockout", i); }
  async burnBeat() {
    // Thrones that didn't win say how close they came
    if (!this.p.win) for (const t of this.p.thrones) {
      const x = goal(this.p, t.seat, t.card); if (!x || this.p.out.includes(t.seat)) continue;
      this.tag(t.seat, t.card === "The Chest Throne" ? `${x.n} of ${x.need} gold` : t.card === "The Castle Throne" ? (x.n > 0 ? `${x.n} of ${x.need} hearts ahead` : "Not ahead in hearts") : `${x.n} of ${x.need} damage`, "note", 900);
    }
    const a = this.p.remove; if (!a.length) return this.p.thrones.length && !this.p.win ? this.wait(520) : undefined;
    this.say(this.w.remove()); this.play("burn");
    const seen = {}, gone = this.box(this.at("goneEl"));
    for (const e of a) {
      const k = e.seat + e.card, el = this.card(e.seat, e.card, seen[k] = (seen[k] ?? -1) + 1), b = this.box(el); if (!el) continue;
      this.burnt.add(el);
      const x = gone && b ? (gone.left + gone.width / 2 - b.left - b.width / 2) * .3 : 0, y = gone && b ? (gone.top + gone.height / 2 - b.top - b.height / 2) * .3 : -24, d = Math.max(1, Math.hypot(x, y) / 46);
      this.anim(el, [{ transform: "none" }, { transform: `translate(${x / d}px,${y / d}px)` }], 450, { fill: "forwards", easing: "ease-in", composite: "add" });
      const done = this.fx("burn", 1.55, el); if (typeof done?.then !== "function") this.anim(el, [{ opacity: 1 }, { opacity: 0 }], 450, { fill: "forwards" });
    }
    await this.wait(470);
    for (const el of this.burnt) el.style.visibility = "hidden";
    if (gone) this.fx("spark", 1, this.at("goneEl"), "#ff9a3c");
  }
  async winBeat() {
    const p = this.p, w = p.win;
    // everyone who holds the win with a Throne; and anyone who met a goal but had less gold
    const met = p.thrones.filter(t => goal(p, t.seat, t.card)?.met), show = w.card ? met.filter(t => w.seats.includes(t.seat)) : [];
    if (!show.length) { this.dim(.7, .6, 300); this.say(this.w.win(), "throne"); this.play("throne"); this.pulse("throne"); for (const i of w.seats) this.st("setMood", i, "smug"); return this.wait(900); }
    this.dim(.9, 1, 350); this.play("throne"); this.pulse("throne"); this.say(this.w.reach(show[0].seat, show[0].card), "throne");
    const row = document.createElement("div"); row.className = "rv-thrones"; this.layer.append(row);
    const wide = Math.min(innerWidth * (show.length > 1 ? .38 : .5), innerHeight * .3, 230);
    const counts = show.map(t => {
      const own = this.card(t.seat, t.card), x = goal(p, t.seat, t.card), d = document.createElement("div"); d.className = "rv-rise"; d.style.setProperty("--card-w", wide + "px");
      const c = this.face(t.card) || own?.cloneNode(true); if (c) { c.style.width = wide + "px"; const h = document.createElement("div"); h.className = `rv-halo rv-f-${INFO[t.card].fac}`; h.append(c); d.append(h); }
      const n = document.createElement("div"); n.className = "rv-count"; const b = document.createElement("b");
      const unit = document.createElement("span"), show = k => { b.textContent = k; unit.textContent = t.card === "The Chest Throne" ? " gold" : t.card === "The Castle Throne" ? ` more heart${k === 1 ? "" : "s"} than anyone` : ` damage to ${this.w.who(x.to)}`; };
      show(this.still ? x.n : 0); n.append(b, unit); d.append(n);
      if (show.length > 1) { const o = document.createElement("div"); o.className = "rv-owner"; o.textContent = this.w.Who(t.seat); d.append(o); }
      row.append(d);
      const from = this.box(own), to = this.box(c);
      if (from && to) { own.style.visibility = "hidden"; this.burnt.add(own); }
      if (from && to) this.anim(d, [{ transform: `translate(${from.left + from.width / 2 - to.left - to.width / 2}px,${from.top + from.height / 2 - to.top - to.height / 2}px) scale(${from.width / to.width})` }, { transform: "none" }], 480);
      this.anim(n, [{ opacity: 0 }, { opacity: 0, offset: .7 }, { opacity: 1 }], 520);
      for (const i of w.seats) this.st("setMood", i, "smug");
      return { show, n, x };
    });
    await this.wait(this.still ? 200 : 500);
    // count the goal out, one at a time while it's small
    const top = Math.max(...counts.map(c => c.x.n)), steps = Math.min(top, 17), each = Math.min(220, 720 / Math.max(1, steps));
    if (!this.still) for (let k = 1; k <= steps; k++) {
      for (const c of counts) c.show(Math.min(c.x.n, Math.round(top * k / steps)));
      this.play(show[0].card === "The Chest Throne" ? "coin" : show[0].card === "The Castle Throne" ? "heal" : "strike", { pitch: .9 + k / steps * .5, n: 1 });
      await this.wait(each);
    }
    for (const c of counts) { c.show(c.x.n); c.n.classList.add("rv-met"); this.anim(c.n, [{ transform: "none" }, { transform: "scale(1.25)", offset: .3 }, { transform: "none" }], 380); }
    this.pulse("throne"); this.fx("spark", 1, row.querySelector(".rv-halo"), "#f0d68a"); if (w.seats.includes(this.viewer)) this.buzz(60);
    const beaten = met.filter(t => !w.seats.includes(t.seat));
    await this.wait(800);
    if (w.tie) { this.say(this.w.win(), "throne"); await this.wait(700); }
    else if (beaten.length) { this.say(`${this.w.Who(beaten[0].seat)} also met a goal, but ${this.w.who(w.seats[0])} had more gold.`, "throne"); await this.wait(1000); }
    this.anim(row, [{ opacity: 1 }, { opacity: 0 }], 240, { fill: "forwards" }); await this.wait(240); row.remove();
  }

  // ---------- the end state, always the same ----------
  async settle() {
    if (this.session?.dead) return;
    const p = this.p;
    if (this.skipped) {
      this.stop = null; this.call(this.app?.fx, "clear");
      for (const c of Object.values(this.cols)) c.remove(); for (const d of Object.values(this.wards)) d.remove(); this.cols = {}; this.wards = {};
      this.layer.querySelectorAll(".rv-hand,.rv-thrones,.rv-ward").forEach(e => e.remove()); this.veil.style.opacity = this.vig.style.opacity = 0;
      for (const r of p.rows) (this.els[r.id] || []).forEach((el, i) => { if (el && !this.faceUp.has(el)) { this.faceUp.add(el); this.call(this.app?.parts?.cards, "flip", el, r.cards[i], 1); } });
    }
    for (const r of p.rows) {
      if (r.out) this.fall(r.id);
      this.h[r.id] = r.h1; this.g[r.id] = r.g1; this.st("setHearts", r.id, r.h1); this.st("setGold", r.id, r.g1);
      if (!r.out) this.st("setMood", r.id, p.win?.seats.includes(r.id) ? "smug" : r.h1 <= 1 ? "hurt" : "calm");
    }
    try {
      if (this.skipped) { this.say(this.w.result()); if (p.out.length) this.play("knockout"); await this.wait(420); }   // a glance at what was played; another tap cuts it short
      this.dim(0, 0, 300);
      for (const el of this.burnt) el.style.visibility = "hidden";
      for (const k in this.els) for (const el of this.els[k]) el?.classList.remove("rv-throne", "rv-lit", "rv-guard");
    } catch (e) { if (e !== STOP) console.error("reveal", e); }
    const swept = this.st("clearPlays");
    try { await this.upTo(swept, 750); } catch (e) { if (e !== STOP) console.error("reveal", e); }
  }
}

function link() {
  if (document.querySelector("link[data-reveal]")) return;
  const l = document.createElement("link"); l.rel = "stylesheet"; l.dataset.reveal = ""; l.href = new URL("../css/reveal.css", import.meta.url).href; document.head.append(l);
}

export async function playReveal(ctx) {
  active?.halt("dead"); active?.close();
  let run; try { run = new Run(ctx); } catch (e) { console.error("reveal", e); return; }
  active = run;
  try {
    run.open();
    try { await run.all(); } catch (e) { if (e !== STOP) console.error("reveal", e); run.skipped = run.stop !== "dead"; }
    await run.settle();
  } catch (e) { if (e !== STOP) console.error("reveal", e); } finally { run.ended = true; run.close(); if (active === run) active = null; }
}

// The table of the new versions: the classic game's board (js/places.js says where things go, css/battle.css how they look), played by v2/js/table.js.
// What the new versions add to it: what a choice adds or takes shown beside the real numbers, the redrawn lords and their moods, cards that act on each other
// (clash.js), decks that hover with "Don't buy" right beside them. Each version (tables/*.js) is this board with touches of its own.
import { el, esc, clamp, uniq, heartsHtml, goldHtml, stall, stallFit, stock, settled } from "./table.js";
import { cardEl, backEl, emblem, flip, setCard, setCount, cardText, thoughts, statIcon, moveIcon, facIcon, FAN, RATIO } from "./cards.js";
import { Clash } from "./clash.js";
import { describe } from "../../js/battle.js";
import { places } from "../../js/places.js";
import ET from "../../js/engine.js";

const { INFO, FACTIONS } = ET, COMP = { locked: "B", reveal: "B", buy: "C", bought: "C", over: "D" };
const svg = d => `<svg class="ico" viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true">${d}</svg>`;
const ICON = {
  hand: svg(`<g stroke="#14100d" stroke-width="1"><rect x="7.5" y="4" width="9" height="14" rx="1.3" transform="rotate(-20 12 22)" fill-opacity=".6"/><rect x="7.5" y="4" width="9" height="14" rx="1.3" transform="rotate(20 12 22)" fill-opacity=".6"/><rect x="7.5" y="3.5" width="9" height="14.5" rx="1.3"/></g>`),
  deck: svg(`<path d="M7 3h11v14.5H7z"/><path d="M4.500 7v14H16" fill="none" stroke="currentColor" stroke-width="2" stroke-opacity=".6"/>`),
  menu: svg(`<path d="M4 6h16v2.400H4zM4 10.800h16v2.400H4zM4 15.600h16V18H4z"/>`),
  log: svg(`<path d="M6 3h11a3 3 0 0 1 3 3v1.500h-3.500V18a3 3 0 0 1-3 3H6.500a3 3 0 0 1-3-3v-1.500H5.800z"/><path d="M8.300 7.500h5.600M8.300 10.700h5.600M8.300 13.900h5.600" stroke="#14100d" stroke-width="1.300" fill="none"/>`),
  flame: svg(`<path d="M12.500 1.500c.6 3.700 5.900 6.300 5.900 12.200a6.400 6.400 0 0 1-12.800 0c0-2.700 1.300-4.500 2.600-6 .2 1.700.8 2.700 1.700 3.200-.3-3.600.6-7 2.600-9.400z"/>`),
  lock: svg(`<path d="M6 10.500h12a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-8.500a1 1 0 0 1 1-1z"/><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500" fill="none" stroke="currentColor" stroke-width="2.200"/>`),
  dots: svg(`<circle cx="5.500" cy="12" r="2.200"/><circle cx="12" cy="12" r="2.200"/><circle cx="18.500" cy="12" r="2.200"/>`),
};
const many = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const rect = e => { const r = e?.getBoundingClientRect?.(); return r && r.width > 1 ? r : null; };
const line = (title, text = "") => `${title ? `<h2>${esc(title)}</h2>` : ""}${text ? `<p>${esc(text)}</p>` : ""}`;

export class Board {
  constructor(t, root) { this.t = t; this.root = root; this.seats = {}; this.held = []; this.crop = "face"; this.kind = ""; this.clash = new Clash(this, this.art?.()); }
  // ---------- drawing ----------
  build() {
    const t = this.t; if (this.hand) FAN.release(this.hand); this.el?.remove(); this.seats = {}; this.held = []; this.hang = null; this.stay = ""; this.names_ = {};
    const c = this.el = el(`<div class="bt bd ${this.kind} now" data-phase="${t.phase}"><div class="bt-table" aria-hidden="true"></div><div class="bd-under" aria-hidden="true"></div><h1 class="bt-round"></h1>
      <button class="bt-tool bt-menu" type="button" aria-label="Menu" data-noskip>${ICON.menu}</button><button class="bt-tool bt-logb" type="button" aria-label="What happened each round" data-noskip>${ICON.log}</button>
      <div class="bt-seats"></div><div class="bt-mid" role="group" aria-label="Faction decks"></div><div class="bt-spots"></div><div class="bd-shop" role="group" aria-label="Buy a card" hidden></div>
      <div class="bt-say"><div class="bt-say-in"></div></div><div class="hand" role="group" aria-label="Your hand"></div><div class="bt-act" data-noskip></div><div class="bt-fly" aria-hidden="true"></div><div class="bt-safe" aria-hidden="true"></div></div>`), q = s => c.querySelector(s);
    this.hand = q(".hand"); this.act = q(".bt-act"); this.shop = q(".bd-shop"); this.mid = q(".bt-mid"); this.sayEl = q(".bt-say"); this.sayIn = q(".bt-say-in"); this.fly = q(".bt-fly"); this.under = q(".bd-under");
    q(".bt-menu").onclick = () => t.menu(); q(".bt-logb").onclick = () => t.log();
    this.decks = {}; for (const f of FACTIONS) { const b = this.decks[f] = el(`<button type="button" class="bt-deck"></button>`), pile = backEl(f, { count: 13 }); pile.setAttribute("aria-hidden", "true"); b.append(pile, el(`<span class="bt-n"></span>`)); b.onclick = () => this.about(f); this.mid.append(b); }
    this.gone_ = el(`<button type="button" class="bt-gone"><span class="bt-gone-pile"></span><span class="bt-n"></span></button>`); this.gone_.onclick = () => t.goneSheet(); this.mid.append(this.gone_);
    for (const i of [...t.rivals(), ...(t.seat >= 0 ? [t.seat] : [])]) this.seat(i);
    this.root.prepend(c); this.dress?.(); this.sync(); this.layout();
  }
  seat(i) {
    const t = this.t, m = t.meta(i), me = i === t.seat, name = t.name(i), e = el(`<div class="bt-seat${me ? " me" : ""}${name.length > 14 ? " long" : ""}" data-seat="${i}"${m.faction ? ` data-fac="${m.faction}"` : ""}><button type="button" class="bt-open"></button><div class="bt-face" style="--back:${t.back(i)}" aria-hidden="true"><div class="bd-pic"></div></div><i class="bt-badge" aria-hidden="true"></i><div class="bt-name">${esc(name)}</div>
      <div class="hearts" aria-hidden="true"></div><div class="gold" aria-hidden="true"></div><div class="bt-counts" aria-hidden="true"></div><button type="button" class="bt-disc"></button></div>`), q = s => e.querySelector(s);
    const spot = el(`<div class="bt-spot${me ? " me" : ""}"><div class="bt-names"></div></div>`); this.el.querySelector(".bt-seats").append(e); this.el.querySelector(".bt-spots").append(spot);
    const s = this.seats[i] = { i, me, el: e, face: q(".bt-face"), pic: q(".bd-pic"), hearts: q(".hearts"), gold: q(".gold"), badge: q(".bt-badge"), spot, names: spot.firstElementChild, played: [], h: 0, g: 0 };
    q(".bt-open").onclick = q(".bt-disc").onclick = () => { if (!["reveal", "over"].includes(t.phase)) t.lord(i); }; this.mood(i, t.g.players[i].alive ? "calm" : "out"); return s;
  }
  mood(i, m) { const s = this.seats[i]; if (!s || s.mood === m) return; s.mood = m; s.pic.innerHTML = this.t.face(i, m, s.me ? "face" : this.crop); }
  sync() {
    const g = this.t.g; for (const p of g.players) { const s = this.seats[p.id]; if (!s) continue; s.el.classList.toggle("out", !p.alive); this.setHearts(p.id, p.h, 0); this.setGold(p.id, p.g, 0); this.counts(p.id, p.hand.length - (s.me && this.t.phase === "locked" ? s.played.length : 0), p.deck.length, p.disc); }
    for (const f of FACTIONS) this.count(f, g.decks[f].length); const top = g.gone.at(-1) || "", pile = this.gone_.firstElementChild; this.gone_.lastElementChild.innerHTML = `${ICON.flame}${g.gone.length}`; this.gone_.setAttribute("aria-label", `${many(g.gone.length, "card")} removed from the game`);
    if (pile.dataset.top !== top) { pile.dataset.top = top; pile.replaceChildren(...(top ? [cardEl(top)] : [])); pile.firstChild?.setAttribute("aria-hidden", "true"); }
    this.el.querySelector(".bt-round").innerHTML = `<span>Round</span> <span>${+g.round}</span>`;
  }
  count(f, n) { const b = this.decks[f]; setCount(b.firstElementChild, n); b.lastElementChild.textContent = n; b.classList.toggle("spent", !n); b.setAttribute("aria-label", `${f} deck, ${many(n, "card")} left`); }
  counts(i, hand, deck, disc) {
    const s = this.seats[i], q = x => s.el.querySelector(x), d = q(".bt-disc"), top = disc.at(-1) || ""; s.inHand = hand; s.inDeck = deck; q(".bt-counts").innerHTML = `<span class="c-hand">${ICON.hand}<b>${hand}</b></span><span class="c-deck">${ICON.deck}<b>${deck}</b></span>`;
    if (d.dataset.top !== top || !d.firstChild) { d.dataset.top = top; d.replaceChildren(top ? cardEl(top) : el(`<span class="bt-nocard"></span>`), el("<b></b>")); d.firstChild.setAttribute("aria-hidden", "true"); } d.lastChild.textContent = disc.length;
    d.setAttribute("aria-label", `${s.me ? "Your" : this.t.name(i) + "’s"} discard pile, ${many(disc.length, "card")}`); this.label(i);
  }
  label(i) { const s = this.seats[i]; if (s) s.el.querySelector(".bt-open").setAttribute("aria-label", `${s.me ? "You" : this.t.name(i)}: ${many(s.h, "heart")}, ${s.g} gold, ${s.inHand || 0} in hand, ${s.inDeck || 0} in deck. See more`); }
  // ---------- hearts and gold ----------
  drawHearts(s, n) { s.hearts.innerHTML = heartsHtml(n); s.hearts.dataset.n = n; }
  drawGold(s, n) { s.gold.innerHTML = goldHtml(n); }
  setHearts(i, n, by) { const s = this.seats[i]; if (!s) return; s.h = n; this.tally(s, "hearts", n, by); s.el.classList.toggle("low", n === 1); this.label(i); }
  setGold(i, n, by) { const s = this.seats[i]; if (!s) return; s.g = n; this.tally(s, "gold", n, by); s.el.classList.toggle("rich", n >= ET.COIN_GOAL - 3); this.label(i); }
  // a change is never just there: "+2" or "−1" comes up beside the number, then runs out into it, one by one. More that comes meanwhile is added to it
  tally(s, kind, n, by) {
    const c = (s.tally ||= {})[kind] ||= { shown: n }, draw = v => { c.shown = v; this[kind === "gold" ? "drawGold" : "drawHearts"](s, v); }, t = this.t; c.goal = n;
    if (!by || t.still || t.skipping) { c.run = null; c.chip?.remove(); c.chip = null; draw(n); if (by) { const d = c.chip = this.chip(s[kind], by); setTimeout(() => d.remove(), 1000); } return; }
    c.owed = (c.run ? c.owed : 0) + by; if (c.run) return void this.chipText(c.chip, c.owed); const run = c.run = {}, mine = () => c.run === run && !t.dead; c.chip?.remove(); const chip = c.chip = this.chip(s[kind], by);
    (async () => {
      await t.sleep(320); while (mine() && c.shown !== c.goal) {
        const gap = c.goal - c.shown, step = Math.sign(gap) * Math.ceil(Math.abs(gap) / 9), ms = clamp(480 / Math.abs(gap), 70, 190), last = kind === "hearts" && s.hearts.children.length > 1 && s.hearts.lastElementChild;
        if (step < 0 && last && last.localName !== "b") await t.anim(last, [{ transform: "none", opacity: 1 }, { transform: "scale(1.25)", opacity: 1, offset: .3 }, { transform: "scale(0)", opacity: 0 }], ms); if (!mine()) return;
        draw(c.shown + step); c.owed -= step; if (c.owed * step > 0) this.chipText(chip, c.owed); else chip.classList.add("done");
        const b = s[kind].querySelector("b") || step > 0 && s[kind].lastElementChild; if (b) t.anim(b, b.localName === "b" ? [{ transform: `translateY(${step > 0 ? 55 : -55}%)`, opacity: .1 }, { transform: "none", opacity: 1 }] : [{ transform: "scale(0)" }, { transform: "scale(1.3)", offset: .6 }, { transform: "none" }], Math.max(ms, 130)); await t.sleep(ms);
      }
      if (mine()) { c.run = null; c.chip = null; chip.classList.add("done"); setTimeout(() => chip.remove(), 300); }
    })();
  }
  chipText(chip, n) { chip.textContent = `${n > 0 ? "+" : "−"}${Math.abs(n)}`; chip.classList.toggle("up", n > 0); chip.classList.toggle("down", n < 0); }
  // always on its own lord's plate: under the hearts where there's no room beside them
  chip(e, n) { const d = el(`<i class="bd-by" aria-hidden="true"></i>`), a = rect(e), o = this.el.getBoundingClientRect(); this.chipText(d, n); this.el.append(d); if (a) { const end = Math.max(...[...e.children].map(c => c.getBoundingClientRect().right), a.left); const q = rect(e.closest(".bt-seat")), most = q.right - o.left - d.offsetWidth - 3, x = end - o.left + 5; d.style.left = Math.min(x, most) + "px"; d.style.top = a.top - o.top + a.height / 2 + (x > most + 6 && e === this.seats[e.closest(".bt-seat").dataset.seat].hearts ? 20 : 0) + "px"; } return d; }
  status(i, v) { const s = this.seats[i]; if (!s || s.me) return; const k = !v ? "" : v === "ready" ? "lock" : v === "thinking" ? "dots" : "text"; s.badge.dataset.kind = k; if (k === "text") s.badge.textContent = v; else s.badge.innerHTML = ICON[k] || ""; }

  // ---------- where everything goes: js/places.js ----------
  layout(smooth) {
    const c = this.el, t = this.t; if (!c) return; const W = c.clientWidth, H = c.clientHeight; if (!W || !H) return; if (!smooth) c.classList.add("now");
    const p = t.phase, comp = COMP[p] || "A", cs = getComputedStyle(c.querySelector(".bt-safe")), watching = p === "watch" || !!t.watching && p === "reveal", noHand = !t.here && p !== "reveal" || watching || comp === "B" || comp === "D", rv = t.rivals();
    const L = this.L = places({ W, H, st: parseFloat(cs.paddingTop) || 0, sb: parseFloat(cs.paddingBottom) || 0, rv, seat: t.seat, comp, watching, noHand, plays: t.seat >= 0 && !watching, bare: true }), put = (e, r) => { for (const [k, v] of [["left", r.x], ["top", r.y], ["width", r.w], ["height", r.h]]) e.style[k] = Math.round(v) + "px"; };
    Object.assign(c.dataset, { shape: L.shape, comp, n: rv.length, brief: L.brief ? 1 : "" });
    for (const k in this.seats) { const s = this.seats[k]; s.el.dataset.kind = L.seat[k].kind; put(s.el, L.seat[k]); put(s.spot, L.spot[k]); s.spot.dataset.cell = L.spot[k].cell || ""; this.arrange(k); }
    const off = !!L.decks.off || comp === "C", snap = smooth && this.mid.classList.contains("away"); this.mid.classList.toggle("snap", !!snap); this.mid.classList.toggle("away", off); this.mid.inert = off; this.mid.dataset.row = L.decks.row ? 1 : "";
    [...FACTIONS.map(f => this.decks[f]), this.gone_].forEach((e, i) => { const r = L.decks.at[i]; e.style.setProperty("--card-w", r.cw.toFixed(1) + "px"); put(e, r); });
    if (L.shop && !this.shop.hidden) { put(this.shop, L.shop); const f = stallFit(L.shop.w, L.shop.h - 10, L.shape === "wide" || W >= 640 ? 150 : 112); this.shop.style.setProperty("--card-w", f.w + "px"); this.shop.classList.toggle("beside", f.beside); }
    if (noHand && L.hand.h < 120) L.hand.h = 120; put(this.hand, L.hand); this.hand.classList.toggle("tuck", noHand); this.hand.inert = noHand; put(this.sayEl, L.say); this.fitSay(); put(this.act, L.act); put(c.querySelector(".bt-table"), L.table); if (!noHand) this.fan();
    this.size?.(L); this.hang?.(); if (!smooth) { void c.offsetWidth; requestAnimationFrame(() => c.classList.remove("now")); }
  }
  phase(p, was) {
    const t = this.t; this.el.dataset.phase = p; if (p === "reveal") { this.preview(null); this.pre = null; }
    const own = p === "locked" ? this.held.filter((c, i) => t.sel.has(i)).map(c => [c.name, rect(c.el.querySelector(".card-obj"))]) : null;
    if (!["locked", "reveal", "over"].includes(p)) this.sweep(); this.shop.hidden = p !== "buy" && p !== "bought"; if (p === "buy") { this.shop.replaceChildren(...stall(t, this.price)); this.shop.scrollTop = 0; }
    this.actions(); this.words(); this.layout(true);
    if (p === "buy") this.shop.querySelectorAll("button").forEach((e, k) => t.anim(e, [{ transform: "translateY(-26px) scale(.9)", opacity: 0 }, { transform: "none", opacity: 1 }], 340, { delay: k * 50, fill: "backwards" }));
    if (own) { const s = this.seats[t.seat], mine = new Set(t.sel); this.put(s, own.map(x => cardEl(x[0]))); this.held = this.held.filter((c, i) => !mine.has(i)); this.fan(); own.forEach((x, k) => x[1] && t.from(s.played[k], x[1], 330)); this.counts(t.seat, this.held.length, s.inDeck, t.me().disc); }
    if (p === "reveal") return t.sleep(was === "locked" || t.still ? 60 : 340);
  }
  sweep() { for (const i in this.seats) this.put(this.seats[i], []); }

  // ---------- words, and the main button ----------
  say(html, tone = "", passing) { const n = this.said = (this.said || 0) + 1; if (passing) this.t.later(passing, () => { if (this.said === n) this.say(...(this.stay || [""])); }); else this.stay = [html, tone]; this.sayEl.dataset.tone = tone; this.sayEl.classList.toggle("none", !html); if (this.sayIn.innerHTML === html) return; this.sayIn.innerHTML = html; this.fitSay(); }
  fitSay() { const e = this.sayEl; delete e.dataset.fit; if (!this.L) return; const room = this.L.say.h - (this.L.shape === "tall" ? 0 : 20); for (const f of [1, 2, 3]) { if (this.sayIn.offsetHeight <= room) return; e.dataset.fit = f; } }
  // while choosing: what a play does, as the classic's tokens, and in words only what the numbers can't show
  words(d = this.pre) {
    const t = this.t, p = t.phase, g = t.g; if (p === "watch") return this.say(t.here ? "" : line(t.seat >= 0 ? "You’re out" : "The game goes on")); if (p === "discard") return this.say(line(t.need > 1 ? `Choose ${t.need} cards to discard` : "Choose a card to discard"), "ask"); if (p !== "choose") return this.say("");
    if (t.stuck) return this.say(line("Nothing you can play"), "bad"); if (!d) return this.say(line("Choose a card", g.round < 3 ? "Cards of the same faction can be played together." : ""));
    const me = t.me(), x = describe(d.cards, me, ET.rivalsOf(g, me), t.hand.length - d.cards.length), chip = (icon, text, cls) => `<span class="chip ${cls}">${icon}${text}</span>`;
    this.say(`<div class="chips">${x.cost ? chip(statIcon("gold"), `Cost ${x.cost}`, "c-cost") : ""}${x.strikes ? chip(moveIcon("Strike"), x.total ? `${x.total} damage` : "No damage", x.total ? "c-strike" : "c-none") : ""}${x.shield ? chip(moveIcon("Shield"), "Blocks", "c-shield") : ""}${x.gold ? chip(statIcon("gold"), `+${x.gold}`, "c-gold") : ""}${x.heal ? chip(statIcon("heart"), `+${x.heal}`, "c-heal") : ""}</div>
      ${x.throne.length || x.bad.length || x.after.length ? `<p>${[...x.throne.map(w => `<strong>${esc(w)}</strong>`), ...x.bad.map(w => `<u>${esc(w)}</u>`), ...x.after.map(esc)].join(" ")}</p>` : ""}`, "play");
  }
  about(f) { const n = this.t.left(f); this.t.sfx("tap"); this.say(line(`${f} deck`, n ? `${many(n, "card")} left. After each round you may buy the top one for 2 gold.` : "This deck is empty."), "", 3400); }
  playLabel(text) { return esc(text); }
  actions() {
    const t = this.t, a = this.act, p = t.phase, n = t.need, one = t.sel.size > 1 ? `Play ${t.sel.size} cards` : "Play"; let h = "";
    if (p === "choose") h = t.stuck ? `<button type="button" class="btn danger" data-act="play">${t.hand.length ? "Discard hand" : "Sit out"}</button>` : `<button type="button" class="btn primary" data-act="play"${t.sel.size ? "" : " disabled"}>${this.playLabel(one)}</button>`;
    if (p === "discard") h = `<button type="button" class="btn bt-back" data-act="back">Back</button><button type="button" class="btn primary" data-act="play"${t.picks.length < n ? " disabled" : ""}>Discard</button>`;
    if (p === "watch" || p === "reveal" && t.watching) h = `<button type="button" class="btn" data-act="leave">Leave</button>`;
    if (a.dataset.h === h) return; const had = a.contains(document.activeElement), on = (k, f) => { const b = a.querySelector(`[data-act=${k}]`); if (b) b.onclick = f; return b; }; a.dataset.h = h; a.innerHTML = h; const play = on("play", () => t.go()), back = on("back", () => t.back_()); on("leave", () => t.app.quit()); if (had) (play && !play.disabled ? play : back)?.focus({ preventScroll: true });
  }

  // ---------- your hand ----------
  fan() { const t = this.t; FAN.layout(this.hand, this.held.map(c => c.el), { selected: new Set(t.phase === "discard" ? t.picks : t.phase === "choose" ? t.sel : []) }); }
  cards(why) {
    const t = this.t, pick = t.phase === "choose", disc = t.phase === "discard"; if (why === "lock") return;   // phase("locked") puts them on the table
    if (why === "new") { const old = this.held.slice(); this.held = t.hand.map(name => { const k = old.findIndex(c => c.name === name); if (k >= 0) return old.splice(k, 1)[0]; const e = cardEl(name, { button: true }), c = { name, el: e }; e.classList.add("can-inspect"); e.onclick = () => t.tap(this.held.indexOf(c)); return c; }); }
    const d = this.pre = pick || disc ? t.preview() : null, fac = pick && t.sel.size ? INFO[t.hand[[...t.sel][0]]].fac : null; if (!this.hand.inert) this.fan();
    this.held.forEach((c, i) => { const on = t.sel.has(i), L = c.el.classList, th = on && INFO[c.name].throne; setCard(c.el, { selected: disc ? t.picks.includes(i) : pick && on }); L.toggle("cant", pick && !t.can(i)); L.toggle("apart", !!fac && INFO[c.name].fac !== fac); L.toggle("chosen", disc && on); L.toggle("wins", !!th && d?.win === "yes"); c.el.tabIndex = pick || disc ? 0 : -1; });
    this.preview(d); this.words(d); this.actions();
  }
  // what the choice does, on the numbers themselves
  preview(d) {
    const t = this.t, mine = this.seats[t.seat], me = t.me(); for (const e of this.el.querySelectorAll(".bd-pre")) e.remove(); mine?.el.classList.toggle("pre", !!d); if (!d || !mine || !me) return;
    this.previewMine(mine, me, d); if (d.shield) mine.face.append(el(`<i class="bd-pre bd-guard">${this.guard || emblem("move-shield")}</i>`));
    if (d.hit) for (const i of t.rivals()) if (t.g.players[i].alive) this.seats[i].face.append(this.hitMark(d, i));
  }
  previewMine(mine, me, d) { for (const [e, was, now] of [[mine.hearts, me.h, d.hearts], [mine.gold, me.g, d.gold]]) if (was !== now) e.append(el(`<i class="bd-pre bd-to ${now > was ? "up" : "down"}">${now > was ? "+" : "−"}${Math.abs(now - was)}</i>`)); }
  hitMark(d) { return el(`<i class="bd-pre bd-hit${d.sure >= d.hit ? " sure" : ""}"><b>−${d.hit}</b>${statIcon("heart")}</i>`); }
  refuse(i, text) {
    const t = this.t, c = this.held[i]; if (text) this.say(line("", text), "bad", 2600); if (!c) return; t.anim(c.el, [0, -7, 7, -4, 4, 0].map(x => ({ transform: `translateX(${x}px)` })), 300); t.anim(this.seats[t.seat]?.gold, [{ transform: "scale(1)" }, { transform: "scale(1.3)" }, { transform: "scale(1)" }], 420);
  }

  // ---------- cards on the table ----------
  put(s, cards) { for (const c of s.played) if (!cards.includes(c)) c.remove(); s.played = cards; s.names.textContent = ""; for (const c of cards) if (c.parentNode !== s.spot) { c.classList.add("bt-laid"); s.spot.append(c); } this.arrange(s.i); this.title(s); }
  // as large as they go: side by side, or stepped down so that the top half of each shows
  arrange(i) {
    const s = this.seats[i], els = s?.played, r = this.L?.spot[i]; if (!els?.length || !r) return; const k = els.length, h = r.h - (k > 1 && r.w < 150 ? 36 : 20), w = r.w, most = this.L.shape !== "tall" ? 150 : this.L.W >= 640 ? 170 : 130;
    const a = Math.min(h / RATIO, w / (1 + .64 * (k - 1)), most), b = k > 1 ? Math.min(w * .92, h / (1 + .6 * (k - 1)) / RATIO, most) : 0, down = b > a * 1.12, cw = Math.max(34, down ? b : a), ch = cw * RATIO, step = down ? ch * .6 : k > 1 ? Math.min(cw + 8, (w - cw) / (k - 1)) : 0, wide = down ? cw : cw + step * (k - 1), high = down ? ch + step * (k - 1) : ch, y0 = s.me && !r.cell ? h - high : 0;
    s.names.style.top = Math.round(y0 + high + 3) + "px"; els.forEach((e, j) => { e.style.setProperty("--card-w", cw.toFixed(1) + "px"); e.style.left = ((w - wide) / 2 + (down ? 0 : j * step)).toFixed(1) + "px"; e.style.top = (y0 + (down ? j * step : 0)).toFixed(1) + "px"; e.style.zIndex = j + 1; });
  }
  // the cards have no printed names, so their names go beneath
  title(s) { s.names.textContent = s.played.map(c => c.dataset.card).filter(Boolean).map(n => n.replace(/^The /, "")).join(" + "); }
  async lay(rows) {
    const t = this.t, jobs = []; for (const r of rows) {
      const s = this.seats[r.id]; if (!s) continue;
      if (s.me) { if (s.played.length === r.cards.length && s.played.every((c, k) => r.cards.includes(c.dataset.card))) continue; this.put(s, r.cards.map(n => cardEl(n))); s.played.forEach((c, k) => jobs.push(t.from(c, s.face, 330, { delay: k * 45 }))); continue; }
      const from = rect(s.el.querySelector(".bt-counts")) || rect(s.el), p = t.g.players[r.id]; this.put(s, r.cards.map(() => backEl(null))); this.counts(r.id, Math.max(0, p.hand.length - r.cards.length), p.deck.length, p.disc); s.played.forEach((c, k) => jobs.push(t.from(c, { left: from.left, top: from.top, width: 30, height: from.height }, 330, { delay: k * 45 })));
    } await Promise.all(jobs);
  }
  async turn(rows) { const t = this.t; await Promise.all(rows.filter(r => r.id !== t.seat).flatMap(r => (this.seats[r.id]?.played || []).map((c, k) => flip(c, r.cards[k], t.skipping || t.still ? 0 : 480 / t.rate())))); for (const i in this.seats) this.title(this.seats[i]); }
  find(i, card, nth = 0) { const s = this.seats[i], a = (s?.played || []).filter(c => c.dataset.card === card); return a[nth] || a[0] || s?.face; }
  // ---------- what the cards do to each other: clash.js ----------
  pay(list) { return this.clash.pay(list); }
  raise(seats) { return this.clash.raise(seats); }
  strike(g) { return this.clash.strike(g); }
  lower() { return this.clash.lower(); }
  gold(list) { return this.clash.gold(list); }
  heal(list) { return this.clash.heal(list); }
  drop(list) { return this.clash.toll(list); }
  unmet(list) { return this.clash.unmet(list); }
  // coins from one place on the board to another, and a heart that breaks: each version has its own
  coins(a, b, n) { return this.t.fx("coins", this.clash.page(a), this.clash.page(b), n); }
  struck(s, n) { this.t.fx("hearts", s.hearts, n); }
  // a loose card in the air, its middle at x, y
  card(name, w, x, y) { const c = cardEl(name); c.style.cssText = `--card-w:${w}px;left:${clamp(x - w / 2, 6, this.L.W - w - 6)}px;top:${clamp(y - w * RATIO / 2, 6, this.L.H - w * RATIO - 6)}px`; this.fly.append(c); return c; }
  async out(list) { await Promise.all([this.clash.fall(list), ...list.map(i => { const s = this.seats[i]; if (!s) return; s.el.classList.add("out"); return this.t.fx("knockout", s.face); })]); }
  async burn(list) { await Promise.all(list.map(async x => { const c = this.find(x.seat, x.card); if (!c?.dataset?.card) return; await this.t.fx("burn", c.querySelector(".card-obj")); c.style.visibility = "hidden"; })); }
  async won(w) { for (const i of w.seats) this.seats[i]?.el.classList.add("won"); const s = this.seats[w.seats[0]], c = w.card && this.find(w.seats[0], w.card); if (c?.dataset?.card) { c.style.zIndex = 9; this.t.anim(c, [{ transform: "none" }, { transform: "scale(1.14)" }, { transform: "scale(1.08)" }], 700, { fill: "forwards" }); } if (s) await this.t.fx("crown", s.face, INFO[w.card]?.fac); }
  async clear() { const t = this.t, jobs = []; for (const i in this.seats) { const s = this.seats[i], to = s.el.querySelector(".bt-disc"); s.names.textContent = ""; for (const c of s.played) if (c.style.visibility !== "hidden") jobs.push(t.away(c, to, 280)); } await Promise.all(jobs); this.sweep(); }

  // ---------- buying ----------
  async bought(log, mine) {
    const t = this.t, pile = f => this.shop.hidden ? this.decks[f].querySelector(".card-obj") : this.shop.querySelector(`[data-deck="${f}"] .card-obj`); if (!this.shop.hidden) { settled(this.shop, mine?.fac); stock(t, this.shop); } for (const f of FACTIONS) this.count(f, t.left(f));
    const paid = b => { const s = this.seats[b.id], p = pile(b.fac); return s && rect(p) ? this.coins(this.clash.box(s.gold.firstElementChild || s.gold), this.clash.box(p), b.paid ?? ET.BUY ?? 2) : null; };
    const others = log.filter(b => b.id !== t.seat).map(async (b, k) => {
      const s = this.seats[b.id], from = rect(pile(b.fac)), a = rect(s?.face), o = this.el.getBoundingClientRect(), p = t.g.players[b.id]; if (!a) return; await t.sleep(k * 90); await paid(b); if (t.dead) return;
      if (from) { const c = backEl(b.fac), w = 40; c.style.cssText = `--card-w:${w}px;left:${a.left - o.left + a.width / 2 - w / 2}px;top:${a.top - o.top + a.height / 2 - w * RATIO / 2}px`; this.fly.append(c); await t.from(c, from, 460); c.remove(); } if (t.dead) return;
      this.counts(b.id, p.hand.length, p.deck.length, p.disc); const m = el(`<i class="bt-flag" data-fac="${b.fac}">${facIcon(b.fac)}</i>`); s.el.append(m); setTimeout(() => m.remove(), 2600);
    });
    if (mine) { await paid(mine); if (t.dead) return; await this.arrive(mine, rect(pile(mine.fac))); } await Promise.all(others); await t.sleep(log.length > (mine ? 1 : 0) ? 420 : 150);
  }
  // your new card: up from the deck, turned over for you, then into your hand
  async arrive(b, from) {
    const t = this.t, { W, H } = this.L, w = Math.min(W * .56, (H - 150) * .6 / RATIO, 260), h = w * RATIO, top = Math.max(16, (H - h - 96) / 2), c = backEl(b.fac), veil = el(`<div class="bt-veil"></div>`); this.el.append(veil); c.style.cssText = `--card-w:${w}px;left:${(W - w) / 2}px;top:${top}px`; this.fly.append(c);
    if (from) await t.from(c, from, 420); if (t.dead) return; t.sfx(INFO[b.card].throne ? "throne" : "flip"); await flip(c, b.card, t.still || t.skipping ? 0 : 420 / t.rate()); if (t.dead) return; if (INFO[b.card].throne) t.fx("spark", c, "#f0d68a");
    const note = el(`<div class="bt-new"><b>${esc(b.card)}</b></div>`); note.append(...thoughts(cardText(b.card))); note.style.top = top + h + 10 + "px"; this.el.append(note);
    await new Promise(r => { const end = () => { clearTimeout(a); clearTimeout(z); removeEventListener("pointerdown", end, true); removeEventListener("keydown", end, true); r(); }, z = setTimeout(end, Math.max(900, 2400 / t.rate())), a = setTimeout(() => { addEventListener("pointerdown", end, true); addEventListener("keydown", end, true); }, 250); });
    note.remove(); veil.remove(); if (t.dead) return; const at = rect(c); t.hand = t.me().hand.slice(); this.cards("new"); c.remove(); const last = this.held[t.hand.lastIndexOf(b.card)]; if (last && at) { const e = last.el.querySelector(".card-obj"), to = rect(e); if (to) await t.anim(last.el, [{ transform: `translate(${at.left + at.width / 2 - to.left - to.width / 2}px,${at.top + at.height / 2 - to.top - to.height / 2}px) scale(${at.width / to.width})`, transformOrigin: "50% 40%" }, { transform: "none", transformOrigin: "50% 40%" }], 340); } t.sfx("deal");
  }
  async deal(names, kept) {
    const t = this.t; this.cards("new"); const from = rect(this.seats[t.seat]?.el.querySelector(".c-deck")); if (!from || t.still) return t.sleep(150);
    await Promise.all(this.held.slice(kept).map((c, k) => { const to = rect(c.el); t.later(k * 90 / t.rate(), () => t.sfx("deal", { pitch: 1 + k * .06 })); return to && t.anim(c.el, [{ transform: `translate(${from.left - to.left - to.width / 2}px,${from.top - to.top - to.height / 2}px) rotate(-16deg) scale(.25)`, opacity: 0 }, { opacity: 1, offset: .35 }, { transform: "none", opacity: 1 }], 400, { delay: k * 90, fill: "backwards" }); }));
  }

  // ---------- what a lord says hangs under their face ----------
  speak(i, text) {
    const s = this.seats[i]; if (!s) return null; const b = this.bubble(i, text); this.el.append(b);
    const hang = this.hang = () => { const f = rect(s.face), o = this.el.getBoundingClientRect(); if (!f) return; const P = this.L.seat[i], w = b.offsetWidth, mid = P.x + (f.left + f.width / 2 - s.el.getBoundingClientRect().left), x = clamp(mid - w / 2, 8, o.width - w - 8); b.style.left = x + "px"; b.style.top = P.y + s.face.offsetTop + s.face.offsetHeight + 8 + "px"; b.style.setProperty("--tail", clamp(mid - x, 16, w - 16) + "px"); this.shapeBubble?.(b, clamp(mid - x, 16, w - 16)); };
    hang(); this.t.anim(b, [{ opacity: 0, transform: "translateY(-6px) scale(.94)" }, { opacity: 1, transform: "none" }], 220); return () => { if (this.hang === hang) this.hang = null; b.remove(); };
  }
  bubble(i, text) { return el(`<p class="tb-say" aria-live="polite">${esc(text)}</p>`); }
  gone() { if (this.hand) FAN.release(this.hand); }
}

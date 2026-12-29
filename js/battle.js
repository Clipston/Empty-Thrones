// The table: one fixed composition per screen shape, drawn from session events. Contract: docs/ARCHITECTURE.md
// Every region is placed by layout() from the size of the screen, the number of lords and what is happening,
// so nothing scrolls and nothing depends on how long a name is.
import ET from "./engine.js";

const { INFO, FACTIONS } = ET;
const RATIO = 669 / 440;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const tag = (t, cls, html) => { const e = document.createElement(t); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (t === "button") e.type = "button"; return e; };
const txt = (t, cls, text) => { const e = tag(t, cls); e.textContent = text; return e; };
const sum = a => a.reduce((t, x) => t + x, 0);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const list = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const attempt = (f, dflt) => { try { const v = f(); return v == null ? dflt : v; } catch (e) { console.warn("battle:", e); return dflt; } };
const uniq = a => [...new Set(a)];

const svg = d => `<svg class="ico" viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true">${d}</svg>`;
const ICON = {
  hand: svg(`<g stroke="#14100d" stroke-width="1"><rect x="7.5" y="4" width="9" height="14" rx="1.3" transform="rotate(-20 12 22)" fill-opacity=".6"/><rect x="7.5" y="4" width="9" height="14" rx="1.3" transform="rotate(20 12 22)" fill-opacity=".6"/><rect x="7.5" y="3.5" width="9" height="14.5" rx="1.3"/></g>`),
  deck: svg(`<path d="M7 3h11v14.5H7z"/><path d="M4.500 7v14H16" fill="none" stroke="currentColor" stroke-width="2" stroke-opacity=".6"/>`),
  menu: svg(`<path d="M4 6h16v2.400H4zM4 10.800h16v2.400H4zM4 15.600h16V18H4z"/>`),
  log: svg(`<path d="M6 3h11a3 3 0 0 1 3 3v1.500h-3.500V18a3 3 0 0 1-3 3H6.500a3 3 0 0 1-3-3v-1.500H5.800z"/><path d="M8.300 7.500h5.600M8.300 10.700h5.600M8.300 13.900h5.600" stroke="#14100d" stroke-width="1.300" fill="none"/>`),
  flame: svg(`<path d="M12.500 1.500c.6 3.700 5.900 6.300 5.900 12.200a6.400 6.400 0 0 1-12.800 0c0-2.700 1.300-4.500 2.600-6 .2 1.700.8 2.700 1.700 3.200-.3-3.600.6-7 2.600-9.400z"/><path d="M12.300 12.500c.3 1.800 2.300 2.700 2.300 5a2.700 2.700 0 0 1-5.400 0c0-2 1.800-2.700 3.100-5z" fill="#14100d" fill-opacity=".5"/>`),
  lock: svg(`<path d="M6 10.500h12a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-8.500a1 1 0 0 1 1-1z"/><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500" fill="none" stroke="currentColor" stroke-width="2.200"/>`),
  dots: svg(`<circle cx="5.500" cy="12" r="2.200"/><circle cx="12" cy="12" r="2.200"/><circle cx="18.500" cy="12" r="2.200"/>`),
};

// ---------- the words for a play ----------
// what a set of cards will do if everything goes as printed: numbers for the chips, and short sentences
export function describe(cards, p, rivals, left) {
  const of = m => cards.filter(c => INFO[c].move === m), strikes = of("Strike"), gathers = of("Gather"), shields = of("Shield");
  const has = c => cards.includes(c), count = c => cards.filter(x => x === c).length;
  const cost = sum(cards.map(ET.playCost)), pair = strikes.length >= 2;
  const std = sum(cards.filter(c => INFO[c].move !== "Strike" && ET.BOOST[c]).map(c => ET.BOOST[c]));
  const dmg = strikes.map(c => ({ sure: !!ET.UNBLOCKABLE[c], n: ET.NO_DMG_ALONE[c] && !pair ? 0 : 1 + std + (pair && ET.BOOST[c] || 0) }));
  const total = sum(dmg.map(d => d.n)), sure = sum(dmg.filter(d => d.sure).map(d => d.n));
  const good = [], bad = [], after = [], throne = [];
  let gold = 2 * gathers.length, heal = 0;
  if (std && total) good.push(`${strikes.length > 1 ? `Each Strike deals +${std}` : `+${std} damage`} from Battle Standard.`);
  if (has("Battle Standard") && !strikes.length) bad.push("Battle Standard adds nothing without a Strike.");
  if (has("Hired Blades")) pair ? good.push(`+9 damage${count("Hired Blades") > 1 ? " each" : ""} from Hired Blades.`) : bad.push("Hired Blades deals no damage without another Strike.");
  if (has("Assassin")) { gold += 2 * count("Assassin"); good.push("Assassin can’t be blocked."); }
  if (has("Levy")) { if (cards.length > 1) { gold += 2 * count("Levy"); good.push(`+${2 * count("Levy")} gold from Levy.`); } else bad.push("Levy gives 2 gold with another card."); }
  if (has("Plunder")) { if (strikes.length) { gold += count("Plunder"); good.push(`+${count("Plunder")} gold from Plunder.`); } else bad.push("Plunder gives 1 more gold if played with a Strike."); }
  if (has("War Loan")) { if (gathers.length > 1) { gold += 3 * count("War Loan"); good.push(`+${3 * count("War Loan")} gold from War Loan.`); } else bad.push("War Loan gives 3 more gold with another Gather."); }
  if (has("Harvest")) { if (strikes.length || gathers.length > 1) { heal += count("Harvest"); good.push(`+${plural(count("Harvest"), "heart")} from Harvest.`); } else bad.push("Harvest heals only if played with a Strike or another Gather."); }
  if (has("Toll Gate")) gold += 3 * count("Toll Gate");
  if (has("Infirmary")) heal += 2 * count("Infirmary");
  const drops = Math.min(left, cards.filter(c => c in ET.DISCARD).length);
  if (drops) after.push(`You’ll discard ${drops > 1 ? drops + " cards" : "a card"}.`);
  const once = cards.filter(c => INFO[c].oneUse); if (once.length) after.push(`${list(uniq(once))} leave${uniq(once).length > 1 ? "" : "s"} the game after.`);
  if (has("The Chest Throne")) { const end = p.g - cost + gold; throne.push(end >= ET.COIN_GOAL ? `You’ll have ${end} gold. Survive this round and you win!` : `The Chest Throne needs ${ET.COIN_GOAL} gold. This leaves you with ${end}.`); }
  if (has("The Conqueror's Throne")) throne.push(total >= ET.WARLORD_DMG ? `Deal ${ET.WARLORD_DMG} damage to any lord and you win!` : `The Conqueror’s Throne needs ${ET.WARLORD_DMG} damage to one lord. This play deals ${total}.`);
  if (has("The Castle Throne")) { const lead = p.h + heal - Math.max(0, ...rivals.map(r => r.h)); const hit = p.h + heal - Math.max(0, ...rivals.map(r => r.h - total));   // if every Strike of yours lands
    throne.push(lead >= ET.STONE_LEAD ? `You’ll be ${lead} hearts ahead. Keep that lead and you win!` : hit >= ET.STONE_LEAD ? `If no lord blocks, you’ll be ${hit} hearts ahead. Keep that lead and you win!` : `The Castle Throne needs a lead of ${ET.STONE_LEAD} hearts. ${lead > 0 ? `You’d be ${lead} ahead` : "You’re not ahead yet"}, before Strikes.`); }
  return { cost, total, sure, gold, heal, shield: shields.length > 0, strikes: strikes.length, good, bad, after, throne, drops };
}

function mount(root, app, { session, onEnd }) {
  const C = app.parts.cards || {}, on = {};
  let dead = false, seat = session.seat, g = session.g, phase = "wait", comp = "A";
  let seats = {}, hand = [], sel = new Set(), picks = [], need = 0, watching = false, locked = [], lay = {}, plays = {};
  let news = "", rounds = [], bought = {}, statusText = "", lastBark = -1e9, bubbleOff = null, laying = null, asking = false, mood = "", ending = false;
  let stay = ["", ""], said = 0;   // the words to go back to after a passing remark
  const timers = new Set();
  const rate = () => Math.max(.25, (+app.settings.get("speed") || 1) * (session.fast ? 3 : 1));
  const still = () => !!app.reduced();
  const sleep = ms => new Promise(r => { const t = setTimeout(() => { timers.delete(t); r(); }, ms / rate()); timers.add(t); });
  const later = (ms, fn) => { const t = setTimeout(() => { timers.delete(t); if (!dead) fn(); }, ms); timers.add(t); };
  const sfx = (n, o) => attempt(() => { app.audio.play(n, o); });
  const me = () => seat >= 0 ? g?.players[seat] || null : null;
  const iPlay = () => seat >= 0 && !!g.players[seat]?.alive;   // the hand on this screen belongs to someone still in the game
  const meta = i => session.meta(i) || { name: g.players[i]?.name || "A lord", bot: true };
  const nameOf = i => String(meta(i).name || "A lord");
  const poss = i => i === seat ? "Your" : nameOf(i) + "’s";
  const stat = k => attempt(() => C.statIcon(k), "") || svg(k === "heart" ? `<path d="M12 21C5 16 2 12.500 2 8.300 2 3 9 1.500 12 6c3-4.500 10-3 10 2.300C22 12.500 19 16 12 21z"/>` : `<circle cx="12" cy="12" r="9"/>`);
  const facIcon = f => attempt(() => C.facIcon(f), ""), moveIcon = m => attempt(() => C.moveIcon(m), "");
  const plain = o => tag(o?.button ? "button" : "div", "card", `<span class="card-obj"></span>`);
  const mkCard = (name, o) => attempt(() => C.cardEl(name, o)) || plain(o), mkBack = (fac, o) => attempt(() => C.backEl(fac, o)) || plain(o);
  const face = (i, m) => attempt(() => app.parts.portraits.face(meta(i), m), "") || `<span class="bt-noface">${esc(nameOf(i)[0])}</span>`;
  const modalUp = () => !!document.querySelector("#modal,.card-over");

  // ---------- the pieces ----------
  root.innerHTML = `<div class="bt now" data-phase="wait">
    <div class="bt-table" aria-hidden="true"></div>
    <h1 class="bt-round"></h1>
    <button class="bt-tool bt-menu" type="button" aria-label="Menu" data-noskip>${ICON.menu}</button>
    <button class="bt-tool bt-logb" type="button" aria-label="What happened each round" data-noskip>${ICON.log}</button>
    <div class="bt-seats"></div>
    <div class="bt-mid" role="group" aria-label="Faction decks"></div>
    <div class="bt-spots"></div>
    <div class="bt-say"><div class="bt-say-in"></div></div>
    <div class="hand" role="group" aria-label="Your hand"></div>
    <div class="bt-act" data-noskip></div>
    <div class="bt-fly" aria-hidden="true"></div>
    <div class="bt-live" aria-live="polite"></div>
    <div class="bt-safe" aria-hidden="true"></div></div>`;
  const $ = s => root.querySelector(s), bt = $(".bt"), handEl = $(".hand"), sayEl = $(".bt-say"), sayIn = $(".bt-say-in"), act = $(".bt-act"), mid = $(".bt-mid"), fly = $(".bt-fly");
  const decks = {};
  for (const f of FACTIONS) {
    const b = tag("button", "bt-deck"); b.dataset.deck = f; const pile = mkBack(f, { count: 13 }); pile.setAttribute("aria-hidden", "true"); pile.removeAttribute("role");
    b.append(pile, tag("span", "bt-n")); mid.append(b); decks[f] = b; b.onclick = () => tapDeck(f);
  }
  const gone = tag("button", "bt-gone", `<span class="bt-gone-pile"></span><span class="bt-n"></span>`); mid.append(gone);
  gone.onclick = () => { sfx("page"); pileSheet("Removed from the game", g.gone, "Nothing yet. One-use cards leave the game after they’re played."); };
  $(".bt-menu").onclick = () => { sfx("tap"); openMenu(); };
  $(".bt-logb").onclick = () => { sfx("page"); openLog(); };

  // ---------- seats ----------
  const order = () => { const n = g.players.length, from = seat < 0 ? n - 1 : seat, a = []; for (let k = 1; k <= n; k++) { const i = (from + k) % n; if (i !== seat) a.push(i); } return a; };
  function build() {
    g = session.g; seat = session.seat; if (!g.players[seat]) seat = -1;
    seats = {}; $(".bt-seats").replaceChildren(); $(".bt-spots").replaceChildren(); fly.replaceChildren(); plays = {}; locked = []; hand = []; sel = new Set(); picks = [];
    for (const i of [...order(), ...(seat >= 0 ? [seat] : [])]) {
      const m = meta(i), el = tag("div", "bt-seat"); el.dataset.seat = i; if (m.faction) el.dataset.fac = m.faction;
      el.innerHTML = `<button type="button" class="bt-open"></button><div class="bt-face" aria-hidden="true"></div><i class="bt-badge" aria-hidden="true"></i><div class="bt-name"></div>
        <div class="hearts" aria-hidden="true"></div><div class="gold" aria-hidden="true"></div><div class="bt-counts" aria-hidden="true"></div><button type="button" class="bt-disc"></button>`;
      el.querySelector(".bt-name").textContent = nameOf(i); el.classList.toggle("long", nameOf(i).length > 14);
      el.querySelector(".bt-open").onclick = () => { sfx("page"); seatSheet(i); };
      el.querySelector(".bt-disc").onclick = () => { sfx("page"); pileSheet(`${poss(i)} discard pile`, g.players[i].disc, "No cards here yet."); };
      $(".bt-seats").append(el);
      const spot = tag("div", "bt-spot"), names = tag("div", "bt-names"); spot.append(names); $(".bt-spots").append(spot);
      el.classList.toggle("me", i === seat); spot.classList.toggle("me", i === seat);
      seats[i] = { el, spot, names, h: 0, g: 0, hand: 0, deck: 0, disc: [], mood: "", status: "", out: false };
      new MutationObserver(() => nameSpot(i)).observe(spot, { subtree: true, attributes: true, attributeFilter: ["data-card"] });
    }
    sync(g); layout(true);
  }
  // numbers from a state: hearts, gold and public counts only
  function sync(st) {
    for (const k in seats) {
      const s = seats[k], p = st.players[k]; Object.assign(s, { hand: p.hand.length, deck: p.deck.length, disc: p.disc.slice(), out: !p.alive });
      setHearts(+k, p.h, true); setGold(+k, p.g, true); s.el.classList.toggle("out", s.out); setMood(+k, s.out ? "out" : p.h <= 1 ? "hurt" : "calm"); counts(+k);
    }
    for (const f of FACTIONS) deckCount(f, st.decks[f].length);
    goneCount(st.gone); roundNo(st.round);
  }
  const roundNo = n => { $(".bt-round").innerHTML = `<span>Round</span> <span>${+n}</span>`; };
  function deckCount(f, n) {
    const b = decks[f]; b._n = n; attempt(() => { C.setCount(b.firstChild, n); }); b.querySelector(".bt-n").textContent = n; b.classList.toggle("spent", !n);
    b.setAttribute("aria-label", `${f} deck, ${plural(n, "card")} left${phase === "buy" && n ? ". Buy the top card for 2 gold" : ""}`);
  }
  function goneCount(a) {
    const pile = gone.querySelector(".bt-gone-pile"), top = a[a.length - 1] || ""; gone.querySelector(".bt-n").innerHTML = `${ICON.flame}${a.length}`; gone.classList.toggle("none", !a.length);
    if (pile.dataset.top !== top) { pile.dataset.top = top; pile.replaceChildren(...(top ? [mkCard(top)] : [])); pile.firstChild?.setAttribute("aria-hidden", "true"); }
    gone.setAttribute("aria-label", `${plural(a.length, "card")} removed from the game`);
  }
  function setHearts(i, n, quiet) {
    const s = seats[i]; if (!s) return; const was = s.h; s.h = n; const el = s.el.querySelector(".hearts");
    el.innerHTML = n > 5 ? `${stat("heart")}<b>${n}</b>` : n > 0 ? stat("heart").repeat(n) : `<span class="bt-nil">${stat("heart")}</span><b>0</b>`;
    el.dataset.n = n; s.el.classList.toggle("low", n === 1); label(i); if (!quiet && was !== n) bump(el, n > was);
  }
  function setGold(i, n, quiet) {
    const s = seats[i]; if (!s) return; const was = s.g; s.g = n; const el = s.el.querySelector(".gold");
    el.innerHTML = `${stat("gold")}<b>${n}</b>`; s.el.classList.toggle("rich", n >= ET.COIN_GOAL - 3); label(i); if (!quiet && was !== n) bump(el, n > was);
  }
  function bump(el, up) { if (!still()) el.animate([{ transform: "scale(1)" }, { transform: `scale(${up ? 1.35 : 1.22})`, offset: .3 }, { transform: "scale(1)" }], { duration: 360 / Math.min(2, rate()), easing: "ease-out" }); }
  function counts(i) {
    const s = seats[i]; if (!s) return;
    s.el.querySelector(".bt-counts").innerHTML = `<span class="c-hand">${ICON.hand}<b>${s.hand}</b></span><span class="c-deck">${ICON.deck}<b>${s.deck}</b></span>`;
    const d = s.el.querySelector(".bt-disc"), top = s.disc[s.disc.length - 1] || "";
    if (d.dataset.top !== top || !d.firstChild) { d.dataset.top = top; d.replaceChildren(top ? mkCard(top) : tag("span", "bt-nocard"), tag("b")); d.firstChild.setAttribute("aria-hidden", "true"); }
    d.lastChild.textContent = s.disc.length; d.setAttribute("aria-label", `${poss(i)} discard pile, ${plural(s.disc.length, "card")}`); label(i);
  }
  function label(i) {
    const s = seats[i], st = s.out ? "Out of the game" : s.status;
    s.el.querySelector(".bt-open").setAttribute("aria-label", `${i === seat ? "You" : nameOf(i)}: ${plural(s.h, "heart")}, ${s.g} gold, ${s.hand} in hand, ${s.deck} in deck.${st ? " " + st + "." : ""} See more`);
  }
  function setMood(i, m) { const s = seats[i]; if (!s || s.mood === m) return; s.mood = m; s.el.querySelector(".bt-face").innerHTML = face(i, m); }
  function setStatus(i, text) {
    const s = seats[i]; if (!s) return; s.status = text || ""; const b = s.el.querySelector(".bt-badge");
    const kind = !text ? "" : /lock|ready|done/i.test(text) ? "lock" : /choos|think|wait|buy/i.test(text) ? "dots" : "text";
    b.dataset.kind = kind; if (kind === "text") b.textContent = text; else b.innerHTML = ICON[kind] || ""; label(i);
  }
  const clearStatus = () => { for (const k in seats) setStatus(+k, ""); };

  // ---------- where everything goes ----------
  const put = (el, r) => { for (const [k, v] of [["left", r.x], ["top", r.y], ["width", r.w], ["height", r.h]]) el.style[k] = Math.round(v) + "px"; };
  // A: choosing · B: the reveal (cards on the table) · C: buying (the decks come forward) · D: the end
  const COMP = { locked: "B", reveal: "B", buy: "C", bought: "C", over: "D" };
  function layout(now) {
    if (dead || !g) return; const W = bt.clientWidth, H = bt.clientHeight; if (!W || !H) return;
    comp = COMP[phase] || "A"; const cs = getComputedStyle($(".bt-safe")), st = parseFloat(cs.paddingTop) || 0, sb = parseFloat(cs.paddingBottom) || 0;
    if (now) { bt.classList.add("now"); bubbleOff?.(); }
    const rv = order(), shape = W / H < .95 ? "tall" : H < 560 ? "short" : "wide", noHand = !iPlay() || watching || comp === "B" || comp === "D";
    const L = lay = { W, H, st, sb, shape, rv, n: rv.length, mine: seat >= 0, plays: iPlay() || phase === "reveal" && seat >= 0 && !watching, noHand, seat: {}, spot: {} };
    Object.assign(bt.dataset, { shape, comp, n: rv.length }); ({ tall, short, wide })[shape](L);
    for (const k in seats) { const s = seats[k]; s.el.dataset.kind = L.seat[k].kind; put(s.el, L.seat[k]); put(s.spot, L.spot[k]); s.spot.dataset.cell = L.spot[k].cell || ""; if (plays[k]) arrangeSpot(k); }
    const snap = !now && mid.classList.contains("away"); mid.classList.toggle("snap", snap);   // decks that were hidden appear in place, they don't slide in
    mid.classList.toggle("away", !!L.decks.off); mid.inert = !!L.decks.off; mid.dataset.row = L.decks.row ? 1 : "";
    [...FACTIONS.map(f => decks[f]), gone].forEach((el, i) => { const r = L.decks.at[i]; el.style.setProperty("--card-w", r.cw.toFixed(1) + "px"); put(el, r); });
    if (noHand && L.hand.h < 120) L.hand.h = 120;   // FAN sizes a box under 90px itself, and then keeps doing so
    put(handEl, L.hand); handEl.classList.toggle("tuck", noHand); handEl.inert = noHand;
    put(sayEl, L.say); fitSay(); put(act, L.act); put($(".bt-table"), L.table); if (!noHand) fanHand();
    if (now) { void bt.offsetWidth; requestAnimationFrame(() => bt.classList.remove("now")); }
  }
  // the three decks, and beside them the smaller removed pile, in a row centred on cx, in the space y..y+h
  function deckRow(cx, y, w, h, { max = 100, gap = 14 } = {}) {
    const alone = comp === "C", k = alone ? 3 : 3.62, gaps = alone ? 2 : 3; let cw = Math.min(max, (h - 34) / RATIO, (w - gap * gaps - 8) / k); const row = cw < 44, at = [];
    if (row) {   // no room for piles: small cards with the number beside them
      cw = clamp((h - 6) / RATIO, 22, 36); const n = alone ? 3 : 4, bw = Math.min(84, (w - 24) / n), hh = Math.max(44, cw * RATIO), x0 = cx - (bw * n + 8 * (n - 1)) / 2;
      for (let i = 0; i < 4; i++) at.push({ x: x0 + Math.min(i, n - 1) * (bw + 8), y: y + (h - hh) / 2, w: bw, h: hh, cw });
    } else {
      const hh = cw * RATIO + 30, x0 = cx - (cw * k + gap * gaps) / 2, yy = y + Math.max(0, (h - hh) / 2);
      for (let i = 0; i < 3; i++) at.push({ x: x0 + i * (cw + gap), y: yy, w: cw, h: hh, cw });
      const s = cw * .62, sh = s * RATIO + 30; at.push({ x: alone ? at[2].x : at[2].x + cw + gap, y: yy + hh - sh, w: s, h: sh, cw: s });
    }
    return { at, row };
  }
  // an upright phone or tablet: rivals, decks, words, hand, then your plate with the main button beside it
  function tall(L) {
    const { W, H, st, sb, rv, n, mine, noHand } = L, big = W >= 640, small = H < 720, long = H > 880, pad = big ? 28 : 8, gap = big ? 14 : 6, top = st + (small ? 48 : 54);
    const share = comp === "B" && !big && n > 3 && L.plays;   // a crowded phone: your cards take a place among the others'
    const cols = big ? (n <= 5 ? n : 3) : n <= 3 ? n : n === 4 && comp !== "B" ? 2 : 3, cells = n + (share && n % cols ? 1 : 0), rows = Math.ceil(cells / cols);
    const pw = Math.min((W - 2 * pad - gap * (cols - 1)) / cols, n === 1 ? (big ? 380 : 310) : big ? 232 : 190), kind = n === 1 ? "solo" : pw < 172 || !big && n > 3 ? "mini" : "side";
    const brief = !big && n > 3 && (comp === "B" || comp === "C" && small), ph = kind === "solo" ? (big ? 150 : small ? 104 : 126) : kind === "side" ? (big ? 112 : small ? 88 : 96) : big ? 152 : (small ? 90 : long ? 116 : 104) - (brief ? small ? 21 : 24 : 0);
    bt.dataset.brief = brief ? 1 : "";
    const meH = big ? 88 : 62, meY = H - sb - (big ? 20 : 8) - meH, meW = mine ? (big ? 330 : Math.min(214, (W - 2 * pad) * .55)) : 0, ah = big ? 60 : 54;
    L.seat[seat] = { x: pad, y: meY, w: meW, h: meH, kind: "me" };
    L.act = mine ? { x: pad + meW + 8, y: meY + (meH - ah) / 2, w: W - 2 * pad - meW - 8, h: ah } : { x: Math.max(pad, W / 2 - 210), y: meY, w: Math.min(W - 2 * pad, 420), h: ah };
    const say = big ? 96 : small ? (comp === "B" ? 58 : 68) : 74, bottom = mine || watching ? meY - 6 : H - sb - 14, spotW = Math.min(big ? 440 : 330, W - 2 * pad), myH = !L.plays ? 0 : share && n % cols ? -4 : clamp(H * .2, 104, 230) + 20;
    const under = top + rows * ph + (rows - 1) * gap + (big && rows === 1 && n > 2 ? 34 : 0) + 8;
    let y = top, cell = ph;
    if (comp === "B") {   // the rivals' cards get the room the decks and the hand had
      L.say = { x: pad, y: bottom - say, w: W - 2 * pad, h: say };
      const myTop = L.say.y - myH - 4, avail = myTop - 8 - top; L.spot[seat] = { x: (W - spotW) / 2, y: myTop, w: spotW, h: myH };
      cell = Math.min((avail - gap * (rows - 1)) / rows, ph + 4 + Math.min(pw * (big ? 1.9 : n > 3 ? 1.1 : 1.3), big ? 260 : 190) * RATIO + 20); y = top + Math.max(0, avail - cell * rows - gap * (rows - 1)) * .3;
    } else {
      const free = bottom - under - say, hh = noHand ? 0 : comp === "C" ? (big ? 300 : clamp(free * .5, 150, 250)) : big ? 340 : clamp(Math.min(free - 124, 340), Math.min(204, free - 48), 340);
      L.hand = { x: pad, y: bottom - hh, w: W - 2 * pad, h: hh }; L.say = { x: pad, y: bottom - hh - say, w: W - 2 * pad, h: say }; L.spot[seat] = { x: (W - spotW) / 2, y: bottom - myH, w: spotW, h: myH };
    }
    L.hand ||= { x: pad, y: H + 10, w: W - 2 * pad, h: 240 };
    rv.forEach((i, k) => {
      const r = Math.floor(k / cols), inRow = r === rows - 1 ? cells - r * cols : cols, c = k - r * cols, arc = big && rows === 1 && n > 2 ? ((c - (cols - 1) / 2) / ((cols - 1) / 2)) ** 2 * 34 : 0;
      const x = (W - inRow * pw - (inRow - 1) * gap) / 2 + c * (pw + gap), yy = y + r * (cell + gap) + arc;
      L.seat[i] = { x, y: yy, w: pw, h: ph, kind }; L.spot[i] = { x, y: yy + ph + 4, w: pw, h: Math.max(60, cell - ph - 4 - arc) };
    });
    L.spot[seat].cell = 0;
    if (cells > n) { const r = rows - 1, inRow = cells - r * cols; L.spot[seat] = { x: (W - inRow * pw - (inRow - 1) * gap) / 2 + (inRow - 1) * (pw + gap), y: y + r * (cell + gap) + 24, w: pw, h: cell - 24, cell: 1 }; }
    const rb = comp === "B" ? y + rows * cell + (rows - 1) * gap + 8 : under, room = (comp === "B" && cells === n ? L.spot[seat].y : L.say.y - 4) - rb;
    L.decks = comp === "B" ? { ...deckRow(W / 2, rb, W - 2 * pad, clamp(room, 60, 130), { max: 70 }), off: room < 96 } : deckRow(W / 2, rb, W - 2 * pad, Math.max(44, room), { max: comp === "C" ? (big ? 150 : long ? 116 : 104) : big ? 128 : long ? 100 : 84, gap: big ? 28 : 12 });
    L.end = { x: pad, y: rb, w: W - 2 * pad, h: (mine ? meY : H - sb) - rb - 8 }; if (comp === "D") { L.decks.off = true; L.say.y = H; }
    L.table = { x: -W * .3, y: top + ph * .55, w: W * 1.6, h: H * 1.25 };
  }
  function topRow(L, { x0, x1, y, gap, max, ph, kind, arc = 0, spotH }) {
    const { rv, n } = L, pw = Math.min(max, (x1 - x0 - gap * (n - 1)) / n), sx = (x0 + x1 - pw * n - gap * (n - 1)) / 2;
    rv.forEach((i, k) => { const t = n > 1 ? (k - (n - 1) / 2) / ((n - 1) / 2) : 0, yy = y + t * t * arc, x = sx + k * (pw + gap); L.seat[i] = { x, y: yy, w: pw, h: ph, kind }; L.spot[i] = { x, y: yy + ph + 5, w: pw, h: spotH }; });
  }
  // a phone on its side: your plate left, hand in the middle, words and button right
  function short(L) {
    const { W, H, st, sb, n, noHand } = L, pad = 8, lw = clamp(W * .24, 176, 230), rw = clamp(W * .27, 200, 260), ph = 76, y0 = st + 6, base = H - sb - 8, top = y0 + ph + 6, meH = 124;
    const cx = lw + pad + 8, cw = W - lw - rw - 2 * pad - 16;
    topRow(L, { x0: pad + 50, x1: W - pad, y: y0, gap: 5, max: n === 1 ? 260 : 196, ph, kind: "slim", spotH: base - 142 - y0 - ph - 8 });
    L.seat[seat] = { x: pad, y: base - meH, w: lw, h: meH, kind: "mebox" }; L.act = { x: W - pad - rw, y: base - 52, w: rw, h: 52 };
    if (comp === "C") { const hh = noHand ? 0 : clamp((base - top) * .42, 104, 170); L.hand = { x: cx, y: base - hh, w: cw, h: hh }; L.decks = deckRow(cx + cw / 2, top, cw, base - hh - top - 4, { max: 96, gap: 16 }); }
    else { L.hand = { x: cx, y: noHand ? H + 10 : top, w: cw, h: base - top }; L.decks = { ...deckRow(pad + lw / 2, top + 16, lw, base - meH - top - 20, { max: 62, gap: 8 }), off: comp !== "A" }; }
    const sy = comp === "B" ? base - 128 : top + 28; L.say = { x: W - pad - rw, y: sy, w: rw, h: (comp === "B" && !watching ? base : L.act.y - 8) - sy };
    L.spot[seat] = { x: cx + 20, y: base - 136, w: cw - 40, h: 136 }; L.end = { x: cx, y: top, w: W - cx - pad, h: base - top }; if (comp === "D") L.say.y = H;
    L.table = { x: W * .06, y: y0 + ph * .5, w: W * .88, h: H * 1.3 };
  }
  // tablets on their side and laptops: the rivals arc round the far side of the table
  function wide(L) {
    const { W, H, st, sb, n, noHand } = L, pad = 20, lw = clamp(W * .2, 200, 262), rw = clamp(W * .235, 236, 310), ph = n === 1 ? 126 : 106, y0 = st + 14, base = H - sb - 16;
    const playH = clamp(H * .2, 110, 190), cx = pad + lw + 16, cw = W - 2 * pad - lw - rw - 32, hh = clamp(H * .42, 240, 400) * (comp === "C" ? .8 : 1), meH = clamp(H * .2, 132, 160), sh = clamp(H * .2, 128, 168);
    topRow(L, { x0: pad + 56, x1: W - pad - 56, y: y0, gap: 14, max: n === 1 ? 330 : 236, ph, kind: n === 1 ? "solo" : "side", arc: n > 2 ? clamp(H * .075, 24, 70) : 0, spotH: playH });
    L.seat[seat] = { x: pad, y: base - meH, w: lw, h: meH, kind: "mebox" }; L.act = { x: W - pad - rw, y: base - 58, w: rw, h: 58 }; L.say = { x: W - pad - rw, y: L.act.y - 12 - sh, w: rw, h: sh };
    L.hand = { x: cx, y: base - hh, w: cw, h: hh }; const myH = Math.min(clamp(H * .3, 170, 240), hh); L.spot[seat] = { x: cx + 20, y: base - myH, w: cw - 40, h: myH };
    const bot = (comp === "B" ? L.spot[seat].y : L.hand.y) - 6, top = n % 2 && comp === "B" ? y0 + ph + playH + 12 : y0 + ph + 18;
    L.decks = deckRow(W / 2, top, Math.min(W * .5, 620), Math.max(60, bot - top), { max: comp === "C" ? 128 : 104, gap: 26 }); if (bot - top < 96) L.decks.off = true;
    if (noHand) L.hand.y = H + 10; if (comp === "D") { L.decks.off = true; L.say.y = H; }
    const ew = Math.min(760, W - 2 * (pad + lw + 16)); L.end = { x: (W - ew) / 2, y: y0 + ph + 30, w: ew, h: base - y0 - ph - 30 }; L.table = { x: W * .07, y: y0 + ph * .62, w: W * .86, h: H * 1.12 };
  }
  function setPhase(p) { phase = p; bt.dataset.phase = p; if (COMP[p] === "B") bubbleOff?.(); layout(); for (const f of FACTIONS) deckCount(f, decks[f]._n); }
  const settle = () => sleep(still() ? 40 : 340);

  // ---------- words, and the main button ----------
  function say(html, tone = "", passing) {
    const n = ++said; if (passing) later(passing, () => { if (said === n) say(...stay); }); else stay = [html, tone];
    sayEl.dataset.tone = tone; sayIn.innerHTML = html; fitSay();
    if (!still()) sayIn.animate([{ opacity: .6, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }], { duration: 160, easing: "ease-out" });
  }
  // the box never grows: long words get smaller type instead
  function fitSay() { delete sayEl.dataset.fit; const room = lay.say?.h - (lay.shape === "tall" ? 0 : 20); for (const f of [1, 2, 3]) { if (sayIn.offsetHeight <= room) return; sayEl.dataset.fit = f; } }
  const line = (title, text = "") => `${title ? `<h2>${title}</h2>` : ""}${text ? `<p>${text}</p>` : ""}`;
  const speak = t => { $(".bt-live").textContent = t; };
  function button(label, { cls = "primary", name = "play", disabled, fn }) { const b = txt("button", "btn " + cls, label); b.dataset.act = name; b.disabled = !!disabled; b.onclick = fn; return b; }
  const setAct = (...bs) => act.replaceChildren(...bs);

  // ---------- your hand ----------
  function setHand(names) {
    sel = new Set(); picks = [];   // a new hand: nothing in it is chosen yet
    const old = hand.slice(); hand = names.map(name => {
      const k = old.findIndex(c => c.name === name); if (k >= 0) return old.splice(k, 1)[0];
      const el = mkCard(name, { button: true }), c = { name, el }; attempt(() => { C.attachInspect(el, name, app); }); wire(c); return c;
    });
    fanHand(); markHand();
  }
  function fanHand() {
    const els = hand.map(c => c.el), on = phase === "discard" ? new Set(picks) : sel;
    if (C.FAN?.layout) attempt(() => { C.FAN.layout(handEl, els, { selected: on }); }); else handEl.replaceChildren(...els);
  }
  // which cards can be paid for, and which go with the ones already chosen
  function markHand() {
    const p = me(); if (!p) return; const fac = sel.size && hand[[...sel][0]] ? INFO[hand[[...sel][0]].name].fac : null, choosing = phase === "choose";
    hand.forEach((c, i) => {
      const can = ET.playCost(c.name) <= p.g;
      c.el.classList.toggle("cant", choosing && !can); c.el.classList.toggle("apart", choosing && !!fac && fac !== INFO[c.name].fac); c.el.classList.toggle("chosen", phase === "discard" && sel.has(i));
      c.el.setAttribute("aria-label", (attempt(() => C.cardLabel(c.name)) || c.name) + (choosing && !can ? ` You can’t pay for this: you have ${p.g} gold.` : phase === "discard" ? " Choose this to discard it." : ""));
    });
  }
  // tap, or drag a card up onto the table to play it
  function wire(c) {
    const el = c.el; let y0 = 0, x0 = 0, drag = false, id = null, dragged = 0;
    el.addEventListener("click", e => { if (performance.now() - dragged < 80) return e.preventDefault(); tapCard(hand.indexOf(c)); });
    el.addEventListener("pointerdown", e => { if (phase !== "choose" || e.button) return; y0 = e.clientY; x0 = e.clientX; drag = false; id = e.pointerId; });
    el.addEventListener("pointermove", e => {
      if (id !== e.pointerId) return; const dy = e.clientY - y0, dx = e.clientX - x0;
      if (!drag && dy < -14 && -dy > Math.abs(dx)) { drag = true; attempt(() => { el.setPointerCapture(id); }); el.classList.add("drag"); }
      if (drag) { el.style.transform = `translate(${dx * .6}px,${Math.min(0, dy)}px)`; el.classList.toggle("away", dy < -80); }
    });
    const end = e => {
      if (id !== e.pointerId) return; id = null; if (!drag) return; drag = false; dragged = performance.now(); el.classList.remove("drag", "away");
      const far = e.type === "pointerup" && e.clientY - y0 < -80 && phase === "choose"; if (!far) { el.style.transform = ""; return; }
      const i = hand.indexOf(c); if (!sel.has(i)) tapCard(i); if (sel.has(i)) go(); el.style.transform = "";
    };
    el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end);
  }
  function refuse(el, text) {
    sfx("error"); app.haptic(20); say(line("", esc(text)), "bad", 2800); speak(text);
    if (el && !still()) el.animate([{ transform: "none" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "translateX(-3px)" }, { transform: "none" }], { duration: 240 });
  }
  function tapCard(i) {
    if (i < 0 || !hand[i]) return; const c = hand[i], p = me();
    if (phase === "discard") {
      if (sel.has(i)) return refuse(c.el, "You’re playing that card. Choose one of the others to discard.");
      if (picks.includes(i)) picks = picks.filter(x => x !== i); else { picks.push(i); if (picks.length > need) picks.shift(); }
      sfx(picks.includes(i) ? "select" : "deselect"); app.haptic(8); return showDiscard();
    }
    if (phase !== "choose") { attempt(() => { C.inspect(c.name, app); }); return; }
    let note = "";
    if (sel.has(i)) { sel.delete(i); sfx("deselect"); }
    else {
      const k = ET.playCost(c.name); if (k > p.g) return refuse(c.el, `${c.name} costs ${k} gold to play, and you have ${p.g}.`);
      const all = [...sel, i], same = all.every(j => INFO[hand[j].name].fac === INFO[c.name].fac), pay = same && ET.legalPlay(p, all).ok;
      if (same && !pay) note = `You can’t pay for ${all.length > 2 ? "all of those" : "both"}, so this swaps to ${c.name}.`;
      sel = new Set(pay ? all : [i]); sfx("select"); app.haptic(8);
    }
    showPlay(note);
  }
  const chosen = () => [...sel].sort((a, b) => a - b);
  function showPlay(note) {
    fanHand(); markHand(); const p = me();
    if (!ET.legalSets(p).length) {
      say(line("Nothing you can play", p.hand.length ? "You can’t pay for any of these. Your hand is discarded and you sit this round out." : "Your hand is empty, so you sit this round out."), "bad");
      return setAct(button(p.hand.length ? "Discard hand" : "Sit out", { cls: "danger", fn: go }));
    }
    if (!sel.size) {
      const pair = ET.legalSets(p).find(s => s.length > 1), combo = pair && INFO[p.hand[pair[0]]].fac;   // that you can pay for
      say(line("Choose a card", combo ? `Your ${combo} cards can be played together.` : "Cards of the same faction can be played together."));
      return setAct(button("Play", { disabled: true, fn: go }));
    }
    const cards = chosen().map(i => hand[i].name), d = describe(cards, p, ET.rivalsOf(g, p), hand.length - cards.length), chips = [];
    const chip = (icon, text, cls) => chips.push(`<span class="chip ${cls}">${icon}${text}</span>`);
    if (d.cost) chip(stat("gold"), `Cost ${d.cost}`, "c-cost");
    if (d.strikes) chip(moveIcon("Strike"), d.total ? `${d.total} damage` : "No damage", d.total ? "c-strike" : "c-none");
    if (d.shield) chip(moveIcon("Shield"), "Blocks", "c-shield");
    if (d.gold) chip(stat("gold"), `+${d.gold}`, "c-gold");
    if (d.heal) chip(stat("heart"), `+${d.heal}`, "c-heal");
    const base = cards.length === 1 && ![...d.good, ...d.bad, ...d.after, ...d.throne].length ? { Strike: "Every other lord without a Shield loses 1 heart.", Shield: "No Strike can hurt you, except an Assassin.", Gather: "Safe gold, but Strikes can hit you." }[INFO[cards[0]].move] : "";
    const words = [note && `<em>${esc(note)}</em>`, ...d.throne.map(t => `<strong>${esc(t)}</strong>`), ...d.bad.map(t => `<u>${esc(t)}</u>`), esc([...d.good, base, ...d.after].filter(Boolean).join(" "))].filter(Boolean).join(" ");
    say(`<div class="chips">${chips.join("")}</div><p>${words}</p>`, "play"); speak(`${list(cards)}. ${chips.map(c => c.replace(/<[^>]+>/g, "")).join(", ")}. ${sayIn.lastChild.textContent}`);
    setAct(button(cards.length > 1 ? `Play ${cards.length} cards` : "Play", { fn: go }));
  }
  function showDiscard() {
    fanHand(); markHand(); const by = uniq(chosen().map(i => hand[i].name).filter(c => c in ET.DISCARD));
    say(line(need > 1 ? `Choose ${need} cards to discard` : "Choose a card to discard", `${esc(list(by))} make${by.length > 1 ? "" : "s"} you discard ${need > 1 ? `${need} cards` : "one card"} from the rest of your hand.`), "ask");
    setAct(button("Back", { cls: "bt-back", name: "back", fn: back }), button("Discard", { disabled: picks.length < need, fn: go }));
  }
  function back() { sfx("deselect"); picks = []; setPhase("choose"); showPlay(); }
  // the main button: on to the discard, or lock it in
  function go() {
    const p = me(); if (!p || (phase !== "choose" && phase !== "discard")) return; const idxs = chosen();
    if (!idxs.length) return ET.legalSets(p).length ? undefined : lock([], {});
    const cards = idxs.map(i => hand[i].name), rest = hand.map((_, i) => i).filter(i => !sel.has(i)), wants = cards.filter(c => c in ET.DISCARD);
    if (phase === "choose") {
      need = Math.min(wants.length, rest.length);
      if (need && need < rest.length) { picks = []; sfx("tap"); setPhase("discard"); return showDiscard(); }
      picks = rest.slice(0, need);   // no real choice: everything left goes
    } else if (picks.length < need) return;
    const out = {}, seen = {}; let k = 0;
    for (const c of wants) { seen[c] = (seen[c] || 0) + 1; if (k < picks.length) out[ET.discardKey(c, seen[c])] = [rest.indexOf(picks[k++])]; }
    lock(idxs, out);
  }
  async function sure(title, text, yes) {
    asking = true; const a = await app.modal(`<h2>${esc(title)}</h2><p>${esc(text)}</p><div class="bt-row"><button class="btn" type="button" data-close="no">Go back</button><button class="btn primary" type="button" data-close="yes" autofocus>${yes}</button></div>`, { cls: "panel bt-ask" }); asking = false; return a === "yes" && !dead;
  }
  async function lock(idxs, out) {
    if (asking) return;
    if (app.settings.get("confirmPlay")) {
      const was = phase, drop = idxs.length && picks.length ? ` and discard ${list(picks.map(i => hand[i].name))}` : "";
      if (!await sure(idxs.length ? `Play ${list(idxs.map(i => hand[i].name))}${drop}?` : hand.length ? "Discard your hand?" : "Sit this round out?", "You can’t change it once it’s on the table.", "Lock it in") || phase !== was) return;
    }
    const from = idxs.map(i => box(hand[i].el)), names = idxs.map(i => hand[i].name);
    if (session.submitPlay({ idxs, picks: out }) === false) return;   // a lesson may turn a play down
    sfx("lock"); app.haptic(18); setStatus(seat, "Locked in"); hand = hand.filter((_, i) => !idxs.includes(i)); sel = new Set(); picks = []; setAct();
    say(line("Locked in", esc(waitWords() || "The others are choosing."))); seats[seat].hand = hand.length; counts(seat); setPhase("locked"); fanHand(); markHand();
    laying = laySpot(seat, names, from).then(els => { locked = els; laying = null; });
  }

  // ---------- cards on the table ----------
  const boxOf = el => { const r = el?.getBoundingClientRect?.(); return r && r.width > 1 ? { x: r.left, y: r.top, w: r.width, h: r.height } : null; };
  const box = el => boxOf(el?.querySelector?.(".card-obj") || el);
  const done = (a, max) => Promise.race([a.finished.catch(() => {}), new Promise(r => setTimeout(r, max))]);
  // the biggest way to lay k cards in a play spot: side by side, or stepped down so the top half of each shows
  function arrangeSpot(i) {
    const els = plays[i], r = lay.spot[i], w0 = r?.w; if (!r || !els?.length) return []; const k = els.length, h = r.h - (k > 1 && w0 < 150 ? 36 : 20), w = w0, most = lay.shape !== "tall" ? 150 : lay.W >= 640 ? 170 : 130;
    const a = Math.min(h / RATIO, w / (1 + .64 * (k - 1)), most), b = k > 1 ? Math.min(w * .92, h / (1 + .6 * (k - 1)) / RATIO, most) : 0, down = b > a * 1.12, cw = Math.max(34, down ? b : a), ch = cw * RATIO;
    const step = down ? ch * .6 : k > 1 ? Math.min(cw + 8, (w - cw) / (k - 1)) : 0, wide = down ? cw : cw + step * (k - 1), high = down ? ch + step * (k - 1) : ch, y0 = +i === seat && !r.cell ? h - high : 0, x0 = (w - wide) / 2;
    seats[i].names.style.top = Math.round(y0 + high + 3) + "px";
    return els.map((el, j) => { const x = x0 + (down ? 0 : j * step), y = y0 + (down ? j * step : 0); el.style.setProperty("--card-w", cw.toFixed(1) + "px"); el.style.left = x.toFixed(1) + "px"; el.style.top = y.toFixed(1) + "px"; el.style.zIndex = j + 1; return { x: x + r.x, y: y + r.y, w: cw, h: ch }; });
  }
  async function laySpot(i, cards, from) {
    const s = seats[i]; if (!s) return []; for (const el of plays[i] || []) el.remove(); s.names.textContent = "";
    const els = plays[i] = cards.map(() => { const el = mkBack(null, {}); el.classList.add("bt-laid"); s.spot.append(el); return el; }), at = arrangeSpot(i); if (still()) return els;
    const o = bt.getBoundingClientRect(), src = boxOf(s.el.querySelector(i === seat ? ".bt-face" : ".bt-counts")) || boxOf(s.el);
    await Promise.all(els.map((el, j) => {
      const own = from?.[j], f = own || src; if (!f) return; const a = at[j], dx = f.x + f.w / 2 - o.left - a.x - a.w / 2, dy = f.y + f.h / 2 - o.top - a.y - a.h / 2;
      return done(el.animate([{ transform: `translate(${dx}px,${dy}px) scale(${own ? f.w / a.w : .3}) rotate(${own ? 0 : j % 2 ? 14 : -14}deg)`, opacity: own ? 1 : .2 }, { transform: "none", opacity: 1 }], { duration: 330 / rate(), delay: j * 45 / rate(), easing: "cubic-bezier(.2,.8,.25,1)", fill: "backwards" }), 900);
    }));
    return els;
  }
  // the cards have no printed names, so once they're face up their names go beneath
  function nameSpot(i) { if (seats[i]) seats[i].names.textContent = (plays[i] || []).map(e => e.dataset.card).filter(Boolean).map(n => n.replace(/^The /, "")).join(" + "); }
  async function clearPlays() {
    const was = plays; plays = {}; locked = [];
    await Promise.all(Object.keys(was).flatMap(k => {
      const to = boxOf(seats[k]?.el.querySelector(".bt-disc")); if (seats[k]) seats[k].names.textContent = "";
      return was[k].map((el, j) => { const f = box(el); if (still() || !f || !to || el.style.visibility === "hidden") return; return done(el.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${to.x + to.w / 2 - f.x - f.w / 2}px,${to.y + to.h / 2 - f.y - f.h / 2}px) scale(${Math.max(.15, to.w / f.w)})`, opacity: .5 }], { duration: 280 / rate(), delay: j * 30, easing: "cubic-bezier(.5,0,.8,.6)", fill: "forwards" }), 500); });
    }));
    for (const k in was) for (const el of was[k]) el.remove();
  }
  // one card travelling over the table, above everything else
  async function travel(el, from, to, { ms = 360, delay = 0, rot = 0, keep } = {}) {
    if (from && to) {
      const o = bt.getBoundingClientRect(); el.style.setProperty("--card-w", to.w + "px"); el.style.left = to.x - o.left + "px"; el.style.top = to.y - o.top + "px"; fly.append(el);
      if (!still()) await done(el.animate([{ transform: `translate(${from.x + from.w / 2 - to.x - to.w / 2}px,${from.y + from.h / 2 - to.y - to.h / 2}px) scale(${from.w / to.w}) rotate(${rot}deg)` }, { transform: "none" }], { duration: ms / rate(), delay: delay / rate(), easing: "cubic-bezier(.3,.7,.25,1)", fill: "backwards" }), ms + delay + 300);
    }
    if (!keep) el.remove(); return el;
  }

  // ---------- the stage the reveal plays on ----------
  const stage = {
    seatEl: i => seats[i]?.el, heartsEl: i => seats[i]?.el.querySelector(".hearts"), goldEl: i => seats[i]?.el.querySelector(".gold"), discEl: i => seats[i]?.el.querySelector(".bt-disc"),
    deckEl: f => decks[f], goneEl: () => gone, centre: () => sayEl, setHearts: (i, n) => setHearts(i, n), setGold: (i, n) => setGold(i, n), setMood: (i, m) => { if (!seats[i]?.out) setMood(i, m); },
    caption: (t, tone) => say(line("", esc(t)), "tell " + (tone || "")),
    async layCards(i, cards) {
      if (!seats[i]) return []; if (laying) await laying;
      if (i === seat && locked.length === cards.length && locked.every(e => e.isConnected)) return locked;
      if (i !== seat) { seats[i].hand = Math.max(0, seats[i].hand - cards.length); counts(i); }
      return laySpot(i, cards);
    },
    clearPlays, knockout(i) { const s = seats[i]; if (!s) return; setMood(i, "out"); s.out = true; s.el.classList.add("out"); label(i); },
  };

  // ---------- the round ----------
  on.start = async () => {
    build(); seedLog(); say(g.round > 1 ? line("The game goes on") : line("The hall is ready", "Be the last lord standing, or win with a Throne.")); music(); if (g.round === 1) later(500, () => bark("intro", .8));
    if (iPlay() && !still()) await dealTo(me().hand, 0);
  };
  on.choose = async () => {
    watching = false; g = session.g; if (seat !== session.seat || !seats[seat]) build(); for (const el of plays[seat] || []) el.remove(); delete plays[seat]; locked = []; sync(g); sel = new Set(); picks = []; setPhase("choose"); setHand(me().hand); showPlay(); music();
    speak(`Round ${g.round}. ${news} Choose a card.`); if (session.mode !== "hotseat") for (const k in seats) if (+k !== seat && !seats[k].out) {
      setStatus(+k, "Choosing"); const r = g.round; if (session.mode !== "online") later(500 + Math.random() * 2600, () => { if (phase === "choose" && g.round === r && seats[k]?.status === "Choosing") setStatus(+k, "Ready"); });
    }
    bark("taunt", .12); if (app.byKey && !modalUp() && !document.querySelector(".coach:not([hidden])")) hand[0]?.el.focus({ preventScroll: true });
  };
  on.spectate = async () => { g = session.g; if (seat !== session.seat || !Object.keys(seats).length) build(); watching = true; sync(g); setHand([]); setPhase("spectate"); music(); showWatch(); await sleep(700); };
  // out of the game: watch, hurry it along, or leave. Always there, as computer lords can circle each other for a long time
  function showWatch() {
    say(line(seat >= 0 ? "You’re out" : "The game goes on", "The other lords play on."));
    if (act.querySelector("[data-act=fast]")) return; const f = button(session.fast ? "Slower" : "Faster", { cls: "", name: "fast", fn: () => { session.fast = !session.fast; sfx("tap"); f.textContent = session.fast ? "Slower" : "Faster"; } });
    setAct(f, button("Leave", { cls: "", name: "leave", fn: () => { sfx("tap"); openMenu(); } }));
  }
  on.reveal = async ({ before, reveal }) => {
    // session.g is already resolved. Until the cards are cleared away, everything on screen (plates, piles, sheets) is drawn from `before`
    closeOwn(); if (!Object.keys(seats).length) build(); if (phase === "choose" || phase === "discard") { say(""); sel = new Set(); picks = []; } g = before; sync(g); clearStatus(); if (!watching) setAct();
    if (seat >= 0) { seats[seat].hand -= reveal.rows.find(x => x.id === seat)?.cards.length || 0; counts(seat); }
    if (laying) await laying; if (dead) return;
    const ready = phase === "locked"; setPhase("reveal"); await (ready ? sleep(120) : settle()); if (dead) return;
    const play = app.parts.reveal?.playReveal; let ok = false;
    if (play) try { await play({ app, session, before, reveal, stage, speed: rate() }); ok = true; } catch (err) { console.error("reveal", err); }
    if (dead) return; if (!ok) { for (const r of reveal.rows) { setHearts(r.id, r.h1); setGold(r.id, r.g1); if (r.out) stage.knockout(r.id); } await sleep(1200); }
    if (Object.keys(plays).length) await clearPlays(); if (dead) return;
    g = session.g; sync(g); rounds.push({ round: reveal.round, rows: reveal.rows, buys: null }); news = roundWords(reveal); speak(news); if (g.phase === "over") return;
    if (seat >= 0 && !g.players[seat].alive) watching = true;
    setPhase(watching ? "spectate" : "wait"); setHand(iPlay() ? me().hand : []); if (watching) showWatch(); else say(line("", esc(news))); await sleep(still() ? 600 : 300); remark(reveal);
  };
  // the round in a sentence or two, from where you sit
  function roundWords(r) {
    const mine = r.rows.find(x => x.id === seat), out = r.rows.filter(x => x.out && x.id !== seat).map(x => nameOf(x.id)), bits = [], ev = r.events || [];
    if (mine?.out) bits.push("You were knocked out.");
    else if (mine) {
      const dh = mine.h1 - mine.h0, dg = mine.g1 - mine.g0, a = [], gain = d => d < 0 ? "lost" : "gained";
      if (dh) a.push(`${gain(dh)} ${plural(Math.abs(dh), "heart")}`); if (dg) a.push(`${dh && gain(dh) === gain(dg) ? "" : gain(dg) + " "}${Math.abs(dg)} gold`); if (a.length) bits.push(`You ${a.join(" and ")}.`);
      const by = uniq(ev.filter(e => e.type === "hit" && e.to === seat).map(e => nameOf(e.from))), hit = uniq(ev.filter(e => e.type === "hit" && e.from === seat).map(e => nameOf(e.to))), blk = uniq(ev.filter(e => e.type === "block" && e.to === seat).map(e => nameOf(e.from)));
      if (by.length) bits.push(`${list(by)} struck you.`); else if (blk.length) bits.push(`You blocked ${list(blk)}.`); if (hit.length) bits.push(`You struck ${hit.length > 2 ? plural(hit.length, "lord") : list(hit)}.`);
    }
    if (out.length) bits.push(`${list(out)} ${out.length > 1 ? "are" : "is"} out.`);
    return bits.join(" ") || (mine ? "Your hearts and gold are unchanged." : "No lord fell.");
  }
  on.buy = async () => {
    watching = false; g = session.g; if (seat !== session.seat || !seats[seat]) build(); sync(g); setPhase("buy"); setHand(me().hand); markHand();
    say(line("Buy a card?", `2 gold for the top card of a deck. You have ${me().g}.`), "ask"); setAct(button("Don’t buy", { cls: "", name: "nobuy", fn: () => buy(null) })); speak(`${news} Buy a card? 2 gold for the top card of a deck.`);
    sfx("turn"); if (app.byKey && !modalUp()) decks[FACTIONS.find(f => g.decks[f].length)]?.focus({ preventScroll: true });
  };
  function tapDeck(f) {
    const n = g.decks[f].length; if (phase === "buy") return n ? buy(f) : refuse(decks[f], `The ${f} deck is empty.`);
    sfx("tap"); say(line(`${f} deck`, n ? `${plural(n, "card")} left, face down. After each round you may buy the top one for 2 gold.` : "This deck is empty."), "", 3400);
  }
  async function buy(f) {
    if (phase !== "buy" || asking) return;
    if (f && app.settings.get("confirmPlay") && (!await sure(`Buy the top ${f} card?`, `It costs 2 gold. You have ${me().g}.`, "Buy it") || phase !== "buy")) return;
    if (session.submitBuy(f) === false) return; sfx(f ? "buy" : "tap"); app.haptic(12); phase = bt.dataset.phase = "bought"; setAct(); say(line(f ? `Buying from ${f}` : "You keep your gold", esc(statusText)));
  }
  on.bought = async e => {
    closeOwn(); g = session.g; const log = e.log || [], mine = seat >= 0 ? log.filter(b => b.id === seat) : [], others = log.filter(b => !mine.includes(b));
    if (rounds.length) rounds[rounds.length - 1].buys = log.map(b => ({ id: b.id, fac: b.fac }));
    for (const b of log) { bought[b.id] ||= {}; bought[b.id][b.fac] = (bought[b.id][b.fac] || 0) + 1; }
    clearStatus(); for (const f of FACTIONS) deckCount(f, g.decks[f].length);
    const go1 = others.map(async (b, k) => {
      const s = seats[b.id], to = boxOf(s?.el.querySelector(".bt-face")), from = box(decks[b.fac]); if (!s) return; setGold(b.id, g.players[b.id].g); sfx("deal", { pitch: 1 + k * .04 });
      if (to && from) { const w = Math.min(from.w, 40); await travel(mkBack(b.fac), from, { x: to.x + to.w / 2 - w / 2, y: to.y + to.h / 2 - w * RATIO / 2, w, h: w * RATIO }, { ms: 460, delay: k * 90 }); }
      if (dead) return; s.hand = g.players[b.id].hand.length; counts(b.id); const m = tag("i", "bt-flag", facIcon(b.fac)); m.dataset.fac = b.fac; s.el.append(m); later(2600 / rate(), () => m.remove());
    });
    if (others.length && !mine.length) say(line("", esc(buyWords(others))));
    if (mine.length) { setGold(seat, me().g); for (const b of mine) await arrive(b); if (others.length && !dead) say(line("", esc(buyWords(others)))); }
    await Promise.all(go1); if (dead) return;
    if (e.missed?.length) { say(line("", e.missed.map(m => `${esc(m.id === seat ? "You" : nameOf(m.id))} missed out: the ${esc(m.fac)} deck ran out. The gold is kept.`).join(" "))); await sleep(1700); }
    for (const k in seats) { seats[k].hand = g.players[k].hand.length; counts(+k); } await sleep(others.length ? 700 : 150);
  };
  const buyWords = a => { const by = {}; for (const b of a) (by[b.fac] ||= []).push(nameOf(b.id)); return Object.keys(by).map(f => `${by[f].length > 2 ? plural(by[f].length, "lord") : list(by[f])} bought from ${f}.`).join(" "); };
  // your new card: up from the deck, turned over for you, then into your hand
  async function arrive(b) {
    const o = bt.getBoundingClientRect(), { W, H } = lay, w = Math.min(W * .56, (H - 150) * .6 / RATIO, 260), h = w * RATIO, el = mkBack(b.fac), to = { x: o.left + (W - w) / 2, y: o.top + Math.max(16, (H - h - 90) / 2), w, h }, veil = tag("div", "bt-veil"); bt.append(veil);
    await travel(el, box(decks[b.fac]), to, { ms: 420, keep: true }); if (dead) return;
    sfx(INFO[b.card].throne ? "throne" : "flip"); await attempt(() => C.flip(el, b.card, 420 / rate())); if (dead) return;
    const words = attempt(() => C.cardText(b.card), ""), note = tag("div", "bt-new"); note.append(txt("b", "", b.card), txt("span", "", words)); note.style.top = to.y - o.top + h + 10 + "px"; bt.append(note);
    if (INFO[b.card].throne) attempt(() => { app.fx.spark(el, "#f0d68a"); }); speak(`You bought ${b.card}. ${words}`); say(line("", `You bought ${esc(b.card)}.`));
    await new Promise(r => { let t = 0; const end = () => { clearTimeout(t); removeEventListener("pointerdown", end, true); removeEventListener("keydown", end, true); r(); }; t = setTimeout(end, Math.max(900, 2400 / rate())); setTimeout(() => { addEventListener("pointerdown", end, true); addEventListener("keydown", end, true); }, 250); });
    note.remove(); veil.remove(); if (dead) return;
    setHand(me().hand.slice()); const c = hand[hand.length - 1]; c.el.style.opacity = 0; void handEl.offsetWidth; const land = box(c.el);
    if (land && !still()) await done(el.animate([{ transform: "none" }, { transform: `translate(${land.x + land.w / 2 - to.x - w / 2}px,${land.y + land.h / 2 - to.y - h / 2}px) scale(${land.w / w})` }], { duration: 320 / rate(), easing: "cubic-bezier(.4,0,.3,1)", fill: "forwards" }), 700);
    c.el.style.opacity = ""; el.remove(); sfx("deal"); markHand();
  }
  on.draw = async ({ before }) => {
    g = session.g; clearStatus(); const was = seat >= 0 ? before.players[seat] : null; setPhase(watching ? "spectate" : "wait"); if (!watching) setAct();
    for (const f of FACTIONS) deckCount(f, g.decks[f].length); roundNo(g.round); if (!still()) bump($(".bt-round"), true);
    const take = k => { const p = g.players[k]; Object.assign(seats[k], { hand: p.hand.length, deck: p.deck.length, disc: p.disc.slice() }); counts(+k); };
    for (const k in seats) if (+k !== seat) take(k);
    if (!was?.alive) return sleep(300);
    if (news) say(line("", esc(news))); const kept = was.hand.length, fresh = me().hand.length - kept, s = seats[seat];
    if (was.deck.length < fresh && was.disc.length) {
      const from = boxOf(s.el.querySelector(".bt-disc")), to = boxOf(s.el.querySelector(".c-deck")); sfx("shuffle"); say(line("", "Your discard pile is shuffled into your deck."));
      if (still() || !from || !to) await sleep(500); else await Promise.all([0, 1, 2, 3, 4].slice(0, was.disc.length).map(k => travel(mkBack(null), from, { x: to.x, y: to.y - 8, w: 28, h: 28 * RATIO }, { ms: 380, delay: k * 70, rot: k % 2 ? 40 : -40 })));
      if (dead) return; s.disc = []; s.deck = was.deck.length + was.disc.length; counts(seat);
    }
    await dealTo(me().hand, kept); if (!dead) take(seat);
  };
  // deal the cards after the first `kept` from your deck into your hand
  async function dealTo(names, kept) {
    setPhase("wait"); setHand(names.slice()); const fresh = hand.slice(kept), from = boxOf(seats[seat]?.el.querySelector(".c-deck")); if (!fresh.length) return; if (still() || !from) return sleep(200);
    for (const c of fresh) c.el.style.opacity = 0; await settle(); if (dead) return;
    await Promise.all(fresh.map(async (c, k) => {
      const to = box(c.el), el = mkBack(null); later(k * 90 / rate(), () => sfx("deal", { pitch: 1 + k * .06 }));
      if (to) { await travel(el, from, to, { ms: 330, delay: k * 90, rot: -18, keep: true }); if (dead) return; await attempt(() => C.flip(el, c.name, 240 / rate())); }
      c.el.style.opacity = ""; el.remove();
    }));
  }
  const waitWords = () => statusText.replace(/^Locked in\.\s*/, "");   // the heading says it already
  on.status = e => { statusText = e.text || ""; for (const k in e.seats || {}) setStatus(+k, e.seats[k]); if (statusText && ["locked", "bought", "wait"].includes(phase)) say(phase === "locked" ? line("Locked in", esc(waitWords())) : line("", esc(statusText))); };
  // someone else is looking now (or everyone: -1)
  on.seat = () => { watching = false; laying = null; phase = bt.dataset.phase = "wait"; setAct(); say(""); build(); setHand(iPlay() ? me().hand : []); speak(""); };
  on.resync = e => {
    closeOwn(); laying = null; watching = false; phase = bt.dataset.phase = "wait"; bubbleOff?.(); build(); if (e?.fresh) { rounds = []; bought = {}; news = ""; seedLog(); } clearStatus(); music(); const p = me(), ask = session.ask?.kind;
    if (p && !p.alive) { watching = true; setPhase("spectate"); return showWatch(); }
    if (g.phase === "buy" && ask === "buy") return on.buy(); if (g.phase === "choose" && ask === "play") return on.choose();
    setHand(p ? p.hand : []); setAct(); say(line("", esc(statusText)));
  };
  on.handoff = e => new Promise(res => {
    const c = tag("div", "bt-cover", `<div class="bt-cover-face">${face(e.seat, "calm")}</div><p>Pass the device to</p><h2></h2><p class="sub">Everyone else, look away.</p>`), b = button("I’m ready", { name: "ready", fn: () => { b.onclick = null; sfx("tap"); app.haptic(); c.classList.add("go"); setTimeout(() => c.remove(), still() ? 0 : 280); res(); } });
    c.dataset.noskip = ""; c.querySelector("h2").textContent = nameOf(e.seat); c.append(b); bt.querySelector(".bt-cover")?.remove(); bt.append(c); sfx("turn"); b.focus({ preventScroll: true });
  });
  on.over = async e => {
    if (ending) return; ending = true; closeOwn(); bubbleOff?.(); g = session.g; if (seat !== session.seat) build(); const w = e.winner || g.winner, won = seat >= 0 && w.ids.includes(seat), many = w.ids.length > 1, fac = w.card ? INFO[w.card].fac : meta(w.ids[0]).faction || "Chest", glad = seat < 0 || won;
    watching = false; setAct(); setHand([]); setPhase("over"); clearStatus(); await settle(); if (dead) return;
    for (const k in seats) { const win = w.ids.includes(+k); seats[k].el.classList.add(win ? "won" : "lost"); if (win) setMood(+k, "smug"); }
    attempt(() => { app.scene.set(glad ? "victory" : "defeat"); app.scene.pulse("throne"); app.audio.music(glad ? "victory" : "defeat"); }); sfx(glad ? "win" : "lose");
    const who = list(w.ids.map(i => i === seat ? "you" : nameOf(i))), title = many ? (won ? "You share the throne" : "The throne is shared") : won ? "The throne is yours" : `${nameOf(w.id)} takes the throne`;
    const how = String(w.how || "won"), text = /fell together/.test(how) ? `The last lords fell together, and ${who} had ${many ? "the same gold" : "the most gold"}.` : many ? `${cap(who)} ${w.ids.length > 2 ? "all" : "both"} won this round with the same gold.` : /last lord standing/.test(how) ? (won ? "You are the last lord standing." : `Every other lord fell. ${nameOf(w.id)} is the last one standing.`) : won ? `You ${how}.` : `${nameOf(w.id)} ${how}.`;
    await Promise.race([Promise.all(w.ids.map(i => attempt(() => app.fx.crown(seats[i].el.querySelector(".bt-face"), fac)))), sleep(1000)]); if (dead) return;
    const end = tag("div", "bt-end", `<div class="bt-end-art"></div><div class="bt-end-words"><h2></h2><p></p></div>`); end.dataset.fac = fac; end.classList.toggle("won", glad); put(end, lay.end); let left = false;
    if (w.card) end.firstChild.append(mkCard(w.card)); else end.firstChild.innerHTML = `<div class="bt-crown">${stat("crown")}</div>`;
    end.querySelector("h2").textContent = title; end.querySelector("p").textContent = text; const b = button("Continue", { name: "continue", fn: () => { if (left) return; left = true; sfx("tap"); onEnd?.({ session, winner: w, won, tie: !!w.tie }); } }); end.lastChild.append(b); bt.append(end); speak(`${title}. ${text}`);
    if (!modalUp()) b.focus({ preventScroll: true }); if (won) attempt(() => { app.fx.confetti(); });
    const other = w.ids.find(i => i !== seat && meta(i).rosterId); if (other != null) later(700, () => bark("win", 1, other));
  };

  // ---------- the mood of the hall ----------
  function music() {
    const live = g.players.filter(p => p.alive), h = live.map(p => p.h).sort((a, b) => b - a), lead = h.length > 1 ? h[0] - h[1] : 0, p = me();
    const seen = c => live.some(q => q.disc.includes(c));   // a Throne lying in a discard pile is public
    const tense = (p?.alive && p.h <= 1) || (live.length === 2 && g.players.length > 2) || live.some(q => q.g >= (seen("The Chest Throne") ? 11 : 14)) || lead >= (seen("The Castle Throne") ? 2 : 3);
    const m = session.battle?.mood || "table"; if (mood !== m) { mood = m; attempt(() => { app.scene.set(m); }); } attempt(() => { app.audio.music(tense ? "tension" : "table"); });
  }

  // ---------- a word from the rivals: one bubble at a time, and not often ----------
  let barks = null; import("./barks.js").then(m => { barks = m; }).catch(() => {});
  function bark(occasion, chance, who) {
    if (dead || session.mode === "tutorial" || !barks?.bark || bubbleOff || Math.random() > chance || (occasion !== "win" && performance.now() - lastBark < 14000)) return;
    const can = Object.keys(seats).map(Number).filter(i => i !== seat && meta(i).rosterId && !seats[i].out), i = who ?? can[Math.floor(Math.random() * can.length)]; if (!seats[i]) return;
    const text = attempt(() => barks.bark(meta(i).rosterId, occasion), null); if (!text) return; lastBark = performance.now();
    const b = txt("div", "bt-bark", text); bt.append(b); const f = boxOf(seats[i].el.querySelector(".bt-face")) || boxOf(seats[i].el), o = bt.getBoundingClientRect(), w = b.offsetWidth, mx = f.x - o.left + f.w / 2, x = clamp(mx - w / 2, 6, lay.W - w - 6);
    b.style.left = x + "px"; b.style.top = f.y - o.top + f.h + 6 + "px"; b.style.setProperty("--tip", clamp(mx - x, 14, w - 14) + "px");
    const t = setTimeout(() => bubbleOff?.(), 2800); timers.add(t); bubbleOff = () => { clearTimeout(t); b.remove(); bubbleOff = null; };
  }
  function remark(r) {
    const lord = i => i !== seat && !!meta(i).rosterId, row = f => r.rows.find(x => lord(x.id) && f(x))?.id, ev = r.events || [];
    for (const [who, what, chance] of [[row(x => x.out), "out", .8], [row(x => x.cards.some(c => INFO[c].throne)), "throne", .7], [ev.find(e => e.type === "hit" && e.to === seat && !e.pierce && lord(e.from))?.from, "hit", .4], [row(x => x.taken && !x.out), "hurt", .35],
      [ev.find(e => e.type === "block" && e.from === seat && lord(e.to))?.to, "block", .4], [row(x => x.g1 >= 10), "rich", .25]]) if (who != null) return bark(what, chance, who);
  }

  // ---------- sheets ----------
  let own = false;
  const sheet = d => { own = true; d.append(tag("div", "bt-foot", `<button type="button" class="btn" data-close="ok">Close</button>`)); return app.modal(d, { cls: "sheet bt-sheet" }).then(() => { own = false; }); };
  const closeOwn = () => { if (own || asking) app.closeModal(); };   // our sheets, and a question that is no longer open
  function cardsInto(d, names, none) {
    if (!names.length) return d.append(txt("p", "", none)); const box = tag("div", "bt-grid"), by = new Map(); for (const n of names) by.set(n, (by.get(n) || 0) + 1);
    for (const [n, k] of by) { const el = mkCard(n, { button: true, caption: true }); el.onclick = () => { sfx("tap"); attempt(() => { C.inspect(n, app); }); }; if (k > 1) { el.append(txt("span", "bt-x", `×${k}`)); el.setAttribute("aria-label", `${k} copies. ${el.getAttribute("aria-label")}`); } box.append(el); }
    d.append(box);
  }
  function pileSheet(title, names, none) { const d = tag("div"); d.append(txt("h2", "", title + (names.length ? ` (${names.length})` : ""))); cardsInto(d, names, none); return sheet(d); }
  function seatSheet(i) {
    const p = g.players[i], m = meta(i), s = seats[i], d = tag("div"), last = rounds[rounds.length - 1], row = last?.rows.find(r => r.id === i), b = bought[i] || {};
    d.innerHTML = `<div class="bt-who"><div class="bt-who-face">${face(i, s.out ? "out" : "calm")}</div><div><h2></h2><p class="ep"></p></div></div>
      <div class="bt-stats"><span class="h">${stat("heart")} ${plural(s.h, "heart")}</span><span class="g">${stat("gold")} ${s.g} gold</span><span>${ICON.hand} ${s.hand} in hand</span><span>${ICON.deck} ${s.deck} in deck</span></div>
      <p class="bt-bought"><b>Cards bought</b> ${FACTIONS.filter(f => b[f]).map(f => `<span data-fac="${f}">${facIcon(f)} ${b[f]} ${f}</span>`).join("") || "none yet"}</p>`;
    d.querySelector("h2").textContent = nameOf(i) + (i === seat ? " (you)" : ""); d.querySelector(".ep").textContent = [m.epithet, s.out && "Out of the game"].filter(Boolean).join(". ");
    if (row) d.append(txt("p", "", `Last round: played ${row.cards.length ? list(row.cards) : "nothing"}.`));
    d.append(txt("h3", "", `Discard pile (${p.disc.length})`)); cardsInto(d, p.disc, "Empty.");
    if (i === seat && p.deck.length) { d.append(txt("h3", "", `Your deck, in no particular order (${p.deck.length})`)); cardsInto(d, [...p.deck].sort(), ""); }
    return sheet(d);
  }
  // after a restored game the last round is known; what each lord bought is public, so count it from the cards they own
  function seedLog() { const r = g.reveal; if (r && !rounds.length) rounds.push({ round: r.round, rows: r.rows, buys: (g.buyLog || []).map(b => ({ id: b.id, fac: b.fac })) }); for (const p of g.players) { const c = bought[p.id] = {}; for (const n of ET.owned(p)) if (INFO[n] && !INFO[n].start) c[INFO[n].fac] = (c[INFO[n].fac] || 0) + 1; } }
  function openLog() {
    const d = tag("div", "", `<h2>What happened</h2>`); if (!rounds.length) d.append(txt("p", "", "Nothing yet. Each round is written down here."));
    const ch = (a, b, icon, cls) => `<span class="${cls} ${a === b ? "same" : a < b ? "up" : "down"}">${stat(icon)} ${a === b ? b : `${a} to ${b}`}</span>`;
    for (const r of [...rounds].reverse()) {
      const sec = tag("section", "bt-rlog"); sec.append(txt("h3", "", `Round ${r.round}`));
      for (const x of r.rows) {
        const row = tag("div", "bt-lrow", `<div class="bt-lface">${face(x.id, x.out ? "out" : "calm")}</div><div><p class="n"><b></b></p><p class="d">${ch(x.h0, x.h1, "heart", "h")}${ch(x.g0, x.g1, "gold", "g")}</p><p class="w"></p></div>`);
        row.querySelector("b").textContent = x.id === seat ? "You" : nameOf(x.id); row.querySelector(".n").append(x.cards.length ? ` played ${list(x.cards)}` : " played nothing");
        const mine = seat >= 0 ? g.players[seat].name + "'s " : "\0", mineIn = t => { const at = t.startsWith("blocked ") ? 8 : 0; return t.startsWith(mine, at) ? t.slice(0, at) + "your " + t.slice(at + mine.length) : t; }, why = [...x.notes, ...x.hits].map(t => cap(mineIn(String(t)))), b = (r.buys || []).filter(q => q.id === x.id); if (b.length) why.push(`Bought from ${list(b.map(q => q.fac))}`); row.querySelector(".w").textContent = why.length ? why.join(". ") + "." : ""; sec.append(row);
      }
      d.append(sec);
    }
    return sheet(d);
  }
  async function openMenu() {
    if (modalUp()) return; const o = app.parts.menus?.openPause; if (o) return o(app);
    if (await app.modal(`<h2>Paused</h2><div class="bt-row"><button class="btn primary" type="button" data-close="stay">Back to the game</button><button class="btn" type="button" data-close="leave">Leave</button></div>`, { cls: "panel bt-ask" }) === "leave") app.quit();
  }

  // ---------- keys, size, start ----------
  const key = e => {
    if (dead || e.repeat || e.ctrlKey || e.metaKey || e.altKey || modalUp() || e.target.closest?.("input,select,textarea")) return; const n = +e.key, picking = phase === "choose" || phase === "discard";
    if (e.key === "Escape") { e.preventDefault(); if (phase === "discard") back(); else if (phase === "choose" && sel.size) { sel = new Set(); sfx("deselect"); showPlay(); } else openMenu(); }
    else if (n >= 1 && n <= 8) { if (phase === "buy") FACTIONS[n - 1] && tapDeck(FACTIONS[n - 1]); else if (picking) tapCard(n - 1); }
    else if (e.key === "Enter" && picking) { const t = e.target.closest?.("button"); if ((!t || handEl.contains(t)) && (sel.size || !ET.legalSets(me()).length)) { e.preventDefault(); go(); } }
  };
  addEventListener("keydown", key);
  let raf = 0; const ro = new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { layout(true); const end = $(".bt-end"); if (end) put(end, lay.end); }); }); ro.observe(bt);
  attempt(() => { C.preload?.(); });
  const off = session.on(e => dead ? undefined : on[e.type]?.(e));
  session.start();
  return () => { dead = true; off?.(); removeEventListener("keydown", key); ro.disconnect(); cancelAnimationFrame(raf); for (const t of timers) clearTimeout(t); attempt(() => { C.FAN?.release?.(handEl); app.fx.clear(); }); };
}

export const screens = { battle: mount };

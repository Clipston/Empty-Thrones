// The cards as objects: faces, backs, the turn, the hand fan, the big view, and the engraved symbols.
// The faces are the designer's art and are never drawn over where there is text; names and help go beside them.
import ET from "./engine.js";

const { INFO, BASE, COPIES, FACTIONS } = ET;
export const RATIO = 669 / 440;                       // height / width of a card
const slug = name => name.toLowerCase().replace(/['’]/g, "").replace(/ /g, "-");
export const cardSrc = name => `cards/${slug(name)}.webp`;
export const backSrc = fac => `cards/back-${fac.toLowerCase()}.webp`;
const still = () => document.documentElement.classList.contains("still") || matchMedia("(prefers-reduced-motion:reduce)").matches;
const tag = (t, cls, html) => { const e = document.createElement(t); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

// ---------- symbols, after the engravings on the cards ----------
const svg = (body, cls = "") => `<svg class="ico ${cls}" viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true" focusable="false">${body}</svg>`;
const coinAt = (x, y, rx, ry, tilt) => `<g transform="translate(${x} ${y}) rotate(${tilt})"><ellipse rx="${rx}" ry="${ry}"/><ellipse rx="${rx * .62}" ry="${ry * .58}" fill="none" stroke="#000" stroke-opacity=".5" stroke-width=".7"/></g>`;
const MOVE_ART = {
  Strike: `<g transform="rotate(45 12 12)"><path d="M12-1.2 14 2.4V14h-4V2.4z"/><path d="M12-1.2 14 2.4V14h-2z" fill="#000" fill-opacity=".28"/><rect x="7" y="14.4" width="10" height="1.9" rx=".95"/><rect x="11.1" y="16.7" width="1.8" height="4.1" rx=".5"/><circle cx="12" cy="22.3" r="1.5"/></g><path d="M21.3 9.6c.6 6-2.9 11-8.6 12.8 4.5-3 7.2-7.3 8.6-12.8z"/>`,
  Shield: `<path d="M12 1.5c2.9 1.7 5.9 2.5 9 2.5 0 8.7-1.7 14.7-9 18.5C4.7 18.7 3 12.7 3 4c3.1 0 6.1-.8 9-2.5z"/><path d="M12 4c2.2 1.2 4.5 1.9 6.9 2.1-.2 6.8-1.8 11-6.9 14z" fill="#000" fill-opacity=".3"/><path d="M12 4c-2.2 1.2-4.5 1.9-6.9 2.1.2 6.8 1.8 11 6.9 14 5.1-3 6.7-7.2 6.9-14C16.5 5.9 14.2 5.2 12 4z" fill="none" stroke="#000" stroke-opacity=".45" stroke-width=".8"/>`,
  Gather: coinAt(12.6, 5.9, 5.3, 3.9, -8) + coinAt(18, 12, 5, 3.9, 12) + coinAt(12.9, 18, 5.2, 4, 10) + `<g stroke="#000" stroke-opacity=".35" stroke-width=".8">${coinAt(6.8, 11.9, 5.7, 4.5, -16)}</g>`,
};
const FAC_ART = {
  Helmet: `<path d="M12 .5 13 4c4 1.3 6.5 4.3 6.5 8.7v7.8L15.3 23.5V16.7L12.9 15v5.5h-1.8V15l-2.4 1.7v6.8L4.5 20.5v-7.8C4.5 8.3 7 5.3 11 4z"/><path d="M4.5 11.8h15v1.3h-15z" fill="#000" fill-opacity=".42"/><path d="M12 .5 13 4c4 1.3 6.5 4.3 6.5 8.7v7.8L15.3 23.5V16.7L12.9 15 12 15z" fill="#000" fill-opacity=".2"/>`,
  Castle: `<path fill-rule="evenodd" d="M2 2h1.8v1.7h1.3V2h1.8v1.7h1.3V2H10v5.6L8.8 9v1h1.1V8.6h1.3V10h1.6V8.6h1.3V10h1.1V9L14 7.6V2h1.8v1.7h1.3V2h1.8v1.7h1.3V2H22v5.6L20.9 9v10.5H22V22H2v-2.5h1.1V9L2 7.6zM9.3 22v-5.2a2.7 2.7 0 0 1 5.4 0V22zM5.6 11.2v2.6h1.2v-2.6zm11.6 0v2.6h1.2v-2.6z"/><path d="M10.7 14.6V22M12 14.1V22M13.3 14.6V22M9.3 17.6h5.4M9.3 19.8h5.4" stroke="currentColor" stroke-width=".6"/>`,
  Chest: `<path d="M2.6 10.8C2.6 6 5 3.5 8.5 3.5h7c3.5 0 5.9 2.5 5.9 7.3z"/><path fill-rule="evenodd" d="M2.6 11.9h18.8v8.4H2.6zm7.5 0v3.2a1.9 1.9 0 0 0 3.8 0v-3.2zM1.9 20.9h20.2v1.5H1.9z"/><path d="M12 11.9a1 1 0 0 1 .6 1.8l.3 1.6h-1.8l.3-1.6a1 1 0 0 1 .6-1.8z"/><path d="M5.3 4.7h1.5v15.6H5.3zM17.2 4.7h1.5v15.6h-1.5z" fill="#000" fill-opacity=".34"/>`,
};
const THRONE = `<path d="M12 .8l1.1 2.2 2.1 1 1-1.7.8 8.9H7l.8-8.9 1 1.7 2.1-1zM7 12.2h10v3.2H7zM3.5 11h2.7v4.4h11.6V11h2.7v5.4l-1 2.3.8 4.3h-2.6l-1.1-3.6H7.4L6.3 23H3.7l.8-4.3-1-2.3z"/>`;
const STAT_ART = {
  heart: `<path d="M12 21.5C5.5 16.6 2 13 2 8.4 2 5.2 4.4 3 7.2 3 9.2 3 11 4 12 5.8 13 4 14.8 3 16.8 3 19.6 3 22 5.2 22 8.4c0 4.6-3.5 8.2-10 13.1z"/><path d="M5 8.3c0-1.7 1.1-2.8 2.5-2.9" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.4" stroke-linecap="round"/>`,
  gold: `<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="7.3" fill="none" stroke="#000" stroke-opacity=".45" stroke-width="1.1"/><path d="M7.8 15.5 7.2 9l2.7 2.2L12 7.8l2.1 3.4L16.8 9l-.6 6.5z" fill="#000" fill-opacity=".5"/>`,
  crown: `<path d="M3.5 17.5 1.8 6.8l5.7 4L12 3.5l4.5 7.3 5.7-4-1.7 10.7zM3.8 19h16.4v2.2H3.8z"/>`,
  cards: `<path d="M8.7 2.2 2.5 4a1.3 1.3 0 0 0-.9 1.6l3.7 13.2c.2.7.9 1.1 1.6.9l.6-.2V6.5a2.6 2.6 0 0 1 2.6-2.6h.2l-.4-.9a1.3 1.3 0 0 0-1.2-.8z" fill-opacity=".6"/><rect x="9" y="4.8" width="12.6" height="17.5" rx="1.5"/><path d="M11.8 16.6l-.8-5.3 2.5 1.7 1.8-3 1.8 3 2.5-1.7-.8 5.3z" fill="#000" fill-opacity=".45"/>`,
};
export const moveIcon = move => svg(MOVE_ART[move] || "", "ico-" + String(move).toLowerCase());
export const facIcon = fac => svg(fac === "Throne" ? THRONE : FAC_ART[fac] || "", "ico-" + String(fac).toLowerCase() + "-f");
export const statIcon = kind => svg(STAT_ART[kind] || "", "ico-" + kind);

// ---------- words ----------
const ONE_USE = "After played: Remove from the game.";
const costWords = n => n ? `Costs ${n} gold to play` : "Free to play";
// what the card itself adds: its printed text, or its move's rule for the three starting cards
const ownText = name => { const c = INFO[name]; return [c.text || BASE[c.move], c.oneUse && ONE_USE].filter(Boolean).join(" "); };
// the full rules of a card: move rule, printed text, and whether it leaves the game
export const cardText = name => { const c = INFO[name]; return [BASE[c.move], c.text, c.oneUse && ONE_USE].filter(Boolean).join(" "); };
// A card's words, grouped as they are printed: every sentence on a line of its own, and where one must break, it breaks between
// the condition and what it gives ("If played with a Strike: | Gain 1 additional gold."). Returns the lines, as elements.
export const thoughts = text => text.split(/(?<=\.) (?=[A-Z+])/).map(line => { const s = tag(ONE_USE === line ? "i" : "span", "thought"); line.split(/(?<=:) /).forEach((part, k) => { const p = tag("span"); p.textContent = part; s.append(k ? " " : "", p); }); return s; });
export const cardLabel = name => { const c = INFO[name]; return `${name}. ${c.fac} ${c.move}. ${costWords(c.pc)}. ${ownText(name)}`; };

// how each card is used, and which cards of its faction it goes with
const HELP = {
  "Strike": { tips: ["Hits every other lord at once. Anyone who played a Shield is safe from it."], with: [["Battle Standard", "2 damage, and you're shielded"], ["Plunder", "3 gold while you hit"], ["The Conqueror's Throne", "add a second Strike or a Battle Standard to win"]] },
  "Shield": { tips: ["Stops every Strike in the round except an Assassin.", "Best when you expect others to Strike."], with: [["Levy", "hit, stay safe and gain 2 gold"], ["The Castle Throne", "keeps your hearts while you try to win"]] },
  "Gather": { tips: ["Safe gold for buying cards, but you're open to Strikes."], with: [["War Loan", "7 gold in one play"], ["Toll Gate", "5 gold behind a Shield"], ["The Chest Throne", "2 gold nearer to 15, behind a Shield"]] },
  "Assassin": { tips: ["You pay 2 gold first and get 2 back, so you must have 2 to play it.", "The answer to a lord who hides behind a Shield."], with: [["Battle Standard", "2 damage that no Shield stops"], ["Plunder", "5 gold while you hit"], ["The Conqueror's Throne", "add a Battle Standard and no Shield can save them"]] },
  "Battle Standard": { tips: ["It's a Shield, so you're safe while your Strikes hit harder.", "With no Strike beside it, it's a plain Shield."], with: [["Strike", "2 damage instead of 1"], ["Assassin", "2 damage that no Shield stops"], ["The Conqueror's Throne", "with any Strike, enough to win"]] },
  "Plunder": { tips: ["Alone it gains 2 gold. If played with a Strike, it gains 3."], with: [["Strike", "pays for itself and more"], ["Assassin", "5 gold in one play"], ["The Conqueror's Throne", "more gold, with a Strike"]] },
  "The Conqueror's Throne": { tips: ["You need 2 damage on one lord in the same turn: two Strikes, or a Strike and a Battle Standard.", "Blocked Strikes deal no damage, so an Assassin helps."], with: [["Battle Standard", "every Strike deals 2"], ["Assassin", "can't be blocked"], ["Strike", "half of the 2 damage"]] },
  "Levy": { tips: ["If played with any other Castle card, it earns you 2 gold. Try not to play it alone."], with: [["Shield", "hit and stay safe"], ["Harvest", "4 gold and a heart"], ["Infirmary", "2 hearts, safe, and 2 gold"]] },
  "The Castle Throne": { tips: ["Hearts are counted after this round's hits and heals.", "You must be 3 ahead of every lord still in the game."], with: [["Infirmary", "2 hearts, and you're shielded"], ["Harvest", "1 heart, as this is a Strike"], ["Shield", "keeps the hearts you have"]] },
  "Infirmary": { tips: ["Blocks and heals together, then leaves the game. Save it for when you need the hearts."], with: [["The Castle Throne", "2 hearts nearer to winning"], ["Levy", "hit back and gain 2 gold"]] },
  "Harvest": { tips: ["Alone it's a plain Gather. If played with a Strike or another Gather, it heals."], with: [["Levy", "4 gold and a heart"], ["The Castle Throne", "a heart nearer to winning"], ["Harvest", "two together: 4 gold, 2 hearts"]] },
  "Hired Blades": { tips: ["Deals damage only if played with another Strike. The only other Chest Strike is another Hired Blades.", "Two together deal 10 damage each, so any lord without a Shield is out. That costs 2 gold."], with: [["Hired Blades", "two together: 20 damage"]] },
  "Toll Gate": { tips: ["Gold and safety in one card.", "The card you discard isn't lost: it goes to your discard pile. With no card left in hand, you discard nothing."], with: [["The Chest Throne", "3 gold nearer to 15"], ["Gather", "5 gold behind a Shield"]] },
  "The Chest Throne": { tips: ["Gold is counted after this round's gains and before anyone buys.", "It's a Shield too, so only an Assassin can hurt you that turn."], with: [["Toll Gate", "3 more gold"], ["Gather", "2 more gold"], ["War Loan", "with another Gather, 5 more gold"]] },
  "War Loan": { tips: ["Alone it's 2 gold and then it's gone. If played with another Gather, it's 5."], with: [["Gather", "7 gold in one play"], ["War Loan", "two together: 10 gold"], ["The Chest Throne", "add a Gather for 7 gold at once"]] },
};
export const cardHelp = name => HELP[name];

// ---------- one card ----------
function shell(kind, { size = "m", button = false } = {}) {
  const el = tag(button ? "button" : "div", `card card-${size} ${kind}`);
  if (button) el.type = "button"; else el.setAttribute("role", "img");
  // a card that can't be used now still takes focus and can be looked at, but its click goes nowhere
  el.addEventListener("click", e => { if (el.getAttribute("aria-disabled") === "true") { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  return el;
}
const pic = src => { const i = new Image(440, 669); i.src = src; i.alt = ""; i.draggable = false; i.decoding = "async"; return i; };
const SHEEN = `<span class="card-sheen"></span>`, TICK = `<span class="card-tick"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.7 4.7L19.3 7" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;
function faceInto(obj, name) {
  obj.className = "card-obj" + (INFO[name].throne ? " is-throne" : "");
  obj.replaceChildren(pic(cardSrc(name))); obj.insertAdjacentHTML("beforeend", (INFO[name].throne ? SHEEN : "") + TICK);
}
function capInto(el, name, text) {
  el.querySelector(".card-cap")?.remove();
  const cap = tag("span", "card-cap"); cap.setAttribute("aria-hidden", "true");
  const b = tag("b"); b.textContent = name; cap.append(b);
  if (text) { const t = tag("span", "card-cap-text"); t.append(...thoughts(text)); cap.append(t); }
  el.append(cap); return cap;
}

// size "s" | "m" | "l"; button: a real <button>; caption: true for the name beneath, "text" for the name and what it does
export function cardEl(name, opts = {}) {
  if (!INFO[name]) return backEl(null, opts);
  const el = shell("card-face", opts), obj = tag("span");
  el.dataset.card = name; el.setAttribute("aria-label", cardLabel(name));
  faceInto(obj, name); el.append(obj);
  if (opts.caption) capInto(el, name, opts.caption === "text" && ownText(name));
  return setCard(el, { selected: opts.button ? !!opts.selected : opts.selected, disabled: opts.disabled });
}
// change a card's state later; leave a key out to keep it as it is
export function setCard(el, { selected, disabled } = {}) {
  if (selected != null) { if (el.localName === "button") el.setAttribute("aria-pressed", String(!!selected)); el.classList.toggle("selected", !!selected); }
  if (disabled != null) { disabled ? el.setAttribute("aria-disabled", "true") : el.removeAttribute("aria-disabled"); el.classList.toggle("disabled", !!disabled); }
  return el;
}

// faction null: a plain dark back that gives nothing away. count: a pile that looks as deep as it is, up to 5 edges
export function backEl(faction, opts = {}) {
  const el = shell("card-back", opts), obj = tag("span", "card-obj");
  if (faction) { el.dataset.back = faction; obj.append(pic(backSrc(faction))); }
  else { obj.classList.add("plain-back"); obj.innerHTML = `<svg class="hollow-crown" viewBox="0 0 48 48" aria-hidden="true"><path d="M8 34 5 15l11 8 8-14 8 14 11-8-3 19zM8.5 39h31" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/></svg>`; }
  obj.insertAdjacentHTML("beforeend", TICK);
  const pile = tag("span", "card-pile"); el.append(pile, obj);
  if (opts.caption && faction) capInto(el, faction);
  el.setAttribute("aria-label", faction ? `${faction} card, face down` : "A card, face down");
  if (opts.count != null) setCount(el, opts.count);
  return setCard(el, { selected: opts.selected, disabled: opts.disabled });
}
export function setCount(el, count) {
  const pile = el.querySelector(".card-pile"); if (!pile) return el;
  const n = Math.min(5, Math.max(0, count - 1)); el.dataset.count = count;
  el.classList.toggle("empty", count < 1); el.style.setProperty("--pile", n);
  pile.innerHTML = Array.from({ length: n }, (_, i) => `<i style="--i:${n - i}"></i>`).join("");
  if (el.dataset.back) el.setAttribute("aria-label", `${el.dataset.back} deck, ${count} card${count === 1 ? "" : "s"} left`);
  return el;
}

// turn a face-down card over, in place: the same element becomes the face
export async function flip(el, name, ms = 520) {
  const obj = el.querySelector(".card-obj");
  await ready(cardSrc(name));
  const show = () => {
    const keep = el.className.replace("card-back", "card-face").replace(" empty", ""); el.className = keep;
    delete el.dataset.back; delete el.dataset.count; el.dataset.card = name; el.setAttribute("aria-label", cardLabel(name));
    el.querySelector(".card-pile")?.remove(); faceInto(obj, name);
  };
  if (still() || !el.isConnected || !obj.animate || ms < 40) { show(); return el; }
  const d = `perspective(${Math.round((el.offsetWidth || 130) * 5)}px)`, half = ms * .46;
  const run = (frames, o) => { const a = obj.animate(frames, o); return Promise.race([a.finished.catch(() => {}), new Promise(r => setTimeout(r, o.duration + 120))]).then(() => a); };
  el.classList.add("flipping");
  const a = await run([{ transform: `${d} translateY(0) rotateY(0deg) scale(1)` }, { transform: `${d} translateY(-7%) rotateY(90deg) scale(1.08)` }], { duration: half, easing: "cubic-bezier(.5,0,.9,.6)", fill: "forwards" });
  show();
  const glint = tag("span", "card-glint"); obj.append(glint);
  glint.animate([{ transform: "translateX(-90%) skewX(-18deg)", opacity: 1 }, { transform: "translateX(190%) skewX(-18deg)", opacity: 0 }], { duration: ms * .75, easing: "ease-out", fill: "forwards" });
  const turn = run([{ transform: `${d} translateY(-7%) rotateY(-90deg) scale(1.08)`, filter: "brightness(1.7)" }, { transform: `${d} translateY(-3%) rotateY(8deg) scale(1.04)`, filter: "brightness(1.12)", offset: .7 }, { transform: `${d} translateY(0) rotateY(0deg) scale(1)`, filter: "brightness(1)" }], { duration: ms - half, easing: "cubic-bezier(.15,.6,.3,1)" });
  a.cancel(); await turn;
  el.classList.remove("flipping"); setTimeout(() => glint.remove(), ms * .4);
  return el;
}

// ---------- pictures ----------
const loaded = new Map();   // src -> promise of the decoded image; kept so the pictures stay in memory
function ready(src) {
  if (!loaded.has(src)) loaded.set(src, new Promise(res => { const i = new Image(); i.onload = () => (i.decode ? i.decode() : Promise.resolve()).then(() => res(i), () => res(i)); i.onerror = () => { loaded.delete(src); res(null); }; i.src = src; }));
  return Promise.race([loaded.get(src), new Promise(r => setTimeout(r, 1500))]);
}
export async function preload(onProgress) {
  const all = [...Object.keys(INFO).map(cardSrc), ...FACTIONS.map(backSrc)]; let n = 0;
  await Promise.all(all.map(s => ready(s).then(() => { try { onProgress?.(++n, all.length); } catch (e) { console.error(e); } })));
}

// ---------- the hand ----------
// The faces' print is too small to read on a phone, so when cards come out narrow the fan also sets each card's own words
// beneath it (upright phones) or beside it (wide, low spaces), at a readable size. Without room for that, the words of the card
// you chose last (or are pointing at) are set in one line under the fan.
const READABLE = 186;          // px wide: from here the print on the card itself can be read
const LIFT = 16, GAP = 8;      // room above for a lifted card; space between cards
const fans = new WeakMap();
function measureCaps(els, width, cls) {   // height of the tallest caption at this width
  let h = 0;
  for (const el of els) { const c = el.querySelector(".card-cap"); c.style.width = width + "px"; el.dataset.fan = cls; h = Math.max(h, c.offsetHeight); }
  return h;
}
function plan(f, W, H, auto) {
  const n = f.els.length, slot = (W - GAP * (n - 1)) / n, cap = 280;
  if (auto) H = Math.min(520, innerHeight * .5);
  const name = measureCaps(f.els, Math.max(60, Math.min(slot, cap)), "print");
  const w0 = Math.min(slot, (H - LIFT - name - 8) / RATIO, cap);
  if (w0 >= READABLE) return { mode: "print", w: w0, slot: w0, cap: w0, h: w0 * RATIO + name + 8 };
  const tries = [];
  if (slot >= 80) {
    const cw = Math.min(slot, 190), ch = measureCaps(f.els, cw, "under"), w = Math.min(slot, (H - LIFT - ch - 10) / RATIO, READABLE + 20);
    if (w >= (n > 3 ? 78 : 88)) tries.push({ mode: "under", w, slot: Math.max(w, cw), cap: cw, h: w * RATIO + ch + 10 });
  }
  if (slot >= 190) for (let cw = 180; cw >= 104; cw -= 8) {
    const w = Math.min(slot - cw - 10, (H - LIFT - 6) / RATIO); if (w < 74 || measureCaps(f.els, cw, "beside") > H) continue;
    tries.push({ mode: "beside", w, slot: w + cw + 10, cap: cw, h: w * RATIO + 6 });
    if (w >= (H - LIFT - 6) / RATIO - 1) break;
  }
  if (tries.length) return tries.sort((a, b) => b.w - a.w)[0];
  // one line of words under the fan. Up to 3 cards lie side by side; more overlap, each lying over the left edge of the next,
  // so that both symbols and the cost of every card stay in sight
  const read = H >= 150 ? (W < 500 ? 62 : 40) + (n > 3 ? n * 2.5 : 0) : 0, show = n <= 5 ? .68 : .6;
  const w = Math.max(50, Math.min((H - LIFT - read - 6) / RATIO, READABLE, n <= 3 ? slot : (W - 6) / (1 + (n - 1) * show)));
  return { mode: n > 3 ? "line" : "row", w, slot: n > 1 ? Math.min(w + GAP + 4, (W - w) / (n - 1)) : w, cap: W, h: w * RATIO + read + 6, read };
}
function arrange(container, f, glide) {
  const n = f.els.length; if (!n) { f.read.hidden = true; return null; }
  const cs = getComputedStyle(container), pl = parseFloat(cs.paddingLeft), pt = parseFloat(cs.paddingTop);
  const W = container.clientWidth - pl - parseFloat(cs.paddingRight); if (W < 40) return null;
  if (f.auto) container.style.height = "";
  const H0 = container.clientHeight - pt - parseFloat(cs.paddingBottom); f.auto = H0 < 90;
  const p = plan(f, W, H0, f.auto), H = f.auto ? p.h + LIFT : H0;
  if (f.auto) container.style.height = Math.ceil(H + container.offsetHeight - H0) + "px";
  const pitch = p.mode === "line" ? p.slot : p.mode === "row" ? p.slot : p.slot + Math.min(p.mode === "print" ? 18 : 14, n > 1 ? Math.max(0, (W - p.slot * n) / (n - 1)) : 0);
  const span = pitch * (n - 1) + (p.read != null ? p.w : p.slot), x0 = pl + (W - span) / 2, y0 = pt + LIFT + Math.max(0, (H - LIFT - p.h) / 2);
  const bend = p.mode === "line" ? 2 : p.mode === "row" ? 1 : p.mode === "beside" ? 0 : Math.min(1.5, Math.max(.5, (pitch - p.w) * .12)), mid = (n - 1) / 2;
  const drop = mid ** 2 * bend + Math.sin(mid * bend / 57.3) * p.w / 2;   // how far the outer cards hang down
  container.dataset.fan = p.mode;
  f.els.forEach((el, i) => {
    const fresh = f.fresh.has(el);
    if (fresh || !glide) el.classList.add("fan-still");
    el.dataset.fan = p.mode; el.style.setProperty("--card-w", p.w.toFixed(1) + "px"); el.style.width = (p.read != null ? p.w : p.slot).toFixed(1) + "px";
    el.querySelector(".card-cap").style.width = p.read != null ? "" : p.cap.toFixed(1) + "px";
    el.style.setProperty("--rot", ((i - mid) * bend).toFixed(2) + "deg");
    el.style.setProperty("--arc", ((i - mid) ** 2 * (p.read != null ? bend : mid ? Math.min(4 * bend, 6) / mid ** 2 : 0)).toFixed(1) + "px");
    el.style.translate = `${(x0 + i * pitch).toFixed(1)}px ${y0.toFixed(1)}px`; el.style.zIndex = n - i;
    if (fresh || !glide) { el.offsetWidth; el.classList.remove("fan-still"); }
  });
  f.fresh.clear();
  f.read.hidden = !p.read; f.read.style.top = (y0 + p.w * RATIO + 9 + drop) + "px"; f.read.style.left = pl + "px"; f.read.style.width = W + "px";
  readOut(f);
  f.w = container.clientWidth; f.h = container.clientHeight;
  return { mode: p.mode, cardWidth: p.w, height: p.h + LIFT };
}
function readOut(f) {
  if (f.read.hidden) return;
  const chosen = f.els.filter(e => e.classList.contains("selected")), el = f.els.includes(f.look) ? f.look : chosen.includes(f.on) ? f.on : chosen.at(-1);
  if (!el) return f.read.replaceChildren(Object.assign(tag("i"), { textContent: matchMedia("(hover:hover)").matches ? "Point at a card to read it." : "Tap a card to choose it. Hold it to read it." }));
  const name = el.dataset.card; f.read.replaceChildren(); if (!name) return;
  const b = tag("b"); b.textContent = name; f.read.append(b); for (const s of thoughts(ownText(name))) f.read.append(" ", s);
}
export const FAN = {
  // container: any positioned box; give it a height and the cards fit it, give it none and it takes what it needs.
  // selected: a Set (or array) of positions in els, or of the elements. Call again after any change: cards glide to their new places.
  layout(container, els, { selected } = {}) {
    els = [...els];
    let f = fans.get(container);
    if (!f) {
      f = { els: [], fresh: new Set(), read: tag("div", "fan-read"), auto: false }; fans.set(container, f);
      f.read.setAttribute("aria-hidden", "true"); f.read.hidden = true; container.classList.add("card-fan");
      // only while a mouse is over a card, or the keyboard is on it: otherwise the words are those of a chosen card
      const look = c => { if (c && !f.els.includes(c)) c = null; if (f.look !== c) { f.look = c; readOut(f); } };
      container.addEventListener("pointerover", e => { if (e.pointerType === "mouse") look(e.target.closest?.(".card")); }); container.addEventListener("pointerleave", () => look(null));
      container.addEventListener("focusin", e => { if (e.target.matches(":focus-visible")) look(e.target.closest(".card")); }); container.addEventListener("focusout", () => look(null));
      let raf = 0;
      f.ro = new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => {
        if (!container.isConnected) return; const same = container.clientWidth === f.w && (f.auto || container.clientHeight === f.h); if (!same) arrange(container, f, true); }); });
      f.ro.observe(container);
      document.fonts?.ready.then(() => { if (container.isConnected) arrange(container, f, false); });
    }
    for (const el of els) if (!f.els.includes(el)) { f.fresh.add(el); if (el.dataset.card) capInto(el, el.dataset.card, ownText(el.dataset.card)); else if (!el.querySelector(".card-cap")) capInto(el, "\u00a0"); }
    for (const el of f.els) if (!els.includes(el) && el.parentNode === container) el.remove();
    // the order in the page is the order on screen, so Tab goes left to right; only move what is out of place, to keep focus
    let at = container.firstElementChild;
    for (const el of els) { if (el === at) at = at.nextElementSibling; else container.insertBefore(el, at); }
    container.append(f.read);
    f.els = els;
    if (selected) { const has = selected.has ? x => selected.has(x) : x => selected.includes(x); 
      els.forEach((el, i) => { const on = has(i) || has(el), was = el.classList.contains("selected"); if (on && !was) f.on = el; else if (was && !on && f.look === el) f.look = null; setCard(el, { selected: on }); }); }
    return arrange(container, f, true);
  },
  // forget a container (screens that are thrown away needn't call this)
  release(container) { const f = fans.get(container); if (!f) return; f.ro.disconnect(); f.read.remove(); fans.delete(container); },
};

// ---------- the big view ----------
function inspectBody(name, onPick) {
  const c = INFO[name], help = HELP[name], n = COPIES[name], box = tag("div", "ci"); box.dataset.fac = c.fac;
  const cost = `<span class="ci-cost">${c.pc ? `${statIcon("gold")} ${c.pc} gold to play` : "Free to play"}</span>`;
  box.innerHTML = `<div class="ci-card"></div><div class="ci-words" tabindex="-1">
    <h2>${name}</h2>
    <p class="ci-kind"><span>${facIcon(c.fac)} ${c.fac}</span><span>${moveIcon(c.move)} ${c.move}</span>${cost}</p>
    <p class="ci-rule"><b>${c.move}</b> ${BASE[c.move]}</p>
    ${c.text ? `<p class="ci-rule"><b>This card</b> ${thoughts(c.text).map(x => x.outerHTML).join("")}</p>` : ""}${c.oneUse ? `<p class="ci-rule"><b>After played</b> Remove from the game.</p>` : ""}
    <h3>How to use it</h3>${help.tips.map(t => `<p class="ci-tip">${t}</p>`).join("")}
    <h3>Goes well with</h3><p class="ci-note">Cards played together must be the same faction.</p><div class="ci-with"></div>
    <p class="ci-note">${c.start ? `Every lord starts with one. It counts as ${c.fac}.` : n === 1 ? `There is only one, in the ${c.fac} deck.` : `The ${c.fac} deck starts with ${n} of these.`}</p>
  </div><button class="btn ci-close" data-close="x">Close</button>`;
  const big = cardEl(name, { size: "l" }); big.setAttribute("aria-hidden", "true"); box.querySelector(".ci-card").append(big);
  for (const [other, why] of help.with) {
    const same = other === name, b = tag(same ? "div" : "button", "ci-mate"); if (!same) b.type = "button";
    const mini = cardEl(other, { size: "s" }); mini.setAttribute("aria-hidden", "true"); const t = tag("span", "", "<b></b><span></span>");
    t.firstChild.textContent = other; t.lastChild.textContent = why; b.append(mini, t);
    if (!same) b.addEventListener("click", () => onPick(other));
    box.querySelector(".ci-with").append(b);
  }
  return box;
}
// the card, large, with its name, rules and plain-words help. Returns a promise that settles when it's closed
export function inspect(name, app) {
  if (!INFO[name]) return Promise.resolve(null);
  if (document.querySelector(".card-inspect")) return Promise.resolve(null);
  app.audio?.play?.("page");
  const host = tag("div"), label = n => host.closest('[role="dialog"]')?.setAttribute("aria-label", n);
  const show = n => { host.replaceChildren(inspectBody(n, m => { app.audio?.play?.("page"); show(m); host.closest(".box").scrollTop = 0; host.querySelector(".ci-close").focus({ preventScroll: true }); })); label(n); };
  show(name);
  const res = document.getElementById("modal") ? overlay(host) : app.modal(host, { cls: "panel card-inspect" });
  label(name); host.querySelector(".ci-close")?.focus({ preventScroll: true });
  return res;
}
// app.modal closes whatever dialog is open. A card looked at from inside a dialog goes on top of it instead
function overlay(host) {
  return new Promise(res => {
    const back = document.activeElement, m = tag("div", "card-over"), box = tag("div", "panel card-inspect box"); box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true");
    const under = document.getElementById("modal"), done = () => { gone.disconnect(); m.remove(); under.inert = false; back?.focus?.({ preventScroll: true }); res(null); };
    const gone = new MutationObserver(() => { if (!under.isConnected) done(); }); gone.observe(document.body, { childList: true });
    m.addEventListener("click", e => { if (e.target === m || e.target.closest("[data-close]")) done(); });
    m.addEventListener("keydown", e => { if (e.key === "Escape") { e.stopPropagation(); done(); } });
    box.append(host); m.append(box); document.body.append(m); under.inert = true;   // the keyboard stays on top
  });
}

// long press on touch, right-click or the "i" key: open the big view. name may be left out: then it's whatever face the card shows
const inspected = new WeakMap(); let hovered = null, keyed = false;
export function attachInspect(el, name, app) {
  const had = inspected.has(el); inspected.set(el, { name, app }); if (had) return el;
  const open = () => { const o = inspected.get(el), n = o.name || el.dataset.card; if (n) inspect(n, o.app); return !!n; };
  let timer = 0, x = 0, y = 0;
  const stop = () => { clearTimeout(timer); timer = 0; el.classList.remove("holding"); };
  // the finger is still down when the view opens: swallow the click that lifting it makes
  const eat = () => {
    const no = e => { e.preventDefault(); e.stopImmediatePropagation(); }, off = () => { removeEventListener("pointerup", up, true); removeEventListener("pointercancel", up, true); setTimeout(() => removeEventListener("click", no, true), 80); }, up = () => off();
    addEventListener("click", no, true); addEventListener("pointerup", up, true); addEventListener("pointercancel", up, true);
  };
  el.classList.add("can-inspect");
  el.addEventListener("pointerdown", e => { if (e.pointerType === "mouse" || !e.isPrimary) return; stop(); x = e.clientX; y = e.clientY; el.classList.add("holding");
    timer = setTimeout(() => { stop(); eat(); app.haptic?.(18); open(); }, 400); });
  el.addEventListener("pointermove", e => { if (timer && Math.hypot(e.clientX - x, e.clientY - y) > 10) stop(); });
  for (const t of ["pointerup", "pointercancel", "pointerleave"]) el.addEventListener(t, stop);
  el.addEventListener("contextmenu", e => { e.preventDefault(); if (e.pointerType === "touch" || e.pointerType === "pen" || timer) return; open(); });
  el.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") hovered = el; });
  el.addEventListener("pointerleave", () => { if (hovered === el) hovered = null; });
  if (!keyed) {
    keyed = true;
    document.addEventListener("keydown", e => {
      if ((e.key !== "i" && e.key !== "I") || e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.target.closest?.("input,textarea,select,[contenteditable]")) return;
      const at = document.activeElement, t = inspected.has(at) ? at : hovered?.isConnected ? hovered : null; if (!t) return;
      const o = inspected.get(t), n = o.name || t.dataset.card; if (n) { e.preventDefault(); inspect(n, o.app); }
    });
  }
  return el;
}

// ---------- the round emblems cut out of the cards, and press-and-hold on any card in an area ----------
const IMG = new URL("../img/", import.meta.url).href;
export const img = n => `${IMG}${n}.webp`;
export const emblem = (n, cls = "") => `<img class="em ${cls}" src="${img(n)}" alt="" draggable="false">`;
// press and hold, or right-click, any face inside `root` for a closer look; the press then doesn't count as a tap. Returns how to stop
export function holdToInspect(root, app) {
  let t = 0, at = null, held = false; const stop = () => { clearTimeout(t); at = null; }, face = e => e.target.closest?.(".card-face[data-card]");
  const look = name => { stop(); held = true; app.haptic?.(18); inspect(name, app); }, on = {
    pointerdown: e => { held = false; stop(); const c = face(e); if (!c || e.button) return; at = [e.clientX, e.clientY]; t = setTimeout(() => look(c.dataset.card), 420); },
    pointermove: e => { if (at && Math.hypot(e.clientX - at[0], e.clientY - at[1]) > 10) stop(); }, pointercancel: stop,
    click: e => { if (held) { held = false; e.stopPropagation(); e.preventDefault(); } },
    contextmenu: e => { const c = face(e); if (!c) return; e.preventDefault(); if (!held) look(c.dataset.card); } };
  const up = () => { stop(); setTimeout(() => held = false, 60); };
  const key = e => { if (e.key !== "i" && e.key !== "I" || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return; const c = document.activeElement?.closest?.(".card-face[data-card]"); if (c && root.contains(c)) { e.preventDefault(); inspect(c.dataset.card, app); } };
  // the finger may come up over the closer look: that click is not for it
  const eat = e => { if (held) { e.stopPropagation(); e.preventDefault(); held = false; } };
  addEventListener("pointerup", up, true); addEventListener("click", eat, true); document.addEventListener("keydown", key);
  for (const k in on) root.addEventListener(k, on[k], true);
  return () => { stop(); removeEventListener("pointerup", up, true); removeEventListener("click", eat, true); document.removeEventListener("keydown", key); for (const k in on) root.removeEventListener(k, on[k], true); };
}

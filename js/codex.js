// The codex: every card, and the rules. The rules are in the designer's words; js/engine.js is what they describe.
import ET from "./engine.js";

const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const slug = n => n.toLowerCase().replace(/'/g, "").replace(/ /g, "-");
const src = n => `cards/${slug(n)}.webp`;
// round pictures cut from the designer's own card art: a move, a faction, or a faction's Throne
const med = (kind, size) => `<i class="cx-med ${kind.toLowerCase()}"${size ? ` style="--s:${size}px"` : ""} aria-hidden="true"></i>`;
const fullText = c => { const i = ET.INFO[c]; return [i.start ? "Starting card." : i.text, i.oneUse ? "After played: Remove from the game." : ""].filter(Boolean).join(" "); };
const costLine = c => { const n = ET.playCost(c); return n ? `Costs ${n} gold to play` : "Costs nothing to play"; };
const copyLine = c => ET.INFO[c].start ? "Every lord starts with one" : ET.COPIES[c] === 1 ? "Only one in the deck" : `${ET.COPIES[c]} in the deck`;

const MOVES = ["Strike", "Shield", "Gather"];
const ORDER = MOVES.reduce((o, m, i) => (o[m] = i, o), {});
const deckOf = f => Object.keys(ET.COPIES).filter(c => ET.INFO[c].fac === f).sort((a, b) => ET.INFO[a].throne - ET.INFO[b].throne || ORDER[ET.INFO[a].move] - ORDER[ET.INFO[b].move]);
const CHAPTERS = [
  { id: "Helmet", title: "Helmet", text: "Strikes that hit harder, and Strikes no Shield can stop.", also: "The starting Strike is a Helmet card too, so you can play it with these." },
  { id: "Castle", title: "Castle", text: "Hearts won back, and gold for playing cards together.", also: "The starting Shield is a Castle card too, so you can play it with these." },
  { id: "Chest", title: "Chest", text: "More gold every turn, and hired Strikes that end games.", also: "The starting Gather is a Chest card too, so you can play it with these." },
  { id: "Start", title: "Starting cards", text: "Every lord begins with these three in hand.", also: "Each belongs to a faction, and can be played with other cards of it." },
];
const cardsOf = id => id === "Start" ? ET.START : deckOf(id);
const ALL = CHAPTERS.flatMap(c => cardsOf(c.id));

// what the printed text leaves for the table to ask
const HELP = {
  "Strike": "It hits every other player at once. Play it with other Helmet cards.",
  "Shield": "One Shield blocks every Strike that turn, however many there are. Only the Assassin gets past it.",
  "Gather": "Play it with other Chest cards.",
  "Assassin": "It takes a heart from every other player, Shield or not. The 2 gold is yours either way.",
  "Battle Standard": "It blocks Strikes like any Shield, and adds 1 damage to every Strike you play with it.",
  "Plunder": "2 gold for the Gather, and 1 more if played with a Strike.",
  "The Conqueror's Throne": "It deals no damage itself: play it with two Strikes, or with a Strike and a Battle Standard. Both damage must reach the same player this turn.",
  "Levy": "You gain the 2 gold if it’s played with any other Castle card.",
  "The Castle Throne": "Hearts are compared after this turn's damage and heals.",
  "Infirmary": "It blocks Strikes and gives you 2 hearts, then it leaves the game.",
  "Harvest": "2 gold for the Gather, and 1 heart if played with a Strike or another Gather.",
  "Hired Blades": "It needs another Strike played with it. The only Chest Strike is Hired Blades, so play two: each deals 10 damage.",
  "Toll Gate": "It blocks Strikes and gives you 3 gold. If a card is left in your hand, you must discard one.",
  "The Chest Throne": "Your gold is counted at the end of the turn, after costs are paid and gold is gained.",
  "War Loan": "2 gold for the Gather, and 3 more if played with another Gather.",
};

function inspect(name, app) {
  if (app.parts.cards?.inspect) return app.parts.cards.inspect(name, app);
  app.audio.play("page");
  const i = ET.INFO[name];
  return app.modal(`<div class="cx-look"><img src="${src(name)}" alt="${name}: ${fullText(name)}" width="440" height="669">
    <div><h2>${name}</h2><p>${ET.BASE[i.move]}</p><p>${HELP[name]}</p><p class="cx-fine">${copyLine(name)}. ${costLine(name)}.</p><button class="btn primary" data-close="ok">Close</button></div></div>`, { cls: "sheet cx-look-box" });
}

function cardButton(name, app) {
  const i = ET.INFO[name];
  const b = el("button", "cx-card" + (i.throne ? " throne" : ""), `<span class="cx-face"><img src="${src(name)}" alt="" width="440" height="669" decoding="async" draggable="false"></span>
    <span class="cx-name">${name}</span><span class="cx-fine">${copyLine(name)}</span><span class="cx-fine">${costLine(name)}</span>`);
  b.type = "button"; b.dataset.card = name;
  b.setAttribute("aria-label", `${name}, ${i.fac} ${i.move}. ${fullText(name)} ${copyLine(name)}. ${costLine(name)}.`);
  b.onclick = () => inspect(name, app);
  return b;
}

// ---------- the rules ----------
const step = (n, title, body) => `<section class="cx-step"><b class="cx-num" aria-hidden="true">${n}</b><div><h3>${title}</h3>${body}</div></section>`;
const term = (t, d) => `<p><b>${t}</b> ${d}</p>`;
const throne = (c, d) => `<li><img src="${src(c)}" alt="" width="440" height="669"><div><h4>${c}</h4><p>${d}</p></div></li>`;
const detail = (c, d) => `<li><b>${c}</b> ${d}</li>`;

export function rulesHtml() {
  return `<div class="cx-rules"><div class="cx-cols">
  <div class="cx-leaf">
    <section class="cx-goal"><h3>To win</h3><p>Be the last player left, or meet a Throne's goal.</p></section>
    <section class="cx-begin"><h3>At the start</h3>
      <p>Every player has ${ET.START_HEARTS} hearts, ${ET.START_GOLD} gold, and one Strike, one Shield and one Gather in hand. You can go above ${ET.START_HEARTS} hearts.</p>
      <p>Each faction has its own face-down deck of 13 cards: 4 each of three cards, and one Throne.</p></section>
    <h2>Each turn</h2>
    ${step(1, "Choose", `<p>Place 1 card face down, or as many cards of a faction as you can pay for.</p>` + term("If you can't play a card:", "Discard your hand and skip the turn."))}
    ${step(2, "Resolve", `<p>Pay the cost of all cards you played (in the top right corner). Everyone's cards take effect together.</p>
      <ul class="cx-moves"><li>${med("Strike", 46)}<p><b>Strike:</b> Each other player who didn't play a Shield loses 1 heart.</p></li>
      <li>${med("Shield", 46)}<p><b>Shield:</b> Blocks Strikes.</p></li><li>${med("Gather", 46)}<p><b>Gather:</b> Gain 2 gold.</p></li></ul>
      <p>A card's symbol always takes effect, in addition to the rest of the text on the card.</p>`)}
    ${step(3, "End of turn", `<p>Everyone with no hearts is eliminated. Then trigger end of turn effects.</p>`)}
    ${step(4, "Purchase", `<p>You may purchase 1 card for ${ET.BUY} gold to put the top card of a faction deck into your hand.</p>`)}
    ${step(5, "Draw", `<p>Draw cards from the top of your deck until you have ${ET.HAND} cards in your hand.</p>` + term("If your deck runs out:", "Shuffle your discard pile together to make your deck."))}
  </div>
  <div class="cx-leaf">
    <h2>The Thrones</h2>
    <p>Each faction deck hides one Throne. Play it and meet its goal at the end of that same turn, and you win.</p>
    <ul class="cx-thrones">
      ${throne("The Conqueror's Throne", `Deal ${ET.WARLORD_DMG} damage to one player this turn. Blocked Strikes deal none. If that player heals, the damage still counts.`)}
      ${throne("The Castle Throne", `Have ${ET.STONE_LEAD} more hearts than each other player. Hearts are compared after damage and heals.`)}
      ${throne("The Chest Throne", `Have ${ET.COIN_GOAL} or more gold, after paying costs and gaining gold.`)}
    </ul>
    <h3>Ties</h3>
    <p>If two players win on the same turn, or the last players fall together: Most gold wins. If their gold is equal too, they share the win.</p>
    <h2>The fine print</h2>
    <ul class="cx-details">
      ${detail("Strikes add up.", "Each card does its own move, so two Strikes take 2 hearts from everyone without a Shield.")}
      ${detail("One Shield is enough.", "It blocks every Strike that turn. Only the Assassin can't be blocked.")}
      ${detail("Hearts change all at once.", "A heal can save you from a Strike that would have taken your last heart.")}
      ${detail("Pay first.", "Gold you gain this turn can't pay for the cards you play this turn.")}
      ${detail("“If played with”", "means a card you play in the same turn.")}
      ${detail("Battle Standard", "adds 1 damage to each of your Strikes in that play.")}
      ${detail("Hired Blades", "deals no damage unless it’s played with another Strike. Two of them deal 10 each.")}
      ${detail("Harvest", "heals only if played with a Strike or another Gather.")}
      ${detail("War Loan", "gives its extra gold only if played with another Gather.")}
      ${detail("Toll Gate", "makes you discard a card if any are left in your hand. With none left, nothing is lost.")}
      ${detail("Starting cards have factions.", "Strike is Helmet, Shield is Castle, Gather is Chest.")}
      ${detail("“Remove from the game”", "means the card doesn't go to your discard pile. You won't draw it again.")}
      ${detail("Thrones that miss", "go to your discard pile, and come round again.")}
    </ul>
  </div></div></div>`;
}

export function openRules(app) {
  app.audio.play("page");
  return app.modal(`<div class="cx-modal"><header><h2>Rules</h2><button class="btn" data-close="ok" autofocus>Close</button></header>${rulesHtml()}</div>`, { cls: "sheet cx-modal-box" });
}

// ---------- the screen ----------
function mount(root, app, params = {}) {
  app.scene.set("quiet");
  root.innerHTML = `<header class="cx-top">
      <button class="btn cx-back" type="button"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Back</span></button>
      <h1>Codex</h1>
      <div class="cx-tabs" role="tablist" aria-label="Codex"><button role="tab" type="button" data-tab="cards">Cards</button><button role="tab" type="button" data-tab="rules">Rules</button></div>
      <div class="cx-filter" role="group" aria-label="Show cards by move"><button type="button" data-move="">All</button>${MOVES.map(m => `<button type="button" data-move="${m}">${med(m, 28)}${m}</button>`).join("")}</div>
    </header>
    <div class="cx-book"><div class="cx-page" tabindex="-1"></div></div>`;
  const page = root.querySelector(".cx-page"), filter = root.querySelector(".cx-filter");
  let tab = params.tab === "rules" ? "rules" : "cards", move = "";
  const leave = () => { app.audio.play("page"); app.go(params.back || "title"); };
  root.querySelector(".cx-back").onclick = leave;

  function chapters() {
    return CHAPTERS.map(c => {
      const s = el("section", "cx-chapter " + c.id.toLowerCase());
      s.append(el("header", "", `${c.id === "Start" ? `<span class="cx-trio">${MOVES.map(m => med(m)).join("")}</span>` : med(c.id)}<div><h2>${c.title}</h2><p>${c.text}</p><p class="cx-also">${c.also}</p></div>`));
      const shelf = el("div", "cx-shelf"); shelf.append(...cardsOf(c.id).map(n => cardButton(n, app)));
      s.append(shelf); return s;
    });
  }
  function byMove() {
    const names = ALL.filter(n => ET.INFO[n].move === move), s = el("section", "cx-chapter all");
    const text = { Strike: "Each other player who didn't play a Shield loses 1 heart.", Shield: "Blocks Strikes.", Gather: "Gain 2 gold." }[move];
    s.append(el("header", "", `${med(move)}<div><h2>${move}</h2><p>${text}</p><p class="cx-also">${names.length} different cards do this, whatever else they say.</p></div>`));
    const grid = el("div", "cx-grid"); grid.append(...names.map(n => cardButton(n, app))); s.append(grid); return [s];
  }
  function draw() {
    for (const b of root.querySelectorAll("[data-tab]")) b.setAttribute("aria-selected", b.dataset.tab === tab);
    for (const b of root.querySelectorAll("[data-move]")) b.setAttribute("aria-pressed", b.dataset.move === move);
    filter.hidden = tab !== "cards"; root.classList.toggle("on-rules", tab === "rules");
    if (tab === "rules") page.innerHTML = rulesHtml(); else page.replaceChildren(...(move ? byMove() : chapters()));
    page.scrollTop = 0; page.classList.remove("turn"); void page.offsetWidth; page.classList.add("turn");
  }
  root.querySelector(".cx-top").addEventListener("click", e => {
    const b = e.target.closest("[data-tab],[data-move]"); if (!b) return;
    const t = b.dataset.tab ?? tab, m = b.dataset.move ?? move; if (t === tab && m === move) return;
    tab = t; move = m; app.audio.play("page"); draw();
  });
  // a mouse wheel over a shelf still turns the page; a drag moves the shelf
  let drag = null;
  const down = e => { const s = e.target.closest(".cx-shelf"); if (s && e.pointerType === "mouse" && s.scrollWidth > s.clientWidth) drag = { s, x: e.clientX, left: s.scrollLeft, moved: false }; };
  const mv = e => { if (!drag) return; const d = e.clientX - drag.x; if (Math.abs(d) > 6) { drag.moved = true; drag.s.classList.add("drag"); } if (drag.moved) drag.s.scrollLeft = drag.left - d; };
  const up = () => { if (!drag) return; const d = drag; drag = null; d.s.classList.remove("drag"); if (!d.moved) return; const eat = e => { e.stopPropagation(); e.preventDefault(); }; d.s.addEventListener("click", eat, { capture: true, once: true }); setTimeout(() => d.s.removeEventListener("click", eat, true), 50); };   // a drag that ends elsewhere sends no click: don't eat the next one
  const key = e => { if (e.key === "Escape" && !document.getElementById("modal")) leave(); };
  page.addEventListener("pointerdown", down); addEventListener("pointermove", mv); addEventListener("pointerup", up); addEventListener("keydown", key);
  draw();
  return () => { removeEventListener("pointermove", mv); removeEventListener("pointerup", up); removeEventListener("keydown", key); };
}
export const screens = { codex: mount };

// Lady Morwen's lesson, cut to five rounds and as few words as she can bear. The scripted game and the coach are js/tutorial.js's.
import { TutorialSession, AT, both, only } from "../../js/tutorial.js";
import { cardEl } from "./cards.js";

const GARRICK = 1, OSRIC = 2;
export const LESSONS = [
  { rivals: { [GARRICK]: ["Gather"], [OSRIC]: ["Gather"] },
    before: c => c.tell("Three hearts. Lose them all and you are out.", AT.hearts(0)),
    want: ["Gather"], ask: "You’ll want gold. Tap Gather.", press: "Play it.", no: only("Gather", { other: "Patience. Gather first." }),
    tops: { Chest: ["War Loan"], Helmet: ["Battle Standard"], Castle: ["Harvest"] }, buys: { [GARRICK]: "Helmet", [OSRIC]: "Castle" },
    buy: "Chest", buyAsk: "Two gold buys a card. Take the Chest.", buyNo: "The Chest. I know what’s on top.",
    bought: c => c.tell("A War Loan! Keep it a while.", AT.card("War Loan")) },
  { rivals: { [GARRICK]: ["Strike"], [OSRIC]: ["Harvest"] }, seats: { [GARRICK]: "Will Strike" },
    want: ["Shield"], ask: "Garrick is about to Strike. He always tells people. Tap Shield.", press: "Let him come.", no: only("Shield", { other: "Shield, dear. He means it." }),
    after: c => c.tell("Not a scratch. Osric can’t say the same.", both(AT.hearts(0), AT.hearts(OSRIC))),
    draws: { 0: ["Gather", "Shield"], [GARRICK]: ["Gather", "Strike"], [OSRIC]: ["Gather", "Harvest"] } },
  { rivals: { [GARRICK]: ["Shield"], [OSRIC]: ["Gather"] },
    want: ["Strike"], ask: "Your turn. A Strike hits everyone at once.", press: "Go on.", no: only("Strike", { other: "Just the Strike." }),
    draws: { 0: ["Shield"] } },
  { rivals: { [GARRICK]: ["Battle Standard"], [OSRIC]: ["Strike"] },
    want: ["Gather", "War Loan"], ask: "Cards of one faction can be played together. Tap both.", more: "And the other.", press: "Now, together.",
    no: cards => cards.includes("Gather") && cards.includes("War Loan") ? null : "Both of them, together.",
    after: async (c, s) => { await c.tell(`${s.gained(0)} gold at once!`, AT.gold(0)); if (s.reveal(0).taken) await c.tell("And Osric hit you while you counted it.", AT.hearts(0)); },
    skipTo(s) {   // later that night: the board is laid out afresh, then the real engine takes over again
      const g = s.g, me = g.players[0], take = (f, ...names) => { for (const n of names) { const i = g.decks[f].indexOf(n); if (i >= 0) g.decks[f].splice(i, 1); } };
      take("Chest", "The Chest Throne", "Toll Gate"); take("Helmet", "Plunder");
      me.hand = ["Gather", "Toll Gate", "The Chest Throne"]; me.deck = ["Shield"]; me.disc = ["Strike"]; me.g = 11;
      Object.assign(g.players[GARRICK], { hand: ["Strike", "Plunder", "Shield"], deck: ["Gather"], disc: ["Battle Standard"], g: 4 });
      Object.assign(g.players[OSRIC], { hand: ["Shield", "Gather", "Harvest"], deck: [], disc: ["Strike"], g: 6 });
      g.round = 11; g.phase = "choose"; g.reveal = null; g.buyLog = []; for (const p of g.players) p.buysLeft = 0;
    } },
  { rivals: { [GARRICK]: ["Strike"], [OSRIC]: ["Shield"] },
    before: c => c.tell("It is late. You have 11 gold, and look what you drew.", AT.card("The Chest Throne")),
    want: ["Gather", "Toll Gate", "The Chest Throne"], ask: "End on 15 gold and the throne is yours. Tap all three.", more: "Yes. And the rest.", press: "Take your throne.",
    no: cards => cards.length === 3 ? null : "All three, or you’ll fall short." },
];

const el = html => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; };
export const screens = {
  tutorial(root, app, { done, skipped } = {}) {
    if (!done) { const t = setTimeout(() => app.play(new TutorialSession(app, LESSONS), { onEnd: () => app.go("tutorial", { done: true }) })); return () => clearTimeout(t); }
    app.scene.set(skipped ? "title" : "victory");
    const d = el(`<div class="v-ready"><h1>Three thrones</h1><div class="v-row"></div><div class="v-go"><button type="button" class="btn primary" data-go="campaign">Campaign</button><button type="button" class="btn" data-go="setup">Quick game</button><button type="button" class="btn" data-go="title">Title</button></div></div>`);
    d.querySelector(".v-row").append(...["The Conqueror's Throne", "The Castle Throne", "The Chest Throne"].map(n => cardEl(n, { caption: true })));
    d.onclick = e => { const b = e.target.closest("[data-go]"); if (b) { app.audio.play("tap"); app.go(b.dataset.go); } }; root.append(d); d.querySelector(".btn").focus({ preventScroll: true });
  },
};
// the tips of the classic game are not needed where the cards speak for themselves
export const tip = () => false;
export { TutorialSession };

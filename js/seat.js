// The first campaign's battles, "The Vacant Seat": three halls, thirteen battles, three keys and an empty chair. js/campaign.js plays them; what people say is in js/story.js.
// Battles differ only in who sits at the table, how well they play, and starting hearts and gold. The rules never change.

// ---------- the road ----------
export const REGIONS = {
  iron:  { id: "iron",  name: "The Foundry-Keep",   fac: "Helmet",  key: "helmet key",  boss: "corvane" },
  stone: { id: "stone", name: "The Cloister",       fac: "Castle", key: "castle key", boss: "thessaly" },
  gold:  { id: "gold",  name: "The Counting-House", fac: "Chest",  key: "chest key",  boss: "midas" },
};
// tiers: how the battle is set up when its hall is the first, second or third you take on. Tuned with tools/campaign-odds.mjs.
//   level · you: your starting hearts and gold · them: each rival's, or one pair for all
const T = (level, you, them) => ({ level, you, them });
export const BATTLES = [
  { id: "iron1", region: "iron", name: "Quarrel Bridge", rivals: ["garrick"], goal: { rounds: 9 },
    tiers: [T("squire", [3, 3], [3, 3]), T("knight", [3, 3], [3, 3]), T("king", [5, 3], [3, 3])] },
  { id: "iron2", region: "iron", name: "The Slag Market", rivals: ["aldric", "garrick"], goal: { throne: true },
    tiers: [T("squire", [3, 3], [3, 3]), T("knight", [4, 3], [3, 3]), T("knight", [3, 3], [3, 3])] },
  { id: "iron3", region: "iron", name: "The Proving Yard", rivals: ["aldric", "garrick", "elspeth"], goal: { rounds: 10 },
    tiers: [T("squire", [4, 3], [3, 3]), T("knight", [5, 3], [3, 3]), T("knight", [4, 3], [3, 3])] },
  { id: "iron4", region: "iron", boss: true, name: "The Barred Door", rivals: ["corvane"], goal: { rounds: 12 },
    before: [["corvane", "You're standing. Good. Most come in here already bent."], ["you", "I've come for the key."], ["corvane", "Then tell the key. I only sit in front of it."], ["you", "I've come for the key, please."], ["corvane", "Hm. Manners. Sit down, then.", "smug"]],
    scene: [["corvane", "Eleven years that door was barred. Do you know what was on the other side? Nobody.", "hurt"], ["corvane", "Take the key. When you get to the empty chair, look at the arms. The left one is worn."], [null, "You take the helmet key off its nail. Corvane does not get up to see you out. You choose to call that respect."]],
    tiers: [T("knight", [4, 3], [5, 3]), T("knight", [3, 3], [5, 3]), T("king", [5, 3], [4, 3])] },

  { id: "stone1", region: "stone", name: "The Guest Door", rivals: ["elspeth"], goal: { hearts: 5 },
    tiers: [T("squire", [3, 3], [3, 3]), T("knight", [3, 3], [3, 3]), T("king", [5, 3], [3, 3])] },
  { id: "stone2", region: "stone", name: "The Quiet Table", rivals: ["morwen", "elspeth"], goal: { throne: true },
    tiers: [T("squire", [3, 3], [3, 3]), T("knight", [5, 3], [3, 3]), T("knight", [4, 3], [3, 3])] },
  { id: "stone3", region: "stone", name: "The Bell Loft", rivals: ["morwen", "elspeth", "aldric", "isolde"], goal: { rounds: 10 },
    tiers: [T("squire", [5, 3], [3, 3]), T("knight", [7, 3], [3, 3]), T("knight", [6, 3], [3, 3])] },
  { id: "stone4", region: "stone", boss: true, name: "The Third Step", rivals: ["thessaly", "morwen", "elspeth"], goal: { throne: true },
    before: [["thessaly", "Mind the third step. Everyone does, once."], ["you", "Abbess. You have a key I need."], ["thessaly", "I have a great many keys. It is mostly the doors that have gone."], ["thessaly", "I buried four monarchs from that chair. They never sent me the last one."], ["you", "The last one went for a walk."], ["thessaly", "So I heard. Eleven years is a long walk. Shall we?", "smug"]],
    scene: [["thessaly", "You were patient. It doesn't suit you yet, but it will.", "hurt"], ["thessaly", "Here is the key. If you meet my missing one, say the grave is paid for and there's no hurry."], [null, "The castle key is as long as your hand and colder than the stairs. On the way down you remember the third step. Nearly."]],
    tiers: [T("knight", [7, 3], [[4, 3], [3, 3], [3, 3]]), T("knight", [5, 3], [[5, 3], [3, 3], [3, 3]]), T("king", [7, 3], [[4, 3], [3, 3], [3, 3]])] },

  { id: "gold1", region: "gold", name: "The Weighing Quay", rivals: ["osric"], goal: { gold: 6 },
    tiers: [T("squire", [5, 3], [3, 3]), T("knight", [6, 3], [3, 3]), T("king", [5, 3], [3, 3])] },
  { id: "gold2", region: "gold", name: "The Second Ledger", rivals: ["isolde", "osric"], goal: { throne: true },
    tiers: [T("squire", [4, 3], [3, 3]), T("knight", [6, 3], [3, 3]), T("knight", [4, 3], [3, 3])] },
  { id: "gold3", region: "gold", name: "The Candle Auction", rivals: ["osric", "isolde", "morwen", "garrick", "aldric"], goal: { rounds: 9 },
    tiers: [T("squire", [5, 3], [3, 3]), T("knight", [7, 3], [3, 3]), T("knight", [6, 3], [3, 3])] },
  { id: "gold4", region: "gold", boss: true, name: "The Gilded Office", rivals: ["midas", "isolde"], goal: { gold: 7 },
    before: [["midas", "You came up the public stair. How brave. What are you selling?"], ["you", "Nothing. I want the key."], ["midas", "Wanting. I remember that. It was before the sea."], ["you", "Then you won't miss one key."], ["midas", "I'd miss it terribly. It's the only thing here nobody has made an offer on. Sit. Make one.", "smug"]],
    scene: [["midas", "Beaten. I haven't got one of those. What do I owe you?", "hurt"], ["midas", "The key, then. And some advice, free, which hurts. The palace still orders the monarch's plum jam. Six jars a month."], ["midas", "Somebody is eating it."], [null, "The chest key is light. It is only plated. Vael asks you not to spread that about."]],
    tiers: [T("knight", [6, 3], [[3, 3], [3, 3]]), T("knight", [5, 3], [[3, 3], [3, 3]]), T("king", [7, 3], [[3, 3], [3, 3]])] },

  { id: "regent", region: "regent", boss: true, name: "The Vacant Seat", rivals: ["regent", "corvane", "thessaly", "midas"], goal: { throne: true },
    before: [[null, "The locks open in the order you won them. Inside, somebody has swept the floor."], ["regent", "You'll forgive the dust sheets. The monarch is away. I keep the seat. It is a temporary arrangement."], ["you", "It has been eleven years."], ["regent", "Temporary is a generous word.", "smug"], ["corvane", "The left arm of that chair is worn. Ask who wears it."], ["regent", "After the game, I think."]],
    scene: [["regent", "Well. Then the arrangement is over.", "hurt"], [null, "The Regent unties the mask and lays it on the table, face up. The face behind it is older than the one on the coins. It is the one on the coins."], ["monarch", "I did go for a walk. When I came back, everyone was being so careful of the chair that I thought I would watch."], ["you", "You kept it empty yourself."], ["monarch", "I sat in it at night. The left arm wobbles. I never knew whom to tell."], ["monarch", "It's yours now, if you want it. You needn't. I'm told that was always allowed."]],
    tiers: [T("king", [8, 3], [3, 3])] },
];
const byId = Object.fromEntries(BATTLES.map(b => [b.id, b]));

// ---------- what a save holds ----------
// won: { id: seal bits } (1 won · 2 with 3+ hearts · 4 the battle's own goal) · order: halls in the order you took them on
const won = p => Object.keys(p.won).filter(id => byId[id]).length;
const bits = n => (n & 1) + (n >> 1 & 1) + (n >> 2 & 1);
const seals = p => Object.values(p.won).reduce((t, n) => t + bits(n), 0);
const keys = p => Object.keys(REGIONS).filter(r => p.won[r + "4"]);
// titles: something to wear after your name. They do nothing else
export const TITLES = [
  { id: "uninvited", text: "the Uninvited", how: "You set out.", got: () => true },
  { id: "heardof", text: "Newly Heard Of", how: "Win a battle.", got: p => won(p) >= 1 },
  { id: "upright", text: "Who Also Never Knelt", how: "Beat Warlord Corvane.", got: p => !!p.won.iron4 },
  { id: "step", text: "Friend of the Third Step", how: "Beat Abbess Thessaly.", got: p => !!p.won.stone4 },
  { id: "paid", text: "Paid in Full", how: "Beat Magnate Vael.", got: p => !!p.won.gold4 },
  { id: "keys", text: "Keybearer", how: "Hold all three keys.", got: p => keys(p).length === 3 },
  { id: "monarch", text: "Monarch, Provisionally", how: "Win the throne and sit.", got: p => !!p.endings.sit },
  { id: "leaver", text: "Last to Leave the Hall", how: "Win the throne and leave it empty.", got: p => !!p.endings.leave },
  { id: "sealed", text: "Signed and Sealed", how: `Collect all ${BATTLES.length * 3} seals.`, got: p => seals(p) === BATTLES.length * 3 },
];

export const setup = (b, tier, help = 0) => {
  const t = b.tiers[tier], pair = i => Array.isArray(t.them[0]) ? t.them[i] : t.them;
  return { level: t.level, start: [{ h: t.you[0] + help, g: t.you[1] }, ...b.rivals.map((_, i) => ({ h: pair(i)[0], g: pair(i)[1] }))] };
};
export function sealsFor(b, g) {   // what a finished, won game earns
  const me = g.players[0], w = g.winner; let n = 1;
  if (me.h >= 3) n |= 2;
  const q = b.goal, mine = g.reveal?.rows?.find(r => r.id === 0)?.cards || [], dealt = {};
  for (const e of g.reveal?.events || []) if (e.type === "hit" && e.from === 0) dealt[e.to] = (dealt[e.to] || 0) + e.n;
  // the last rival can fall to the very blow that meets a Throne's goal: the winner then names no card
  const throne = !!w.card || me.alive && (mine.includes("The Conqueror's Throne") && Object.values(dealt).some(n => n >= 2) || mine.includes("The Chest Throne") && me.g >= 15);
  if (q.throne ? throne : q.rounds ? g.round <= q.rounds : q.hearts ? me.h >= q.hearts : me.g >= q.gold) n |= 4;
  return n;
}

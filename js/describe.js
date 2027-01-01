// The words for a play: what a set of cards will do if everything goes as printed.
import ET from "./engine.js";

const { INFO } = ET;
const sum = a => a.reduce((t, x) => t + x, 0);
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const list = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
const uniq = a => [...new Set(a)];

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

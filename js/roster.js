// The lords. `look` is the brief the portraits are drawn from; `persona` drives js/ai.js; faction is what they favour.
export const ROSTER = {
  morwen:  { id: "morwen",  name: "Lady Morwen",    epithet: "the Patient",       faction: "Castle", persona: "warden",   look: "silver-haired older woman, high violet collar, calm half-lidded eyes, thin iron circlet" },
  aldric:  { id: "aldric",  name: "Lord Aldric",    epithet: "the Hammer",        faction: "Helmet",  persona: "brute",    look: "broad man, heavy red-brown beard, scarred brow, copper pauldrons, open helm" },
  osric:   { id: "osric",   name: "Baron Osric",    epithet: "Deep-Pockets",      faction: "Chest",  persona: "miser",    look: "round clean-shaven man, green velvet cap with feather, rings, gold chain, sly smile" },
  elspeth: { id: "elspeth", name: "Dame Elspeth",   epithet: "Oathkeeper",        faction: "Castle", persona: "warden",   look: "young knight, dark skin, close-cropped hair, violet gorget, steady gaze" },
  garrick: { id: "garrick", name: "Sir Garrick",    epithet: "Quick-to-Quarrel",  faction: "Helmet",  persona: "brute",    look: "lean man, blond moustache, copper half-helm pushed back, broken nose, grin" },
  isolde:  { id: "isolde",  name: "Lady Isolde",    epithet: "of the Counting-House", faction: "Chest", persona: "miser", look: "auburn braids pinned up, green gown with gold trim, monocle-like lens on a chain" },
  // bosses: one keeps each Throne
  corvane: { id: "corvane", name: "Warlord Corvane", epithet: "Who Never Knelt",  faction: "Helmet",  persona: "conqueror", boss: true, look: "full spiked iron helm, only burning eyes visible, torn copper cloak" },
  thessaly:{ id: "thessaly",name: "Abbess Thessaly", epithet: "the Unbroken",     faction: "Castle", persona: "saint",    boss: true, look: "ancient abbess, stone-grey hooded habit, violet stole, pale eyes" },
  midas:   { id: "midas",   name: "Magnate Vael",    epithet: "Who Bought the Sea", faction: "Chest", persona: "magnate", boss: true, look: "gaunt man, skin dusted with gold leaf, green silk robe, coin-crown" },
  regent:  { id: "regent",  name: "The Regent",      epithet: "of the Empty Throne", faction: "Helmet", persona: "schemer", boss: true, look: "masked figure, smooth white porcelain mask, black and gold robes, hollow crown" },
};
export const RIVALS = ["morwen", "aldric", "osric", "elspeth", "garrick", "isolde"];   // the playtest's six
// what the player can wear: six heraldic crests, drawn by js/portraits.js
export const CRESTS = ["stag", "raven", "lion", "wolf", "boar", "swan"];

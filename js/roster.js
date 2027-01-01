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
  // met in the later campaigns
  wenna:  { id: "wenna",  name: "Wenna",          epithet: "the Ferrywoman",      faction: "Castle", persona: "warden",  look: "broad-shouldered older woman, brown skin, grey-streaked thick plait over one shoulder, oilskin hood pushed back, short clay pipe, unhurried" },
  rook:   { id: "rook",   name: "Captain Rook",   epithet: "Between Wars",        faction: "Helmet", persona: "brute",   look: "mercenary woman, short black hair with one white streak, eyepatch, collar of black feathers over copper mail, crooked smile" },
  quill:  { id: "quill",  name: "Master Quill",   epithet: "Forger to the Crown", faction: "Chest",  persona: "miser",   look: "thin man, tall forehead, very long nose, small round spectacles, pointed goatee, green coat, a quill behind one ear, ink on the cheek" },
  hob:    { id: "hob",    name: "Hob",            epithet: "of the Kitchens",     faction: "Chest",  persona: "miser",   look: "huge round-faced cook, brown skin, tall floppy white cap, enormous moustache, flour on one cheek, green neckerchief" },
  tansy:  { id: "tansy",  name: "Tansy",          epithet: "Who Keeps Geese",     faction: "Helmet", persona: "brute",   look: "freckled young woman, wide straw hat, two ginger bunches, copper shawl, gap teeth, a goose looking over her shoulder" },
  anselm: { id: "anselm", name: "Brother Anselm", epithet: "the Lamplighter",     faction: "Castle", persona: "saint",   look: "bald dark-skinned monk, long white beard, violet cowl, heavy sleepy eyes, a lit taper" },
  odile:  { id: "odile",  name: "Lady Odile",     epithet: "the Monarch’s Sister", faction: "Helmet", persona: "conqueror", boss: true, look: "tall severe old woman, steel-grey hair in a high roll, copper riding coat with a standing collar, the same big nose as the monarch, one raised brow" },
  monarch:{ id: "monarch", name: "The Old Monarch", epithet: "Out Walking",       faction: "Castle", persona: "schemer", boss: true, look: "weathered old face with a big nose and a pale band across the brow where a crown used to be, white stubble, patched walking coat, soft felt hat, a sprig in the hatband; the face on the coins, and the face under the Regent's mask" },
};
export const RIVALS = ["morwen", "aldric", "osric", "elspeth", "garrick", "isolde"];   // the playtest's six
// what the player can wear: six heraldic crests, drawn by js/portraits.js
export const CRESTS = ["stag", "raven", "lion", "wolf", "boar", "swan"];
export const short = id => ROSTER[id].name.split(" ").pop();

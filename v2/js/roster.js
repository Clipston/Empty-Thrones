// The new versions' cast: the ten lords of the classic game, and eight met in the new campaigns.
// Adds them to the shared ROSTER, so that sessions, bots and barks know them too. `look` is the brief for v2/js/portraits.js.
import { ROSTER, RIVALS, CRESTS } from "../../js/roster.js";
import { LINES } from "../../js/barks.js";

export const NEW = {
  wenna:  { id: "wenna",  name: "Wenna",          epithet: "the Ferrywoman",      faction: "Castle", persona: "warden",  look: "broad-shouldered older woman, brown skin, grey-streaked thick plait over one shoulder, oilskin hood pushed back, short clay pipe, unhurried" },
  rook:   { id: "rook",   name: "Captain Rook",   epithet: "Between Wars",        faction: "Helmet", persona: "brute",   look: "mercenary woman, short black hair with one white streak, eyepatch, collar of black feathers over copper mail, crooked smile" },
  quill:  { id: "quill",  name: "Master Quill",   epithet: "Forger to the Crown", faction: "Chest",  persona: "miser",   look: "thin man, tall forehead, very long nose, small round spectacles, pointed goatee, green coat, a quill behind one ear, ink on the cheek" },
  hob:    { id: "hob",    name: "Hob",            epithet: "of the Kitchens",     faction: "Chest",  persona: "miser",   look: "huge round-faced cook, brown skin, tall floppy white cap, enormous moustache, flour on one cheek, green neckerchief" },
  tansy:  { id: "tansy",  name: "Tansy",          epithet: "Who Keeps Geese",     faction: "Helmet", persona: "brute",   look: "freckled young woman, wide straw hat, two ginger bunches, copper shawl, gap teeth, a goose looking over her shoulder" },
  anselm: { id: "anselm", name: "Brother Anselm", epithet: "the Lamplighter",     faction: "Castle", persona: "saint",   look: "bald dark-skinned monk, long white beard, violet cowl, heavy sleepy eyes, a lit taper" },
  odile:  { id: "odile",  name: "Lady Odile",     epithet: "the Monarch’s Sister", faction: "Helmet", persona: "conqueror", boss: true, look: "tall severe old woman, steel-grey hair in a high roll, copper riding coat with a standing collar, the same big nose as the monarch, one raised brow" },
  monarch:{ id: "monarch", name: "The Old Monarch", epithet: "Out Walking",       faction: "Castle", persona: "schemer", boss: true, look: "weathered old face with a big nose and a pale band across the brow where a crown used to be, white stubble, patched walking coat, soft felt hat, a sprig in the hatband; the face on the coins, and the face under the Regent's mask" },
};
Object.assign(ROSTER, NEW);
// what the new lords say; filled in by story.js, same occasions as js/barks.js
export const addLines = lines => Object.assign(LINES, lines);
export const short = id => ROSTER[id].name.split(" ").pop();
export { ROSTER, RIVALS, CRESTS };

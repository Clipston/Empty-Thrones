// The second and third parts of the three campaigns. Nobody hears of a part until every battle of the one before it is won (`open` in js/campaign.js).
// A battle: as in js/campaign.js. id · name · rivals · goal (the third seal) · mood (the hall behind the table: js/scene.js, and its music) · needs: any one of these opens it
//   level, you, them: how well they play, and hearts at the start (them: one number for all, or one each). Gold is 3 for everybody. Tuned with tools/campaign-odds-walk.mjs.
// Words: js/story-seat.js, js/story-walk.js, js/story-kitchen.js. Maps: js/maps/. Faces: js/faces/. Table talk: js/barks-later.js.
import { QUEUE, CHAIRS } from "./story-seat.js";
import { WINTER, MIDSUMMER } from "./story-walk.js";
import { BELOW, BREAKFAST } from "./story-kitchen.js";

// down the queue, from the palace door to the harbour
const queue = [
  { id: "step",     name: "The Front Step",       rivals: ["garrick", "elspeth"],            goal: { rounds: 9 },    mood: "quay",   needs: [],                     level: "knight", you: 5, them: 3 },
  { id: "tickets",  name: "Number One",           rivals: ["quill", "osric"],                goal: { gold: 6 },      mood: "gold",   needs: ["step"],               level: "knight", you: 5, them: 3 },
  { id: "tree",     name: "The Family Tree",      rivals: ["florian"],                       goal: { throne: true }, mood: "quay",   needs: ["tickets"],            level: "king",   you: 5, them: 3 },
  { id: "soup",     name: "The Soup Line",        rivals: ["rook", "hob"],                   goal: { hearts: 5 },    mood: "iron",   needs: ["tickets"],            level: "knight", you: 5, them: 3 },
  { id: "beans",    name: "A Row of Beans",       rivals: ["thessaly", "morwen"],            goal: { rounds: 11 },   mood: "stone",  needs: ["tree", "soup"],       level: "knight", you: 5, them: 3 },
  { id: "stands",   name: "One Stands",           rivals: ["corvane", "aldric"], boss: true, goal: { throne: true }, mood: "iron",   needs: ["beans"],              level: "knight", you: 5, them: [5, 3] },
  { id: "buyout",   name: "The Weigh-House",      rivals: ["midas", "isolde"],               goal: { gold: 7 },      mood: "gold",   needs: ["stands"],             level: "king",   you: 6, them: 3 },
  { id: "mother",   name: "By Friday",            rivals: ["florian", "odile"],              goal: { hearts: 5 },    mood: "quay",   needs: ["stands"],             level: "knight", you: 5, them: 3 },
  { id: "forty",    name: "The Forty Places",     rivals: ["rook", "garrick", "quill", "osric", "elspeth"], goal: { rounds: 10 }, mood: "quay", needs: ["buyout", "mother"], level: "knight", you: 7, them: 3 },
  { id: "vane",     name: "The End of the Queue", rivals: ["vane"], boss: true, last: true,  goal: { throne: true }, mood: "quay",   needs: ["forty"],              level: "king",   you: 5, them: 4 },
];
// over the sea, and up through the rooms of the Empress's gallery
const chairs = [
  { id: "boat",     name: "The Night Boat",       rivals: ["wenna", "aldric"],               goal: { rounds: 10 },   mood: "quay",    needs: [],                    level: "king",   you: 6, them: 3 },
  { id: "customs",  name: "Anything to Declare",  rivals: ["quill", "osric"],                goal: { gold: 7 },      mood: "gold",    needs: ["boat"],              level: "king",   you: 6, them: 3 },
  { id: "ludo",     name: "Please Do Not Sit",    rivals: ["ludo"],                          goal: { throne: true }, mood: "gallery", needs: ["customs"],           level: "king",   you: 4, them: 3 },
  { id: "ice",      name: "The Ice Chair",        rivals: ["elspeth", "ludo"],               goal: { hearts: 5 },    mood: "gallery", needs: ["ludo"],              level: "king",   you: 6, them: 3 },
  { id: "kings",    name: "Four Kings",           rivals: ["corvane", "rook"],               goal: { throne: true }, mood: "iron",    needs: ["ludo"],              level: "king",   you: 6, them: 3 },
  { id: "small",    name: "The Small Chairs",     rivals: ["thessaly", "morwen"],            goal: { rounds: 12 },   mood: "stone",   needs: ["ice", "kings"],      level: "king",   you: 6, them: 3 },
  { id: "letters",  name: "The Letter Room",      rivals: ["isolde", "midas"],               goal: { gold: 7 },      mood: "gold",    needs: ["small"],             level: "king",   you: 6, them: 3 },
  { id: "nineteen", name: "Number Nineteen",      rivals: ["ludo", "florian", "aldric"],     goal: { throne: true }, mood: "gallery", needs: ["small"],             level: "king",   you: 7, them: 3 },
  { id: "hinge",    name: "The Forty-First",      rivals: ["vane", "rook"],                  goal: { hearts: 5 },    mood: "gallery", needs: ["letters", "nineteen"], level: "king", you: 6, them: 3 },
  { id: "empress",  name: "The Empress Stands",   rivals: ["berenice", "vane"], boss: true, last: true, goal: { throne: true }, mood: "gallery", needs: ["hinge"], level: "king",  you: 6, them: [4, 3] },
];
// north, through the snow, to a village in the fold of the map
const winter = [
  { id: "post",     name: "The Last Post",        rivals: ["pell"],                          goal: { rounds: 9 },    mood: "snow",   needs: [],                     level: "knight", you: 4, them: 3 },
  { id: "iceferry", name: "The Ice Ferry",        rivals: ["wenna", "anselm"],               goal: { hearts: 5 },    mood: "snow",   needs: ["post"],               level: "knight", you: 5, them: 3 },
  { id: "sledge",   name: "The Goose Sledge",     rivals: ["tansy", "osric"],                goal: { gold: 6 },      mood: "snow",   needs: ["iceferry"],           level: "knight", you: 5, them: 3 },
  { id: "smithy",   name: "The Smithy",           rivals: ["aldric", "garrick"],             goal: { rounds: 9 },    mood: "iron",   needs: ["iceferry"],           level: "knight", you: 5, them: 3 },
  { id: "bed",      name: "One Bed",              rivals: ["odile", "monarch"],              goal: { throne: true }, mood: "stone",  needs: ["sledge", "smithy"],   level: "knight", you: 5, them: 3 },
  { id: "signpost", name: "The Bare Board",       rivals: ["quill", "isolde"],               goal: { gold: 7 },      mood: "snow",   needs: ["bed"],                level: "king",   you: 6, them: 3 },
  { id: "drift",    name: "The Buried Border",    rivals: ["elspeth", "rook"],               goal: { hearts: 5 },    mood: "snow",   needs: ["bed"],                level: "king",   you: 6, them: 3 },
  { id: "snowed",   name: "Snowed In",            rivals: ["hob", "tansy", "garrick", "anselm"], goal: { rounds: 11 }, mood: "iron", needs: ["signpost", "drift"], level: "knight", you: 7, them: 3 },
  { id: "gate",     name: "The Good Gate",        rivals: ["hild", "pell"],                  goal: { hearts: 5 },    mood: "snow",   needs: ["snowed"],             level: "king",   you: 6, them: 3 },
  { id: "laid",     name: "The Laid Table",       rivals: ["hild"], boss: true, last: true,  goal: { throne: true }, mood: "snow",   needs: ["gate"],               level: "king",   you: 5, them: 4 },
];
// the fair on Goose Common
const midsummer = [
  { id: "wicket",   name: "The Wicket Gate",      rivals: ["tansy", "quill"],                goal: { rounds: 9 },    mood: "fair",   needs: [],                     level: "king",   you: 6, them: 3 },
  { id: "bell",     name: "Ring the Bell",        rivals: ["aldric", "garrick"],             goal: { rounds: 9 },    mood: "fair",   needs: ["wicket"],             level: "king",   you: 6, them: 3 },
  { id: "pies",     name: "The Pie Tent",         rivals: ["hob", "osric"],                  goal: { hearts: 5 },    mood: "fair",   needs: ["wicket"],             level: "king",   you: 6, them: 3 },
  { id: "oriel",    name: "The Green Tent",       rivals: ["oriel"],                         goal: { throne: true }, mood: "gold",   needs: ["bell", "pies"],       level: "king",   you: 4, them: 3 },
  { id: "raft",     name: "The Raft Race",        rivals: ["rook", "wenna"],                 goal: { throne: true }, mood: "fair",   needs: ["oriel"],              level: "king",   you: 6, them: 3 },
  { id: "flowers",  name: "The Flower Show",      rivals: ["morwen", "odile"],               goal: { gold: 7 },      mood: "fair",   needs: ["oriel"],              level: "king",   you: 6, them: 3 },
  { id: "rain",     name: "Rain Stops Play",      rivals: ["hild", "pell", "oriel"],         goal: { rounds: 11 },   mood: "table",  needs: ["raft", "flowers"],    level: "king",   you: 7, them: 3 },
  { id: "four",     name: "The Last Four",        rivals: ["monarch", "odile"],              goal: { throne: true }, mood: "fair",   needs: ["rain"],               level: "king",   you: 6, them: 3 },
  { id: "bonfire",  name: "The Bonfire",          rivals: ["anselm", "isolde", "hob", "rook", "morwen"], goal: { rounds: 10 }, mood: "fair", needs: ["four"],        level: "knight", you: 7, them: 3 },
  { id: "wick",     name: "The Final",            rivals: ["wick"], boss: true, last: true,  goal: { throne: true }, mood: "fair",   needs: ["bonfire"],            level: "king",   you: 4, them: 4 },
];
// one night each: the hearts left at one table go with you to the next
const below = [
  { id: "trap",     name: "The Trapdoor",         rivals: ["hob", "tansy"],                  mood: "below",  level: "squire", them: 2 },
  { id: "laundry",  name: "The Laundry",          rivals: ["elspeth", "isolde"],             mood: "below",  level: "squire", them: 2 },
  { id: "rats",     name: "The Rat Run",          rivals: ["grizel"],                        mood: "below",  level: "knight", them: 2 },
  { id: "icehouse", name: "The Ice House",        rivals: ["rook", "aldric"],                mood: "stone",  level: "squire", them: 2 },
  { id: "bells",    name: "The Bell Board",       rivals: ["osric", "quill"],                mood: "gold",   level: "squire", them: 2 },
  { id: "well",     name: "The Old Well",         rivals: ["grizel", "morwen"],              mood: "below",  level: "squire", them: 2 },
  { id: "crumb",    name: "The Kitchen Below",    rivals: ["crumb"], boss: true, last: true, mood: "below",  level: "knight", them: 3, goal: { throne: true } },
];
const breakfast = [
  { id: "pastry",   name: "The Pastry Table",     rivals: ["crumb", "hob"],                  mood: "feast",  level: "squire", them: 2 },
  { id: "lift",     name: "The Dumb Waiter",      rivals: ["garrick", "tansy"],              mood: "iron",   level: "squire", them: 2 },
  { id: "stairs",   name: "The Back Stairs",      rivals: ["grizel", "elspeth"],             mood: "stone",  level: "knight", them: 2 },
  { id: "silver",   name: "The Silver Room",      rivals: ["pomfret"],                       mood: "feast",  level: "knight", them: 2 },
  { id: "gallery",  name: "The Cooks' Gallery",   rivals: ["isolde", "quill", "osric"],      mood: "gold",   level: "squire", them: 2 },
  { id: "doors",    name: "The Great Doors",      rivals: ["pomfret", "rook", "morwen"],     mood: "regent", level: "squire", them: 2 },
  { id: "pim",      name: "The High Table",       rivals: ["pim"], boss: true, last: true,   mood: "feast",  level: "king",   them: 3, goal: { throne: true } },
];

// of: the campaign it goes on with · hall: whose calm music its map has (js/audio.js) · night: hearts at the first table, what is added at each later one, the most one can carry
export const PARTS = [
  { id: "seat2",    of: "seat",    part: 2, name: "The Queue",        story: QUEUE,     battles: queue },
  { id: "seat3",    of: "seat",    part: 3, name: "Forty-One Chairs", story: CHAIRS,    battles: chairs },
  { id: "walk2",    of: "walk",    part: 2, name: "The Winter Road",  story: WINTER,    battles: winter },
  { id: "walk3",    of: "walk",    part: 3, name: "Midsummer",        story: MIDSUMMER, battles: midsummer },
  { id: "kitchen2", of: "kitchen", part: 2, name: "Where’s Pim?",     story: BELOW,     battles: below,     night: { hearts: 6, more: 1, most: 9 } },
  { id: "kitchen3", of: "kitchen", part: 3, name: "Breakfast",        story: BREAKFAST, battles: breakfast, night: { hearts: 6, more: 1, most: 9 } },
];

// titles to wear: [id, words, how it is earned, test(progress, seals)]
export const LATER_TITLES = {
  seat2: [["queued", "Second in the Queue", "Beat Garrick to it", p => p.won.step], ["pushed", "Who Also Never Pushed In", "Beat Corvane, standing", p => p.won.stands], ["lastline", "A Queue of One", "Beat Vane", p => p.won.vane], ["stamped", "Stamped on Every Page", "All 30 seals", (p, n) => n === 30]],
  seat3: [["nosit", "Who Leaned on Number Six", "Beat Ludo", p => p.won.ludo], ["hinge", "Keeper of the Hinge", "Find your own chair", p => p.won.hinge], ["ours", "Who Brought It Home", "Win, and take yours", p => p.endings.ours], ["allhome", "Who Took Them All Back", "Win, and take them all", p => p.endings.all], ["receipts", "Forty-One Receipts", "All 30 seals", (p, n) => n === 30]],
  walk2: [["late", "Eleven Years Late", "Beat Pell", p => p.won.post], ["pulled", "Who Pulled the Goose", "Beat Tansy and Osric", p => p.won.sledge], ["sixtysecond", "Of the Sixty-Second", "Win at the laid table", p => p.won.laid], ["unfolded", "Sixty-Two Villages", "All 30 seals", (p, n) => n === 30]],
  walk3: [["foreseen", "As Foretold", "Beat Oriel", p => p.won.oriel], ["pies", "Third in Pies", "Beat Hob and Osric", p => p.won.pies], ["taught", "Who Taught Wick", "Win, and show how", p => p.endings.show], ["learned", "Taught by Wick", "Win, and ask how", p => p.endings.ask], ["nohelp", "Nobody Helped", "All 30 seals", (p, n) => n === 30]],
  kitchen2: [["twitch", "Who Didn’t Twitch", "Beat Grizel", p => p.won.rats], ["onions", "Follower of Onions", "Beat Mother Crumb", p => p.won.crumb]],
  kitchen3: [["announced", "Announced, as Something", "Beat Sir Pomfret", p => p.won.silver], ["place", "Place Two Hundred and One", "Win, and sit with Pim", p => p.endings.stay], ["dishes", "Who Did the Washing-Up", "Win, and wash up", p => p.endings.wash]],
};

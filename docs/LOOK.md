# How the game looks and feels

There is one version of the game. It was called Court while there were three; the first game and the War map are in the git history, before January 2027.

## What the designer asked for
- User friendly, intentional, simple. **Reduce unneeded text and descriptions to zero**; keep what the lords say, and what is truly needed.
- **The table** (`js/places.js`, `css/battle.css`): the lords' plates above, the three decks between, your hand with its words, your plate beside the main button.
- **The cards are the printed cards**, with slightly larger words. No card design of our own (there was one; the designer preferred the original). Each thought stays together where a line breaks.
- **"Don't buy" is prominent**: a large button right under the decks (beside them on a low screen), not down by your plate. When buying (`stall` in `table.js`): three piles that hover in one row, each with how many cards are left.
- Hands are always 3 cards.
- The people are the same people, drawn far better: designed, not generated-looking.
- **The cards act on each other; no arrows or strokes from lord to lord.** You should see whether a shield blocked.
- **No crossed-out numbers.** Only the amount that is added or taken stands beside a number, and runs out into it smoothly.
- Modern, good-feeling flow.
- **Music made after the film score of Gladiator** (it was "Stairway to Heaven" for a while; that wasn't it), **different in every area**, with slightly escalated, intense music for the intense parts: the player's hearts low, the player or a rival close to winning. The sounds belong to the same orchestra. It is our own music in that language (a duduk over low strings, slow noble tunes, Spanish guitar, voices without words, war drums and brass in threes); don't copy the film's melodies. In the menus the flute hands over softly to a second, heavy part (not a flute) and back, about every 20 seconds. How: `tools/music/README.md`. When: `js/tension.js`.
- **A game ends with a summary**: who won and how, then a table of what every lord did. No large portrait there: the winner is a small crowned medallion.
- **Throne sounds must not get repetitive**: the full sound the first time a Throne is seen with a lord and in a play that wins with it, a smaller one of the same kind otherwise.

## The touches
Before you lock a card in, its result is previewed on the real numbers (+2 beside your gold, a −1 by every rival), not described.
Then: redrawn lords whose faces change with what happens, speech, cards that act on each other, a tap to hurry the reveal, decks that hover, a closer look on press and hold (or right-click). The lords are painted busts in arched niches that lean forward when they act.

## The end, and the Throne sounds (`js/tale.js`)
`follow(session)` counts what every lord does: damage dealt, Strikes blocked, gold earned, cards bought, when they fell and to whom, and which Thrones were seen with them. It is saved with the game, so a game picked up later is told whole. `table.js` shows it in `summary()` (every mode but the lesson) and asks it in `fanfare()` whether a Throne is new. Buying a Throne counts as seeing it, for the lord who bought it.

## How the cards act (`js/clash.js`)
`table.js` has the order and the numbers, `Clash` shows it.
- **Paying**: coins drop into the price on the card.
- **Strike**: the sword leaves the round picture on its card (which stays empty meanwhile) and flies at every rival's card, larger the harder it hits. Hired Blades alone: it comes up and drops.
- **Shield**: the shield rises in front of its card before the first blow. A sword stops there and is thrown back; the shield stays up with a nick until the cards are cleared. An Assassin's blade knocks it aside.
- **No shield**: the sword cuts through the card, leaves a cut, and breaks a heart on the plate behind.
- **Cards that need each other** (Battle Standard, Hired Blades, Levy, Plunder, War Loan, Harvest) knock together before the extra comes out.
- **Gather and other gold**: coins pour out of the card that gives them. **Toll Gate** takes the discarded card first. **Infirmary, Harvest**: hearts rise out of the card.
- A Throne that misses its goal goes dark; the cards of a lord who is out fall over; buying sends coins to the deck.
Numbers: `Board.tally`. A chip with the amount stands on that lord's own plate and counts down as the number counts up or down.

## The look stays
The designer likes: the torch-lit hall (`js/scene.js`), the title, the pen-and-parchment campaign map, iron, brass, wood, parchment, the card colours.
Tokens: `css/base.css`.

## House style
No emoji, no all-caps labels, no letter-spaced capitals, no glassy panels. Plain short words.
Phone portrait (390×844, down to 360×640) comes first, then landscape phone (844×390) and laptop (1280×800). Nothing scrolls in a battle (the end page may, with many lords on a small screen).
Touch targets 44px+. No type under 13px. `app.reduced()`: nothing moves, every result still shows. Everything works from the keyboard and has an accessible name.
The page may run in a sandboxed iframe: no alert/confirm/prompt/window.open. Names typed by people are text: escape them.

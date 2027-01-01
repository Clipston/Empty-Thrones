# Empty Thrones

The video game of the card game Empty Thrones, for 1 to 6 lords. Everyone picks cards in secret, all cards flip at once,
and the last lord standing wins, unless someone meets the goal of a Throne first.

## Play

    npm start        # then open http://localhost:8080

There is nothing to install or build: it is a static page (`index.html`, `js/`, `css/`, `cards/`, `icons/`), so any static host will do.

- **Learn to play**: a short lesson on the real table
- **Campaign**: 13 battles through three halls, then the Regent
- **Quick game**: 1 to 5 computer lords at three levels (squire, knight, king)
- **Pass and play**: 2 to 6 people on one device
- **Play online**: only where the page runs on claude.ai, which stores the shared tables
- **Versions** (top left of the title): the classic game, and three others with the same rules, the same saves and the same cards,
  redrawn lords, new music and two more campaigns. They differ in how the table looks and feels: `docs/V2.md`

## Changing a card or a rule

The rules live in `js/engine.js`. They began as version 131 of the playtest. Changed since then (version 132):

- Infirmary no longer makes you discard a card.
- The factions are Helmet, Castle and Chest.
- Cards say "If played with" instead of "With".
- Every lord starts every battle with 3 gold. Campaign battles are balanced with hearts and skill.

1. Edit the card in `CARDS` (and `COPIES`, or the other tables just below it) and raise `VERSION`, so that saved games from older rules start fresh.
2. A new kind of effect also goes in `resolveCards()`. Add an `ev(...)` for it so that the reveal can show it.
3. Replace the card's picture in `cards/` (440×669 WebP), or for its words alone change `tools/cards-print.json` and run `tools/cards-print.py` on the picture.
4. Check the words that describe cards elsewhere: `js/codex.js` (rules), `js/cards.js` (tips), `js/tutorial.js`. `tests/v2.test.mjs` compares what is printed with the engine, and plays it.
5. Run `npm test`. `tests/parity.test.mjs` compares the engine with the playtest's, so it will fail after a deliberate change:
   note the change at the top of that file, as was done for version 132.
6. The bots read most of a card's effect from the tables, but the king was trained on today's cards. `tools/train-king/` has the training scripts.

## Tools

    npm test                          # rules, sessions, bots, online, records
    node tools/simulate.mjs 3000 4    # how games are won, and by which faction (3000 games, 4 lords)
    node tools/arena.mjs              # bot levels against each other
    node tools/campaign-odds.mjs      # win rate of every campaign battle
    node tools/campaign-odds-v2.mjs   # the same for the new versions' campaigns
    python3 tools/cards-print.py DIR  # sets the words on the cards (tools/cards-print.json); DIR holds the faces as first drawn
    python3 tools/cards-v2.py         # cuts the emblems out of the cards, for the new versions

`docs/ARCHITECTURE.md` explains how the parts fit together.

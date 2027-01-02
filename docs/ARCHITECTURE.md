# Empty Thrones: how the video game is put together

A static page with native ES modules. No build step, no dependencies, no network calls except Google Fonts
(and, for online play, the claude.ai `db` capability). `npm start` serves it; `npm test` runs the tests.

**The rules belong to the designer.** `js/engine.js` is the playtest's engine (v131), checked against the original in
`tests/fixtures/playtest-engine.cjs`. Never change a rule, a cost, a card or a card's text to suit the game around it.
Card faces are the designer's art in `cards/*.webp` (440×669) and are always shown as they are: no redrawing, no overlays that hide text.
Their words are set slightly larger than first drawn, by `tools/cards-print.py` from `tools/cards-print.json`, which also says where each line breaks.
Words beside a card keep the same grouping (`thoughts()` in `js/cards.js`): each sentence on its own line, a condition together, then what it gives.

## Look
What the designer asked for, and the touches on the table: `docs/LOOK.md`.
A torch-lit throne hall at night: iron frames, brass edges, parchment, and the three factions' colours from the cards
(Helmet copper, Castle violet, Chest green). One palette in day and night. Tokens and shared classes (`.btn`, `.panel`, `.sheet`) are in `css/base.css`.
Names and titles use `--display` (IM Fell English SC), everything read in play uses `--body` (Crimson Text, the cards' own face).
**Phone portrait (390×844, and down to 360×640) comes first**; then landscape phone (844×390), tablet and laptop (1280×800).
Touch targets 44px+. Nothing below 14px. No emoji as icons, no all-caps labels, no letter-spaced capitals. Plain, short words; "lord", "heart", "gold".
With `app.reduced()` true, nothing moves or shakes, but every result is still shown.
The page runs in a sandboxed iframe: no alert/confirm/prompt, no window.open, no service worker, no downloads. Audio starts only after a tap.
Any name a person typed or that came from the network is text: use textContent or escape it.

## Files
| file | exports | what it is |
|---|---|---|
| `js/engine.js` | `ET` | rules, plain-JSON state |
| `js/session.js` | `Session`, `LocalSession` | turn order; what the battle screen talks to |
| `js/main.js` | `app` | shell and screen switching |
| `js/store.js` | `store`, `settings` | saved data |
| `js/backup.js` | `createBackup` | private copy of saved data in the page storage (`data/users/<id>/progress`), newest wins |
| `js/roster.js` | `ROSTER`, `RIVALS`, `CRESTS` | the lords |
| `js/ai.js` | `install(ET)` | bots: levels and personas |
| `js/scene.js` `js/scene-halls.js` | `createScene(canvas, app)` | the hall behind everything; the six halls of the later parts are in `scene-halls.js` |
| `js/fx.js` | `createFx(canvas, app)` | particles and impacts over everything |
| `js/audio.js` `js/tension.js` `audio/` | `createAudio(app)`, `tension()` | recorded music and sounds (made by `tools/music/`), and how tense the music is |
| `js/cards.js` `css/cards.css` | card elements | see below |
| `js/portraits.js` | `portrait()`, `crest()` | drawn faces and crests; the lords of the later parts are in `js/faces/` |
| `js/battle.js` | `screens.battle` | joins the two below |
| `js/table.js` `css/table.css` | `mountTable()` | the course of a battle: choosing, buying, the order of a reveal, the end and its summary |
| `js/board.js` `js/clash.js` `css/battle.css` `css/board.css` | `Board`, `Clash` | the table as it is drawn, and the cards acting on each other |
| `js/describe.js` | `describe()` | what a choice does, in words |
| `js/tale.js` | `follow(session)`, `meet()`, `howWon()` | what every lord did in a game |
| `js/places.js` | `places()` | where everything on the table goes |
| `js/reveal.js` | `plan()`, `goal()`, `partner()` | a round's events, sorted for showing |
| `js/menus.js` `css/menus.css` | `screens.title/setup/settings`, `openPause(app)` | |
| `js/campaign.js` `css/campaign.css` | `screens.campaign`, `resume(app, save)` | the three campaigns, each in three parts. A part says nothing of itself until every battle of the one before is won (`complete()`) |
| `js/stages.js` `js/story-*.js` `css/stages.css` | `PARTS`, `LATER_TITLES` | the second and third parts: their battles, words, titles and the strip above the map |
| `js/maps/` | `{ sheets, draw(kind, progress) }` | the drawn maps, one file for each later part, the three first ones in `first.js`, the pen they share in `pen.js` |
| `js/seat.js` `js/story.js` `js/barks.js` | `BATTLES`, `setup()`; the campaigns' words; `bark()` | the thirteen battles of The Vacant Seat; what the lords say (the later lords: `js/barks-later.js`) |
| `js/tutorial.js` `js/lesson.js` `css/tutorial.css` | `screens.tutorial`; `TutorialSession`, `Coach` | the lesson's script, and what runs it |
| `js/online.js` `css/online.css` | `screens.online`, `available()` | |
| `js/hotseat.js` | `screens.hotseat`, `HotseatSession`, `resume(app, save)` | |
| `js/codex.js` `css/codex.css` | `screens.codex`, `openRules(app)` | cards and rules |
| `js/records.js` | `screens.records`, `record(session, app)` | tallies and deeds |

A screen is `(root, app, params) => cleanup?`. `root` is an empty `<section class="screen NAME">`. Scope CSS under `.NAME` (or a prefix) so parts don't collide.
Each part must import without side effects on the page, and must survive any other part missing (`app.fx`, `app.scene`, `app.audio` are inert stand-ins when absent;
guard imports of non-core modules by reaching through `app.parts.X?.fn?.()` rather than a static import. Core = engine, session, store, roster. `cards.js` and `portraits.js` may be statically imported too).

## Engine state `g`
`{ v, round, phase: "choose"|"buy"|"over", players[], decks: {Helmet,Castle,Chest: [card names]}, gone: [], reveal, winner, buyLog }`
Player: `{ id, name, human, h (hearts), g (gold), deck[], hand[], disc[], alive, ai?: {level, persona} }`. Cards are names; `ET.INFO[name]` = `{ name, fac, move, pc (play cost), oneUse, text, throne, start }`.
Discard piles are public. Hands and deck order are secret: never show or let a bot use another lord's hand, deck order, or a faction deck's order. Counts are public.
`ET.legalPlay(p, idxs)` → `{ok, why?, cards?}`; `ET.legalSets(p)`; a play is `{ idxs, picks }`, `picks` from `ET.discardKey(card, nth)` → `[index into the hand that is left after removing the played cards]`.
Toll Gate (`card in ET.DISCARD`) needs such a pick when a card would be left in hand (missing → the first one goes).
`g.winner` = `{ id, ids, how, card, tie }`. `g.reveal` = `{ round, events, rows: [{ id, name, cards, h0, h1, g0, g1, taken, notes, hits, out }] }`.

`reveal.events`, in order: `pay {seat,n}` · `stuck {seat,cards}` · `fizzle {seat,card}` · `block {from,to,card}` · `hit {from,to,card,n,pierce}` ·
`gold {seat,n,card,base}` · `heal {seat,n,card}` · `discard {seat,card,by}` · `knockout {seat}` · `remove {seat,card}` · `win {seats,how,card,tie}`.
Hearts and gold change all at once in the rules (a heal can save a lord from a hit): replay hits and heals for show, but a lord is only out on `knockout`, and end on the row's `h1` and `g1`.

## Session events (each is awaited: return a promise to hold the game while you animate)
`start` → loop: `choose` (player picks; screen calls `session.submitPlay({idxs,picks})`) or `spectate` (you're out) →
`reveal {before, reveal}` → `over {winner}` or: `buy` (only if you can; screen calls `session.submitBuy(faction|null)`) →
`bought {before, log:[{id,name,fac,card,paid}]}` (show the card only if `id === session.seat`) → `draw {before}` → next `choose`.
Other events a mode may send: `handoff {seat}` (hot seat: hide everything until that person taps), `status {text, seats:{[seat]:"Choosing"|"Locked in"|…}}` (online), `seat` (viewer seat changed: redraw), `resync` (redraw from `g`, no animation).
Every event carries `g`. `session.seat` is whose hand is shown (may be -1: watching). `session.meta(i)` = `{ name, crest?, rosterId?, faction?, epithet?, you?, bot }`. `session.fast` true → play everything at triple speed.
A handler for `choose` or `buy` must return promptly (after its intro animation), not wait for the player.
Subclasses use `waitFor(kind)` **before** emitting `choose`/`buy`.

## `app`
`app.go(screen, params)` · `app.play(session, {onEnd})` · `app.startLocal({rivals, level, start, mode, battle}, {onEnd})` · `app.resume()` · `app.hasSave()` · `app.quit()` ·
`app.toast(text)` · `await app.modal(htmlOrEl, {dismiss, cls})` → `data-close` value · `app.haptic(ms)` · `app.reduced()` · `app.settings.get/set/on/all` · `app.store.get/set`.
Settings: `name, crest, music 0..1, sfx 0..1, speed (0.5 slow, 1, 2 fast), reduceMotion, haptics, confirmPlay`. Screens: `title setup settings battle campaign tutorial online hotseat codex records`.
`onEnd` gets `{ session, winner, won, tie }` once the player leaves the end of a battle (the campaign and the lesson use it). Levels: `squire` (easy), `knight` (normal), `king` (hard).

### `app.scene` (canvas behind the UI)
`set(mood, opts?)` with mood `title | table | iron | stone | gold | regent | quay | gallery | snow | fair | below | feast | victory | defeat | quiet`, cross-fading · `pulse(kind)` (`strike|shield|gold|throne`: the torches answer) · `pause(bool)`.

### `app.fx` (canvas over the UI, viewport px; every call returns a promise that settles when the main beat is done, ≤900ms at speed 1)
`slash(from, to, {n, pierce})` · `block(at)` · `coins(from, to, n)` · `hearts(at, n)` (lost) · `heal(at, n)` · `burn(el)` (card leaves the game) · `knockout(at)` · `crown(at, faction)` (win) · `spark(at, colour)` · `shake(power 0..1)` (moves `#stage`) · `confetti()` · `clear()`.
A point is `{x,y}` or an element (its centre).

### `app.audio`
`unlock()` (on first tap; the module attaches its own listener) · `music(track|null)` with `title | table | tension | campaign | victory | defeat` · `play(name, {n?, pitch?})` with
`tap select deselect deal flip strike pierce block coin coins heal hurt knockout burn buy shuffle throne throneSoft win lose error turn lock page achievement`.

### `js/cards.js`
`cardEl(name, {size, button, selected, disabled})` → element with `.card`, `data-card=name` (img + accessible label with name, move, cost and text) · `backEl(faction, {size})` · `flip(el, name, ms)` ·
`inspect(name, app)` (big view with name, plain-words help) · `FAN.layout(container, els, {selected:Set})` hand fan · `moveIcon(move)`, `facIcon(fac)`, `statIcon("heart"|"gold"|"crown"|"cards")` → SVG strings · `cardText(name)` → full rules text · `preload()`.
Sizes come from CSS `--card-w`; aspect 440/669.

### `js/portraits.js`
`portrait(rosterId, {mood, crop: "face" | "bust"})` → SVG string, `mood`: `calm | smug | hurt | angry | out`. `crest(name)` → SVG string. `face(meta, mood)` → whichever fits a session meta.

### `js/barks.js`
`bark(rosterId, occasion)` → a short line or null; occasions `intro hit hurt block rich throne out win taunt`. No repeats twice in a row.

## Working rules for this build
Several people work in this folder at once. Edit only the files you own. Don't run git. Put throwaway pages, scripts and screenshots in `dev/<your-part>/` (ignored by git).
Serve with `python3 -m http.server PORT` on your own port. Playwright is installed globally: `require('playwright')`, `chromium.launch()`.

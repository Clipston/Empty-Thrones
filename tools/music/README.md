# The music of Empty Thrones

The designer asked for music made after the film score of **Gladiator**, different in every area, that rises with the danger. This is that kind of orchestra and none of that film's notes: every tune here is the game's own. Keep it that way.

| where | piece | its world |
|---|---|---|
| title, menus | `title` | two halves that hand over softly every 22 s: a duduk in an empty hall, then something heavy (low strings, horns, trombones, war drums); twice, the second time fuller. D minor |
| the great table (quick games, online, pass and play) | `table` | slow and solemn; the beats fall into threes, so it can ride. D minor |
| iron halls | `iron` | fire and soldiers: a battle waltz, anvils, low brass |
| stone halls | `stone` | moonlight and fog: voices far off, a lament, a great slow march |
| gold halls | `gold` | a southern market: Spanish guitar, dan tranh, darbuka |
| the Regent's hall, and every boss | `regent` | an emperor who smiles: organ, bells, an empire on the march |
| the quay (The Queue) | `quay` | a harbour at dusk, a tune that waits its turn: three small steps, then it stands while the next one steps up; oboe, low flute, a drone, a ship's bell, and ships at the end. E dorian, a slow six |
| the Empress's gallery (Forty-One Chairs) | `gallery` | forty-one empty thrones: a slow sarabande over a bass that sinks by semitones; harp, women's voices, one cold organ pipe. F sharp minor |
| the winter road (The Winter Road) | `snow` | a pipe across a white valley, footsteps in threes and twos, one lamp far up; then the blizzard, and a village that waited. F sharp minor, five in a bar |
| the fair (Midsummer) | `fair` | a bonfire on the common: guitar, flute, frame drums, a tune children can sing, and one long look back at the road. G major |
| the cellars below (Where's Pim?) | `below` | low clarinet, plucked low strings, drips, and something older singing under the floor, until the old oven is lit. C minor with a bright sixth, seven in a bar |
| the high table (Breakfast) | `feast` | first light at the top of the back stairs: two horns in the dark, a bass that climbs a step a bar, every bell in the palace; then a clarinet for Pim. B flat major, a broad slow three |
| campaign maps | `campaign` | one for each first part (a later part has the calm layer of its own hall): the road to the Vacant Seat, the Long Walk home, a Night in the Kitchens |
| the end | `ending` | victory and the quiet bars after it, defeat |

| file | what it does |
|---|---|
| `pieces/*.py` | the music, one file for each area: tunes, harmony, who plays what, as data |
| `pen.py` | the notation and the hands: tunes, chords, voice leading, figures, drum bars |
| `strips.py` | where the strings sit |
| `samples.py` | the recordings by instrument and dynamic, and how far each is out of tune. Run it to list them |
| `orchestra.py` | the players: bows that slide and lean, sections that are never quite together, the duduk, the voices, the drums |
| `mix.py` | the rooms (a large church, an arena, a wooden chamber), channel strips, loudness |
| `check.py` | semitone clashes held on a beat, and notes an instrument doesn't have |
| `build.py` | renders `audio/*.mp3`; `--js` writes the loops' lengths into `js/audio.js` |
| `measure.py` | octave balance, stereo, loudness by part and section, whether every note sounds as written, and each hall at each tension |
| `sfx.py` | renders `audio/sfx.mp3` and writes its table into `js/audio.js` |

## At the table
Every hall's piece is three recordings of the same bars that fit on top of each other: `calm` (always), `stir` (short strings, hand drums), `storm` (brass, war drums, everybody). `js/tension.js` says how tense the game is; `CLIMB` in `js/audio.js` says who plays at what tension. They change on a bar line.
The `win` sound is a run of 1.2 s that lands on the victory's first beat. Sounds with a pitch are D and A: every hall's scale has both.

## Run
Linux, Python 3.11+, 8 GB of memory, a few minutes. Parts that have not changed come from a cache in `dev/audio/`.

    apt-get install lame; tools/music/fetch.sh
    python3 -m venv dev/audio/venv && dev/audio/venv/bin/pip install numpy scipy soundfile pedalboard pyloudnorm matplotlib
    cd tools/music; export PYTHONDONTWRITEBYTECODE=1
    ../../dev/audio/venv/bin/python check.py
    ../../dev/audio/venv/bin/python build.py --js            # or: build.py iron title
    ../../dev/audio/venv/bin/python sfx.py
    ../../dev/audio/venv/bin/python measure.py iron --pic

`ET_SAMPLES`: another folder of recordings. `ET_WORKERS`: fewer processes. Bars are whole multiples of 1/300 s, so they are a whole number of samples at 44.1 and 48 kHz.

## Licences
The tunes, arrangements, rooms, voices and the duduk were made for this game. Every recorded note is public domain (CC0), so nothing needs to be credited; thanks all the same to
Versilian Studios (VSCO 2 Community Edition and the Versilian Community Sample Library: strings, brass, winds, harp, organ, drums, metal) and FreePats (Spanish classical guitar).

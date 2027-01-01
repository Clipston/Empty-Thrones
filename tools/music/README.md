# The music of Empty Thrones

**The Winding Stair**: it climbs. One guitar picked with the fingers, over a bass that walks down by half steps. Then recorders. Then an electric twelve-string and a bass guitar. Then, late, the drums. Then everything, and a lead guitar. E minor, four in a bar.
It has the shape of "Stairway to Heaven", which the designer asked for, and none of its notes: the tune, the picking, the harmony and the solo are this game's own. Keep it that way.

| file | what it does |
|---|---|
| `score.py` | the tunes, the harmony, the hands (picking, strumming, riffs, grooves) and every arrangement, as data |
| `samples.py` | the recordings, and how far each is out of tune |
| `band.py` | the players: strings that sound one note at a time, hands that drift, a valve amplifier and its speakers, a kit heard by its microphones |
| `mix.py` | the plate, the studio floor, channel strips, the crushed room microphones, tape, loudness |
| `check.py` | chord shapes against their names, and semitone clashes held on a beat (major sevenths and ninths are meant) |
| `build.py` | renders `v2/audio/*.mp3` |
| `measure.py` | octave balance, stereo and loudness, by part and by section, and of the table at each tension |
| `sfx.py` | renders `v2/audio/sfx.mp3` and writes its table into `v2/js/audio.js` |

## At the table
Four recordings of the same 32 bars fit on top of each other: `calm` (guitar, recorders), `stir` (twelve-string, bass), `drive` (drums, strumming), `blaze` (electric guitars, solo). `v2/js/tension.js` says how tense the game is; `CLIMB` in `v2/js/audio.js` says who plays at what tension. They change on a bar line. Each campaign hall lays its own colour over them.
The `win` sound is a fill of 1.2 s that lands on the victory's first beat.

## Run
Linux, Python 3.11+, 8 GB of memory. About a minute for the music and ten seconds for the sounds; parts that have not changed come from a cache in `dev/audio/`.

    apt-get install lame; tools/music/fetch.sh
    python3 -m venv dev/audio/venv && dev/audio/venv/bin/pip install numpy scipy soundfile pedalboard pyloudnorm
    cd tools/music; export PYTHONDONTWRITEBYTECODE=1
    ../../dev/audio/venv/bin/python check.py
    ../../dev/audio/venv/bin/python build.py            # or: build.py title table-calm
    ../../dev/audio/venv/bin/python sfx.py
    ../../dev/audio/venv/bin/python measure.py

Another folder of recordings: set `ET_SAMPLES`. If a loop's length changes, change `LOOP` (and `BAR`, or `AFTER` for the victory) in `v2/js/audio.js`.
Bars are kept to whole multiples of 1/300 s, so they are a whole number of samples at 44.1 and 48 kHz.

## Licences
The tunes, arrangements, amplifier, speakers and rooms were made for this game. Every recorded note is public domain (CC0), so nothing needs to be credited; thanks all the same to
Meta Open Sound (steel-string guitar, Jazz Bass), FreePats (Fender electric guitar), Versilian Community Sample Library (baroque recorders) and Virtuosity Drums by Versilian Studios and Karoryfer Samples.

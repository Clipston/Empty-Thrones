# The music of Empty Thrones

**The Empty Seat**: a courtly dance in three, D Dorian. In every fourth bar nobody plays on the strong beat; the note due there arrives on beat two, stepping round the chair. The last cadence turns to the major. Every track is an arrangement of this one tune. Only the victory music plays the beat.

| file | what it does |
|---|---|
| `score.py` | the tune, the harmony, the forms and every arrangement, as data |
| `synth.py` | instruments: soundfont patches (each note retuned and given its own swell) and our own models: lute, dulcimer, recorder, hurdy-gurdy, frame drum, bell, anvil |
| `mix.py` | a stone hall (our own impulse response), channel strips, bus compression, loudness |
| `check.py` | finds semitone clashes on beats. Nothing may start on the empty beat: `score.py` asserts it |
| `build.py` | renders `v2/audio/*.mp3` |
| `sfx.py` | renders `v2/audio/sfx.mp3` and writes its table into `v2/js/audio.js` |

## Run
Linux, Python 3.11+. About four minutes for everything; parts that have not changed come from a cache in `dev/audio/`.

    apt-get install fluidsynth lame musescore-general-soundfont-lossless
    python3 -m venv dev/audio/venv && dev/audio/venv/bin/pip install numpy scipy soundfile pedalboard pyloudnorm mido
    cd tools/music; export PYTHONDONTWRITEBYTECODE=1
    ../../dev/audio/venv/bin/python check.py
    ../../dev/audio/venv/bin/python build.py            # or: build.py title table-base
    ../../dev/audio/venv/bin/python sfx.py

Another soundfont: set `ET_SF2`. If a loop's length changes, change `LOOP` (and `AFTER` for the victory) in `v2/js/audio.js`.
Loops are kept to whole multiples of 1/300 s, so they are a whole number of samples at 44.1 and 48 kHz.

In the danger stem the violas lean a semitone upward in the bar before the empty beat; `check.py` lists those clashes, and they are meant.

## Licences
The tune, arrangements, models and impulse response were made for this game. Sampled notes come from **MuseScore_General** (S. Christian Collins, MIT; parts public domain or CC0), built on **Fluid (R3)** by Frank Wen (MIT), with strings from VSCO 2 Community Edition (CC0). MIT lets rendered music be distributed; the soundfont itself is not in this repository.
The MIT notice, for the samples: Copyright (c) 2000-2002, 2008 Frank Wen; 2014-2017 Michael Cowgill; 2018-2021 S. Christian Collins. Full text: `/usr/share/doc/musescore-general-soundfont-lossless/copyright`.

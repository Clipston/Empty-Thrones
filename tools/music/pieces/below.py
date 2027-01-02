"""THE CELLARS UNDER THE CELLARS. A candle, wet stone, an old man nobody noticed was gone. C minor with a bright sixth: that A is the candle. Seven in a bar, two and two and three: a step, a step, and a longer one to listen.
calm: a low clarinet asks, plucked low strings feel their way, something drips, and the end of a phrase is hummed back from round the corner. In the middle (bars 9-12) something older sings under the floor; then the bassoon comes along, an octave below. stir: the walk becomes a hunt; violas murmur, sticks knock inside the walls. storm: the old oven is lit. Horns and trombones, the old song at full voice, giant drums in seven.
The tune's first four notes are the ones that tiptoe through the kitchens on the campaign map: it is his, and he is always one corner ahead."""
from functools import partial
import pen
from pen import *
from strips import *
BAR, N = 3.85, 20
pad, basses, ostinato, rhythm = (partial(f, beats=7) for f in (pen.pad, pen.basses, pen.ostinato, pen.rhythm))
def two(a, b): return ",".join([a] * 4 + [b] * 3)      # the bar's four and its three
H = ["Cm", "F/C", "Cm", two("Bb", "F/A"), "Gm", "Dm/F", "Eb", "Fsus4,Fsus4,F,F,F,F,F", "Cm,Cm,Csus2,Csus2,Cm,Cm,Cm", "Gm/Bb", "Am7b5", two("Gsus4", "G"), "Cm", "F/A", "Gm", "Eb", "F", "Bb/D", "Dm/F", two("Gsus4", "G")]
TUNE = bars("""C4:1.5 D4:.5 Eb4:2 G4:3 | A4:2 G4:1.5 F4:.5 C4:3 | _ Eb4:1.5 D4:.5 C4 G3:3 | Bb3:2 D4:2 C4:3 | D4:1.5 Eb4:.5 D4 Bb3 G3:2 _ | A3 D4 F4:2 A4:3 | G4:3 Eb4 Bb3:3 | F4:1.5 G4:.5 A4:4 _
_:7 | _:7 | _:7 | _:7
_ G4 Bb4 C5 Eb5:3 | D5 C5:2 A4 F4:3 | G4:1.5 Bb4:.5 D5:2 C5 Bb4:2 | Bb4:2.5 A4:.5 G4 Eb4:3 | A4:1.5 C5:.5 F5:3 Eb5:2 | D5:4 C5 Bb4:2 | A4:2 F4:2 D4:3 | D4:2 C4:2 B3:2 _""", 7)
OLD = line(bars("Eb4:2 D4:2 C4:3 | D4:4 Bb3 G3:2 | A3:2 C4:2 Eb4:3 | D4:2 C4:2 B3:3", 7), 56)      # what sings under the floor
HUM = line(bars("_:4 F4 G4 A4 | D5:3 _:4", 7), 21) + line(bars("_:4 C4 D4 Eb4 | G4:4 _:3", 7), 49) + line(bars("_:4 G4:1.5 A4:.5 Bb4 | C5:4 _:3", 7), 105)      # the same four steps, further on
LEAN = bars("""G3:7 | G3:4 A3:3 | A3:4 G3:3 | D3:4 F3:3 | Bb3:7 | G3:4 A3:3 | Bb3:7 | Bb3:2 A3:5 | G3:7 | G3:7 | A3:4 G3:3 | G3:7
G3:7 | C4:7 | C4:2 Bb3:5 | Bb3:4 G3:3 | C4:7 | C4:4 D4:3 | A3:7 | A3:4 G3:3""", 7)      # the violas: a note held over, that gives way late
CREEP = line(bars("G4:7 | D5:4 Bb4:3 | C5:4 A4:3 | C5:4 B4:3 | C5:7 | C5:4 A4:3 | Bb4:4 D5:3 | Eb5:4 G5:3 | F5:4 A5:3 | F5:4 Bb5:3 | F5:4 A5:3 | D5:7", 7), 56)
T = line(TUNE); A_, C_ = [n for n in T if n[0] < 56], [n for n in T if n[0] >= 84]
def by(ns, k): return [(a, d, m + k, x) for a, d, m, x in ns]
def calm():
    t = Track("below-calm", N, BAR, 7, level=-20.5, ceiling=-4, shelf=8.5); s = strings(t, level=-28, width=1.25); wave = arc((0, .3), (28, .42), (54, .3), (70, .5), (84, .34), (118, .6), (140, .28))
    sing(s["violas"], line(LEAN), arc((0, .34), (48, .5), (58, .34), (118, .62), (140, .32))); pad([s["cellos"]], H, [51], wave, lo=46, hi=60); basses(s["basses"], H, .46, around=36)
    pad([s["violins"]], H[4:8], [67], arc((28, .16), (48, .36), (56, .16)), bar0=4, lo=62, hi=72, hold=14); pad([s["violins"], s["violins"]], H[12:], [67, 72], arc((84, .16), (118, .5), (140, .16)), bar0=12, lo=62, hi=77, hold=14)
    o = t.part("low clarinet", "clarinet", 2, level=-20, pan=-.08, hall=-7, chamber=-9, eq=[(2600, 3, .7)], air=3, hum=14); sing(o, A_, arc((0, .5), (40, .72), (55, .44))); sing(o, C_, arc((84, .46), (118, .78), (139, .42)))
    f = t.part("bassoon", "bassoon", 2, level=-24.5, pan=.16, hall=-7, chamber=-9, hum=12); sing(f, by(C_, -12), arc((84, .42), (118, .7), (139, .4)))
    fl = t.part("flute", "flute", 2, level=-29.5, pan=-.25, hall=-3, air=2, hum=16); sing(fl, by([n for n in C_ if n[0] >= 98], 12), arc((98, .36), (118, .66), (139, .3)))      # the candle
    r = t.part("hummed ahead", "recorder bass", 1, level=-27, pan=-.55, hall=2, dry=-5, hum=20); sing(r, HUM, .55)
    v = t.part("under the floor", "choir", 3, "mm", 9, level=-26, hall=1, dry=-3, eq=[(900, 3, .7)]); pad([v], H[:8], [55], arc((0, .2), (42, .42), (56, .3)), lo=50, hi=63, hold=14); sing(v, by(OLD, -12), arc((56, .5), (74, .9), (84, .5))); pad([v], H[12:], [55], arc((84, .25), (118, .6), (140, .25)), bar0=12, lo=50, hi=63, hold=14)
    u = t.part("cellos under the floor", "cellos", 3, level=-23, pan=.25, hall=-2, eq=[(240, -1.5, .8)], air=1); sing(u, by(OLD, -12), arc((56, .36), (74, .62), (84, .36)))
    cb, vc = t.part("basses plucked", "basses pizz", 1, level=-24.5, pan=.2, hall=-8, chamber=-8), t.part("cellos plucked", "cellos pizz", 2, level=-24.5, pan=.32, hall=-8, chamber=-7, eq=[(140, -2, .9), (1900, 4, .7)], air=4)
    for b, c in enumerate(H):
        if b == 7: ostinato(cb, b, c, "r - - - - - -", 36, .5, d=1.6); ostinato(vc, b, c, "r - 1 - 2 - - - - - - - - -", 43, .46, d=2); continue      # stops, and listens
        ostinato(cb, b, c, "r - - - r - -" if b % 2 == 0 else "r - - - r - r", 36, .5, d=1.6); ostinato(vc, b, c, "- - 1 - - - 2 - - - 1 - 3 -" if 8 <= b < 12 else "- - 1 - r - 1 - - - 2 - 1 -" if b % 2 == 0 else "- - 1 - r - 2 1 - - 3 - 2 -", 43, .44, d=1.8)
    h = t.part("harp", "harp", 4, dict(takes=1, ring=.5), level=-26.5, pan=.45, hall=-4, eq=[(3000, 3, .7)], air=4)
    for b, c in enumerate(H):
        if b % 2 == 0 and b != 8: [h(b * 7 + 4 + i * .5, 3 - i * .5, m, .4 - .03 * i) for i, m in enumerate(tones(halves(c)[-1], 62, 4)[:3 if b % 4 else 4])]
    for b, q, m in ((1, 5.5, "C6"), (2, .5, "G5"), (5, 1.5, "D6"), (7, 5, "A5"), (7, 6, "F6"), (9, 5.5, "D6"), (11, 5, "G5"), (11, 6, "D6"), (13, 5.5, "A5"), (17, 6, "F5"), (19, 5, "G5"), (19, 6, "D6")): h(b * 7 + q, 2, midi(m), .36)      # drips
    k = t.part("steps", "drums", 1, level=-32, hall=-9, chamber=-5, low=45)
    for b in range(N): rhythm(k, b, .5, hand="6......" if b == 7 else "6.4.5.." if b % 2 == 0 else "6.4.5.3")
    w = t.part("drips", "drums", 2, level=-32.5, pan=-.1, hall=-1, chamber=-8, air=2)
    for b, q, v, p in ((0, 6.5, .3, "claves"), (1, 6.25, .24, "tek"), (2, 5.5, .34, "claves"), (2, 5.75, .2, "claves"), (4, 6.5, .26, "tek"), (5, 6, .3, "claves"), (7, 4.5, .4, "claves"), (7, 5.5, .26, "claves"), (8, 5.5, .28, "tek"), (10, 3.5, .3, "claves"), (11, 4.5, .24, "claves"), (12, 6.5, .26, "tek"), (14, 1.5, .32, "claves"), (15, 6.5, .26, "claves"), (15, 6.75, .2, "claves"), (18, 5.5, .3, "tek"), (19, 5.5, .36, "claves"), (19, 6.5, .24, "claves")): w(b * 7 + q, .5, 0, v, s=p)
    g = t.part("deep", "drums", 3, 2, level=-30.5, arena=-3, hall=None, low=28); [g(a, 1, 0, x, s="great") for a, x in ((0, .36), (28, .28), (56, .42), (60, .26), (63, .32), (70, .36), (74, .24), (77, .34), (84, .36), (112, .3))]; go = t.part("old metal", "drums", 4, level=-38, hall=0, dry=-3); go(56, 1, 0, .25, s="gong")
    return t
def stir():
    t = Track("below-stir", N, BAR, 7, level=-21, ceiling=-5); g = t.part("heart", "drums", 5, 2, level=-23, arena=-5, hall=None, low=28); k = t.part("knocks", "drums", 6, level=-28, hall=-7, chamber=-7); wave = arc((0, .44), (50, .58), (58, .5), (82, .62), (86, .54), (120, .76), (140, .58))
    for b in range(N):
        rhythm(g, b, .92, great="7.3.5...6....." if b % 2 == 0 else "7.3.5...6..3..", **({"low": "......4.....4." if b % 2 == 0 else "......4....445"} if b >= 4 else {}), **({"war": "6.......5....."} if b >= 8 and b % 2 == 0 else {}))
        rhythm(k, b, .7, claves="...5.3...5..4." if b % 2 == 0 else "...5.3....5.45", tek="..3...3.3.3.33" if b >= 8 else "..3...3...3...", **({"rim": "..........4.56"} if b % 4 == 3 else {}))
    cb, vc, va, cs = t.part("basses plucked", "basses pizz", 5, level=-23.5, pan=.2, hall=-8), t.part("cellos plucked", "cellos pizz", 6, level=-22.5, pan=.34, hall=-8, chamber=-9, air=2), t.part("violas murmur", "violas spic", 6, level=-24.5, pan=.18, hall=-7), t.part("cellos short", "cellos spic", 6, level=-24, pan=.36, hall=-8)
    for b, c in enumerate(H):
        ostinato(cb, b, c, "r' - - - r - - - r' - - r - -" if b % 2 == 0 else "r' - - - r - - - r' - - r - r", 36, lambda a: wave(a) + .1, d=1.5); ostinato(vc, b, c, "r' - 1 - r - 1 2 r' - 1 2 1 -" if b % 2 == 0 else "r' - 1 - r - 2 1 r' - 1 2 3 2", 43, lambda a: wave(a) + .06)
        ostinato(va, b, c, "0' 1 2 1 0' 1 2 1 0' 1 2 3 2 1" if b % 2 == 0 else "2' 1 0 1 2' 1 0 1 3' 2 1 0 1 2", 57, lambda a: wave(a) * .9, accent=1.35)
        if b >= 8: ostinato(cs, b, c, "r' - r r 1 - r - r' - r r 1 - r - r' - r r 1 - r r 2 1 r 1" if b % 2 == 0 else "r' - r r 1 - r - r' - r r 1 - r - r' - r r 2 - 1 - 3 2 1 2", 43, wave)
    bn = t.part("bassoon", "bassoon stac", 3, dict(takes=1), level=-26, pan=.05, hall=-6, chamber=-10)
    for b, c in enumerate(H): b % 4 in (1, 2) and ostinato(bn, b, c, "- - - 0 - 1 - - - 2' - 1 0 -" if b % 4 == 1 else "- - - 2 - 1 - - - 0 - 1' - -", 50, .6)
    tr = t.part("violas trembling", "violas trem", 5, level=-28.5, pan=.1, hall=-4); pad([tr, tr], H[4:], [62, 67], arc((28, .2), (54, .5), (58, .35), (82, .66), (86, .4), (120, .75), (140, .45)), bar0=4, lo=57, hi=72, hold=7); vn = t.part("violins creeping", "violins", 5, level=-25.5, pan=-.36, hall=-3); sing(vn, CREEP, arc((56, .28), (82, .5), (86, .4), (122, .74), (140, .4)))
    ho = t.part("horns", "horns", 4, level=-25.5, pan=-.28, hall=-1); pad([ho, ho], H[4:8], [50, 55], arc((28, .22), (54, .5), (56, .3)), bar0=4, lo=48, hi=63); sing(ho, by(OLD, -12), arc((56, .42), (74, .66), (84, .45))); pad([ho, ho], H[12:], [55, 60], arc((84, .3), (120, .66), (140, .4)), bar0=12, lo=50, hi=65)
    sw = t.part("swells", "drums", 7, level=-32, hall=-4); [sw(b * 7, 1, 0, .6, s="swell") for b in (8, 12)]
    return t
def storm():
    t = Track("below-storm", N, BAR, 7, level=-17, ceiling=-2.5); d = t.part("war drums", "drums", 11, 3, level=-18, arena=-6, hall=None, low=28, eq=[(61, 5, 1), (350, -4, .8), (3000, 6, .7)], comp=(5, 2.5, 12)); hi = t.part("high drums", "drums", 12, 2, level=-24.5, arena=-7, hall=-12); an = t.part("oven door", "drums", 13, level=-29.5, hall=-3, pan=.12)
    for b in range(N):
        last, odd = b % 4 == 3, b % 2; rhythm(d, b, 1, war=("9...7...9..7.." if not odd else "9...7...9..7.8") if not last else "9...8.7.9.8999", great="9.......8.....", stick=("..5...5...5.5." if not odd else "..5...5...5.56") if not last else "..5...5.6.6677")
        rhythm(hi, b, 1, mid="..4.5.44..4.45" if not last else "..4.5.44567789", rim="...6...7......" if not odd else "...6...7....5.", **({"claves": ".....5...6..5."} if b >= 12 else {}))
        an(b * 7 + 4, 1, 0, .7, s="anvil") if b % 2 == 0 else an(b * 7 + 5.5, 1, 0, .5, s="hammer")
    lo, tu, st = t.part("trombones", "trombones", 7, level=-22.5, pan=.3, hall=-3, air=2), t.part("tuba", "tuba", 7, level=-24.5, pan=.14, hall=-4), t.part("low brass short", "trombones stac", 8, level=-23.5, pan=.3, hall=-5)
    pad([lo, lo, lo], H[:8], [48, 55, 60], arc((0, .74), (54, .86)), lo=43, hi=65, hold=7, hump=.5); sing(lo, by(OLD, -12), arc((56, .86), (74, 1), (84, .9))); pad([lo, lo, lo], H[12:], [48, 55, 60], arc((84, .78), (120, .95), (140, .84)), bar0=12, lo=43, hi=65, hold=7, hump=.5); basses(tu, H, .84, around=36, hold=7)
    for b, c in enumerate(H): ostinato(st, b, c, "r' - - - r' - - - r' - - r r -" if b % 2 == 0 else "r' - - - r' - r - r' - - r 1 r", 41, .84)
    vn, vh = t.part("violins high", "violins", 9, level=-19, pan=-.38, hall=-3), t.part("violins over the old song", "violins", 10, level=-23.5, pan=-.45, hall=-2); sing(vn, [*by(A_, 12), *by(C_, 12)], arc((0, .82), (54, .92), (84, .88), (118, 1), (140, .9))); sing(vh, line(bars("G5:4 C6:3 | D6:4 Bb5:3 | C6:4 A5:3 | G5:2 C6:2 B5:3", 7), 56), .92)
    va = t.part("violas high", "violas", 9, level=-23.5, pan=.18, hall=-4); sing(va, A_, .85); sing(va, by(OLD, 12), .9); sing(va, C_, .9)
    ho, tp = t.part("horns", "horns", 9, level=-19.5, pan=-.25, hall=-2, air=2), t.part("trumpets", "trumpets", 9, level=-23.5, pan=.06, hall=-2); sing(ho, A_, .92); sing(ho, OLD, .95); sing(ho, by(C_, -12), .94); sing(tp, [n for n in A_ if n[0] >= 35], .74); sing(tp, C_, arc((84, .76), (118, .98), (140, .84)))
    ch, men = t.part("voices", "choir", 7, "ah", 9, level=-27, hall=0), t.part("the old song", "choir", 8, "oh", 12, level=-23.5, hall=-1); pad([ch, ch, ch], H, [60, 67, 72], arc((0, .58), (54, .76), (58, .6), (82, .8), (86, .72), (120, .98), (140, .76)), lo=57, hi=77, hold=7); sing(men, by(OLD, -12), 1)
    sp, vc, cb = t.part("violins short", "violins spic", 9, level=-25, pan=-.35, hall=-7), t.part("cellos short", "cellos spic", 9, level=-22, pan=.35, hall=-8), t.part("basses short", "basses spic", 9, level=-24, pan=.22, hall=-9)
    for b, c in enumerate(H):
        ostinato(vc, b, c, "r' - r r 1 - r r r' - r r 1 - r r r' - r r 1 r 2 1 r - 1 -" if b % 2 == 0 else "r' - r r 1 - r r r' - r r 1 - r r r' - r r 1 r 2 1 3 2 1 2", 43, .87); ostinato(cb, b, c, "r' - r - r' - r - r' - - r r -", 36, .86)
        ostinato(sp, b, c, "0' 1 2 1 0' 1 2 3 4' 3 2 1 2 1" if b % 2 == 0 else "4' 3 2 1 2' 1 0 1 2' 3 2 3 4 5", 62 if b < 12 else 65, .78 if b < 12 else .86)
    m = t.part("metal", "drums", 14, level=-27.5, hall=-4); [m(b * 7, 1, 0, .85, s="clash") for b in (0, 8, 12, 16)]; [m(b * 7, 1, 0, .9, s="swell") for b in (4, 12, 16, 20)]; m(56, 1, 0, .9, s="swell long"); m(0, 1, 0, .7, s="gong"); m(56, 1, 0, .85, s="gong")
    fire = t.part("fire", "drums", 15, level=-36, hall=-3, low=200); [fire(a, 1, 0, .7, s="sea") for a in (0, 56, 98)]
    return t
def tracks(): return [calm(), stir(), storm()]

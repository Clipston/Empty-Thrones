"""THE HIGH TABLE AT FIRST LIGHT. Up the back stairs all night, and through the last door the sun is already on the plates. B flat major, which no other hall is in; a broad, slow three.
Eight bars in the dark: two horns, low strings. Eight bars of stairs: the bass climbs one step a bar, a whole octave from C to C, and every phrase begins higher; on the last step the chord has an E natural in it, and that is the sun. Eight bars of the hall with the doors open. Then four bars for one small man with a tea towel: a clarinet and a few plucked strings, and it is the tune that tiptoed through the kitchens, note for note, in the major.
calm: all of that, quietly. stir: feet on the stairs; plucked and short strings climbing, hand drums, kettledrums, horns calling up the well. storm: the great hall at full splendour. Trumpets and horns with the tune, violins over the top of it, every bell in the palace, a great drum that strides and doesn't threaten.
Dignity, for somebody who washed up for two hundred people."""
from functools import partial
import pen
from pen import *
from strips import *
BAR, N = 2.7, 28
pad, basses, ostinato, rhythm, second = (partial(f, beats=3) for f in (pen.pad, pen.basses, pen.ostinato, pen.rhythm, pen.second))
H = "Bb Bb Eb/Bb Bb,Bb,F/A Gm Dm/F Cm/Eb,Cm/Eb,Gm/D Fsus4,F,F  Cm Bb/D Eb F Gm F/A Bb C,C,F  Bb Bb/D Eb Bb/D Gm Eb Bb/F Fsus4,F,F  Gm7 Bb/D Eb F,Bb,Bb".split()
TUNE = bars("""Bb3:1.5 C4:.5 D4 | F4:3 | G4:1.5 F4:.5 Eb4 | Bb3:2 C4 | D4 G4:2 | A4:2 F4 | G4:2 D4 | C4:2 _
Eb4:1.5 D4:.5 C4 | F4:2 D4 | G4:1.5 F4:.5 G4 | C5:2 A4 | D5:1.5 C5:.5 Bb4 | F5:2 C5 | D5 F5 Bb5 | G5:1.5 E5:.5 A5
Bb4:1.5 C5:.5 D5 | F5:3 | G5:1.5 F5:.5 Eb5 | Bb4:2 D5 | D5 G5 Bb5 | Bb5:1.5 A5:.5 G5 | F5:2 D5 | C5:2 _
Bb4 _:.5 C5:.5 D5 | F5:2 _ | G5:.5 F5:.5 Eb5 _ | D5:.5 C5:.5 Bb4 _""", 3)
T = line(TUNE); DARK, STAIRS, HALL, PIM = ([n for n in T if 3 * a <= n[0] < 3 * b] for a, b in ((0, 8), (8, 16), (16, 24), (24, 28)))
HORN2 = line(bars("D3:1.5 F3:.5 Bb3 | D4:3 | Eb4:1.5 D4:.5 Bb3 | G3:2 A3 | Bb3:3 | F4:2 D4 | Eb4:2 Bb3 | Bb3 A3 _", 3))      # the second horn, where a horn without valves would have its notes
STEP = line(bars("C2:3 | D2:3 | Eb2:3 | F2:3 | G2:3 | A2:3 | Bb2:3 | C3:2 F2", 3), 24)      # the stairs
OVER = line(bars("D6:3 | D6:2 Bb5 | Bb5:2 C6 | D6:3 | Bb5:2 D6 | Eb6:2 D6 | D6:2 Bb5 | Bb5 A5:2", 3), 48)      # the light, over the tune
CALL = line(bars("G3:2 Eb4 | D4:2 Bb3 | Bb3:2 Eb4 | C4 F4 A4 | Bb3:2 D4 | C4:2 A4 | F4:2 D4 | E4:2 F4", 3), 24)      # horns on the stairs: they move while the tune holds
HAND = line(bars("F4:3 | D4:2 F4 | Eb4:2 G4 | F4:3 | Bb3:2 D4 | Eb4:3 | D4:2 F4 | F4 Eb4:2", 3), 48)      # and under the hall's tune, the hand that holds the lamp
def by(ns, k): return [(a, d, m + k, x) for a, d, m, x in ns]
def ground(put, v, hold=6):
    """the bass: held at home, then up the stairs, then the hall's own"""
    for a, d, m, _ in STEP: put(a, d, m, of(v, a), v1=of(v, a + d), slur=True)
    basses(put, H[:8], v, around=41, hold=hold); basses(put, H[16:], v, bar0=16, around=36, hold=hold)
def low(b, c, q=0): return [m for a, d, m, _ in STEP if a <= b * 3 + q < a + d][0] if 8 <= b < 16 else root(halves(c)[int(q * len(halves(c)) / 3)], 41 if b < 8 else 36)
def calm():
    t = Track("feast-calm", N, BAR, 3, level=-20.5, ceiling=-4, shelf=6); s = strings(t, level=-27); wave = arc((0, .36), (20, .46), (24, .36), (46, .6), (50, .66), (66, .62), (72, .46), (84, .36))
    pad([s["cellos"], s["violas"]], H[:8], [46, 53], wave, lo=43, hi=60); pad([s["cellos"], s["violas"], s["violas"]], H[8:], [51, 55, 60], wave, bar0=8, lo=46, hi=67); pad([s["violins"]], H[8:16], [60], wave, bar0=8, lo=58, hi=72); pad([s["violins"]], H[24:], [65], wave, bar0=24, lo=62, hi=70); ground(s["basses"], wave); s["basses"](0, 11, 34, .3, v1=.24)      # an octave deeper where it is dark
    h = t.part("two horns", "horns", 2, dict(takes=1), level=-21, pan=-.25, hall=-1, air=2, hum=13); sing(h, DARK, arc((0, .52), (16, .66), (24, .5))); sing(h, HORN2, arc((0, .46), (16, .58), (24, .44))); sing(h, by(HALL, -12), arc((48, .56), (64, .68), (72, .44)))
    vc = t.part("cellos singing", "cellos", 4, level=-20, pan=.3, hall=-4, eq=[(240, -1.5, .8)], air=2); sing(vc, by([n for n in STAIRS if n[0] < 36], -12), arc((24, .42), (36, .6))); sing(vc, by([n for n in CALL if n[0] >= 36], 0), arc((36, .4), (48, .56))); sing(vc, HAND, arc((48, .5), (64, .6), (72, .36)))
    vn = t.part("violins opening", "violins", 4, level=-18.5, pan=-.36, hall=-3, eq=[(2600, -1, .8)], air=3); sing(vn, [n for n in STAIRS if n[0] >= 30], arc((30, .36), (47, .74))); sing(vn, HALL, arc((48, .66), (64, .8), (72, .4))); hv = t.part("violins over it", "violins", 5, level=-25, pan=-.46, hall=-1, air=2); sing(hv, OVER, arc((48, .5), (64, .7), (72, .4))); hv(72, 5.5, 77, .34, v1=.1)
    v = t.part("voices", "choir", 2, "oo", 9, level=-28, hall=1, dry=-2); pad([v, v, v], H[12:24], [58, 62, 67], arc((36, .2), (48, .66), (66, .7), (72, .24)), bar0=12, lo=56, hi=75, hold=6)
    o = t.part("clarinet", "clarinet", 4, level=-22, pan=-.12, hall=-5, chamber=-10, air=2); sing(o, PIM, arc((72, .66), (78, .72), (84, .58))); f = t.part("bassoon", "bassoon", 4, level=-25.5, pan=.15, hall=-5, chamber=-10); sing(f, line(bars("G3 _ Bb3 | D4:2 _ | Bb3:2 _ | A3:.5 A3:.5 Bb3 _", 3), 72), .46)
    pv, pc, pb = t.part("violas plucked", "violas pizz", 3, level=-27, pan=.15, hall=-7, chamber=-9), t.part("cellos plucked", "cellos pizz", 3, level=-27, pan=.34, hall=-7, chamber=-9), t.part("basses plucked", "basses pizz", 3, level=-26.5, pan=.2, hall=-7)
    for b, c in enumerate(H):
        if 8 <= b < 16: pb(b * 3, 1.5, low(b, c), .46); ostinato(pc, b, c, "- - 0 - 1 2" if b % 2 == 0 else "- - 0 1 2 -", 50 + (b - 8) // 2, .44)      # feet on the stairs
        if b >= 24: pb(b * 3, 1, low(b, c), .46); [pv(b * 3 + q, .7, m, .44 - .05 * q) for q in ((1, 2) if b < 27 else (1,)) for m in tones(halves(c)[int(q * len(halves(c)) / 3)], 53, 2)]
    p = t.part("harp", "harp", 5, dict(takes=1, ring=.5), level=-27.5, pan=.44, hall=-4)
    for b, c in enumerate(H):
        cs = halves(c); n = [x + 12 if x < 41 else x for x in [low(b, c)]] + tones(cs[0], 53, 8)
        if b < 8 and b % 2 == 0: [p(b * 3 + i * .5, (2 if b == 6 else 3) - i * .5, n[i], .36 - .02 * i) for i in range(4)]
        elif 8 <= b < 16 and len(cs) < 2: [p(b * 3 + i * .5, 3 - i * .5, n[q], .38 + .012 * (b - 8)) for i, q in enumerate((0, 1, 2, 3, 4, 5))]
        elif b == 15: [p(45 + i * .25, 2 - i * .25, m, .4 + .02 * i) for i, m in enumerate(tones("C", 48, 8))]; [p(47 + i * .25, 1 - i * .25, m, .5) for i, m in enumerate(tones("F", 65, 4))]
        elif 16 <= b < 23: [p(b * 3 + i * .25, 3 - i * .25, x, .48 - .008 * i) for i, x in enumerate((n[0], *tones(cs[0], 53, 11)) if b % 2 == 0 else (n[0], *tones(cs[0], 53, 7), *tones(cs[0], 53, 6)[:1:-1]))]
        elif b == 23: [p(69 + i, 1 if i == 0 else 2, m, .4) for i, m in ((0, 53), (1, 60), (2, 65))]
        elif b == 27: p(83, 1, 70, .34)
    be = t.part("bells", "bells", 2, dict(takes=1, ring=1), level=-31, pan=-.42, hall=1, dry=-3); [be(b * 3, 3, midi(m), v) for b, m, v in ((0, "F4", .36), (4, "D4", .32), (16, "Bb4", .6), (18, "G4", .5), (20, "Bb4", .55), (22, "F4", .5), (26, "G4", .3))]
    gl = t.part("light on the glasses", "psaltery", 1, level=-34, pan=.5, hall=0, dry=-4); sing(gl, line(bars("F5:3 | F5:3 | Eb5:3 | C5:3 | D5:3 | C5:3 | D5:3 | C5:2 _", 3), 24), arc((24, .2), (48, .6)))
    g = t.part("great drum", "drums", 1, 2, level=-30.5, arena=-3, hall=None, low=28); [g(b * 3, 1, 0, x, s="great") for b, x in ((0, .36), (4, .28), (8, .3), (10, .32), (12, .36), (14, .4), (16, .56), (18, .44), (20, .48), (22, .42))]; k = t.part("kettledrums", "timpani", 1, dict(takes=1, ring=.9), level=-32, pan=.25, hall=0, dry=-3); [k(46 + i / 6, .15, 41, .12 + .02 * i) for i in range(12)]; k(48, 2, 46, .5); k(60, 2, 43, .36); m = t.part("cymbal", "drums", 2, level=-38, hall=-2); m(48, 1, 0, .5, s="swell long"); m(48, 1, 0, .3, s="cymbal")
    return t
def stir():
    t = Track("feast-stir", N, BAR, 3, level=-21, ceiling=-5); wave = arc((0, .6), (22, .64), (24, .56), (46, .72), (48, .68), (70, .74), (73, .62), (84, .58))
    va, vc, cb, pc, vn = t.part("violas on the stairs", "violas spic", 2, level=-24.5, pan=.2, hall=-7), t.part("cellos short", "cellos spic", 2, level=-23.5, pan=.34, hall=-8), t.part("basses plucked", "basses pizz", 2, level=-24, pan=.2, hall=-8), t.part("cellos plucked", "cellos pizz", 2, level=-24, pan=.3, hall=-7, air=2), t.part("violins on the stairs", "violins spic", 2, level=-26, pan=-.34, hall=-6)
    for b, c in enumerate(H):
        pim = b >= 24
        for q, x in ((0, 1), (1.5, .8), (2, .85)) if b % 2 == 0 else ((0, 1), (2, .85), (2.5, .8)): cb(b * 3 + q, .8, low(b, c, q), min(1, (wave(b * 3) + .08) * x))
        ostinato(pc, b, c, "- - 1 - 2 1" if b % 2 == 0 else "- - 2 - 1 2", 45, wave)
        ostinato(va, b, c, ("0' 1 2 1 0 1 2' 1 0 1 2 3" if b % 2 == 0 else "2' 1 0 1 2 1 0' 1 2 3 2 1") if not pim else "0' - 1 - 2 - 1' - 2 - 1 -", 53 + min(5, max(0, b - 8)) if b < 24 else 53, lambda a: wave(a) * .92, accent=1.3)
        if b >= 4: ostinato(vc, b, c, "r' - r 1 - r r' - r 1 2 1" if b % 2 == 0 else "r' - r 1 - r r' - 1 2 1 2", 43, wave)
        if 12 <= b < 24: ostinato(vn, b, c, "- - 0 1 2 3 - - 1 2 3 4" if b % 2 == 0 else "- - 4 3 2 1 - - 3 2 1 2", 65, lambda a: wave(a) * .95)
    d, hd, k = t.part("great drum", "drums", 3, 2, level=-23.5, arena=-5, hall=None, low=28), t.part("hands", "drums", 4, level=-27, hall=-7, chamber=-8), t.part("kettledrums", "timpani", 2, dict(takes=1, ring=.5), level=-26.5, pan=.28, hall=-4)
    for b, c in enumerate(H):
        rhythm(d, b, arc((0, .8), (24, .82), (47, .92), (70, .92), (74, .74), (84, .8)), great="7.......4..." if b % 2 == 0 else "6.......4.3.", **({"low": "......4...5." if b % 2 == 0 else "....4...5.56"} if 8 <= b < 24 else {})); rhythm(hd, b, wave, hand="6..4..5.4..." if b % 2 == 0 else "6..4..5.4.45", frame_high="..3.3...3.3." if b >= 4 else "." * 12, **({"tamb": "....3.....3." if b % 2 else "....3...3.3."} if 16 <= b < 24 else {}))
        if 8 <= b < 24: r = low(b, c); r = r + 12 if r < 40 else r; k(b * 3, .8, r, wave(b * 3) * .8); b % 2 and k(b * 3 + 2, .6, r if len(halves(c)) < 2 else 41, wave(b * 3) * .6)
    ho = t.part("horns calling", "horns", 5, level=-23.5, pan=-.28, hall=-1, air=2); sing(ho, CALL, arc((24, .42), (46, .74))); sing(ho, HAND, arc((48, .66), (64, .72), (72, .4))); pad([ho, ho], H[:8], [50, 53], arc((0, .34), (24, .46)), lo=46, hi=62, hold=6); pad([ho, ho], H[24:], [55, 58], arc((72, .42), (84, .34)), bar0=24, lo=50, hi=65)
    tr = t.part("violins trembling", "violins trem", 3, level=-28.5, pan=-.36, hall=-3); pad([tr, tr], H, [62, 65], arc((0, .3), (24, .34), (46, .7), (50, .5), (68, .7), (72, .44), (84, .34)), lo=58, hi=77, hold=3); tb = t.part("trombones far", "trombones", 3, level=-27, pan=.3, hall=-1); pad([tb, tb], H[12:24], [50, 55], arc((36, .22), (47, .6), (66, .6), (72, .28)), bar0=12, lo=46, hi=62)
    sw = t.part("swells", "drums", 5, level=-32, hall=-4); [sw(b * 3, 1, 0, .6, s="swell") for b in (8, 16)]
    return t
def storm():
    t = Track("feast-storm", N, BAR, 3, level=-17, ceiling=-2.5, shelf=5.5); d, hi, k = t.part("great drums", "drums", 11, 3, level=-18.5, arena=-5, hall=None, low=28, eq=[(61, 5, 1), (350, -4, .8), (3000, 5, .7)], comp=(5, 2.5, 12)), t.part("field drums", "drums", 12, 3, level=-26, arena=-7, hall=-9, low=90, air=3), t.part("kettledrums", "timpani", 3, dict(takes=2, ring=.45), level=-24, pan=.25, hall=-3)
    grow = arc((0, .84), (24, .88), (47, 1), (70, 1), (73, .84), (84, .84))
    for b, c in enumerate(H):
        last = b in (7, 15, 23, 27); rhythm(d, b, grow, great="9.......7...", war=("9.....6.8..." if b % 2 == 0 else "9...6...8.6.") if not last else "9...7.7.8.99", stick="....5.....5." if not last else "....5.6.6667"); rhythm(hi, b, grow, field=("6..44.5.4.44" if b % 2 == 0 else "6..44.5.4445") if not last else "6.4455667789", mid="....4...5..." if not last else "....4.5.6678")
        for q, x in ((0, .9), (1.5, .6), (2, .78)) if not last else ((0, .9), (1, .7), (1.5, .7), (2, .82), (2.5, .85)): m = low(b, c, q); m = m + 12 if m < 40 else m; k(b * 3 + q, .5, m, x * grow(b * 3))      # the low kettledrum has no clean D or E flat
    lo, tu, st = t.part("trombones", "trombones", 7, level=-22, pan=.3, hall=-3, air=2), t.part("tuba", "tuba", 7, level=-24.5, pan=.14, hall=-4), t.part("low brass short", "trombones stac", 8, level=-25, pan=.3, hall=-4); pad([lo, lo, lo], H, [46, 53, 58], lambda a: grow(a) * .9, lo=43, hi=65, hold=3, hump=.4); ground(tu, lambda a: grow(a) * .9, hold=3)
    for b, c in enumerate(H): [st(b * 3 + q, .4, m, x * grow(b * 3)) for q, x in (((0, .9), (1.5, .7), (2, .8)) if b % 2 == 0 else ((0, .9), (2, .8), (2.5, .74))) for m in (lambda y: (root(y, 43), *tones(y, 50, 2)))(halves(c)[int(q * len(halves(c)) / 3)])]
    ho, tp, fa = t.part("horns", "horns", 8, level=-19.5, pan=-.26, hall=-2, air=3), t.part("trumpets", "trumpets", 8, level=-21.5, pan=.05, hall=-2), t.part("trumpets calling", "trumpets stac", 9, level=-26, pan=.14, hall=-1); sing(ho, [*DARK, *by(STAIRS, -12)], .92); sing(ho, by(HALL, -12), 1); sing(ho, by(PIM, -12), .84); sing(tp, [n for n in STAIRS if n[0] >= 36], arc((36, .7), (47, .95))); sing(tp, HALL, .98)
    for b, x in ((1, "_ F4:.5 F4:.5 Bb4"), (7, "_ C5:.5 C5:.5 F5"), (17, "_ F4:.5 F4:.5 Bb4"), (23, "_ C5:.5 C5:.5 F5"), (25, "_ D5:.5 D5:.5 F5")):
        for at, l, m, _ in line(x, b * 3): [fa(at + q, .22, m, .86) for q in ((0, .25) if l < 1 else (0, .5, .75))]
    vn, vh = t.part("violins high", "violins", 9, level=-19, pan=-.38, hall=-3, air=1), t.part("violins over it", "violins", 10, level=-21, pan=-.46, hall=-2); sing(vn, [*by(DARK, 12), *by([n for n in STAIRS if n[0] < 36], 12), *[n for n in STAIRS if n[0] >= 36]], grow); sing(vn, HALL, 1); sing(vn, PIM, .88); sing(vh, OVER, 1); sing(vh, by(PIM, 12), .74)
    va, ce = t.part("violas high", "violas", 9, level=-23.5, pan=.18, hall=-4), t.part("cellos high", "cellos", 9, level=-22.5, pan=.34, hall=-4, eq=[(240, -2, .8)], air=2); sing(va, DARK, .84); sing(va, second(STAIRS, H), .88); sing(va, second(HALL, H), .92); sing(va, second(PIM, H), .8); sing(ce, by(HORN2, 0), .82); sing(ce, CALL, .9); sing(ce, HAND, .95); sing(ce, by(PIM, -12), .8)
    ch = t.part("voices", "choir", 7, "ah", 10, level=-25.5, hall=0); pad([ch, ch, ch, ch], H, [58, 65, 70, 74], arc((0, .55), (24, .66), (47, .95), (70, 1), (74, .7), (84, .6)), lo=56, hi=79, hold=3)
    sp, vc, cb = t.part("violins running", "violins spic", 9, level=-25, pan=-.35, hall=-6), t.part("cellos short", "cellos spic", 9, level=-23, pan=.35, hall=-8), t.part("basses short", "basses spic", 9, level=-25, pan=.22, hall=-9)
    for b, c in enumerate(H):
        ostinato(sp, b, c, "0' 1 2 3 4' 3 2 3 4' 5 4 3" if b % 2 == 0 else "4' 3 2 1 2' 1 2 3 4' 3 4 5", 62 if b < 16 else 65, .8 if b < 16 else .9); ostinato(vc, b, c, "r' - 1 r 2 1 r' 1 2 r 1 2" if b % 2 == 0 else "r' - 1 r 2 1 r' 1 2 3 2 1", 43, .86)
        for q in (0, 1, 1.5, 2, 2.5): cb(b * 3 + q, .4, low(b, c, q), .88 if q in (0, 2) else .74)
    be = t.part("every bell in the palace", "bells", 3, dict(takes=1, ring=.9), level=-24.5, pan=-.4, hall=0)
    for b, x in {0: "F4:3", 2: "G4:3", 4: "D4:3", 6: "G4:3", 8: "Eb4:3", 10: "G4:3", 12: "D5:3", 14: "D5:3", 16: "D5 C5 Bb4", 17: "F4:3", 18: "Eb5 Bb4 G4", 19: "Bb4:3", 20: "D5 Bb4 G4", 21: "Bb4:3", 22: "D5 C5 Bb4", 23: "F4:3", 24: "D5:3", 26: "G4:3"}.items(): [be(at, l, m, .88 if 16 <= b < 24 else .74) for at, l, m, _ in line(x, b * 3)]
    m = t.part("metal", "drums", 14, level=-26, hall=-4); [m(b * 3, 1, 0, v, s="clash") for b, v in ((0, .8), (8, .8), (16, .95), (18, .8), (20, .85), (22, .8), (24, .7))]; [m(b * 3, 1, 0, .9, s="swell") for b in (8, 12, 24, 28)]; m(48, 1, 0, .95, s="swell long"); m(48, 1, 0, .7, s="gong")
    return t
def tracks(): return [calm(), stir(), storm()]

"""THE EMPRESS'S GALLERY. Forty-one thrones along a wall and nobody in them; snow light through tall windows. F sharp minor, a sarabande: three very slow beats that lean on the second, a court dance with no partner.
Under it a ground: the bass goes down by semitones from F sharp to C sharp, one step a bar, the way one walks past the chairs, and has to begin again. The tune climbs while the floor sinks.
calm: a harp has the ground; women's voices, with a flute and a single cold organ pipe beside them; one high note in the violins that will not move. Then cellos remember something warm. stir: her steps, a pulse of short bows, horns. storm: the lament in procession, organ pedals, low brass and war drums on the ground, and at the last round the first tune comes back high over its own variation.
Ground (8), what she remembers (8: falling sixths, each a step lower), ground (8)."""
from functools import partial
import pen
from pen import *
from strips import *
BAR, N, Q = 3.2, 24, 3
pad, basses, ostinato, rhythm = (partial(f, beats=Q) for f in (pen.pad, pen.basses, pen.ostinato, pen.rhythm))
SUS = "C#sus4,C#sus4,C#"; G = ["F#m", "C#7/F", "A/E", "B/D#", "D", "A/C#", "Bm", SUS]; M = ["D", "E/D", "C#m", "F#m", "Bm", "E", "A", SUS]; H = G + M + G
GP = ["F#m", "C#5", "A", "B5", "D", "A", "Bm", SUS]; P = GP + M + GP      # for held chords: the bass has the sinking note to itself
LEAD = bars("""A4 C#5:2 | B4 G#4:2 | C#5 E5:2 | F#5 D#5:2 | F#5:1.5 E5:.5 D5 | E5 C#5:2 | D5 B4:2 | G#4 C#5:1.5 _:.5
A4 F#5:2 | E5:1.5 D5:.5 B4 | G#4 E5:2 | C#5:1.5 B4:.5 A4 | F#4 D5:2 | B4:1.5 A4:.5 G#4 | A4 C#5 E5 | F#5:2 F5
A4 C#5:1.5 F#5:.5 | G#5:1.5 F#5:.5 F5 | A5 E5:1.5 C#5:.5 | F#5 B5:1.5 A5:.5 | A5 F#5:1.5 E5:.5 | E5 C#5:1.5 E5:.5 | D5:1.5 C#5:.5 B4 | F#4:2 F4:.5 _:.5""", 3)
UNDER = bars("""F#4:2 E4 | C#4:2 B3 | A3:2 C#4 | B3:2 A3 | A3 F#4:2 | E4:2 A3 | D4:2 F#4 | F#4:2 F4
F#4 D4:2 | E4:2 G#4 | E4:2 G#4 | F#4:3 | F#4:2 B4 | E4:3 | E4:2 A4 | G#4:3
F#4:2 E4 | C#4:2 B3 | A3:2 C#4 | B3:2 A3 | A3 F#4:2 | E4:2 A3 | D4:2 F#4 | G#4:3""", 3)      # moves where the tune stands
T, U = line(LEAD), line(UNDER)
def cut(ns, a, b): return [n for n in ns if a * Q <= n[0] < b * Q]
def by(ns, k, beats=0): return [(a + beats, d, m + k, x) for a, d, m, x in ns]
def low(b): return root(H[b].split(",")[0], 38)      # F sharp, E sharp, E, D sharp, D, C sharp, B, C sharp
def calm():
    t = Track("gallery-calm", N, BAR, Q, level=-20.5, ceiling=-4, shelf=5.5); s = strings(t, level=-28); t.cfg["basses"]["strip"]["level"] += 3.5; t.cfg["cellos"]["strip"]["level"] += 1.5; wave = arc((0, .24), (12, .38), (24, .28), (40, .5), (46, .56), (48, .42), (60, .66), (72, .26))
    pad([s["cellos"]], P, [49], wave, lo=42, hi=57); pad([s["violas"]], P, [57], wave, lo=52, hi=64); basses(s["basses"], H, .46, around=38, hold=3)
    h = t.part("harp", "harp", 1, dict(takes=1, ring=.5), level=-22.5, pan=.3, hall=-4, air=2)
    for b, c in enumerate(H):      # the ground, and above it the dance: one, two-and, three
        x = c.split(","); u = tones(x[0], 54, 7); h(b * Q, 3, low(b), .56); h(b * Q, 3, low(b) + 12, .44)
        if 8 <= b < 16 or b >= 20: [h(b * Q + .5 + i * .5, (2 if len(x) > 1 and i < 3 else 3) - .5 - i * .5, tones(x[-1], 54, 7)[q] if i > 2 else u[q], .42 - .015 * i) for i, q in enumerate((0, 1, 2, 3, 2))]
        else: [h(b * Q + q, (2 if len(x) > 1 and q < 2 else 3) - q, m, v) for q, m, v in ((1, u[0], .4), (1.04, u[1], .4), (1.08, u[2], .42), (2.5, tones(x[-1], 54, 7)[1], .28))]
    v = t.part("women's voices", "choir", 2, "oo", 7, level=-24, pan=-.05, hall=0, dry=-3); sing(v, cut(T, 0, 8), arc((0, .5), (12, .74), (24, .46))); g = t.part("one cold pipe", "organ soft", 2, level=-26, pan=-.2, hall=0, dry=-2, high=7000, hum=14); sing(g, cut(T, 0, 8), arc((0, .5), (12, .7), (24, .45)))
    one = t.part("one high note", "violins", 9, dict(att=.7, rel=1.2), level=-31, pan=-.45, hall=0, dry=-2); [one(a, d, 85, .12, v1=.3, slur=a > 0) for a, d in ((0, 12), (12, 11.5))]; one(48, 11.5, 85, .2, v1=.08)
    c = t.part("cellos singing", "cellos", 5, level=-19.5, pan=.3, hall=-4, eq=[(240, -1.5, .8)], air=2); sing(c, by(cut(T, 8, 16), -12), arc((24, .46), (40, .7), (48, .54))); sing(c, by(cut(U, 16, 24), 0), arc((48, .4), (60, .6), (72, .32)))
    f = t.part("first violins", "violins", 7, level=-18.5, pan=-.38, hall=-3, air=2, eq=[(2600, -1, .8)]); sing(f, cut(T, 12, 24), arc((36, .22), (47, .56), (48, .46), (59, .82), (64, .7), (72, .3)))
    w = t.part("violas answering", "violas", 6, level=-24, pan=.12, hall=-3); sing(w, cut(U, 0, 16), arc((0, .3), (14, .5), (24, .3), (44, .5), (48, .36)))
    a = t.part("voices behind", "choir", 3, "mm", 8, level=-28, hall=1, dry=-3); pad([a, a, a], P[8:], [57, 62, 66], arc((24, .3), (46, .62), (48, .5), (60, .85), (72, .3)), bar0=8, lo=54, hi=73, hold=6)
    o = t.part("organ", "organ soft", 1, level=-28, pan=.05, hall=0, high=5500); pad([o, o, o], P[16:], [66, 69, 73], arc((48, .3), (60, .8), (72, .3)), bar0=16, lo=61, hi=79, hold=3); fl = t.part("flute", "flute", 2, level=-25, pan=.1, hall=-1, dry=-1, hum=13); sing(fl, cut(T, 0, 8), arc((0, .5), (12, .74), (24, .44))); sing(fl, line("_ A5:2 | G#5:3 | _ G#5:2 | F#5:3 | _ D5:2 | E5:3 | _ A5:2 | G#5:2.5 _:.5", 24), arc((24, .28), (40, .44), (48, .32)))
    k = t.part("stone floor", "drums", 1, 2, level=-29.5, arena=-2, hall=None, low=28); [k(b * Q, 1, 0, x, s="great") for b, x in ((0, .36), (4, .28), (8, .36), (12, .28), (16, .42), (20, .34))]
    return t
def stir():
    t = Track("gallery-stir", N, BAR, Q, level=-21, ceiling=-5); v = arc((0, .56), (20, .63), (24, .56), (44, .67), (48, .58), (62, .73), (72, .56))
    g = t.part("steps", "drums", 3, 2, level=-22.5, arena=-4, hall=None, low=28); q = t.part("steps close", "drums", 4, level=-29, arena=-3, hall=-8, low=80)
    for b in range(N): rhythm(g, b, lambda a: .25 + v(a), great="7...8......." if b % 2 == 0 else "7...8.....5.", war="....5.......6.." [:12] if b >= 8 else "............", low="..........4." if b >= 4 else "............"); rhythm(q, b, lambda a: .2 + v(a), stick="..........3." if b < 8 else "........3.3." if b % 4 != 3 else "......3.3.34")
    vc, cb, va, vn = t.part("cellos short", "cellos spic", 5, level=-23, pan=.32, hall=-7), t.part("basses plucked", "basses pizz", 5, level=-23.5, pan=.2, hall=-7), t.part("violas pulse", "violas spic", 5, level=-24.5, pan=.15, hall=-6), t.part("violins pulse", "violins spic", 5, level=-26, pan=-.35, hall=-5)
    for b, c in enumerate(H):
        ostinato(cb, b, c, "r' - r' - - r" if b % 2 == 0 else "r' - r' - r r", 35, v, d=1.4); ostinato(va, b, c, "0 0 0 1' 1 1 0 0 0" if b < 8 else "0 1 0 2' 1 2 1 0 1", 57, v) if b < 16 else ostinato(va, b, c, "0 1 2 1 2 1 3' 2 1 2 1 2 1 2 1 2 1 0", 57, lambda a: v(a) * .9)
        if b >= 4: ostinato(vc, b, c, "r' - - 1' - 2 1 - r" if b < 16 else "r' - 1 - 1 - r' - 1 - 2 1 r - 1 2 1 r", 42, lambda a: v(a) + .06)
        if b >= 12: ostinato(vn, b, c, "- 2 3 - 2 3 - 2 3" if b < 16 else "- 2 3 4' 3 2 - 2 3", 66, lambda a: v(a) * .85)
    ti = t.part("timpani", "timpani", 3, dict(takes=1, ring=.6), level=-27, pan=.25, hall=-3)
    for b in range(N): m = low(b) if low(b) > 36 else 47; [ti(b * Q + a, .8, m, x * (.5 + v(b * Q))) for a, x in ((0, .5), (1, .6), (2.5, .34))]
    tr = t.part("violins trembling", "violins trem", 5, level=-27.5, pan=-.38, hall=-3); pad([tr, tr], P, [69, 73], arc((0, .14), (12, .34), (24, .22), (46, .6), (48, .42), (62, .82), (72, .4)), lo=64, hi=81, hold=3)
    ho = t.part("horns", "horns", 4, level=-25, pan=-.28, hall=-1, air=2); sing(ho, by(cut(U, 8, 24), 0), arc((24, .34), (46, .54), (48, .42), (62, .59), (72, .4))); lb = t.part("trombones", "trombones", 4, level=-27, pan=.3, hall=-1); pad([lb, lb], P[16:], [49, 54], arc((48, .3), (62, .64), (72, .36)), bar0=16, lo=45, hi=60, hold=3); sw = t.part("swells", "drums", 6, level=-33, hall=-4); [sw(b * Q, 1, 0, .6, s="swell long" if b == 16 else "swell") for b in (8, 16)]
    return t
def storm():
    t = Track("gallery-storm", N, BAR, Q, level=-17, ceiling=-2.5); d = t.part("war drums", "drums", 7, 3, level=-18, arena=-5, hall=None, low=28, eq=[(60, 5, 1), (350, -4, .8), (3000, 6, .7)], comp=(5, 2.5, 12)); hi = t.part("high drums", "drums", 8, 2, level=-25, arena=-6, hall=-10)
    for b in range(N):
        two, last, end = b % 2, b % 4 == 3, b % 8 == 7
        rhythm(d, b, 1, war="8.....9........7.." if not two else "8.....9.....6..7.8" if not end else "9..7..9..8..9.8999", great="9.....8..........." , stick="...............5.5" if not last else "...5.....5..5.5566"); rhythm(hi, b, 1, mid="......6..4.45..4.4" if not last else "......6.45.4567788", rim="......7..........." if b >= 4 else "." * 18, field="5..3.36..3.35..333" if b >= 8 else "." * 18)
        if b >= 16: rhythm(d, b, .9, low="..6.5.....6.5....." )
    roll(hi, 45, 3, "mid", .3, .85, 6); roll(hi, 70, 2, "mid", .3, .8, 6)
    ti = t.part("timpani", "timpani", 4, dict(takes=2, ring=.5), level=-24.5, pan=.25, hall=-3)
    for b in range(N): m = low(b) if low(b) > 36 else 47; [ti(b * Q + a, .6, m, x) for a, x in ((0, .88), (1, .92), (2, .6), (2.5, .74))]
    lo, tu, st = t.part("trombones", "trombones", 7, level=-22.5, pan=.3, hall=-3, air=2), t.part("tuba", "tuba", 7, level=-24, pan=.14, hall=-4), t.part("low brass short", "trombones stac", 8, level=-24.5, pan=.3, hall=-5)
    pad([lo, lo, lo], P, [49, 54, 57], arc((0, .74), (22, .84), (24, .74), (46, .92), (48, .88), (64, 1), (72, .84)), lo=42, hi=64, hold=3, hump=.5); basses(tu, H, .86, around=38, hold=3); pe = t.part("organ pedal", "organ pedal", 2, level=-25.5, hall=-3, high=1200); basses(pe, H, .9, around=42, hold=3)
    og = t.part("great organ", "organ", 2, level=-26, hall=-1, width=1.2); pad([og, og, og, og], P[8:], [57, 61, 66, 69], .88, bar0=8, lo=54, hi=78, hold=3)
    for b, c in enumerate(H):
        x = c.split(",")
        for a, l, z in ((0, .6, .86), (1, .9, .92), (2.5, .4, .78)): y = x[int(a * len(x) / Q)]; [st(b * Q + a, l, m, z) for m in (low(b) + 12 if low(b) < 41 else low(b), *tones(y, 52, 2))]
    ho, tp = t.part("horns", "horns", 8, level=-20.5, pan=-.25, hall=-2, air=2), t.part("trumpets", "trumpets", 8, level=-21.5, pan=.06, hall=-2); sing(ho, by(cut(T, 0, 24), -12), .93); sing(tp, cut(T, 12, 24), arc((36, .6), (47, .88), (48, .8), (60, 1), (72, .82)))
    vn, va, ce = t.part("violins high", "violins", 10, level=-19, pan=-.4, hall=-3), t.part("violas high", "violas", 10, level=-22.5, pan=.15, hall=-4), t.part("cellos high", "cellos", 10, level=-23.5, pan=.35, hall=-4, eq=[(240, -2, .8)], air=2)
    sing(vn, cut(T, 0, 16), arc((0, .84), (22, .92), (24, .86), (47, 1))); sing(vn, by(cut(T, 0, 8), 12, 48), .97); sing(va, by(cut(U, 0, 16), 12), .86); sing(va, cut(T, 16, 24), .92); sing(ce, U, .88)
    ch = t.part("voices", "choir", 5, "ah", 9, level=-24, hall=0); pad([ch, ch, ch], P[:16], [61, 66, 69], arc((0, .6), (22, .8), (24, .7), (47, .95)), lo=57, hi=76, hold=3); sing(ch, cut(T, 16, 24), arc((48, .85), (60, 1), (72, .8))); pad([ch, ch], P[16:], [57, 61], .85, bar0=16, lo=54, hi=66, hold=3)
    sp, vc, cb = t.part("violins racing", "violins spic", 10, level=-24, pan=-.35, hall=-7), t.part("cellos short", "cellos spic", 10, level=-22, pan=.35, hall=-8), t.part("basses short", "basses spic", 10, level=-24, pan=.22, hall=-9)
    for b, c in enumerate(H):
        ostinato(vc, b, c, "r' r 1 r r 1 r' r 2 r 1 2 r' r 1 r 1 2" if b % 2 == 0 else "r' r 1 r 2 1 r' r 2 1 r 1 r' 1 2 3 2 1", 42, .86); ostinato(cb, b, c, "r' - r r - r r' - r r - r r - r r r r", 35, .86)
        if b >= 4: ostinato(sp, b, c, "0' 1 2 3 2 1 2' 3 4 5 4 3 2 3 4 3 2 1" if b % 2 == 0 else "4' 3 2 3 2 1 5' 4 3 4 3 2 3 2 1 2 3 4", 61 if b < 16 else 64, .76 if b < 16 else .86)
    m = t.part("metal", "drums", 9, level=-27.5, hall=-4); [m(b * Q, 1, 0, .86, s="clash") for b in (0, 8, 12, 16, 20)]; [m(b * Q, 1, 0, .9, s="swell") for b in (4, 8, 12, 20, 24)]; m(48, 1, 0, .9, s="swell long"); [m(b * Q, 1, 0, .8, s="gong") for b in (0, 16)]
    return t
def tracks(): return [calm(), stir(), storm()]

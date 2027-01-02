"""SNOW, the winter road. Over the mountains to a village that fell into the fold of the map. F sharp minor with no leading note anywhere: nothing here asks you in. Five in a bar, three and two, the way one walks in deep snow.
Two bars of empty road; a pipe far off calls, a long note that falls a sixth, twice, and the mountain gives the end of it back; four bars in A major, because somebody up there has lit a lamp, where the call climbs instead of falling; then the call again, a step higher each time, and it stops on a note that never comes home.
calm: a wooden pipe, bare fifths low in the strings, a bowed psaltery like cold air, drops of ice, footsteps. stir: the steps quicken, violas like snow along the ground, horns that answer from the other side. storm: the blizzard, and in it the whole village, which has swept its path every morning for eleven winters, and says so."""
from functools import partial
import pen
from pen import *
from strips import *
BAR, N = 4.1, 18
pad, basses, ostinato, rhythm, second = (partial(f, beats=5) for f in (pen.pad, pen.basses, pen.ostinato, pen.rhythm, pen.second))
def split(a, b): return ",".join([a] * 3 + [b] * 2)      # the harmony moves where the bar does: three and two
H = ["F#sus2", "Dadd9/F#", "F#m", "D", "Bm", "C#m", "F#m/A", "D", split("Bm7", "E"), split("C#sus4", "C#m"), "A", "E/G#", "D/F#", "A/E", split("D", "A"), "E", split("F#m", "Bm7"), split("C#sus4", "C#m")]
CALL = bars("A5:3 G#5:.5 F#5:.5 C#5 | F#5:4 _ | D5:2 F#5 E5 B4 | C#5:4 _ | A5:3 B5:.5 A5:.5 E5 | F#5:4 _ | D5:2 A4 B4:2 | G#4:4 _", 5)
LAMP = bars("C#4:2 E4 A4:2 | B4:3 A4:.5 G#4:.5 E4 | F#4:2 A4 D5:2 | C#5:3 B4:.5 A4:.5 E4", 5)
CLIMB = bars("A5:3 G#5:.5 F#5:.5 C#5 | B5:3 A5:.5 G#5:.5 E5 | C#6:3 A5 F#5 | G#5:4 _", 5)
A_, B_, C_ = line(CALL, 10), line(LAMP, 50), line(CLIMB, 70)
# the violas: a note held over from the chord before, that gives way on the fourth beat
LEAN = bars("""C#4:5 | D4:3 E4:2 | F#4:3 E4:2 | F#4:3 E4:2 | E4:3 D4:2 | F#4:3 E4:2 | E4:3 C#4:2 | D4:3 E4:2 | D4:3 B3:2 | F#4:3 E4:2
E4:3 C#4:2 | B3:5 | D4:3 F#4:2 | E4:5 | F#4:5 | G#4:3 B4:2 | A4:3 F#4:2 | F#4:3 E4:2""", 5)
ECHO = [(3, "_:1.5 G#5:.5 F#5:.5 C#5:1.5 _"), (5, "_:2 F#5:.5 E5:.5 B4:1.5 _:.5"), (7, "_:1.5 B5:.5 A5:.5 E5:1.5 _")]      # what the mountain gives back
FAR = [(3, "_:2 A4:.5 F#4:.5 D4:2"), (5, "_:2 G#4:.5 E4:.5 C#4:2"), (7, "_:2 A4:.5 F#4:.5 D4:2"), (9, "_:2 E4:.5 C#4:.5 G#3:2")]      # horns on the other side of the valley
OVER = bars("E5:5 | G#5:3 E5:2 | F#5:3 A5:2 | E5:3 C#5:2 | D5:3 F#5:2 | E5:3 G#5:2 | A5:3 F#5:2 | F#5:3 E5:2", 5)
def by(ns, k): return [(a, d, m + k, x) for a, d, m, x in ns]
def at_bar(xs): return [n for b, x in xs for n in line(x, b * 5)]
def calm():
    t = Track("snow-calm", N, BAR, 5, level=-20.5, ceiling=-4); s = strings(t, level=-27); wave = arc((0, .46), (8, .5), (12, .34), (28, .46), (40, .34), (52, .44), (62, .58), (70, .5), (83, .72), (90, .34))
    pad([s["cellos"], s["cellos"]], H, [42, 49], wave, lo=42, hi=57, hold=10); basses(s["basses"], H, .5, hold=10, around=36); sing(s["violas"], line(LEAN), lambda b: wave(b) + .06); pad([s["violins"]], H[10:], [64], lambda b: wave(b) * .8, bar0=10, lo=57, hi=73)
    p = t.part("pipe", "recorder tenor", 1, level=-22.5, pan=-.12, hall=-1, hum=18, eq=[(2400, -2, .8)]); sing(p, [(a, l, m, {**k, **({"att": .09} if l >= 3 else {})}) for a, l, m, k in A_], arc((10, .6), (30, .66), (50, .5))); sing(p, C_, arc((70, .6), (82, .82), (90, .55)))
    e = t.part("the mountain", "recorder tenor", 2, level=-34, pan=.55, hall=5, dry=-9, hum=25, high=4500); sing(e, at_bar(ECHO), .4)
    d = t.part("duduk", "duduk", 2, level=-20.5, pan=.08, hall=-4, hum=16); sing(d, [(a, l, m, {**k, **({"orn": 2} if l >= 3 else {})}) for a, l, m, k in B_], arc((50, .5), (62, .72), (70, .5))); c = t.part("cello tune", "cellos", 9, level=-25, pan=.3, hall=-3, eq=[(240, -2, .8)], air=2); sing(c, second(by(C_, -12), H, 3, 9), arc((70, .4), (83, .68), (90, .36)))
    a = t.part("cold air", "psaltery", 1, level=-33.5, pan=.3, hall=1, dry=-4, high=5500)      # bowed, and so high that it is hardly a note
    for at, l, n, x in ((0, 9, "C#6", .5), (20, 4.5, "D6", .45), (25, 4.5, "E6", .5), (40, 4.5, "F#6", .5), (45, 5, "E6", .4), (70, 4.5, "F#6", .45), (75, 4.5, "E6", .5), (80, 4.5, "F#6", .6), (85, 5, "E6", .4)): a(at, l, midi(n), x, hump=.9, att=.8, slur=True)
    h = t.part("harp", "harp", 2, dict(takes=1, ring=.5), level=-27.5, pan=.42, hall=-3)
    for b, c in enumerate(H):
        cs = halves(c); q = lambda i: cs[int(i * len(cs) // 5)]
        if 10 <= b < 14: [h(b * 5 + i * .5, 5 - i * .5, root(c, 41) if not i else tones(c, 57, 8)[j], .42 - .012 * i) for i, j in enumerate((0, 0, 1, 2, 3, 4, 3, 2, 1, 2))]
        else: [h(b * 5 + i, (3 if i < 3 else 5) - i if len(cs) > 1 else 5 - i, root(q(i), 41) if j < 0 else tones(q(i), 57, 7)[j], .42 - .03 * i) for i, j in (((0, -1), (1, 1), (2, 2), (3, 4)) if b % 2 == 0 else ((0, -1), (2, 3), (3, 2), (4, 0)))]
    w = t.part("ice", "psaltery pluck", 1, dict(takes=1), level=-30, pan=-.5, hall=-1, dry=-2, high=8000)
    for at, m in ((2, "C#6"), (3, "F#5"), (6.5, "E6"), (8, "F#5"), (9, "A5"), (18.5, "D6"), (19.5, "A5"), (28.5, "E6"), (29, "C#6"), (38, "F#6"), (39.5, "D6"), (47, "C#6"), (48, "F#5"), (49.5, "E6"), (54.5, "E6"), (59, "E5"), (64.5, "A5"), (69.5, "E6"), (74.5, "F#5"), (79.5, "B5"), (84.5, "F#5"), (88, "E6"), (89, "C#6")): w(at, 4, midi(m), .5)
    f = t.part("footsteps", "drums", 1, 2, level=-31.5, arena=-5, hall=None, low=28); k = t.part("crust", "drums", 2, level=-43, hall=-6, pan=.1, high=5000)      # left, right, and the snow that breaks under them
    for b in range(N): rhythm(f, b, .5, great="7.....4..." if b % 2 == 0 else "6.....5..."); rhythm(k, b, .5, shaker="6.....4..." if b % 2 == 0 else "5.....4...")
    g = t.part("wind", "drums", 3, level=-41, hall=-2, low=250, high=3500); [g(b * 5, 1, 0, .5, s="sea") for b in (0, 5, 9, 14)]
    return t
def gust(lo, hi, n=5.):
    """snow along the ground: it comes in waves, and no wave is as long as the bar"""
    return lambda b: lo + (hi - lo) * (.5 - .5 * np.cos(2 * np.pi * b / n)) ** 1.5
def stir():
    t = Track("snow-stir", N, BAR, 5, level=-21, ceiling=-5); g = t.part("steps", "drums", 3, 2, level=-22.5, arena=-5, hall=None, low=28); up = arc((0, .66), (48, .8), (52, .7), (84, .95), (90, .8))
    for b in range(N): rhythm(g, b, up, great="8.........5.7......." if b % 4 != 1 else "8.........5.7...5.67", low="......4.........5..." if b % 2 else "................4.3.", **({"war": "6..................."} if b in (2, 6, 10, 14) else {}))
    h = t.part("hands", "drums", 4, level=-28, arena=-8, hall=-10)
    for b in range(2, N): rhythm(h, b, up, slap="....5.......6...5..." if b % 2 == 0 else "....5...4.....6.5...", tek="..3...3...3...3...3." if b % 2 == 0 else "..3...3.3...3...3.33")
    va, vc, cb = t.part("violas like snow", "violas spic", 4, level=-26, pan=.22, hall=-5), t.part("cellos short", "cellos spic", 4, level=-23, pan=.34, hall=-7), t.part("basses plucked", "basses pizz", 4, level=-24, pan=.2, hall=-7)
    snow = gust(.3, .62, 7.5)
    for b, c in enumerate(H):
        ostinato(va, b, c, "0 1 2 1 2 3 2 1 2 3 2 1 2 1 0 1 2 1 0 1 2 3 2 3 2 1 2 1 0 1" if b % 2 == 0 else "3 2 1 2 1 0 1 2 1 0 1 2 1 2 3 2 1 2 3 2 1 2 1 0 1 0 1 2 1 2", 57, snow)
        ostinato(vc, b, c, "r' - r 1 - 1 r - 2 1 - 1 r' - 1 - 2 - 1 1" if b % 2 == 0 else "r' - r 1 - 1 2 - 1 1 - r r' - 1 - 3 - 2 1", 42, lambda x: up(x) * .74); ostinato(cb, b, c, "r' - - - - r r - - -" if b % 2 else "r' - - r - - r - - r", 33, lambda x: up(x) * .8, d=1.4)
    vn = t.part("violins over it", "violins", 4, level=-23.5, pan=-.38, hall=-3); sing(vn, line(bars("C#5:5 | D5:3 A4:2 | B4:5 | C#5:3 G#4:2", 5), 30), arc((30, .3), (45, .5), (50, .36))); sing(vn, line(OVER, 50), arc((50, .36), (64, .56), (70, .5), (83, .76), (90, .46)))
    ho = t.part("horns far off", "horns", 3, level=-25.5, pan=-.3, hall=1, air=2); sing(ho, at_bar(FAR), .58); pad([ho, ho], H[10:], [57, 61], arc((50, .28), (62, .5), (70, .4), (83, .68), (90, .42)), bar0=10, lo=52, hi=68)
    tr = t.part("violins trembling", "violins trem", 4, level=-29, pan=-.3, hall=-3); pad([tr, tr], H[6:], [69, 73], lambda b: snow(b) * (.7 + b / 300), bar0=6, lo=64, hi=78); sw = t.part("swells", "drums", 5, level=-33, hall=-4); [sw(b * 5, 1, 0, .6, s="swell long") for b in (2, 10, 14)]
    return t
def storm():
    t = Track("snow-storm", N, BAR, 5, level=-17, ceiling=-2.5); d = t.part("war drums", "drums", 7, 3, level=-18, arena=-6, hall=None, low=28, eq=[(62, 5, 1), (350, -4, .8), (3000, 5.5, .7)], comp=(5, 2.5, 12)); hi = t.part("high drums", "drums", 8, 2, level=-24.5, arena=-7, hall=None)
    for b in range(N):
        last = b in (1, 5, 9, 13, 17); rhythm(d, b, 1, war=("9.....7.....8...7..." if b % 2 == 0 else "9.....7...6.8.6.7...") if not last else "9.....8...7.9.8.8899", great="9...........8.......", stick="...5.....5.....5..5." if not last else "...5..5..5.66.66....")
        rhythm(hi, b, 1, mid="..4.5.4.4...4.5.4.45" if not last else "..4.5.4.4.5.45566789", rim="....6.........6....." if b % 2 == 0 else "....6...5.....6...6.", field="3.33.33.33.33.33.333" if b >= 2 else "." * 20)
    lo, tu, st = t.part("trombones", "trombones", 6, level=-23, pan=.3, hall=-3, air=2), t.part("tuba", "tuba", 6, level=-24.5, pan=.14, hall=-4), t.part("low brass short", "trombones stac", 6, level=-24.5, pan=.28, hall=-5); loud = arc((0, .76), (10, .82), (48, .88), (50, .78), (68, .9), (83, 1), (90, .84))
    pad([lo, lo, lo], H, [49, 54, 57], loud, lo=44, hi=64, hold=5, hump=.5); basses(tu, H, .82, around=36, hold=5)
    for b, c in enumerate(H): ostinato(st, b, c, "r' - - r - - r - - - r - r' - - - r - r -" if b % 2 == 0 else "r' - - r - - r - - - r - r' - - - r - r r", 42, .84)
    ho = t.part("horns", "horns", 7, level=-19, pan=-.25, hall=-2, air=2); road = line(bars("C#4:3 F#4 G#4 | F#4:3 E4:2", 5)); sing(ho, [*road, *by(A_, -12), *B_, *by(C_, -12)], loud)
    tp = t.part("trumpets", "trumpets", 7, level=-22.5, pan=.05, hall=-2); sing(tp, B_, arc((50, .7), (70, .9))); sing(tp, second(by(C_, -12), H, 3, 8, 1), arc((70, .84), (84, .98), (90, .84)))
    vn = t.part("violins high", "violins", 8, level=-19, pan=-.38, hall=-3); sing(vn, [*by(road, 12), *A_, *by(B_, 12), *C_], loud); va = t.part("violas high", "violas", 8, level=-22.5, pan=.2, hall=-4); sing(va, [*road, *by(A_, -12), *B_, *by(C_, -12)], loud); ce = t.part("cellos high", "cellos", 8, level=-24, pan=.35, hall=-4, eq=[(240, -2, .8)], air=2); sing(ce, line(LEAN), .86)
    ch = t.part("the village", "choir", 5, "ah", 9, level=-25.5, hall=0); pad([ch, ch, ch, ch], H, [54, 61, 66, 69], arc((0, .6), (10, .76), (48, .86), (52, .76), (83, 1), (90, .8)), lo=52, hi=76, hold=5)
    sp, vc, cb = t.part("violins, a blizzard", "violins spic", 8, level=-23.5, pan=-.35, hall=-6), t.part("cellos short", "cellos spic", 8, level=-22.5, pan=.35, hall=-8), t.part("basses short", "basses spic", 8, level=-25, pan=.22, hall=-9); blow = gust(.66, .95, 5)
    for b, c in enumerate(H):
        ostinato(sp, b, c, ("0 1 2 3 4 5 6 5 4 3 2 1 2 3 4 5 4 3 2 3 4 5 6 5 4 3 2 3 2 1" if b % 2 == 0 else "6 5 4 3 2 3 4 5 6 5 4 3 2 1 0 1 2 3 4 3 2 1 2 3 4 5 4 5 6 5"), 61 if b < 14 else 64, blow); ostinato(vc, b, c, "r' r r 1 r r r' r 2 r r 1 r' r 1 r 2 r 1 1" if b % 2 == 0 else "r' r r 1 r r 2' r 1 r r 1 r' r 1 r 3 2 1 2", 42, .88); ostinato(cb, b, c, "r' - - r - - r - - - r - r' - - - r - r -", 33, .86)
    tr = t.part("violins trembling", "violins trem", 8, level=-27.5, pan=-.45, hall=-3); pad([tr, tr], H, [78, 81], gust(.5, .95, 7.5), lo=76, hi=88, hold=5); wi = t.part("wind", "drums", 10, level=-34, hall=-3, low=300, high=7000); [wi(b * 5, 1, 0, .9, s="sea") for b in (0, 2, 5, 8, 10, 13, 15)]
    m = t.part("metal", "drums", 9, level=-27.5, hall=-4); [m(b * 5, 1, 0, .85, s="clash") for b in (0, 2, 6, 10, 14, 16)]; [m(b * 5, 1, 0, .9, s="swell") for b in (2, 6, 10, 14, 16, 18)]; m(0, 1, 0, .7, s="gong"); m(70, 1, 0, .8, s="gong")
    return t
def tracks(): return [calm(), stir(), storm()]

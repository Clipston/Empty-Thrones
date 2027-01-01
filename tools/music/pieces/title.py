"""THE EMPTY THRONE. The title and its menus. Two halves that keep handing over to each other, six bars (22 seconds) at a time: a duduk alone in a dark hall, and the hall answering it: low strings, horns and trombones, voices, the great drums.
D minor, a slow four that breathes. flute, heavy, flute (higher), heavy (everybody). Whoever leaves holds the last note while the next one comes in, and the end is the beginning."""
from pen import *
from strips import *
BAR, N = 3.7, 24
F1, L1, F2, L2 = "Dm Dm Bb/D Dm Gm6/D A".split(), "Dm Bb F C Gm A".split(), "Dm Dm Bb/D Gm/D Dm Asus4,A".split(), "Dm Bb F C Gm A".split(); H = F1 + L1 + F2 + L2
FLUTE1 = bars("_ A4:3 | Bb4:.5 A4/:.5 G4 A4:2 | D5:2 C5:.5 Bb4:.5 A4 | A4:3 _ | E4:1.5 F4:.5 G4 Bb4 | A4:4")
HEAVY1 = bars("D4:2 A3 D4 | F4:2.5 G4:.5 F4 | C4:3 F4 | G4:2 E4:2 | Bb4:2.5 A4:.5 G4 | E4:2 C#4:2")
FLUTE2 = bars("D5:3 A4 | F4:2 G4 A4 | Bb4:1.5 A4:.5 F4:2 | Bb4:1.5 A4:.5 G4 D4 | F4:2 E4:.5 F4:.5 D4 | E4:4")
HEAVY2 = bars("D5:2 A4 D5 | F5:2.5 G5:.5 F5 | A5:3 G5:.5 F5:.5 | G5:2 E5 C5 | D5:2 Bb4 G4 | A4:2 C#5:2")
A, B, C, D = 0, 24, 48, 72      # the beats the four parts begin at
def down(ns, by=12): return [(a, d, m - by, k) for a, d, m, k in ns]
def title():
    t = Track("title", N, BAR, level=-17, ceiling=-1.5, feel=lambda b, q: 1.03 if b < 6 or 12 <= b < 17 else 1.05 if b in (11, 17, 23) else 1.); s = strings(t, level=-26)
    wave = arc((0, .3), (16, .3), (24, .55), (32, .62), (42, .66), (48, .36), (64, .36), (72, .5), (80, .74), (88, .7), (96, .3))
    pad([s["cellos"]], H, [45], wave, lo=41, hi=55); basses(s["basses"], H, wave, around=36); pad([s["violas"], s["violas"]], H, [53, 57], wave, lo=48, hi=67); pad([s["violins"], s["violins"]], H[6:], [62, 65], wave, bar0=6, lo=57, hi=74)
    # the flute
    d = t.part("duduk", "duduk", level=-19.5, pan=-.05, hall=-3, hum=18); sing(d, [(a, l, m, {**k, **({"orn": 2} if a in (1, 12) else {})}) for a, l, m, k in line(FLUTE1, A)], arc((0, .5), (12, .68), (20, .6), (24, .3)))
    sing(d, [(a, l, m, {**k, **({"orn": 2} if a == C + 8 else {})}) for a, l, m, k in line(FLUTE2, C)], arc((48, .5), (52, .68), (64, .64), (72, .3)))
    v = t.part("voices far", "choir", 1, "mm", 8, level=-30, hall=2); pad([v, v], F1, [50, 57], .35, lo=45, hi=62, hold=8); pad([v, v], F2, [50, 57], .5, bar0=12, lo=45, hi=62, hold=8)
    ha = t.part("harp", "harp", 1, dict(takes=1, ring=.9), level=-28, pan=.45, hall=-4)
    for b in range(12, 18): cs = halves(H[b]); [ha(b * 4 + j * 2 + i * .5, (2 if len(cs) > 1 else 4) - i * .5, x, .45 - .02 * i) for j, c in enumerate(cs) for i, x in enumerate([root(c, 38), *tones(c, 50, 5)][:4 if len(cs) > 1 else 6])]
    # the heavy part: the tune an octave and two below the flute
    T1, T2 = line(HEAVY1, B), line(HEAVY2, D); up = arc((24, .62), (36, .82), (44, .78), (48, .5), (72, .58), (82, .88), (88, .8), (96, .5))
    c = t.part("cellos sing", "cellos", 5, level=-18, pan=.22, hall=-5, air=3); sing(c, down(T1) + [(C, 3, 50, {"slur": True})], up); sing(c, down(T2), up); c(0, 3, 50, .45, v1=.2)
    lo = t.part("basses sing", "basses", 5, level=-25, pan=.28, hall=-6); sing(lo, down(T1, 24), up); sing(lo, down(T2, 36), up)
    tb = t.part("trombones sing", "trombones", 2, level=-20.5, pan=.3, hall=-3, air=3); sing(tb, down(T1), arc((24, .5), (36, .72), (44, .68), (48, .4))); sing(tb, down(T2, 24), arc((72, .5), (82, .82), (90, .7), (96, .45)))
    ho = t.part("horns sing", "horns", 3, level=-20.5, pan=-.3, hall=-2, air=3); sing(ho, [n for n in second(down(T1), H, 3, 9, 1) if n[0] >= B + 8], arc((32, .42), (40, .6), (48, .35))); sing(ho, down(T2), arc((72, .5), (82, .84), (90, .72), (96, .45)))
    vn = t.part("violins sing", "violins", 5, level=-22, pan=-.35, hall=-4, air=2); sing(vn, T2, arc((72, .42), (82, .82), (90, .65), (96, .35)))
    tu = t.part("tuba", "tuba", 2, level=-25, pan=.15, hall=-4); basses(tu, L1, arc((24, .5), (40, .7), (48, .4)), bar0=6, around=38, hold=4); basses(tu, L2, arc((72, .5), (86, .78), (96, .4)), bar0=18, around=38, hold=4)
    v2 = t.part("voices", "choir", 2, "oh", 9, level=-27, hall=0); pad([v2, v2], L1, [50, 57], arc((24, .4), (40, .65), (48, .35)), bar0=6, lo=45, hi=62, hold=8); pad([v2, v2, v2], L2, [57, 62, 65], arc((72, .42), (84, .84), (96, .4)), bar0=18, lo=53, hi=74, hold=8)
    sh = t.part("low strings short", "cellos spic", 3, level=-25, pan=.25, hall=-8)
    for b in range(7, 11): ostinato(sh, b, H[b], "r' - r - r - 1 -", 45, .5)
    for b in range(18, 23): ostinato(sh, b, H[b], "r' - r r r' - r 1", 45, arc((72, .45), (80, .66), (92, .6)))
    # drums
    k = t.part("drums", "drums", 2, 3, level=-20.5, arena=-4, hall=None, low=26, eq=[(60, 3, 1), (3000, 4, .7)])
    for b in (2, 4, 13, 15): k(b * 4, 1, 0, .26, s="great")
    k(20, 1, 0, .32, s="great"); k(22, 1, 0, .38, s="great"); k(68, 1, 0, .34, s="great"); k(70, 1, 0, .42, s="great")      # a heart that wakes before each heavy part
    for b in range(6, 11): rhythm(k, b, .62 + .04 * (b - 6), great="9...............", war="......4.6......." if b % 2 == 0 else "......4.6...4.5.")
    k(44, 1, 0, .6, s="great"); k(48, 1, 0, .4, s="great")
    for b in range(18, 23): rhythm(k, b, .62 + .08 * min(b - 18, 3), great="9...............", war="......5.7.....56" if b % 4 != 1 else "......5.7.6.6788")
    k(92, 1, 0, .7, s="great"); k(0, 1, 0, .42, s="great")
    tp = t.part("timpani", "timpani", 1, dict(takes=1, ring=.6), level=-26, hall=-3, pan=.2); TUNED = {38: 38, 46: 46, 41: 41, 36: 48, 43: 43, 45: 45}
    for a, n, x in ((22, 24, .4), (70, 24, .55)): [tp(a + i / 12, .2, 45, .15 + (x - .15) * i / n) for i in range(n)]
    for b in (*range(6, 12), *range(18, 24)): tp(b * 4, 1.5, TUNED[root(H[b], 41)], .55 if b < 12 else .6 if b < 20 else .7)
    m = t.part("metal", "drums", 3, level=-29, hall=-4); m(B, 1, 0, .55, s="swell"); m(D, 1, 0, .6, s="swell long"); m(D + 8, 1, 0, .6, s="clash"); m(0, 1, 0, .3, s="gong"); m(B, 1, 0, .4, s="gong")
    return t
def tracks(): return [title()]

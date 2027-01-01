"""THE THRONE IS TAKEN, and the two ways it can feel.
victory: lands on the last stroke of the "win" sound; D major, brass and voices, and then ("after") the quiet bars that go round: a guitar, warm strings, somebody walking home through a field.
defeat: one duduk, low strings, a drum that stops."""
from pen import *
from strips import *
V = "D A/C# Bm G D/F# G Asus4 A".split(); TRIUMPH = bars("D5:1.5 E5:.5 F#5 A5 | A5:2 E5 C#5 | D5:1.5 E5:.5 F#5 B5 | B5:2 A5 G5 | A5:3 D6 | D6:1.5 C#6:.5 B5 G5 | A5:2 D5 E5 | E5:3 _")
Q = "D D/F# G D Bm7 G Em7 Asus4,A".split(); HOME = bars("F#4:1.5 G4:.5 A4:2 | D5:2 A4 F#4 | G4:1.5 A4:.5 B4:2 | A4:3 _ | D5:1.5 C#5:.5 B4 F#4 | G4:2 B4 D5 | E5:1.5 D5:.5 B4 G4 | A4:3 _")
def victory():
    t = Track("victory", 8, 2.8, loop=False, level=-15, ceiling=-1.2); T = line(TRIUMPH); vn = t.part("violins sing", "violins", 1, level=-20, pan=-.35, hall=-4, air=3); sing(vn, T, .95); vo = t.part("violins below", "violins", 2, level=-23, pan=-.25, hall=-4); sing(vo, [(a, d, m - 12, k) for a, d, m, k in T], .9)
    h = t.part("horns", "horns", 1, level=-20.5, pan=-.3, hall=-2, air=3); sing(h, [(a, d, m - 12, k) for a, d, m, k in T], .95); tp = t.part("trumpets", "trumpets", 1, level=-24, pan=.05, hall=-2); sing(tp, second(T, V, 3, 9), .85); tb = t.part("trombones", "trombones", 1, level=-22, pan=.3, hall=-3, air=2); pad([tb, tb, tb], V, [50, 54, 57], .85, lo=47, hi=66, hold=4); tu = t.part("tuba", "tuba", 1, level=-25, hall=-4); basses(tu, V, .85, around=40, hold=4)
    s = strings(t, level=-24, seed=3); pad([s["violas"], s["violas"]], V, [57, 62], .85, lo=52, hi=71, hold=4); pad([s["cellos"]], V, [50], .85, lo=43, hi=57, hold=4); basses(s["basses"], V, .85, around=38, hold=4); sp = t.part("short strings", "violas spic", 1, level=-25, pan=.2, hall=-7)
    for b, c in enumerate(V): ostinato(sp, b, c, "0' 1 2 1' 2 3 2' 3 2 1 2 1", 57, .8)
    v = t.part("voices", "choir", 1, "ah", 9, level=-25.5, hall=0); pad([v, v, v, v], V, [57, 62, 66, 69], .9, lo=55, hi=81, hold=4)
    k = t.part("drums", "drums", 1, 3, level=-20, arena=-5, hall=None, low=26, eq=[(60, 4, 1), (3000, 5, .7)])
    for b in range(8): rhythm(k, b, 1, great="9...........", war="...5.57..5.7" if b % 4 != 3 else "...5.57.6788", stick="......5....." )
    tm = t.part("timpani", "timpani", 2, dict(takes=1, ring=.6), level=-24, hall=-3, pan=.2)
    for b, c in enumerate(V): tm(b * 4, 1.5, root(c, 44) if root(c, 44) <= 52 else root(c, 44) - 12, .9)
    for i in range(36): tm(29 + i / 12, .2, 45, .3 + .5 * i / 36)
    m = t.part("metal", "drums", 2, level=-25, hall=-4); [m(a, 1, 0, .9, s="clash") for a in (0, 16)]; m(16, 1, 0, .9, s="swell"); m(32, 1, 0, .9, s="swell long"); m(32, 1, 0, .6, s="cymbal"); k(32, 1, 0, .85, s="great"); tm(32, 2, 50, .7)
    for p, n in ((s["cellos"], 50), (s["basses"], 38), (tb, 50), (h, 57), (v, 62), (v, 66), (vo, 69)): p(32, 2.6, n, .7, v1=.3, slur=True)
    b_ = t.part("bell", "bells", 1, dict(takes=1), level=-28, hall=-1, pan=.3); b_(0, 4, 62, .7); b_(16, 4, 62, .7); b_(32, 4, 62, .6); return t
def after():
    t = Track("after", 8, 3.6, level=-20, feel=lambda b, q: 1.03 if b % 4 == 3 else 1.); g = t.part("guitar", "guitar", 1, dict(takes=1, ring=.35), level=-22, pan=-.2, hall=-6, chamber=-8, air=3)
    for b, c in enumerate(Q):
        for i, x in enumerate((0, 2, 3, 4, 5, 4, 3, 2)): cc = halves(c)[i * len(halves(c)) // 8]; n = [root(cc, 42), *tones(cc, 50, 6)]; g(b * 4 + i * .5, min(2, (4 if len(halves(c)) < 2 or i > 3 else 2) - i * .5), n[min(x, 6)], .5 if i else .6)
    s = strings(t, level=-25.5, seed=5); w = arc((0, .3), (20, .5), (32, .3)); pad([s["violas"], s["violas"]], Q, [57, 62], w, lo=52, hi=69); pad([s["cellos"]], Q, [50], w, lo=43, hi=57); basses(s["basses"], Q, w, around=38)
    d = t.part("duduk", "duduk", level=-21.5, pan=.1, hall=-3, hum=16); sing(d, line(HOME), arc((0, .5), (24, .72), (32, .5))); v = t.part("voices", "choir", 4, "oo", 8, level=-28.5, hall=2); pad([v, v], Q, [57, 62], .4, lo=54, hi=71, hold=8)
    f = t.part("frame drum", "drums", 4, level=-31, hall=-4); [rhythm(f, b, .5, frame_low="6.....3.4.......") for b in range(8)]; h = t.part("harp", "harp", 3, dict(takes=1, ring=.9), level=-29, pan=.4, hall=-4); [h(b * 4 + 2 + i * .25, 2 - i * .25, m, .4) for b in (1, 3, 5, 7) for i, m in enumerate(tones(halves(Q[b])[-1], 62, 4))]
    return t
def defeat():
    L = "Dm Bb/D Gm6/D Dm Asus4,A Dm Dm".split(); t = Track("defeat", 7, 3.6, loop=False, level=-20, feel=lambda b, q: 1.03 if b < 4 else 1.08); d = t.part("duduk", "duduk", level=-20, pan=-.05, hall=-1, hum=18); sing(d, line(bars("A4^2:2.5 G4:.5 F4 | Bb4:2 A4 F4 | G4:1.5 F4:.5 E4 C#4 | D4:3 _ | E4 F4:.5 E4:.5 D4 C#4 | D4:4 | _:4")), arc((0, .68), (8, .7), (24, .35)))
    s = strings(t, level=-24, seed=7); w = arc((0, .4), (6, .5), (18, .35), (28, .08)); pad([s["violas"], s["violas"]], L, [53, 57], w, lo=49, hi=65); pad([s["cellos"]], L, [45], w, lo=41, hi=53); basses(s["basses"], L, w, around=38); v = t.part("voices", "choir", 5, "mm", 8, level=-29, hall=2); pad([v, v], L, [50, 57], arc((0, .5), (28, .15)), lo=45, hi=62, hold=8)
    k = t.part("drum", "drums", 5, 2, level=-24, arena=-2, hall=None, low=26); [k(a, 1, 0, x, s="great") for a, x in ((0, .6), (1, .3), (4, .45), (5, .25), (8, .4), (12, .3), (16, .25), (22, .18))]; m = t.part("gong", "drums", 6, level=-32, hall=-2); m(0, 1, 0, .3, s="gong"); return t
def tracks(): return [victory(), after(), defeat()]

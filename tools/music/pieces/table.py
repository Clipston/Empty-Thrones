"""THE EMPTY HALL. The great table, where most games are played. D minor, a slow four whose beats fall into threes, so that the same bars can stand still or ride.
calm: a duduk and low strings. stir: a figure in the violas and cellos, hand drums, horns far off. storm: the whole orchestra, the war drums, the tune in the brass."""
from pen import *
from strips import *
BAR, N = 3., 24
H = "Dm Dm Bb F Gm Dm/A Gm6 A Bb C F/A Dm Gm C Asus4 A Dm C/E F Bb Gm Bb/D Asus4 A".split()
TUNE = bars("""D4:2 A4:2 | Bb4:1.5 A4:.5 A4:2 | F4 D5:2 C5 | C5 A4:3 | Bb4:1.5 A4:.5 G4 Bb4 | A4:1.5 F4:.5 D4:2 | E4 G4 Bb4:2 | A4:3 _
D5:3 C5:.5 D5:.5 | E5:2 C5:2 | F5:2 E5 C5 | D5:3 A4 | Bb4:1.5 C5:.5 D5:2 | E5:1.5 D5:.5 C5 Bb4 | A4:2 D5:2 | C#5:3 _
D5:2 A5:2 | G5:1.5 F5:.5 E5:2 | F5:1.5 E5:.5 C5 A4 | D5:2 F5:2 | Bb5:2 A5 G5 | F5:1.5 E5:.5 D5:2 | E5 D5 A4 D5 | C#5:3 _""")
T = line(TUNE); A_, B_, C_ = T[:sum(n[0] < 32 for n in T)], [n for n in T if 32 <= n[0] < 64], [n for n in T if n[0] >= 64]
def down(ns, by=12): return [(a, d, m - by, k) for a, d, m, k in ns]
def calm():
    t = Track("table-calm", N, BAR, level=-20.5, ceiling=-4); s = strings(t, level=-28.5)
    wave = arc((0, .3), (24, .42), (32, .34), (56, .52), (64, .44), (84, .6), (96, .3)); pad([s["violas"], s["violas"], s["violins"]], H, [53, 57, 65], wave, lo=50, hi=74); pad([s["cellos"]], H, [45], wave, lo=41, hi=53); basses(s["basses"], H, .42, around=36)
    d = t.part("duduk", "duduk", level=-21.5, hall=-5, pan=-.08, hum=14); sing(d, down(A_, 0), .62); sing(d, [(a, l, m - 12, {**k, **({"orn": 2} if l >= 2 and a % 8 == 0 else {})}) for a, l, m, k in C_ if a < 80], .78)
    v = t.part("first violins", "violins", 7, level=-22.5, pan=-.35, hall=-4); sing(v, B_, arc((32, .35), (52, .62), (64, .4))); o = t.part("clarinet", "clarinet", level=-22.5, pan=.15, hall=-3); sing(o, [n for n in down(C_) if n[0] >= 80], .5)
    h = t.part("harp", "harp", 1, dict(takes=1, ring=.7), level=-29, pan=.45, hall=-5)
    for b in range(N): [h(b * 4 + i * (1 / 3) * .5, 3, m, .38 - .03 * i) for i, m in enumerate([root(H[b], 38), *tones(H[b], 50, 4)])] if b % 2 == 0 else [h(b * 4 + 2 + i / 3, 2, m, .32) for i, m in enumerate(tones(H[b], 62, 3))]
    g = t.part("heart", "drums", 1, 2, level=-31, arena=-4, hall=None, low=28)
    for b in range(0, N, 2): g(b * 4, 1, 0, .34, s="great"); g(b * 4 + 2 / 3, 1, 0, .2, s="great")
    return t
def stir():
    t = Track("table-stir", N, BAR, level=-21, ceiling=-5); vs, vc = t.part("violas short", "violas spic", 2, level=-24, pan=.25, hall=-8), t.part("cellos short", "cellos spic", 3, level=-22.5, pan=.3, hall=-9); cb = t.part("basses short", "basses spic", 3, level=-25, pan=.2, hall=-10)
    for b, c in enumerate(H):
        v = .5 + .12 * ((b % 8) / 8) + (.06 if b >= 16 else 0); ostinato(vc, b, c, "r' - 1 0 1 2 r' - 1 2 1 0" if b % 4 != 3 else "r' - 1 0 1 2 r' 1 2 3 2 1", 45, v); ostinato(cb, b, c, "r - - - - r r - - - r r", 33, v)
        if b >= 8: ostinato(vs, b, c, "2 1 2' 1 2 1 3' 2 1 2 1 0", 57, v * .9)
    k = t.part("hand drums", "drums", 2, 1, level=-22.5, arena=-8, hall=-14); fr = t.part("frame", "drums", 3, 2, level=-25, arena=-5, hall=None, low=30)
    for b in range(N): rhythm(k, b, .8, hand="6.35.34.35.4" if b % 2 else "6.35.35.34.3", tek="...3..3..3..", slap=".....4.....5"); rhythm(fr, b, .8, low="8.........6." if b % 2 else "8....5......", war="7..........." if b % 4 == 0 else "............")
    h = t.part("horns", "horns", 2, level=-25, pan=-.3, hall=-2); pad([h, h], H[8:], [50, 57], arc((32, .3), (60, .5), (64, .35), (92, .6), (96, .5)), bar0=8, lo=45, hi=64)
    tr = t.part("violins trembling", "violins trem", 2, level=-29, pan=-.35, hall=-4); pad([tr], H[16:], [74], arc((64, .2), (92, .6)), bar0=16, lo=69, hi=82); sw = t.part("swells", "drums", 4, level=-31, hall=-5); [sw(b * 4, 1, 0, .6, s="swell") for b in (8, 16)]
    return t
def storm():
    t = Track("table-storm", N, BAR, level=-17, ceiling=-2.5); d = t.part("war drums", "drums", 7, 3, level=-18, arena=-7, hall=None, low=28, eq=[(62, 5, 1), (350, -4, .8), (3000, 6, .7)], comp=(5, 2.5, 12)); hi = t.part("high drums", "drums", 8, 2, level=-24, arena=-7, hall=None)
    for b in range(N): last = b % 8 == 7; rhythm(d, b, 1, war="9..7..8..7.8" if not last else "9..8.8.99999", stick="..5..5..5.6." if not last else ".66.66......"); rhythm(hi, b, 1, mid="5.44.45.44.6" if not last else "546546657789", rim="...7.....7.." if b % 2 else "...7.....6.6")
    lo = t.part("trombones", "trombones", 4, level=-22, pan=.3, hall=-4, air=2); tu = t.part("tuba", "tuba", 4, level=-25, pan=.15, hall=-5); stab = t.part("low brass short", "trombones stac", 5, level=-24, pan=.3, hall=-5)
    pad([lo, lo, lo], H, [50, 53, 57], .78, lo=45, hi=65, hold=4); basses(tu, H, .8, around=38, hold=4)
    for b, c in enumerate(H): ostinato(stab, b, c, "r' - - r - r r' - - r r r", 41, .8)
    ho = t.part("horns", "horns", 5, level=-19.5, pan=-.25, hall=-3, air=2); sing(ho, [*A_, *down(B_), *down(C_)], .92); tp = t.part("trumpets", "trumpets", 5, level=-23.5, pan=.05, hall=-3); sing(tp, C_, .82)
    vn = t.part("violins high", "violins", 6, level=-22.5, pan=-.4, hall=-4); sing(vn, [*down(A_, -12), *B_], .9); sing(vn, [(a, l, m + (12 if m < 76 else 0), k) for a, l, m, k in C_], .95); va = t.part("violas high", "violas", 6, level=-24, pan=.2, hall=-4); sing(va, second(B_ + C_, H), .85)
    sp = t.part("violins short", "violins spic", 6, level=-24, pan=-.35, hall=-8); vc = t.part("cellos short", "cellos spic", 6, level=-22.5, pan=.35, hall=-9)
    for b, c in enumerate(H): ostinato(sp, b, c, "3' 2 1 3 2 1 3' 2 1 2 3 4", 62, .8); ostinato(vc, b, c, "r' r 1 r r 1 r' r 2 r 1 2", 45, .88)
    ch = t.part("voices", "choir", 1, "ah", 7, level=-26, hall=-1); pad([ch, ch, ch], H[8:], [62, 65, 69], .75, bar0=8, lo=57, hi=77, hold=8)
    m = t.part("metal", "drums", 9, level=-27, hall=-5); [m(b * 4, 1, 0, .85, s="clash") for b in (0, 8, 16, 20)]; [m(b * 4, 1, 0, .9, s="swell") for b in (4, 12, 20, 24)]; m(0, 1, 0, .6, s="gong"); m(64, 1, 0, .7, s="gong")
    return t
def tracks(): return [calm(), stir(), storm()]

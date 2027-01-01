"""THE EMPTY THRONE. The title. A duduk alone over one held note in a dark hall; then the cellos find the tune, a horn beside them; then everybody has it, brass and voices and the great drums; then the hall is empty again.
D minor, a slow four that breathes. Two minutes, and its end is its beginning."""
from pen import *
from strips import *
BAR, N = 3.7, 30
H1 = "Dm Dm Bb/D Dm Gm/D Dm Gm6/D A".split(); H2 = "Dm Bb F C Gm Dm/F Gm6 A".split(); H3 = "Dm Bb F C Bb C Dm,C Bb Gm A".split(); H4 = "Dm Dm Bb/D Asus4,A".split(); H = H1 + H2 + H3 + H4
ALONE = bars("_ A4:3 | Bb4:.5 A4/:.5 G4 A4:2 | D5:2 C5:.5 Bb4:.5 A4 | A4:3 _ | Bb4:1.5 A4:.5 G4 D4 | F4:2 E4:.5 F4:.5 D4 | E4:1.5 F4:.5 G4 Bb4 | A4:3 _")
FOUND = bars("D4:2 A3 D4 | F4:2.5 G4:.5 F4 | C4:3 F4 | G4:2 E4:2 | Bb4:2 A4 G4 | A4:2 F4 D4 | G4:1.5 F4:.5 E4 D4 | E4:2 C#4:2")
ALL = bars("D5:2 A4 D5 | F5:2.5 G5:.5 F5 | A5:3 G5:.5 F5:.5 | G5:2 E5 C5 | D5:1.5 F5:.5 Bb5:2 | C6 Bb5 A5 G5 | A5:2 G5:2 | F5:3 E5:.5 D5:.5 | D5:2 Bb4 G4 | A4:2 C#5 E5")
GONE = bars("D5:3 A4 | F4:2 G4 A4 | Bb4:1.5 A4:.5 F4:2 | E4:3 _")
def down(ns, by=12): return [(a, d, m - by, k) for a, d, m, k in ns]
def title():
    t = Track("title", N, BAR, level=-17, ceiling=-1.5, feel=lambda b, q: 1.03 if b < 8 else 1. if b < 24 else 1.02 if b < 26 else 1.06); s = strings(t, level=-25)
    wave = arc((0, .2), (28, .34), (32, .4), (60, .6), (64, .78), (88, .96), (100, .7), (104, .36), (120, .2))
    pad([s["cellos"]], H, [45], wave, lo=41, hi=55); basses(s["basses"], H, wave, around=36); pad([s["violas"], s["violas"]], H[2:], [53, 57], wave, bar0=2, lo=48, hi=67); pad([s["violins"], s["violins"]], H[8:26], [65, 69], wave, bar0=8, lo=57, hi=77)
    d = t.part("duduk", "duduk", level=-20, pan=-.05, hall=-3, hum=18); sing(d, [(a, l, m, {**k, **({"orn": 2} if a in (1, 12, 28) else {})}) for a, l, m, k in line(ALONE)], arc((0, .5), (12, .68), (32, .55))); sing(d, line(GONE, 104), arc((104, .6), (120, .4)))
    c = t.part("cellos sing", "cellos", 5, level=-20, pan=.2, hall=-5, air=2); F = line(FOUND, 32); sing(c, F, arc((32, .5), (50, .72), (64, .6))); sing(c, second(line(ALL, 64), H, 10, 17), .8)
    h = t.part("horn", "horns", 2, dict(takes=2), level=-22.5, pan=-.3, hall=-1); sing(h, [(a, l, m - 12 if m > 64 else m, k) for a, l, m, k in second(F, H, 3, 9) if a >= 48], .5); A_ = line(ALL, 64)
    vn = t.part("violins sing", "violins", 5, level=-18.5, pan=-.35, hall=-4, air=2); sing(vn, A_, arc((64, .72), (84, 1), (100, .8), (104, .5))); vo = t.part("violins below", "violins", 6, level=-22, pan=-.25, hall=-4); sing(vo, down(A_)[:-1] + [(a, l, m, k) for a, l, m, k in down(A_)[-1:]], .85)
    br = t.part("horns all", "horns", 3, level=-21, pan=-.3, hall=-2, air=2); sing(br, down(A_), arc((64, .7), (84, .98), (104, .55))); tb = t.part("trombones", "trombones", 2, level=-23, pan=.3, hall=-3, air=2); pad([tb, tb, tb], H3, [50, 53, 57], arc((64, .5), (84, .85), (100, .6), (104, .3)), bar0=16, lo=45, hi=62); tu = t.part("tuba", "tuba", 2, level=-26, pan=.15, hall=-4); basses(tu, H3, .7, bar0=16, around=38)
    v = t.part("voices far", "choir", 1, "mm", 8, level=-29, hall=2); pad([v, v], H1, [50, 57], arc((0, .25), (32, .5)), lo=45, hi=62, hold=8); v2 = t.part("voices", "choir", 2, "ah", 9, level=-23.5, hall=0); pad([v2, v2, v2, v2], H3, [57, 62, 65, 69], arc((64, .6), (88, .95), (104, .5)), bar0=16, lo=55, hi=79, hold=8); v3 = t.part("voices after", "choir", 3, "oo", 8, level=-29, hall=2); pad([v3, v3], H4, [57, 62], arc((104, .5), (120, .2)), bar0=26, lo=55, hi=70, hold=8)
    k = t.part("drums", "drums", 2, 3, level=-20.5, arena=-4, hall=None, low=26, eq=[(60, 3, 1), (3000, 4, .7)])
    for b in (2, 4, 6): k(b * 4, 1, 0, .28, s="great")
    for b in range(8, 16): k(b * 4, 1, 0, .4 + .02 * (b - 8), s="great"); b % 2 and k(b * 4 + 3.5, 1, 0, .3, s="war")
    for b in range(16, 26): rhythm(k, b, .7 + .03 * min(b - 16, 8), great="9...............", war="......5.7.....56" if b % 4 != 3 else "......5.7.6.6788")
    k(104, 1, 0, .7, s="great"); k(112, 1, 0, .25, s="great"); tp = t.part("timpani", "timpani", 1, dict(takes=1, ring=.6), level=-25, hall=-3, pan=.2)
    for i in range(24): tp(62 + i / 12, .2, 45, .25 + .55 * i / 24)
    for b in range(16, 26): tp(b * 4, 1.5, {38: 38, 46: 46, 41: 41, 36: 48, 43: 43, 45: 45}[root(halves(H[b])[0], 41)], .75)
    m = t.part("metal", "drums", 3, level=-27, hall=-4); m(64, 1, 0, .8, s="swell long"); m(64, 1, 0, .75, s="clash"); m(80, 1, 0, .7, s="swell"); m(80, 1, 0, .7, s="cymbal"); m(104, 1, 0, .45, s="gong"); m(0, 1, 0, .25, s="gong")
    ha = t.part("harp", "harp", 1, dict(takes=1, ring=.9), level=-27, pan=.45, hall=-4)
    for b in [*range(8, 16), *range(26, 30)]: cs = halves(H[b]); [ha(b * 4 + i * .5, (2 if len(cs) > 1 else 4) - i * .5, x, .45 - .02 * i) for i, x in enumerate([root(cs[0], 38), *tones(cs[0], 50, 5)][:4 if len(cs) > 1 else 6])]; len(cs) > 1 and [ha(b * 4 + 2 + i * .5, 2 - i * .5, x, .36) for i, x in enumerate(tones(cs[1], 57, 4))]
    for b in range(16, 26): [ha(b * 4 + i * .25, 2 - i * .25, x, .6) for i, x in enumerate(tones(halves(H[b])[0], 50, 8))]
    return t
def tracks(): return [title()]

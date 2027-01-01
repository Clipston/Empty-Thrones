"""THE COLD HALL. Violet moonlight, fog on a causeway, a monastery where somebody is still singing. B minor without its bright leading note, a very slow four, one chord leaning on the next.
calm: a duduk mourns over voices and low strings, a lone violin answers higher up, drops of water. stir: a heart under the floor, violas murmuring, violins that climb a step a bar. storm: the same lament as a great slow march, grief turned to fury.
The tune leaves home by a fifth and sinks back; its second half comes down one long stair from G to A through a C natural that belongs to no one here."""
from pen import *
from strips import *
BAR, N = 3.8, 20
H = "Bm Em/B Bm/D A/C# G/B D/A Em F#sus4,F#m D/F# Asus4/E,A/E Bm/D G/D Em D/F# C/G F#sus4,F#m Bm G D/A,Em F#sus4,F#m".split()
TUNE = bars("""B3 F#4:3 | G4:1.5 F#4:.5 E4:2 | F#4 D4:3 | C#4:1.5 D4:.5 E4:2 | G4 B4:3 | A4:1.5 G4:.5 F#4:2 | G4:1.5 E4:.5 B3:2 | C#4:3 _
A4 D5:3 | E5:1.5 D5:.5 C#5:2 | D5 F#5:3 | G5:.5 F#5:.5 D5 B4:2 | B4 G5:3 | F#5:1.5 E5:.5 D5:2 | E5:2 D5 C5 | B4:2 A4 _
B4 F#5:3 | B5:1.5 A5:.5 G5:2 | F#5 A5 G5 E5 | E5:.5 D5:.5 C#5:2 _""")
LEAN = bars("""D4:4 | E4:4 | E4:2 D4:2 | A3:2 C#4:2 | D4:2 E4:2 | E4:2 D4:2 | E4:2 D4:2 | B3:2 A3:2
A3:2 D4:2 | D4:2 C#4:2 | D4:2 F#4:2 | G4:4 | G4:2 E4:2 | E4:2 D4:2 | D4:2 C4:2 | C#4:4
D4:2 F#4:2 | G4:2 D4:2 | F#4:2 E4:2 | B3:2 A3:2""")      # the violas: a note held over from the chord before, that gives way late
CLIMB = bars("""G4:4 | A4:4 | B4:4 | C#5:3 _ | F#4:4 | A4:4 | B4:4 | B4:2 D5:2 | E5:4 | F#5:4 | G5:4 | F#5:3 _ | F#5:2 B5:2 | D6:4 | D6:2 B5:2 | C#6:3 _""")      # the violins from bar 5: a step a bar
T = line(TUNE); A_, B_, C_ = [n for n in T if n[0] < 32], [n for n in T if 32 <= n[0] < 64], [n for n in T if n[0] >= 64]
def by(ns, k): return [(a, d, m + k, x) for a, d, m, x in ns]
def calm():
    t = Track("stone-calm", N, BAR, level=-20.5, ceiling=-4); s = strings(t, level=-26.5); wave = arc((0, .28), (16, .44), (30, .3), (50, .55), (62, .36), (70, .58), (80, .28))
    sing(s["violas"], line(LEAN), arc((0, .38), (18, .54), (30, .36), (50, .6), (62, .42), (70, .62), (80, .34))); pad([s["cellos"], s["cellos"]], H, [47, 54], wave, lo=42, hi=59); basses(s["basses"], H, .5, around=36)
    v = t.part("voices", "choir", 3, "oo", 9, level=-29, hall=0, dry=-4, width=1.1); pad([v, v, v], H, [59, 62, 66], arc((0, .5), (16, .62), (30, .4), (48, .7), (62, .45), (70, .8), (80, .45)), lo=54, hi=74, hold=8)
    d = t.part("duduk", "duduk", 2, level=-20.5, hall=-4, pan=-.06, hum=16); sing(d, [(a, l, m, {**k, **({"orn": 1 if m % 12 == 6 else 2} if l >= 3 and m % 12 in (6, 11) else {})}) for a, l, m, k in A_], arc((0, .5), (18, .7), (31, .48))); sing(d, by(C_, -12), arc((64, .6), (69, .78), (79, .45)))
    so = t.part("solo violin", "violin", 2, level=-21.5, hall=-3, pan=-.22, hum=14, air=1); sing(so, B_, arc((32, .42), (50, .74), (63, .4)))
    h = t.part("harp", "harp", 2, dict(takes=1, ring=.45), level=-29, pan=.42, hall=-3)
    for b, c in enumerate(H):      # damped when the harmony moves on
        for i, k in enumerate((-1, 0, 1, 2) if b % 2 == 0 else (-1, 1, 3, 2)):
            at = i * 2 / 3 if b % 2 == 0 else i; hs = halves(c); q = hs[int(at * len(hs) // 4)]; h(b * 4 + at, (4 if len(hs) < 2 or at >= 2 else 2) - at, root(q, 41) if k < 0 else tones(q, 57, 6)[k], .4 - .04 * i)
    w = t.part("water", "psaltery pluck", 1, dict(takes=1), level=-33, pan=-.5, hall=0, dry=-3, high=7000)      # drops, where the tune breathes
    for at, m in ((7.33, "B5"), (14, "F#5"), (15.33, "D6"), (28, "F#5"), (30.67, "C#6"), (31.33, "A5"), (46, "B5"), (47.33, "D6"), (60.67, "F#5"), (63.33, "A5"), (76.67, "C#6"), (79, "F#5")): w(at, 3, midi(m), .45)
    g = t.part("stone floor", "drums", 1, 2, level=-30, arena=-3, hall=None, low=28); [g(b * 4, 1, 0, .35, s="great") for b in (0, 4, 8, 12, 16)]; f = t.part("finger cymbal", "drums", 2, level=-40, hall=-2); [f(a, 1, 0, .4, s="finger") for a in (0, 32, 64)]
    return t
def stir():
    t = Track("stone-stir", N, BAR, level=-21, ceiling=-5); g = t.part("heart", "drums", 3, 2, level=-22.5, arena=-5, hall=None, low=28)
    for b in range(N): rhythm(g, b, .92, great="7.4...6.3..." if b % 4 != 3 else "7.4...6.3.45", **({"war": "........5..." if b % 2 else "............"} if b >= 8 else {}))
    va, vc, cb = t.part("violas murmur", "violas spic", 4, level=-25.5, pan=.25, hall=-5), t.part("cellos short", "cellos spic", 4, level=-24, pan=.34, hall=-7), t.part("basses plucked", "basses pizz", 4, level=-24.5, pan=.2, hall=-7)
    wave = lambda at: .46 + .12 * np.sin(np.pi * (at % 8) / 8) + .06 * min(1, at / 64)
    for b, c in enumerate(H):
        ostinato(va, b, c, "0' 1 0 2 1 0 1' 2 1 0 1 2 " * 2 if b % 2 == 0 else "1' 2 1 0 1 2 1' 0 1 2 1 0 " * 2, 57, wave, accent=1.35); ostinato(cb, b, c, "r - - - - r r - - - - -" if b % 2 else "r - - - - - r - - - - r", 33, .6)
        if b >= 4: ostinato(vc, b, c, "r' - 1 2 1 - r' - 1 2 3 2" if b % 2 == 0 else "r' - 2 1 2 - r' - 2 3 2 1", 42, lambda at: wave(at) + .12)
    vn = t.part("violins climbing", "violins", 4, level=-23.5, pan=-.38, hall=-3); sing(vn, line(CLIMB, 16), arc((16, .34), (30, .54), (32, .36), (60, .66), (63, .5), (72, .74), (79, .46))); tr = t.part("violas trembling", "violas trem", 4, level=-29, pan=.1, hall=-4); pad([tr, tr], H[8:], [62, 66], arc((32, .2), (60, .6), (64, .4), (76, .7)), bar0=8, lo=57, hi=71)
    ho = t.part("horns", "horns", 3, level=-26.5, pan=-.28, hall=-1); pad([ho, ho], H[8:], [54, 57], arc((32, .28), (60, .55), (64, .5), (74, .65), (80, .4)), bar0=8, lo=49, hi=64); sw = t.part("swells", "drums", 4, level=-33, hall=-4); [sw(b * 4, 1, 0, .6, s="swell long") for b in (8, 16)]
    return t
def storm():
    t = Track("stone-storm", N, BAR, level=-17, ceiling=-2.5); d = t.part("war drums", "drums", 5, 3, level=-18, arena=-5, hall=None, low=28, eq=[(60, 5, 1), (350, -4, .8), (3000, 5, .7)], comp=(5, 2.5, 12)); hi = t.part("high drums", "drums", 6, 2, level=-25, arena=-6, hall=None)
    for b in range(N):
        last = b % 4 == 3; rhythm(d, b, 1, war="9.....8....." if b % 2 == 0 else "9....68...7." if not last else "9..7..8.8999", great="9...........", stick="........5.6." if not last else "......5.6677"); rhythm(hi, b, 1, mid="...4.5...445" if not last else "...4.5677889", rim="......7....." if not last else "......7..7.8", field="5..3.35..333" if b >= 8 else "............")
        if b >= 16: rhythm(d, b, .9, low=".....7..7...")
    roll(hi, 60, 4, "mid", .3, .85, 6); roll(hi, 30, 2, "mid", .25, .7, 6)
    lo, tu = t.part("trombones", "trombones", 6, level=-23.5, pan=.3, hall=-3, air=2), t.part("tuba", "tuba", 6, level=-24.5, pan=.14, hall=-4); pad([lo, lo, lo], H, [47, 54, 59], arc((0, .74), (28, .82), (32, .72), (60, .9), (64, .92), (80, .8)), lo=42, hi=64, hold=4, hump=.5); basses(tu, H, .8, around=36, hold=4)
    vn = t.part("violins high", "violins", 8, level=-19.5, pan=-.38, hall=-3); sing(vn, [*by(A_, 12), *B_, *C_], arc((0, .8), (30, .88), (34, .84), (64, .95), (80, .9))); de = t.part("violins highest", "violins", 9, level=-25.5, pan=-.45, hall=-2); sing(de, line(bars("F#6:4 | G6:4 | F#6:2 E6:2 | C#6:3 _"), 64), .9)
    ho = t.part("horns", "horns", 7, level=-20.5, pan=-.25, hall=-2, air=2); sing(ho, [*A_, *by(B_ + C_, -12)], .9); tp = t.part("trumpets", "trumpets", 7, level=-24, pan=.05, hall=-2); sing(tp, [n for n in B_ if n[0] >= 48] + C_, arc((48, .6), (64, .86), (80, .8)))
    va = t.part("violas high", "violas", 8, level=-23.5, pan=.2, hall=-4); sing(va, line(LEAN, tr=12), .85)
    ch = t.part("voices", "choir", 5, "ah", 9, level=-26.5, hall=0); pad([ch, ch, ch], H, [59, 66, 71], arc((0, .6), (30, .74), (34, .66), (64, .95), (80, .75)), lo=57, hi=76, hold=4)
    sp, vc, cb = t.part("violins short", "violins spic", 8, level=-26, pan=-.35, hall=-7), t.part("cellos short", "cellos spic", 8, level=-22, pan=.35, hall=-8), t.part("basses short", "basses spic", 8, level=-24, pan=.22, hall=-9)
    for b, c in enumerate(H):
        ostinato(vc, b, c, "r' r r 1 r r r' r r 2 1 r " * 2 if b % 2 == 0 else "r' r r 1 r r r' r 1 2 1 r r' r r 1 r r r' 1 2 3 2 1", 42, .85); ostinato(cb, b, c, "r' - r r - r r' - r r r r", 33, .85)
        if b >= 4: ostinato(sp, b, c, "0' 1 2 1 2 1 0' 1 2 3 2 1 " * 2 if b % 2 == 0 else "2' 1 0 1 2 1 2' 1 0 1 2 3 " * 2, 62 if b < 16 else 66, .74 if b < 16 else .84)
    m = t.part("metal", "drums", 9, level=-27.5, hall=-4); [m(b * 4, 1, 0, .85, s="clash") for b in (0, 8, 12, 16)]; [m(b * 4, 1, 0, .9, s="swell") for b in (4, 8, 12, 20)]; m(64, 1, 0, .9, s="swell long"); m(0, 1, 0, .75, s="gong"); m(64, 1, 0, .8, s="gong")
    return t
def tracks(): return [calm(), stir(), storm()]

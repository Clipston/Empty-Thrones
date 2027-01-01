"""GOLD, the merchants' hall. Green and gold light, coins that glint, a market far to the south. D with a flat second and a bright third (D Eb F# G A Bb C), that keeps slipping into G minor; four in a bar at a walking pace, its eighths in threes and a two.
Two eights of a sly tune (it turns round F# and Eb, then climbs and closes in G); an eight that sings, three steps up to its height; four bars in which the first figure climbs home.
calm: guitar and duduk in a courtyard, a zither that answers, a fiddle for the song. stir: darbuka, claps, plucked strings and the answers passed about. storm: the market becomes the arena. The tune in the strings in octaves, brass in threes and a two, war drums, tambourine."""
from pen import *
from strips import *
BAR, N = 2.5, 28
H = "D D Eb D Gm Cm Eb,D D  D D7 Gm Cm Gm Eb Cm,D Gm  Gm F Bb Eb Cm Gm Eb D7  D Eb Cm D".split()
TUNE = bars("""A4:1.5 Bb4:.5 A4 F#4 | G4:.5 F#4:.5 Eb4:.5 F#4:.5 D4:2 | Eb4 G4 Bb4:1.5 A4:.5 | A4:3 _ | Bb4:1.5 C5:.5 D5 Bb4 | C5:.5 Bb4:.5 G4 Eb4:2 | G4 Bb4 A4:.5 G4:.5 F#4 | Eb4:.5 F#4:.5 D4:2 _
D5:1.5 Eb5:.5 D5 A4 | C5:.5 Bb4:.5 A4 F#4:2 | G4 Bb4 D5:1.5 C5:.5 | Eb5:2 D5 C5 | D5:1.5 C5:.5 Bb4 G4 | Bb4:.5 A4:.5 G4 Bb4:2 | C5 Bb4:.5 G4:.5 A4 F#4 | G4:3 _
G4 D5:2 C5 | C5:1.5 Bb4:.5 A4:2 | Bb4 F5:2 D5 | Eb5:1.5 D5:.5 Bb4:2 | C5 G5:2 F5 | F5:.5 Eb5:.5 D5 Bb4:2 | G4 Bb4 Eb5:1.5 D5:.5 | D5:1.5 Eb5:.5 C5 A4
A4:1.5 Bb4:.5 A4 F#4 | Bb4:1.5 C5:.5 Bb4 G4 | C5:1.5 D5:.5 Eb5 C5 | D5:3 _""")
T = line(TUNE); A1, A2, B_, C_ = ([n for n in T if a * 4 <= n[0] < b * 4] for a, b in ((0, 8), (8, 16), (16, 24), (24, 28)))
ANSWERS = {1: "_:2 A4:.5 Bb4:.5 A4:.5 F#4:.5", 3: "_ D5:.5 C5:.5 Bb4:.5 A4:.5 G4:.5 F#4:.5", 5: "_:2 G4:.5 C5:.5 Eb5:.5 D5:.5", 7: "_ A4:.5 Bb4:.5 C5:.5 D5:.5 Eb5:.5 C5:.5", 9: "_:2 A4:.5 D5:.5 C5:.5 A4:.5", 13: "_:2 G4:.5 Bb4:.5 Eb5:.5 D5:.5",
           15: "_ G4:.5 A4:.5 Bb4:.5 C5:.5 D5:.5 Bb4:.5", 17: "_:2 F4:.5 A4:.5 C5:.5 A4:.5", 19: "_:2 Eb5:.5 D5:.5 C5:.5 Bb4:.5", 21: "_:2 G4:.5 A4:.5 Bb4:.5 D5:.5", 27: "_ D5:.5 C5:.5 Bb4:.5 A4:.5 G4:.5 F#4:.5"}
# under the song, a line of its own
UNDER = line(bars("Bb4:2 G4:2 | A4:2 F4:2 | D4:2 F4:2 | G4:2 Bb4:2 | Eb4:2 G4:2 | Bb4:2 G4:2 | G4:2 Bb4:2 | A4:2 F#4:2"), 64)
def down(ns, by=12): return [(a, d, m - by, k) for a, d, m, k in ns]
def answers(only=None, tr=0): return [n for b, x in ANSWERS.items() if only is None or b in only for n in line(x, b * 4, tr)]
def graced(ns, every=2.): return [(a, l, m, {**k, **({"orn": 1 if m % 12 in (2, 9) else 2} if l >= 1.5 and a % 4 < every else {})}) for a, l, m, k in ns]
def calm():
    t = Track("gold-calm", N, BAR, level=-20.5, ceiling=-4); s = strings(t, level=-28.5)
    wave = arc((0, .26), (20, .38), (32, .32), (56, .46), (64, .42), (84, .62), (96, .38), (108, .5), (112, .3)); pad([s["violas"], s["violas"]], H, [54, 57], wave, lo=50, hi=67); pad([s["violins"]], H[16:], [67], lambda b: wave(b) * .8, bar0=16, lo=62, hi=74); pad([s["cellos"]], H, [45], wave, lo=41, hi=53); basses(s["basses"], H, .42, around=36)
    g = t.part("guitar", "guitar", 1, dict(takes=1, ring=.35), level=-24, pan=.3, hall=-8, chamber=-7, eq=[(200, -2, .8)], air=3)
    for b, c in enumerate(H):
        if b in (3, 7, 15, 27): strum(g, b * 4, [root(c, 40), *tones(c, 50, 4)], .55, d=1.9, spread=.05); ostinato(g, b, c, "- - - - 1 2 3 2", 50, .42, d=2.2)
        else: ostinato(g, b, c, "r' 1 2 3' 1 2 3' 2" if b % 2 == 0 else "r' 1 2 3' 2 1 4' 2", 50 if c != "F" else 48, .48, d=2.2)
    d = t.part("duduk", "duduk", level=-20, hall=-5, pan=-.08, hum=14); sing(d, graced(A1), .64); sing(d, graced(C_), arc((96, .55), (110, .75), (112, .6)))
    z = t.part("zither", "tranh", 1, dict(takes=1, ring=.5), level=-20.5, pan=-.3, hall=-5, chamber=-8, air=2)
    for a, l, m, k in A2: z(a, l, m, .62, **({"bend": (1 if m % 12 in (3, 7, 10) else 2, .13)} if l >= 1.5 else {}))
    for a, l, m, k in answers((1, 3, 7, 19, 21, 27)): z(a, l, m, .44)
    v = t.part("fiddle", "violin", 7, level=-18.5, pan=-.2, hall=-3, eq=[(2600, -2, .8)]); sing(v, B_, arc((64, .42), (82, .72), (96, .45))); o = t.part("clarinet", "clarinet", level=-28.5, pan=.15, hall=-3); sing(o, second(A2, H), .42); sing(o, [n for n in UNDER], .4)
    f = t.part("finger cymbals", "drums", 1, level=-39, hall=-2); [f(b * 4 + q, 1, 0, x, s="finger") for b in range(1, N, 2) for q, x in ((2, .4), (3.5, .22))]
    k = t.part("frame", "drums", 2, level=-28, arena=-6, hall=None, chamber=-10, low=30)
    for b in range(N): rhythm(k, b, .48, frame_low="8.....5." if b % 2 == 0 else "7..4....", slap="....3..2" if b % 2 == 0 else "....3...")
    return t
def stir():
    t = Track("gold-stir", N, BAR, level=-21, ceiling=-5); k = t.part("darbuka", "drums", 2, level=-23, chamber=-8, hall=-9, pan=-.1); grow = arc((0, .62), (60, .74), (64, .66), (96, .85), (112, .85))
    for b in range(N):
        rhythm(k, b, grow, dum="8.......7......." if b % 2 == 0 else "8.....5.7.......", ta="..6...5.....6..." if b % 4 != 3 else "..6...5...5.6.6.", ka=".2.2.2.23.32.232" if b >= 8 else "...2.2.....2..22", pa="......" + "." * 9 + ("5" if b % 2 else "."))
    fr = t.part("frame", "drums", 3, 2, level=-25, arena=-5, hall=None, low=30)
    for b in range(N): rhythm(fr, b, grow, low="8.....6.....5..." if b % 2 == 0 else "8.....6.....5.4.", war="6..............." if b % 4 == 0 else "." * 16)
    c_ = t.part("claps", "drums", 4, 3, level=-30, hall=-5, chamber=-6); tb = t.part("tambourine", "drums", 5, level=-34, hall=-7)
    for b in range(N): rhythm(c_, b, .7, clap="....6.......6..." if b % 2 == 0 or b < 8 else "....6.....4.6..."); b >= 8 and rhythm(tb, b, .7, tamb="4.354.354.354.35")
    cb, vc, vs = t.part("basses plucked", "basses pizz", 3, level=-23, pan=.2, hall=-8), t.part("cellos plucked", "cellos pizz", 3, level=-22.5, pan=.3, hall=-7), t.part("violas plucked", "violas pizz", 3, level=-25.5, pan=.1, hall=-7)
    for b, c in enumerate(H):
        ostinato(cb, b, c, "r' - - r - - r -", 34, grow, d=1.5); ostinato(vc, b, c, "r' - 1 2 - 1 2' 1" if b % 2 == 0 else "r' - 1 2 - 1 3' 2", 43, grow); ostinato(vs, b, c, "- 1 2 - 1 2 - 1" if b % 4 != 3 else "- 1 2 - 1 2 3 2", 57, lambda x: grow(x) * .8)
    a = t.part("violins plucked", "violins pizz", 3, level=-20.5, pan=-.35, hall=-5); z = t.part("zither", "tranh", 3, dict(takes=1, ring=.4), level=-24, pan=-.15, hall=-5, chamber=-8)
    for at, l, m, x in answers() + [n for n in C_ if n[0] < 108]: a(at, l, m, .8); z(at, l, m, .62)
    g = t.part("guitars", "guitar", 4, dict(takes=2, ring=.12), level=-25, pan=.45, hall=-9, chamber=-6, air=3, low=120)
    for b, c in enumerate(H):
        cs = halves(c)
        for i, (q, up) in enumerate(((1, 0), (1.5, 1), (2.5, 0), (3, 1)) if b % 2 else ((1, 0), (2.5, 0), (3, 1))): strum(g, b * 4 + q, tones(cs[int(q * len(cs) / 4)], 57, 4), .55 if up else .68, d=.34, spread=.018, up=bool(up))
    h = t.part("low strings", "cellos", 5, level=-27, pan=.35, hall=-4, air=2); pad([h, h], H[8:], [45, 50], arc((32, .25), (60, .5), (64, .35), (84, .6), (96, .4), (112, .66)), bar0=8, lo=41, hi=58); ho = t.part("horns", "horns", 2, level=-25, pan=-.3, hall=-1, air=2); sing(ho, UNDER, arc((64, .3), (84, .58), (96, .42)))
    sw = t.part("swells", "drums", 6, level=-32, hall=-5); [sw(b * 4, 1, 0, .6, s="swell") for b in (8, 16)]
    return t
def storm():
    t = Track("gold-storm", N, BAR, level=-17, ceiling=-2.5); d = t.part("war drums", "drums", 7, 3, level=-18, arena=-7, hall=None, low=28, eq=[(62, 5, 1), (350, -4, .8), (3000, 6, .7)], comp=(5, 2.5, 12)); hi = t.part("high drums", "drums", 8, 2, level=-24, arena=-8, hall=-10); k = t.part("darbukas", "drums", 9, 2, level=-26, arena=-9, hall=None, chamber=-8); tb = t.part("tambourine", "drums", 10, 2, level=-31, hall=-6)
    for b in range(N):
        last, two = b % 8 == 7 or b == 27, b % 2
        rhythm(d, b, 1, war=("9.....7.....8..." if not two else "9.....7...6.8...") if not last else "9.....8.9.8.9.99", stick="...5.....5.....5" if not last else "...5...6.5.6.67.")
        rhythm(hi, b, 1, mid="..4.4...5.4...45" if not last else "5.45464566567789", rim="....7.......7..." if not two else "....7.....5.7..."); rhythm(k, b, .9, dum="8.......7.......", ta="..6...6...5.6.5.", ka=".3.3.3.34.43.343"); rhythm(tb, b, .9, tamb="6.354.356.354.36")
    lo = t.part("trombones", "trombones", 4, level=-26, pan=.3, hall=-4, air=2); tu = t.part("tuba", "tuba", 4, level=-25.5, pan=.15, hall=-5); stab = t.part("low brass short", "trombones stac", 5, level=-23.5, pan=.3, hall=-5); tt = t.part("trumpets short", "trumpets stac", 5, level=-25.5, pan=.1, hall=-4)
    pad([lo, lo, lo], H, [50, 54, 57], .7, lo=45, hi=65, hold=4); basses(tu, H, .8, around=36, hold=4)
    for b, c in enumerate(H):      # three, three and two
        cs = halves(c)
        for q, x in ((0, .95), (1.5, .8), (3, .88)) if b % 2 == 0 else ((0, .95), (1.5, .8), (3, .85), (3.5, .75)): y = cs[int(q * len(cs) / 4)]; [stab(b * 4 + q, .4, m, x) for m in (root(y, 41), *tones(y, 50, 2))]; b >= 8 and not 16 <= b < 24 and [tt(b * 4 + q, .35, m, x * .85) for m in tones(y, 62, 2)]
    vn = t.part("violins high", "violins", 6, level=-18, pan=-.4, hall=-4); sing(vn, down(A1 + A2, -12), .9); sing(vn, B_, .96); sing(vn, down(C_, -12), arc((96, .9), (111, 1)))
    va = t.part("violas high", "violas", 6, level=-19, pan=.15, hall=-4); sing(va, [*A1, *A2, *down(B_), *C_], .9); ce = t.part("cellos high", "cellos", 6, level=-23, pan=.35, hall=-4, eq=[(240, -2, .8)], air=2); sing(ce, down([*A1, *A2]), .86); sing(ce, down(UNDER), .8); sing(ce, down(C_), .9)
    ho = t.part("horns", "horns", 5, level=-21.5, pan=-.25, hall=-3, air=3); sing(ho, second(A1, H, 3, 9), .8); sing(ho, A2, .88); sing(ho, UNDER, .86); sing(ho, C_, .94); tp = t.part("trumpets", "trumpets", 5, level=-21.5, pan=.05, hall=-3); sing(tp, B_, .84); sing(tp, C_, .92)
    sp = t.part("violins short", "violins spic", 6, level=-25.5, pan=-.35, hall=-8); vc = t.part("cellos short", "cellos spic", 6, level=-23.5, pan=.35, hall=-9); cb = t.part("basses short", "basses spic", 6, level=-26, pan=.25, hall=-9)
    for b, c in enumerate(H): ostinato(sp, b, c, "2' 1 2 3' 1 2 3' 2 2 1 2 3' 1 2 3' 2" if b % 2 == 0 else "2' 1 2 3' 1 2 4' 3 2 1 2 3' 1 2 3' 4", 57, .78); ostinato(vc, b, c, "r' - 1 r' - 1 r' 1 r - 1 r' - 1 r' 1", 43, .88); ostinato(cb, b, c, "r' - - r - - r -", 34, .85)
    a = t.part("flutes", "flute", 3, dict(takes=2), level=-27, pan=-.15, hall=-3); sing(a, answers(tr=12), .9)
    ch = t.part("voices", "choir", 1, "ah", 7, level=-27.5, hall=-1); pad([ch, ch, ch], H[16:], [58, 62, 67], .78, bar0=16, lo=55, hi=75, hold=8)
    m = t.part("metal", "drums", 11, level=-28, hall=-5); [m(b * 4, 1, 0, .8, s="clash") for b in (0, 8, 16, 20, 24)]; [m(b * 4, 1, 0, .9, s="swell") for b in (8, 16, 20, 28)]; m(64, 1, 0, .6, s="gong")
    return t
def tracks(): return [calm(), stir(), storm()]

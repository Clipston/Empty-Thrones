"""IRON, the forge hall. Firelight and sparks, soldiers, border posts, mills. G minor, a heavy three; every other pair of bars the hammers fall in twos across it (1 . 3 | . 2 .), and a dark Eb leans on D.
Five eights: the tune and its half close; the tune climbs to its cadence; a broad song of home in the strings; the forge, low down, working its way up; the tune again at its height over a falling bass, stopping on the dominant that the first bar answers.
calm: an army camp before dawn. A far horn, low strings that tread, a field drum, now and then an anvil. stir: short low strings galloping, the field drum close by, horn calls where the tune rests, war drums that come nearer. storm: a battle waltz. Horns and then everyone with the tune, violins racing, low brass hammering, anvil and giant drums."""
from functools import partial
import pen
from pen import *
from strips import *
BAR, N = 1.65, 40
pad, basses, ostinato, rhythm, second = (partial(f, beats=3) for f in (pen.pad, pen.basses, pen.ostinato, pen.rhythm, pen.second))
H = """Gm Gm Eb Bb Cm F Dm D5  Gm Gm F Bb Eb Cm Dm Gm  Eb Bb/D Cm Gm Eb/G F Dm/F Dsus4,D
Dm Dm Eb Dm Gm Eb Cm D  Gm Gm/F Eb Bb/D Cm F Dsus4 D""".split()
TUNE = bars("""G4:2 D4 | G4:1.5 A4:.5 Bb4 | Bb4:1.5 G4:.5 Eb4 | F4:3 | Eb4:1.5 F4:.5 G4 | A4:1.5 G4:.5 F4 | F4:2.5 Eb4:.5 | D4:3
G4:2 D4 | G4:1.5 A4:.5 Bb4 | C5:1.5 Bb4:.5 A4 | Bb4:2 F4 | G4:1.5 A4:.5 Bb4 | C5:1.5 D5:.5 Eb5 | D5:1.5 C5:.5 A4 | G4:3
Bb4:2 Eb5 | D5:1.5 C5:.5 Bb4 | C5:2 G4 | Bb4:3 | Bb4:2 Eb5 | F5:1.5 Eb5:.5 C5 | D5:2 A4 | A4:3
D4:1.5 Eb4:.5 F4 | D4:2 A3 | Eb4:1.5 F4:.5 G4 | F4:1.5 Eb4:.5 D4 | G4:1.5 A4:.5 Bb4 | Bb4:1.5 G4:.5 Eb4 | Eb5:1.5 D5:.5 C5 | D5:3
G5:2 D5 | G5:1.5 A5:.5 Bb5 | Bb5:1.5 G5:.5 Eb5 | F5:2 D5 | Eb5:1.5 F5:.5 G5 | A5:1.5 G5:.5 F5 | A5:1.5 G5:.5 D5 | F#5:3""", 3)
T = line(TUNE); A1, A2, B_, C_, D_ = ([n for n in T if 24 * i <= n[0] < 24 * i + 24] for i in range(5))
# under the song of home: its own line, mostly against it
UNDER = line(bars("G4:3 | F4:2 D4 | Eb4:2 F4 | G4:2 D4 | G4:2 Bb4 | A4:2 F4 | F4:2 D4 | G4:1.5 F#4:1.5", 3), 48)
# calls, where the tune holds its breath: (bar, notes)
CALLS = [(3, "_ D4:.5 F4:.5 Bb4"), (7, "_ A4:.5 A4:.5 D5"), (15, "_ D4:.5 G4:.5 Bb4"), (19, "_ G4:.5 A4:.5 Bb4"), (31, "_ A4:.5 D5:.5 D5"), (39, "_ A4:.5 A4:.5 D5")]
# and a slow line for the last eight, that holds while the tune moves and moves while it holds
OVER = line(bars("Bb4:2 G4 | Bb4:1.5 A4:.5 G4 | G4:3 | F4:2 Bb4 | G4:1.5 F4:.5 Eb4 | F4:2 A4 | G4:3 | A4:3", 3), 96)
def down(ns, by=12): return [(a, d, m - by, k) for a, d, m, k in ns]
def calls(tr=0): return [n for b, x in CALLS for n in line(x, b * 3, tr)]
def scale(put, at, lo, n, v0, v1, step=.25, notes=(7, 9, 10, 0, 2, 3, 5)):
    """a run up the scale, one note every `step` beats, growing"""
    for i, m in enumerate([m for m in range(lo, 100) if m % 12 in notes][:n]): put(at + i * step, step * .9, m, v0 + (v1 - v0) * i / n)
def calm():
    t = Track("iron-calm", N, BAR, 3, level=-20.5, ceiling=-4); s = strings(t, level=-27.5)
    wave = arc((0, .28), (20, .42), (24, .3), (42, .5), (48, .42), (66, .58), (72, .28), (92, .5), (96, .46), (112, .6), (120, .34)); pad([s["violas"], s["violas"]], H, [50, 55], wave, lo=48, hi=67); pad([s["violins"]], H[16:24], [67], arc((48, .2), (64, .4), (72, .25)), bar0=16, lo=60, hi=72); pad([s["cellos"]], H, [43], wave, lo=38, hi=51); basses(s["basses"], H, .42, around=35)
    tread = t.part("cellos tread", "cellos spic", 1, level=-28.5, pan=.3, hall=-4); low = t.part("basses plucked", "basses pizz", 1, level=-28.5, pan=.2, hall=-5)
    for b, c in enumerate(H): ostinato(tread, b, c, "r' - 1 1 1 -" if b % 2 == 0 else "r - 1' - 1 1", 43, .34); ostinato(low, b, c, "r - -" if b % 2 == 0 else "r - r", 34, .5, d=1.5)
    h = t.part("far horn", "horns", 3, dict(takes=1), level=-22, pan=-.25, hall=1, air=2, hum=14); sing(h, A1, .5); sing(h, down(D_), arc((96, .52), (112, .66), (120, .45)))
    vc = t.part("cellos singing", "cellos", 9, level=-20, pan=.28, hall=-4, eq=[(240, -2, .8)], air=2); sing(vc, down(A2), arc((24, .45), (42, .68), (48, .45))); sing(vc, second(down(D_), H), .42)
    v = t.part("first violins", "violins", 7, level=-18.5, pan=-.35, hall=-3); sing(v, B_, arc((48, .38), (66, .66), (72, .4)))
    w = t.part("bassoon", "bassoon", level=-23, pan=.12, hall=-3); sing(w, down(C_), .62); o = t.part("clarinet", "clarinet", level=-24, pan=-.1, hall=-2); sing(o, C_, .5)
    f = t.part("field drum", "drums", 1, level=-31, hall=0, pan=-.2, dry=-3)
    for b in range(N): rhythm(f, b, .5, field=("7.....4.3.4." if b % 2 == 0 else "6...4.5.....") if b % 8 != 7 else "7..343443456")
    a = t.part("anvil", "drums", 2, level=-35, hall=1, dry=-5, pan=.15, high=7000); [a(b * 3 + q, 1, 0, x, s="hammer") for b in (3, 11, 19, 27, 35) for q, x in ((0, .45), (2, .28))]
    g = t.part("heart", "drums", 1, 2, level=-31.5, arena=-4, hall=None, low=28); [g(b * 3 + q, 1, 0, x, s="great") for b in range(0, N, 2) for q, x in ((0, .36), (5, .2))]
    return t
def stir():
    t = Track("iron-stir", N, BAR, 3, level=-21, ceiling=-5); vs, vc = t.part("violas short", "violas spic", 2, level=-24.5, pan=.2, hall=-8), t.part("cellos short", "cellos spic", 3, level=-22, pan=.3, hall=-9); cb = t.part("basses short", "basses spic", 3, level=-24.5, pan=.2, hall=-10)
    for b, c in enumerate(H):
        v = arc((0, .54), (48, .62), (60, .58), (72, .52), (96, .72), (120, .62)); two = b % 2
        ostinato(vc, b, c, ("r' - 1 1 r - 1 1 2' - 1 1" if not two else "r - 1 1 2' - 1 1 r 1 2 1") if b >= 8 else ("r' 1 r 1 2' 1" if not two else "r 1 2' 1 r 1"), 43, v); ostinato(cb, b, c, "r' - - - r -" if not two else "- - r' - - r", 34, v)
        if b >= 8: ostinato(vs, b, c, "1' - 2 1 2 - 1 2 3' - 2 1" if not two else "1 - 2 1 3' - 2 1 2 - 1 2", 55, lambda x: v(x) * .85)
    f = t.part("field drum", "drums", 2, 2, level=-25, hall=-8, chamber=-10, pan=-.15)
    for b in range(N): rhythm(f, b, arc((0, .62), (72, .7), (96, .9), (120, .8)), field=("8..4.45.4.44" if b % 2 == 0 else "6..47.4.5.33") if b % 8 != 7 else "7.3433544567", snare="7..........." if b % 4 == 0 and b >= 16 else "." * 12)
    w = t.part("war drums", "drums", 3, 2, level=-22, arena=-6, hall=None, low=30)
    for b in range(N): rhythm(w, b, arc((0, .64), (72, .7), (96, .9), (120, .8)), war=("8.......5..." if b < 16 else "8..3....6..3") if b % 2 == 0 else "....7.......", low="......3...3." if b % 2 == 0 else ("3.......5..." if b % 8 != 7 else "..3.5.5.6676"))
    h = t.part("horns calling", "horns", 2, level=-23.5, pan=-.3, hall=-1, air=3); sing(h, [n for n in calls() if n[0] < 100], .68, legato=False); sing(h, OVER, arc((96, .55), (112, .72), (120, .55))); sing(h, UNDER, arc((48, .35), (66, .6), (72, .45)))
    lb = t.part("low brass", "trombones", 2, level=-25.5, pan=.3, hall=-2, air=2); pad([lb, lb], H[24:], [50, 57], arc((72, .2), (94, .6), (96, .5), (112, .66), (120, .45)), bar0=24, lo=45, hi=62)
    tr = t.part("violins trembling", "violins trem", 2, level=-29, pan=-.35, hall=-4); pad([tr, tr], H[24:], [65, 69], arc((72, .2), (96, .6), (120, .5)), bar0=24, lo=62, hi=79)
    a = t.part("anvil", "drums", 5, level=-32, hall=-3, pan=.1); [a(b * 3 + q, 1, 0, .6, s="hammer") for b in (*range(24, 32, 2), 34, 38) for q in (2, 4)]; sw = t.part("swells", "drums", 4, level=-31, hall=-5); [sw(b * 3, 1, 0, .6, s="swell") for b in (16, 32)]
    return t
def storm():
    t = Track("iron-storm", N, BAR, 3, level=-17, ceiling=-2.5); d = t.part("war drums", "drums", 7, 3, level=-18, arena=-7, hall=None, low=28, eq=[(62, 5, 1), (350, -4, .8), (3000, 6, .7)], comp=(5, 2.5, 12)); hi = t.part("high drums", "drums", 8, 2, level=-24.5, arena=-7, hall=-10)
    for b in range(N):
        last, two = b % 8 == 7, b % 2
        rhythm(d, b, 1, war=("9.....5.8..5" if not two else "..5.9.....6.") if not last else "9..7.79.9.99", stick=("..4...5..4.." if not two else "6.....4..5..") if not last else ".4.5.5.6.77.")
        rhythm(hi, b, 1, mid=("5.3445.4.344" if not two else "4.446.4.5.44") if not last else "546456567789", snare=("7..4.35.4.34" if not two else "5..47.4.5.34") if not last else "734454567789")
    tp_ = t.part("timpani", "timpani", 1, dict(takes=1), level=-25, arena=-7, hall=None, pan=.05)
    for b, c in enumerate(H): ostinato(tp_, b, c, "r' - r" if b % 2 == 0 else "- r' -", 45, .8, d=.9)
    an = t.part("anvil", "drums", 11, level=-29, hall=-4, pan=.1)
    for b in range(N):
        if b % 2 == 0: [an((b * 3 + q), 1, 0, x, s="anvil") for q, x in ((0, .85), (2, .6), (4, .75))] if 24 <= b < 32 else an(b * 3 + 2, 1, 0, .65, s="anvil"); b % 4 == 0 and an(b * 3 + 4, 1, 0, .6, s="hammer")
    lo = t.part("trombones", "trombones", 4, level=-23, pan=.3, hall=-4, air=2); tu = t.part("tuba", "tuba", 4, level=-25, pan=.15, hall=-5); stab = t.part("low brass short", "trombones stac", 5, level=-22.5, pan=.3, hall=-5); ts = t.part("tuba short", "tuba stac", 5, level=-26, pan=.15, hall=-6)
    pad([lo, lo, lo], H[:24], [50, 55, 58], .72, lo=45, hi=65, hold=3); sing(lo, down(C_), .9); pad([lo, lo, lo], H[32:], [50, 55, 58], .85, bar0=32, lo=45, hi=65, hold=3); basses(tu, H, .8, around=36, hold=3)
    for b, c in enumerate(H):      # hammers in twos across the three
        for at, n in (((0, 3), (2, 3)) if b % 2 == 0 else ((1, 3), (2.5, 1))): x = halves(c); x = x[min(len(x) - 1, int(at * len(x) / 3))]; [stab(b * 3 + at, .4, m, .9 if at < 2.5 else .7) for m in [root(x, 43), *tones(x, 50, 2)][:n]]; ts(b * 3 + at, .4, root(x, 36), .85)
    ho = t.part("horns", "horns", 5, level=-17.5, pan=-.25, hall=-3, air=3); sing(ho, [*A1, *A2], .92); sing(ho, UNDER, .82); sing(ho, [n for n in C_ if n[0] >= 84], .92); sing(ho, down(D_), .97)
    tp = t.part("trumpets", "trumpets", 5, level=-21, pan=.05, hall=-3); sing(tp, [n for n in A2 if n[0] >= 30], .8); sing(tp, down(D_), .92); ta = t.part("trumpets calling", "trumpets stac", 5, level=-26, pan=.1, hall=-3)
    for b, x in CALLS[:5]:
        for at, l, m, k in line(x, b * 3): [ta(at + q, .22, m, .85) for q in ((0, .25) if l < 1 else (0,))]
    vn = t.part("violins high", "violins", 6, level=-19, pan=-.4, hall=-4); sing(vn, down(A2, -12), .86); sing(vn, B_, .94); sing(vn, D_, .98)
    va = t.part("violas high", "violas", 6, level=-23, pan=.2, hall=-4); sing(va, second(A2, H), .8); sing(va, down(B_), .9); sing(va, second(D_, H), .9); ce = t.part("cellos high", "cellos", 6, level=-23, pan=.35, hall=-4, eq=[(240, -2, .8)], air=2); sing(ce, [*down(A1), *down(C_)], .88); sing(ce, down(UNDER, 0), .8); sing(ce, down(D_, 24), .9)
    sp = t.part("violins racing", "violins spic", 6, level=-23.5, pan=-.35, hall=-8); vs = t.part("violas short", "violas spic", 6, level=-26, pan=.15, hall=-8); vc = t.part("cellos short", "cellos spic", 6, level=-23.5, pan=.35, hall=-9)
    for b, c in enumerate(H):
        if b in (15, 23, 31, 39): scale(sp, b * 3, {15: 67, 23: 62, 31: 69, 39: 62}[b], 12, .7, .98, notes=(7, 9, 10, 0, 2, 3, 6 if b > 16 else 5))
        else: ostinato(sp, b, c, "3' 2 1 2 3 2 4' 3 2 3 2 1" if b % 2 == 0 else "3 2 1 2 4' 3 2 3 3' 2 3 4", 62 if b < 24 or b > 31 else 57 + b - 24, .8)
        ostinato(vs, b, c, "2' 1 2 1 2 1 2' 1 2 1 2 1" if b % 2 == 0 else "2 1 2 1 2' 1 2 1 2' 1 2 1", 52, .78); ostinato(vc, b, c, "r' - 1 1 r - 1 1 r' - 1 1" if b % 2 == 0 else "r - 1 1 r' - 1 1 r 1 2 1", 43, .88)
    ch = t.part("men's voices", "choir", 1, "oh", 9, level=-27, hall=-1); pad([ch, ch, ch], H[16:], [55, 58, 63], arc((48, .55), (72, .6), (96, .85), (120, .8)), bar0=16, lo=50, hi=69, hold=6)
    m = t.part("metal", "drums", 9, level=-28, hall=-5); [m(b * 3, 1, 0, .8, s="clash") for b in (0, 8, 16, 32, 36)]; [m(b * 3, 1, 0, .9, s="swell") for b in (8, 16, 32, 40)]; m(0, 1, 0, .6, s="gong"); m(96, 1, 0, .7, s="gong")
    return t
def tracks(): return [calm(), stir(), storm()]

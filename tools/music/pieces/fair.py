"""FAIR, midsummer on Goose Common. Evening, a bonfire, sixty-two villages and somebody's goose. G major, the key the Long Walk was always opening into, with an F natural that lets the evening in; a dance in six, two steps to the bar.
Two eights of a tune small enough to be sung by children (one octave, E to E, nearly all of it steps); two eights of a dance that leaps; sixteen bars that stand still and look back at the road, over chords that fall away from home and a C minor that nobody mentions; and the small tune again, and this time everyone knows it.
calm: a guitar, a wooden flute, a frame drum, a fiddle; the children at the end. stir: hands and feet, guitars that strum, plucked strings, horns under the dance. storm: the whole common on its feet: the tune in strings and brass, a field of drums, everybody singing. Never a joke: this is what the walking was for."""
from functools import partial
import pen
from pen import *
from strips import *
BAR, N = 1.3, 56
pad, basses, ostinato, rhythm, second = (partial(f, beats=6) for f in (pen.pad, pen.basses, pen.ostinato, pen.rhythm, pen.second))
H = """G Em C D G/B Em Am,D G  G Em C Am G/B Em C,D G  G F C G G/B Em Am7,D G  G F C Em Am Em Am7 D
Em C G/B D C G/B Am7 D  Em C G/B F C Cm6/Eb G/D Dsus4,D  G Em C D G/B Em Am,D G""".split()
CHILD = """B4:2 C5 D5:2 B4 | A4:2 G4 E4:3 | G4:2 A4 C5:2 B4 | A4:5 _ | B4:2 C5 D5:2 E5 | D5:2 B4 G4:3 | C5:2 B4 A4:2 F#4 | G4:5 _
"""
TUNE = bars(CHILD + """B4:2 C5 D5:2 B4 | A4:2 G4 E4:3 | G4:2 A4 C5:2 D5 | E5:5 _ | D5:2 E5 D5:2 B4 | B4:2 A4 G4:3 | E4:2 G4 A4:2 F#4 | G4:5 _
D5 B4 D5 G5:2 D5 | F5 E5 D5 C5:3 | E5 C5 E5 G5:2 E5 | D5:5 _ | D5 B4 D5 G5:2 A5 | B5:2 G5 E5:3 | E5 G5 E5 D5 C5 A4 | G4:5 _
D5 B4 D5 G5:2 D5 | F5 E5 D5 C5:3 | E5 C5 E5 G5:2 A5 | B5:5 _ | C6:2 B5 A5:2 E5 | G5:2 B5 E5:3 | E5:2 G5 C6:2 A5 | F#5:5 _
B4:3 E5:3 | E5:2 D5 C5:3 | D5:3 G5:3 | F#5:2 E5 D5:3 | E5:3 G5:3 | D5:4 B4:2 | C5:2 D5 E5:2 G5 | A5:5 _
B4:3 E5:3 | E5:2 F#5 G5:3 | B5:3 A5:2 G5 | A5:3 F5:3 | E5:3 G5:3 | G5:2 F5 Eb5:3 | D5:2 E5 G5:3 | A4:2 B4 D5:2 _
""" + CHILD, 6)
T = line(TUNE); A1, A2, B1, B2, C1, C2, D_ = ([n for n in T if 48 * i <= n[0] < 48 * i + 48] for i in range(7))
# lines of their own: under the dance, and under the look back
UNDER = line(bars("""G4:3 B4:3 | A4:3 F4:3 | G4:3 E4:3 | G4:3 B4:3 | D4:3 G4:3 | G4:3 B4:3 | C5:3 A4:3 | B4:5 _
G4:3 B4:3 | A4:3 F4:3 | G4:3 C5:3 | B4:3 G4:3 | A4:3 C5:3 | B4:3 G4:3 | C5:3 E5:3 | D5:5 _""", 6), 96)
LOW = line(bars("""G3:3 B3:3 | G3:3 E3:3 | B3:3 D4:3 | A3:3 F#3:3 | C4:3 E4:3 | D4:3 G3:3 | E4:3 C4:3 | D4:5 _
G3:3 B3:3 | C4:3 E4:3 | D4:3 B3:3 | C4:3 A3:3 | G3:3 C4:3 | C4:3 A3:3 | B3:3 D4:3 | C4:3 F#3:2 _""", 6), 192)
HIGH = line(bars("D5:3 G5:3 | E5:3 B4:3 | C5:3 E5:3 | F#5:3 D5:3 | G5:3 B5:3 | G5:3 E5:3 | E5:3 F#5:3 | G5:5 _", 6), 288)      # over the tune, when it comes back
ANSWERS = {3: "_:3 F#4 A4 D5", 7: "_:3 D5 B4 G4", 11: "_:3 C5 A4 E4", 15: "_:3 G4 A4 B4", 19: "_:3 G5 D5 B4", 23: "_:3 B4 D5 G5", 27: "_:3 E5 G5 B5", 31: "_:3 D5 A4 F#4", 51: "_:3 F#5 D5 A4", 55: "_:3 B4 A4 G4"}
def by(ns, k): return [(a, d, m + k, x) for a, d, m, x in ns]
def answers(tr=0, only=None): return [n for b, x in ANSWERS.items() if only is None or b in only for n in line(x, b * 6, tr)]
def lilt(ns, every=12): return [(a, l, m, {**k, **({"orn": 2 if m % 12 in (9, 2, 4) else 1} if l in (2, 3) and a % every == 0 else {})}) for a, l, m, k in ns]      # a quick touch of the note above, as a fiddler does
def damped(put):
    """a guitarist's left hand: a string rings into the next chord only if it belongs there"""
    V = spread(H, 6)
    def q(at, d, m, v, **k):
        to = at + d
        for a, l, c in V:
            if at + .01 < a < to and m % 12 not in pcs(c): to = a; break
        put(at, max(.3, to - at), m, v, **k)
    return q
def calm():
    t = Track("fair-calm", N, BAR, 6, level=-20.5, ceiling=-4); s = strings(t, level=-27); wave = arc((0, .22), (48, .3), (96, .34), (180, .5), (192, .4), (234, .62), (244, .46), (276, .7), (288, .46), (320, .6), (336, .26))
    pad([s["violas"], s["violas"]], H[8:], [55, 59], wave, bar0=8, lo=50, hi=67, hold=12); pad([s["cellos"]], H[8:], [47], wave, bar0=8, lo=41, hi=55, hold=12); basses(s["basses"], H[4:], lambda b: wave(b) + .08, bar0=4, around=38, hold=12); pad([s["violins"]], H[32:48], [64], lambda b: wave(b) * .8, bar0=32, lo=59, hi=71, hold=12)
    g = damped(t.part("guitar", "guitar", 1, dict(takes=1, ring=.3), level=-22, pan=.28, hall=-9, chamber=-7, low=70, eq=[(200, -2, .8), (3200, 2, .8)], air=3, hum=8, vhum=.08))
    for b, c in enumerate(H):
        cs = halves(c); v = .5 + .1 * wave(b * 6); slow = 32 <= b < 48
        for i, x in enumerate(("r 2 3 4 3 2" if slow else "r 1 2 3 2 1" if b % 2 == 0 else "r 2 1 r 3 2").split()):
            w = cs[i * len(cs) // 6]; g(b * 6 + i, 4 if i == 0 else 2.5, root(w, 43) if x == "r" else tones(w, 54, 7)[int(x)], v * (1.15 if i == 0 else .96 if i == 3 else .78))
        if b in (0, 16, 24, 48): strum(g, b * 6, tones(c, 50, 5), v * .8, 4, spread=.1)
    f = t.part("flute", "flute", 1, level=-20.5, pan=-.12, hall=-4, hum=11, eq=[(2600, -1.5, .8)]); sing(f, lilt(A1, 24), arc((0, .5), (36, .66), (48, .5))); sing(f, B1, arc((96, .6), (132, .76), (144, .62))); sing(f, second(B2, H, 3, 9), .5); sing(f, D_, arc((288, .5), (322, .68), (336, .46)))
    r = t.part("recorder", "recorder alto", 1, level=-25, pan=.25, hall=-4, chamber=-10, hum=12, high=7000); sing(r, A2, arc((48, .5), (84, .7), (96, .5))); sing(r, answers(12, (3, 7, 51)), .4)
    c = t.part("clarinet", "clarinet", level=-22.5, pan=.12, hall=-4); sing(c, A2, arc((48, .46), (84, .62), (96, .46))); sing(c, [n for n in by(UNDER, -12) if n[0] < 144 and n[2] >= 50], .42)
    v = t.part("fiddle", "violin", 7, level=-20, pan=-.28, hall=-5, chamber=-10, eq=[(2600, -2, .8)], hum=10); sing(v, lilt(B2), arc((144, .56), (176, .78), (192, .56))); sing(v, answers(0, (11, 15, 19, 23)), .5); sing(v, HIGH, arc((288, .3), (322, .5), (336, .28)))
    d = t.part("duduk", "duduk", 3, level=-20.5, pan=.05, hall=-4, hum=16); sing(d, lilt(by(C1, -12)), arc((192, .5), (232, .72), (240, .5)))      # the road, remembered
    vn = t.part("violins singing", "violins", 6, level=-19, pan=-.35, hall=-3.5, eq=[(2600, -1, .8)], air=3); sing(vn, C2, arc((240, .42), (262, .68), (276, .74), (288, .4))); ce = t.part("cellos singing", "cellos", 5, level=-23, pan=.34, hall=-4, eq=[(240, -1.5, .8)], air=2); sing(ce, LOW, arc((192, .4), (232, .56), (240, .46), (276, .7), (288, .4)))
    ch = t.part("children", "choir", 2, "ah", 7, level=-24.5, pan=-.05, hall=0, dry=-2); sing(ch, D_, arc((288, .55), (322, .8), (336, .55)), legato=False); fa = t.part("voices far off", "choir", 3, "oo", 8, level=-30, hall=1); pad([fa, fa], H[40:], [59, 62], arc((240, .3), (276, .66), (288, .4), (336, .3)), bar0=40, lo=54, hi=69, hold=12)
    k = t.part("frame drum", "drums", 1, level=-27, arena=-8, hall=None, chamber=-8, low=32); z = t.part("fingers", "drums", 2, level=-37.5, chamber=-6, hall=-8, high=10000)
    for b in range(N):
        q = .5 if b < 32 else .36 if b < 48 else .52; rhythm(k, b, q, frame_low="8.....6...4." if b % 2 == 0 else "7...3.6.....", slap=("....4......." if b % 2 else "........4...") if not 32 <= b < 48 else "." * 12)
        if b >= 8 and not 32 <= b < 40: rhythm(z, b, q, tek="..3.4...3.4." if b % 2 else "..3.4.....3.", shaker="2.1.2.3.1.2." if b >= 16 else "." * 12)
    fi = t.part("finger cymbal", "drums", 3, level=-41, hall=-2); [fi(b * 6, 1, 0, .4, s="finger") for b in (0, 16, 32, 40, 48)]
    return t
def stir():
    t = Track("fair-stir", N, BAR, 6, level=-21, ceiling=-5); up = arc((0, .62), (90, .74), (96, .72), (190, .88), (196, .56), (240, .66), (284, .9), (288, .8), (336, .86)); still = lambda b: 32 <= b < 48
    fr = t.part("frame drums", "drums", 2, 2, level=-22.5, arena=-6, hall=None, chamber=-10, low=30); hd = t.part("hands", "drums", 3, 2, level=-25, arena=-9, hall=None, chamber=-8, eq=[(3200, 5, .7)], air=3); ft = t.part("feet", "drums", 4, 2, level=-26, arena=-5, hall=None, low=28); cl = t.part("claps", "drums", 5, 3, level=-29.5, hall=-6, chamber=-6); tb = t.part("tambourine", "drums", 6, level=-34, hall=-7)
    for b in range(N):
        two = b % 2; last = b % 8 == 7; rhythm(fr, b, up, frame_low=("8.....6...5." if not two else "8...4.6.....") if not last else "8...5.6.5.66", low="8..........." if not two else "......5.....")
        if not still(b): rhythm(hd, b, up, hand="..4.5.3.4.5." if not two else "3.4.5...4.55", slap="......6....." if not two else "......6...4.", tek="..3.4...3.4.")
        else: rhythm(hd, b, up, tek="..3.4...3.4." if two else "..3.......3.")
        rhythm(ft, b, up, great="7..........." if not two else "......4.....", **({"war": "6..........."} if b % 8 == 0 else {}))
        if 16 <= b < 32 or b >= 48: rhythm(cl, b, .7, clap="......7....." if not last else "......7...6."); rhythm(tb, b, .7, tamb="4.3.5.4.3.5.")
    g = t.part("guitars", "guitar", 4, dict(takes=2, ring=.12), level=-23.5, pan=.42, hall=-9, chamber=-6, air=4, low=120, eq=[(3000, 5, .7)])
    for b, c in enumerate(H):
        cs = halves(c)
        for q, v, u in (((0, .62, 0), (2, .5, 1), (3, .7, 0), (5, .5, 1)) if b % 2 == 0 else ((0, .62, 0), (2, .5, 1), (3, .7, 0), (4, .44, 0), (5, .52, 1))) if not still(b) else ((0, .5, 0), (3, .46, 0)): strum(g, b * 6 + q, tones(cs[int(q * len(cs) / 6)], 55, 4), v, d=.85 if not still(b) else 2.6, spread=.06, up=bool(u))
    cb, vc, vs = t.part("basses plucked", "basses pizz", 3, level=-23, pan=.2, hall=-8), t.part("cellos plucked", "cellos pizz", 3, level=-22.5, pan=.3, hall=-7), t.part("violas short", "violas spic", 3, level=-25.5, pan=.12, hall=-7)
    for b, c in enumerate(H):
        ostinato(cb, b, c, "r' - - r - -" if b % 2 == 0 else "r' - r r - -", 34, up, d=1.6); ostinato(vc, b, c, "r' - 1 2 - 1" if b % 2 == 0 else "r' 1 2 3' 2 1", 43, lambda x: up(x) * .92)
        if b >= 8: ostinato(vs, b, c, "0' - 1 1 2 1 0' - 1 1 2 1" if not still(b) else "0' 1 2 1 2 1 0 1 2 1 2 1", 55, lambda x: up(x) * .78)
    a = t.part("violins plucked", "violins pizz", 3, level=-21, pan=-.35, hall=-5, eq=[(2800, 4, .8)], air=3); sing(a, answers(), .8, legato=False); sing(a, [*A2, *D_], .72, legato=False)
    ho = t.part("horns", "horns", 2, level=-24.5, pan=-.3, hall=-1, air=2); sing(ho, UNDER, arc((96, .36), (176, .62), (192, .46))); sing(ho, LOW, arc((192, .36), (232, .5), (240, .42), (276, .68), (288, .5))); sing(ho, second(D_, H), arc((288, .5), (322, .66), (336, .5)))
    tr = t.part("violins trembling", "violins trem", 2, level=-28.5, pan=-.35, hall=-4); pad([tr, tr], H[32:48], [67, 71], arc((192, .25), (236, .55), (240, .4), (284, .76)), bar0=32, lo=62, hi=79, hold=6); lo = t.part("low strings", "cellos", 5, level=-26.5, pan=.35, hall=-4, air=2); pad([lo, lo], H[16:], [43, 50], arc((96, .3), (186, .56), (192, .36), (284, .7), (336, .6)), bar0=16, lo=41, hi=58, hold=6)
    sw = t.part("swells", "drums", 7, level=-32, hall=-5); [sw(b * 6, 1, 0, .6, s="swell") for b in (16, 32, 40)]; sw(288, 1, 0, .7, s="swell long")
    return t
def storm():
    t = Track("fair-storm", N, BAR, 6, level=-17, ceiling=-2.5); d = t.part("war drums", "drums", 7, 3, level=-18, arena=-7, hall=None, low=28, eq=[(62, 5, 1), (350, -4, .8), (3000, 6, .7)], comp=(5, 2.5, 12)); hi = t.part("high drums", "drums", 8, 2, level=-24, arena=-8, hall=-10); fe = t.part("frame drums", "drums", 9, 3, level=-25, arena=-8, hall=None, chamber=-8); tb = t.part("tambourine", "drums", 10, 2, level=-32, hall=-6); cl = t.part("claps", "drums", 11, 3, level=-31, hall=-5)
    for b in range(N):
        two, last, slow = b % 2, b % 8 == 7, 32 <= b < 48
        rhythm(d, b, 1 if not slow else .9, war=("9.....8....." if not two else "9...6.8...7.") if not last else "9...8.9.8.99", great="9..........." if not two or last else "." * 12, stick=("....5.....5." if not two else "..5...5...5.") if not last else "..6.6...6.77")
        rhythm(hi, b, 1, mid=("..4.5...4.5." if not two else "4.4.5.4.4.55") if not last else "545566567789", rim="......7....." if not last else "......7...7.", field="5.3.433.3.43" if not slow else "3.3.3.3.3.33"); rhythm(fe, b, 1, frame="8.3.5.7.3.5." if not two else "8.4.5.7.4.54", slap="....5.....5.")
        rhythm(tb, b, .9, tamb="5.3.6.5.3.6."); slow or rhythm(cl, b, .85, clap="......7....." if not two else "......7...5.")
    loud = arc((0, .8), (90, .88), (96, .88), (190, .96), (194, .8), (238, .92), (242, .86), (284, 1), (288, .96), (324, 1), (336, .88))
    lo, tu, st = t.part("trombones", "trombones", 4, level=-24, pan=.3, hall=-4, air=2), t.part("tuba", "tuba", 4, level=-25, pan=.15, hall=-5), t.part("low brass short", "trombones stac", 5, level=-24.5, pan=.3, hall=-5); pad([lo, lo, lo], H, [50, 55, 59], lambda b: loud(b) * .86, lo=45, hi=65, hold=6, hump=.5); basses(tu, H, .82, around=38, hold=6)
    for b, c in enumerate(H): ostinato(st, b, c, ("r' - - r' - r" if b % 2 == 0 else "r' - r r' - -") if b % 8 != 7 else "r' - r' - r' -", 43, .84)
    ho = t.part("horns", "horns", 5, level=-19, pan=-.25, hall=-3, air=3); sing(ho, [*A1, *A2, *UNDER, *by(C1, -12), *by(C2, -12), *D_], loud); tp = t.part("trumpets", "trumpets", 5, level=-22, pan=.05, hall=-3); sing(tp, second(A2, H, 3, 9, 1), .78); sing(tp, B2, .84); sing(tp, C2, arc((240, .74), (280, .98), (288, .86))); sing(tp, HIGH, .92)
    vn = t.part("violins high", "violins", 6, level=-18.5, pan=-.4, hall=-4); sing(vn, [*by(A1, 12), *by(A2, 12), *B1, *B2, *C1, *C2, *by(D_, 12)], loud); va = t.part("violas high", "violas", 6, level=-20.5, pan=.15, hall=-4); sing(va, [*A1, *A2, *by(B1, -12), *B2, *by(C1, -12), *C2, *D_], lambda b: loud(b) * .96); ce = t.part("cellos high", "cellos", 6, level=-22.5, pan=.35, hall=-4, eq=[(240, -2, .8)], air=2); sing(ce, [*by(A1, -12), *by(A2, -12), *by(UNDER, -12), *LOW, *by(D_, -12)], .88)
    fl = t.part("flutes", "flute", 3, dict(takes=2), level=-25, pan=-.15, hall=-3); sing(fl, [*answers(12, (3, 7, 11, 15)), *B1, *second(B2, H, 3, 8, 1)], .9); sing(fl, answers(12, (51, 55)), .9)
    ch = t.part("everybody", "choir", 1, "ah", 9, level=-24.5, hall=-1); pad([ch, ch, ch], H[:32], [59, 62, 67], arc((0, .62), (96, .74), (190, .9)), lo=55, hi=75, hold=6); pad([ch, ch, ch], H[32:48], [59, 64, 67], arc((192, .74), (284, 1)), bar0=32, lo=55, hi=77, hold=6); sing(ch, D_, 1, legato=False); sing(ch, second(D_, H), .9, legato=False); sing(ch, by(D_, -12), .9, legato=False)
    sp, vs, vc = t.part("violins short", "violins spic", 6, level=-25, pan=-.35, hall=-8), t.part("violas short", "violas spic", 6, level=-26, pan=.12, hall=-8), t.part("cellos short", "cellos spic", 6, level=-23, pan=.35, hall=-9); cb = t.part("basses short", "basses spic", 6, level=-25.5, pan=.25, hall=-9)
    for b, c in enumerate(H):
        ostinato(sp, b, c, ("0' 1 2 1 2 3 2' 3 4 3 2 1" if b % 2 == 0 else "4' 3 2 3 2 1 2' 1 0 1 2 3") if b % 8 != 7 else "0' 1 2 3 4 5 6' 5 4 3 2 1", 62, .8); ostinato(vs, b, c, "2' - 1 2 1 2" if b % 2 == 0 else "2' 1 2 3' 2 1", 55, .8)
        ostinato(vc, b, c, "r' r 1 r 2 1 r' r 1 r 2 1" if b % 2 == 0 else "r' r 1 r 2 1 r' 1 2 3 2 1", 43, .88); ostinato(cb, b, c, "r' - r r - r" if b % 2 == 0 else "r' - - r - r", 34, .86)
    g = t.part("guitars", "guitar", 6, dict(takes=2, ring=.1), level=-27, pan=.45, hall=-9, chamber=-7, air=4, low=150)
    for b, c in enumerate(H):
        cs = halves(c)
        for q, v, u in ((0, .8, 0), (2, .66, 1), (3, .86, 0), (5, .68, 1)): strum(g, b * 6 + q, tones(cs[int(q * len(cs) / 6)], 55, 4), v, d=.8, spread=.05, up=bool(u))
    m = t.part("metal", "drums", 12, level=-28, hall=-5); [m(b * 6, 1, 0, .8, s="clash") for b in (0, 8, 16, 24, 32, 40, 48, 52)]; [m(b * 6, 1, 0, .9, s="swell") for b in (16, 24, 32, 40, 56)]; m(288, 1, 0, .9, s="swell long"); m(288, 1, 0, .7, s="gong")
    return t
def tracks(): return [calm(), stir(), storm()]

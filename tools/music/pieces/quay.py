"""THE QUAY. The harbour at dusk, three hundred people in a line for one throne. E dorian (an E minor whose sixth is bright: salt, not sugar), a slow six that rocks.
The tune is a queue: half a bar of waiting, three small steps, and then it stands. While it stands the next one takes three steps, close behind; and so on down the line.
calm: an oboe over a drone, then a low flute, a clarinet close behind whoever leads, plucked strings that rock like moored boats, a bell a long way off, the water. stir: the line pushes: a frame drum's six, short low strings. storm: nobody waits any more; the same rocking drives, horns and trumpets treading on each other's heels, and every fourth bar the six is beaten as three.
Two eights of the queue, an eight of open water (the bass goes C B A, over and back), an eight to the end of the line, where the ships are: two great horns, one on E and one on D."""
from functools import partial
import pen
from pen import *
from strips import *
BAR, N, Q = 2.2, 32, 6      # a beat here is an eighth
pad, basses, ostinato, rhythm = (partial(f, beats=Q) for f in (pen.pad, pen.basses, pen.ostinato, pen.rhythm))
H = "Em Em D/E A/E Em G A Bm Em Em/G D/F# A G/B D/A A7,Bm Em C G/B D/A Bm/D C G/B A7 Bsus4,Bm Em Em/D G A G D/F# Em D".split()
LEAD = bars("""_:3 E4 F#4 G4 | B4:5 _ | _:3 A4 G4 F#4 | E4:5 _ | _:3 E4 F#4 G4 | B4:2 C#5 D5:3 | C#5:2 B4 A4:2 G4 | F#4:5 _
_:3 E4 F#4 G4 | B4:5 _ | _:3 A4 B4 D5 | E5:5 _ | D5:2 B4 G4:2 B4 | A4:2 F#4 D4:2 F#4 | G4:2 A4 F#4:2 D4 | E4:5 _
E5:5 D5 | D5:3 G4:3 | A4:3 D5:2 E5 | F#5:5 _ | G5:5 F#5 | D5:3 G5:3 | A5:3 G5:2 E5 | F#5:5 _
_:3 E4 F#4 G4 | B4:5 _ | _:3 B4 C#5 D5 | E5:5 _ | G5:2 F#5 D5:2 B4 | A4:2 F#4 D4:3 | E4:5 _ | _:6""", 6)
NEXT = bars("""_:6 | _:3 B3 D4 E4 | D4:5 _ | _:3 A3 B3 C#4 | E4:3 _:3 | G3:3 B3:3 | E4:3 C#4:3 | D4:3 B3 C#4 D4
E4:3 _:3 | _:3 G4 F#4 E4 | F#4:5 _ | _:3 A4 B4 C#5 | B4:3 D4:3 | F#4:3 A3:3 | C#4:3 B3:3 | B3:3 E4 F#4 G4
C5:3 G4:3 | B4:5 _ | F#4:3 A4:3 | B4:2 C#5 D5:3 | E5:3 C5:3 | G4:3 B4:3 | E5:3 C#5:3 | E5:3 D5:3
B4:3 _:3 | _:3 E4 F#4 G4 | G4:5 _ | _:3 A4 B4 C#5 | B4:3 D4:3 | F#4:3 A3:3 | B3:3 _:3 | _:6""", 6)      # whoever is next in the line: moves when the one in front stands
T, X = line(LEAD), line(NEXT)
def cut(ns, a, b): return [n for n in ns if a * Q <= n[0] < b * Q]
def by(ns, k): return [(a, d, m + k, x) for a, d, m, x in ns]
def within(put):
    """a plucked string is stopped where its chord ends"""
    def q(at, d, m, v, **k): l = Q / len(halves(H[int(at // Q)])); put(at, min(d, (at // l + 1) * l - at), m, v, **k)
    return q
def ships(lo, hi, v=.6):
    """one on E, and another answers on D; each leans into its note and lets it go across the water"""
    for put, at, d, ms in ((hi, 30 * Q, 6, (52, 59)), (lo, 31 * Q, 5, (38, 45))): [put(at, d, m, v, v1=v * .8, hump=.7) for m in ms]
def calm():
    t = Track("quay-calm", N, BAR, Q, level=-20.5, ceiling=-4); s = strings(t, level=-28.5); wave = arc((0, .28), (36, .42), (48, .32), (84, .46), (96, .42), (132, .68), (144, .42), (168, .52), (192, .28))
    for a, n in ((0, 8), (24, 6)): [s["cellos"](a * Q + i * 24, min(24, (n - i * 4) * Q), m, wave(a * Q + i * 24), v1=wave(a * Q + i * 24 + 20), slur=i > 0) for i in range((n + 3) // 4) for m in (52, 59)]      # the drone
    pad([s["cellos"], s["cellos"]], H[8:24], [52, 59], wave, bar0=8, lo=45, hi=62); pad([s["violas"], s["violas"]], H[8:], [59, 64], lambda b: wave(b) * .95, bar0=8, lo=54, hi=69); basses(s["basses"], H, .46, around=38, hold=12); pad([s["violins"]], H[16:24], [67], lambda b: wave(b) * .8, bar0=16, lo=62, hi=72)
    o = t.part("oboe", "oboe", 2, level=-20, pan=-.1, hall=-4, hum=13); sing(o, [(a, d, m, {**k, **({"orn": 2} if d == 5 and m == 71 else {})}) for a, d, m, k in cut(T, 0, 8)], arc((0, .48), (30, .62), (48, .44))); sing(o, cut(T, 24, 32), arc((144, .54), (170, .72), (186, .46)))
    fl = t.part("low flute", "flute", 1, level=-22.5, pan=.16, hall=-4, hum=13, air=-2); sing(fl, cut(T, 8, 16), arc((48, .5), (70, .72), (96, .46))); sing(fl, cut(X, 24, 29), .36)
    c = t.part("clarinet", "clarinet", 3, level=-27, pan=-.3, hall=-3, hum=13); sing(c, cut(X, 0, 16), .5); sing(c, by(cut(T, 24, 31), -12), .4)
    v = t.part("first violins", "violins", 7, level=-18.5, pan=-.35, hall=-3.5, eq=[(2600, -1.5, .8)], air=2); sing(v, cut(T, 16, 24), arc((96, .4), (132, .74), (144, .44))); w = t.part("violas singing", "violas", 7, level=-22.5, pan=.2, hall=-4, air=2); sing(w, by(cut(X, 16, 24), -12), arc((96, .4), (132, .66), (144, .4)))
    h = t.part("harp", "harp", 2, dict(takes=1, ring=.45), level=-25, pan=.4, hall=-5); cb = t.part("basses plucked", "basses pizz", 2, level=-26.5, pan=.2, hall=-5); vp = t.part("violas plucked", "violas pizz", 2, level=-28.5, pan=-.1, hall=-6, air=2); h, cb, vp = within(h), within(cb), within(vp)
    for b, c_ in enumerate(H):      # over, and back
        ostinato(h, b, c_, "r 1 2 3 2 1" if 16 <= b < 24 else "r - 1 2 - 1" if b % 2 == 0 else "r - 2 3 - 2", 52, .46, d=1.8); ostinato(cb, b, c_, "r - - - - -" if b % 2 == 0 else "r - - r - -", 40, .5, d=2); ostinato(vp, b, c_, "- - 1 - - 2" if b % 2 == 0 else "- - 2 - - 1", 59, .4)
    be = t.part("bell", "bells", 1, dict(takes=1, ring=2), level=-31.5, pan=-.5, hall=2, dry=-6, high=5000)
    for b, n in ((0, "B4"), (4, "B4"), (8, "B4"), (12, "B4"), (16, "E4"), (20, "E4"), (24, "B4"), (28, "B4")): be(b * Q, 6, midi(n), .42); b % 8 == 0 and be(b * Q + 1.5, 6, midi(n), .3)      # two strokes on the eight, one on the four: a ship's watch
    se = t.part("water", "drums", 1, level=-38, hall=-4, low=120); [se(b * Q, 1, 0, .5, s="sea") for b in (0, 5.5, 11, 16, 21.5, 27)]; f = t.part("frame", "drums", 2, level=-33, arena=-4, hall=None, low=30)
    for b in range(N): rhythm(f, b, .42, frame_low="7.....4....." if b % 2 == 0 else "6.....3...2.")
    lo, hi = t.part("ship on D", "trombones", 1, level=-27, pan=.4, hall=2, dry=-5, high=3000), t.part("ship on E", "horns", 1, level=-26, pan=-.45, hall=2, dry=-5); ships(lo, hi, .5)
    return t
def stir():
    t = Track("quay-stir", N, BAR, Q, level=-21, ceiling=-5); v = arc((0, .5), (40, .57), (48, .53), (90, .62), (96, .54), (138, .78), (144, .64), (180, .8), (192, .6))
    k = t.part("frame drum", "drums", 2, 2, level=-22.5, arena=-9, hall=-12, low=35); w = t.part("low drums", "drums", 3, 2, level=-24, arena=-5, hall=None, low=28)
    for b in range(N):
        rhythm(k, b, lambda a: .25 + v(a), frame=("7..3.45..3.4" if b % 2 == 0 else "7..3.45.45.4") if b % 4 != 3 else "7.4.6.4.6.45", tek="...2.....3.." if b < 8 else "..3.2...3.23", slap="......5....." if b % 2 else "............"); rhythm(w, b, lambda a: .2 + v(a), great="8..........." if b % 4 else "9...........", low="......6....." if b % 2 == 0 else "......6...4.", war="6..........." if b % 8 == 0 else "............")
    vc, cb, va = t.part("cellos short", "cellos spic", 4, level=-22.5, pan=.32, hall=-8), t.part("basses short", "basses spic", 4, level=-24.5, pan=.2, hall=-9), t.part("violas short", "violas spic", 4, level=-25, pan=.1, hall=-7); vp = t.part("violins plucked", "violins pizz", 4, level=-26, pan=-.35, hall=-6, air=2)
    for b, c in enumerate(H):
        two = b % 2; last = b % 4 == 3      # the fourth bar leans across: three twos
        ostinato(vc, b, c, "r' - r 1' - r 2' - r 1' 2 1" if last else ("r' - 1 - 2 - 1' - 2 - 1 -" if b < 8 else "r' - 1 1 2 - 1' - 2 2 1 -") if not two else ("r' - 1 - 2 - 3' - 2 - 1 -" if b < 8 else "r' - 1 1 2 - 3' - 2 1 2 1"), 45, v); ostinato(cb, b, c, "r' - - - r - - - r - - -" if last else "r' - - - - r r - - - - -", 33, v)
        if b >= 8: ostinato(va, b, c, "- 1 0 - 1 0 - 1 0 - 2 1" if last else "- - 0 1 2 1 - - 0 1 2 1" if not two else "- - 1 2 3 2 - - 2 1 0 1", 57, lambda a: v(a) * .9)
        ostinato(vp, b, c, "- - 1 - - 2" if not two else "- 1 2 - 2 1", 64, lambda a: v(a) * .85)
    ho = t.part("horns", "horns", 3, level=-25, pan=-.28, hall=-1, air=2); pad([ho, ho], H[8:16], [52, 59], arc((48, .24), (84, .5), (96, .32)), bar0=8, lo=49, hi=64); sing(ho, by(cut(X, 16, 24), -12), arc((96, .34), (134, .7), (144, .5))); pad([ho, ho], H[24:30], [52, 59], arc((144, .4), (180, .6)), bar0=24, lo=49, hi=64, hold=6)
    lo = t.part("ship on D", "trombones", 2, level=-26, pan=.35, hall=0, dry=-3); ships(lo, ho, .66); tr = t.part("violins trembling", "violins trem", 4, level=-28, pan=-.38, hall=-3); pad([tr, tr], H[16:], [67, 72], arc((96, .2), (138, .66), (146, .4), (180, .66), (192, .4)), bar0=16, lo=62, hi=79)
    sw = t.part("swells", "drums", 5, level=-33, hall=-4); [sw(b * Q, 1, 0, .6, s="swell") for b in (8, 16, 24)]
    return t
def storm():
    t = Track("quay-storm", N, BAR, Q, level=-17, ceiling=-2.5); d = t.part("war drums", "drums", 7, 3, level=-18, arena=-6, hall=None, low=28, eq=[(62, 5, 1), (350, -4, .8), (3000, 6, .7)], comp=(5, 2.5, 12)); hi = t.part("high drums", "drums", 8, 2, level=-24, arena=-7, hall=-10)
    for b in range(N):
        two, last, end = b % 2, b % 4 == 3, b % 8 == 7
        rhythm(d, b, 1, war="9..8.89.8999" if end else "9...9...9.7." if last else "9....68....." if not two else "9..6..8...68", great="9..........." if not two else "............", stick="..5...5...66" if last else "...5.....5.6"); rhythm(hi, b, 1, mid="545656677889" if end else "6.446.446.45" if last else "5.3.446.3.44", rim="....6...6..." if last else "......7.....", field="53.353.353.3" if last else "5..33.5..333")
    ti = t.part("timpani", "timpani", 2, dict(takes=1, ring=.4), level=-25, pan=.2, hall=-3)
    for b, c in enumerate(H): ostinato(ti, b, c, "r' - r - r -" if b % 4 == 3 else "r' - - r - r", 43, .82, d=.8)
    lo, tu, st = t.part("trombones", "trombones", 4, level=-23, pan=.3, hall=-3, air=2), t.part("tuba", "tuba", 4, level=-25, pan=.14, hall=-4), t.part("low brass short", "trombones stac", 5, level=-23, pan=.3, hall=-5)
    pad([lo, lo, lo], H[:30], [52, 55, 59], arc((0, .74), (90, .82), (96, .76), (140, .92), (180, .86)), lo=45, hi=65, hold=6, hump=.4); basses(tu, H[:30], .82, around=38, hold=6); ships(lo, lo, .95); tu(30 * Q, 6, 40, .95, hump=.5); tu(31 * Q, 5, 38, .95, hump=.5)
    for b, c in enumerate(H):
        x = halves(c); toks = ((0, .92), (2, .86), (4, .88)) if b % 4 == 3 else ((0, .92), (2.5, .7), (3, .88)) if b % 2 == 0 else ((0, .92), (1.5, .72), (3, .88), (5, .76))
        for q, a in toks: y = x[int(q * len(x) / Q)]; [st(b * Q + q, .45, m, a) for m in (root(y, 43), *tones(y, 50, 2))]
    ho, tp, ta = t.part("horns", "horns", 5, level=-19.5, pan=-.25, hall=-3, air=3), t.part("trumpets", "trumpets", 5, level=-21, pan=.06, hall=-2), t.part("trumpets behind", "trumpets stac", 6, level=-25.5, pan=.3, hall=-3)
    sing(ho, cut(T, 0, 16), .93); sing(ho, by(cut(T, 16, 24), -12), .92); sing(ho, cut(X, 24, 30), .93); ships(ho, ho, .96); sing(tp, cut(T, 16, 30), arc((96, .74), (134, .95), (144, .88), (180, .95)))
    for a, l, m, k in cut(X, 0, 16): l == 1 and ta(a, .5, m + 12 if m < 69 else m, .86)      # those behind, pushing
    vn, va, ce = t.part("violins high", "violins", 6, level=-19.5, pan=-.4, hall=-4), t.part("violas high", "violas", 6, level=-22, pan=.15, hall=-4), t.part("cellos high", "cellos", 6, level=-23.5, pan=.35, hall=-4, eq=[(240, -2, .8)], air=2)
    sing(vn, by(cut(T, 0, 16), 12), arc((0, .82), (72, .94), (96, .84))); sing(vn, cut(T, 16, 24), arc((96, .9), (134, 1))); sing(vn, by(cut(T, 24, 28), 12) + cut(T, 28, 30), .97); sing(va, X, .88); sing(ce, by(cut(X, 0, 16), 0), .84); sing(ce, by(cut(T, 16, 30), -12), .88)
    sp, vc, cb = t.part("violins racing", "violins spic", 6, level=-23.5, pan=-.35, hall=-7), t.part("cellos short", "cellos spic", 6, level=-22.5, pan=.35, hall=-9), t.part("basses short", "basses spic", 6, level=-24.5, pan=.22, hall=-9)
    for b, c in enumerate(H):      # waves: up the half bar and down again
        last = b % 4 == 3; ostinato(sp, b, c, "0' 1 2 3 1' 2 3 4 3' 4 5 6" if last else "0' 1 2 3 4 5 6' 5 4 3 2 1" if b % 2 == 0 else "1' 2 3 4 5 4 6' 5 4 3 2 1", 62 if b < 16 else 64, .8); ostinato(vc, b, c, "r' r 1 r r' r 1 r r' 1 2 1" if last else "r' r 1 r 2 r r' r 1 2 1 r", 45, .88); ostinato(cb, b, c, "r' - r - r' - r - r' - r r" if last else "r' - r r - r r' - r r - r", 33, .86)
    ch = t.part("voices", "choir", 4, "ah", 9, level=-27, hall=0); pad([ch, ch, ch], H[8:], [59, 64, 67], arc((48, .55), (90, .74), (96, .7), (138, .95), (150, .8), (192, .9)), bar0=8, lo=55, hi=76, hold=6)
    be = t.part("bell", "bells", 2, dict(takes=1, ring=1), level=-27, pan=-.45, hall=0); [be(b * Q, 6, midi(n), .9) for b, n in ((0, "B4"), (4, "B4"), (8, "B4"), (12, "B4"), (16, "E4"), (20, "E4"), (24, "B4"), (26, "B4"), (28, "B4"), (30, "E4"))]
    m = t.part("metal", "drums", 9, level=-27.5, hall=-4); [m(b * Q, 1, 0, .85, s="clash") for b in (0, 8, 16, 20, 24)]; [m(b * Q, 1, 0, .9, s="swell") for b in (8, 16, 20, 24, 32)]; [m(b * Q, 1, 0, x, s="gong") for b, x in ((0, .6), (30, .85))]
    return t
def tracks(): return [calm(), stir(), storm()]

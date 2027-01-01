"""THE THREE ROADS. What plays on the campaign maps, where people read, listen to talk and choose the next table: one layer each, unhurried, a tune that goes out, opens, and comes home.
seat: a road to an empty throne. D minor that turns to F major; cellos ask, horns answer, a march a long way off, the violins take it up.
walk: the long way home. D mixolydian that opens into G major; picked guitar, a duduk, then strings like a field of grain, an oboe for the last mile.
kitchen: lords on tiptoe after the jam. A minor in three with a dorian lift; bassoon and clarinet over plucked strings, a duduk that yawns, and a middle that is warm because the oven is."""
from pen import *
from strips import *
def up(ns, by): return [(a, d, m + by, k) for a, d, m, k in ns]
def but(ns, **x): return [(a, d, m, {k: v for k, v in e.items() if k not in x} | x) for a, d, m, e in ns]

def damped(put, H, beats=4):
    """a harpist's hands, a guitarist's: a string rings on into the next chord only if it belongs there"""
    V = spread(H, beats)
    def q(at, d, m, v, **k):
        to = at + d
        for a, l, c in V:
            if at + .01 < a < to and m % 12 not in pcs(c): to = a; break
        put(at, max(.2, to - at), m, v, **k)
    return q

# ---------- The Vacant Seat: 2 bars of road, 8 cellos, 10 violins in F, 8 home ----------
SEAT = "Dm Dm Dm C/E F Bb Gm Dm/F Gm6/E Asus4,A F C/E Dm Bb F/A Gm C F Bb Asus4,A Dm C/E F Bb Gm Dm/A Asus4,A Dm".split()
SEAT_A = bars("""A3:2 D4:1.5 C4:.5 | G3:2.5 A3:.5 C4 | A3:1.5 G3:.5 F3 C4 | D4:3 _ | D4:1.5 C4:.5 Bb3 G3 | A3:2 F3 D3 | G3 Bb3:1.5 A3:.5 G3 | A3:3 _""")
SEAT_B = bars("""C5:2 F5:1.5 E5:.5 | C5:2.5 D5:.5 E5 | F5:2 A5:1.5 G5:.5 | F5:3 D5 | C5:1.5 F5:.5 A5:2 | Bb5:2 A5 G5 | G5:1.5 F5:.5 E5 G5 | A5:2 C6:2 | Bb5:1.5 A5:.5 F5 D5 | D5:2 C#5:1.5 _:.5""")
SEAT_C = bars("""A3:2 D4:1.5 C4:.5 | G3:2 C4 E4 | F4:1.5 E4:.5 C4 A3 | Bb3:2 D4:2 | Bb3:1.5 A3:.5 G3 Bb3 | A3:2 F3 A3 | D3:2 E3 C#3 | D3:3 _""")
def seat():
    t = Track("campaign-seat", 28, 3.2, level=-18.5, ceiling=-2.5, shelf=2, feel=lambda b, q: 1.035 if b in (9, 19, 27) and q > 1 else 1.); H = SEAT; s = strings(t, level=-27.5); swell = arc((0, .56), (6, .52), (10, .4), (36, .44), (40, .46), (56, .6), (72, .78), (80, .5), (88, .48), (100, .54), (112, .54))
    pad([s["violas"], s["violas"]], H, [53, 57], swell, lo=50, hi=70); pad([s["cellos"]], H, [45], lambda b: swell(b) * .9, lo=41, hi=53); basses(s["basses"], H, lambda b: swell(b) * .95, around=36)
    pad([s["violins"], s["violins"]], H[10:20], [60, 65], lambda b: swell(b) * .9, bar0=10, lo=57, hi=72)
    c = t.part("cellos singing", "cellos", 5, level=-19, pan=.3, hall=-4, eq=[(240, -1.5, .8), (1800, 2, .8)], air=2); sing(c, line(SEAT_A, 8), arc((8, .5), (20, .62), (24, .56), (34, .64), (40, .46))); sing(c, line(SEAT_C, 80), arc((80, .6), (92, .74), (104, .58), (112, .36)))
    sing(c, line("A3:2 C4:2 | G3:2 C4:2 | D4:3 A3 | Bb3:2 D4:2 | F4:2 C4:2 | D4:2 G4:2 | E4:2 C4:2 | F4:2 A4:2 | F4:2 D4:2 | E4:2 A3:1.5 _:.5", 40), arc((40, .26), (70, .5), (80, .36)))
    h = t.part("horns", "horns", 3, level=-24.5, pan=-.35, hall=0, air=2); sing(h, line("_ Bb3:.5 C4:.5 D4 F4 | D4:1.5 _:2.5", 20), .46); sing(h, line("_ D4 C#4 E4 | C4:1.5 _:2.5", 36), .5)
    pad([h, h, h], H[14:19], [53, 57, 60], arc((56, .22), (72, .42), (76, .32)), bar0=14, lo=50, hi=66, hold=4); sing(h, line(SEAT_C, 80)[:-3], arc((80, .36), (92, .48), (104, .3)))
    sing(h, line("_ A3 D4:1.5 _:.5", 108), .4); sing(h, line("_ A3 D4 F4 | D4:1.5 A3:2 _:.5", 0), .44)
    v = t.part("violins singing", "violins", 6, level=-17.5, pan=-.35, hall=-3.5, eq=[(2600, -1, .8)], air=3); sing(v, line(SEAT_B, 40), arc((40, .5), (56, .62), (70, .9), (80, .5)))
    sing(v, line("F5:3 E5 | E5:2 D5 C5 | C5:3 F5 | F5:2 D5:2 | D5:4 | F5:2 D5:2 | D5:2 C#5:2 | D5:3 _", 80), arc((80, .26), (92, .36), (112, .16)))
    o = t.part("voices far off", "choir", 2, "oh", 8, level=-31, hall=1); pad([o, o, o], H[14:20], [57, 60, 65], arc((56, .25), (72, .7), (80, .35)), bar0=14, lo=53, hi=74, hold=8)
    p = damped(t.part("harp", "harp", 1, dict(takes=1, ring=.35), level=-26, pan=.45, hall=-5), H)
    for b, c in enumerate(H):
        v, n = .34 + .22 * swell(b * 4), [root(halves(c)[0], 41), *tones(halves(c)[0], 50, 7)]
        if 10 <= b < 19: [p(b * 4 + i * .5, 2, n[q], v * (1.1 if i == 0 else .88)) for i, q in enumerate((0, 2, 3, 4, 5, 4, 3, 2) if b % 2 else (0, 1, 3, 4, 6, 5, 4, 3))]
        elif b % 2 == 0: [p(b * 4 + i * .5, 3, n[q], v * (1 - .04 * i)) for i, q in enumerate((0, 1, 2, 3, 5))]
        else: [p(b * 4 + i * 1., 3, n[q], v * .85) for i, q in ((0, 0), (2, 4), (3, 5))]
    g = t.part("far march", "drums", 2, 3, level=-29, arena=0, hall=None, low=28, dry=-3); f = t.part("far snare", "drums", 3, 2, level=-37, arena=1, hall=None, dry=-4)
    for b in range(28):
        v = .42 + .45 * swell(b * 4); rhythm(g, b, v, great="7.......5......." if b % 2 == 0 else "7.......5.....4.", low="......3.....3.3." if b % 2 else "............3...")
        if b < 2 or b % 4 == 1 or 12 <= b < 24: rhythm(f, b, v, field="3...2.223...2.2." if b % 2 else "3.....2.3...2.22")
    m = t.part("cymbal", "drums", 4, level=-37, hall=-2); m(56, 1, 0, .45, s="swell long"); m(68, 1, 0, .6, s="swell long"); m(68, 1, 0, .3, s="cymbal")
    return t

# ---------- The Long Walk: 2 bars of guitar, 8 duduk, 12 strings in G, 8 oboe ----------
WALK = "D C/D D Am7/C G/B D/A Em C Am7 Dsus4,D G Bm C G/B Am7 Em C D Cadd9 G/B Am7 Dsus4,D D Am7/C G/B D/A Em C Am7 D".split()
WALK_A = bars("""A4:1.5 B4:.5 A4 F#4 | G4:2 E4:2 | D4:1.5 E4:.5 G4 B4 | A4:3 _ | B4:1.5 A4:.5 G4 B4 | C5:1.5 B4:.5 G4 E4 | A4:2 G4 E4 | G4:2 F#4:1.5 _:.5""")
WALK_B = bars("""D5:2 G5:2 | F#5:1.5 E5:.5 D5:2 | E5:2 G5 A5 | G5 D5:3 | C5:1.5 D5:.5 E5 G5 | B5:2 G5:2 | G5:1.5 A5:.5 G5 E5 | F#5:2 A5:2 | D6:2 C6 G5 | B5:1.5 A5:.5 G5 D5 | E5:1.5 G5:.5 E5 C5 | D5:2 A4:1.5 _:.5""")
WALK_C = bars("""A4:1.5 B4:.5 A4 F#4 | G4:1.5 A4:.5 E4:2 | D4 G4:.5 A4:.5 B4 D5 | D5:1.5 B4:.5 A4:2 | B4:1.5 A4:.5 G4 B4 | C5 D5:.5 C5:.5 G4 E4 | G4:1.5 E4:.5 C4 E4 | D4:3 _""")
def walk():
    t = Track("campaign-walk", 30, 2.9, level=-18.5, ceiling=-2.5, shelf=2, feel=lambda b, q: 1.04 if b in (9, 21, 29) and q > 1 else 1.); H = WALK; open_ = arc((0, .24), (8, .3), (36, .36), (40, .5), (64, .58), (72, .72), (76, .68), (88, .42), (104, .46), (120, .24))
    g = t.part("guitar", "guitar", 1, dict(takes=1, ring=.25), level=-22, pan=.12, hall=-9, chamber=-9, low=70, eq=[(200, -2, .8), (3200, 2, .8)], air=2, hum=9, vhum=.08); g = damped(g, H)
    for b, c in enumerate(H):
        cs = halves(c); v = .5 + .12 * open_(b * 4)
        for i, q in enumerate("r 1 3 2 r 4 3 1".split() if b % 2 == 0 else "r 2 3 4 r 3 2 3".split()):
            x = cs[i * len(cs) // 8]; lo = tones(x, 54, 6)
            if q == "r": w = root(x, 43); w = w if i == 0 else near((parse(x)[0] + 7) % 12 if w % 12 == parse(x)[0] else parse(x)[0], w + 6); g(b * 4 + i * .5, 1.9, w, v * (1.12 if i == 0 else .95))
            else: g(b * 4 + i * .5, 1.4, lo[int(q)], v * (.84 if i % 2 else .78))
        if b % 4 == 3: n = tones(cs[-1], 54, 6); g(b * 4 + 3.25, .7, n[2], v * .6); g(b * 4 + 3.75, .7, n[2], v * .66)
        if b in (0, 10, 18, 22): strum(g, b * 4, tones(cs[0], 50, 5), v * .7, 3, spread=.05)
    for b in (0, 1): [g(b * 4 + at, 1.5, midi(n), .62) for at, n in (((0, "A4"), (1.5, "B4"), (2, "A4"), (3, "F#4")) if b == 0 else ((0, "G4"), (1.5, "E4"), (3, "D4")))]
    s = strings(t, level=-28); pad([s["violas"], s["violas"]], H, [54, 57], open_, lo=50, hi=69, hump=.4); pad([s["cellos"]], H, [45], lambda b: open_(b) * .9, lo=40, hi=52, hump=.4); basses(s["basses"], H[2:], lambda b: open_(b) * .85, bar0=2, around=36)
    pad([s["violins"], s["violins"]], H[10:22], [62, 67], lambda b: open_(b) * .85, bar0=10, lo=59, hi=74, hump=.6, hold=4); pad([s["violins"]], H[22:], [69], lambda b: open_(b) * .7, bar0=22, lo=62, hi=76)
    d = t.part("duduk", "duduk", level=-20, hall=-4, pan=-.1, hum=14); sing(d, line(WALK_A.replace("A4:3 _", "A4^2:3 _").replace("A4:2", "A4^2:2"), 8), arc((8, .56), (21, .62), (25, .45), (33, .45), (40, .54)))
    sing(d, line("F#4:4 | E4:2 C4:2 | B3:2 D4:2 | F#4:3 _ | G4:2 E4:2 | E4:2 C4:2 | E4:2 A3:2 | A3:3 _", 88), arc((88, .3), (108, .42), (120, .26)))
    v = t.part("violins singing", "violins", 6, level=-16.5, pan=-.35, hall=-3.5, eq=[(2600, -1, .8)], air=3); sing(v, line(WALK_B, 40), arc((40, .5), (56, .6), (72, .9), (78, .84), (88, .44)))
    c = t.part("cellos singing", "cellos", 5, level=-24, pan=.35, hall=-4, air=2); sing(c, line("B3:2 D4:2 | D4:2 F#4:2 | E4:3 C4 | B3:2 D4:2 | C4:2 A3:2 | B3:2 E4:2 | C4:2 E4:2 | D4:2 F#4:2 | E4:2 G4:2 | D4:2 B3:2 | C4:2 E4:2 | D4:2 C4:1.5 _:.5", 40), arc((40, .38), (72, .72), (88, .36)))
    o = t.part("oboe", "oboe", level=-20, pan=.1, hall=-3.5, hum=12); sing(o, line(WALK_C, 88), arc((88, .5), (100, .68), (112, .6), (120, .38)))
    h = t.part("horns", "horns", 3, level=-28, pan=-.3, hall=0); pad([h, h], H[16:21], [55, 60], arc((64, .24), (74, .45), (84, .22)), bar0=16, lo=52, hi=67)
    a = t.part("voices", "choir", 2, "oo", 8, level=-31.5, hall=1); pad([a, a, a], H[14:], [57, 60, 64], arc((56, .2), (72, .7), (88, .4), (104, .5), (120, .2)), bar0=14, lo=55, hi=74, hold=8)
    p = damped(t.part("harp", "harp", 1, dict(takes=1, ring=.35), level=-29, pan=.45, hall=-5), H)
    for b in range(10, 22): n = tones(halves(H[b])[0], 55, 8); [p(b * 4 + i / 4, 2, n[i], (.3 + .3 * open_(b * 4)) * (.8 + .05 * i)) for i in range(5 if b % 2 else 7)]
    f = t.part("frame", "drums", 2, 1, level=-29, arena=-6, hall=None, low=35); k = t.part("fingers", "drums", 3, 1, level=-35, arena=None, hall=-4)
    for b in range(10, 29):
        v = .5 + .35 * open_(b * 4); rhythm(f, b, v, frame_low="7.....5.6......." if b % 2 else "7.......6...4...")
        if b >= 12: rhythm(k, b, v, tek="....4..2..3.4..." if b % 2 else "....4.....3.4.2.", shaker="1.2.1.2.1.2.1.2." if 14 <= b < 26 else "................")
    m = t.part("cymbal", "drums", 4, level=-38, hall=-2); m(40, 1, 0, .4, s="swell long"); m(72, 1, 0, .6, s="swell long")
    return t

# ---------- One Night in the Kitchens: 16 bars on tiptoe, 16 by the oven, 16 back down the stairs ----------
KITCHEN = "Am Am Dm/A Am Dm G E/G# Am F C/E Dm Am/C Bdim/D E7 Am Am F C/E Dm Am F G Am D F C/E Dm Am/C Bdim Dm/F Esus4 E Am Am Dm/A Am Dm G E/G# Am F C/E Dm Am/C Bdim/D E7 Am Am".split()
K1 = bars("A3 _:.5 B3:.5 C4 | E4:2 _ | F4:.5 E4:.5 D4 _ | C4:.5 B3:.5 A3 _ | D4 _:.5 E4:.5 F4 | D4:1.5 B3:.5 G3 | G#3 B3 E3 | A3:2 _", 3)
K2 = bars("A4 _:.5 C5:.5 F5 | E5:2 _ | F5:.5 E5:.5 D5 A4 | C5:.5 B4:.5 A4 _ | D5 _:.5 C5:.5 B4 | G#4 B4 D5 | C5:.5 B4:.5 A4:1.5 _:.5 | _:3", 3)
K3 = bars("""A4:2 C5 | E5:2 D5:.5 C5:.5 | D5:2 F5 | E5:3 | F5:2 A5 | G5:2 D5 | E5 A5:2 | F#5:3
A5:2 C6 | C6 G5:2 | F5:2 E5:.5 D5:.5 | E5:3 | D5:2 F5 | D5:2 A4 | A4:2 B4 | G#4:2 _""", 3)
K4 = bars("A4 _:.5 B4:.5 C5 | E5:1.5 D5:.5 C5 | D5:.5 E5:.5 F5 _ | E5:.5 C5:.5 A4 _ | F5 _:.5 E5:.5 D5 | B4:1.5 D5:.5 G5 | E5 D5:.5 B4:.5 G#4 | A4:2 _", 3)
K5 = bars("F4 _:.5 E4:.5 C4 | G3:2 _ | A3:.5 B3:.5 D4 F3 | E3:.5 E3:.5 A3 _ | B3 _:.5 D4:.5 F4 | E4 D4 B3 | C4:.5 B3:.5 A3:1.5 _:.5 | _ E3 _", 3)
def kitchen():
    t = Track("campaign-kitchen", 48, 1.9, 3, level=-18.5, ceiling=-2.5, shelf=2, feel=lambda b, q: 1.07 if b in (15, 31, 47) and q > 0 else 1.); H = KITCHEN; B = 3; warm = arc((0, .3), (45, .32), (48, .44), (60, .56), (72, .8), (78, .74), (93, .36), (120, .32), (144, .26)); mid = lambda b: 16 <= b < 32
    cb = t.part("basses plucked", "basses pizz", 1, level=-24, pan=.2, hall=-8, low=40); vc = t.part("cellos plucked", "cellos pizz", 2, level=-24.5, pan=.35, hall=-7, air=2); va = t.part("violas plucked", "violas pizz", 2, level=-26, pan=.1, hall=-7, air=2); vn = t.part("violins plucked", "violins pizz", 2, level=-27.5, pan=-.35, hall=-6, air=2)
    for b, c in enumerate(H):
        v = .44 + .3 * warm(b * 3); n = tones(c, 52, 4); r = root(c, 45); cb(b * 3, 1, root(c, 38), v)
        if mid(b) or b % 4 != 1: [va(b * 3 + q, .7, n[i], v * (.85 if q == 1 else .72)) for q, i in ((1, 1), (2, 1)) if mid(b) or b % 2 == 0 or q == 1]; [vc(b * 3 + q, .7, n[0], v * .8) for q in ((1, 2) if mid(b) else (1,))]
        if b % 4 == 1 and not mid(b): w = tones(c, r, 5); [vc(b * 3 + q, .5, w[i], v * 1.05) for q, i in ((1, 2), (1.5, 1), (2, 0))]
        if not mid(b) and b % 8 == 7: cb(b * 3 + 2, .7, 40, v * .8)
    for b in (3, 7, 11, 35, 39, 43): [vn(b * 3 + q, .5, m, .5 - .05 * i) for i, (q, m) in enumerate(zip((2, 2.5), tones(H[b], 72, 2)[::-1]))]
    sing(vn, line(K4, 96), .55, legato=False); cb(45, .7, 40, .5); cb(141, .7, 40, .5)
    f = t.part("bassoon", "bassoon", level=-21.5, pan=.2, hall=-6, chamber=-12, eq=[(1500, 2, .8)]); sing(f, line(K1, 0), arc((0, .5), (15, .66), (24, .5))); sing(f, line("A3 _ G#3 | A3 C4 _ | A3 _ F3 | E3 _ E3 | A3:.5 B3:.5 A3 _ | G3 _ B3 | B3 _ E3 | A3:2 _", 96), .46); sing(f, line(K5, 120), arc((120, .52), (144, .42)))
    o = t.part("clarinet", "clarinet", level=-22, pan=-.15, hall=-5, chamber=-12, air=2); sing(o, line(K2, 24), arc((24, .5), (39, .64), (48, .44))); sing(o, line(K4, 96), arc((96, .48), (111, .62), (120, .48))); sing(o, line("A4:3 | G4:2 _ | F4:2 A4 | A4:2 _ | B4:2 _ | G#4:2 _", 120), .32)
    sing(o, line("C4:2 F4 | G4:3 | A4:2 D4 | E4:3 | A4:2 F4 | B4:2 G4 | C5:3 | A4:3", 48), .3)
    y = t.part("duduk yawning", "duduk", level=-25.5, hall=-2, pan=-.45, hum=22); sing(y, line("_ E4:.5 A4/:1.5 | E4/:2 _", 45 - 3), .5); sing(y, line("_ D4:.5 A4/:1.5 | F4/:1 E4/:1.5 _:.5", 117), .5); sing(y, line("_ E4:.5 C5/:1.5 | A4/:1 E4/:1.5 _:.5", 138), arc((138, .55), (144, .3)))
    s = strings(t, level=-27.5); pad([s["violas"], s["violas"]], H[16:32], [57, 60], warm, bar0=16, beats=3, lo=52, hi=69); pad([s["cellos"]], H[16:32], [48], lambda b: warm(b) * .9, bar0=16, beats=3, lo=43, hi=55); basses(s["basses"], H[16:32], lambda b: warm(b) * .8, bar0=16, beats=3, around=36)
    v = t.part("violins singing", "violins", 6, level=-16.5, pan=-.35, hall=-4, eq=[(2600, -1, .8)], air=3); sing(v, line(K3, 48), arc((48, .46), (60, .58), (72, .86), (78, .8), (96, .36)))
    c = t.part("cellos singing", "cellos", 5, level=-23.5, pan=.35, hall=-4, air=2); sing(c, line("F3 A3 C4 | G3 C4 E4 | F4 D4 A3 | C4:2 B3 | A3 C4 F4 | D4 B3 G3 | A3 C4 E4 | D4:2 A3 | F4:2 C4 | E4:2 C4 | D4 A3 F3 | A3:2 C4 | B3:2 D4 | F4:2 D4 | E4:3 | E4:2 _", 48), arc((48, .36), (72, .66), (96, .3)))
    p = damped(t.part("harp", "harp", 1, dict(takes=1, ring=.35), level=-28, pan=.45, hall=-5), H, 3)
    for b, c in enumerate(H):
        n = tones(c, 57, 7)
        if mid(b): [p(b * 3 + i * .5, 1.5, n[q], .36 + .2 * warm(b * 3) - .02 * i) for i, q in enumerate((0, 1, 2, 3, 2, 1) if b % 2 else (0, 2, 3, 4, 3, 2))]
        elif b % 8 in (1, 5): [p(b * 3 + 1 + i * .25, 1.5, n[q], .42) for i, q in enumerate((2, 3, 4, 5))]
    for i, m in enumerate(tones("E7", 52, 9)): p(93 + 1 + i * .18, 1.5, m, .34 + .015 * i)
    k = t.part("frame", "drums", 2, 1, level=-30.5, arena=None, hall=-6, low=35); z = t.part("finger cymbal", "drums", 3, 1, level=-40, hall=-3)
    for b in range(48):
        v = .5 + .3 * warm(b * 3); rhythm(k, b, v, 3, frame="6.....3.4..." if b % 2 == 0 else "5.......3.4.", tek="....3......." if b % 4 == 3 else "............", slap="........3..." if mid(b) else "............")
        if b % 4 == 3: z(b * 3 + 2, 1, 0, .4, s="finger")
    return t
def tracks(): return [seat(), walk(), kitchen()]

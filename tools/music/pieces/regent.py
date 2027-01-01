"""THE REGENT'S HALL. Candles, white light falling on a throne, a man who smiles. A minor whose neighbour B flat is always in the room; a procession in straight, dotted steps.
calm: a bassoon and violas, courteous and cold, over a quiet organ; a bell, kettledrums far off. stir: something ticks; strings tremble; a snare. storm: the empire marches, with the great organ and everyone it owns.
Twice the procession passes, and between them (bars 9-12) the light comes down: over a low A that does not move, the chord slides from F to F sharp minor to D, and B flat shuts the door."""
from pen import *
from strips import *
BAR, N = 3.4, 20
H = "Am Bb Am/C Dm F C/E Bb/D E F/A F#m/A D/A Bb,E Am Bb Am/C Dm F Gm Bb Esus4,E".split()
TUNE = bars("""A4:1.5 G#4:.5 A4 E4 | F4:1.5 G4:.5 F4 D4 | E4 C5:2 B4:.5 C5:.5 | D5:1.5 C5:.5 A4 F4 | C5:1.5 D5:.5 C5 A4 | G4:2 C5 E5 | D5:1.5 C5:.5 Bb4 F4 | E4 G#4:2 _
A4 C5 F5:2 | F#5:3 C#5 | D5 F#5 A5:2 | Bb5:1.5 F5:.5 E5:2
A4:1.5 G#4:.5 A4 E5 | F5:1.5 G5:.5 F5 D5 | C5 E5 A5:2 | A5:1.5 G5:.5 F5 D5 | F5 A5 C6:2 | Bb5:1.5 A5:.5 G5 D5 | F5:1.5 G5:.5 F5 D5 | E5 A4 G#4:2""")
T = line(TUNE); A_, B_, C_ = [n for n in T if n[0] < 32], [n for n in T if 32 <= n[0] < 48], [n for n in T if n[0] >= 48]
def by(ns, k): return [(a, d, m + k, x) for a, d, m, x in ns]
def drum(c): return 50 if c == "Gm" else root(c, 45)      # the low kettledrum has no clean G: it takes the fifth
def calm():
    t = Track("regent-calm", N, BAR, level=-20.5, ceiling=-4, shelf=6.5); o = t.part("organ", "organ soft", 1, level=-26, pan=.05, hall=-2, high=6000); pad([o, o, o], H, [57, 60, 64], arc((0, .5), (32, .55), (40, .8), (48, .5), (68, .8), (80, .5)), lo=52, hi=73, hold=4)
    s = strings(t, level=-27); wave = arc((0, .3), (20, .42), (32, .3), (46, .55), (48, .36), (68, .6), (80, .34)); pad([s["cellos"], s["cellos"]], H, [45, 52], wave, lo=40, hi=57); basses(s["basses"], H, .56, around=36)
    b = t.part("bassoon", "bassoon", 1, level=-22, pan=.1, hall=-4, hum=9); sing(b, by(A_, -12), arc((0, .55), (20, .72), (31, .5))); sing(b, by(C_, -12), arc((48, .6), (68, .8), (80, .55)))
    va = t.part("violas tune", "violas", 3, level=-23.5, pan=-.15, hall=-4, air=2); sing(va, by(C_, -12), arc((48, .5), (68, .8), (80, .45))); sing(va, [n for n in by(A_, -12) if n[0] >= 16], arc((16, .35), (24, .55), (31, .35)))
    c = t.part("clarinet", "clarinet", 3, level=-26, pan=-.25, hall=-3); sing(c, line(bars("_ E5:2 D5 | _ F5 D5:2 | _:3 E5 | F5:2 D5:2 | _:4 | _ E5:2 G5 | F5:2 D5:2 | B4:3 _")), .45); sing(c, second(by(C_, -12), H, 3, 9, 1), arc((48, .42), (68, .68), (80, .42)))
    li = t.part("light", "choir", 4, "oo", 9, level=-26, hall=1, dry=-3); sing(li, B_, arc((32, .55), (44, .9), (48, .6))); hv = t.part("first violins", "violins", 5, level=-23.5, pan=-.35, hall=-2, air=2); sing(hv, B_, arc((32, .3), (44, .66), (48, .4)))
    h = t.part("harp", "harp", 3, dict(takes=1, ring=.4), level=-29, pan=.45, hall=-4)
    for b_ in range(8, 12):
        for i, m in enumerate(tones(halves(H[b_])[0], 57, 6)[:4 if b_ == 11 else 6]): h(b_ * 4 + i * .5, (2 if b_ == 11 else 4) - i * .5, m, .42 - .02 * i)
    be = t.part("bell", "bells", 1, dict(takes=1, ring=1), level=-30, pan=-.45, hall=1, dry=-3); [be(b_ * 4, 4, midi(m), .5) for b_, m in ((0, "A4"), (2, "A4"), (4, "A4"), (7, "E4"), (8, "A4"), (10, "A4"), (12, "A4"), (14, "A4"), (16, "A4"), (19, "E4"))]
    k = t.part("kettledrums", "timpani", 1, dict(takes=1, ring=.8), level=-31, pan=.3, hall=0, dry=-3)
    for b_, c_ in enumerate(H):
        r = drum(halves(c_)[0])
        if b_ % 2 == 0 or b_ in (7, 11, 19): k(b_ * 4, 1, r, .4); k(b_ * 4 + 1.5, .5, r, .24); k(b_ * 4 + 2, 1, drum(halves(c_)[-1]), .32)
        if b_ % 4 == 3: [k(b_ * 4 + 3 + i / 4, .2, drum(halves(c_)[-1]), .2 + .04 * i) for i in range(4)]
    return t
def stir():
    t = Track("regent-stir", N, BAR, level=-21, ceiling=-5); pz, pb = t.part("cellos plucked", "cellos pizz", 2, level=-23.5, pan=.3, hall=-8), t.part("basses plucked", "basses pizz", 2, level=-23.5, pan=.18, hall=-9); va, vn = t.part("violas tick", "violas spic", 7, level=-23.5, pan=.2, hall=-8), t.part("violins tick", "violins spic", 7, level=-25, pan=-.3, hall=-7)
    for b, c in enumerate(H):
        v = .46 + .14 * (b % 8) / 8 + (.08 if b >= 12 else 0); ostinato(pz, b, c, "r' - 1 - 2 - 1 - r' - 1 - 3 2 1 -" if b % 2 else "r' - 1 - 2 - 1 - r' - 2 - 1 - 2 -", 45, v + .08); ostinato(pb, b, c, "r - - - - - r - r - - - - - - -" if b % 4 != 3 else "r - - - - - r - r - - - r - r r", 33, v + .1)
        ostinato(va, b, c, "0' 0 - 0 1' - 0 0 0' 0 - 0 2' - 1 -" if b < 8 else "0' 0 1 0 2' 0 1 0 0' 0 1 0 2' 1 0 1", 57, v)
        if b >= 12: ostinato(vn, b, c, "- - 2' 1 - - 2' 1 - - 3' 2 - 3' 2 1", 69, v)
    sn = t.part("snare", "drums", 11, level=-25, hall=-5, pan=-.1, low=110, eq=[(3200, 7, .6)], air=4); lo = t.part("low drums", "drums", 12, 2, level=-23.5, arena=-5, hall=None, low=28); k = t.part("kettledrums", "timpani", 2, dict(takes=1, ring=.45), level=-26, pan=.3, hall=-4)
    for b, c in enumerate(H):
        if b >= 4: rhythm(sn, b, .66 + .015 * b, field="5...3.335...3..." if b % 2 == 0 else "5...3.335.333333", **({"snare": "....3.......4..."} if b >= 12 else {}))
        rhythm(lo, b, .8, great="8.....4.6......." if b % 2 == 0 else "7.....4.6.....34", **({"war": "............5..."} if b >= 8 else {})); [k(b * 4 + p, .5, drum(halves(c)[int(p >= 2) % len(halves(c))]), v) for p, v in ((0, .5), (1.5, .32), (2, .42), (3.5, .3), (3.75, .34))]
    tr = t.part("violins trembling", "violins trem", 5, level=-27.5, pan=-.35, hall=-3); pad([tr, tr], H[4:], [69, 72], arc((16, .2), (31, .5), (32, .3), (47, .75), (48, .35), (68, .75), (80, .5)), bar0=4, lo=64, hi=79, hold=4)
    ho = t.part("horns", "horns", 6, level=-26.5, pan=-.28, hall=-1); pad([ho, ho], H[8:], [57, 60], arc((32, .25), (46, .6), (48, .35), (68, .62), (80, .5)), bar0=8, lo=52, hi=67, hold=4); sw = t.part("swells", "drums", 13, level=-33, hall=-4); [sw(b * 4, 1, 0, .6, s="swell") for b in (8, 12, 20)]
    return t
def storm():
    t = Track("regent-storm", N, BAR, level=-17, ceiling=-2.5); d = t.part("war drums", "drums", 21, 3, level=-18, arena=-6, hall=None, low=28, eq=[(62, 5, 1), (350, -4, .8), (3000, 6, .7)], comp=(5, 2.5, 12)); sn = t.part("snares", "drums", 22, 3, level=-24, arena=-8, hall=-10, low=110, eq=[(3200, 7, .6)], air=5); k = t.part("kettledrums", "timpani", 3, dict(takes=2, ring=.4), level=-24.5, pan=.25, hall=-3)
    for b, c in enumerate(H):
        last = b % 4 == 3; rhythm(d, b, 1, war="9.....7.9.....7." if not last else "9.....7.9.7.8899", great="9.......8.......", stick="....6.......6.55" if not last else "....6.6.66667788"); rhythm(sn, b, 1, field="7.446.447.446444" if not last else "7.446.4467788899", snare="....7.......7..." )
        for p, v in ((0, .9), (.75, .6), (1, .75), (2, .88), (2.75, .6), (3, .75), (3.5, .65), (3.75, .7)): k(b * 4 + p, .4, drum(halves(c)[int(p >= 2) % len(halves(c))]), v)
    lo, tu, st = t.part("trombones", "trombones", 11, level=-22, pan=.3, hall=-3, air=2), t.part("tuba", "tuba", 11, level=-24, pan=.14, hall=-4), t.part("low brass short", "trombones stac", 12, level=-23.5, pan=.3, hall=-5)
    pad([lo, lo, lo], H, [52, 57, 60], .84, lo=45, hi=66, hold=4, hump=.4); basses(tu, H, .84, around=36, hold=4); og, pe = t.part("great organ", "organ", 5, level=-23.5, hall=-1, width=1.2), t.part("organ pedal", "organ pedal", 5, level=-25, hall=-4, high=900); pad([og, og, og, og], H, [57, 64, 69, 72], .9, lo=52, hi=81, hold=4); basses(pe, H, .9, around=41, hold=4)
    ho, tp, fa = t.part("horns", "horns", 12, level=-19.5, pan=-.25, hall=-2, air=2), t.part("trumpets", "trumpets", 12, level=-21.5, pan=.06, hall=-2), t.part("trumpets calling", "trumpets stac", 13, level=-24, pan=.12, hall=-2); sing(ho, [*A_, *by(B_ + C_, -12)], .94); sing(tp, B_ + C_, arc((32, .7), (47, .9), (48, .86), (70, 1), (80, .92)))
    for b, c in enumerate(H):
        ostinato(st, b, c, "r' - - r r' - r - r' - - r r' - r r", 41, .84)
        if b < 8 or b >= 16: ostinato(fa, b, c, "- - - - - - 0 0 1' - - 0 1 1 2' -" if b % 2 else "- - - - 1' - 0 1 2' - - - - - - -", 64, .8)
    vn = t.part("violins high", "violins", 14, level=-20.5, pan=-.4, hall=-3); sing(vn, [*by(A_, 12), *B_, *C_], .95); ch = t.part("voices", "choir", 8, "ah", 9, level=-26.5, hall=0); pad([ch, ch, ch], H, [64, 69, 72], arc((0, .6), (30, .76), (32, .7), (46, .95), (48, .8), (70, 1), (80, .85)), lo=57, hi=78, hold=4)
    sp, vc = t.part("violins racing", "violins spic", 15, level=-23.5, pan=-.35, hall=-7), t.part("cellos short", "cellos spic", 15, level=-22, pan=.35, hall=-9)
    for b, c in enumerate(H):
        up = b % 2; ostinato(vc, b, c, "r' r 1 r r' r 2 r r' r 1 r r' 1 2 1", 45, .88); two = "," in c
        if b % 4 == 3 and not two: ostinato(sp, b, c, "0' - 1 - 2 - 1 - 0' - 1 - 2 - 1 - 0' - 1 - 2 - 3 - 0 1 2 3 4 5 6 5", 62, lambda at: .74 + .05 * (at % 4))
        else: ostinato(sp, b, c, ("0' 1 2 3 4' 3 2 1 2' 3 4 5 6' 5 4 3" if not up else "6' 5 4 3 4' 3 2 1 2' 3 2 1 0' 1 2 3"), 62, .82)
    m = t.part("metal", "drums", 23, level=-27, hall=-4); [m(b * 4, 1, 0, .88, s="clash") for b in (0, 4, 8, 12, 16)]; [m(b * 4, 1, 0, .9, s="swell") for b in (4, 8, 12, 16, 20)]; [m(a, 1, 0, .8, s="gong") for a in (0, 48)]; [m(b * 4 + 2, 1, 0, .6, s="anvil") for b in range(12, 20, 2)]
    be = t.part("bell", "bells", 2, dict(takes=1, ring=1), level=-29, pan=-.4, hall=0); [be(b * 4, 4, midi(x), .9) for b, x in ((0, "A4"), (4, "A4"), (8, "A4"), (10, "A4"), (12, "A4"), (16, "A4"), (19, "E4"))]
    return t
def tracks(): return [calm(), stir(), storm()]

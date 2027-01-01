"""THE EMPTY SEAT. The music of Empty Thrones, written down.

A courtly dance in three, D Dorian. Every fourth bar the strong beat is left empty: nobody plays on it, everything that
was sounding stops before it, and the note that should have landed there arrives on beat two, stepping round the chair.
At the last cadence the harmony turns to the major (F sharp): a raised eyebrow. In the victory music the beat is filled.

Notation: "D5:1.5 C5:.5 A4 | ..." is pitch:beats (one beat if left out), _ is a rest, | is only for reading."""
import re, zlib, numpy as np

# ---------- the tune ----------
A1 = "D5:1.5 C5:.5 A4 | B4:1.5 A4:.5 G4 | A4 F4 G4 | _ E4:2"          # the question
A2 = "F4:1.5 G4:.5 A4 | G4:1.5 A4:.5 B4 | C5 B4 G4 | _ A4:2"          # asked again, upward
A3 = "D5:1.5 C5:.5 A4 | B4:1.5 A4:.5 G4 | A4 B4 C5 | _ D5 E5"         # climbs past the chair
A4 = "F5:1.5 E5:.5 C5 | D5:1.5 C5:.5 A4 | G4 A4:.5 G4:.5 E4 | _ F#4:2" # and the answer, with a smile
B1 = "A4:3 | C5:2 A4 | B4:1.5 C5:.5 D5 | _ B4 G4"
B2 = "A4:3 | F4:1.5 G4:.5 Bb4 | G4:1.5 F4:.5 E4 | _ E4:2"
B3 = "A4:3 | C5:2 F5 | E5:1.5 D5:.5 B4 | _ C5:2"
B4 = "D5:2 C5 | Bb4:1.5 A4:.5 G4 | A4 G4:.5 F4:.5 E4 | _ D4:2"
THEME, MIDDLE = " | ".join([A1, A2, A3, A4]), " | ".join([B1, B2, B3, B4])
# a second voice for each, sung under (theme) or over (second half of the middle)
UNDER = "A3:3 | G3:2 B3 | C4:2 A3 | _ A3:2 | A3:2 C4 | B3:2 D4 | E4:2 C4 | _ C4:2 | F4:2 D4 | D4:2 B3 | E4:2 C4 | _ B3:2 | A3:3 | F3:2 A3 | E3:2 G3 | _ D3:2"
OVER = "C5:3 | F5:2 A5 | G5:2 E5 | _ E5:2 | F5:3 | D5:2 Bb4 | C#5:2 E5 | _ D5:2"
# ---------- the harmony, one chord a bar ----------
HA = "Dm G F Am  F G E3 Am  Dm G/B A5 G/B  F/A Dm/F C/G D"  # E3, A5: open chords, so the tune alone says which way they lean
HB = "F F/A G Em  Dm Bb C A  F F/A Em/G Am  Bb Gm A Dm"
HT = "Dm G F Am  F G E3 Am  Dm Bb C A  Bb Gm A Dm  Dm G/B A5 G/B  F/A Dm/F C/G D"  # the table: 24 bars, twice
VOICE = {k: v.split() for k, v in {"Dm": "D3 A3 D4 F4", "G": "G2 G3 B3 D4", "G/B": "B2 G3 B3 D4", "F": "F2 A3 C4 F4", "F/A": "A2 F3 A3 C4", "Am": "A2 A3 C4 E4", "C": "C3 G3 C4 E4", "C/E": "E2 G3 C4 E4",
    "C/G": "G2 G3 C4 E4", "Em": "E2 G3 B3 E4", "Em/G": "G2 G3 B3 E4", "Am/C": "C3 A3 C4 E4", "Dm/F": "F2 A3 D4 F4", "Bb": "Bb2 F3 Bb3 D4", "Gm": "G2 G3 Bb3 D4", "A": "A2 E3 A3 C#4", "D": "D3 A3 D4 F#4",
    "D/F#": "F#2 A3 D4 F#4", "A7": "A2 G3 C#4 E4", "E3": "E2 E3 G3 E4", "A5": "A2 E3 A3 E4"}.items()}

PC = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
def midi(s): m = re.match(r"([A-G])([#b]?)(-?\d)$", s); return PC[m[1]] + {"#": 1, "b": -1, "": 0}[m[2]] + 12 * (int(m[3]) + 1)
def notes(text, at=0., tr=0):
    out = []
    for w in text.replace("|", " ").split():
        n, _, d = w.partition(":"); d = float(d or 1)
        if n != "_": out.append((at, d, midi(n) + tr))
        at += d
    return out
def chord(c, tr=0): return [midi(n) + tr for n in VOICE[c]]
def tones(c, lo, hi, tr=0): s = {(m + tr) % 12 for m in chord(c)}; return [m for m in range(lo, hi + 1) if m % 12 in s]
def near(c, want, tr=0): return min(tones(c, 24, 100, tr), key=lambda m: (abs(m - want), m))
def near_pc(c, up, want):
    up = 3 if c == "E3" else up; pc = (chord(c)[0] + up) % 12 if "/" not in c else (midi(re.match("[A-G][#b]?", c)[0] + "2") + up) % 12; return min((m for m in range(30, 96) if m % 12 == pc), key=lambda m: abs(m - want))
def led(chords, start, tr=0):
    """smooth voice leading: each voice goes to the nearest free chord note"""
    out = []; prev = start
    for c in chords:
        pool = tones(c, min(start) - 6, max(start) + 7, tr); cur = []
        for v in prev: m = min([p for p in pool if p not in cur], key=lambda p: abs(p - v)); cur.append(m)
        prev = sorted(cur); out.append(prev)
    return out

class Track:
    """beats in, seconds out. feel(bar) stretches bars; the whole is then fitted to `period` seconds exactly (a multiple of 1/300 s, so a whole number of samples at 44.1 and 48 kHz)."""
    def __init__(s, name, bars, period, gaps=None, feel=None, gap_stretch=1., loop=True, filled=()):
        s.name, s.bars, s.period, s.loop, s.parts, s.cfg = name, bars, period, loop, {}, {}
        s.gaps = [b for b in range(bars) if b % 4 == 3] if gaps is None else gaps
        w = np.ones(bars * 3)
        for b in range(bars): w[b * 3:b * 3 + 3] *= feel(b) if feel else 1
        for b in s.gaps: w[b * 3] *= gap_stretch
        s.grid = np.concatenate([[0], np.cumsum(w)]); s.grid *= period / s.grid[-1]
    def sec(s, beat): n = s.bars * 3; k = np.floor(beat / n); return float(np.interp(beat - k * n, np.arange(n + 1), s.grid) + k * s.period)
    def part(s, name, **cfg): s.cfg[name] = cfg; s.parts.setdefault(name, []); return lambda at, d, m, v, **k: s.parts[name].append(dict(at=at, dur=d, m=m, v=v, **k))
    def line(s, put, ns, v, leg=.97, shape=True, swell=True, **k):
        """a melody: phrases of four bars that rise to their third bar and settle, longer notes a little stronger"""
        for at, d, m in ns:
            x = (at / 3) % 4; sh = (.84 + .16 * np.sin(np.pi * min(1, x / 3.4))) if shape else 1; put(at, d * leg, m, min(1, v * sh * (1.05 if d >= 1.5 else .97) * (1.04 if at % 3 in (0, 1) else .94)), **({"sw": (.7, 1, .62) if d > 1.2 else (.85, 1, .8)} if swell else {}), **k)
    def finish(s):
        """the empty seat: nothing may begin on it, and what is sounding stops before it"""
        for name, ev in s.parts.items():
            for e in ev:
                if s.cfg[name].get("through"): continue
                for b in s.gaps:
                    g = b * 3
                    assert not (g - 1e-6 <= e["at"] < g + 1 - 1e-6), (s.name, name, "plays on the empty beat", b, e)
                    if e["at"] < g < e["at"] + e["dur"]: e["dur"] = g - e["at"] - .04; e["cut"] = True
        return s
    def timed(s, name, lead=0.):
        c = s.cfg[name]; r = np.random.default_rng(zlib.crc32((s.name + name).encode())); out = []; h = c.get("hum", 7) / 1000; lean = 0.
        for e in sorted(s.parts[name], key=lambda e: e["at"]):
            lean = .8 * lean + .2 * r.normal(0, h * 1.6); t = s.sec(e["at"]) + c.get("push", 0) / 1000 + lean + r.normal(0, h * .6); t2 = s.sec(e["at"] + e["dur"])
            o = {k: v for k, v in e.items() if k not in ("at", "dur")}; o.update(t=t + lead, d=max(.04, t2 - s.sec(e["at"])), v=float(np.clip(e["v"] * (1 + r.normal(0, c.get("vhum", .05))), .03, 1)))
            if "s" in e and e.get("cut"): o["cut"] = o["d"]
            else: o.pop("cut", None)
            out.append(o)
        return out

# ---------- hands: ways of playing a chord ----------
def roll(put, at, ms, d, v, spread=.045, **k):
    for i, m in enumerate(ms): put(at + i * spread, d - i * spread, m, v * (.86 + .14 * (i == len(ms) - 1)), **k)
def lute_bar(put, at, c, kind, v, gap=False, tr=0):
    b, t, a, s = chord(c, tr)
    if gap: kind = "gap2" if kind in "bc" else "gap"
    P = dict(a=[(0, 3, b, 1), (1, 1.9, t, .62), (1.03, 1.9, a, .66), (2, 1, t, .5)],
             b=[(0, 3, b, 1), (.5, 1.2, t, .5), (1, 1.5, a, .74), (2, 1, s, .5), (2.5, .5, a, .42)],
             c=[(0, 3, b, 1), (1, 1, t, .66), (1.5, 1, a, .54), (2, 1, s, .6), (2.5, .5, a, .46)],
             d=[(0, 3, b, 1), (1.5, 1.5, a, .55), (2, 1, t, .5)],
             gap=[(1, 2, b, .95), (1.06, 1.9, t, .6), (1.12, 1.9, a, .66), (2, 1, s, .46)], gap2=[(1, 2, b, .9), (1.5, 1.5, t, .5), (2, 1, a, .6), (2.5, .5, s, .46)])[kind]
    for o, d, m, k in P: put(at + o, d, m, v * k)
def harp_bar(put, at, c, v, gap=False, shape=(0, 2, 3, 4, 3, 2), lo=50, tr=0, step=.5):
    T = tones(c, lo, 90, tr); root = chord(c, tr)[0] % 12; i0 = next(i for i, m in enumerate(T) if m % 12 == root)
    for i, k in enumerate(shape):
        o = i * step
        if k is None or (gap and o < 1): continue
        put(at + o, 3 - o, T[i0 + k], v * (1 if i == 0 or (gap and o == 1) else .72 + .1 * (k == max(x for x in shape if x is not None))))
DRUM = dict(  # one line a bar: (beat, stroke, strength)
    A=[[(0, "dum", .8), (1, "tek", .5), (1.5, "brush", .3), (2, "tek", .36)], [(0, "dum", .62), (1, "tek", .55), (2, "dum", .36), (2.5, "brush", .3)],
       [(0, "dum", .74), (.5, "brush", .28), (1, "tek", .46), (1.5, "tek", .32), (2, "tek", .5), (2.25, "ka", .34), (2.5, "ka", .5), (2.75, "ka", .62)], [(1, "dum", .9), (2, "tek", .46), (2.5, "brush", .3)]],
    B=[[(0, "dum", .8), (1, "tek", .42), (2, "dum", .6), (2.5, "brush", .26)], [(0, "tek", .44), (1, "dum", .62), (1.5, "brush", .26), (2, "tek", .5)],
       [(0, "dum", .72), (.5, "tek", .3), (1, "tek", .42), (1.5, "dum", .5), (2, "tek", .5), (2.5, "ka", .62)], [(1, "dum", .86), (1.5, "tek", .34), (2, "tek", .5)]],
    S=[[(0, "dum", .6), (1, "brush", .34)], [(1, "tek", .34), (2, "brush", .26)], [(0, "dum", .5), (1, "brush", .32), (2, "tek", .4), (2.5, "tek", .5)], [(1, "dum", .7)]],
    C=[[(0, "dum", .85), (.5, "tek", .28), (1, "tek", .5), (1.5, "brush", .3), (2, "tek", .42), (2.5, "tek", .3)], [(0, "dum", .7), (.5, "tek", .3), (1, "tek", .56), (1.5, "ka", .3), (2, "dum", .5), (2.5, "tek", .36)],
       [(0, "dum", .8), (.5, "tek", .36), (1, "tek", .5), (1.25, "ka", .3), (1.5, "ka", .42)] + [(2 + i / 6, "ka", .34 + .07 * i) for i in range(6)], [(1, "dum", 1.), (1.5, "tek", .4), (2, "tek", .55), (2.5, "ka", .36)]],
    R=[[(0, "dum", .8), (1, "tek", .46), (1.5, "brush", .34), (2, "tek", .5), (2.5, "brush", .3)], [(0, "dum", .66), (.5, "brush", .28), (1, "tek", .5), (2, "tek", .42), (2.5, "ka", .36)],
       [(0, "dum", .74), (1, "tek", .5), (1.5, "tek", .34), (2, "ka", .5), (2.5, "ka", .62)], [(1, "dum", .88), (1.5, "brush", .34), (2, "tek", .52), (2.5, "brush", .3)]])
def drum4(put, bar, kind, k=1., f0=92):
    for i, l in enumerate(DRUM[kind]):
        for o, st, v in l: put((bar + i) * 3 + o, .9, 0, v * k, s=st, f0=f0)

# ---------- the arrangements ----------
LUTE, LUTE2 = [("lute", 0), ("nylon", -8)], [("lute_far", 0), ("nylon", -9)]
def title():
    t = Track("title", 44, 94.0, feel=lambda b: [1.0, .985, 1.01, 1.03][b % 4] * (1.05 if b in (43,) else 1), gap_stretch=1.10)
    H = "Dm G F Am".split() + HA.split() + HB.split() + HA.split()[8:]
    mel = t.part("melody lute", layers=LUTE, level=-20, pan=-.08, send=-9, push=-6, eq=[(240, -1.5, 1), (2800, 1, .8)])
    acc = t.part("lute", layers=LUTE2, level=-25, pan=.12, send=-9, eq=[(230, -2, 1)])
    pno = t.part("felt piano", layers=[("piano", 0)], level=-27, pan=.18, send=-8, high=2600, eq=[(300, -2, .8)], hum=9)
    hrp = t.part("harp", layers=[("harp", 0)], level=-28, pan=-.36, send=-7, low=90, high=7000, eq=[(260, -2, 1), (2600, 3, .7)], hum=9)
    vdg = t.part("viol", layers=[("cello", 0), ("celli", -9)], level=-22.5, pan=.2, send=-8, high=5200, eq=[(260, -2.5, 1), (2600, -2, 1)], push=8)
    rec = t.part("recorder", layers=[("recorder", 0)], level=-23, pan=-.14, send=-6, low=200, high=8000, push=5)
    cho = t.part("breath", layers=[("ooh", 0), ("choir", -4)], level=-33, pan=0, send=-4, low=130, high=2400)
    dro = t.part("wheel", layers=[("gurdy", 0)], level=-36, pan=-.25, send=-8, high=2600)
    for b, c in enumerate(H):
        at, gap = b * 3, b % 4 == 3; sec = b - 4
        if b < 4: lute_bar(acc, at, c, "bbc."[b] if not gap else "a", .86, gap)
        elif sec < 16: lute_bar(acc, at, c, "adac adbc".replace(" ", "")[sec % 8], .5 if sec < 8 else .56, gap)
        elif sec < 32:
            if gap: roll(pno, at + 1, chord(c), 2, .42)
            else: pno(at, 2.9, chord(c)[0], .5); roll(pno, at + 1, chord(c)[1:3], 1.9, .32)
            harp_bar(hrp, at, c, .5, gap, [(0, 2, 3, 4, 3, 2), (0, 2, 3, 5, 4, 3)][b % 2])
        else: lute_bar(acc, at, c, "cbab"[b % 4], .55, gap); harp_bar(hrp, at, c, .44, gap, (0, None, 3, 4, 5, None) if b % 2 else (0, 2, 3, None, 4, None))
        if 8 <= sec < 16: harp_bar(hrp, at, c, .4, gap, (None, None, 3, 4, 5, None) if b % 2 else (None, None, 4, None, 3, None))
    t.line(mel, notes(THEME, 12), .74, swell=False)
    t.line(pno, notes(A3 + "|" + A4, 36, -12), .34, swell=False)
    for at, d, m in notes("D3:9 | _ D3:2 | D3:9 | _ D3:2 | A2:9 | _ D3:2", 0): (dro(at, d, m, .7), dro(at, d, m + 7, .6)) if at < 12 else None
    t.line(vdg, notes("D3:3 | B2:3 | A2:3 | _ B2:2 | A2:3 | F2:3 | G2:3 | _ D3:2", 36), .4)
    t.line(vdg, notes(MIDDLE, 60, -12), .72)
    t.line(rec, notes(OVER, 84), .5)
    for i, v in enumerate(led(HB.split()[8:], [57, 60, 65])):
        b = 28 + i; gap = b % 4 == 3
        for m in v: cho(b * 3 + gap, 3 - gap, m, .5, sw=(.5, .9, .8))
    t.line(rec, notes(A3 + "|" + A4, 108), .62)
    t.line(vdg, notes("F3:3 | G3:2 D3 | A3:2 E3 | _ G3:2 | A3:3 | F3:2 D3 | E3:2 G3 | _ D3:2", 108), .5)
    return t.finish()

TABLE_BARS, TABLE_SEC = 48, 94.0
def table():
    H = HT.split() * 2
    base = Track("table-base", 48, 94.0); gap = lambda b: b % 4 == 3
    lut = base.part("lute", layers=LUTE2, level=-23, pan=-.16, send=-9, high=9000, eq=[(230, -2, 1)])
    hrp = base.part("harp", layers=[("harp", 0)], level=-25.5, pan=.34, send=-7, low=80, high=8500, eq=[(260, -2, 1), (2600, 3, .7)], hum=9)
    pno = base.part("felt piano", layers=[("piano", 0)], level=-26, pan=.12, send=-7, high=3600, eq=[(300, -2, .8)], hum=10)
    vdg = base.part("viol", layers=[("cello", 0), ("celli", -6)], level=-27, pan=.16, send=-7, high=6000, eq=[(260, -2.5, 1), (2600, -2, 1)])
    rec = base.part("recorder", layers=[("recorder", 0)], level=-27.5, pan=-.24, send=-4, low=200, high=8000)
    cho = base.part("breath", layers=[("ooh", 0), ("choir", -4)], level=-34, send=-3, low=130, high=2000)
    for b, c in enumerate(H):
        at, g = b * 3, gap(b); q = b // 8
        if q in (0, 1, 2, 5): lute_bar(lut, at, c, ["bcba", "abdb", "cbab", 0, 0, "bcab"][q][b % 4], [.58, .5, .58, 0, 0, .6][q], g)
        if q == 3: harp_bar(hrp, at, c, .5, g, (0, 2, None, 3, 4, None) if b % 2 else (0, None, 2, 3, None, 4)); (lut(at + g, 2.5, chord(c)[0], .5))
        if q == 4 and not g: (hrp(at, 3, chord(c)[0], .5), roll(hrp, at + 1, [m + 12 for m in chord(c)[1:3]], 2, .32))
        if q == 4 and g: roll(hrp, at + 1, chord(c), 2, .42)
        if q in (2, 5): harp_bar(hrp, at, c, .36, g, (None, None, 3, None, 4, None) if b % 2 else (None, None, 4, None, None, None))
    # fragments of the tune, with plenty of air between
    base.line(rec, notes("D5:1.5 C5:.5 A4 | Bb4:1.5 A4:.5 F4 | G4:2", 24), .45)
    base.line(hrp, notes("D5 F5 D5 | Bb4 D5 G4 | A4:2", 36), .42, swell=False)
    base.line(pno, notes(A3 + "|" + A4, 48), .5, swell=False); base.line(pno, notes("D4:3 | D4:3 | E4:3 | _ D4:2 | C4:3 | A3:3 | C4:3 | _ A3:2", 48), .26, swell=False)
    base.line(vdg, notes("D3:6 | C3:3 | _ C3:2 | C3:3 | B2:3 | E3:3 | _ A2:2", 0), .42)
    base.line(vdg, notes(A1 + "|" + A2, 72, -12), .62)
    for i, v in enumerate(led(H[32:40], [57, 62, 65])):
        b = 32 + i
        for m in v: cho(b * 3 + gap(b), 3 - gap(b), m, .5, sw=(.5, .9, .8))
    base.line(pno, notes("_:3 | _ D5 F5 | E5:3 | _:3 | _:3 | _ Bb4 D5 | C#5:3 | _ A4:2", 96), .42, swell=False)
    base.line(rec, notes("F5:1.5 E5:.5 C5 | D5:1.5 C5:.5 A4 | G4 A4:.5 G4:.5 E4 | _ F#4:2", 132), .46)
    base.line(vdg, notes("F3:3 | G3:2 D3 | A3:2 E3 | _ G3:2 | A3:3 | F3:2 D3 | E3:2 G3 | _ D3:2", 120), .44)

    pul = Track("table-pulse", 48, 94.0)
    drm = pul.part("frame drum", layers=[("drum", 0)], level=-20.5, comp=(3, 2.5), pan=-.06, send=-11, low=45, high=7500, hum=5, vhum=.07)
    bas = pul.part("plucked bass", layers=[("pizz_bass", 0)], level=-23, pan=.05, send=-13, low=40, high=2600, eq=[(180, -2, 1)])
    cel = pul.part("short bows", layers=[("celli_fast", 0)], level=-24.5, pan=.26, send=-10, low=70, high=4200, eq=[(240, -3, 1), (2800, -2, 1)], vhum=.07)
    vlp = pul.part("plucked violas", layers=[("pizz_violas", 0)], level=-27, pan=-.3, send=-9, low=150, high=5200)
    for i, k in enumerate("AABACC" "ABSSBC"): drum4(drm, i * 4, k)
    for b, c in enumerate(H):
        at, g, x = b * 3, gap(b), b % 4; r = chord(c)[0]; r = r - 12 if r > 45 else r; f = near(c, r + 7); thin = 32 <= b < 40; up = [.72, .8, 1, .85][x]
        if g: bas(at + 1, .9, r, .8); bas(at + 2, .8, f, .55)
        else: bas(at, 1.2, r, .8); bas(at + 2, .8, [f, r, near(c, r + 4), 0][x], .56)
        if not thin:
            R = chord(c)[0]; R = R + 12 if R < 45 else R; F = near(c, R + 7); O = [R, R, F, R, R, F] if b % 2 else [R, F, R, R, F, R]
            for i, m in enumerate(O):
                if g and i < 2: continue
                cel(at + i * .5, .3, m, up * (.95 if i % 2 == 0 else .7), sw=(1, .9, .5))
        if b >= 16 and not thin:
            T = tones(c, 60, 72)[:2]
            for o in ((1, 2) if x in (0, 3) else (1, 1.5, 2.5)):
                for m in T: vlp(at + o, .4, m, .6 * up)

    per = Track("table-peril", 48, 94.0)
    tik = per.part("muted dulcimer", layers=[("dulci", 0), ("pizz_violas", -6)], level=-24, pan=.3, send=-11, low=120, high=5600, eq=[(3200, -3, 1)], hum=4, vhum=.08)
    trm = per.part("shivering violas", layers=[("violas_trem", 0), ("celli_trem", -4)], level=-24, pan=-.28, send=-8, low=110, high=4200, eq=[(2800, -2, 1)])
    hi = per.part("high thread", layers=[("violins_trem", 0)], level=-29, pan=.16, send=-5, low=300, high=5200, eq=[(3000, -3, 1)])
    low = per.part("low swell", layers=[("basses_trem", 0), ("basses", -4)], level=-24, send=-10, low=36, high=1600, eq=[(200, -2, 1)])
    whl = per.part("wheel", layers=[("gurdy", 0)], level=-26, pan=-.1, send=-10, low=110, high=3800, eq=[(2600, -2, 1)])
    big = per.part("great drum", layers=[("bassdrum", 0), ("taiko", -5)], level=-24, send=-9, low=52, high=3600)
    tmp = per.part("kettledrum", layers=[("timpani", 0)], level=-26, pan=.12, send=-8, low=45, high=2600)
    for b, c in enumerate(H):
        at, g, x, q = b * 3, gap(b), b % 4, b // 8; T = tones(c, 55, 72); r = near(c, 62 if b % 8 < 4 else 57); i = T.index(r); f = T[i - 1]; n = r + (1 if (c in ("A", "Am", "Em", "D") or x == 2) and (r + 1) % 12 not in {m % 12 for m in chord(c)} else 2); up = [.55, .7, .95, .7][x]
        cell = [r, f, r, n] if q % 2 == 0 else [r, r + 12 if r < 60 else r, f, r]
        for k in range(12):
            if g and k < 4: continue
            acc = 1 if (k % 3 == 0 if q % 2 == 0 else k % 4 == 0) else .55
            if q == 4 and k % 2: continue
            tik(at + k * .25, .16, cell[k % 4], up * acc)
        fifth = near_pc(c, 7, 64); s0, s1 = [(.25, .45), (.45, .7), (.7, 1), (.3, .2)][x]
        if g: trm(at + 1, 2, fifth, .6, sw=(.7, .5, .3)); trm(at + 1, 2, near(c, 57), .5, sw=(.7, .5, .3))
        else: trm(at, 2, fifth, .8, sw=(s0, (s0 + s1) / 2, s1)); trm(at + 2, 1, fifth + (x == 2), .8, sw=(s1, s1, s1)); trm(at, 3, near(c, 57), .7, sw=(s0, (s0 + s1) / 2, s1))
        R = chord(c)[0]; R = R - 12 if R > 45 else R
        if g: low(at + 1, 2, R, .8, sw=(1, .6, .3)); tmp(at + 1, 1.5, R + 12 if R < 38 else R, .75); big(at + 1, 1.5, 38, .95)
        else: low(at, 3, R, .9, sw=(s0, (s0 + s1) / 2, s1))
        if x == 2:
            for k in range(14): o = 1.2 + 1.72 * (1 - (1 - k / 14) ** 1.25) * .98; big(at + o, .2, 36, .2 + .55 * (k / 13) ** 1.6)
        elif x == 0: big(at, 1, 38, .6)
    for p in range(12):
        both = [m for m in range(74, 88) if m in tones(H[p * 4], 74, 88) and m in tones(H[p * 4 + 1], 74, 88)] or tones(H[p * 4], 76, 86); m = min(both, key=lambda m: abs(m - 80)); m2 = near(H[p * 4 + 2], 82)
        hi(p * 12, 6, m, .8, sw=(.15, .35, .5)); hi(p * 12 + 6, 3, m2, .9, sw=(.5, .8, 1))
    buzz = []
    for b, c in enumerate(H):
        at, g, x = b * 3, gap(b), b % 4; R = chord(c)[0]; R = R + 12 if R < 45 else R; d = 3 - g
        for m in (R, near(c, R + 7)): whl(at + g, d * .995, m, .7, sw=(.8, .9, 1) if not g else (1, .8, .6))
        buzz += [(at + o, .5 + .18 * x) for o in ([(0, 1, 2), (0, 1, 1.5, 2), (0, .5, 1, 1.5, 2, 2.25, 2.5, 2.75), (1, 2, 2.5)][x])]
    per.buzz = buzz
    return [base.finish(), pul.finish(), per.finish()]

def halls():
    """24 bars each, going round twice under the table's 48"""
    H = HT.split(); out = []; gap = lambda b: b % 4 == 3
    t = Track("hall-iron", 24, 47.0)
    anv = t.part("anvil", layers=[("anvil", 0)], level=-25, pan=.3, send=-8, low=150, high=6000, eq=[(3200, -4, .8)], hum=5)
    drm = t.part("low drum", layers=[("taiko", 0), ("bassdrum", -3)], level=-22, pan=-.1, send=-10, low=36, high=2200)
    hrn = t.part("far horns", layers=[("horns", 0)], level=-29, pan=-.3, send=-3, low=80, high=1500)
    for b, c in enumerate(H):
        at, x = b * 3, b % 4; m = near(c, 69) if x != 1 else near(c, 64)
        for o, v in [[(1, .8)], [(1, .6), (2, .42)], [(1, .62), (2, .5), (2.5, .74)], [(1, .95)]][x]: anv(at + o, 1, m, v)
        for o, v, k in [[(0, .8, 40)], [(2, .4, 43)], [(0, .62, 40), (2, .44, 43), (2.5, .6, 43)], [(1, .9, 40)]][x]: drm(at + o, .9, k, v)
        R = near(c, 46)
        if b % 8 >= 4: [hrn(at + (x == 3), 3 - (x == 3), m, .5, sw=(.5, .8, .8) if x < 2 else (.8, 1, .5)) for m in (R, near(c, R + 7))]
    out.append(t.finish())
    t = Track("hall-stone", 24, 47.0)
    bel = t.part("bronze", layers=[("bronze", 0)], level=-27, pan=.24, send=-5, low=90, high=4200)
    far = t.part("far tower", layers=[("churchbell", 0)], level=-31, pan=-.4, send=-1, low=90, high=1800)
    cho = t.part("breathy choir", layers=[("ooh", 0), ("choir", -2)], level=-26, send=-4, low=130, high=2800, eq=[(400, -1.5, 1)])
    air = t.part("breath", layers=[("breath", 0)], level=-34, send=-5, low=300, high=5000)
    for b, (c, v) in enumerate(zip(H, led(H, [57, 62, 65, 69]))):
        at, g, x = b * 3, gap(b), b % 4
        for m in v: cho(at + g, 3 - g, m, .6, sw=[(.3, .6, .75), (.7, .8, .85), (.85, 1, .9), (.7, .6, .35)][x])
        if g: bel(at + 1, 2, near(c, 62 if b % 8 == 3 else 57), .8, pan=.1); air(at - .9, .86, 0, .8)
        if x == 1 and b % 8 == 5: bel(at + 2, 1, near(c, 69), .36, pan=-.2)
        if b % 8 == 0: far(at, 3, near(c, 50), .6)
    out.append(t.finish())
    t = Track("hall-gold", 24, 47.0)
    dul = t.part("dulcimer", layers=[("dulci", 0), ("dulcimer", -3)], level=-24, pan=.28, send=-8, low=160, high=7000, eq=[(3000, -2.5, .8)], hum=6, vhum=.08)
    hrp = t.part("high harp", layers=[("harp", 0)], level=-26.5, pan=-.38, send=-6, low=180, high=7500, hum=8, eq=[(2600, 3, .7)])
    zil = t.part("finger cymbal", layers=[("zill", 0)], level=-35, pan=.1, send=-5, low=900, high=9000)
    for b, c in enumerate(H):
        at, g, x = b * 3, gap(b), b % 4; T = tones(c, 60, 84 if len(tones(c, 60, 84)) > 5 else 92); p = [[0, None, 2, 3, None, 2], [0, 1, 2, None, 3, None], [1, 2, 3, 4, 3, 4], [None, None, 3, 2, 1, None]][x]
        for i, k in enumerate(p):
            if k is not None: dul(at + i * .5, min(.9, 3 - i * .5), T[min(k, len(T) - 1)], .62 if i % 2 == 0 else .42)
        if x == 2: [dul(at + 2 + j / 6, .2, T[4 if j % 2 else 3], .26 + .05 * j) for j in range(1, 6)]
        if g: roll(hrp, at + 1, tones(c, 62, 86)[:6], 1.9, .5, .07)
        elif x == 1: hrp(at + 1, 2, near(c, 81), .4); hrp(at + 1.5, 1.5, near(c, 77), .32)
        if x in (0, 3): zil(at + 2, 1, 86 if c in ("Dm", "G", "G/B", "Bb", "Gm", "D", "Dm/F") else near(c, 88), .5 if x else .36)
    out.append(t.finish()); return out

def campaign():
    U = 2; t = Track("campaign", 52, 87.0, feel=lambda b: [1, .995, 1, 1.005][b % 4]); H = "Dm G F Am".split() + HA.split() + HB.split() + HA.split(); gap = lambda b: b % 4 == 3
    rec = t.part("recorder", layers=[("recorder", 0)], level=-20.5, pan=-.12, send=-8, low=200, high=8500, push=-4)
    gtr = t.part("strummed lute", layers=[("lute", 0), ("nylon", -4)], level=-24, pan=.26, send=-11, low=90, high=7000, eq=[(240, -3, 1)])
    dul = t.part("dulcimer", layers=[("dulci", 0), ("dulcimer", -3)], level=-25.5, pan=-.34, send=-9, low=160, high=7000, eq=[(3000, -2, .8)])
    vdg = t.part("viol", layers=[("cello", 0), ("celli", -7)], level=-22.5, pan=.14, send=-9, high=5000, eq=[(260, -2.5, 1), (2600, -2, 1)], push=6)
    bas = t.part("plucked bass", layers=[("pizz_bass", 0)], level=-23.5, send=-13, low=40, high=2600, eq=[(180, -2, 1)])
    drm = t.part("frame drum", layers=[("drum", 0)], level=-23, pan=-.05, send=-12, low=50, high=8000, hum=5, vhum=.07)
    hrp = t.part("harp", layers=[("harp", 0)], level=-27, pan=-.4, send=-7, low=100, high=7000, eq=[(2600, 3, .7)])
    zil = t.part("finger cymbal", layers=[("zill", 0)], level=-37, pan=.4, send=-8, low=900, high=9000)
    dro = t.part("wheel", layers=[("gurdy", 0)], level=-31, pan=-.2, send=-9, low=90, high=3200)
    for i, k in enumerate("R" "RARA" "SSSB" "RCRC"): drum4(drm, i * 4, k, 1 if i < 5 or i > 8 else .8, 98)
    for b, c in enumerate(H):
        at, g, x = b * 3, gap(b), b % 4; V = chord(c, U); mid = 20 <= b < 36; r = V[0] - 12 if V[0] > 45 else V[0]; nx = chord(H[(b + 1) % 52], U)[0]; nx = nx - 12 if nx > 45 else nx
        if g: bas(at + 1, .9, r, .85); bas(at + 2, .8, near(c, r + 7, U), .6)
        else: bas(at, .95, r, .85); bas(at + 1, .8, near(c, r + (7 if x != 1 else 4), U), .5); bas(at + 2, .8, near(c, (r + nx) / 2 + 3, U) if x != 2 else r, .58)
        k = .62 if not mid else .48
        if not g: gtr(at, 1, V[0], k)
        for o, v, up in ([(1, 1, 0), (2, .7, 0)] if g else [(1, .95, 0), (1.5, .5, 1), (2, .7, 0)] if x != 1 else [(1, .95, 0), (2, .7, 0), (2.5, .5, 1)]): roll(gtr, at + o, V[:0:-1] if up else V[1:], .46 if up else .9, k * v, .022)
        if mid: harp_bar(hrp, at, c, .5, g, (None, None, 3, 4, 5, 4) if b % 2 else (None, None, 3, 4, None, 5), tr=U)
        if b < 4 or b >= 36:
            for m in (52, 59): dro(at + g, 2.99 - g, m, .7)
        if b >= 36 and not g: zil(at + 2, 1, 88, .4)
    orn = lambda ns, every: [n for i, (a, d, m) in enumerate(ns) for n in ([(a, .12, m + (2 if (m - 2) % 12 in (0, 2, 5, 7, 9) else 1)), (a + .12, d - .12, m)] if d >= 1.5 and i % every == 0 and a % 3 == 0 else [(a, d, m)])]
    t.line(rec, orn(notes(THEME, 12, U), 4), .68, leg=.93)
    t.line(dul, notes(A3 + "|" + A4, 36, U), .5, swell=False)
    t.line(vdg, notes(UNDER, 12, U)[12:], .42)
    t.line(vdg, notes(MIDDLE, 60, U - 12), .74)
    t.line(rec, notes(OVER, 84, U), .52)
    t.line(rec, orn(notes(THEME, 108, U), 3), .74, leg=.93); t.line(dul, notes(THEME, 108, U), .55, swell=False); t.line(vdg, notes(UNDER, 108, U), .52)
    return t.finish()

def victory():
    """eight bars that fill the seat, then eight quiet ones that go round"""
    t = Track("victory", 8, 15.6, gaps=[], loop=False, feel=lambda b: [1, 1, 1.02, 1.0, 1, 1, 1.06, 1.45][b]); H = "Dm G/B A5 D D/F# Em/G A D".split()
    W = "D5:1.5 C5:.5 A4 | B4:1.5 A4:.5 G4 | A4 B4 C5 | D5:2 E5 | F#5:1.5 E5:.5 D5 | E5:1.5 D5:.5 B4 | A4 B4 C#5 | D5:3"
    rec = t.part("recorder", layers=[("recorder", 0)], level=-20, pan=-.14, send=-8, low=200, high=8500)
    dul = t.part("dulcimer", layers=[("dulci", 0), ("dulcimer", -3)], level=-21, pan=.3, send=-8, low=150, high=7500, eq=[(3000, -2, .8)])
    lut = t.part("lute", layers=LUTE, level=-22.5, pan=.1, send=-9, eq=[(230, -2, 1)])
    vln = t.part("fiddles", layers=[("violins", 0), ("violas", -3)], level=-22.5, pan=-.3, send=-7, low=180, high=6000, eq=[(2800, -2, 1)])
    vdg = t.part("viol", layers=[("cello", 0), ("celli", -3)], level=-22, pan=.22, send=-8, high=5000, eq=[(260, -2.5, 1)])
    bas = t.part("low strings", layers=[("basses", 0), ("pizz_bass", 0)], level=-23, send=-10, low=36, high=2000)
    cho = t.part("choir", layers=[("choir", 0), ("ooh", -3)], level=-25, send=-4, low=120, high=3600)
    hrn = t.part("horns", layers=[("horns", 0)], level=-24.5, pan=-.2, send=-5, low=80, high=3000)
    drm = t.part("frame drum", layers=[("drum", 0)], level=-22, send=-11, low=50, high=8000)
    big = t.part("great drum", layers=[("bassdrum", 0), ("timpani", -6)], level=-22, send=-8, low=34, high=3000)
    bel = t.part("bell", layers=[("bronze", 0)], level=-25, pan=.2, send=-4, low=120, high=6000)
    hrp = t.part("harp", layers=[("harp", 0)], level=-23, pan=-.34, send=-7, low=70, high=7500, eq=[(2600, 3, .7)])
    early = lambda ns, k: [n for n in ns if (n[0] < 9) == k]
    t.line(rec, early(notes(W), 1), .5); t.line(rec, early(notes(W), 0), .85, shape=False); t.line(dul, early(notes(W), 1), .4, swell=False); t.line(dul, early(notes(W), 0), .75, shape=False, swell=False); t.line(vln, notes(W)[8:], .8, shape=False)
    t.line(vdg, notes("A3:3 | G3:2 D3 | E3:3", 0), .36); t.line(vdg, notes("_:9 | F#3:2 A3 | A3:2 F#3 | B3:2 G3 | E3:2 G3 | F#3:3"), .7, shape=False)
    for b, c in enumerate(H[:8]):
        at = b * 3; V = chord(c); lute_bar(lut, at, c, "babcbcba"[b], .72 if b >= 3 else .5); r = V[0] - 12 if V[0] > 45 else V[0]; f = b >= 3
        bas(at, 2.9 if b != 7 else 3, r, .9 if f else .36)
        if f:
            for m in led(H[3:8], [57, 62, 66, 69])[b - 3]: cho(at, 2.95, m, .8 if b in (3, 7) else .62, sw=(1, .9, .8))
            if b in (3, 4, 7): [hrn(at, 2.9, m, .7, sw=(1, .8, .6)) for m in (near(c, 50), near(c, 57))]
    for i, l in enumerate(DRUM["R"][:2] + [[(0, "dum", .7), (.5, "tek", .4), (1, "tek", .5), (1.5, "ka", .5)] + [(2 + k / 6, "ka", .4 + .08 * k) for k in range(6)]] + [[(0, "dum", 1.), (1, "tek", .5), (1.5, "brush", .4), (2, "tek", .6)]] + DRUM["R"][:2] + [DRUM["A"][2]] + [[(0, "dum", 1.)]]):
        for o, st, v in l: drm(i * 3 + o, .9, 0, v * (1 if i >= 3 else .5 + .1 * i), s=st)
    for k in range(18): big(6 + 1 + k / 9, .2, 38, .15 + .6 * (k / 17) ** 1.8)
    for at in (9, 21): big(at, 2, 38, 1.); bel(at, 3, 74, .9); bel(at, 3, 62, .8)
    roll(hrp, 9, tones("D", 50, 86), 2.5, .7, .03); roll(hrp, 20.55, tones("D", 50, 86), 3, .7, .04)
    return t.finish()
def after():
    """the quiet bars that follow the victory, going round"""
    t = Track("after", 8, 18.0, gaps=[], feel=lambda b: [1, 1, 1.01, 1.02][b % 4]); H = "D G/B D/F# A D/F# G A D".split()
    Q = "A4:1.5 B4:.5 D5 | B4:1.5 A4:.5 G4 | A4 F#4 G4 | E4:3 | F#4:1.5 G4:.5 A4 | G4:1.5 A4:.5 B4 | A4 G4 E4 | D4:3"
    ql = t.part("lute", layers=LUTE2, level=-26.5, pan=.1, send=-8, eq=[(230, -2, 1)]); qh = t.part("harp", layers=[("harp", 0)], level=-25, pan=-.3, send=-6, low=80, high=8000, eq=[(2600, 3, .7)]); qb = t.part("bell", layers=[("bronze", 0)], level=-35, pan=.2, send=-3, low=120, high=3500)
    t.line(qh, notes(Q), .5, swell=False)
    for b, c in enumerate(H): lute_bar(ql, b * 3, c, "badabcda"[b], .5)
    for b, m in ((3, 69), (7, 62)): qb(b * 3, 3, m, .7)
    return t.finish()

def defeat():
    t = Track("defeat", 7, 20.5, gaps=[3, 6], loop=False, feel=lambda b: [1, 1, 1.05, 1.1, 1.05, 1.15, 1.25][b], gap_stretch=1.25); H = "Dm Gm F A Dm/F A Dm".split()
    vdg = t.part("viol", layers=[("cello", 0), ("celli", -9)], level=-20, pan=.1, send=-6, high=4800, eq=[(260, -2.5, 1), (2600, -2, 1)])
    pno = t.part("felt piano", layers=[("piano", 0)], level=-23, pan=-.14, send=-6, high=2400, eq=[(300, -2, .8)], hum=12)
    lut = t.part("lute", layers=LUTE, level=-27, pan=.2, send=-10); drm = t.part("frame drum", layers=[("drum", 0)], level=-29, pan=-.2, send=-9, low=50, high=5000)
    t.line(vdg, notes("D4:1.5 C4:.5 A3 | Bb3:1.5 A3:.5 G3 | A3 F3 G3 | _ E3:2 | F3:1.5 G3:.5 A3 | G3:2 E3"), .75)
    for b, c in enumerate(H[:6]):
        g = b == 3; V = chord(c); pno(b * 3 + g, 2.9 - g, V[0], .5); roll(pno, b * 3 + 1 + g * .5, V[1:], 1.9 - g * .5, .34, .06)
    roll(lut, 19, [50, 57, 62], 2, .8, .03)                     # the last note comes late, alone
    drm(20, .5, 0, .5, s="tek")                                 # and somebody taps the empty chair
    return t.finish()

def all_tracks(): return [title(), *table(), *halls(), campaign(), victory(), defeat()]

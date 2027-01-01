"""THE WINDING STAIR. The music of Empty Thrones, written down.

It climbs. One guitar, picked with the fingers, over a bass that walks down by half steps (a lament bass, as old as the lute). Then recorders.
Then an electric twelve-string, and a bass guitar. Then, late, the drums. Then everything, and a lead guitar that won't wait any longer.
E minor, four in a bar. The tune, the picking, the harmony and the solo are this game's own.

Tunes:  "E4:1.5 G4:.5 B4:2 | ..." is pitch:beats; _ is a rest; | is only for reading. For the lead: ^2 bent up to the note from 2 semitones under it, ~ vibrato, / slurred on.
Hands:  a chord is six frets, low string first ("x32000"). A picked bar is eight eighths, each the strings that sound (6 low … 1 high); 1:3 puts that string on fret 3."""
import re, zlib, numpy as np
from samples import midi
OPEN = [40, 45, 50, 55, 59, 64]
CH = {k: [None if c == "x" else int(c, 16) for c in v] for k, v in dict(zip("Em Em7 Em9 B/D# G/D A/C# Cmaj7 C G/B Am9 Am Am7 D/F# D Dsus G Bsus B7 E A Asus C#m7 Cadd9".split(),
    "022000 022030 024000 xx1442 xx0433 x4x220 x32000 x32010 x20033 x02410 x02210 x02010 2x0232 xx0232 xx0233 320033 x24452 x21202 022100 x02220 x02230 x46454 x32030".split())).items()}
# higher up the neck, for the twelve-string
HI = {k: [None if c == "x" else int(c, 16) for c in v] for k, v in dict(zip("Em Em7 B/D# G/D A/C# Cmaj7 C G/B Am9 Am Am7 D/F# D Dsus G Bsus B7 E A C#m7 Cadd9".split(),
    "xx9987 xx9787 xx9877 xxC787 xxB99x xxA987 xxA988 xx9787 xx7557 xx7555 xx7555 xx7775 xxC000 xx7785 xx5433 xx9977 xx7877 xx9997 xx7655 xx6454 xxA788".split())).items()}
HI["A/C#"] = [None, None, 11, 9, 10, 9]; HI["G/D"] = [None, None, 12, 12, 12, 10]; HI["D"] = [None, None, 12, 11, 10, 10]; HI["G/B"] = [None, None, 9, 7, 8, 7]
def notes_of(shape): return [(s, OPEN[s] + f) for s, f in enumerate(shape) if f is not None]
def root(c): return midi((c.split("/")[1] if "/" in c else re.match("[A-G][#b]?", c)[0]).rstrip("h") + "2")
def pcs(c): return {m % 12 for _, m in notes_of(CH[c])}

# ---------- the stair: sixteen bars ----------
HA = "Em B/D# G/D A/C# Cmaj7 G/B Am9 D/F#".split(); HB = "C G Am Em C D Am7 Bsus,B7".split(); STAIR = HA + HB
TA = "E4:1.5 G4:.5 B4:2 | A4:1.5 G4:.5 F#4:2 | G4 B4 D5:2 | C#5:1.5 B4:.5 A4:2 | G4:1.5 A4:.5 B4 E5 | D5:2 B4:2 | C5:1.5 B4:.5 A4 E4 | F#4:3 _"
TB = "E5:2 D5 C5 | B4:2.5 G4:.5 A4:.5 B4:.5 | C5:2 B4 A4 | G4:1.5 F#4:.5 E4:2 | E4 G4 C5:1.5 B4:.5 | A4:1.5 B4:.5 D5:2 | C5:1.5 B4:.5 A4 G4 | F#4:1.5 E4:.5 D#4:2"
# the solo over it
SOLO = """E5^2~:1.5 D5:.25 B4/:.25 G4:.5 A4:.5 B4~ | F#5^2~:1.5 D#5:.5 B4:.5 A4:.5 F#4 | G4:.25 A4/:.25 B4:.25 D5:.25 G5~:2 F#5:.5 D5:.5 | E5:.5 C#5/:.25 B4:.25 A4~:1.5 A4:.25 B4:.25 C#5:.5 E5:.5
G5^1~:2 E5:.25 D5/:.25 B4:.25 G4:.25 B4:.5 E5:.5 | D5~:1.5 B4:.25 D5:.25 G5:.5 B5^1~:1.5 | A5^2:.75 G5:.25 E5/:.25 D5:.25 C5:.25 A4:.25 C5:.25 D5/:.25 E5:.5 A4~ | F#5^2~:2.5 _:.5 A4:.25 B4/:.25 D5:.25 F#5:.25
G5^1:.5 E5:.25 G5:.25 G5^1:.5 E5:.25 G5:.25 G5:.25 E5/:.25 D5:.25 E5/:.25 C5:.25 D5/:.25 E5:.25 G5:.25 | B5^2~:2 A5:.25 G5/:.25 D5:.25 B4:.25 D5:.5 G5:.5 | A5:.25 G5/:.25 E5:.25 C5:.25 E5:.25 D5/:.25 C5:.25 A4:.25 C5:.5 E5:.5 A5~ | B5^2~:3 G5:.5 E5:.5
C6^1~:1.5 B5:.25 G5/:.25 E5:.5 G5:.5 B5 | A5~:1.5 F#5:.25 A5/:.25 D6^2~:2 | C6:.25 B5/:.25 A5:.25 G5:.25 E5:.25 G5/:.25 E5:.25 D5:.25 C5:.25 D5/:.25 C5:.25 A4:.25 G4:.25 A4/:.25 C5:.25 E5:.25 | F#5^2~:1.5 E5:.5 D#5~:2"""
# before it has the floor: short answers
CALLS = {3: "_:2 E4:.25 A4/:.25 B4:.25 C#5:.25 E5^2~:1", 4: "_:4", 7: "_:1.5 A4:.25 B4/:.25 D5:.5 F#5^2~:1.5", 11: "_:1 G4:.25 A4/:.25 B4:.5 D5:.5 E5^2~:1.5", 13: "_:2 F#5^2:.5 D5:.5 A4~:1", 14: "C5:.25 D5/:.25 E5:.5 G5^2~:1.5 E5:.5 D5:.5 C5:.5", 15: "B4~:2 D#5:.5 F#5:.5 A5^2~:1"}
TWINS = "G5:2 F#5:1 E5:1 | D5:3 B4 | C5:2 D5 E5 | B4:3 _"      # bars 9-12: two guitars, a third apart

# ---------- the road: sixteen bars, for the campaign map ----------
RA = "G D/F# Em Em7 C G/B Am7 D".split(); RB = "Em D Cadd9 G/B Am7 Em C Dsus,D".split(); ROAD = RA + RB
MA = "D5:1.5 B4:.5 G4 A4 | F#4:2 A4:2 | G4:1.5 A4:.5 B4 D5 | B4:3 _ | E5:1.5 D5:.5 C5 G4 | B4:2 D5:2 | C5 B4 A4 G4 | A4:3 _"
MB = "B4 E5:2 D5 | F#5:1.5 E5:.5 D5:2 | E5:1.5 D5:.5 C5 E5 | D5:3 B4 | C5:1.5 B4:.5 A4 C5 | B4:1.5 A4:.5 G4:2 | E4 G4 C5 E5 | D5:3 _"

def line(text, at=0., tr=0):
    """-> [(beat, beats, midi, extras)]"""
    out = []
    for w in text.replace("|", " ").split():
        m = re.match(r"(_|[A-G][#b]?\d)(?:\^(\d))?(~)?(/)?(?::([\d.]+))?$", w); assert m, w; d = float(m[5] or 1)
        if m[1] != "_": k = {}; m[2] and k.update(bend=(float(m[2]), .16)); m[3] and k.update(vib=34); m[4] and k.update(slur=True); out.append((at, d, midi(m[1]) + tr, k))
        at += d
    return out
def beats(text): return sum(float((w.split(":") + ["1"])[1]) for w in text.replace("|", " ").split())
for n, t, b in (("TA", TA, 32), ("TB", TB, 32), ("SOLO", SOLO, 64), ("MA", MA, 32), ("MB", MB, 32), ("TWINS", TWINS, 16), *((f"call {k}", v, 4) for k, v in CALLS.items())):
    assert all(abs(beats(x) - 4) < 1e-9 for x in re.split(r"\||\n", t) if x.strip()) and abs(beats(t) - b) < 1e-9, (n, [beats(x) for x in re.split(r"\||\n", t)])

class Track:
    """beats in, seconds out. `bar` seconds a bar (a multiple of 1/300 s: a whole number of samples at 44.1 and 48 kHz)"""
    def __init__(s, name, bars, bar, loop=True, feel=None):
        s.name, s.bars, s.loop, s.parts, s.cfg = name, bars, loop, {}, {}; w = np.ones(bars * 4) * bar / 4
        if feel: w = np.array([bar / 4 * feel(b // 4, b % 4) for b in range(bars * 4)])
        s.grid = np.concatenate([[0], np.cumsum(w)]); s.period = bars * bar if loop else float(s.grid[-1])
        if loop: s.grid *= s.period / s.grid[-1]
    def sec(s, b): n = s.bars * 4; k = np.floor(b / n); return float(np.interp(b - k * n, np.arange(n + 1), s.grid) + k * s.grid[-1])
    def part(s, name, who, hum=6, vhum=.06, push=0, **strip): s.cfg[name] = dict(who=who, hum=hum, vhum=vhum, push=push, strip=strip); ev = s.parts.setdefault(name, []); return lambda at, d, m, v, **k: ev.append(dict(at=at, dur=d, m=m, v=v, **k))
    def timed(s, name, lead):
        """the hand drifts a few thousandths ahead and behind, and comes back; no two strokes weigh the same"""
        c = s.cfg[name]; r = np.random.default_rng(zlib.crc32((s.name + name).encode())); out = []; lean = 0.; h = c["hum"] / 1000; last = None
        for e in sorted(s.parts[name], key=lambda e: e["at"]):
            if last is None or e["at"] - last > .06: lean = .75 * lean + r.normal(0, h * .6); last = e["at"]
            o = {k: v for k, v in e.items() if k not in ("at", "dur")}; t = s.sec(e["at"]); o.update(t=max(.01, t + lean + c["push"] / 1000 + r.normal(0, h * .25) + lead), d=max(.03, s.sec(e["at"] + e["dur"]) - t), v=float(np.clip(e["v"] * (1 + r.normal(0, c["vhum"])), .05, 1))); out.append(o)
        return out

# ---------- hands ----------
def halves(c): return c.split(",") if "," in c else [c]
def pick(put, bar, chord, pattern, v=.5, book=CH, ring=True):
    """eight eighths; the thumb a little heavier, the top string singing"""
    cs = halves(chord); toks = pattern.split(); assert len(toks) == 8, pattern; at = bar * 4
    for i, t in enumerate(toks):
        if t == "-": continue
        shape = book[cs[i * len(cs) // 8]]; end = at + (4 if len(cs) == 1 else 2 * (1 + i // 4)); t, _, f = t.partition(":")
        for q, ch in enumerate(t):
            s = 6 - int(ch); fr = int(f) if f and q == len(t) - 1 else shape[s]
            if fr is None: continue
            put(at + i * .5 + q * .012, end - at - i * .5 + (.1 if ring else 0), OPEN[s] + fr, v * (1.12 if s < 3 and i in (0, 4) else 1.06 if s == 5 else .88) * (1.04 if i % 4 == 0 else .97), s=s)
def strum(put, at, chord, v, d=1., up=False, spread=.03, book=CH, strings=None):
    ns = notes_of(book[chord]); ns = ns if strings is None else [n for n in ns if n[0] in strings]; ns = ns[::-1][:4] if up else ns
    for i, (s, m) in enumerate(ns): put(at + i * spread * (.7 if up else 1), d - i * spread, m, v * (.8 if up else 1) * (1 - .035 * i if up else .9 + .02 * i), s=s)
def strums(put, bar, chord, pattern, v=.5, book=CH):
    """sixteen sixteenths: D U strokes, d u lighter, x choked, . let ring"""
    cs = halves(chord); hits = [i for i, c in enumerate(pattern) if c != "."] + [16]
    for a, b in zip(hits, hits[1:]): c = pattern[a]; ch = cs[a * len(cs) // 16]; strum(put, bar * 4 + a / 4, ch, v * dict(D=1., U=.9, d=.68, u=.62, x=.5)[c], .07 if c == "x" else max(.2, (b - a) / 4), c in "Uu", .02 if c in "DU" else .014, book)
def sing(put, ns, v, leg=1., swell=True):
    """phrases of four bars that rise to their third and settle"""
    for i, (at, d, m, k) in enumerate(ns):
        x = (at / 4) % 4; near = i and abs(ns[i - 1][0] + ns[i - 1][1] - at) < .01; k = dict(k)
        if swell and near and d <= .5 and abs(m - ns[i - 1][2]) <= 4: k["slur"] = True
        put(at, d * leg, m, v * ((.86 + .14 * np.sin(np.pi * min(1, x / 3.5))) if swell else 1) * (1.04 if at % 2 == 0 else .97), **k)
def second(ns, chords, lo=3, hi=9, sign=1):
    """a second voice: the nearest chord note a third to a sixth away"""
    out = []; last = None
    for at, d, m, k in ns:
        c = halves(chords[int(at // 4) % len(chords)]); c = c[int(at % 4 * len(c) // 4)]; pool = [m + sign * i for i in range(lo, hi + 1) if (m + sign * i) % 12 in pcs(c)] or [m + sign * 12]; q = min(pool, key=lambda p: abs(p - m) + .6 * abs(p - (last or p))); last = q; out.append((at, d, q, k))
    return out
def led(chords, start, lo=50, hi=84):
    """smooth voice leading: each voice goes to the nearest free chord note"""
    out = []; prev = list(start)
    for c in chords:
        pool = [m for m in range(lo, hi) if m % 12 in pcs(c)]; cur = []
        for v in prev: cur.append(min([p for p in pool if p not in cur], key=lambda p: abs(p - v)))
        prev = sorted(cur); out.append(prev)
    return out
def pad(t, puts, chords, bar0, start, v):
    """held chords, one voice to a player; a note that stays is not played again"""
    V = []
    for b, c in enumerate(chords):
        for h, x in enumerate(halves(c)): V.append((bar0 * 4 + b * 4 + h * 2, 4 / len(halves(c)), x))
    L = led([x for *_, x in V], start)
    for k, put in enumerate(puts):
        i = 0
        while i < len(V):
            at, d, _ = V[i]; j = i + 1
            while j < len(V) and L[j][k] == L[i][k] and V[j][0] + V[j][1] - at <= 8: d += V[j][1]; j += 1
            put(at, d * .97, L[i][k], v * (.9 + .1 * np.sin(i * 1.3))); i = j
def bassline(put, bar, chord, nxt, kind, v):
    cs = halves(chord); r = root(cs[0]) - 12; r = r + 12 if r < 28 else r; n = root(halves(nxt)[0]) - 12; n = n + 12 if n < 28 else n; five = r + 7 if r + 7 <= 47 else r - 5; five = five if five % 12 in pcs(cs[0]) else r + 12; step = next(q for q in ((n + 1, n + 2) if r > n else (n - 2, n - 1)) if q % 12 in (4, 6, 7, 9, 11, 0, 2)); step += 12 * (step < 28); at = bar * 4
    if len(cs) == 2: put(at, 1.9, r, v); put(at + 2, 1.4, r, v * .95); put(at + 3.5, .5, step, v * .8); return
    P = dict(long=[(0, 2.9, r, 1), (3, .95, five, .72)], walk=[(0, 1.4, r, 1), (1.5, .45, r, .7), (2, .95, five, .82), (3, .95, step, .78)], sync=[(0, .7, r, 1), (.75, .7, r, .78), (1.5, .45, r + 12, .8), (2, .95, r, .95), (3, .45, five, .8), (3.5, .45, step, .82)],
             gallop=[(0, .45, r, 1), (.5, .22, r, .7), (.75, .22, r, .76), (1, .45, r, .86), (1.5, .45, r + 12 if r + 12 <= 52 else r, .8), (2, .45, r, .97), (2.5, .22, r, .7), (2.75, .22, r, .76), (3, .45, five, .86), (3.5, .45, step, .86)])[kind]
    for o, d, m, k in P: put(at + o, d, m, v * k)
# one bar of the kit: sixteen sixteenths for each piece; 1-9 is how hard
GROOVE = dict(
    half=dict(kick="7.....5.........", stick="........6.......", hh="5...3...5...3..."), soft=dict(kick="7.....5..5......", stick="....6.......6...", hh="5.3.4.3.5.3.4.3."),
    main=dict(kick="9.....6.8.......", snare="....8.......8...", ghost=".......2.2.....2", hh="6.4.5.4.6.4.5.4."), push=dict(kick="9..6..7...8.....", snare="....8.......8...", ghost=".......2.2.....3", hh="6.4.5.4.6.4.5.4."),
    ride=dict(kick="9.....7.8..6....", snare="....9.......9...", ghost=".......2.3.....2", ride="6.4.6.4.6.4.6.4.", pedal="....4.......4..."),
    fill=dict(kick="9.....6.8.......", snare="....8...7.56....", tom="............8.7.", floor="..............89"[:16], hh="6.4.5.4........."),
    roll=dict(kick="9.....6.8...8...", snare="....8...6789....", tom="............887.", floor=".............. 9".replace(" ", "8"), hh="6.4.5.4........."),
    trip=dict(kick="9..7..8.9..7..8.", snare="....9..5....9..5", hho="7...6...7...6..."))
def groove(put, bar, kind, v=1.):
    for p, row in GROOVE[kind].items():
        for i, c in enumerate(row):
            if c not in ". ": put(bar * 4 + i / 4, .5, 0, min(1, int(c) / 9 * v), s=p)

# ---------- strips ----------
STEEL = dict(low=75, eq=[(230, -3.5, .9), (520, -1.5, 1), (4800, 5, .7)], air=7, comp=(3, 2, 20), plate_=-15, booth_=-12)
WOOD = dict(low=190, eq=[(900, -1, .8), (3200, 4, .7)], high=14000, plate_=-9, booth_=-13)
TWELVE = dict(low=130, eq=[(450, -2, .8), (3200, 2, .8)], air=3, comp=(3, 2), plate_=-13, booth_=-16)
LOW = dict(low=35, high=7000, eq=[(260, -2.5, 1), (1000, 6, .7)], plate_=-40, booth_=-22)
CRUNCH = dict(low=85, high=9500, eq=[(240, -1.5, 1), (2400, 1, .9)], plate_=-20, booth_=-13)
SOLOIST = dict(low=160, high=9500, eq=[(800, 1, .8), (3000, 1, 1)], comp=(4, 2), plate_=-11, booth_=-18)

# ---------- the arrangements ----------
# the intro figure, bar by bar: the thumb walks down while the top string climbs
P1 = ["64 3 2 1 3 2 1:3 2", "4 3 2 1 2 3 1 2", "4 3 2 1 3 2 1:7 2", "5 3 2 1 2 3 1:5 2", "5 4 3 2 1 2 1:3 3", "5 3 2 1 2 3 1 2", "5 4 3 2 1 2 3 4", "6 4 3 2 1 2 3 2"]
P2 = ["5 4 3 2 1 2 3 2", "6 4 3 2 1 2 3 2", "5 4 3 2 1 2 1:3 2", "6 4 3 2 1 3 2 3", "5 4 3 2 1:3 2 1 2", "4 3 2 1 2 3 1:3 2", "5 4 3 2 1 2 3 4", "5 4 3 2 5 4 3 2"]
P3 = ["61 3 2 4 1:3 3 2 1:7", "41 3 2 1 3 2 1:5 2", "41 3 2 1:7 3 2 1:3 2", "51 3 2 1:5 2 3 1:0 2", "51 4 3 2 1:3 2 1:0 3", "51 3 2 1 2 3 1:7 2", "52 4 3 1 2 4 3 1", "61 4 3 2 1:5 3 2 3"]
P4 = ["51 4 3 2 1:3 2 3 1", "61 4 3 2 1 2 3 2", "51 4 3 2 1:5 2 1:3 2", "61 4 3 2 1:3 2 3 1:2", "51 4 3 2 1:3 2 3 2", "41 3 2 1:5 2 3 1:2 2", "52 4 3 1 2 4 3 2", "51 4 3 2 51 4 3 2"]
def rig(t):
    """the same players in every room"""
    return dict(steel=lambda n="steel", pan=0., level=-20, **k: t.part(n, ("steel", 1 + len(n)), level=level, pan=pan, **{**STEEL, **k}), rec=lambda size, pan, level, **k: t.part("recorder " + size.lower(), ("rec", size), hum=9, level=level, pan=pan, **{**WOOD, **k}),
        twelve=lambda pan=.0, level=-22, **k: t.part("twelve-string", ("twelve", 3), level=level, pan=pan, **{**TWELVE, **k}), bass=lambda level=-20, style="Finger", drive=7, **k: t.part("bass", ("bass", style, drive), hum=5, push=4, level=level, **{**LOW, **k}),
        kit=lambda level=-17, n="kit", room=-6, **k: t.part(n, ("kit", 5), hum=4, vhum=.07, push=3, level=level, room=room, **k), crunch=lambda side, level=-19, drive=25, **k: t.part(f"crunch {'left' if side < 0 else 'right'}", ("rhythm", 7 + side, drive), hum=6, level=level, pan=side * .82, **{**CRUNCH, **k}),
        lead=lambda n="lead", pan=.05, level=-17, drive=31, **k: t.part(n, ("lead", len(n), drive), hum=7, level=level, pan=pan, **{**SOLOIST, **k}))
def title():
    """the whole climb in two minutes, and back to one guitar"""
    t = Track("title", 38, 3.1, feel=lambda b, q: 1.0 if 10 <= b < 34 else 1.015 if b < 10 else 1.02 + .012 * (b - 34)); R = rig(t); g = R["steel"](level=-21.5); H = ["Em", "Em9"] + HA + HA + HB + HA
    for b, p in enumerate(["6 4 3 2 1 2 3 2", "6 4 3 2 1 2 4 3"] + P1 + P3): pick(g, b, H[b], p, .42 if b < 10 else .46)
    for b in range(8): pick(g, 18 + b, HB[b], P2[b], .52)
    for b in range(8): pick(g, 26 + b, HA[b], P3[b], .56)
    for b, (c, p) in enumerate(zip(["Cmaj7", "G/B", "Am9", "Bsus,B7"], [P1[4], P1[5], P1[6], P2[7]])): pick(g, 34 + b, c, p, .5 - .03 * b)
    ten, alt, low, sop = R["rec"]("Tenor", -.2, -26), R["rec"]("Alto", .28, -28.5), R["rec"]("Bass", .05, -31), R["rec"]("Soprano", .42, -31)
    A = line(TA, 40); sing(ten, A, .74); sing(alt, second([n for n in A if n[1] >= 1], ["Em", "Em"] + HA + HA), .6); pad(t, [low], HA, 10, [55], .6)
    B = line(TB, 72); sing(alt, B, .7); sing(ten, second(B, H, 3, 9, -1), .6); pad(t, [low], HB, 18, [55], .6)
    tw = R["twelve"](.34, -23.5)
    for b in range(8): pick(tw, 18 + b, HB[b], "- 1 2 3 1 2 3 1" if b % 2 else "4 1 2 3 1 2 3 1", .5, HI)
    for b in range(8): strum(tw, (26 + b) * 4, HA[b], .58, 2, book=HI); strum(tw, (26 + b) * 4 + 2, HA[b], .46, 2, book=HI, spread=.05)
    bs = R["bass"](-20.5)
    for b in range(16): bassline(bs, 18 + b, H[18 + b], H[19 + b] if b < 15 else "C", "long" if b < 8 else "walk", .62 if b < 8 else .7)
    for n, pan in (("strum left", -.7), ("strum right", .7)):
        s = R["steel"](n, pan, -23.5, eq=[(250, -5, .8), (5000, 5, .7)], low=130)
        for b in range(8): strums(s, 26 + b, HA[b], "D...d.u...d.d.u." if b % 2 else "D...d.ud..d.d.u.", .58)
    k = R["kit"](-18, room=-5)
    for b in range(8): groove(k, 26 + b, ["soft", "soft", "main", "soft", "main", "main", "main", "fill"][b], .8)
    k(26 * 4, 1, 0, .55, s="crash"); k(34 * 4, 1, 0, .5, s="crash"); k(34 * 4, 1, 0, .8, s="kick"); R_ = R["lead"](level=-18.5, drive=22, pan=.1)
    sing(R_, [(a, d, m, {**k_, **({"vib": 30} if d >= 1 else {})}) for a, d, m, k_ in line(TA, 104, 12)], .8, swell=False); sing(sop, line("B5:2 A5 G5 | F#5:3 _", 136), .5)
    return t
def table():
    """one stair, four landings. The same 32 bars, four recordings that fit on top of each other: calm, stir, drive, blaze"""
    H = STAIR * 2; N, BAR = 32, 2.9
    a = Track("table-calm", N, BAR); R = rig(a); g = R["steel"](level=-21)
    for b in range(N): pick(g, b, H[b], (P1 + P2 + P3 + P4)[b], .5 if b % 16 < 8 else .54)
    ten, alt, low = R["rec"]("Tenor", -.22, -27), R["rec"]("Alto", .3, -29.5), R["rec"]("Bass", .08, -31)
    pad(a, [low, ten, alt], HA[4:], 4, [55, 64, 71], .5); B = line(TB, 32); sing(ten, B, .7); pad(a, [low], HB, 8, [55], .6); sing(alt, second(line(TB, 32), H)[13:], .55)
    A = line(TA, 64); sing(ten, A, .72); sing(alt, second([n for n in A if n[1] >= 1], H), .55); pad(a, [low], HA, 16, [55], .6); sing(alt, line("_:4 | _:2 D5 B4 | C5:3 _ | _:4 | E5:2 D5 C5 | D5:3 _ | _:4 | _:4", 96), .6)
    s = Track("table-stir", N, BAR); R = rig(s); tw = R["twelve"](.3, -21); bs = R["bass"](-20.5)
    for b in range(N):
        if b < 16 or b % 4 == 3: pick(tw, b, H[b], ["4 1 2 3 1 2 3 1", "- 2 3 1 2 3 1 2"][b % 2], .52, HI)
        else: strum(tw, b * 4, halves(H[b])[0], .6, 1.5, book=HI); strum(tw, b * 4 + 1.5, halves(H[b])[0], .46, 1.5, True, book=HI); strum(tw, b * 4 + 3, halves(H[b])[-1], .5, 1, book=HI)
        bassline(bs, b, H[b], H[(b + 1) % N], ["long", "walk", "walk", "walk"][b // 8], .68)
    el = R["lead"]("swells", -.35, -28.5, 9, plate_=-7)
    for b in range(0, N, 2): m = led([halves(H[b])[0]], [71])[0][0]; el(b * 4 + 1, 2.8, m, .5, vib=22)
    d = Track("table-drive", N, BAR); R = rig(d); k = R["kit"](-17.5)
    for b in range(N): groove(k, b, ["main", "push", "main", "push", "main", "push", "main", "fill", "push", "main", "push", "main", "push", "main", "push", "roll", "main", "push", "main", "push", "main", "push", "main", "fill", "push", "push", "push", "push", "push", "push", "push", "roll"][b])
    for b in (0, 8, 16, 24): k(b * 4, 1, 0, .8, s="crash")
    for n, pan in (("strum left", -.8), ("strum right", .8)):
        q = R["steel"](n, pan, -22.5, eq=[(250, -5, .8), (5000, 5, .7)], low=130)
        for b in range(N): strums(q, b, H[b], ["D...d.ud..d.D.u.", "D..ud.ud..ud.udu"][b % 2], .62)
    z = Track("table-blaze", N, BAR); R = rig(z)
    for side in (-1, 1):
        c = R["crunch"](side, -18.5)
        for b in range(N): riff(c, b, H[b], "chug" if b % 16 < 8 else "ring", .85)
    L = R["lead"](level=-17); L2 = R["lead"]("lead two", -.4, -20.5)
    for b, x in CALLS.items(): sing(L, line(x, b * 4), .88, swell=False)
    W = line(TWINS, 32); W = [n for n in W if n[0] < 45]; vib = lambda ns: [(p, q, m, {**k_, "vib": 30} if q >= 1 else k_) for p, q, m, k_ in ns]; sing(L, vib(W), .8, swell=False); sing(L2, vib(second(W, H, 3, 6, -1)), .8, swell=False)
    sing(L, line(SOLO.replace("\n", " | "), 64), .9, swell=False); k = R["kit"](-20.5, "cymbals", room=-9)
    for b in range(N):
        for q in range(4): k(b * 4 + q, .5, 0, .62 if q % 2 == 0 else .5, s="ride" if b % 16 < 8 else "hho")
        if b % 4 == 0 or b % 16 in (13, 14, 15): k(b * 4, 1, 0, .9, s="crash")
        if b % 8 == 7: [k(b * 4 + 2 + i / 4, .3, 0, .55 + .05 * i, s="tom" if i < 4 else "floor") for i in range(8)]
        else: k(b * 4, .5, 0, .8, s="floor"); k(b * 4 + 2.5, .5, 0, .6, s="floor")
    bs = R["bass"](-20.5, "Pick", 14)
    for b in range(N): bassline(bs, b, H[b], H[(b + 1) % N], "gallop" if b % 16 >= 8 else "sync", .9)
    return [a, s, d, z]
FIVE = {k: [(0 if r + o < 45 else 1 if r + o < 50 else 2 if r + o < 55 else 3, r + o) for o in (0, 7, 12)] for k, r in dict(Em=40, D=50, C=48, G=43, Am=45, Am7=45, Am9=45, Cmaj7=48, Bsus=47, B7=47, E=40, A=45, Cadd9=48).items()}
FIVE = {k: [(i, m) for i, (_, m) in zip(([0, 1, 2] if v[0][1] < 45 else [1, 2, 3] if v[0][1] < 50 else [2, 3, 4]), v)] for k, v in FIVE.items()}
FIVE.update({"B/D#": [(1, 51 - 0), (2, 54), (3, 59)], "G/D": [(1, 50), (2, 55), (3, 59)], "A/C#": [(1, 49), (2, 52), (3, 57)], "G/B": [(1, 47), (2, 50), (3, 55)], "D/F#": [(0, 42), (1, 45), (2, 50)], "Dsus": [(2, 50), (3, 57), (4, 62)], "Em7": [(0, 40), (1, 47), (2, 52)]})
def riff(put, bar, chord, kind, v):
    """two fingers and the heel of the hand"""
    cs = halves(chord); at = bar * 4
    P = dict(chug=[(0, .7, 1, 0), (.75, .2, .7, 1), (1, .2, .74, 1), (1.5, .45, .9, 0), (2, .2, .76, 1), (2.25, .2, .68, 1), (2.5, .45, .95, 0), (3, .2, .76, 1), (3.25, .2, .7, 1), (3.5, .45, .92, 0)], ring=[(0, 1.45, 1, 0), (1.5, .45, .85, 0), (2, .95, .95, 0), (3, .45, .85, 0), (3.5, .45, .9, 0)], hold=[(0, 3.9, 1, 0)])[kind]
    for o, d, k, mute in P:
        ns = FIVE[cs[int(o * len(cs) // 4)]]
        for i, (s, m) in enumerate(ns[:1 if mute else 3]): put(at + o + i * .006, d, m, v * k, s=s, **({"mute": True} if mute else {}))
def halls():
    """the three halls of the campaign lean on one colour each; 16 bars, twice round for the table's 32"""
    i = Track("hall-iron", 16, 2.9); R = rig(i); k = R["kit"](-19, "toms", room=-2); c = R["crunch"](-1, -24, 22, plate_=-10); c2 = R["crunch"](1, -24, 22, plate_=-10)
    for b in range(16):
        for o, v in ((0, .8), (1.5, .5), (2, .66), (3.5, .45)) if b % 4 != 3 else ((0, .8), (1, .5), (2, .6), (2.5, .5), (3, .66), (3.5, .7)): k(b * 4 + o, 1, 0, v, s="floor")
        k(b * 4, 1, 0, .7, s="kick"); r = FIVE[halves(STAIR[b])[0]][0]
        for c_ in (c, c2): [c_(b * 4 + o, .3, r[1], .7, s=r[0], mute=True) for o in (0, .5, 1, 1.5, 2, 2.5, 3, 3.5)]
    s = Track("hall-stone", 16, 2.9); R = rig(s); pad(s, [R["rec"]("Bass", -.3, -23, plate_=-4), R["rec"]("Tenor", .3, -24, plate_=-4), R["rec"]("Alto", 0, -26, plate_=-4)], STAIR, 0, [52, 59, 67], .55); e = R["lead"]("bowed", 0, -25, 14, plate_=-5)
    for b in range(16): e(b * 4 + .5, 3.4, root(halves(STAIR[b])[0]) + 12, .6, vib=14)
    o = Track("hall-gold", 16, 2.9); R = rig(o); tw = R["twelve"](0, -22, plate_=-7)
    for b in range(16): pick(tw, b, STAIR[b], ["1 2 3 1 2 3 1 2", "2 1 3 2 1 3 2 1"][b % 2], .48, HI); strum(tw, b * 4, halves(STAIR[b])[0], .4, .5, book=HI, strings=(2,))
    m = R["steel"]("high guitar", .4, -25, low=250)
    for b in range(16):
        for j, x in enumerate([0, 1, 2, 1] * 2): n = sorted(x_ + 12 for _, x_ in notes_of(CH[halves(STAIR[b])[j * len(halves(STAIR[b])) // 8]]) if x_ >= 55)[:3]; m(b * 4 + j * .5 + .25, .6, min(84, n[x % len(n)]), .4)
    return [i, s, o]
def campaign():
    """on the road, by daylight: strummed steel, twelve strings, a recorder, a light hand on the drums"""
    t = Track("campaign", 36, 2.7); R = rig(t); H = ["G", "Cadd9", "G", "Dsus,D"] + ROAD + ROAD; g = R["steel"](level=-22)
    Q = ["6 4 3 2 1 2 3 2", "5 4 3 2 1 2 3 2"]; qf = lambda c: Q[1] if CH[halves(c)[0]][0] is None else Q[0]
    for b, c in enumerate(H): pick(g, b, c, "4 3 2 1 2 3 1 2" if CH[halves(c)[0]][1] is None and CH[halves(c)[0]][0] is None else qf(c), .5)
    for n, pan in (("strum left", -.75), ("strum right", .75)):
        s = R["steel"](n, pan, -24, eq=[(250, -5, .8), (5000, 5, .7)], low=130)
        for b in range(4, 36): strums(s, b, H[b], "D...d.ud..d.d.u." if b < 20 else "D..ud.ud..ud.udu", .5 if b < 12 else .56)
    ten, alt, low = R["rec"]("Tenor", -.2, -25), R["rec"]("Alto", .25, -26), R["rec"]("Bass", .1, -31); sing(alt, line(MA, 16), .7); sing(ten, line(MB, 48), .74); sing(alt, second(line(MB, 48), H)[::1], .55); pad(t, [low], ROAD[8:], 12, [55], .6)
    ld = R["lead"](level=-21, drive=22, pan=.15); sing(ld, [(p, q, m, {**k, "vib": 28} if q >= 1 else k) for p, q, m, k in line(MA, 80, 0)], .8, swell=False); sing(alt, line(MB, 112), .72); sing(ten, second(line(MB, 112), H, 3, 9, -1), .62); pad(t, [low], ROAD[8:], 28, [55], .6)
    tw = R["twelve"](.35, -24.5)
    for b in range(4, 36): pick(tw, b, H[b], "4 1 2 3 1 2 3 1" if b % 2 else "- 2 1 3 2 1 3 2", .46, HI) if b >= 12 else strum(tw, b * 4, halves(H[b])[0], .5, 3.5, book=HI, spread=.05)
    bs = R["bass"](-22)
    for b in range(4, 36): bassline(bs, b, H[b], H[(b + 1) % 36], "walk" if b >= 12 else "long", .68)
    k = R["kit"](-22)
    for b in range(12, 36): groove(k, b, "fill" if b in (19, 27) else "soft" if b < 20 else "main", .75)
    [k(b * 4, 1, 0, .6, s="crash") for b in (20, 28)]; return t
def victory():
    """the top of the stair"""
    t = Track("victory", 9, 2.4, loop=False, feel=lambda b, q: 1 if b < 6 else [1.0, 1.05 + .05 * q, 1.3][b - 6]); R = rig(t); H = "Em C G D Em C Am7 Bsus,B7 E".split()
    for side in (-1, 1):
        c = R["crunch"](side, -18)
        for b in range(8): riff(c, b, H[b], "ring", .9)
        [c(32, 3.9, m, 1, s=s) for s, m in notes_of(CH["E"])]
    for n, pan in (("strum left", -.8), ("strum right", .8)):
        s = R["steel"](n, pan, -22.5, low=130)
        for b in range(8): strums(s, b, H[b], "D..ud.ud..ud.udu", .7)
        strum(s, 32, "E", .75, 4, spread=.05)
    L = R["lead"](level=-15.5); sing(L, line("E5^2~:1.5 D5:.25 B4/:.25 G5^1~:2 | E5:.25 G5/:.25 C6^1~:1.5 B5:.5 G5:.5 E5 | D5:.25 G5/:.25 B5^2~:2 A5:.5 G5:.5 D5:.5 | F#5:.25 A5/:.25 D6^2~:2.5 A5:.5 F#5:.5 | G5:.25 A5/:.25 B5^2~:2 G5:.25 A5/:.25 B5:.25 A5:.25 G5:.25 E5:.25 | E5:.25 G5/:.25 C6^1:.5 E5:.25 G5:.25 C6^1:.5 B5:.5 G5:.5 E5:.5 D5:.5 | C5:.25 D5/:.25 E5:.25 G5:.25 A5:.25 C6/:.25 B5:.25 A5:.25 G5:.5 E5:.5 A5^2~ | F#5^2~:2 A5:.5 B5:.5 D#5~ | B5^2~:4"), .92, swell=False)
    tw = R["twelve"](.1, -23); [strum(tw, b * 4, H[b] if b != 7 else "Bsus", .65, 3.8, book=HI) for b in range(9)]; b_ = R["bass"](-19, "Pick", 12); [bassline(b_, b, H[b], H[b + 1], "gallop", .9) for b in range(8)]; b_(32, 4, 28, .95)
    k = R["kit"](-16)
    for b in range(8): groove(k, b, ["ride", "ride", "ride", "trip", "ride", "ride", "ride", "roll"][b])
    [k(b * 4, 1, 0, .95, s="crash") for b in (0, 2, 4, 6, 8)]; k(32, 1, 0, 1, s="kick"); k(32, 1, 0, .9, s="floor"); return t
def after():
    """and the view from there"""
    t = Track("after", 8, 3.0); R = rig(t); H = "E C#m7 A B7 E C#m7 Asus,A E".split(); g = R["steel"](level=-21)
    for b, c in enumerate(H): pick(g, b, c, ["6 4 3 2 1 2 3 2", "5 4 3 2 1 2 3 2", "5 4 3 2 1 2 3 2", "5 4 3 2 1 2 3 2"][b % 4] if b != 7 else "6 4 3 2 1 2 3 1", .46)
    ten, alt, low = R["rec"]("Tenor", -.2, -25), R["rec"]("Alto", .25, -27.5), R["rec"]("Bass", .05, -27.5); A = line("B4:2.5 G#4:.5 A4:.5 B4:.5 | C#5:2 B4 G#4 | A4:1.5 B4:.5 C#5 E5 | D#5:3 _ | E5:2 D#5 B4 | C#5:2 B4 G#4 | A4:1.5 G#4:.5 F#4 A4 | G#4:3 _"); sing(ten, A, .68); sing(alt, second([n for n in A if n[1] >= 1], H), .5); pad(t, [low], H, 0, [56], .55)
    tw = R["twelve"](.35, -27); [strum(tw, b * 4, halves(c)[0].replace("sus", ""), .42, 3.8, book=HI, spread=.09) for b, c in enumerate(H)]; return t
def defeat():
    """down again, in the dark"""
    t = Track("defeat", 7, 3.1, loop=False, feel=lambda b, q: [1, 1, 1.02, 1.05, 1.1, 1.2, 1.25][b]); R = rig(t); g = R["steel"](level=-20.5); H = ["Em", "B/D#", "G/D", "A/C#", "Cmaj7", "B7", "Em"]
    for b in range(6): pick(g, b, H[b], [P1[0], P1[1], "4 3 2 1 3 2 1 2", P1[3].replace(":5", ""), "5 4 3 2 1 2 3 2", "5 4 3 2 1 - - -"][b], .48 - .02 * b)
    strum(g, 24, "Em", .42, 4, spread=.16); ten, low = R["rec"]("Tenor", -.15, -25.5), R["rec"]("Bass", .2, -28); sing(ten, line("_:4 | _:4 | B4:1.5 A4:.5 G4:2 | A4:1.5 G4:.5 E4:2 | G4 F#4 E4:2 | F#4:2 D#4:2 | E4:3.5"), .66); pad(t, [low], H[2:], 2, [55], .55); return t
def all_tracks(): return [title(), *table(), *halls(), campaign(), victory(), defeat()]

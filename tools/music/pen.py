"""What the music is written with. A piece is a file in pieces/ whose tracks() returns a list of Track.

Tunes   "D4:2 A4:1.5 Bb4:.5 | ..." is pitch:beats; _ is a rest; | is only for reading.
        /  slurred on from the note before · ^2 a quick touch of the note 2 semitones above first · < grows · > dies away · ! struck harder
Chords  Dm  Bb  Gm7  Asus4  F/A  Cmaj7  Edim  D5  Esus2  Gm6  Fadd9; "Dm,A" is half a bar of each.
Rhythm  a string is one bar, however many characters it has (16 sixteenths, 12 triplets, 6 eighths of a 3/4 ...): 1-9 how hard, . silence."""
import re, zlib, numpy as np
from samples import midi, PC
QUAL = {"": (0, 4, 7), "m": (0, 3, 7), "5": (0, 7), "sus4": (0, 5, 7), "sus2": (0, 2, 7), "dim": (0, 3, 6), "aug": (0, 4, 8), "6": (0, 4, 7, 9), "m6": (0, 3, 7, 9), "7": (0, 4, 7, 10), "m7": (0, 3, 7, 10), "maj7": (0, 4, 7, 11), "m7b5": (0, 3, 6, 10), "add9": (0, 2, 4, 7), "madd9": (0, 2, 3, 7), "7sus4": (0, 5, 7, 10), "mmaj7": (0, 3, 7, 11), "dim7": (0, 3, 6, 9)}
def pc(n): return (PC[n[0]] + {"#": 1, "b": -1}.get(n[1:2], 0)) % 12
def parse(c): m = re.match(r"([A-G][#b]?)([a-z0-9]*)(?:/([A-G][#b]?))?$", c); assert m and m[2] in QUAL, c; return pc(m[1]), m[2], pc(m[3] or m[1])
def pcs(c): r, q, b = parse(c); return {(r + i) % 12 for i in QUAL[q]} | {b}
def near(p, around): """the note of pitch class p nearest to `around`"""; return min((m for m in range(12, 110) if m % 12 == p), key=lambda m: abs(m - around))
def root(c, around=38): """the bass note"""; return near(parse(c)[2], around)
def tones(c, lo, n=8): """n chord notes upward from lo"""; r, q, _ = parse(c); s = {(r + i) % 12 for i in QUAL[q]}; return [m for m in range(lo, lo + 60) if m % 12 in s][:n]
def halves(c): return c.split(",")
def spread(chords, beats=4, bar0=0): """[(beat, beats, chord)] for bars that may hold several chords"""; return [(bar0 * beats + b * beats + i * beats / len(h), beats / len(h), x) for b, c in enumerate(chords) for h in [halves(c)] for i, x in enumerate(h)]

def line(text, at=0., tr=0):
    """-> [(beat, beats, midi, extras)]"""
    out = []
    for w in text.replace("|", " ").split():
        m = re.match(r"(_|[A-G][#b]?\d)([/<>!]|\^\d)*(?::([\d.]+))?$", w); assert m, w; d = float(m[3] or 1); marks = re.search(r"[/<>!^].*?(?=:|$)", w); marks = marks[0] if marks else ""
        if m[1] != "_": k = {}; "/" in marks and k.update(slur=True); "<" in marks and k.update(grow=.3); ">" in marks and k.update(grow=-.3); "!" in marks and k.update(hard=1.18); o = re.search(r"\^(\d)", marks); o and k.update(orn=int(o[1])); out.append((at, d, midi(m[1]) + tr, k))
        at += d
    return out
def beats(text): return sum(float((w.split(":") + ["1"])[1]) for w in text.replace("|", " ").split())
def bars(text, n=4):
    """check that every bar written between | adds up"""
    for i, x in enumerate(re.split(r"\||\n", text)): assert not x.strip() or abs(beats(x) - n) < 1e-6, f"bar {i + 1} has {beats(x)} beats: {x}"
    return text

class Track:
    """beats in, seconds out. `bar` seconds a bar (a multiple of 1/300 s: a whole number of samples at 44.1 and 48 kHz). beats: to a bar. feel(bar, beat) -> how long that beat is against the others"""
    def __init__(s, name, bars, bar, beats=4, loop=True, feel=None, level=None, ceiling=None, **master):
        assert abs(bar * 300 - round(bar * 300)) < 1e-9, bar; s.name, s.bars, s.bar, s.beats, s.loop, s.parts, s.cfg, s.level, s.ceiling, s.master = name, bars, bar, beats, loop, {}, {}, level, ceiling, master; w = np.ones(bars * beats) * bar / beats
        if feel: w = np.array([bar / beats * feel(b // beats, b % beats) for b in range(bars * beats)])
        s.grid = np.concatenate([[0], np.cumsum(w)]); s.period = bars * bar if loop else float(s.grid[-1])
        if loop: s.grid *= s.period / s.grid[-1]
    def sec(s, b): n = s.bars * s.beats; k = np.floor(b / n); return float(np.interp(b - k * n, np.arange(n + 1), s.grid) + k * s.grid[-1])
    def part(s, name, *who, hum=7, vhum=.05, push=0, **strip):
        """who: a player of orchestra.py and its settings. hum: ms the hand drifts · push: ms ahead (-) or behind. strip: the channel in mix.py (level, pan, hall ...). -> put(beat, beats, midi, v, **extras)"""
        assert name not in s.cfg, name; s.cfg[name] = dict(who=who, hum=hum, vhum=vhum, push=push, strip=strip); ev = s.parts.setdefault(name, [])
        def put(at, d, m, v, **k): ev.append(dict(at=at, dur=d, m=m, v=v, **k))
        return put
    def timed(s, name, lead):
        """the hand drifts a few thousandths ahead and behind, and comes back; no two strokes weigh the same"""
        c = s.cfg[name]; r = np.random.default_rng(zlib.crc32((s.name + name).encode())); out = []; lean = 0.; h = c["hum"] / 1000; last = None
        for e in sorted(s.parts[name], key=lambda e: e["at"]):
            if last is None or e["at"] - last > .06: lean = .75 * lean + r.normal(0, h * .6); last = e["at"]
            o = {k: v for k, v in e.items() if k not in ("at", "dur")}; t = s.sec(e["at"]); k = 1 + r.normal(0, c["vhum"]); o.update(t=max(.01, t + lean + c["push"] / 1000 + r.normal(0, h * .25) + lead), d=max(.03, s.sec(e["at"] + e["dur"]) - t), v=float(np.clip(e["v"] * k, .03, 1)))
            if "v1" in e: o["v1"] = float(np.clip(e["v1"] * k, .03, 1))
            out.append(o)
        return out

# ---------- hands ----------
def of(v, at): return v(at) if callable(v) else v      # loudness: a number, or a curve over the beats
def arc(*pts):
    """a loudness curve through (beat, v) points"""
    x, y = zip(*pts); return lambda b: float(np.interp(b, x, y))
def sing(put, ns, v=.6, legato=True, gap=.25, **k):
    """a tune. legato: notes that touch are slurred (unless they repeat), and the last of each phrase is let go a little early"""
    for i, (at, d, m, x) in enumerate(ns):
        x = dict(x); g = x.pop("grow", 0); a = of(v, at) * x.pop("hard", 1); b = of(v, at + d) + g; touch = i and abs(ns[i - 1][0] + ns[i - 1][1] - at) < .01; last = i + 1 == len(ns) or ns[i + 1][0] - at - d > .01
        if legato and touch and ns[i - 1][2] != m: x["slur"] = True
        put(at, d - (gap if last and d > 1 else 0) - (.06 if not legato or not last and ns[i + 1][2] == m else 0), m, a, v1=min(1, b), **{**k, **x})
def second(ns, chords, lo=3, hi=9, sign=-1, beats=4):
    """a second voice: the nearest chord note a third to a sixth away"""
    out = []; last = None
    for at, d, m, k in ns:
        c = halves(chords[int(at // beats) % len(chords)]); c = c[int(at % beats * len(c) // beats)]; pool = [m + sign * i for i in range(lo, hi + 1) if (m + sign * i) % 12 in pcs(c)] or [m + sign * 12]; q = min(pool, key=lambda p: abs(p - m) + .6 * abs(p - (last or p))); last = q; out.append((at, d, q, {a: b for a, b in k.items() if a != "orn"}))
    return out
def led(chords, start, lo, hi):
    """smooth voice leading: each voice goes to the nearest free chord note, and every note of the chord is there if the voices allow"""
    out = []; prev = sorted(start)
    for c in chords:
        r, q, b = parse(c); want = [(r + i) % 12 for i in QUAL[q]]; pool = [m for m in range(lo, hi + 1) if m % 12 in want]; best = None
        def go(i, cur, cost):
            nonlocal best
            if best and cost >= best[0]: return
            if i == len(prev): miss = len(set(want[:3]) - {m % 12 for m in cur}); t = cost + 4 * max(0, miss - max(0, 3 - len(prev))); best = (t, cur) if not best or t < best[0] else best; return
            for m in sorted(pool, key=lambda m: abs(m - prev[i]))[:5]:
                if not cur or m > cur[-1]: go(i + 1, cur + [m], cost + abs(m - prev[i]) + (0 if not cur or m - cur[-1] >= 3 else 2))
        go(0, [], 0); prev = best[1] if best else prev; out.append(prev)
    return out
def pad(puts, chords, start, v=.5, bar0=0, beats=4, lo=None, hi=None, hold=12, hump=.3, **k):
    """held chords, one voice to each put, low to high; a note that stays is not played again until `hold` beats have gone"""
    V = spread(chords, beats, bar0); L = led([x for *_, x in V], start, min(start) - 7 if lo is None else lo, max(start) + 8 if hi is None else hi)
    for q, put in enumerate(puts):
        i = 0
        while i < len(V):
            at, d, _ = V[i]; j = i + 1
            while j < len(V) and L[j][q] == L[i][q] and V[j][0] + V[j][1] - at <= hold: d += V[j][1]; j += 1
            put(at, d, L[i][q], of(v, at), v1=of(v, at + d), slur=i > 0, hump=hump, **k); i = j
def basses(put, chords, v=.6, bar0=0, beats=4, around=38, hold=8, **k):
    """the root, held"""
    V = spread(chords, beats, bar0); i = 0
    while i < len(V):
        at, d, c = V[i]; j = i + 1
        while j < len(V) and root(V[j][2], around) == root(c, around) and V[j][0] + V[j][1] - at <= hold: d += V[j][1]; j += 1
        put(at, d, root(c, around), of(v, at), v1=of(v, at + d), slur=i > 0, **k); i = j
def ostinato(put, bar, chord, pattern, lo, v=.5, beats=4, d=.9, accent=1.25, **k):
    """a figure that walks the chord: one token a step, 0 the lowest chord note at or above `lo`, 1 the next ...; - silent, ' accented ("0' 1 2 1"); r the bass note under it"""
    toks = pattern.split(); step = beats / len(toks); cs = halves(chord)
    for i, t in enumerate(toks):
        if t == "-": continue
        c = cs[i * len(cs) // len(toks)]; hard = t.endswith("'"); t = t.rstrip("'"); m = root(c, lo) if t == "r" else tones(c, lo, 12)[int(t)]; at = bar * beats + i * step; put(at, step * d, m, min(1, of(v, at) * (accent if hard else 1)), **k)
def rhythm(put, bar, v=1., beats=4, **rows):
    """drums: piece="9..5..7.5..." (spaces in a piece's name are written _)"""
    for p, row in rows.items():
        for i, c in enumerate(row):
            if c != ".": at = bar * beats + i * beats / len(row); put(at, .5, 0, min(1, int(c) / 9 * of(v, at)), s=p.replace("_", " "))
def roll(put, at, d, piece, v0, v1, per=8):
    """a roll of `per` strokes a beat that grows from v0 to v1 and stops before the beat it leads to"""
    n = int(round(d * per))
    for i in range(n): put(at + i / per, .2, 0, v0 + (v1 - v0) * i / n, s=piece)
def strum(put, at, notes, v, d=3., spread=.035, up=False, **k):
    for i, m in enumerate(notes[::-1] if up else notes): put(at + i * spread, d - i * spread, m, v * (.9 + .02 * i), **k)

"""The orchestra. Every player turns notes into sound the way a section does: bows that lean into a note and let it go, a slide from one note to the next, takes that never match, hands that drift around the beat.
A part is a list of dict(t=seconds, d=seconds, m=midi, v=0..1, ...extras). Every player returns stereo float at SR."""
import functools, zlib
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve
from samples import *
TAU = 2 * np.pi
db = lambda x: 10 ** (np.asarray(x) / 20)
def filt(x, kind, f, order=2): return sosfilt(butter(order, f, kind, fs=SR, output="sos"), x, axis=0)
def lp(x, f, order=2): return filt(x, "lowpass", min(f, SR * .47), order)
def hp(x, f, order=2): return filt(x, "highpass", f, order)
def bp(x, lo, hi, order=2): return filt(x, "bandpass", [lo, min(hi, SR * .47)], order)
def rng(*a): return np.random.default_rng(zlib.crc32(repr(a).encode()))
ease = lambda x: .5 - .5 * np.cos(np.pi * np.clip(x, 0, 1))

# ---------- playing a recording at any pitch ----------
UP = 2
@functools.lru_cache(50)
def held(fn, need):
    """a held note from the moment it speaks, all notes equally loud, made at least `need` seconds long by going back into its own middle; at twice the rate so that it can be bent cleanly"""
    x = read(LIB + "/" + fn); e = level(x, .06); k = SR // 1000; body = np.median(e[e > e.max() * .3]); on = max(0, int(np.argmax(e > body * .32)) - 25) * k; end = (len(e) - int(np.argmax(e[::-1] > body * .6))) * k; x = x[on:max(end, on + SR // 2)].copy() / body * .1; w = int(.012 * SR); x[:w] *= np.linspace(0, 1, w)[:, None]
    a, xf = min(int(1.2 * SR), len(x) // 3), min(int(.5 * SR), len(x) // 5); core = x[a:len(x) - int(.1 * SR)]; x = x[:len(x) - int(.1 * SR)]
    while len(x) < need * SR: f = np.linspace(0, 1, xf)[:, None]; x = np.concatenate([x[:-xf], x[-xf:] * np.cos(f * np.pi / 2) + core[:xf] * np.sin(f * np.pi / 2), core[xf:]])
    return resample_poly(x[:int((need + .5) * SR)], UP, 1, axis=0).astype(np.float32)
@functools.lru_cache(120)
def struck(fn, sec=6.):
    """a short or ringing note: its loudest moment at 0.1, and where its attack is"""
    x = read(fn if fn.startswith("/") else LIB + "/" + fn); o = onset(x, .08); x = x[max(0, o - int(.004 * SR)):][:int(sec * SR)].copy(); e = level(x, .03); x *= .1 / e[:600].max(); w = int(.002 * SR); x[:w] *= np.linspace(0, 1, w)[:, None]; r = min(len(x) // 2, int(.25 * SR)); x[-r:] *= np.linspace(1, 0, r)[:, None] ** 1.5; return resample_poly(x, UP, 1, axis=0).astype(np.float32), int(np.argmax(e[:600] > .5 * e[:600].max())) / 1000
def at_pitch(y, cents, n, start=0.):
    """read y (UP times oversampled) at a speed of `cents` (number or curve of length n); cubic interpolation"""
    step = UP * 2 ** (np.asarray(cents, float) / 1200); p = start * SR * UP + (np.cumsum(step) - step if step.ndim else np.arange(n) * step); p = p[p < len(y) - 3]; i = np.maximum(p.astype(int), 1); f = (p - i)[:, None]
    a, b, c, d = y[i - 1], y[i], y[i + 1], y[i + 2]; return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))
def add(y, x, t, g=1.):
    i = int(round(t * SR))
    if i < 0: x = x[-i:]; i = 0
    x = x[:max(0, len(y) - i)]; y[i:i + len(x)] += x * g
def fade(x, hold, rel):
    """let go after `hold` samples"""
    if hold >= len(x): return x
    x = x[:hold + rel].copy(); k = len(x) - hold; x[hold:] *= (np.cos(np.linspace(0, np.pi / 2, k)) ** 2)[:, None]; return x
def turn(x, pan):
    """move a stereo recording across the stage without folding it up"""
    a = (pan + 1) * np.pi / 4; l, r = np.cos(a) * 1.414, np.sin(a) * 1.414; m, s = x.mean(1), (x[:, 0] - x[:, 1]) / 2; return np.stack([m * l + s * .8, m * r - s * .8], 1)

# ---------- bows and breath: notes that are held ----------
# takes: how many recordings sound together (a section is more than one) · slide: seconds to glide into a slurred note · rel: how the bow leaves · soft: how much quieter v=0 is, dB · vib: (cents, Hz) added once a note has settled
HELD = {
    "violins": dict(takes=3, slide=.11, rel=.34, join=.13, att=.09), "violas": dict(takes=3, slide=.11, rel=.34, join=.13, att=.09), "cellos": dict(takes=3, slide=.12, rel=.36, join=.13, att=.08), "basses": dict(takes=2, slide=.08, rel=.4, join=.12, att=.07),
    "violins trem": dict(takes=2, rel=.3, join=.1, att=.05), "violas trem": dict(takes=2, rel=.3, join=.1, att=.05), "cellos trem": dict(takes=2, rel=.3, join=.1, att=.05), "basses trem": dict(takes=2, rel=.3, join=.1, att=.05), "violin": dict(takes=1, slide=.09, rel=.28, join=.08, att=.05),
    "horns": dict(takes=3, slide=.05, rel=.22, join=.07, att=.03, soft=20), "trombones": dict(takes=3, slide=.05, rel=.2, join=.06, att=.02, soft=20), "tuba": dict(takes=2, rel=.2, join=.06, att=.02), "trumpets": dict(takes=3, slide=.03, rel=.18, join=.05, att=.015, soft=20),
    "oboe": dict(takes=1, slide=.06, rel=.16, join=.06, att=.03), "clarinet": dict(takes=1, slide=.05, rel=.16, join=.06, att=.03), "flute": dict(takes=1, slide=.05, rel=.18, join=.06, att=.04), "bassoon": dict(takes=1, slide=.04, rel=.14, join=.05, att=.03), "recorder tenor": dict(takes=1, slide=.05, rel=.12, join=.05, vib=(8, 4.8)), "recorder alto": dict(takes=1, slide=.05, rel=.12, join=.05, vib=(8, 4.9)), "recorder bass": dict(takes=1, slide=.05, rel=.12, join=.05, vib=(6, 4.6)),
    "organ": dict(takes=1, rel=.12, join=.03, att=.02, soft=6), "organ soft": dict(takes=1, rel=.14, join=.04, att=.03, soft=6), "organ pedal": dict(takes=1, rel=.14, join=.04, att=.03, soft=6), "psaltery": dict(takes=1, rel=.5, join=.2, att=.06)}
def sustain(ev, length, name, seed=1, **how):
    """ev extras: v1 the loudness it grows or dies to · slur=True joined to the note before · hump how much it swells in the middle (0..1)"""
    h = {**dict(takes=1, slide=0., rel=.25, join=.08, att=.03, soft=16, vib=None, detune=5., spread=.5), **HELD.get(name, {}), **how}; r = rng("sustain", name, seed); N = int(length * SR); y = np.zeros((N, 2)); bk = bank(name); top = len(bk) - 1; ev = sorted(ev, key=lambda e: (e["t"], e["m"]))
    def before(e):      # the note this one is slurred from: ended just now, nearest in pitch
        c = [q for q in ev if q is not e and abs(q["t"] + q["d"] - e["t"]) < .09 and q["t"] < e["t"] - .05]; return min(c, key=lambda q: abs(q["m"] - e["m"])) if c else None
    follow = {id(before(e)) for e in ev if e.get("slur")}
    for e in ev:
        was = before(e) if e.get("slur") else None; held_on = id(e) in follow; rel = h["join"] * 1.4 if held_on else h["rel"]; d = e["d"] + (h["join"] * .5 if held_on else 0); n = int((d + rel) * SR); u = np.arange(n) / SR; v0, v1 = e["v"], e.get("v1", e["v"]); hump = e.get("hump", .25)
        v = v0 + (v1 - v0) * np.clip(u / max(d, .1), 0, 1); shape = 1 - hump * .5 + hump * .5 * np.sin(np.pi * np.clip(u / max(d, .1), 0, 1) ** .8) if d > .5 else 1.; q = np.clip(v, 0, 1) * top; lo = int(np.floor(q.min())); hi = min(top, int(np.ceil(q.max()))); out = np.zeros((n, 2))
        for L in range(lo, hi + 1):
            w = np.clip(1 - np.abs(q - L), 0, 1); w = np.sin(w * np.pi / 2)
            if not np.any(w > .02): continue
            near = sorted(bk[L], key=lambda z: abs(z[0] - e["m"])); near = [z for z in near if abs(z[0] - e["m"]) < 5.2] or near[:1]
            for k in range(h["takes"]):
                real, fn = near[k % len(near)]; c = 100 * (e["m"] - real) + r.normal(0, h["detune"]) + (0 if h["takes"] == 1 else (k - (h["takes"] - 1) / 2) * h["detune"]); c = np.full(n, c)
                if was and h["slide"] and abs(was["m"] - e["m"]) <= 7: c = c - 100 * (e["m"] - was["m"]) * (1 - ease((u + .03) / (h["slide"] * r.uniform(.8, 1.25)))) * .9
                if h["vib"]: c = c + h["vib"][0] * np.clip((u - .35) / .6, 0, 1) * np.sin(TAU * np.cumsum(h["vib"][1] + .4 * np.sin(u * 1.3 + k)) / SR + k)
                need = (d + rel) * 2 ** (max(0, c.max()) / 1200) + .6 + k * .37; x = at_pitch(held(fn, int(np.ceil(need / 3)) * 3), c, n, (.3 if was else 0.) + k * .31 * (k > 0 and bool(was))); x = x * w[:len(x), None] / h["takes"] ** .5
                late = int(max(0, r.normal(.006, .006)) * k * SR); x = np.pad(x, ((late, 0), (0, 0)))[:n]; out[:len(x)] += turn(x, (k - (h["takes"] - 1) / 2) * h["spread"]) if h["takes"] > 1 else x
        g = db(-h["soft"] * (1 - v)) * shape; a = h["join"] if was else e.get("att", h["att"]); g = g * np.minimum(1, np.sin(np.minimum(1, u / max(a, .002)) * np.pi / 2)); add(y, fade(out * np.asarray(g)[:, None], int(d * SR), int(rel * SR)), e["t"] - (h["join"] * .35 if was else a * .25))
    return y

# ---------- the duduk: an apricot-wood pipe with a wide reed ----------
def duduk(ev, length, seed=1):
    """one breath a phrase. Made of a clarinet's low register and an oboe a fourth down, through the pipe's own resonances. slur: no tongue, the lips slide. vib once a note has settled, wide and slow. orn: a quick touch of the note above"""
    r = rng("duduk", seed); E = []
    for e in sorted(ev, key=lambda e: e["t"]):
        if e.get("orn"): o = .085; E += [dict(e, d=o, orn=0), dict(e, t=e["t"] + o, d=o, m=e["m"] + e["orn"], slur=True, orn=0), dict(e, t=e["t"] + 2 * o, d=max(.1, e["d"] - 2 * o), slur=True, orn=0)]
        else: E.append(e)
    how = dict(takes=1, slide=.13, rel=.24, join=.09, att=.07, detune=2.5, soft=14); reed = sustain(E, length, "clarinet", seed, vib=(20, 4.9), **how); skin = sustain(E, length, "oboe", seed + 1, vib=(20, 4.9), **how); x = .8 * reed + .75 * lp(skin, 3200, 1); wob = 1 + .07 * np.sin(TAU * 4.9 * np.arange(len(x)) / SR)[:, None]
    x = x * wob; x = x + 1.3 * bp(x, 420, 640, 1) + .8 * bp(x, 950, 1350, 1) - .35 * bp(x, 1700, 2400, 1); x = lp(x, 4300, 1); env = lp(np.abs(x.mean(1)), 14, 1); air = bp(r.normal(size=len(x)), 700, 4200, 1) * env; x = x + .05 * air[:, None]; return np.tanh(x * 3.2) / 3.2

# ---------- voices: far off, without words ----------
VOWEL = dict(oo=((330, 1, 70), (760, .28, 90), (2300, .03, 160), (3100, .02, 200)), oh=((430, 1, 80), (820, .5, 90), (2500, .05, 160), (3200, .03, 200)), ah=((680, 1, 90), (1120, .6, 110), (2700, .12, 170), (3500, .07, 220)), mm=((260, 1, 60), (900, .07, 120), (2100, .02, 200)))
@functools.lru_cache(None)
def folds(K): x = np.arange(4096) / 4096; return sum(np.sin(TAU * k * x + .3 * k) / k ** 1.25 for k in range(1, K + 1))
def choir(ev, length, seed=1, vowel="oh", people=10):
    """each singer: a pair of vocal folds with a pulse of their own, then the throat. `people` to every note, each late, flat or sharp by a little"""
    r = rng("choir", seed); N = int(length * SR); src = {k: np.zeros((N, 2)) for k in ("lo", "hi")}; ev = sorted(ev, key=lambda e: e["t"])
    for e in ev:
        n = int((e["d"] + .9) * SR); u = np.arange(n) / SR
        for s in range(people):
            late, dt = abs(r.normal(0, .05)), r.normal(0, 7); rate = r.uniform(4.6, 5.8); walk = lp(r.normal(size=n // 256 + 9), 40, 1); walk = np.interp(np.arange(n), np.arange(len(walk)) * 256, walk / (walk.std() + 1e-9)); c = dt + 5 * walk + r.uniform(12, 24) * np.clip((u - .4) / .8, 0, 1) * np.sin(TAU * rate * u + r.uniform(0, 6)) - 45 * np.exp(-u / .06) * r.uniform(0, 1)
            f = hz(e["m"]) * 2 ** (c / 1200); ph = np.cumsum(f) / SR + r.uniform(); z = folds(int(min(40, 9000 / f.max())))[(ph * 4096).astype(int) % 4096]
            env = np.clip((u - late) / .35, 0, 1) ** 1.3 * np.clip((e["d"] + late * 2 + .35 - u) / .45, 0, 1); z = (z + .03 * r.normal(size=n)) * env * db(-14 * (1 - (e["v"] + (e.get("v1", e["v"]) - e["v"]) * np.clip(u / e["d"], 0, 1)))) * (1 + .12 * walk * .5); p = r.uniform(-.85, .85); a = (p + 1) * np.pi / 4; add(src["hi" if e["m"] > 62 else "lo"], np.stack([z * np.cos(a), z * np.sin(a)], 1), e["t"])
    out = np.zeros((N, 2))
    for k, x in src.items():
        for f, a, w in VOWEL[vowel]: f = f * (1.12 if k == "hi" else 1); out += a * bp(x, f - w, f + w, 1) * (1 + 0 * f)
        out += .04 * lp(x, 500, 1)
    return lp(out, 5200, 1)

# ---------- short bows, tongues and plucked strings ----------
def short(ev, length, name, seed=1, takes=2, ring=None, spread=.45, soft=17, detune=4., bright=True):
    """spic, pizz, stac, harp, guitar, tranh, bells, timpani. The attack lands on the beat. ring: seconds a string rings on after its note is over (None: as long as it likes) · bend=(semitones, seconds): pulled up to the note"""
    r = rng("short", name, seed); y = np.zeros((int(length * SR), 2)); bk = bank(name); top = len(bk) - 1; seen = {}
    for e in sorted(ev, key=lambda e: e["t"]):
        q = np.clip(e["v"], 0, 1) * top + r.uniform(-.2, .2); L = int(np.clip(round(q), 0, top)); near = sorted(bk[L], key=lambda z: (round(abs(z[0] - e["m"]) * 2), z[1])); near = [z for z in near if abs(z[0] - e["m"]) < 3.3] or near[:1]; k0 = seen[e["m"]] = seen.get(e["m"], int(r.integers(9))) + 1
        for k in range(takes):
            real, fn = near[(k0 + k) % min(len(near), max(2, takes + 1))]; z, on = struck(fn); c = 100 * (e["m"] - real) + r.normal(0, detune); n = int(min(len(z) / UP / 2 ** (np.min(c) / 1200), (e["d"] + ring + .1) * SR if ring is not None else 1e12)) - 8
            if e.get("bend"): u = np.arange(n) / SR; b, bt = e["bend"]; c = c - 100 * b * (1 - ease((u - .03) / bt))
            x = at_pitch(z, c, n); x = x if ring is None else fade(x, int(e["d"] * SR), int(ring * SR)); x = lp(x, 1500 + 14000 * e["v"] ** 1.2, 1) if bright else x; x = turn(x, (k - (takes - 1) / 2) * spread) if takes > 1 else x; add(y, x, e["t"] - on * 2 ** (-np.min(c) / 1200) + (abs(r.normal(0, .005)) if k else 0), db(-soft * (1 - e["v"])) / takes ** .5)
    return y

# ---------- drums ----------
# piece: [(recording, cents, gain dB, seconds kept)]: what sounds together when it is struck
KIT = {
    "war": [("giant", -500, 0, 2.2), ("bass drum", 0, 2, 4.5), ("tom low", -500, -5, 1.6)], "great": [("giant", -900, 0, 2.6), ("bass drum", -150, 3, 5)], "giant": [("giant", -200, 0, 1.6)], "stick": [("giant stick", -150, 0, 1.2)], "rim": [("giant rim", -100, 0, .7)], "hand": [("giant hand", -200, 0, 1.3)],
    "low": [("tom low", -350, 0, 1.6), ("frame", -300, -3, 1.5)], "mid": [("tom", -250, 0, 1.3), ("giant stick", 100, -8, .8)], "bass": [("bass drum", 0, 0, 5)], "frame": [("frame", 0, 0, 1.6)], "frame low": [("frame", -500, 0, 2)], "slap": [("frame muted", 100, 0, .6)], "frame high": [("frame high", 0, 0, 1.2)], "tek": [("frame high muted", 200, 0, .5)],
    "dum": [("darbuka 1", -150, 0, 1)], "ka": [("darbuka 3", 0, 0, .5)], "ta": [("darbuka 4", 0, 0, .5)], "doum": [("darbuka 2", -100, 0, 1)], "pa": [("darbuka 5", 0, 0, .5)], "snare": [("snare", -250, 0, 1)], "field": [("snare off", -350, 0, 1.2)],
    "anvil": [("anvil", -400, 0, 2.5), ("brake", -300, -5, 1.2)], "hammer": [("anvil high", -700, 0, 1.6)], "gong": [("gong", -300, 0, 9)], "clash": [("clash", -100, 0, 5)], "cymbal": [("cymbal", -200, 0, 5)], "swell": [("swell", 0, 0, 6)], "swell long": [("swell long", 0, 0, 9)], "finger": [("finger cymbal", 0, 0, 3)], "tamb": [("tambourine", -100, 0, .8)], "shaker": [("shaker", 0, 0, .4)], "clap": [("claps", 0, 0, .6)], "claves": [("claves", -500, 0, .5)], "triangle": [("triangle", 0, 0, 3)], "sea": [("ocean", -300, 0, 12)], "roll": [("drum roll", 0, 0, 6)], "roll short": [("drum roll short", 0, 0, 4)]}
SPOT = {"stick": .25, "mid": -.35, "low": .2, "rim": -.3, "slap": -.3, "frame high": .35, "tek": .45, "ka": -.35, "ta": .4, "pa": -.2, "doum": .15, "hammer": .4, "anvil": -.3, "clash": .1, "cymbal": .4, "finger": -.5, "tamb": .5, "shaker": -.5, "clap": .1, "claves": -.45, "triangle": .55, "snare": -.15, "field": -.2, "hand": -.15, "gong": -.35}
SWELLS = {"swell": 2., "swell long": 4.}      # these end on the beat they are written at, `at` seconds after they begin
def drums(ev, length, seed=1, players=1, soft=20):
    """ev: s=piece. players: how many hit it together (two or three make a wall of it)"""
    r = rng("drums", seed); y = np.zeros((int(length * SR), 2)); seen = {}
    for e in sorted(ev, key=lambda e: e["t"]):
        p = e["s"]
        for who in range(players if p not in SWELLS and p not in ("gong", "clash", "cymbal", "swell", "roll", "roll short", "sea", "finger", "triangle") else 1):
            for rec, cents, g, sec in KIT[p]:
                ls = hits(rec); L = int(np.clip(round(np.clip(e["v"], 0, 1) * (len(ls) - 1) + r.uniform(-.35, .35)), 0, len(ls) - 1)); pool = ls[L] + (ls[L - 1] if len(ls[L]) < 2 and L else []); key = (rec, L); seen[key] = seen.get(key, int(r.integers(9))) + 1; z, on = struck(pool[seen[key] % len(pool)], sec * 1.4 if p not in SWELLS else 12.); c = cents + r.normal(0, 14) + e.get("tune", 0) * 100; n = int(min(sec * SR, len(z) / UP / 2 ** (c / 1200) - 8)); x = at_pitch(z, c, n); k = n // 3
                x[-k:] *= np.cos(np.linspace(0, np.pi / 2, k))[:, None] ** 2; lead = np.argmax(level(x, .08)) / 1000 if p in SWELLS or p.startswith("roll") else on; x = turn(x, np.clip(SPOT.get(p, 0) + (who - (players - 1) / 2) * .5, -.9, .9)); add(y, x, e["t"] - lead + (abs(r.normal(0, .007)) if who else 0), db(g - soft * (1 - e["v"])) / players ** .5)
    return y
def play(who, ev, length):
    k, *a = who
    if k == "duduk": return duduk(ev, length, *a)
    if k == "choir": return choir(ev, length, *a)
    if k == "drums": return drums(ev, length, *a)
    return (sustain if k in HELD else short)(ev, length, k, *a[:1], **(a[1] if len(a) > 1 else {}))

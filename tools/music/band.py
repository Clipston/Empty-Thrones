"""The band. Every player turns notes into sound the way a person does: a string can only sound one note, hands drift around the beat, no two strokes match.
A part is a list of dict(t=seconds, d=seconds, m=midi, v=0..1, ...extras). Every player returns stereo float at SR."""
import functools, zlib
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve, resample_poly
from samples import *
TAU = 2 * np.pi
db = lambda x: 10 ** (x / 20)
def filt(x, kind, f, order=2): return sosfilt(butter(order, f, kind, fs=SR, output="sos"), x, axis=0)
def lp(x, f, order=2): return filt(x, "lowpass", min(f, SR * .47), order)
def hp(x, f, order=2): return filt(x, "highpass", f, order)
def bp(x, lo, hi, order=2): return filt(x, "bandpass", [lo, min(hi, SR * .47)], order)
def rng(*a): return np.random.default_rng(zlib.crc32(repr(a).encode()))

# ---------- playing a recording at any pitch ----------
UP = 2
@functools.lru_cache(260)
def note_of(fn, sec=7.):
    """a recorded note from its attack on, at twice the rate so it can be bent cleanly; and how loud its first 0.4 s is"""
    x = read(fn, True); o = max(0, onset(x) - int(.003 * SR)); x = x[o:o + int(sec * SR)].copy(); k = int(.002 * SR); x[:k] *= np.linspace(0, 1, k); e = int(.25 * SR); x[-e:] *= np.linspace(1, 0, e) ** 1.5
    rms = np.sqrt(np.mean(x[:int(.4 * SR)] ** 2)) + 1e-9; return resample_poly(x, UP, 1).astype(np.float32), rms
def at_pitch(y, cents, n, start=0.):
    """read y (UP times oversampled) at a speed of `cents` (number or curve of length n); cubic interpolation"""
    step = UP * 2 ** (np.asarray(cents, float) / 1200); p = start * SR * UP + (np.cumsum(step) - step if step.ndim else np.arange(n) * step); p = p[p < len(y) - 3]; i = p.astype(int); f = p - i; i = np.maximum(i, 1)
    a, b, c, d = y[i - 1], y[i], y[i + 1], y[i + 2]; return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))
def fade(x, n_hold, n_rel):
    """let go after n_hold samples"""
    if n_hold >= len(x): return x
    x = x[:n_hold + n_rel].copy(); k = len(x) - n_hold; x[n_hold:] *= np.cos(np.linspace(0, np.pi / 2, k)) ** 2; return x
def add(y, x, t, g=1.):
    i = int(round(t * SR))
    if i < 0: x = x[-i:]; i = 0
    x = x[:max(0, len(y) - i)]; y[i:i + len(x)] += x * g
OPEN = [40, 45, 50, 55, 59, 64]
def on_strings(ev):
    """give every note a string (0 low … 5 high) where it isn't written, near the fifth fret or below; then end each note where its string is played again"""
    ev = sorted((dict(e) for e in ev), key=lambda e: e["t"]); last = {}
    for e in ev:
        if "s" not in e: c = [s for s in range(6) if 0 <= e["m"] - OPEN[s] <= 19]; e["s"] = min(c, key=lambda s: abs(e["m"] - OPEN[s] - 4) + (3 if s in last and last[s]["t"] > e["t"] - .05 else 0)) if c else (0 if e["m"] < 50 else 5)
        p = last.get(e["s"])
        if p and p["t"] + p["d"] > e["t"] - .004: p["d"] = max(.02, e["t"] - .004 - p["t"]); p["cut"] = True
        last[e["s"]] = e
    return ev

# ---------- steel-string acoustic ----------
def steel_note(e, r, seen, sec=None):
    bank = steel()[e["s"]]; m = int(round(e["m"])); v = e["v"]; lay = 0 if v < .4 else 1 if v < .74 else 2; k = (e["s"], m); seen[k] = seen.get(k, int(r.integers(3))) + 1
    src = m + [0, 1, -1][seen[k] % 3]; src = src if src in bank else m if m in bank else min(bank, key=lambda q: abs(q - m))     # the next fret's recording, retuned, is this fret's second take
    fn, real = bank[src][lay]; y, rms = note_of(fn); n = int((e["d"] + .5) * SR); c = 100 * (e["m"] - real) + r.normal(0, 1.2)
    if e.get("bend"): b, bt = e["bend"]; u = np.arange(n) / SR; c = c - 100 * b * np.exp(-u / bt * 3)
    x = at_pitch(y, c, n); return x * (.06 / rms) ** .85 * db(-20 * (1 - v)) 
def acoustic(ev, length, seed=1, spread=.35):
    r = rng("steel", seed); N = int(length * SR); y = np.zeros((N, 2)); seen = {}
    for e in on_strings(ev):
        x = fade(steel_note(e, r, seen), int(e["d"] * SR), int((.022 if e.get("cut") else e.get("rel", .11)) * SR)); p = (e["s"] - 2.5) / 2.5 * spread; a = (p + 1) * np.pi / 4; add(y, np.stack([x * np.cos(a), x * np.sin(a)], 1), e["t"], 1.3)
    return widen(y, seed)
def widen(y, seed=0, amount=.28):
    """two microphones instead of one: what differs between them is a few milliseconds of wood and floor"""
    r = rng("wide", seed); h = np.zeros((int(.02 * SR), 2))
    for c in (0, 1):
        for _ in range(14): h[int(r.uniform(.0012, .019) * SR), c] += r.normal()
        h[:, c] *= np.exp(-np.arange(len(h)) / SR / .007); h[:, c] /= np.sqrt((h[:, c] ** 2).sum())
    m = hp(y.mean(1), 220, 1); return y + amount * np.stack([fftconvolve(m, h[:, c])[:len(y)] for c in (0, 1)], 1)

# ---------- the Fender ----------
def fender_note(m, v, r, seen, n, cents=0., start=0., hard=None):
    soft = (v < .55) if hard is None else not hard; bank = fender(); z = sorted({q[0] for q in bank if q[1] == soft} if any(q[1] == soft and abs(q[0] - m) < 3.6 for q in bank) else {q[0] for q in bank}, key=lambda q: abs(q - m)); take = [q for q in bank if q[0] == z[0] and (q[1] == soft)] or [q for q in bank if q[0] == z[0]]
    seen[z[0]] = seen.get(z[0], int(r.integers(4))) + 1; _, _, fn, real = take[seen[z[0]] % len(take)]; y, rms = note_of(fn, 9.); return at_pitch(y, 100 * (m - real) + cents, n, start) * (.1 / rms)
def di(ev, length, seed, hard=None, mute_lp=900):
    """the guitar cable: one signal, all strings together. e['mute']: the heel of the hand on the strings"""
    r = rng("di", seed); y = np.zeros(int(length * SR)); seen = {}
    for e in on_strings(ev):
        n = int((e["d"] + .3) * SR); x = fender_note(e["m"], e["v"], r, seen, n, r.normal(0, 1.6), hard=hard)
        if e.get("mute"): u = np.arange(len(x)) / SR; x = (lp(x, mute_lp, 1) * 1.5 + .15 * x) * np.exp(-u / .085)
        add(y, fade(x, int(e["d"] * SR), int((.012 if e.get("cut") else .05) * SR)), e["t"], db(-16 * (1 - e["v"])))
    return y
def twelve(ev, length, seed=1):
    """twelve strings in six courses: the low four doubled an octave up, the others in unison, never quite together or quite in tune"""
    r = rng("twelve", seed); N = int(length * SR); a, b = np.zeros(N), np.zeros(N); s1, s2 = {}, {}; det = r.normal(0, 3.2, 6) + np.array([3, -3, 4, -4, 5, -4])
    for e in on_strings(ev):
        n = int((e["d"] + .3) * SR); g = db(-15 * (1 - e["v"])); hold = int(e["d"] * SR); rel = int((.015 if e.get("cut") else .12) * SR); up = 12 if e["s"] < 4 else 0
        add(a, fade(fender_note(e["m"], e["v"], r, s1, n, r.normal(0, 1)), hold, rel), e["t"], g)
        add(b, fade(fender_note(e["m"] + up, e["v"], r, s2, n, det[e["s"]]), hold, rel), e["t"] + r.uniform(.004, .013), g * (.62 if up else .85))
    L = amp(a + .55 * b, 5, seed, bright=3, sag=.2, line=.8); R = amp(.55 * a + b, 5, seed + 1, bright=4, sag=.2, line=.8); return np.stack([L, R], 1)
def rhythm(ev, length, seed=1, drive=25, hard=True): x = di(ev, length, seed, hard); return np.stack([amp(x, drive, seed)] * 2, 1) * .707
def lead(ev, length, seed=1, drive=31, beat=.3625):
    """one string at a time, with an echo `beat` seconds behind. bend=(semitones, seconds): reached from below. vib: cents. slur: fretted, not picked"""
    r = rng("lead", seed); N = int(length * SR); y = np.zeros(N); seen = {}; ev = sorted(ev, key=lambda e: e["t"])
    for i, e in enumerate(ev):
        nx = ev[i + 1]["t"] if i + 1 < len(ev) else 1e9; d = min(e["d"], nx - e["t"] + .004); n = int((d + .2) * SR); u = np.arange(n) / SR; c = np.full(n, r.normal(0, 2.))
        if e.get("bend"): b, bt = e["bend"]; c -= 100 * b * .5 * (1 + np.cos(np.pi * np.clip((u - .05) / bt, 0, 1)))
        if e.get("vib"): on = np.clip((u - .22 - (e["bend"][1] if e.get("bend") else 0) * .6) / .35, 0, 1); c += e["vib"] * on * (.5 + .5 * np.sin(TAU * np.cumsum(5.1 + .5 * np.sin(u * 1.7)) / SR - 1.2)) * (1 if e.get("bend") else .8)
        x = fender_note(e["m"], e["v"], r, seen, n, c, .03 if e.get("slur") else 0, hard=True)
        if e.get("slur"): k = int(.006 * SR); x[:k] *= np.linspace(0, 1, k)
        add(y, fade(x, int(d * SR), int((.008 if nx - e["t"] - d < .02 else .07) * SR)), e["t"], db(-12 * (1 - e["v"])) * (.8 if e.get("slur") else 1))
    x = amp(squash(y, 5.), drive, seed, mid=5, bright=-1); out = np.stack([x, x], 1) * .707
    if beat:
        for k, (s, g) in enumerate([(beat, .2), (2 * beat, .09)]): q = lp(np.pad(x, (int(s * SR), 0))[:N], 2600 - 700 * k, 1); out[:, k % 2] += g * q; out[:, 1 - k % 2] += g * .4 * q
    return out
def squash(x, ratio, t=.12):
    """fast hands on a fader: even out the level so notes sing on"""
    e = np.sqrt(np.maximum(1e-12, lp(x ** 2, 1 / t / 2, 1))); ref = np.percentile(e, 90) + 1e-9; floor = ref * .03; return x * (np.maximum(e, floor) / ref) ** (1 / ratio - 1)
def _minphase(f, g, n=4096):
    w = np.fft.rfftfreq(n, 1 / SR); H = db(np.interp(np.log10(np.maximum(w, 1)), np.log10(f), g)); full = np.concatenate([H, H[-2:0:-1]]); c = np.fft.ifft(np.log(full)).real; c[1:n // 2] *= 2; c[n // 2 + 1:] = 0; return np.fft.ifft(np.exp(np.fft.fft(c))).real
@functools.lru_cache(None)
def cab(seed):
    """four twelve-inch speakers and a microphone a hand away, from its measured-looking curve, with the small unevenness no two speakers share"""
    r = rng("cab", seed); f = np.array([20, 45, 75, 100, 130, 200, 300, 420, 650, 900, 1300, 1900, 2500, 3200, 4000, 4900, 6000, 7500, 9500, 13000, 24000]); g = np.array([-50, -26, -8, 0, 2.5, 1, -1, -3, -2.5, -1, 0, 2, 4, 5, 3, -2, -10, -22, -36, -55, -70.]); h = _minphase(f, g + r.normal(0, 1., len(f)) * (f > 90))[:2400]
    for _ in range(5): k = int(r.uniform(.0006, .006) * SR); h[k:] += r.normal(0, .06) * h[:-k]
    h *= np.cos(np.linspace(0, np.pi / 2, len(h))) ** .5; return h
def amp(x, drive, seed=0, mid=3., bright=0., sag=.5, line=0.):
    """two triodes, a push-pull pair that gives way when pushed, and the speaker. Runs at eight times the rate, so the overtones it makes don't fold back."""
    O = 8; ref = np.percentile(np.abs(x[np.abs(x) > 1e-5]), 98) if np.any(np.abs(x) > 1e-5) else 1.; x = x / ref * .5
    gate = lp(np.abs(x), 12, 1); gate = np.clip((gate - db(-52)) / db(-46), 0, 1) if drive > 12 else 1
    x = hp(x, 95 if drive > 12 else 60, 1); x = x + (db(mid) - 1) * bp(x, 480, 1300, 1); hot = resample_poly(x, O, 1) * db(drive); tri = lambda z, b: np.tanh(z + b) - np.tanh(b)
    lpO = lambda z, f: sosfilt(butter(1, f, "lowpass", fs=SR * O, output="sos"), z); hpO = lambda z, f: sosfilt(butter(1, f, "highpass", fs=SR * O, output="sos"), z)
    z = tri(hot * .45, .22); z = hpO(lpO(z, 7500), 70); z = tri(z * (1 + drive / 9), -.15); z = hpO(lpO(z, 6800), 40)
    if sag: env = lpO(np.abs(z), 9); z = z / (1 + sag * env)
    z = np.tanh(z * 1.25) * .8; y = resample_poly(z, 1, O)[:len(x)]; y = y + (db(bright) - 1) * hp(y, 1800, 1); y = y * gate; out = fftconvolve(y, cab(seed % 4))[:len(x)]; return out + line * hp(y, 2200, 1) if line else out      # line: some of the cable itself, for strings that should shimmer

# ---------- bass ----------
def bass(ev, length, seed=1, style="Finger", drive=7.):
    r = rng("bass", seed); N = int(length * SR); y = np.zeros(N); bank = jazzbass(); O = [28, 33, 38, 43]; last = None; ev = sorted(ev, key=lambda e: e["t"])
    for i, e in enumerate(ev):
        m = int(e["m"]); c = [s for s in range(4) if 0 <= m - O[s] <= 12]; s = min(c, key=lambda s: abs(m - O[s] - 3) + (0 if s == last else 1)); last = s; near = [q for q in (m, m + 1, m - 1) if (style, s, q) in bank]; fn, real = bank[(style, s, near[int(r.integers(len(near)))])]
        nx = ev[i + 1]["t"] if i + 1 < len(ev) else 1e9; d = min(e["d"], nx - e["t"] - .004); n = int((d + .2) * SR); z, rms = note_of(fn, 6.); c = 100 * (e["m"] - real); 
        if e.get("slide"): c = c - 100 * e["slide"] * np.exp(-np.arange(n) / SR / .035)
        x = at_pitch(z, c, n) * (.1 / rms); x = x if e["v"] > .85 else lp(x, 900 + 6000 * e["v"] ** 1.3, 1)
        add(y, fade(x, int(d * SR), int((.012 if nx - e["t"] - d < .01 else .07) * SR)), e["t"], db(-15 * (1 - e["v"])))
    y = squash(y, 2.2); k = np.percentile(np.abs(y), 99) + 1e-9; z = resample_poly(y / k, 4, 1) * db(drive); y = resample_poly(np.tanh(z + .1) - np.tanh(.1), 1, 4)[:N]; low = lp(y, 160, 1); return np.stack([y + .2 * low] * 2, 1) * .5

# ---------- drums: one kit, heard by its close microphones, a pair above and a pair across the room ----------
PIECE = dict(kick=("kick", "kick_snon", 1), snare=("snare", "snare_center", 1), rim=("snare", "snare_rimshot", 1), stick=("snare", "snare_crossstick", 1), ghost=("snare", "snare_offcenter", 1), flam=("snare", "snare_flam", 1), hh=("hh", "hh_closed", 1), hhh=("hh", "hh_half", 1), hho=("hh", "hh_open", 1), pedal=("hh", "hh_pedal", 1), ride=("ride", "ride_ride", 1), bell=("ride", "ride_bell", 1), crash=("crash", "crash_crash", 1), tom=("htom", "htom_center", 1), floor=("ltom", "ltom_center", 1))
TUNE = dict(kick=-250, snare=-130, rim=-130, ghost=-130, flam=-130, tom=-230, floor=-330)     # cents: a jazz kit, slackened for the big room
@functools.lru_cache(None)
def hits(mic, piece):
    d, stem, _ = PIECE[piece]; out = {}
    for f in sorted(glob.glob(f"{DRUMS}/{mic}/{d}/{'' if mic.endswith('mic') else ''}*{stem}_vl*.flac")): m = re.search(r"_vl(\d+)(?:_rr(\d+))?\.flac$", f); out.setdefault(int(m[1]), []).append(f)
    return out
@functools.lru_cache(400)
def hit(fn, cents, sec): 
    x = read(fn)[:int((sec + .1) * SR)]; x = np.repeat(x, 2, 1) if x.shape[1] == 1 else x
    if cents: x = np.stack([at_pitch(resample_poly(x[:, c], UP, 1), cents, int(len(x) * 2 ** (-cents / 1200)) - 8) for c in (0, 1)], 1)
    return x.astype(np.float32)
LEN = dict(crash=5., hho=2.5, ride=2.6, bell=3., kick=1.4, snare=1.4, rim=1.4, flam=1.4, tom=2., floor=2.4)
def kit(ev, length, seed=1, room=0.):
    """ev: s=piece. Returns the mixed kit: close mics for weight, overheads for the picture, the room crushed and pushed up"""
    r = rng("kit", seed); N = int(length * SR); B = {k: np.zeros((N, 2)) for k in ("kick", "snare", "oh", "room")}; ev = sorted(ev, key=lambda e: e["t"]); hats = [e["t"] for e in ev if e["s"] in ("hh", "pedal", "hhh")]; seen = {}
    for e in ev:
        p = e["s"]; sec = LEN.get(p, .9); nx = next((t for t in hats if t > e["t"] + .01), 1e9) if p in ("hho", "hhh") else 1e9; oh = hits("oh", p); ks = sorted(oh); q = np.clip(e["v"], 0, 1) * (len(ks) - 1); k = ks[int(np.clip(round(q + r.uniform(-.5, .5) * (1.6 if len(ks) > 9 else .5)), 0, len(ks) - 1))]; seen[p] = seen.get(p, 0) + 1; rr = seen[p]
        base = oh[k][rr % len(oh[k])]; c = TUNE.get(p, 0); g = db(-9 * (1 - e["v"]))
        for bus, mic in (("oh", "oh"), ("room", "room"), *([("kick", "kickmic")] if p == "kick" else [("snare", "snaremic")] if PIECE[p][0] == "snare" else [("snare", "mid")] if p in ("tom", "floor") else [])):
            fn = base.replace("/oh/", f"/{mic}/").replace("/oh_", f"/{mic}_"); alt = glob.glob(os.path.join(os.path.dirname(fn), "*" + os.path.basename(base)[3:])) if not os.path.exists(fn) else [fn]
            if not alt: continue
            x = hit(alt[0], c, sec); n = min(len(x), int((nx - e["t"]) * SR) + 1) if nx < 1e8 else len(x); x = x[:int(sec * SR)]
            x = np.stack([fade(x[:, j], n, int(.05 * SR)) for j in (0, 1)], 1) if n < len(x) else x * np.minimum(1, np.linspace(6, 0, len(x)))[:, None]; add(B[bus], x, e["t"], g)
    return B
def first(x):
    """the lag of a drum recording: samples before the stroke, the same for every microphone"""
    return onset(x, .3)

# ---------- recorders ----------
def consort(ev, length, size="Tenor", seed=1, air=.0):
    """one breath a phrase. slur: no tongue. Long notes warm into a slight vibrato"""
    r = rng("rec", size, seed); N = int(length * SR); y = np.zeros(N); bank = recorders()[size]; ev = sorted(ev, key=lambda e: e["t"]); drift = 0.
    for i, e in enumerate(ev):
        m, fn, real = min(bank, key=lambda q: (abs(q[0] - e["m"]), q[0])); z, _ = note_of(fn, 9.); a = int(.35 * SR * UP); lev = np.sqrt(np.mean(z[a:a + SR * UP] ** 2)) + 1e-9; nx = ev[i + 1]["t"] if i + 1 < len(ev) else 1e9; joined = i + 1 < len(ev) and ev[i + 1].get("slur"); d = (nx - e["t"] + .035) if joined else min(e["d"], nx - e["t"] - .03)
        n = int((d + .25) * SR); u = np.arange(n) / SR; drift = .7 * drift + r.normal(0, 1.6); on = np.clip((u - .55) / .7, 0, 1) * (d > .9); w = np.sin(TAU * np.cumsum(4.7 + .3 * np.sin(u)) / SR); c = 100 * (e["m"] - real) + drift + 7 * on * w - 14 * np.exp(-u / .03) * (0 if e.get("slur") else 1)
        x = at_pitch(z, c, n, .16 if e.get("slur") else 0.) / lev * .1; u = u[:len(x)]; sw = .84 + .16 * np.sin(np.pi * np.clip(u / max(d, .1), 0, 1)); x = x * sw * (1 + .05 * (on * w)[:len(x)])
        if e.get("slur"): k = int(.035 * SR); x[:k] *= np.sin(np.linspace(0, np.pi / 2, k)) ** 2
        add(y, fade(x, int(d * SR) - (int(.035 * SR) if joined else 0), int((.035 if joined else .09) * SR)), e["t"] - (.0 if e.get("slur") else .018), db(-11 * (1 - e["v"])))
    return np.stack([y, y], 1)

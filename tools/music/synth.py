"""Instruments. Two kinds: soundfont patches played by fluidsynth, and our own models (lute, dulcimer, recorder, hurdy-gurdy, frame drum, bell, anvil).
A part is a list of events: dict(t=seconds, d=seconds, m=midi, v=0..1, plus per-instrument extras). Each renderer returns float stereo or mono at SR."""
import os, json, subprocess, tempfile, functools
import numpy as np, mido, soundfile as sf
from scipy.signal import fftconvolve, butter, sosfilt, sosfiltfilt

SR = 44100
SF2 = os.environ.get("ET_SF2", "/usr/share/sounds/sf2/MuseScore_General_Full.sf2")
TAU = 2 * np.pi
hz = lambda m: 440.0 * 2 ** ((np.asarray(m, float) - 69) / 12)
db = lambda x: 10 ** (x / 20)

# ---------- filters ----------
def bp(x, lo, hi, order=2): return sosfilt(butter(order, [lo, min(hi, SR * .47)], "bandpass", fs=SR, output="sos"), x)
def lp(x, f, order=2): return sosfilt(butter(order, f, "lowpass", fs=SR, output="sos"), x)
def hp(x, f, order=2): return sosfilt(butter(order, f, "highpass", fs=SR, output="sos"), x)
def resonate(x, f, t60):
    """two-pole resonator, peak gain about 1"""
    from scipy.signal import lfilter
    r = np.exp(-6.908 / (t60 * SR)); w = TAU * f / SR
    return lfilter([(1 - r * r) * .5, 0, -(1 - r * r) * .5], [1, -2 * r * np.cos(w), r * r], x)

# ---------- soundfont ----------
# name: (bank, program)
PATCH = dict(harp=(0, 46), nylon=(0, 24), piano=(8, 0), cello=(17, 42), viola=(17, 41), celli=(41, 49), violas=(31, 49), violins=(21, 49),
             celli_fast=(41, 48), violas_fast=(31, 48), celli_trem=(41, 44), violas_trem=(31, 44), violins_trem=(21, 44), basses=(51, 49), basses_trem=(51, 44),
             pizz_bass=(50, 45), pizz_celli=(40, 45), pizz_violas=(30, 45), choir=(17, 52), ooh=(17, 53), dulcimer=(0, 15), bells=(0, 14), churchbell=(8, 14),
             timpani=(0, 47), bassdrum=(8, 116), taiko=(0, 116), horns=(17, 60), glock=(0, 9), celesta=(0, 8), contrabass=(17, 43), recorder_s=(0, 74), fiddle=(17, 40), orch=(128, 48))
PPQ, TEMPO = 4800, 500000
EARLY = dict(cello=.10, viola=.10, celli=.13, violas=.15, violins=.15, celli_fast=.05, violas_fast=.06, celli_trem=.05, violas_trem=.05, violins_trem=.05, basses=.12, basses_trem=.05, choir=.10, ooh=.05, horns=.06, pizz_bass=.018, pizz_celli=.016, pizz_violas=.016, contrabass=.06, fiddle=.10)
CACHE = os.environ.get("ET_CACHE", os.path.join(os.path.dirname(__file__), "../../dev/audio/cache")); os.makedirs(CACHE, exist_ok=True)
CH = [c for c in range(16) if c != 9]
def sampled(events, patch, length, bend=True):
    """Every note gets its own MIDI channel in turn, so each has its own swell (sw = level at start, middle, end; sent as CC2) and its own tuning."""
    bank, prog = PATCH[patch]; kit = bank == 128; expr = bank in (17, 21, 31, 41, 51); tun = tuning(patch) if bend and not kit else {}
    tick = lambda t: int(round(max(t, 0) * PPQ * 1e6 / TEMPO)); M = []
    for q, e in enumerate(sorted(events, key=lambda e: e["t"])):
        ch = 9 if kit else CH[q % 15]; m = int(round(e["m"])); t0 = e["t"] - EARLY.get(patch, 0); d = e["d"] + EARLY.get(patch, 0) * .5; C = lambda p, n: mido.Message("control_change", channel=ch, control=p, value=n)
        if tun: M.append((tick(t0) - 2, 1, mido.Message("pitchwheel", channel=ch, pitch=int(np.clip(-tun.get(m, 0) / 200 * 8192, -8192, 8191)))))
        if expr:
            a, b, c = e.get("sw", (.8, 1, .75)); n = max(3, int(d / .03))
            for i in range(n + 1): x = i / n; z = a if x < .5 else c; M.append((tick(t0 + x * d * .999), 1, C(2, int(np.clip(127 * e["v"] * (z + (b - z) * np.sin(x * np.pi)), 1, 127)))))
        M += [(tick(t0), 2, mido.Message("note_on", channel=ch, note=m, velocity=100 if expr else int(np.clip(e["v"] * 127, 1, 127)))), (tick(t0 + d) - 1, 0, mido.Message("note_off", channel=ch, note=m))]
    M.sort(key=lambda x: (x[0], x[1])); mf = mido.MidiFile(ticks_per_beat=PPQ); tr = mido.MidiTrack(); mf.tracks.append(tr)
    tr.append(mido.MetaMessage("set_tempo", tempo=TEMPO))
    for ch in ([9] if kit else CH):
        if not kit: tr.append(mido.Message("control_change", channel=ch, control=0, value=bank))
        tr.append(mido.Message("program_change", channel=ch, program=prog))
    last = 0
    for t, _, msg in M: t = max(t, last); tr.append(msg.copy(time=t - last)); last = t
    tr.append(mido.MetaMessage("end_of_track", time=max(0, tick(length) - last)))
    with tempfile.TemporaryDirectory() as d:
        mf.save(d + "/a.mid")
        subprocess.run(["fluidsynth", "-ni", "-g", "0.6", "-R", "0", "-C", "0", "-r", str(SR), "-o", "synth.midi-bank-select=gs", "-o", "synth.polyphony=512", "-O", "float", "-T", "wav", "-F", d + "/a.wav", SF2, d + "/a.mid"], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        x, _ = sf.read(d + "/a.wav")
    N = int(length * SR); y = np.zeros((N, 2)); y[:min(N, len(x))] = x[:N]
    return y
@functools.lru_cache(None)
def tuning(patch):
    """How many cents each sampled note is off, measured once and kept."""
    fn = os.path.join(CACHE, "tune-%s.json" % patch)
    if os.path.exists(fn): return {int(k): v for k, v in json.load(open(fn)).items()}
    ms = list(range(28, 92)); x = sampled([dict(t=.2 + 2.5 * i, d=2.0, m=m, v=.7) for i, m in enumerate(ms)], patch, 2.5 * len(ms) + 1, bend=False).mean(1); out = {}
    for i, m in enumerate(ms):
        a = int((.45 + 2.5 * i) * SR); y = x[a:a + int(1.6 * SR)] * np.hanning(int(1.6 * SR)); n = 1 << 19; Y = np.abs(np.fft.rfft(y, n)); fr = SR / n; f0 = float(hz(m)); num = den = 0
        for h in range(1, 9):
            lo, hi = int(h * f0 * .97 / fr), int(h * f0 * 1.03 / fr)
            if hi >= len(Y): break
            s = Y[lo:hi] ** 2; c = 1200 * np.log2(((np.arange(lo, hi) * s).sum() / (s.sum() + 1e-20)) * fr / (h * f0)); num += c * s.sum(); den += s.sum()
        out[m] = float(round(num / (den + 1e-20), 1)) if den > 1e-9 else 0.
    json.dump(out, open(fn, "w")); return out

# ---------- plucked and struck strings, by modes ----------
def body_ir(kind, seed=7):
    """A wooden box: a strong air mode, a top-plate mode, then a thinning crowd of small ones."""
    r = np.random.default_rng(seed); n = int(.25 * SR); t = np.arange(n) / SR; h = np.zeros(n); h[0] = 1
    main = dict(lute=[(118, .012, .10), (226, .018, .08), (410, .016, .05), (620, .012, .04)], box=[(95, .03, .1), (180, .03, .09), (330, .02, .07)])[kind]
    for f, a, T in main: h += a * np.sin(TAU * f * t) * np.exp(-6.9 * t / (T * 2))
    for _ in range(110):
        f = np.exp(r.uniform(np.log(300), np.log(6500))); h += r.normal() * .010 * (1 + 1.4 * np.exp(-np.log(f / 1500) ** 2 / .3)) * (700 / f) ** .35 * np.sin(TAU * f * t + r.uniform(0, 6.28)) * np.exp(-6.9 * t / r.uniform(.02, .07))
    return h
_body = functools.lru_cache(None)(body_ir)

STR = dict(  # B inharmonicity, pick position, brightness Hz (soft, hard), s0/s1 damping, course spread in cents, octave strings below this note, body
    lute=dict(B=3e-5, p=.16, br=(3200, 9000), s0=1.5, s1=1.15, cents=2.6, octave=51, body="lute", noise=.14, tilt=.78, len=3.2),
    lute_far=dict(B=3e-5, p=.27, br=(2600, 7500), s0=1.4, s1=1.3, cents=2.2, octave=0, body="lute", noise=.11, tilt=.84, len=3.2),
    dulci=dict(B=2.2e-4, p=.12, br=(4000, 11000), s0=.9, s1=.7, cents=3.2, octave=0, body="box", noise=.06, tilt=.85, len=4.0))
@functools.lru_cache(4096)
def string_note(kind, m, vq, rr):
    s = STR[kind]; r = np.random.default_rng(hash((m * 131 + vq * 17 + rr) & 0xffff)); v = vq / 12
    n = int(s["len"] * SR); t = np.arange(n) / SR; out = np.zeros(n)
    p = s["p"] * r.uniform(.88, 1.12); fc = s["br"][0] + (s["br"][1] - s["br"][0]) * v ** 1.4
    strings = [(0, 0, 1.0, 1), (r.uniform(.6, 1.4) * s["cents"] * (1 if rr % 2 else -1), r.uniform(.0015, .006), .8, 1)]
    if m < s["octave"]: strings[1] = (1.2, r.uniform(.001, .005), .5, 2)
    for cents, delay, amp, mult in strings:
        f0 = float(hz(m)) * mult * 2 ** (cents / 1200); k = np.arange(1, int(min(48, 9000 / f0)) + 1)
        f = k * f0 * np.sqrt(1 + s["B"] * k * k)
        a = np.sin(np.pi * k * p) / k ** s["tilt"] / np.sqrt(1 + (f / fc) ** 4) ** .5
        sig = s["s0"] * (1 + max(0, (m - 50)) * .035) + s["s1"] * (f / 1000) ** 1.25
        d0 = int(delay * SR); tt = t[:n - d0]
        for fi, ai, si in zip(f, a, sig):
            if abs(ai) < 2e-4: continue
            ph = r.uniform(-.25, .25); N = min(len(tt), int(SR * 8.5 / si)); u = tt[:N]
            out[d0:d0 + N] += amp * ai * (.72 * np.sin(TAU * fi * u + ph) * np.exp(-si * 1.35 * u) + .28 * np.sin(TAU * fi * 1.00022 * u + ph) * np.exp(-si * .5 * u))
    a = int(.0012 * SR); out[:a] *= np.linspace(0, 1, a) ** .7
    nb = int(.012 * SR); noise = bp(r.normal(size=nb * 3), 900, 5200) * np.exp(-np.arange(nb * 3) / nb * 2.2); out[:nb * 3] += noise * s["noise"] * (.4 + v)
    out = fftconvolve(out, _body(s["body"]))[:n]
    out[-int(.3 * SR):] *= np.linspace(1, 0, int(.3 * SR))
    return (out / 1.6).astype(np.float32)
def strings(events, kind, length, seed=1):
    r = np.random.default_rng(seed); N = int(length * SR); y = np.zeros((N, 2)); rr = {}
    for e in events:
        m = int(e["m"]); rr[m] = (rr.get(m, r.integers(4)) + 1) % 4; vq = int(np.clip(round(e["v"] * 12), 1, 12))
        x = string_note(kind, m, vq, rr[m]) * (e["v"] ** 1.3) * r.uniform(.94, 1.06)
        i = int(e["t"] * SR); k = int(e["d"] * SR); rel = int((.09 if kind != "dulci" else .35) * SR)
        if k < len(x): x = x[:k + rel * 2].copy(); g = np.ones(len(x)); g[k:] = np.exp(-np.arange(len(x) - k) / rel * 4); x = x * g
        if i < 0: x = x[-i:]; i = 0
        x = x[:max(0, N - i)]; w = np.clip((m - 57) / 40, -.35, .35); # low strings a hair left, high a hair right
        y[i:i + len(x), 0] += x * np.cos((.5 + w * .5) * np.pi / 2) * 1.414; y[i:i + len(x), 1] += x * np.sin((.5 + w * .5) * np.pi / 2) * 1.414
    return y

# ---------- recorder: one breath, one pitch line ----------
def smooth(x, sec):
    n = max(1, int(sec * SR)); c = np.cumsum(np.concatenate([np.full(n, x[0]), x, np.full(n, x[-1])]));
    return ((c[n:] - c[:-n]) / n)[n // 2: n // 2 + len(x)]
def recorder(events, length, seed=3, air=1.0, vib=1.0):
    """events may carry slur=True (no tongue from the note before)."""
    r = np.random.default_rng(seed); N = int(length * SR); ev = sorted(events, key=lambda e: e["t"]); t = np.arange(N) / SR
    pitch = np.full(N, float(ev[0]["m"])); amp = np.zeros(N); chiff = np.zeros(N); vb = np.zeros(N)
    for i, e in enumerate(ev):
        a = int(e["t"] * SR); b = min(N, int((e["t"] + e["d"]) * SR)); nxt = int(ev[i + 1]["t"] * SR) if i + 1 < len(ev) else N
        pitch[a:min(nxt, N)] = e["m"]; n = b - a; x = np.arange(n) / SR
        rise = .016 if e.get("slur") else .045
        env = (1 - np.exp(-x / rise)) * (.86 + .14 * np.sin(np.pi * np.minimum(1, x / max(.2, n / SR)))) * (.93 + .07 * np.exp(-x / .09))
        k = int((.02 if (i + 1 < len(ev) and ev[i + 1].get("slur")) else .07) * SR); k = min(k, n // 2); env[-k:] *= np.cos(np.linspace(0, np.pi / 2, k)) ** 1.0
        amp[a:b] = np.maximum(amp[a:b], env * e["v"])
        if not e.get("slur"): c = int(.05 * SR); u = np.arange(min(c, N - a)) / SR; chiff[a:a + len(u)] += e["v"] * np.exp(-u / .012) * (1 - np.exp(-u / .002)) * r.uniform(.7, 1.2)
        if n / SR > .5: d = np.clip((x - .28) / .45, 0, 1); vb[a:b] = d * vib * min(1.0, n / SR / 1.2)
    drift = lp(r.normal(size=N), 3, 1) ; drift *= 3.5 / (np.std(drift) + 1e-9)
    amp = smooth(amp, .006); press = lp(r.normal(size=N), 7, 1); press *= .03 / (np.std(press) + 1e-9)
    rate = 4.9 + .35 * np.sin(TAU * .17 * t); vph = np.cumsum(rate) / SR * TAU
    cents = drift + 11 * vb * np.sin(vph) + 9 * (amp - .6) # blown harder, it sharpens
    f = hz(smooth(pitch, .014)) * 2 ** (cents / 1200); ph = np.cumsum(f) / SR * TAU
    A = amp * (1 + press + .1 * vb * np.sin(vph + .5)); loud = np.clip(A, 0, 1)
    y = np.zeros(N)
    for h, a, l in [(1, 1, 0), (2, .11, .10), (3, .13, .16), (4, .022, .05), (5, .025, .05), (6, .008, .02), (7, .008, .02)]:
        y += (a * .55 + l * loud ** 1.5) * np.sin(h * ph + .7 * h) * (h * f < 12000)
    y *= A
    # breath: noise shaped by the tube (ring-modulated onto the note) and a little open air
    nz = r.normal(size=N); tube = lp(nz, 260) * 3.2
    y += air * A * (.05 * tube * np.sin(ph + 1) + .035 * tube * np.sin(2 * ph) + .014 * bp(nz, 1600, 6800, 1))
    y += air * chiff * (.10 * bp(nz, 1400, 5200) + .10 * np.sin(3.02 * ph) + .05 * np.sin(5.03 * ph))
    return np.stack([y, y], 1) * .35

# ---------- hurdy-gurdy: rosined wheel, drones and the buzzing bridge ----------
def gurdy(events, length, seed=5, buzz=None):
    """events are drone/melody strings. buzz: list of (t, strength) for the trompette's rasp."""
    r = np.random.default_rng(seed); N = int(length * SR); t = np.arange(N) / SR; y = np.zeros(N)
    wheel = 1.35; wob = 1 + .08 * np.sin(TAU * wheel * t) + .04 * np.sin(TAU * 2 * wheel * t + 1)
    B = np.zeros(N)
    for bt, s in (buzz or []):
        i = int(bt * SR); u = np.arange(min(int(.3 * SR), N - i)) / SR; B[i:i + len(u)] += s * (1 - np.exp(-u / .012)) * np.exp(-u / .075)
    for e in events:
        a = int(e["t"] * SR); b = min(N, int((e["t"] + e["d"]) * SR)); n = b - a
        if n < 200: continue
        u = np.arange(n) / SR; env = np.minimum(1, u / .16) * np.minimum(1, (n / SR - u) / .09); sw = e.get("sw")
        if sw: env = env * np.interp(u, [0, n / SR / 2, n / SR], sw)
        for c in (-3.1, 2.4):
            dr = lp(r.normal(size=n), 2, 1); dr *= 2 / (np.std(dr) + 1e-9); f = float(hz(e["m"])) * 2 ** ((c + dr) / 1200); ph = np.cumsum(f) / SR * TAU + r.uniform(0, 6)
            x = np.zeros(n)
            for h in range(1, int(min(34, 7000 / hz(e["m"]))) + 1): x += np.sin(h * ph + .35 * h * h) / h ** 1.05
            b0 = B[a:b]; x = x * wob[a:b] + 1.5 * b0 * np.tanh(3.5 * x) * .6
            y[a:b] += x * env * e["v"] * .25
        nz = bp(r.normal(size=n), 900, 4200); y[a:b] += nz * env * e["v"] * .02 * wob[a:b]
    out = .25 * y
    for f, T, g in [(240, .02, .8), (430, .018, .9), (760, .012, .7), (1250, .01, .55), (2300, .006, .3)]: out += g * resonate(y, f, T)
    out = lp(out, 5200, 1); return np.stack([out, np.roll(out, 11)], 1) * .5

# ---------- skin, wood, metal ----------
def modes(spec, length, seed=0, drop=0., dropT=.03, attack=.0006, jitter=0.):
    r = np.random.default_rng(seed); n = int(length * SR); t = np.arange(n) / SR; y = np.zeros(n); g = drop * dropT * (1 - np.exp(-t / dropT))
    for f, a, T in spec:
        f = f * (1 + jitter * r.normal())
        if f < SR * .45: y += a * np.sin(TAU * f * (t + g) + r.uniform(-.4, .4)) * np.exp(-6.908 * t / T)
    k = max(2, int(attack * SR)); y[:k] *= np.linspace(0, 1, k); return y
MEM = [1, 1.594, 2.136, 2.296, 2.653, 2.918, 3.156, 3.501, 3.6, 4.06, 4.6, 5.1, 5.8, 6.7]
def skin(f0, stroke, v, seed):
    """a hand on a frame drum: dum (thumb, open), tek (ring finger, edge), ka (slap, damped), brush"""
    r = np.random.default_rng(seed); j = r.uniform(.985, 1.015); n = int(1.1 * SR); nz = r.normal(size=n); t = np.arange(n) / SR
    if stroke == "dum":
        sp = [(f0 * j * m, a, T) for m, a, T in zip(MEM, [1, .5, .22, .16, .1, .07, .05, .035, .03, .02, .012, .01, .006, .004], [.75, .42, .3, .26, .2, .17, .14, .12, .1, .09, .08, .07, .06, .05])]
        y = modes(sp, 1.1, seed, drop=.10 + .12 * v, dropT=.03, attack=.0018) + .22 * lp(nz, 900) * np.exp(-t / .010) * v
    elif stroke == "tek":
        sp = [(f0 * j * m, a, T * .6) for m, a, T in zip(MEM, [.12, .34, .4, .42, .4, .36, .34, .3, .26, .24, .2, .18, .14, .12], [.5, .4, .34, .3, .26, .22, .2, .18, .16, .14, .12, .1, .09, .08])]
        y = .8 * modes(sp, 1.1, seed, drop=.03, attack=.0007) + .30 * bp(nz, 700, 4200, 1) * np.exp(-t / .006)
    elif stroke == "ka":
        sp = [(f0 * j * m * 1.06, a, T * .28) for m, a, T in zip(MEM, [.3, .4, .4, .42, .4, .36, .34, .3, .26, .24, .2, .18, .14, .12], [.5, .4, .34, .3, .26, .22, .2, .18, .16, .14, .12, .1, .09, .08])]
        y = .8 * modes(sp, 1.1, seed, attack=.0006) + .5 * bp(nz, 500, 3200, 1) * np.exp(-t / .009)
    else: # brush: fingertips across the head
        e = np.sin(np.pi * np.clip(t / .11, 0, 1)) ** 2; y = .35 * bp(nz, 700, 4200, 1) * e
    return y * v
def drum(events, length, seed=11, f0=92):
    r = np.random.default_rng(seed); N = int(length * SR); y = np.zeros(N)
    for e in events:
        x = skin(e.get("f0", f0), e["s"], e["v"], int(r.integers(6)) + 100 * ["dum", "tek", "ka", "brush"].index(e["s"])); i = max(0, int(e["t"] * SR)); x = x[:N - i]
        if e.get("cut"): k = int(e["cut"] * SR); x = x[:k + 1500]; x[k:] *= np.linspace(1, 0, len(x) - k) if len(x) > k else 1
        y[i:i + len(x)] += x
    return np.stack([y, np.roll(y, 9)], 1) * .7
def struck(events, length, maker, seed=13, width=.0):
    """anything rung: maker(m, v, rr) -> mono array"""
    r = np.random.default_rng(seed); N = int(length * SR); y = np.zeros((N, 2)); cache = {}
    for e in events:
        k = (e["m"], round(e["v"], 1), int(r.integers(3)))
        if k not in cache: cache[k] = maker(*k)
        x = cache[k]; i = max(0, int(e["t"] * SR)); x = x[:N - i]; p = .5 + e.get("pan", 0) * .5
        y[i:i + len(x), 0] += x * np.cos(p * np.pi / 2) * 1.414 * e["v"]; y[i:i + len(x), 1] += x * np.sin(p * np.pi / 2) * 1.414 * e["v"]
    return y
def anvil(m, v, rr):
    f = float(hz(m)); rat = [1, 1.003, 2.31, 2.76, 4.1, 5.43, 6.9, 8.9, 11.2]
    return .5 * modes([(f * k, a, T) for k, a, T in zip(rat, [.55, .3, .5, .6, .42, .3, .2, .12, .06], [1.5, 1.4, 1.0, .9, .6, .45, .3, .2, .14])], 2.0, rr, attack=.0005, jitter=.003) + .25 * modes([(150, 1, .12), (236, .6, .09)], 2.0, rr)
def bronze(m, v, rr):
    """a tuned bell: hum, prime, tierce, quint, nominal and up; warbling pairs"""
    f = float(hz(m)); sp = []
    for k, a, T in [(.5, .45, 7), (1, .6, 5), (1.19, .42, 4), (1.5, .2, 3), (2, .75, 3), (2.51, .2, 1.8), (2.66, .16, 1.6), (3.01, .2, 1.3), (4.17, .15, .9), (5.43, .08, .6), (6.8, .05, .4)]:
        sp += [(f * k, a, T), (f * k * (1 + .7 / (f * k)), a * .4, T * .9)]
    return .33 * modes(sp, 6.0, rr, attack=.002)
def zill(m, v, rr):
    f = float(hz(m)); return .3 * modes([(f * k, a, T) for k, a, T in [(1, .8, .7), (1.007, .4, .6), (1.48, .3, .45), (2.07, .4, .4), (2.74, .22, .25), (3.3, .12, .16)]], 1.0, rr, attack=.001, jitter=.002)

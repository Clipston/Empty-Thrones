"""The recordings the band is made of (see README: all CC0), read once, trimmed to their attack, and their tuning measured.
find(...) returns notes as dicts: x = mono or stereo float at SR, m = the pitch it really sounds (midi, fractional)."""
import os, re, glob, json, functools
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
SR = 48000
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
LIB = os.environ.get("ET_SAMPLES", ROOT + "/dev/audio/samples"); CACHE = os.environ.get("ET_CACHE", ROOT + "/dev/audio/cache"); os.makedirs(CACHE, exist_ok=True)
PC = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
def midi(s): m = re.match(r"([A-G])([#sb]?)(-?\d)$", s); return PC[m[1]] + {"#": 1, "s": 1, "b": -1, "": 0}[m[2]] + 12 * (int(m[3]) + 1)
hz = lambda m: 440.0 * 2 ** ((np.asarray(m, float) - 69) / 12)

@functools.lru_cache(600)
def read(fn, mono=False):
    x, sr = sf.read(fn, always_2d=True)
    if sr != SR: g = np.gcd(sr, SR); x = resample_poly(x, SR // g, sr // g, axis=0)
    return x.mean(1) if mono else x
def onset(x, frac=.12):
    """where the note speaks: the first 1 ms that reaches `frac` of the loudest in its first second"""
    e = np.abs(x[:SR] if x.ndim == 1 else x[:SR].max(1)); k = 48; n = len(e) // k; b = e[:n * k].reshape(n, k).max(1); return max(0, int(np.argmax(b > frac * b.max())) * k - 24)
def pitch(x, near, at=.18, dur=.8):
    """the sounding pitch within a semitone and a half of `near` (midi): harmonics weighed by their strength"""
    a = int(at * SR); y = x[a:a + int(dur * SR)]
    if len(y) < 4000: return float(near)
    y = y * np.hanning(len(y)); n = 1 << 19; Y = np.abs(np.fft.rfft(y, n)); fr = SR / n; best = (0, near)
    cents = np.arange(-150, 151, 1.); f0 = hz(near) * 2 ** (cents / 1200); s = np.zeros(len(cents))
    for h in range(1, 7): k = h * f0 / fr; k = k[k < len(Y) - 2]; i = k.astype(int); s[:len(k)] += np.minimum(Y[i], Y.max()) / h ** .5 if len(k) else 0
    return float(near + cents[int(np.argmax(s))] / 100)
def tuned(name, files, octave=0, at=.18, dur=.8):
    """{file: real pitch}, measured once and kept. files: [(fn, nominal midi)]"""
    fn = f"{CACHE}/pitch-{name}.json"
    if os.path.exists(fn):
        d = json.load(open(fn))
        if len(d) == len(files): return d
    d = {os.path.relpath(f, LIB): pitch((lambda x: x[onset(x):])(read(f, True)), m + octave, at, dur) for f, m in files}; json.dump(d, open(fn, "w")); return d

@functools.lru_cache(None)
def steel():
    """{string 0-5: {midi: [soft, medium, hard]}} as (file, real pitch)"""
    fs = []; S = ["LowE", "A", "D", "G", "B", "HighE"]
    for f in sorted(glob.glob(LIB + "/meta/systems/instruments/meta-steel-guitar/ogg/*.ogg")): m = re.search(r"String(\w+)_Vel0(\d)_(\w+)_01", f); fs.append((f, midi(m[3]), S.index(m[1]), int(m[2]) - 1))
    t = tuned("steel", [(f, m) for f, m, *_ in fs]); out = {s: {} for s in range(6)}
    for f, m, s, v in fs: out[s].setdefault(m, [None] * 3)[v] = (f, t[os.path.relpath(f, LIB)])
    return out
@functools.lru_cache(None)
def jazzbass():
    fs = []; S = ["E", "A", "D", "G"]
    for f in sorted(glob.glob(LIB + "/meta/systems/instruments/meta-electric-bass/ogg/*.ogg")): m = re.search(r"String(\w)_(\w+)_(\w+)_01", f); fs.append((f, midi(m[3]), S.index(m[1]), m[2]))
    t = tuned("bass", [(f, m) for f, m, *_ in fs]); return {(st, s, m): (f, t[os.path.relpath(f, LIB)]) for f, m, s, st in fs}
@functools.lru_cache(None)
def fender():
    """[(midi, soft?, file, real pitch)]"""
    fs = []
    for f in sorted(glob.glob(LIB + "/electric-guitar-FSBS-direct/samples/bridge/*.wav")): m = re.match(r"([A-G]#?\d)_s(\d)_(soft_)?(\d+)", os.path.basename(f)); fs.append((f, midi(m[1]), bool(m[3])))
    t = tuned("fender", [(f, m) for f, m, _ in fs]); return [(m, soft, f, t[os.path.relpath(f, LIB)]) for f, m, soft in fs]
@functools.lru_cache(None)
def recorders(art="Sustain"):
    """{size: [(midi, file, real pitch)]}. The library writes them an octave below what they sound."""
    out = {}
    for size in ("Bass", "Tenor", "Alto", "Soprano"):
        fs = [(f, midi(re.search(r"_([A-G]#?\d)_", os.path.basename(f))[1])) for f in sorted(glob.glob(f"{LIB}/vcsl/Aerophones/Edge-blown Aerophones/Baroque {size} Recorder/{art}/*.wav"))]
        if fs: t = tuned(f"rec-{size}-{art}", fs, 12, .4, 1.6); out[size] = [(round(t[os.path.relpath(f, LIB)]), f, t[os.path.relpath(f, LIB)]) for f, m in fs]
    return out
DRUMS = LIB + "/virtuosity_drums/Samples"

"""The recordings the orchestra is made of (see README: all CC0), trimmed to their attack, with their tuning measured and their loudness evened out.
bank(name) -> {dynamic layer 0..n: [(midi really sounding, file)]}; hits(name) -> [[file, ...] softest first]."""
import os, re, glob, json, functools
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
SR = 48000
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
LIB = os.environ.get("ET_SAMPLES", ROOT + "/dev/audio/samples"); CACHE = os.environ.get("ET_CACHE", ROOT + "/dev/audio/cache"); os.makedirs(CACHE, exist_ok=True)
PC = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
def midi(s): m = re.match(r"([A-G])([#b]?)(-?\d)$", s); return PC[m[1]] + {"#": 1, "b": -1, "": 0}[m[2]] + 12 * (int(m[3]) + 1)
hz = lambda m: 440.0 * 2 ** ((np.asarray(m, float) - 69) / 12)

def read(fn):
    """stereo at SR"""
    x, sr = sf.read(fn, always_2d=True); x = x[:, :2] if x.shape[1] > 1 else np.repeat(x, 2, 1)
    if sr != SR: g = np.gcd(sr, SR); x = resample_poly(x, SR // g, sr // g, axis=0)
    return x - x.mean(0)
def level(x, w=.03):
    """loudness over time, one value a millisecond"""
    k = SR // 1000; p = (x ** 2).sum(1); p = p[:len(p) // k * k].reshape(-1, k).mean(1); n = max(1, int(w * 1000)); return np.sqrt(np.convolve(p, np.ones(n) / n, "same") + 1e-14)
def onset(x, frac=.12):
    """where the note speaks: the first millisecond that reaches `frac` of the loudest in its first second"""
    b = level(x[:SR], .002); return int(np.argmax(b > frac * b.max())) * (SR // 1000)
def pitch(x, near, at=.25, dur=.9):
    """the sounding pitch within a semitone and a half of `near` (midi): harmonics weighed by their strength"""
    a = int(min(at * SR, len(x) * .2)); y = x[a:a + int(dur * SR)].mean(1)
    if len(y) < 3000: return float(near)
    y = y * np.hanning(len(y)); n = 1 << 19; Y = np.abs(np.fft.rfft(y, n)); fr = SR / n; cents = np.arange(-150, 151, 1.); f0 = hz(near) * 2 ** (cents / 1200); s = np.zeros(len(cents))
    for h in range(1, 9): k = h * f0 / fr; ok = k < len(Y) - 2; s[ok] += np.sqrt(Y[k[ok].astype(int)]) / h ** .3
    return float(near + cents[int(np.argmax(s))] / 100)

V, B, P, R = "vsco2/", "vsco2/Brass/", "vsco2/VSCO 1 Percussion/", "vcsl/"; M, I, E, Z = R + "Membranophones/Struck Membranophones/", R + "Idiophones/Struck Idiophones/", R + "Aerophones/Edge-blown Aerophones/", R + "Chordophones/"
S = V + "Strings/"; W = V + "Woodwinds/"
# name: (files, semitones between the written and the sounding octave)
PITCHED = {
    "violins": (S + "Violin Section/susVib/*", 12), "violas": (S + "Viola Section/susvib/*", 12), "cellos": (S + "Cello Section/susvib/*", 12), "basses": (S + "Solo Contrabass/SusVib/*", 12), "violin": (S + "Solo Violin/Arco Vib/*", 0),
    "violins trem": (S + "Violin Section/Trem/*", 12), "violas trem": (S + "Viola Section/trem/*", 12), "cellos trem": (S + "Cello Section/trem/*", 12), "basses trem": (S + "Solo Contrabass/Trem/*", 12),
    "violins spic": (S + "Violin Section/Spic/*", 12), "violas spic": (S + "Viola Section/spic/*", 12), "cellos spic": (S + "Cello Section/spic/*", 12), "basses spic": (S + "Solo Contrabass/Spic/*", 12),
    "violins pizz": (S + "Violin Section/Pizz/*", 12), "violas pizz": (S + "Viola Section/pizz/*", 12), "cellos pizz": (S + "Cello Section/pizzT/*", 12), "basses pizz": (S + "Solo Contrabass/Pizz/*", 12),
    "horns": (B + "F Horn/sus/*", 12), "trombones": (B + "Tenor Trombone/sus/*", 12), "tuba": (B + "Tuba/sus/*", 12), "trumpets": (B + "Trumpet/sus/*", 12), "horns stac": (B + "F Horn/stac/*", 12), "trombones stac": (B + "Tenor Trombone/stac/*", 12), "tuba stac": (B + "Tuba/stac/*", 12), "trumpets stac": (B + "Trumpet/stac/*", 12),
    "oboe": (W + "Oboe/Vib/*", 12), "clarinet": (W + "Clarinet/susLong/*", 12), "flute": (W + "Flute/expvib/*", 12), "bassoon": (W + "Bassoon/sus/*", 12), "flute stac": (W + "Flute/stac/*", 12), "bassoon stac": (W + "Bassoon/stac/*", 12), "clarinet stac": (W + "Clarinet/stac/*", 12),
    "recorder tenor": (E + "Baroque Tenor Recorder/Sustain/*", 12), "recorder alto": (E + "Baroque Alto Recorder/Sustain/*", 12), "recorder bass": (E + "Baroque Bass Recorder/Sustain/*", 12),
    "organ": (E + "Pipe Organ/Loud/*", 12), "organ soft": (E + "Pipe Organ/Quiet/*", 12), "organ pedal": (E + "Pipe Organ/Loud Pedal/*", 12), "psaltery": (Z + "Zithers/Psaltery, Bowed and Plucked/LongBow/*", 12), "psaltery pluck": (Z + "Zithers/Psaltery, Bowed and Plucked/Pluck/*", 12),
    "harp": (Z + "Composite Chordophones/Concert Harp/*", 0), "tranh": (Z + "Zithers/Dan Tranh/Normal/*", 12), "tranh vib": (Z + "Zithers/Dan Tranh/Vibrato/*", 12), "tranh trem": (Z + "Zithers/Dan Tranh/Tremolo/*", 12), "guitar": ("nylon/samples/*", 0), "bells": (I + "Tubular Bells 1/*", 12)}
TIMP = {k: m for k, m in zip("1B 1C 1D 2A 2B 3A 3B 3C 4A".split(), (38.7, 40.0, 41.9, 43.2, 45.3, 46.1, 48.1, 50.0, 53.3))}
DYN = {k: i for i, k in enumerate("ppp pp p mp mf f ff fff".split())}
def _dyn(b):
    m = re.search(r"_(?:v|vl|Vel)(\d+)", b)
    if m: return int(m[1])
    m = re.search(r"_(p{1,4}|mp|mf|f{1,4})\d?(?:[_\.]|$)", b); return DYN.get(m[1], 0) if m else 0
@functools.lru_cache(None)
def bank(name):
    fn = f"{CACHE}/bank-{name}.json"
    if os.path.exists(fn): d = json.load(open(fn))
    elif name == "timpani": d = [[_dyn(f), TIMP[k], f] for f in sorted(os.path.relpath(f, LIB) for f in glob.glob(f"{LIB}/{M}Timpani 2/Hit/*.wav")) for k in [re.search(r"Timpani(\w\w)_", f)[1]] if k in TIMP]; json.dump(d, open(fn, "w"))
    else:
        pat, oct_ = PITCHED[name]; d = []
        for f in sorted(glob.glob(f"{LIB}/{pat}")):
            b = os.path.basename(f); m = re.search(r"(?:^|_)([A-G]#?)(-?\d)(?=[_\.])", b)
            if not m or "_rel" in b: continue
            near = midi(m[1] + m[2]) + oct_; real = near if name == "bells" else pitch((lambda x: x[onset(x):])(read(f)), near); d.append([_dyn(b), near if abs(real - near) > .3 and re.search("spic|stac|pizz|trem", name) else real, os.path.relpath(f, LIB)])      # a note too short to measure is taken at its word
        assert d, name; json.dump(d, open(fn, "w"))
    layers = sorted({q[0] for q in d}); full = [l for l in layers if sum(q[0] == l for q in d) >= .5 * max(sum(q[0] == k for q in d) for k in layers)]      # a dynamic only a few notes were recorded at joins the nearest full one
    out = {i: [] for i in range(len(full))}
    for l, m, f in d: out[min(range(len(full)), key=lambda i: abs(full[i] - l))].append((m, f))
    return out
# drums and metal
STRUCK = {"giant": P + "drums/other/ethnic/giant/mallet/*hit*", "giant stick": P + "drums/other/ethnic/giant/sticks/*hit*", "giant rim": P + "drums/other/ethnic/giant/*rimshot*", "giant hand": P + "drums/other/ethnic/giant/hand/*hit*", "bass drum": M + "Bass Drum 1/*", "bass drum soft": M + "Bass Drum 2/bassdrum_hit_*",
    "frame": M + "Frame Drum/HDrumL_Hit_*", "frame muted": M + "Frame Drum/HDrumL_HitMuted_*", "frame high": M + "Frame Drum/HDrumS_Hit_*", "frame high muted": M + "Frame Drum/HDrumS_HitMuted_*", **{f"darbuka {i}": M + f"Darbuka/Darbuka_{i}_*" for i in range(1, 6)},
    "tom": M + "Tom 1/Mallet/*", "tom low": M + "Tom 2/Mallet/*", "tom stick": M + "Tom 2/Stick/*", "snare": M + "Snare Drum, Rope Tension/Low/*_sn_*", "snare off": M + "Snare Drum, Rope Tension/Low/*_ns_*", "anvil": I + "Anvil/Anvil_Hit1*", "anvil high": I + "Anvil/Anvil_Hit2*", "brake": I + "Brake Drum/BrakeDrum1_Hammer*",
    "gong": P + "varMetal/Gong/**/gong_hit_*", "clash": I + "Clash Cymbals 1/cymbal_crash1_[fmp]*", "cymbal": I + "Suspended Cymbal 1/susCymb1_hit_[fmp]*", "swell": I + "Suspended Cymbal 1/susCymb1_cresc_2s*", "swell long": I + "Suspended Cymbal 1/susCymb1_cresc_4s*", "finger cymbal": I + "Finger Cymbals/*", "tambourine": I + "Tambourine 1/Tamb1_Hit*", "shaker": I + "Shaker, Small/*", "claves": I + "Claves/*", "claps": I + "Claps/*", "triangle": "vsco2/Percussion/Triangle3-Hit_*", "ocean": R + "Membranophones/Other Membranophones/Ocean Drum/*", "drum roll": M + "Bass Drum 2/bassdrum_cresc_med*", "drum roll short": M + "Bass Drum 2/bassdrum_cresc_short*"}
@functools.lru_cache(None)
def hits(name):
    out = {}
    for f in sorted(glob.glob(f"{LIB}/{STRUCK[name]}", recursive=True)):
        if f.endswith((".wav", ".flac")) and "_rel" not in f: out.setdefault(_dyn(os.path.basename(f)), []).append(f)
    assert out, name; return [out[k] for k in sorted(out)]
if __name__ == "__main__":      # what there is, and how well it was tuned
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor() as p:
        for n, b in zip([*PITCHED, "timpani"], p.map(bank, [*PITCHED, "timpani"])): a = sorted(m for l in b.values() for m, _ in l); off = [abs(m - round(m)) for m in a]; print(f"{n:16s} {len(b)} layers, {len(a):3d} notes {a[0]:.1f}-{a[-1]:.1f}, widest gap {max(np.diff(sorted({round(q) for q in a})), default=0)}, worst tuning {max(off)*100:.0f} cents")
    for n in STRUCK: print(f"{n:16s} {[len(q) for q in hits(n)]}")

"""python build.py [names...]   renders the music to dev/audio/wav and v2/audio/*.mp3. See README.md."""
import sys, os, json, hashlib, subprocess, time
import numpy as np, soundfile as sf
from concurrent.futures import ProcessPoolExecutor
from synth import *; from mix import *; import score
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")); WAV = ROOT + "/dev/audio/wav"; OUT = ROOT + "/v2/audio"
LEAD = .5      # seconds rendered before beat one (bows that speak early, a hand that rushes)
PAD = .3       # the file carries this much of the loop again on either side, so its edges and the encoder's padding never matter
TARGET = {"title": -18.5, "table-base": -21, "table-pulse": -20.5, "table-peril": -20.5, "hall-iron": -24, "hall-stone": -24.5, "hall-gold": -24.5, "campaign": -18, "victory": -17, "defeat": -19}
CEIL = {"table-base": -3, "table-pulse": -5, "table-peril": -4}; SHELF = {"title": 6.5, "table-base": 8, "table-pulse": 3, "table-peril": 5.5, "hall-iron": 7, "hall-stone": 5, "hall-gold": 2.5, "campaign": 5.5, "victory": 4.5, "defeat": 7.5}  # air, above 2.6 kHz
KBPS = {"title": 112, "table-base": 112, "table-pulse": 96, "table-peril": 96, "hall-iron": 80, "hall-stone": 80, "hall-gold": 80, "campaign": 112, "victory": 96, "defeat": 80}

def voice(kind, ev, length, track, name):
    if kind in STR: return strings(ev, kind, length, seed=len(ev))
    if kind == "recorder": return recorder(ev, length)
    if kind == "gurdy": return gurdy(ev, length, buzz=[(track.sec(b) + LEAD, s) for b, s in getattr(track, "buzz", [])])
    if kind == "drum": return drum(ev, length)
    if kind == "anvil": return struck(ev, length, anvil)
    if kind == "bronze": return struck(ev, length, bronze)
    if kind == "zill": return struck(ev, length, zill)
    if kind == "breath":
        r = np.random.default_rng(4); y = np.zeros((int(length * SR), 2))
        for e in ev:
            n = int(e["d"] * SR); i = int(e["t"] * SR); u = np.linspace(0, 1, n); nz = r.normal(size=(n, 2)); env = u ** 1.8 * np.clip((1 - u) / .06, 0, 1)
            y[i:i + n] += (np.stack([bp(nz[:, c], 500, 1500, 1) * (1 - u) + bp(nz[:, c], 1100, 3600, 1) * u for c in (0, 1)], 1) * env[:, None] * e["v"])[:max(0, len(y) - i)]
        return y
    return sampled(ev, kind, length)
def render_part(a):
    track, name, length = a; c = track.cfg[name]; ev = track.timed(name, LEAD); src = open(os.path.join(os.path.dirname(__file__), "synth.py")).read()
    key = hashlib.md5(repr((ev, c["layers"], length, getattr(track, "buzz", 0) if any(l[0] == "gurdy" for l in c["layers"]) else 0, SF2, src)).encode()).hexdigest(); fn = CACHE + "/" + key + ".npy"
    if os.path.exists(fn): return np.load(fn).astype(float)
    y = 0
    for kind, g in c["layers"]:
        x = voice(kind, ev, length, track, name); y = y + x * db(g - 20 - lufs(x))
    np.save(fn, y.astype(np.float32)); return y
def strip(a):
    track, name, _ = a; c = {k: v for k, v in track.cfg[name].items() if k not in ("layers", "hum", "push", "vhum", "through")}; dry, wet = channel(render_part(a), **c); return (dry + wet).astype(np.float32)
def mixdown(track, pool):
    length = track.period + LEAD + 4.5; names = list(track.parts); rep = list(zip(names, pool.map(strip, [(track, n, length) for n in names]))); total = sum(v.astype(float) for _, v in rep)
    return total, rep
def produce(track, pool):
    x, rep = mixdown(track, pool); L = int(LEAD * SR)
    if track.loop:
        y = wrap(x[L:], track.period); y[-L:] += x[:L]; y = master(y, TARGET[track.name], shelf=SHELF[track.name], ceiling=CEIL.get(track.name, -1.6)); P = len(y); k = int(PAD * SR); out = np.concatenate([y[-k:], y, y[:k]]); meta = dict(start=PAD, period=track.period)
    elif track.name == "victory": # the fanfare, then the quiet bars; the loop joins 5 s into them, where the fanfare has died away
        q, rq = mixdown(score.after(), pool); q = q[L:]; P = score.after().period; a, p, j = int((PAD + track.period) * SR), int(P * SR), int(5 * SR); y = np.zeros((a + p + j + int(PAD * SR), 2))
        f = x[L - int(PAD * SR):]; y[:len(f)] += f[:len(y)]
        for o in (a, a + p): k = min(len(q), len(y) - o); y[o:o + k] += q[:k]
        out = master(y, TARGET["victory"], loop=False, shelf=SHELF["victory"]); meta = dict(start=PAD, loop=PAD + track.period + 5, period=P); rep += rq
    else: y = master(x[L - int(PAD * SR):], TARGET[track.name], loop=False, shelf=SHELF[track.name]); out = y; meta = dict(start=PAD)
    return out, meta, rep
def encode(x, name, kbps):
    os.makedirs(WAV, exist_ok=True); os.makedirs(OUT, exist_ok=True); w = f"{WAV}/{name}.wav"; sf.write(w, x, SR, subtype="PCM_24")
    subprocess.run(["lame", "--quiet", "--cbr", "-b", str(kbps), "-q", "0", "--resample", "44.1", "-m", "j", "--lowpass", "17" if kbps >= 112 else "16" if kbps >= 96 else "14", "--tt", name, w, f"{OUT}/{name}.mp3"], check=True)
    return os.path.getsize(f"{OUT}/{name}.mp3")
if __name__ == "__main__":
    want = sys.argv[1:]
    with ProcessPoolExecutor(4) as pool:
        for t in score.all_tracks():
            if want and t.name not in want: continue
            t0 = time.time(); x, meta, rep = produce(t, pool); size = encode(x, t.name, KBPS[t.name])
            np.savez_compressed(f"{WAV}/{t.name}-parts.npz", **{n.replace(" ", "_"): (v[::4].mean(1)).astype(np.float32) for n, v in rep})
            print(f"{t.name:12s} {len(x)/SR:6.1f}s {size/1e6:.2f}MB  {lufs(x):.1f} LUFS  peak {true_peak(x):.1f} dB  {meta}  ({time.time()-t0:.0f}s)", flush=True)

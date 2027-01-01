"""python build.py [names...]   renders the music to dev/audio/wav and v2/audio/*.mp3. See README.md."""
import os; os.environ.setdefault("OMP_NUM_THREADS", "1"); os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
import sys, hashlib, subprocess, time
from concurrent.futures import ProcessPoolExecutor
from band import *; from mix import *; import score
WAV = ROOT + "/dev/audio/wav"; OUT = ROOT + "/v2/audio"
LEAD = .5      # seconds rendered before beat one (a hand that rushes)
PAD = .3       # the file carries this much of the loop again on either side, so its edges and the encoder's padding never matter
JOIN = 5       # the victory's quiet loop joins this far into its first round, where the last chord has died away
TARGET = {"title": -16.5, "table-calm": -20.5, "table-stir": -21, "table-drive": -18.5, "table-blaze": -17, "hall-iron": -25, "hall-stone": -26, "hall-gold": -26.5, "campaign": -17.5, "victory": -14.5, "defeat": -19}
CEIL = {"table-calm": -4, "table-stir": -5, "table-drive": -3, "table-blaze": -3}      # room for the others on top
KBPS = {"title": 192, "campaign": 192, "table-calm": 192, "table-drive": 160, "table-blaze": 160, "table-stir": 160, "victory": 192, "defeat": 160}
MASTER = {}
def play(who, ev, length, beat):
    k = who[0]
    if k == "steel": return acoustic(ev, length, who[1])
    if k == "rec": return consort(ev, length, who[1])
    if k == "twelve": return twelve(ev, length, who[1])
    if k == "bass": return bass(ev, length, 1, who[1], who[2])
    if k == "kit": return kit(ev, length, who[1])
    if k == "rhythm": return rhythm(ev, length, who[1], who[2])
    if k == "lead": return lead(ev, length, who[1], who[2], beat)
def strip(a):
    """one part, played and put through its channel; kept until the notes, the player or the channel change"""
    track, name, length = a; c = track.cfg[name]; ev = track.timed(name, LEAD); here = os.path.dirname(os.path.abspath(__file__)); src = open(here + "/band.py").read() + open(here + "/mix.py").read().split("def wrap")[0]
    key = hashlib.md5(repr((ev, c, length, track.sec(.5), src)).encode()).hexdigest(); fn = f"{CACHE}/{key}.npy"
    if os.path.exists(fn): return np.load(fn)
    x = play(c["who"], ev, length, track.sec(.5)); y = (drums(x, **c["strip"]) if c["who"][0] == "kit" else channel(x, **c["strip"])).astype(np.float32); np.save(fn, y); return y
SPILL = 5      # seconds kept after the last bar, for what still rings
def parts(track): return [(track, n, track.period + LEAD + SPILL) for n in track.parts]
def mixdown(track):
    y = 0
    for a in parts(track): y = y + strip(a)      # single precision: 24 bits is what the file keeps
    return y
def produce(track):
    x = mixdown(track); L = int(LEAD * SR); k = int(PAD * SR); how = dict(ceiling=CEIL.get(track.name, -1.5), **MASTER.get(track.name, {}))
    if track.loop: y = wrap(x[L:], track.period); y[-L:] += x[:L]; y = master(y, TARGET[track.name], **how); return np.concatenate([y[-k:], y, y[:k]]), f"loop {track.period:.1f}"
    if track.name == "victory":      # the last climb, then the quiet bars, which go round
        t = score.after(); q = mixdown(t); q = q[L:]; a, p, j = int((PAD + track.period) * SR), int(t.period * SR), JOIN * SR; y = np.zeros((a + p + j + k, 2)); f = x[L - k:]; y[:len(f)] += f[:len(y)]
        for o in (a, a + p): n = min(len(q), len(y) - o); y[o:o + n] += q[:n]
        return master(y, TARGET["victory"], loop=False, **how), f"AFTER at {PAD + track.period + JOIN:.2f}, period {t.period}"
    return master(x[L - k:], TARGET[track.name], loop=False, **how), "once"
def encode(x, name, kbps, dirs=(WAV, OUT), cut=None):
    for d in dirs: os.makedirs(d, exist_ok=True)
    w = f"{WAV}/{name}.wav"; sf.write(w, x, SR, subtype="PCM_24")
    subprocess.run(["lame", "--quiet", "--cbr", "-b", str(kbps), "-q", "0", "--resample", "48", "-m", "j", "--lowpass", str(cut or (19 if kbps >= 192 else 17.5 if kbps >= 160 else 16)), "--tt", name, w, f"{OUT}/{name}.mp3"], check=True); return os.path.getsize(f"{OUT}/{name}.mp3")
def finish(track): t0 = time.time(); x, how = produce(track); size = encode(x, track.name, KBPS.get(track.name, 128)); return f"{track.name:12s} {len(x)/SR:6.1f}s {size/1e6:.2f}MB  {lufs(x):.1f} LUFS  peak {true_peak(x):.1f} dB  {how}  ({time.time()-t0:.0f}s)"
def warm(a): strip(a)
if __name__ == "__main__":
    want = sys.argv[1:]; T = [t for t in score.all_tracks() if not want or t.name in want]; jobs = [a for t in T + ([score.after()] if any(t.name == "victory" for t in T) else []) for a in parts(t)]
    with ProcessPoolExecutor(os.cpu_count()) as pool:
        list(pool.map(warm, jobs))
    with ProcessPoolExecutor(3) as pool:      # fresh ones: mastering wants the memory the players' recordings took
        for line in pool.map(finish, T): print(line, flush=True)

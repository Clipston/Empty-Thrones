"""python build.py [names...]   renders the music to dev/audio/wav and v2/audio/*.mp3, and with --js writes how long each loop is into v2/js/audio.js. See README.md."""
import os; os.environ.setdefault("OMP_NUM_THREADS", "1"); os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
import sys, re, glob, json, hashlib, subprocess, time, importlib
from concurrent.futures import ProcessPoolExecutor
from orchestra import *; from mix import *
HERE = os.path.dirname(os.path.abspath(__file__)); WAV = ROOT + "/dev/audio/wav"; OUT = ROOT + "/v2/audio"; LENGTHS = ROOT + "/dev/audio/lengths.json"
LEAD = .5      # seconds rendered before beat one (a hand that rushes, a cymbal that swells into it)
PAD = .3       # the file carries this much of the loop again on either side, so its edges and the encoder's padding never matter
JOIN = 5       # the victory's quiet loop joins this far into its first round, where the last chord has died away
SPILL = 7      # seconds kept after the last bar, for what still rings
CODE = open(HERE + "/orchestra.py").read() + open(HERE + "/mix.py").read().split("def wrap")[0]
def pieces():
    """{track name: Track}: every piece in pieces/, and "after", the victory's quiet bars. A piece that is broken is left out, and said so"""
    out = {}
    for f in sorted(glob.glob(HERE + "/pieces/*.py")):
        try: out.update({t.name: t for t in importlib.import_module("pieces." + os.path.basename(f)[:-3]).tracks()})
        except Exception as e: print(f"LEFT OUT {os.path.basename(f)}: {type(e).__name__} {e}", file=sys.stderr)
    return out
def strip(a):
    """one part, played and put through its channel; kept until the notes, the player or the channel change"""
    track, name, length = a; c = track.cfg[name]; ev = track.timed(name, LEAD); key = hashlib.md5(repr((ev, c, length, CODE)).encode()).hexdigest(); fn = f"{CACHE}/{key}.npy"
    if os.path.exists(fn): return np.load(fn)
    y = channel(play(c["who"], ev, length), **c["strip"]).astype(np.float32); np.save(fn, y); return y
def warm(a):
    t0 = time.time(); strip(a)
    if time.time() - t0 > 20: print(f"  ({a[0].name}, {a[1]}: {time.time()-t0:.0f}s)", flush=True)
def parts(track): return [(track, n, track.period + LEAD + SPILL) for n in track.parts if track.parts[n]]
def mixdown(track):
    y = 0
    for a in parts(track): y = y + strip(a)
    return y
def produce(track, after=None):
    x = mixdown(track); L = int(LEAD * SR); k = int(PAD * SR); how = dict(ceiling=-1.5 if track.ceiling is None else track.ceiling, **track.master)
    if track.loop: y = wrap(x[L:], track.period); y[-L:] += x[:L]; y = master(y, track.level, **how); return np.concatenate([y[-k:], y, y[:k]])
    if after:      # the last climb, then the quiet bars, which go round
        q = mixdown(after); q = q[L:]; a, p, j = int((PAD + track.period) * SR), int(after.period * SR), JOIN * SR; y = np.zeros((a + p + j + k, 2)); f = x[L - k:]; y[:len(f)] += f[:len(y)]
        for o in (a, a + p): n = min(len(q), len(y) - o); y[o:o + n] += q[:n]
        return master(y, track.level, loop=False, **how)
    return master(x[L - k:], track.level, loop=False, **how)
def encode(x, name, kbps, dirs=(WAV, OUT)):
    for d in dirs: os.makedirs(d, exist_ok=True)
    w = f"{WAV}/{name}.wav"; sf.write(w, x, SR, subtype="PCM_24"); subprocess.run(["lame", "--quiet", "--cbr", "-b", str(kbps), "-q", "0", "--resample", "48", "-m", "j", "--lowpass", str(19 if kbps >= 192 else 17.5 if kbps >= 160 else 16.5), "--tt", name, w, f"{OUT}/{name}.mp3"], check=True); return os.path.getsize(f"{OUT}/{name}.mp3")
def finish(a):
    track, after = a; t0 = time.time(); x = produce(track, after); size = encode(x, track.name, 128 if track.name.endswith(("-stir", "-storm")) else 160); return f"{track.name:16s} {len(x)/SR:6.1f}s {size/1e6:.2f}MB  {lufs(x):.1f} LUFS  peak {true_peak(x):.1f} dB  ({time.time()-t0:.0f}s)"
def write_js(T):
    """file -> [length of the loop, length of a bar]"""
    js = ROOT + "/v2/js/audio.js"; s = open(js).read(); loops = ", ".join(f'{json.dumps(n) if "-" in n else n}: [{round(t.period, 4):g}, {t.bar:g}]' for n, t in T.items() if t.loop and n != "after"); s2 = re.sub(r"(const LOOP = )\{.*?\};", lambda m: m[1] + "{ " + loops + " };", s, count=1, flags=re.S)
    if "victory" in T: s2 = re.sub(r"(const AFTER = )\{.*?\};", lambda m: f'{m[1]}{{ at: {round(PAD + T["victory"].period + JOIN, 4):g}, period: {round(T["after"].period, 4):g} }};', s2, count=1)
    if s2 != s: open(js, "w").write(s2)
if __name__ == "__main__":
    want = [a for a in sys.argv[1:] if not a.startswith("-")]; A = pieces(); T = [t for n, t in A.items() if n != "after" and (not want or n in want or n.split("-")[0] in want)]; jobs = [a for t in T + ([A["after"]] if any(t.name == "victory" for t in T) else []) for a in parts(t)]; W = int(os.environ.get("ET_WORKERS", os.cpu_count()))
    with ProcessPoolExecutor(W) as pool: list(pool.map(warm, sorted(jobs, key=lambda a: -len(a[0].parts[a[1]]))))
    with ProcessPoolExecutor(min(W, 3)) as pool:      # fresh ones: mastering wants the memory the players' recordings took
        for l in pool.map(finish, [(t, A.get("after") if t.name == "victory" else None) for t in T]): print(l, flush=True)
    if "--js" in sys.argv: write_js(A)

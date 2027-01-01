"""What ears would check first, in numbers: octave balance (dB within the track), stereo correlation, loudness by section, how loud each part is where it plays, and whether each part really sounds the notes that were written.
python measure.py [names...]   after build.py. "table" also measures the three layers together, at each tension. --pic draws spectrograms into dev/audio/pic (needs matplotlib)"""
import sys
from concurrent.futures import ProcessPoolExecutor
from build import *
OCT = [45, 90, 180, 355, 710, 1400, 2800, 5600, 11200, 20000]; NAME = "63 125 250 500 1k 2k 4k 8k 16k".split()
def bands(x):
    from scipy.signal import welch
    f, P = welch(x, SR, nperseg=8192, axis=0); P = P.sum(1); b = np.array([P[(f >= lo) & (f < hi)].sum() for lo, hi in zip(OCT, OCT[1:])]); return 10 * np.log10(b / b.sum() + 1e-12)
def heard(t, name, y):
    """for notes that are long enough: cents between what was written and the strongest peak near it, and how many have hardly any sound there at all"""
    off, lost, n = [], [], 0
    for e in t.timed(name, LEAD):
        if e["d"] < .35 or not e["m"]: continue
        a = int((e["t"] + .12) * SR); x = y[a:a + int(min(e["d"] - .1, 1.2) * SR)].mean(1)
        if len(x) < 8000: continue
        n += 1; X = np.abs(np.fft.rfft(x * np.hanning(len(x)), 1 << 18)); f = hz(e["m"]); fr = SR / (1 << 18); best = -1
        for h in (1, 2, 3): lo, hi = int(h * f * 2 ** (-.6 / 12) / fr), int(h * f * 2 ** (.6 / 12) / fr) + 1; best = max(best, X[lo:hi].max() / (np.median(X[int(lo * .9):int(hi * 1.1)]) + 1e-12)); h == (1 if f > 120 else 2) and off.append(1200 * np.log2((lo + np.argmax(X[lo:hi])) * fr / f / h))
        if best < 6: lost.append(round(e["t"] - LEAD, 1))
    return f"{n:3d} notes, off by {np.median(np.abs(off)):.0f} cents (worst tenth {np.percentile(np.abs(off), 90):.0f})" + (f", hard to find at {lost[:5]}" if lost else "") if n else ""
def report(n):
    t = pieces()[n]; x, _ = sf.read(f"{WAV}/{n}.wav"); out = [f"{n:16s} {lufs(x):6.1f} LUFS  crest {20*np.log10(np.abs(x).max()/x.std()):4.1f}  corr {np.corrcoef(x.T)[0,1]:.2f}  below 120 Hz {np.corrcoef(lp(x,120).T)[0,1]:.2f}   " + " ".join(f"{a}:{v:.0f}" for a, v in zip(NAME, bands(x)))]
    k = len(x) // 12; out.append("      by twelfths " + " ".join(f"{lufs(x[i*k:(i+1)*k]):.0f}" for i in range(12)))
    for a in parts(t): y = strip(a); q = int(.4 * SR); e = np.sqrt((y[:len(y) // q * q] ** 2).sum(1).reshape(-1, q).mean(1)); on = e > e.max() * .1; out.append(f"      {a[1]:18s} {lufs(y):6.1f}  plays {100*on.mean():3.0f}%   " + " ".join(f"{q}:{v:.0f}" for q, v in zip(NAME, bands(y))) + "   " + heard(t, a[1], y))
    return "\n".join(out)
def together(a):
    """a hall at one tension: the recordings at the levels v2/js/audio.js gives them"""
    place, x = a; e = lambda a, b: np.sin(np.clip((x - a) / (b - a), 0, 1) * np.pi / 2); g = dict(calm=1 - .4 * e(.5, .9), stir=e(.06, .4), storm=e(.42, .8)); y = sum(sf.read(f"{WAV}/{place}-{k}.wav")[0] * v for k, v in g.items())
    return f"{place} at {x:.2f} {lufs(y):6.1f} LUFS  peak {true_peak(y):5.1f}  corr {np.corrcoef(y.T)[0,1]:.2f}   " + " ".join(f"{a}:{v:.0f}" for a, v in zip(NAME, bands(y)))
def picture(n):
    import matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
    x, _ = sf.read(f"{WAV}/{n}.wav"); os.makedirs(ROOT + "/dev/audio/pic", exist_ok=True); f, ax = plt.subplots(figsize=(16, 7)); ax.specgram(x.mean(1) + 1e-9, NFFT=4096, noverlap=2048, Fs=SR, vmin=-130, vmax=-45, cmap="magma"); ax.set_yscale("log"); ax.set_ylim(40, 16000); ax.set_title(n); f.tight_layout(); f.savefig(f"{ROOT}/dev/audio/pic/{n}.png", dpi=70); return f"dev/audio/pic/{n}.png"
if __name__ == "__main__":
    A = pieces(); want = [a for a in sys.argv[1:] if a[0] != "-"]; T = [n for n in A if n != "after" and (not want or n in want or n.split("-")[0] in want)]; places = sorted({n.split("-")[0] for n in T if n.endswith("-storm")})
    with ProcessPoolExecutor(4) as p:
        for r in p.map(report, T): print(r)
        for r in p.map(together, [(q, x) for q in places for x in (0, .2, .4, .6, .8, 1)]): print(r)
        if "--pic" in sys.argv: print(*p.map(picture, T))

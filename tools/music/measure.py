"""What ears would check first, in numbers: octave balance (dB within the track), stereo correlation, loudness by section, and how each part compares with the rest where it lives.
python measure.py [names...]   after build.py"""
import sys
from concurrent.futures import ProcessPoolExecutor
import build, score
from build import *
OCT = [45, 90, 180, 355, 710, 1400, 2800, 5600, 11200, 20000]; NAME = "63 125 250 500 1k 2k 4k 8k 16k".split()
def bands(x):
    from scipy.signal import welch
    f, P = welch(x, SR, nperseg=8192, axis=0); P = P.sum(1); b = np.array([P[(f >= lo) & (f < hi)].sum() for lo, hi in zip(OCT, OCT[1:])]); return 10 * np.log10(b / b.sum() + 1e-12)
def report(n):
    x, _ = sf.read(f"{WAV}/{n}.wav"); m, s = x.mean(1), (x[:, 0] - x[:, 1]) / 2; out = [f"{n:12s} {lufs(x):6.1f} LUFS  crest {20*np.log10(np.abs(x).max()/x.std()):4.1f}  corr {np.corrcoef(x.T)[0,1]:.2f}  low corr {np.corrcoef(lp(x,120).T)[0,1]:.2f}   " + " ".join(f"{a}:{v:.0f}" for a, v in zip(NAME, bands(x)))]
    k = len(x) // 8; out.append("      by eighths " + " ".join(f"{lufs(x[i*k:(i+1)*k]):.1f}" for i in range(8)))
    t = next(t for t in score.all_tracks() if t.name == n)
    for a in parts(t): y = strip(a); out.append(f"      {a[1]:16s} {lufs(y):6.1f}   " + " ".join(f"{q}:{v:.0f}" for q, v in zip(NAME, bands(y))))
    return "\n".join(out)
def together(x):
    """the table at one tension: the four recordings at the levels v2/js/audio.js gives them"""
    e = lambda a, b: np.sin(np.clip((x - a) / (b - a), 0, 1) * np.pi / 2); g = dict(calm=1 - .5 * e(.55, 1), stir=e(.06, .34), drive=e(.32, .6), blaze=e(.58, .9)); y = sum(sf.read(f"{WAV}/table-{k}.wav")[0] * v for k, v in g.items())
    return f"table at {x:.2f} {lufs(y):6.1f} LUFS  peak {true_peak(y):5.1f}  corr {np.corrcoef(y.T)[0,1]:.2f}   " + " ".join(f"{a}:{v:.0f}" for a, v in zip(NAME, bands(y)))
if __name__ == "__main__":
    with ProcessPoolExecutor(3) as p:
        for r in p.map(report, [a for a in sys.argv[1:] if a != "table"] or [t.name for t in score.all_tracks()]): print(r)
        if not sys.argv[1:] or "table" in sys.argv: print(*p.map(together, (0, .2, .35, .5, .65, .8, 1)), sep="\n")

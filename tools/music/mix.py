"""The room, the desk and the press."""
import numpy as np, pyloudnorm as pyln, functools
from scipy.signal import fftconvolve, resample_poly, butter, sosfiltfilt
from pedalboard import Pedalboard, Compressor, HighpassFilter, LowpassFilter, PeakFilter, HighShelfFilter, LowShelfFilter, Limiter
from synth import SR, TAU, db, lp, hp
meter = pyln.Meter(SR)

@functools.lru_cache(None)
def hall(seed=21):
    """A stone hall of 15 x 9 x 7.5 m with hangings: image-source early reflections, then a tail whose highs die first. Energy 1 per side."""
    r = np.random.default_rng(seed); n = int(3.2 * SR); out = np.zeros((n, 2)); L = np.array([15, 9, 7.5]); S = np.array([4.5, 4.1, 1.4]); c = 343
    for ch, R in enumerate([np.array([10.5, 4.15, 1.7]), np.array([10.5, 4.85, 1.7])]):
        early = np.zeros(n)
        for i in range(-3, 4):
            for j in range(-3, 4):
                for k in range(-2, 3):
                    o = abs(i) + abs(j) + abs(k)
                    if o == 0 or o > 4: continue
                    img = np.array([i, j, k]) * L + np.where(np.array([i, j, k]) % 2 == 0, S, L - S); d = np.linalg.norm(img - R); q = int((d - 6.0) / c * SR + r.uniform(0, 12))
                    if 0 <= q < n: early[q] += .80 ** o * 6 / d * (1 if r.random() < .6 else -1)
        early = lp(early, 5200, 1)
        t = np.arange(n) / SR; tail = np.zeros(n); edges = [60, 140, 300, 650, 1400, 3000, 6000, 12000]; rt = [1.9, 2.0, 2.05, 1.95, 1.7, 1.25, .8]; lev = [.5, .75, 1, 1, .85, .6, .32]
        for lo, hi, T, g in zip(edges[:-1], edges[1:], rt, lev):
            b = sosfiltfilt(butter(2, [lo, hi], "bandpass", fs=SR, output="sos"), r.normal(size=n)); b /= np.sqrt(np.mean(b ** 2)); tail += g * b * np.exp(-6.908 * t / T)
        tail *= np.clip((t - .018) / .055, 0, 1) ** 1.5; tail[-4000:] *= np.linspace(1, 0, 4000)
        early /= np.sqrt(np.sum(early ** 2)); tail /= np.sqrt(np.sum(tail ** 2)); h = .62 * early + .78 * tail; out[:, ch] = h / np.sqrt(np.sum(h ** 2))
    return out

def lufs(x):
    try: v = meter.integrated_loudness(x)
    except Exception: return -70.
    return v if np.isfinite(v) else -70.
def true_peak(x): return 20 * np.log10(max(1e-9, max(np.max(np.abs(resample_poly(x[:, c], 4, 1))) for c in (0, 1))))

def channel(x, level, pan=0., send=-10., low=40, high=None, eq=(), comp=None, width=1., wet_low=180):
    """one strip: filters, EQ [(Hz, dB, Q)], compression (threshold below the part's own loudness, ratio), set to `level` LUFS, pan, hall send in dB"""
    fx = [HighpassFilter(low)]
    if high: fx += [LowpassFilter(high)]
    fx += [PeakFilter(f, g, q) for f, g, q in eq]
    x = Pedalboard(fx)(x.T.astype(np.float32), SR).T.astype(float)
    g = lufs(x); x = x * db(-20 - g)
    if comp: x = Pedalboard([Compressor(threshold_db=-20 + comp[0], ratio=comp[1], attack_ms=12, release_ms=140)])(x.T.astype(np.float32), SR).T.astype(float)
    x = x * db(level - lufs(x))
    mid, side = x.mean(1), (x[:, 0] - x[:, 1]) / 2 * width; a = (pan + 1) * np.pi / 4
    dry = np.stack([(mid + side) * np.cos(a), (mid - side) * np.sin(a)], 1) * 1.414
    h = hall(); src = hp(dry.mean(1), wet_low, 1); near = dry * .35 + src[:, None] * .65
    wet = np.stack([fftconvolve(near[:, c], h[:, c]) for c in (0, 1)], 1)[:len(x)] * db(send)
    return dry, wet

def wrap(x, period):
    """what rings past the end of the loop rings into its start"""
    P = int(round(period * SR)); y = x[:P].copy(); rest = x[P:]
    while len(rest): k = min(P, len(rest)); y[:k] += rest[:k]; rest = rest[k:]
    return y
def glue(x, thr=-16, ratio=1.6):
    """gentle bus compression. A looped bus is run twice so the compressor's state is the same at both ends."""
    return Pedalboard([Compressor(threshold_db=thr, ratio=ratio, attack_ms=30, release_ms=260)])(x.T.astype(np.float32), SR).T.astype(float)
def master(x, target, loop=True, ceiling=-1.6, shelf=4.):
    n = len(x); y = np.concatenate([x, x]) if loop else x
    y = y * db(-18 - lufs(y)); y = Pedalboard([HighpassFilter(32), HighShelfFilter(2600, shelf, .6)])(y.T.astype(np.float32), SR).T.astype(float)
    y = glue(y); y = y * db(target - lufs(y))
    if true_peak(y) > ceiling: y = soft(y, ceiling)
    return y[n:] if loop else y
def soft(x, ceiling):
    """look-ahead gain riding: only the peaks that need it"""
    from scipy.ndimage import minimum_filter1d, gaussian_filter1d
    c = db(ceiling - .2); pk = np.abs(np.stack([resample_poly(x[:, k], 4, 1).reshape(-1, 4) for k in (0, 1)])).max((0, 2)); g = np.minimum(1, c / np.maximum(pk, 1e-9)); w = int(.006 * SR)
    g = gaussian_filter1d(minimum_filter1d(g, w * 2 + 1), w / 3); return x * g[:, None]

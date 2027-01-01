"""The room, the desk and the cutting lathe."""
import functools, numpy as np, pyloudnorm as pyln
from scipy.ndimage import minimum_filter1d, gaussian_filter1d
from pedalboard import Pedalboard, Compressor, HighpassFilter, LowpassFilter, PeakFilter, HighShelfFilter, LowShelfFilter
from orchestra import *
meter = pyln.Meter(SR)
def lufs(x):
    try: v = meter.integrated_loudness(x)
    except Exception: return -70.
    return v if np.isfinite(v) else -70.
def true_peak(x): return 20 * np.log10(max(1e-9, max(np.max(np.abs(resample_poly(x[:, c], 4, 1))) for c in (0, 1))))
def board(x, *fx): return Pedalboard(list(fx))(x.T.astype(np.float32), SR).T.astype(float)
def tail(seed, rt, pre, rise, length, edges=(70, 160, 350, 800, 1800, 4000, 8000, 14000)):
    """a decay whose bands die at their own rates; left and right are strangers. Energy 1 per side"""
    r = rng("tail", seed); n = int(length * SR); t = np.arange(n) / SR; out = np.zeros((n, 2))
    for c in (0, 1):
        for lo, hi, T in zip(edges[:-1], edges[1:], rt): b = sosfiltfilt(butter(2, [lo, hi], "bandpass", fs=SR, output="sos"), r.normal(size=n)); out[:, c] += b / b.std() * np.exp(-6.908 * t / T) * (1 if lo > 300 else .6) * (1 if hi < 9000 else .5)
        out[:, c] *= np.clip((t - pre) / rise, 0, 1) ** 2
    out[-SR // 10:] *= np.linspace(1, 0, SR // 10)[:, None]; return out / np.sqrt((out ** 2).sum(0))
def room(seed, rt, pre, rise, length, taps, early):
    """a hall: a few dozen first reflections off its walls and ceiling, then the tail they grow into"""
    h = tail(seed, rt, pre, rise, length); r = rng("taps", seed); e = np.zeros_like(h)
    for c in (0, 1):
        for _ in range(taps): t = r.uniform(.009, .085); k = int(t * SR); e[k, c] += r.choice((-1, 1)) * np.exp(-t / .045)
    e = lp(hp(e, 180, 1), 6500, 1); e /= np.sqrt((e ** 2).sum(0)); h = h + e * early; return h / np.sqrt((h ** 2).sum(0))
hall = functools.lru_cache(None)(lambda: room("hall", (2.6, 2.9, 2.8, 2.6, 2.2, 1.6, .9), .024, .035, 4.6, 46, .55))      # a large church with the orchestra in its nave
arena = functools.lru_cache(None)(lambda: room("arena", (3.2, 3.4, 3.0, 2.6, 2.0, 1.3, .7), .05, .06, 5.4, 30, .7))      # stone all round and open sky: late, wide, dark
chamber = functools.lru_cache(None)(lambda: room("chamber", (.8, .8, .75, .7, .6, .5, .35), .006, .008, 1.2, 34, .8))      # a wooden room, for what is close
ROOMS = dict(hall=hall, arena=arena, chamber=chamber)
def wet(x, ir, gain, low=160): s = hp(x, low, 1); s = s * .7 + s[:, ::-1] * .3; return np.stack([fftconvolve(s[:, c], ir[:, c])[:len(x)] for c in (0, 1)], 1) * db(gain)
def channel(x, level, pan=0., hall=-6., arena=None, chamber=None, low=35, high=None, eq=(), air=0., comp=None, width=1., dry=0., drive=0.):
    """a strip: filters, EQ [(Hz, dB, Q)], compression (threshold against its own loudness, ratio, attack ms), pan, sends to the rooms (dB against the dry sound); the dry sound set to `level` LUFS. dry: dB, to push a player back into the hall"""
    fx = [HighpassFilter(low)] + ([LowpassFilter(high)] if high else []) + [PeakFilter(f, g, q) for f, g, q in eq] + ([HighShelfFilter(7000, air, .6)] if air else []); x = board(x, *fx); x = x * db(-20 - lufs(x))
    if comp: x = board(x, Compressor(threshold_db=-20 + comp[0], ratio=comp[1], attack_ms=comp[2] if len(comp) > 2 else 15, release_ms=180))
    if drive: k = db(drive) * 4; x = np.stack([resample_poly(np.tanh(resample_poly(x[:, c], 4, 1) * k) / k, 1, 4)[:len(x)] for c in (0, 1)], 1)
    mid, side = x.mean(1), (x[:, 0] - x[:, 1]) / 2 * width; a = (pan + 1) * np.pi / 4; x = np.stack([mid * np.cos(a) * 1.414 + side, mid * np.sin(a) * 1.414 - side], 1); x = x * db(level - lufs(x)); y = x * db(dry)
    for k, send in (("hall", hall), ("arena", arena), ("chamber", chamber)):
        if send is not None: y = y + wet(x, ROOMS[k](), send)
    return y
def wrap(x, period):
    """what rings past the end of the loop rings into its start"""
    P = int(round(period * SR)); y = x[:P].copy(); rest = x[P:]
    while len(rest): k = min(P, len(rest)); y[:k] += rest[:k]; rest = rest[k:]
    return y
def soft(x, ceiling):
    """look-ahead gain riding: only the peaks that need it"""
    c = db(ceiling - .2); pk = np.abs(np.stack([resample_poly(x[:, k], 4, 1).reshape(-1, 4) for k in (0, 1)])).max((0, 2)); g = np.minimum(1, c / np.maximum(pk, 1e-9)); w = int(.005 * SR)
    return x * gaussian_filter1d(minimum_filter1d(g, w * 2 + 1), w / 3)[:, None]
def tape(x, hot=0.):
    """the loudest moments round off, a little warmth below"""
    g = db(hot); return np.stack([resample_poly(np.tanh(resample_poly(x[:, c] * g, 4, 1) * .9 + .02) / .9 - .0222, 1, 4)[:len(x)] / g for c in (0, 1)], 1)
def centred(x, f=150):
    """the weight in the middle: nothing below f is wider than one speaker"""
    m, s = x.mean(1), (x[:, 0] - x[:, 1]) / 2; s = sosfiltfilt(butter(2, f, "highpass", fs=SR, output="sos"), s); return np.stack([m + s, m - s], 1)
def master(x, target, loop=True, ceiling=-1.5, eq=(), shelf=5, glue=(-15, 1.4), width=.78):
    """a loop goes through twice, and a second over, so that every box is in the same state at both of its ends and the last box's own end falls outside"""
    n = len(x); y = np.concatenate([x, x, x[:SR]]) if loop else x; m, s = y.mean(1), (y[:, 0] - y[:, 1]) / 2 * width; y = centred(np.stack([m + s, m - s], 1)); y = y * db(-17 - lufs(y)); y = board(y, HighpassFilter(28), *[PeakFilter(f, g, q) for f, g, q in eq], HighShelfFilter(4500, shelf, .5), Compressor(*glue, 40, 300))
    y = tape(y * db(-16 - lufs(y)), 1); y = y - y.mean(0); y = y * db(target - lufs(y))
    if true_peak(y) > ceiling: y = soft(y, ceiling)
    return y[n:2 * n] if loop else y

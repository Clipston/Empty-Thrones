"""The room, the desk and the cutting lathe."""
import functools, numpy as np, pyloudnorm as pyln
from scipy.ndimage import minimum_filter1d, gaussian_filter1d
from pedalboard import Pedalboard, Compressor, HighpassFilter, LowpassFilter, PeakFilter, HighShelfFilter, LowShelfFilter
from band import *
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
plate = functools.lru_cache(None)(lambda: tail("plate", (1.6, 2.0, 2.3, 2.2, 1.9, 1.3, .7), .028, .004, 3.2))      # a steel plate in the next room: bright, dense, late
booth = functools.lru_cache(None)(lambda: tail("booth", (.45, .42, .4, .38, .34, .28, .2), .004, .006, .7))      # a wooden studio floor
def wet(x, ir, gain, low=220): s = hp(x, low, 1); s = s * .55 + s[:, ::-1] * .45; return np.stack([fftconvolve(s[:, c], ir[:, c])[:len(x)] for c in (0, 1)], 1) * db(gain)
def channel(x, level, pan=0., plate_=-16., booth_=-60., low=40, high=None, eq=(), comp=None, air=0., width=1.):
    """a strip: filters, EQ [(Hz, dB, Q)], compression (threshold against its own loudness, ratio), pan, two sends; set to `level` LUFS"""
    fx = [HighpassFilter(low)] + ([LowpassFilter(high)] if high else []) + [PeakFilter(f, g, q) for f, g, q in eq] + ([HighShelfFilter(7500, air, .6)] if air else []); x = board(x, *fx); x = x * db(-20 - lufs(x))
    if comp: x = board(x, Compressor(threshold_db=-20 + comp[0], ratio=comp[1], attack_ms=comp[2] if len(comp) > 2 else 15, release_ms=150))
    mid, side = x.mean(1), (x[:, 0] - x[:, 1]) / 2 * width; a = (pan + 1) * np.pi / 4; x = np.stack([(mid + side) * np.cos(a), (mid - side) * np.sin(a)], 1) * 1.414; x = x * db(level - lufs(x))
    return x + wet(x, plate(), plate_) + (wet(x, booth(), booth_, 120) if booth_ > -50 else 0)
def drums(B, level, room=-6., plate_=-22.):
    """Close microphones carry the weight; the pair across the room is crushed until it breathes, which is where the size comes from"""
    k = board(B["kick"], HighpassFilter(34), PeakFilter(62, 2, 1.1), PeakFilter(330, -6, 1), PeakFilter(3500, 7, .8), Compressor(-16, 3, 8, 90)); s = board(B["snare"], HighpassFilter(75), PeakFilter(190, 3, 1), PeakFilter(480, -3, 1), PeakFilter(4500, 5, .7), Compressor(-16, 3, 6, 110))
    o = board(B["oh"], HighpassFilter(150), PeakFilter(400, -3, .8), HighShelfFilter(8000, 2.5, .6)); r = B["room"]; r = r * db(-18 - lufs(r)); r = board(r, HighpassFilter(50), Compressor(-30, 6, 3, 130), PeakFilter(90, 2, .8), PeakFilter(500, -2.5, .8), HighShelfFilter(6000, -1.5, .6)); L = lambda q, t: q * db(t - lufs(q)) if np.any(q) else q
    x = L(k, -20) + L(s, -18) + L(o, -20) + L(r, -17 + room); x = board(x, Compressor(-16, 2., 25, 180)); x = np.tanh(x * 1.1) / 1.1; x = x * db(level - lufs(x)); return x + wet(x, plate(), plate_, 400)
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
    """fifteen inches a second: the loudest moments round off, a little warmth below"""
    g = db(hot); return np.stack([resample_poly(np.tanh(resample_poly(x[:, c] * g, 4, 1) * .9 + .02) / .9 - .0222, 1, 4)[:len(x)] / g for c in (0, 1)], 1)
def centred(x, f=150):
    """the weight in the middle: nothing below f is wider than one speaker"""
    m, s = x.mean(1), (x[:, 0] - x[:, 1]) / 2; s = sosfiltfilt(butter(2, f, "highpass", fs=SR, output="sos"), s); return np.stack([m + s, m - s], 1)
def master(x, target, loop=True, ceiling=-1.5, eq=(), shelf=2.5, glue=(-17, 1.6)):
    """a loop goes through twice, so that every box is in the same state at both of its ends"""
    n = len(x); y = centred(np.concatenate([x, x]) if loop else x); y = y * db(-17 - lufs(y)); y = board(y, HighpassFilter(28), *[PeakFilter(f, g, q) for f, g, q in eq], HighShelfFilter(6000, shelf, .6), Compressor(*glue, 30, 220))
    y = tape(y * db(-16 - lufs(y)), 3); y = y - y.mean(0); y = y * db(target - lufs(y))
    if true_peak(y) > ceiling: y = soft(y, ceiling)
    return y[n:] if loop else y

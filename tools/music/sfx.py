"""Paper, wood, coin, steel, leather, felt. Whatever has a pitch is D, E, G or A, so it sits on any chord the music may be playing.
python sfx.py renders every sound into one sprite, v2/audio/sfx.mp3, and writes its table into v2/js/audio.js."""
import sys, re, json, subprocess, os
import numpy as np, soundfile as sf
from synth import *; from mix import hall, lufs, true_peak; from scipy.signal import fftconvolve, lfilter
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
R = np.random.default_rng(77)
T = lambda s: np.arange(int(s * SR)) / SR
def put(n, *xs):
    """lay sounds on one strip: (seconds, signal, gain)"""
    y = np.zeros((int(n * SR), 2))
    for at, x, g in xs:
        x = x if x.ndim == 2 else np.stack([x, x], 1); i = int(at * SR); k = min(len(x), len(y) - i); y[i:i + k] += x[:k] * g
    return y
def pan(x, p): a = (p + 1) * np.pi / 4; return np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.414
def paper(dur, env, lo=900, hi=6500, rough=.6):
    """fibres catching: noise whose level flickers in small snags"""
    n = int(dur * SR); nz = R.normal(size=n + 2000); snag = np.abs(lp(R.normal(size=n + 2000), 420, 1))[2000:]; snag /= snag.mean(); u = np.linspace(0, 1, n)
    x = bp(nz, lo, hi, 1)[2000:] + .35 * bp(nz, lo * .35, lo, 1)[2000:]; return .3 * x * ((1 - rough) + rough * snag ** 1.5) * env(u)
def sweep(dur, f0, f1, q, env):
    """air moved by something: a band of noise whose centre slides"""
    n = int(dur * SR); nz = R.normal(size=n); u = np.linspace(0, 1, n); f = f0 * (f1 / f0) ** u; out = np.zeros(n); lowz = band = 0.; g = 2 * np.sin(np.pi * f / SR)
    for i in range(n): lowz += g[i] * band; h = nz[i] - lowz - band / q; band += g[i] * h; out[i] = band
    return out * env(u) / q ** .5
bell = lambda a, w=.5: (lambda u: np.sin(np.pi * np.clip(u / (2 * w) if False else np.where(u < w, u / w / 2, .5 + (u - w) / (1 - w) / 2), 0, 1)) ** a)
def j(s=.02): return 1 + s * R.normal()
def wood(f, v=1, T60=.06, seed=None): return modes([(f, 1, T60), (f * 2.18, .5, T60 * .7), (f * 3.9, .28, T60 * .45), (f * 5.6, .12, T60 * .3)], .25, int(R.integers(99)), attack=.0004, jitter=.02) * v + .25 * v * np.pad(lp(R.normal(size=160), 3500) * np.linspace(1, 0, 160) ** 2, (0, int(.25 * SR) - 160))
def felt(f=150, v=1): n = T(.2); return v * (modes([(f * j(), 1, .07), (f * 1.7, .4, .05)], .2, 3, drop=.5, dropT=.012, attack=.0015) + .8 * lp(R.normal(size=len(n)), 1100) * np.exp(-n / .007))
def coin(p=1., v=1.):
    f = 2349 * p; sp = [(f * .5, .24, .14), (f, .55, .34), (f * 1.006, .25, .3), (f * 1.498, .6, .3), (f * 2.23, .4, .2), (f * 3.02, .22, .13), (f * 3.9, .1, .08)]
    return v * (.5 * modes(sp, .6, int(R.integers(99)), attack=.0003, jitter=.012) + .10 * np.pad(hp(R.normal(size=90), 3000), (0, int(.6 * SR) - 90)))
def steel(p=1., T60=.8):
    rat = [(587, .30), (1174, .5), (1661, .55), (2217, .42), (2960, .36), (3951, .24), (5274, .16), (7040, .08)]; return .4 * modes([(f * p * k, a, T60 * (900 / f) ** .5) for f, a in rat for k in (1, 1.004)], 1.0, int(R.integers(99)), attack=.0006, jitter=.006)
def snd(patch, ns, n): return sampled([dict(t=t, d=d, m=m, v=v) for t, d, m, v in ns], patch, n)
def dulc(ns, n): return strings([dict(t=t, d=d, m=m, v=v) for t, d, m, v in ns], "dulci", n)

def tap(i): return put(.16, (0, wood([587, 622, 554, 659][i] * j(.01), .8, .045), 1), (0, felt(210), .35))
def select(i): return put(.34, (0, paper(.07, bell(1.2, .4), 1400, 7000), .8), (.045, wood(880 * j(.004), .7, .10), .8), (.045, felt(240), .3))
def deselect(i): return put(.34, (0, paper(.08, bell(1.2, .3), 1000, 5000), .7), (.05, wood(587 * j(.004), .7, .09), .75), (.05, felt(190), .4))
def deal(i): L = .11 + .02 * i % .05; return put(.34, (0, paper(L, lambda u: u ** .7 * (1 - u ** 6), 1100, 6500, .55), 1), (L - .012, felt(165 + 12 * i, 1), .8), (L - .008, paper(.03, lambda u: (1 - u) ** 3, 1500, 8000), .9))
def flip(i): return put(.36, (0, paper(.07, lambda u: u ** 1.5, 900, 4500, .5), .7), (.068 + .006 * i, paper(.022, lambda u: (1 - u) ** 4, 1300, 8500, .2), 2.6), (.07 + .006 * i, wood(1480 * j(.05), .25, .02), 1), (.125 + .008 * i, felt(185 + 10 * i), .75), (.125, paper(.03, lambda u: (1 - u) ** 2, 1000, 6000), .6))
def strike(i):
    w = .085; return put(1.1, (0, sweep(w + .03, 380, 2100 * j(.1), 1.4, lambda u: u ** 2.2 * (1 - u ** 8)), .9), (w, pan(steel([1, .944, 1.06, .89][i], .75), [-.1, .1, -.05, .15][i]), .62), (w, skin(74, "dum", .9, i)[:int(.5 * SR)] * np.exp(-T(.5) / .11), 1.3), (w, paper(.05, lambda u: (1 - u) ** 3, 500, 3800, .4), 1.9), (w + .012, wood(210 * j(), .6, .09), .8))
def pierce(i): w = .07; return put(.9, (0, sweep(.10, 1100, 4300, 2.2, lambda u: u ** 1.8 * (1 - u ** 10)), .7), (w, paper(.07, lambda u: (1 - u) ** 2, 1500, 6000, .9), 1.5), (w + .004, steel(1.335 * j(.01), .45), .36), (w + .01, skin(112, "dum", .8, i + 20)[:int(.3 * SR)] * np.exp(-T(.3) / .07), 1.2), (w + .05, paper(.12, lambda u: (1 - u) ** 2, 500, 2600, .9), .6))
def block(i): f = [147, 139, 156][i]; return put(1.0, (0, modes([(f, 1, .22), (f * 1.52, .6, .18), (f * 2.3, .5, .13), (f * 3.6, .3, .09), (f * 5.3, .18, .06)], .5, i, attack=.0008, drop=.06), .9), (0, anvil([62, 61, 63][i], 1, i), .42), (0, paper(.03, lambda u: (1 - u) ** 3, 500, 4000, .2), 1.6), (.045, lp(anvil(74, 1, i), 3800), .07), (0, skin(66, "dum", .7, i)[:int(.4 * SR)] * np.exp(-T(.4) / .1), .8))
def coin1(i): p = [1, 1.122, .944, 1.06][i]; d = .07 + .02 * R.random(); return put(.75, (0, coin(p), 1), (0, wood(700, .3, .03), .5), (d, coin(p * 1.004, .42), 1), (d * 1.72, coin(p * .998, .2), 1))
def coins(i):
    xs = [(0, paper(.25, bell(1, .2), 500, 3000, .9), .8)]; t = 0
    for k in range(7 + i): t += R.uniform(.018, .075); xs.append((t, pan(coin([1, 1.122, .944, 1.26, .891, 1.335, 1.189][int(R.integers(7))] * j(.006), R.uniform(.35, .8)), R.uniform(-.45, .45)), 1)); xs.append((t, wood(R.uniform(600, 1000), .15, .03), 1))
    return put(1.1, *xs)
def heal(i): ns = [62, 67, 69, 74, 76, 81]; h = snd("harp", [(.01 + .075 * k, 1.5 - .07 * k, m, .42 + .05 * k) for k, m in enumerate(ns)], 2.0); return put(2.0, (0, h / np.abs(h).max(), .9), (.05, recorder([dict(t=.2, d=1.0, m=81, v=.35)], 1.8, air=1.8) * 1.0, .5))
def hurt(i): return put(.6, (0, skin([64, 58, 70][i], "dum", 1, i + 9)[:int(.5 * SR)] * np.exp(-T(.5) / .12), 1.2), (0, paper(.06, lambda u: (1 - u) ** 2.5, 250, 1800, .5), 2.6), (.03, paper(.2, lambda u: np.sin(np.pi * u ** .5) ** 2, 380, 1500, .9), 1.3), (.004, wood(260 * j(.05), .5, .05), .8))
def knockout(i):
    b = snd("bassdrum", [(.01, 1.5, 36, 1.)], 1.8); p = snd("pizz_bass", [(.03, 1.5, 38, 1.)], 1.8)
    return put(1.9, (0, b / np.abs(b).max(), 1.0), (0, p / np.abs(p).max(), .5), (.0, skin(52, "dum", 1, 5), 1.0), (.30, block(1)[:, 0][:int(.5 * SR)], .5), (.52, pan(wood(240, 1, .09), .25), .6), (.63, pan(wood(275, 1, .08), .3), .42), (.71, pan(wood(262, 1, .07), .28), .25), (.28, paper(.35, bell(1, .2), 300, 1800, .9), .8))
def burn(i):
    n = 1.25; y = put(n, (0, sweep(.5, 260, 900, .8, lambda u: np.sin(np.pi * u ** .6) ** 1.5), 1.1), (.1, lp(R.normal(size=int(1.1 * SR)), 420) * np.exp(-T(1.1) / .35) * np.clip(T(1.1) / .1, 0, 1), .5)); t = .05
    while t < n - .15: t += R.exponential(.03 + .05 * t); k = R.uniform(.15, 1) ** 2; f = R.uniform(900, 4200); y += put(n, (min(t, n - .05), pan(modes([(f, 1, .012), (f * 1.7, .5, .008)], .03, 1, attack=.0002) * k + .0, R.uniform(-.5, .5)), .9))
    return y
def buy(i): return put(.85, (0, coin([1, 1.06][i], .8), 1), (.09, coin([1.122, .944][i], .65), 1), (.19, paper(.12, lambda u: u ** .7 * (1 - u ** 6), 1000, 6000), 1.1), (.30, felt(160), 1.0))
def shuffle(i):
    xs = []; t = 0
    for k in range(30): t += .0165 * (1 - .35 * k / 30) * j(.12); xs.append((t, pan(paper(.016, lambda u: (1 - u) ** 3, 1100, 6500, .1) + .1 * np.pad(wood(900 * j(.1), .6, .015)[:int(.016 * SR)], (0, max(0, int(.016 * SR) - int(.016 * SR)))), .25 * (-1) ** k), .9 + .5 * np.sin(k / 30 * np.pi)))
    return put(1.05, *xs, (t + .06, paper(.17, bell(1.3, .7), 900, 5000, .7), .9), (t + .24, felt(170), 1), (t + .245, wood(480, .4, .03), .6))
def throne(i):
    h = snd("harp", [(.01 + .035 * k, 3, m, .6 + .03 * k) for k, m in enumerate([50, 57, 62, 64, 69, 74, 76, 81])], 3.6); c = snd("choir", [(.15, 2.3, m, .8) for m in (50, 57, 62, 69)], 3.6); d = snd("bassdrum", [(.01, 2, 38, 1.)], 3.6); t = snd("timpani", [(.01, 2, 50, .9)], 3.6); n = lambda x: x / np.abs(x).max()
    return put(3.6, (0, bronze(62, 1, 1)[:int(3.6 * SR)], .9), (0, bronze(50, 1, 2)[:int(3.6 * SR)], .5), (0, n(d), .8), (0, n(t), .4), (0, n(h), .6), (0, n(c), .32))
def win(i): h = snd("harp", [(.01 + .05 * k, 2, m, .55 + .04 * k) for k, m in enumerate([62, 69, 74, 76, 81])], 2.4); d = snd("bassdrum", [(.24, 1.5, 38, 1.)], 2.4); return put(2.4, (0, h / np.abs(h).max(), .9), (0, d / np.abs(d).max(), .7), (.25, bronze(74, 1, 1)[:int(2.1 * SR)], .55), (.25, skin(92, "tek", .5, 2), .5))
def lose(i): p = snd("cello", [(.1, .55, 45, .6), (.62, 1.3, 38, .7)], 2.3); q = snd("pizz_celli", [(.01, .5, 45, .7), (.52, 1.2, 38, .8)], 2.3); return put(2.3, (0, p / np.abs(p).max(), .5), (0, q / np.abs(q).max(), .6), (.52, skin(60, "dum", .6, 1), .7))
def error(i): return put(.34, (0, felt(138), 1), (0, wood(233, .5, .05), .6), (.105, felt(123), .9), (.105, wood(208, .5, .05), .55))
def turn(i): return put(1.6, (0, bronze([74, 69][i], 1, i)[:int(1.6 * SR)] * np.exp(-T(1.6) / .55), 1), (0, wood(440, .25, .05), .5))
def lock(i): k = lambda p: modes([(p, 1, .05), (p * 1.62, .7, .04), (p * 2.7, .5, .03), (p * 4.3, .25, .02)], .2, i, attack=.0004, jitter=.02); return put(.45, (0, k(1174), .35), (.018, paper(.05, lambda u: np.ones_like(u), 1400, 4000, .9), .35), (.085, k(587 * j()), .7), (.085, wood(196, .9, .08), 1), (.085, felt(120), .7))
def page(i): return put(.55, (0, paper(.30 + .04 * i, lambda u: np.sin(np.pi * u ** 1.4) ** 1.3, 700, 5200, .85), 1), (.24 + .04 * i, paper(.12, lambda u: (1 - u) ** 2 * np.minimum(1, u / .1), 900, 7000, .5), .9), (.30 + .04 * i, felt(150, .5), .4))
def achievement(i): return put(2.2, (0, dulc([(.01, .3, 74, .7), (.19, .2, 72, .6), (.31, .35, 69, .65), (.72, 1.4, 76, .85), (.735, 1.4, 81, .55), (.75, 1.4, 69, .5)], 2.2), 1.5), (.72, zill(98, 1, 1), .12), (.70, bronze(74, 1, 2)[:int(1.5 * SR)], .25))
def drum1(i): b = snd("taiko", [(.005, 1, 40, .9)], 1.2); return put(1.2, (0, skin([74, 76, 72][i], "dum", 1, i), 1.2), (0, b / np.abs(b).max(), .5), (0, skin([148, 152, 144][i], "tek", .8, i), .55), (0, paper(.03, lambda u: (1 - u) ** 2, 300, 2500, .2), 2.0))

#      name: (maker, variations, loudness in dB (loudest 60 ms, K-weighted), share of hall in dB)
SFX = dict(tap=(tap, 4, -22, -22), select=(select, 2, -22, -20), deselect=(deselect, 2, -23, -20), deal=(deal, 4, -21, -18), flip=(flip, 4, -20, -18), strike=(strike, 4, -16, -9), pierce=(pierce, 2, -17, -10), block=(block, 3, -16.5, -9),
           coin=(coin1, 4, -21, -14), coins=(coins, 3, -19.5, -13), heal=(heal, 1, -20, -7), hurt=(hurt, 3, -17, -12), knockout=(knockout, 1, -13, -6), burn=(burn, 2, -20, -15), buy=(buy, 2, -19, -14), shuffle=(shuffle, 2, -20, -17),
           throne=(throne, 1, -12.5, -5), win=(win, 1, -15, -6), lose=(lose, 1, -18, -6), error=(error, 1, -20, -20), turn=(turn, 2, -22, -8), lock=(lock, 2, -19, -16), page=(page, 3, -22, -18), achievement=(achievement, 1, -18, -7), drum=(drum1, 3, -16, -8))
def loud(x):
    k = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585], x, axis=0); k = lfilter([1, -2, 1], [1, -1.99004745483398, .99007225036621], k, axis=0)
    p = (k ** 2).sum(1) / 2; w = int(.06 * SR); c = np.cumsum(np.concatenate([[0], p, np.zeros(w)])); return 10 * np.log10(((c[w:] - c[:-w]) / w).max() + 1e-12)
if __name__ == "__main__":
    big = hall(); small = big * np.exp(-np.arange(len(big)) / SR / .045)[:, None]; small = small[:int(.35 * SR)] / np.sqrt((small ** 2).sum(0)); MARK, sprite, table, at = .1, [np.zeros((int(.4 * SR), 2))], {}, .4; sprite[0][int(MARK * SR)] = .8
    for name, (f, n, lev, wet) in SFX.items():
        table[name] = []
        for i in range(n):
            x = f(i); h = small if wet <= -13 else big; x = np.pad(x, ((0, int((.2 if wet <= -13 else .6 if wet < -8.5 else 1.3) * SR)), (0, 0))); w = np.stack([fftconvolve(hp(x.mean(1) * .6 + x[:, c] * .4, 160, 1), h[:, c])[:len(x)] for c in (0, 1)], 1) if wet < -15 else np.stack([fftconvolve(hp(x[:, c], 160, 1), h[:, c])[:len(x)] for c in (0, 1)], 1)
            y = x + w * db(wet); y = np.stack([lp(hp(y[:, c], 45), 11000, 1) for c in (0, 1)], 1); y *= db(lev - loud(y))
            pk = np.abs(y).max()
            if pk > .8: y = np.tanh(y / .8 * 1.0) * .8 if pk < 1.6 else y * (.8 / pk) # round off the very tip
            e = np.abs(y).max(1) > 10 ** (min(-50, lev - 33) / 20); last = min(len(y), np.max(np.nonzero(e)) + 400); y = y[:last]; k = min(len(y) // 4, int(.06 * SR)); y[-k:] *= np.cos(np.linspace(0, np.pi / 2, k))[:, None] ** 2
            d = len(y) / SR; table[name].append([round(at, 4), round(d, 4)]); gap = int(round((at + d + .07) * 1000)) / 1000; sprite.append(np.concatenate([y, np.zeros((int(round(gap * SR)) - int(round(at * SR)) - len(y), 2))])); at = gap
    x = np.concatenate(sprite); os.makedirs(ROOT + "/dev/audio/wav", exist_ok=True); w = ROOT + "/dev/audio/wav/sfx.wav"; sf.write(w, x, SR, subtype="PCM_24"); out = ROOT + "/v2/audio/sfx.mp3"
    subprocess.run(["lame", "--quiet", "--cbr", "-b", "96", "-q", "0", "--resample", "44.1", "-m", "j", "--lowpass", "16", w, out], check=True)
    js = ROOT + "/v2/js/audio.js"; body = "{ " + ", ".join(f"{k}: {json.dumps(v)}" for k, v in table.items()) + " }"
    json.dump(table, open(ROOT + "/dev/audio/sfx.json", "w"))
    if os.path.exists(js):
        s = open(js).read(); s = re.sub(r"(const SPRITE = )\{.*?\};", lambda m: m[1] + body + ";", s, count=1, flags=re.S); open(js, "w").write(s)
    print(f"{len(x)/SR:.1f}s {os.path.getsize(out)/1e6:.2f}MB peak {true_peak(x):.1f}"); print(" ".join(f"{k}:{v[0][1]:.2f}x{len(v)}" for k, v in table.items()))

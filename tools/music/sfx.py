"""The sounds of the table, played by the same orchestra in the same arena: a fingertip on a frame drum, a harp string, steel on steel over a giant drum, a shield of wood and iron, a horn. Cards are still paper, coins still ring.
Whatever has a pitch is D or A (E, F or G only on the way), so it sits in the home scale of every hall. Small sounds are dry and close; great ones get the arena.
python sfx.py renders every sound into one sprite, audio/sfx.mp3, and writes its table into js/audio.js."""
import re, json, os
from concurrent.futures import ProcessPoolExecutor
import build
from orchestra import *; from mix import *; from scipy.signal import lfilter; from samples import I, M, V
R = np.random.default_rng(77)
T = lambda s: np.arange(int(s * SR)) / SR
def put(n, *xs):
    """lay sounds on one strip: (seconds, signal, gain). What still rings at its end is let go, not cut"""
    y = np.zeros((int(n * SR), 2))
    for at, x, g in xs: x = (x if x.ndim == 2 else np.stack([x, x], 1)).copy(); k = min(len(x) // 4, int(.06 * SR)); x[-k:] *= np.linspace(1, 0, k)[:, None]; add(y, x, at, g)
    return y
def pan(x, p): a = (p + 1) * np.pi / 4; return np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.414
unit = lambda x: x / (np.abs(x).max() + 1e-9)
j = lambda s=.02: 1 + s * R.normal()
# ---------- paper, coin, blade, fire: made ----------
def paper(dur, env, lo=900, hi=6500, rough=.6):
    """fibres catching: noise whose level flickers in small snags"""
    n = int(dur * SR); nz = R.normal(size=n + 2000); snag = np.abs(lp(R.normal(size=n + 2000), 420, 1))[2000:]; snag /= snag.mean(); u = np.linspace(0, 1, n); return .3 * (bp(nz, lo, hi, 1)[2000:] + .35 * bp(nz, lo * .35, lo, 1)[2000:]) * ((1 - rough) + rough * snag ** 1.5) * env(u)
bell = lambda a, w=.5: (lambda u: np.sin(np.pi * np.where(u < w, u / w / 2, .5 + (u - w) / (1 - w) / 2)) ** a)
def modes(spec, length, attack=.0006, jitter=.01):
    """things that ring: (Hz, strength, seconds to die away)"""
    t = T(length); y = np.zeros(len(t))
    for f, a, t60 in spec: y += a * np.sin(TAU * f * (1 + jitter * R.normal()) * t) * np.exp(-6.908 * t / t60)
    k = max(2, int(attack * SR)); y[:k] *= np.linspace(0, 1, k); return y
def coin(p=1., v=1.): f = 2349.3 * p; return v * (.5 * modes([(f * .5, .6, .2), (f, .42, .32), (f * 1.006, .18, .28), (f * 1.498, .2, .24), (f * 2.23, .3, .2), (f * 3.02, .2, .13), (f * 3.9, .1, .08)], .6, .0003, .002) + .1 * np.pad(hp(R.normal(size=90), 3500), (0, len(T(.6)) - 90)))      # D7
def blade(m, length=1.3, bright=1.):
    """a long bar of steel, free at one end: its overtones are far apart, each one a pair that beats"""
    f = hz(m); return unit(modes([(f * k * s, a * (bright if k > 2 else 1) * b, d * length) for k, a, d in ((1, 1, .9), (2.67, .5, .62), (5.34, .3, .36), (8.9, .22, .2), (13.3, .12, .1)) for s, b in ((1, 1), (1.0035, .6))], length, .0008, .0006))
# ---------- iron, wood, skin: recorded ----------
IRON, WOOD = I + "Anvil/Anvil_Hit", V + "Percussion/"
def rec(fn, cents=0., sec=1., wide=.5, start=0., rise=0., curve=None):
    """a recording by itself, its loudest moment at 1. start, rise: taken from its middle, faded in. curve: cents it slides, over its length"""
    n = int(sec * SR); c = cents if curve is None else cents + curve(np.linspace(0, 1, n))
    if start: z = resample_poly(read(f"{LIB}/{fn}")[int(start * SR):][:int(sec * SR * 3)], UP, 1, axis=0)
    else: z = struck(fn, 4 * sec)[0]
    x = at_pitch(z, c, n); k = int(len(x) * .5); x[-k:] *= np.cos(np.linspace(0, np.pi / 2, k))[:, None] ** 2
    if rise: w = int(rise * SR); x[:w] *= np.linspace(0, 1, w)[:, None] ** 1.5
    m, s = x.mean(1), (x[:, 0] - x[:, 1]) / 2 * wide; return unit(np.stack([m + s, m - s], 1))
def anvil(m, sec=.9, layer=3): return rec(f"{IRON}3_v{layer}_rr1_Mid.wav", 100 * (m - 86.9), sec)      # its two strong notes are an octave pair: D6 D8 when m is 86

def brake(m, sec=.6, layer=2):
    """a brake drum: rusty iron. Its two notes are a tritone apart, so the upper one is held back"""
    x = rec(I + f"Brake Drum/BrakeDrum1_Hammer_v{layer}_rr1_Mid.wav", 100 * (m - 83.9), sec, .3); return unit(lp(board(x, PeakFilter(hz(m + 5.65), -16, 6), PeakFilter(hz(m + 5.65), -16, 6)), 5000, 1))
def log(m, sec=.5, layer=3, rr=1): return rec(WOOD + f"LogDrumLo_MedM_v{layer}_rr{rr}_Sum.wav", 100 * (m - 44.7), sec)
def handbell(m, sec=2.): return hp(rec(I + "Hand Bells, Nepalese/HB_3.wav", 100 * (m - 94.74), sec), 300)      # a small bronze bell, one pure note
def finger(m, sec=1.5): return hp(rec(I + "Finger Cymbals/Fing_Cymb.wav", 100 * (m - 103.21), sec), 900)
ROOT_NOTE = dict(war=-2.8, great=-1.5, giant=-.8, hand=-.7, slap=1.7, mid=2.3, stick=.8, frame=-4, gong=-5.7); ROOT_NOTE["frame high"] = 1.8      # semitones that bring each skin to D or A
def beat(ev, n, seed=0, players=1):
    """drums: (seconds, piece, 0..1, semitones). Some edge on the stick, so that a small speaker has it too"""
    x = drums([dict(t=t, d=1, s=s, v=v, tune=(k[0] if k else 0) + ROOT_NOTE.get(s, 0)) for t, s, v, *k in ev], n, seed, players); return unit(board(x, PeakFilter(330, -2, .8), PeakFilter(1500, 6, .5)))
def skin(s, v, n=.25, seed=0, tune=0.): return beat([(.002, s, v, tune)], n, seed)
# ---------- the orchestra, a stroke at a time ----------
N = lambda ns: [dict(t=t, d=d, m=m, v=v, **(k[0] if k else {})) for t, d, m, v, *k in ns]
def pluck(name, ns, n, seed=0, ring=None): return unit(short(N(ns), n, name, seed, takes=1, ring=ring))
def stab(name, ms, n, v=.9, seed=0, t=.004): return unit(short(N([(t, .3, m, v) for m in ms]), n, name, seed))
def hold(name, ns, n, seed=0, **how): return unit(sustain(N(ns), n, name, seed, **how))
def voices(ms, t, d, n, v=.6, v1=.3, vowel="oh", people=7): return unit(choir(N([(t, d, m, v, dict(v1=v1)) for m in ms]), n, 3, vowel, people))
def sag(x, semis, a, b):
    """the whole sound slides down between a and b seconds"""
    u = np.arange(len(x)) / SR; return at_pitch(resample_poly(np.pad(x, ((0, 8), (0, 0))), UP, 1, axis=0), -100 * semis * ease((u - a) / (b - a)), len(x))
growl = lambda x, k=3.: unit(np.tanh(unit(x) * k))

def tap(i): return put(.24, (0, skin("frame high", .5, .22, i, [0, -5, 0, -5][i]), .6), (0, skin("tek", .45, .12, i, -3), .6), (0, skin("slap", .4, .2, i, [0, 5, 2, 0][i]), .45))
def select(i): return put(.56, (0, pluck("harp", [(.004, .5, [74, 69][i], .6)], .56, i, .25), .8), (0, pluck("guitar", [(.006, .3, [62, 69][i], .45)], .5, i, .2), .22), (0, paper(.05, bell(1.2, .4), 1400, 6500), .6), (0, skin("frame high", .3, .15, i), .15))
def deselect(i): return put(.34, (0, pluck("guitar", [(.006, .03, [62, 57][i], .4)], .3, i, .07), .8), (0, paper(.07, bell(1.2, .3), 1000, 5000), .65), (.008, skin("frame high", .3, .2, i, -5), .2))
def deal(i): L = .11 + .01 * i; return put(.37, (0, paper(L, lambda u: u ** .7 * (1 - u ** 6), 1000, 6000, .55), 1), (L - .008, paper(.03, lambda u: (1 - u) ** 3, 1400, 7000), .7), (L - .014, skin("frame high", .45, .24, i, [0, -5, 0, -5][i]), .3))
def flip(i): return put(.4, (0, paper(.07, lambda u: u ** 1.5, 900, 4500, .5), .6), (.066 + .005 * i, paper(.022, lambda u: (1 - u) ** 4, 1200, 7500, .2), 1.8), (.064 + .005 * i, skin("hand", .5, .32, i, [5, 0, 5, 0][i]), .5), (.068 + .005 * i, skin("tek", .5, .2, i, -3), .2))
def strike(i):      # steel meets steel, and the arena's drum under it
    m = [81, 86, 81, 74][i]; lo = [[38, 45, 50], [33, 45, 50], [38, 45, 57], [26, 38, 50]][i]
    return put(1.85, (0, paper(.03, lambda u: u ** 2, 1000, 6000, .3), .5), (.022, blade(m, 1.5, .8), .42), (.022, anvil([86, 81, 86, 81][i], .9), .24), (.022, brake([81, 81, 74, 81][i], .5), .26), (.022, beat([(.004, "great", 1), (.004, "war", 1, [0, 7, 0, 0][i]), (.004, ["stick", "rim", "stick", "mid"][i], .95)], 1.8, i, 2), 1), (.022, stab("trombones stac", lo, .9, 1, i), .3), (.022, sum(hold("trombones", [(.01, .3, m, .95, dict(v1=.5, hump=0))], 1.6, i, rel=.6) for m in lo[:2]), .26), (.022, stab("basses spic", [lo[0]], .8, 1, i), .25))
def pierce(i):      # a thin blade going in and out again
    m = [93, 86][i]; c = [0, -300][i]; scrape = rec(WOOD + f"susCymb1-scrape{i + 1}_v1.wav", c, .5, .5, .03, .012, lambda u: 900 * u); up = sum(hold("violins", [(.05, .34, q, .95, dict(v1=.5, hump=0))], 1.8, i, att=.02, rel=.5) for q in (m, m + [-7, -5][i]))
    return put(1.9, (.012, hp(scrape, 900), .4), (.006, blade(m, 1.2, .5), .4), (.006, anvil(m + 5 * (i == 0) - 12 * (i == 0), .5, 2), .12), (.0, sag(lp(up, 5000), -1, -.06, .12), .27), (.006, beat([(.004, "rim", .9), (.004, "stick", .9), (.004, "war", .8, 7)], 1.2, i), .75), (.006, stab("violins spic", [m - 12, m - [19, 17][i]], .6, 1, i), .35))
def block(i): return put(1.75, (0, beat([(.004, "great", .95), (.004, "giant", .9), (.006, "low", .9, [0, 0, -5][i])], 1.75, i), .85), (0, log([38, 45, 33][i], .6, 3, 1 + i % 2), .7), (.003, log([57, 57, 45][i], .4, 2), .68), (0, skin("rim", .9, .4, i, -3), .46), (.001, brake([69, 74, 69][i], .8), .34), (.001, anvil([74, 69, 74][i], .9), .14))
def coin1(i): a, b = [(1, .7492), (.7492, 1), (1, 1.498), (.7492, .5)][i]; return put(1.2, (0, coin(a), .8), (.002, finger([98, 93, 98, 86][i], 1.1), .08), (.075, coin(b * 1.004, .38), .8), (.13, coin(a * .998, .18), .8))
def coins(i):
    xs = [(0, paper(.25, bell(1, .2), 500, 3000, .9), .5), (0, finger([98, 93, 86][i], 1.4), .12), (.05, pluck("harp", [(.004 + .03 * k, .6, m, .45) for k, m in enumerate([[74, 81, 86], [69, 74, 81], [74, 81, 93]][i])], 1.2, i, .5), .16)]; t = 0
    for k in range(7 + i): t += R.uniform(.018, .07); xs.append((t, pan(coin([1, .749, 1.498, .5, .749][int(R.integers(5))] * j(.002), R.uniform(.35, .8)), R.uniform(-.45, .45)), .9))
    return put(1.5, *xs)
def heal(i):
    up = [(.01 + .085 * k, 2.4 - .08 * k, m, .45 + .04 * k) for k, m in enumerate([50, 57, 62, 64, 69, 74, 81])]
    return put(3.2, (0, pluck("harp", up, 3.2, 1), .8), (0, hold("violas", [(.1, 1.9, 62, .3, dict(v1=.5)), (.1, 1.9, 57, .3, dict(v1=.5))], 3.2, 2, att=.3, rel=.8), .2), (0, hold("violins", [(.35, 1.6, 74, .3, dict(v1=.45))], 3.2, 2, att=.4, rel=.8), .1), (0, voices([62, 69, 74], .15, 1.7, 3.2, .5, .6, "oo"), .22))
def hurt(i):      # the body of a drum, and something low that groans and gives way
    low = [38, 33, 38][i]; groan = hold("trombones", [(.01, .32, m, 1, dict(v1=.5, hump=0)) for m in (low + 12, low + 7)], 1.2, i, rel=.3) + hold("tuba", [(.01, .32, low, .9, dict(v1=.5))], 1.2, i, rel=.3)
    return put(1.75, (0, beat([(.004, "war", 1), (.004, "great", .9), (.004, "low", .8, [0, -5, 0][i]), (.004, "hand", .9, [0, 0, 5][i])], 1.75, i), 1), (0, lp(growl(sag(groan, [5, 2, 5][i], .14, .6)), 2600, 1), .42), (0, paper(.05, lambda u: (1 - u) ** 2.5, 250, 1800, .5), .8))
def knockout(i):
    d = 1.6; brass = sum(hold(s, [(.02, d, m, 1, dict(v1=.5, hump=0)) for m in ms], 3.6, 1, rel=.9) for s, ms in (("trombones", (38, 45, 50)), ("horns", (50, 57)), ("tuba", (38,)))); falls = [(.01, "war", 1, 0), (.01, "great", 1, 0), (.01, "stick", .95), (.36, "war", .85, 7), (.36, "mid", .9), (.54, "war", .9, 2), (.54, "mid", .85, -5), (.74, "great", 1, 0), (.74, "war", 1, -1), (.74, "stick", .9, -5)]
    return put(3.6, (0, beat(falls, 3.6, 1, 2), 1), (0, beat([(.01, "gong", .9), (.01, "clash", .6)], 3.6, 1), .38), (0, sag(growl(brass, 1.5), 5, .8, 2.2), .46), (0, stab("basses spic", [26, 38], 1., 1), .25))
def burn(i):      # dry wood catching, and a palm dragged over the skin of a great drum
    n = 1.8; rub = bp(rec(M + "Bass Drum 2/bassdrum_rub12.wav", [230, -270][i], 1.5, 1, [.7, 1.1][i], .25), 90, 1800, 1); y = put(n, (.03, unit(rub), [.2, .16][i]), (0, bp(R.normal(size=int(1.4 * SR)), 120, 900, 1) * np.exp(-T(1.4) / .5) * ease(T(1.4) / .15), .4), (0, skin("hand", .4, .8, i, -5), .15)); t = .03
    while t < 1.4: t += R.exponential(.028 + .05 * t); k = R.uniform(.15, .9) ** 2; f = R.uniform(700, 3600); y += put(n, (min(t, n - .05), pan(modes([(f, 1, .012), (f * 1.7, .5, .008)], .03, attack=.0002) * k, R.uniform(-.5, .5)), .55))
    return y
def buy(i): return put(1.55, (0, coin([1, .7492][i], .8), .95), (.09, coin([.7492, 1][i], .6), .95), (.15, pluck("harp", [(.004 + .03 * k, 1.2, m, .6) for k, m in enumerate([[50, 62, 69, 74], [45, 57, 62, 69]][i])], 1.4, i), .38), (.20, paper(.12, lambda u: u ** .7 * (1 - u ** 6), 1000, 5500), .6), (.31, skin("frame high", .5, .3, i), .16))
def shuffle(i):
    xs = []; t = 0
    for k in range(30): t += .0165 * (1 - .35 * k / 30) * j(.12); xs.append((t, pan(paper(.016, lambda u: (1 - u) ** 3, 1000, 6000, .1), .25 * (-1) ** k), .9 + .5 * np.sin(k / 30 * np.pi)))
    return put(1., *xs, (t + .06, paper(.17, bell(1.3, .7), 900, 5000, .7), .9), (t + .236, skin("hand", .5, .3, i, 5 * i), .35), (t + .24, skin("tek", .4, .2, i, -3), .15))
def throne(i):      # an open fifth, the whole stage
    at, d = .01, 2.; die = dict(v1=.35, hump=0); low = sum(hold(s, [(at, d, m, 1, die) for m in ms], 4.6, 2, rel=1.3) * g for s, ms, g in (("trombones", (38, 45, 50), 1), ("horns", (50, 57, 62), 1), ("tuba", (38,), .8), ("trumpets", (69, 74), .5)))
    return put(4.6, (0, unit(low), .62), (0, hold("violins", [(at, d, m, .9, die) for m in (74, 81)], 4.6, 2, att=.03, rel=1.3) + hold("basses", [(at, d, 38, .9, die)], 4.6, 2, att=.02, rel=1.3), .16), (0, voices([50, 57, 62, 69, 74], 0, 2.3, 4.6, .9, .5, "ah", 9), .36), (0, beat([(at, "great", 1), (at, "war", 1), (at, "stick", .95)], 4.6, 3, 2), .9), (0, beat([(at, "clash", .85), (at, "gong", .5)], 4.6, 3), .24), (0, pluck("bells", [(at, 3.5, 62, .7)], 4.6, 1), .12), (0, pluck("harp", [(at + .03 * k, 3, m, .8) for k, m in enumerate((38, 50, 57, 62, 69, 74))], 4.6, 1), .2))
def throneSoft(i):      # the same open fifth, from a few of them and soon gone: for a Throne everyone has met, and that doesn't win
    at, d = .01, .55; die = dict(v1=.2, hump=0); low = sum(hold(s, [(at, d, m, v, die) for m in ms], 2., 2 + i, rel=.8) * g for s, ms, v, g in (("trombones", (38, 50), .6, .8), ("horns", (50, 57, 62), .7, 1)))
    return put(2., (0, unit(low), .5), (0, voices([57, 62, 69], 0, .8, 2., .55, .25, "ah", 5), .24), (0, beat([(at, "great", .55), (at, "war", .5)], 2., 3 + i), .5), (0, beat([(at, "clash", .3)], 2., 3 + i), .06), (0, pluck("bells", [(at, 1.6, 62, .5)], 2., 1), .12), (0, pluck("harp", [(at + .03 * k, 1.5, m, .65) for k, m in enumerate([(38, 50, 57, 62, 69, 74), (38, 50, 57, 69, 74, 81)][i])], 2., 1 + i), .3))
def win(i):      # the pick-up: it lands where the victory music begins, at 1.2 s
    q = .15; run = [50, 57, 62, 64, 67, 69, 74, 76]; s = [(q * k, .13, m, .66 + .025 * k) for k, m in enumerate(run)] + [(8 * q, .5, 74, 1), (8 * q, .5, 81, 1)]; roll = beat([(.075 * k, "field" if k % 2 else "low", .42 + .018 * k) for k in range(16)] + [(q * k, "war", .6 + .03 * k, 7 - .5 * k) for k in (0, 2, 4, 5, 6, 7)], 1.6, 1)
    horn = [(0, .3, 57, .8), (.3, .3, 62, .82), (.6, .3, 64, .85), (.9, .3, 69, .88), (1.2, .7, 74, 1, dict(v1=.5)), (1.2, .7, 69, .9, dict(v1=.5)), (1.2, .7, 62, .9, dict(v1=.5))]
    return put(3.6, (0, roll, .55), (0, hold("horns", horn, 3.6, 2, att=.015, rel=.8), .55), (0, unit(short(N(s), 3.6, "violins spic", 2) * .7 + short(N([(t, d, max(38, m - 12), v) for t, d, m, v in s]), 3.6, "violas spic", 2)), .4), (1.2, hold("trombones", [(.0, .7, m, .95, dict(v1=.4)) for m in (38, 45, 50)], 2.4, 2, att=.012, rel=.8), .35), (0, beat([(1.2, "great", 1), (1.2, "war", 1), (1.2, "stick", .95)], 3.6, 2, 2), 1), (0, beat([(1.2, "swell", .7), (1.2, "clash", .9)], 3.6, 2), .24))
def lose(i):
    fall = N([(.03, .5, 69, .7), (.53, .3, 67, .6, dict(slur=True)), (.83, .4, 65, .6, dict(slur=True)), (1.23, 1.5, 62, .6, dict(slur=True, v1=.15))])
    return put(4., (0, unit(board(duduk(fall, 4., 2), PeakFilter(1330, -5, 2))), .62), (0, hold("cellos", [(.05, 2.5, 50, .4, dict(v1=.15)), (.05, 2.5, 45, .35, dict(v1=.15))], 4., 2, att=.15, rel=.9) + hold("basses", [(.05, 2.5, 38, .45, dict(v1=.15))], 4., 2, att=.1, rel=.9), .2), (1.22, beat([(.01, "great", .5), (.01, "war", .4)], 2.6, 2), .4))
def error(i): return put(.4, (0, skin("slap", .6, .2, 1), .9), (0, log(57, .12, 2), .35), (.11, skin("slap", .55, .25, 2, -2), .85), (.11, log(52, .14, 2), .35))
def turn(i): return put(2.5, (0, handbell([93, 86][i], 2.3), .13), (.0, finger([98, 93][i], 1.5), .1), (.0, pluck("harp", [(.01, 2, [69, 62][i], .6), (.1, 2, [74, 69][i], .55)], 2.5, i), .8), (0, skin("frame high", .3, .5, i, -5), .1))
def lock(i): return put(1.25, (0, log([38, 45][i], .4), .7), (0, log([57, 50][i], .3, 2), .4), (0, brake([69, 74][i], .5), .42), (.001, anvil([74, 69][i], .6, 2), .18), (0, beat([(.004, "war", .8), (.004, "rim", .8, -4)], 1.2, i), .6), (.085, log([45, 50][i], .25, 2), .35), (.086, brake([74, 69][i], .3, 1), .2), (0, stab("basses pizz", [38, 33][i:i + 1], .9, .8, i), .25))
def page(i): return put(.52, (0, paper(.30 + .04 * i, lambda u: np.sin(np.pi * u ** 1.4) ** 1.3, 650, 4600, .85), 1), (.24 + .04 * i, paper(.12, lambda u: (1 - u) ** 2 * np.minimum(1, u / .1), 800, 6000, .5), .9), (.30 + .04 * i, skin("frame high", .3, .2, i), .12))
def achievement(i):
    h = [(.0, .2, 57, 1.), (.2, .18, 62, .97), (.38, .36, 64, .93), (.74, 1.5, 69, .9, dict(v1=.4)), (.74, 1.5, 62, .76, dict(v1=.35))]
    return put(3.8, (0, hold("horns", h, 3.8, 3, att=.008, rel=.7), .75), (0, pluck("harp", [(.004, .3, 57, .6), (.2, .3, 62, .6), (.38, .4, 64, .6)], 1.2, 2, .3), .18), (0, hold("cellos", [(.74, 1.5, 50, .6, dict(v1=.3)), (.74, 1.5, 57, .5, dict(v1=.3))], 3.8, 3, att=.05, rel=.8), .2), (.73, pluck("harp", [(.01 + .035 * k, 2.4, m, .65) for k, m in enumerate([38, 50, 57, 62, 69, 74, 81])], 3., 2), .38), (.74, finger(98, 1.5), .07), (.73, beat([(.01, "great", .5)], 2., 1), .3))
def drum1(i): return put(2.2, (0, beat([(.004, "war", 1, [0, 0, 7][i]), (.004, "great", [.85, .9, .9][i]), (.005, "stick", .95), (.006, ["mid", "hand", "mid"][i], .9)], 2.2, i, 2), 1), (.002, board(skin("mid", .9, .9, i), PeakFilter(900, 9, .5)), .62), (0, skin("rim", .7, .3, i, -4), .36))
#      name: (maker, variations, loudness in dB (loudest 60 ms, K-weighted), seconds at most, room, how much of it in dB)
SFX = dict(tap=(tap, 4, -21, .27, "chamber", -20), select=(select, 2, -20.5, .56, "chamber", -14), deselect=(deselect, 2, -22, .35, "chamber", -18), deal=(deal, 4, -20, .4, "chamber", -18), flip=(flip, 4, -18.5, .42, "chamber", -16), strike=(strike, 4, -13.5, 1.9, "arena", -7.5), pierce=(pierce, 2, -14.5, 1.9, "arena", -10), block=(block, 3, -14.5, 1.8, "arena", -9),
           coin=(coin1, 4, -20, 1.3, "hall", -15), coins=(coins, 3, -18.5, 1.65, "hall", -14), heal=(heal, 1, -17.5, 3.3, "hall", -7), hurt=(hurt, 3, -14.5, 1.8, "arena", -10), knockout=(knockout, 1, -11.5, 3.7, "arena", -7), burn=(burn, 2, -18.5, 1.9, "arena", -13), buy=(buy, 2, -18, 1.6, "hall", -12), shuffle=(shuffle, 2, -19, .95, "chamber", -16),
           throne=(throne, 1, -11.5, 4.7, "arena", -7), win=(win, 1, -12.5, 3.7, "arena", -10), lose=(lose, 1, -16, 4.1, "hall", -5), error=(error, 1, -18.5, .42, "chamber", -20), turn=(turn, 2, -20, 2.5, "hall", -8), lock=(lock, 2, -17, 1.3, "hall", -15), page=(page, 3, -21, .52, "chamber", -18), achievement=(achievement, 1, -16.5, 3.9, "hall", -6), drum=(drum1, 3, -14, 2.2, "arena", -7.5), throneSoft=(throneSoft, 2, -18, 2., "arena", -9))
def loud(x):
    k = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585], x, axis=0); k = lfilter([1, -2, 1], [1, -1.99004745483398, .99007225036621], k, axis=0)
    p = (k ** 2).sum(1) / 2; w = int(.06 * SR); c = np.cumsum(np.concatenate([[0], p, np.zeros(w)])); return 10 * np.log10(((c[w:] - c[:-w]) / w).max() + 1e-12)
def one(a):
    global R
    name, i = a; f, _, lev, most, where, send = SFX[name]; R = rng("sfx", name, i); x = f(i); x = np.pad(x, ((0, max(0, int(most * SR) - len(x))), (0, 0))); y = x + wet(x, ROOMS[where](), send); w = .5 if where == "chamber" else .75; y = hp(centred(y @ np.array([[1 + w, 1 - w], [1 - w, 1 + w]]) / 2), 38, 1); y *= db(lev - loud(y)); pk = np.abs(y).max()
    if pk > .8: y = soft(np.pad(y, ((0, 64), (0, 0))), -2)[:len(y)]; y *= db(min(0, lev - loud(y)))
    o = max(0, int(np.argmax(np.abs(y).max(1) > pk * .01)) - 48) if name != "win" else 0; y = y[o:]      # nothing before the stroke
    e = np.abs(y).max(1) > 10 ** (min(-50, lev - 36) / 20); last = min(len(y), int(most * SR), np.max(np.nonzero(e)) + 400); y = y[:last]; k = min(len(y) // 3, int(.5 * SR)); y[-k:] *= np.cos(np.linspace(0, np.pi / 2, k))[:, None] ** 2; w = 24 if name != "win" else 480; y[:w] *= np.linspace(0, 1, w)[:, None]; return y
if __name__ == "__main__":
    MARK, at = .1, .4; jobs = [(n, i) for n, s in SFX.items() for i in range(s[1])]; sprite, table = [np.zeros((int(at * SR), 2))], {}; sprite[0][int(MARK * SR)] = .8
    with ProcessPoolExecutor(int(os.environ.get("ET_WORKERS", 2))) as pool: made = list(pool.map(one, jobs))
    for (name, i), y in zip(jobs, made): d = len(y) / SR; table.setdefault(name, []).append([round(at, 4), round(d, 4)]); gap = round(at + d + .07, 3); sprite.append(np.concatenate([y, np.zeros((int(round(gap * SR)) - int(round(at * SR)) - len(y), 2))])); at = gap
    x = np.concatenate(sprite); size = build.encode(x, "sfx", 128); body = "{ " + ", ".join(f"{k}: {json.dumps(v)}" for k, v in table.items()) + " }"
    js = ROOT + "/js/audio.js"; s = open(js).read(); new, hits_ = re.subn(r"(const SPRITE = )\{.*?\};", lambda m: m[1] + body + ";", s, count=1, flags=re.S); assert hits_ == 1; open(js, "w").write(new)      # read again only now: someone may have been at it
    print(f"{len(x)/SR:.1f}s {size/1e6:.2f}MB peak {true_peak(x):.1f}"); print(" ".join(f"{k}:{v[0][1]:.2f}x{len(v)}" for k, v in table.items()))

"""The sounds of the table, played by the same band: a knuckle on the guitar's wood, one string, a power chord, a pick dragged down the winding, the drums of the big room. Cards are still paper, coins still ring.
Whatever has a pitch is E, B, A or D, so it sits on any chord of The Winding Stair.
python sfx.py renders every sound into one sprite, v2/audio/sfx.mp3, and writes its table into v2/js/audio.js."""
import re, json
from concurrent.futures import ProcessPoolExecutor
from band import *; from mix import *; from scipy.signal import lfilter
import build
from score import CH, HI, notes_of
R = np.random.default_rng(77)
T = lambda s: np.arange(int(s * SR)) / SR
def put(n, *xs):
    """lay sounds on one strip: (seconds, signal, gain)"""
    y = np.zeros((int(n * SR), 2))
    for at, x, g in xs: add(y, x if x.ndim == 2 else np.stack([x, x], 1), at, g)
    return y
def pan(x, p): a = (p + 1) * np.pi / 4; return np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.414
unit = lambda x: x / (np.abs(x).max() + 1e-9)
j = lambda s=.02: 1 + s * R.normal()
# ---------- paper, wood, coin ----------
def paper(dur, env, lo=900, hi=6500, rough=.6):
    """fibres catching: noise whose level flickers in small snags"""
    n = int(dur * SR); nz = R.normal(size=n + 2000); snag = np.abs(lp(R.normal(size=n + 2000), 420, 1))[2000:]; snag /= snag.mean(); u = np.linspace(0, 1, n); return .3 * (bp(nz, lo, hi, 1)[2000:] + .35 * bp(nz, lo * .35, lo, 1)[2000:]) * ((1 - rough) + rough * snag ** 1.5) * env(u)
bell = lambda a, w=.5: (lambda u: np.sin(np.pi * np.where(u < w, u / w / 2, .5 + (u - w) / (1 - w) / 2)) ** a)
def modes(spec, length, drop=0., attack=.0006, jitter=.01):
    t = T(length); y = np.zeros(len(t))
    for f, a, t60 in spec: y += a * np.sin(TAU * f * (1 + jitter * R.normal()) * (t + drop * .02 * (1 - np.exp(-t / .02)))) * np.exp(-6.908 * t / t60)
    k = max(2, int(attack * SR)); y[:k] *= np.linspace(0, 1, k); return y
def knuckle(f=104, v=1., nail=.3): return v * (modes([(f, 1, .13), (f * 1.93, .8, .09), (f * 3.7, .45, .05), (f * 6.1, .22, .03), (f * 9.3, .1, .018)], .24, drop=.1) + nail * np.pad(bp(R.normal(size=240), 1500, 6000, 1) * np.linspace(1, 0, 240) ** 3, (0, len(T(.24)) - 240)))      # the top of a guitar, tapped
def felt(f=150, v=1): n = T(.2); return v * (modes([(f * j(), 1, .07), (f * 1.7, .4, .05)], .2, drop=.5, attack=.0015) + .8 * lp(R.normal(size=len(n)), 1100) * np.exp(-n / .007))
def metal(f, v=1.): return v * (.5 * modes([(f * .5, .2, .12), (f, .55, .34), (f * 1.006, .25, .3), (f * 1.498, .5, .28), (f * 2.23, .4, .2), (f * 3.02, .22, .13), (f * 3.9, .1, .08)], .6, attack=.0003) + .1 * np.pad(hp(R.normal(size=90), 3000), (0, len(T(.6)) - 90)))
def coin(p=1., v=1.): return metal(2637 * p, v)      # E7
# ---------- the band, a stroke at a time ----------
N = lambda ns, v=.7: [dict(t=t, d=d, m=m, v=v_ if (v_ := (r[0] if r else v)) else v) for t, d, m, *r in ns]
def steelg(ns, n, seed=1): return board(acoustic(N(ns), n, seed), PeakFilter(250, -3, .9), HighShelfFilter(5000, 7, .7)) * 6
def dead(strings, n=.16, v=.5, seed=1, t=0.): return board(acoustic([dict(t=t + i * .006, d=.028, rel=.03, m=OPEN[s] + 5, v=v, s=s) for i, s in enumerate(strings)], n, seed), HighShelfFilter(3000, 6, .7)) * 6
def chime(ns, n, seed=3): return twelve(N(ns, .5), n, seed)
def power(shape, t, d, n, v=1., drive=26, mute=False): return np.stack([rhythm([dict(t=t + i * .004, d=d, m=m, v=v, s=s, mute=mute) for i, (s, m) in enumerate(shape)], n, sd, drive)[:, 0] for sd in (6, 8)], 1)
def solo(ev, n, drive=28): return lead(ev, n, 4, drive, .3)
def beat(ev, n, room=-3): return drums(kit([dict(t=t, d=1, s=s, v=v) for t, s, v in ev], n, 5), -18, room, -20)
def blow(size, *rec): return [(1, size, m) for m in rec]
E5, A5, D5, B5 = [(0, 40), (1, 47), (2, 52)], [(1, 45), (2, 52), (3, 57)], [(2, 50), (3, 57), (4, 62)], [(1, 47), (2, 54), (3, 59)]
def breath(ms, n, t=.05, d=1.5, v=.6): return sum(consort([dict(t=t, d=d, m=m, v=v)], n, s, k) for k, (m, s) in enumerate(zip(ms, ("Tenor", "Alto", "Soprano", "Bass")))) * 2

def tap(i): return put(.2, (0, knuckle([208, 220, 196, 233][i], .8, 1.3), 1), (0, dead([5], .12, .3, i), .35))
def select(i): return put(.6, (0, steelg([(.005, .3, [76, 71][i], .55)], .6, i), 1), (0, paper(.05, bell(1.2, .4), 1400, 7000), .5), (0, knuckle(230, .3, .2), 1))
def deselect(i): return put(.34, (0, steelg([(.005, .07, [64, 59][i], .45)], .34, i), 1), (0, paper(.07, bell(1.2, .3), 1000, 5000), .6), (.01, knuckle(170, .35, .1), 1))
def deal(i): L = .11 + .01 * i; return put(.36, (0, paper(L, lambda u: u ** .7 * (1 - u ** 6), 1100, 6500, .55), 1), (L - .012, felt(165 + 12 * i), .6), (L - .008, paper(.03, lambda u: (1 - u) ** 3, 1500, 8000), .8), (L - .014, dead([3, 4, 5], .2, .32, i), .5))
def flip(i): return put(.4, (0, paper(.07, lambda u: u ** 1.5, 900, 4500, .5), .6), (.066 + .005 * i, paper(.022, lambda u: (1 - u) ** 4, 1300, 8500, .2), 2.), (.066 + .005 * i, dead([1, 2, 3, 4, 5], .26, .55, i), .9), (.12, felt(185 + 10 * i), .5))
def strike(i): return put(1.5, (.03, unit(power([E5, A5, D5, E5][i], .004, [.42, .4, .4, .55][i], 1.4)), 1), (.03, unit(beat([(.004, "kick", 1), (.004, ["snare", "rim", "snare", "floor"][i], .9)], 1.4)), .9), (0, paper(.035, lambda u: u ** 2, 1200, 7000, .3), .8))
def scrape(dur, lo, hi):
    """the edge of a pick across the winding of a low string, pulled toward the bridge: each turn of wire a click"""
    n = int(dur * SR); u = np.linspace(0, 1, n); f = lo * (hi / lo) ** u; ph = np.cumsum(f) / SR; x = np.diff(np.floor(ph), prepend=0) * (1 + .4 * R.normal(size=n)); x = lfilter([1], [1, -.55], x) + .25 * bp(R.normal(size=n), 900, 6000, 1); return x * np.minimum(1, u / .08) * (1 - u ** 8)
def pierce(i): s = amp(scrape(.24, 260, [1500, 1250][i]), 22, i, bright=3); y = solo([dict(t=.2, d=.34, m=[88, 83][i], v=1, bend=(2, .07), vib=20)], 1.1, 27); return put(1.1, (0, unit(s), .5), (0, unit(y), .75), (.2, unit(beat([(.004, "rim", .8)], .9, -8)), .5))
def block(i): return put(1.3, (0, unit(power([E5, D5, A5][i], .004, .16, .9, 1, 24, True)), .7), (0, unit(beat([(.004, ["bell", "ride", "bell"][i], 1), (.004, "floor", .8), (.006, "stick", 1)], 1.3, -6)), .8), (0, metal([659, 587, 740][i], 1)[:int(.5 * SR)], .35), (0, knuckle(92, 1, .5), .7))
def coin1(i): p = [1, 1.3348, .7492, .8909][i]; return put(.8, (0, coin(p), .8), (.004, unit(chime([(0, .5, [88, 81, 83, 86][i])], .7, i)), .22), (.075, coin(p * 1.004, .38), .8), (.13, coin(p * .998, .18), .8))
def coins(i):
    xs = [(0, paper(.25, bell(1, .2), 500, 3000, .9), .5), (0, unit(chime([(.03 * k, .5, m) for k, m in enumerate([[76, 81, 83, 88], [71, 76, 83, 86], [74, 81, 83, 88]][i])], .9, i)), .35)]; t = 0
    for k in range(7 + i): t += R.uniform(.018, .07); xs.append((t, pan(coin([1, 1.335, .749, 1.498, .891][int(R.integers(5))] * j(.003), R.uniform(.35, .8)), R.uniform(-.45, .45)), .9))
    return put(1.2, *xs)
def heal(i): return put(3., (0, unit(steelg([(.01 + .085 * k, 2.4 - .08 * k, m, .42 + .05 * k) for k, m in enumerate([52, 59, 64, 66, 71, 76])], 3.)), .9), (0, unit(breath([71, 76, 83], 3., .42, 1.2, .55)), .32))
def hurt(i): return put(1.3, (0, unit(beat([(.004, "floor", 1), (.004, "kick", .9), (.004, "rim", .55)], 1.3)), 1), (0, unit(solo([dict(t=.004, d=.4, m=[40, 38, 40][i], v=1, bend=(-3, .3))], 1., 20)), .4), (0, paper(.05, lambda u: (1 - u) ** 2.5, 250, 1800, .5), 1.2))
def knockout(i): d = [dict(t=.01 + .004 * k, d=2., m=m, v=1, bend=(-5, 1.3)) for k, m in enumerate((40,))]; return put(3.2, (0, unit(solo(d, 3.2, 27)), .5), (0, unit(power(E5, .01, 1.1, 3.2)), .45), (0, unit(beat([(.01, "kick", 1), (.01, "crash", 1), (.01, "floor", 1), (.36, "tom", .9), (.54, "floor", .9), (.72, "floor", 1), (.72, "kick", 1)], 3.2, 0)), 1))
def burn(i):
    n = 1.4; hum = amp(bp(R.normal(size=int(n * SR)), 70, 190) * np.sin(np.pi * np.linspace(0, 1, int(n * SR)) ** .6) ** 1.5, 16, i); y = put(n, (0, unit(hum), .35), (.0, lp(R.normal(size=int(1.2 * SR)), 420) * np.exp(-T(1.2) / .4) * np.clip(T(1.2) / .1, 0, 1), .5)); t = .05
    while t < n - .15: t += R.exponential(.03 + .05 * t); k = R.uniform(.15, 1) ** 2; f = R.uniform(900, 4200); y += put(n, (min(t, n - .05), pan(modes([(f, 1, .012), (f * 1.7, .5, .008)], .03, attack=.0002) * k, R.uniform(-.5, .5)), .9))
    return y
def buy(i): return put(1.1, (0, unit(chime([(.012 * k, .8, m) for k, m in enumerate([[88, 83, 76, 71], [86, 81, 76, 69]][i])], 1.1, i)), .6), (0, coin([1, 1.335][i], .8), .6), (.09, coin([1.335, .891][i], .6), .6), (.20, paper(.12, lambda u: u ** .7 * (1 - u ** 6), 1000, 6000), .9), (.31, felt(160), .8))
def shuffle(i):
    xs = []; t = 0
    for k in range(30): t += .0165 * (1 - .35 * k / 30) * j(.12); xs.append((t, pan(paper(.016, lambda u: (1 - u) ** 3, 1100, 6500, .1), .25 * (-1) ** k), .9 + .5 * np.sin(k / 30 * np.pi)))
    return put(1.05, *xs, (t + .06, paper(.17, bell(1.3, .7), 900, 5000, .7), .9), (t + .24, felt(170), .8), (t + .24, dead([2, 3, 4, 5], .3, .4, i), .5))
def throne(i):
    ring = lambda book, v: [(.01 + .035 * k, 3.6, m, v) for k, (_, m) in enumerate(notes_of(book))]; return put(4.4, (0, unit(chime(ring(HI["Em"], .8), 4.4)), .5), (0, unit(steelg(ring([0, 2, 2, 4, 0, 0], .9), 4.4)), .6), (.0, unit(power(E5, .01, 3.2, 4.4, 1, 23)), .4), (0, unit(beat([(.01, "kick", 1), (.01, "crash", 1), (.01, "floor", 1)], 4.4, 0)), .9), (0, unit(breath([71, 78, 83], 4.4, .5, 2.2, .6)), .22))
def win(i):      # the pick-up: two beats that land where the victory music begins, at 1.2 s
    q = .15; run = [71, 74, 76, 79, 81, 83, 86, 88]; return put(3.2, (0, unit(solo([dict(t=.005 + q * k, d=q, m=m, v=.85 + .02 * k, slur=k % 2 == 1) for k, m in enumerate(run)] + [dict(t=8 * q, d=.9, m=88, v=1, vib=30)], 3.2)), .55), (0, unit(beat([(q * k, s, .6 + .05 * k) for k, s in enumerate("snare snare tom tom tom floor floor floor".split())] + [(8 * q, "crash", 1), (8 * q, "kick", 1)], 3.2, -2)), .9), (8 * q, unit(power(E5, .004, 1.1, 2.)), .4))
def lose(i): return put(3.2, (0, unit(steelg([(.01, .42, 52, .7), (.4, .42, 50, .66), (.8, .42, 47, .62), (1.22, 1.9, 40, .7), (1.24, 1.9, 47, .5)], 3.2)), .9), (1.2, unit(beat([(.01, "floor", .6), (.01, "kick", .6)], 1.9, 0)), .4))
def error(i): return put(.4, (0, dead([0, 1], .2, .7, 1), 1), (0, knuckle(98, .6, .1), .8), (.11, dead([0, 1], .2, .6, 2), .9), (.11, knuckle(88, .6, .1), .8))
def turn(i): return put(2.2, (0, unit(chime([(.005, 1.6, [76, 71][i], .5), (.085, 1.6, [83, 76][i], .45)], 2.2, i)), 1), (0, knuckle(180, .15, .2), 1))
def lock(i): return put(.9, (0, knuckle([98, 104][i], 1, 1.6), 1.2), (.004, dead([2, 3, 4], .2, .6, i), .5), (.004, unit(steelg([(.004, .32, 40, .75), (.008, .3, 47, .5)], .9, i)), .6), (0, unit(beat([(.004, "kick", .7)], .7, -6)), .5))
def page(i): return put(.55, (0, paper(.30 + .04 * i, lambda u: np.sin(np.pi * u ** 1.4) ** 1.3, 700, 5200, .85), 1), (.24 + .04 * i, paper(.12, lambda u: (1 - u) ** 2 * np.minimum(1, u / .1), 900, 7000, .5), .9), (.30 + .04 * i, felt(150, .5), .4))
def achievement(i): return put(3.4, (0, unit(consort([dict(t=.02, d=.18, m=71, v=.7), dict(t=.2, d=.18, m=74, v=.7), dict(t=.38, d=.34, m=76, v=.75), dict(t=.74, d=1.5, m=83, v=.85)], 3.4, "Alto", 2)), .6), (.72, unit(steelg([(.01 + .03 * k, 2.4, m, .6) for k, m in enumerate([52, 59, 66, 71, 76])], 2.6)), .7), (.74, unit(chime([(0, 2, 83), (.05, 2, 88)], 2.6)), .25))
def drum1(i): return put(1.8, (0, unit(beat([(.004, "kick", 1), (.004, "floor", [.9, 1, .8][i]), (.006, "tom", .8), (.004, "stick", .9)], 1.8, 1)), 1), (0, dead([0, 1, 2], .2, .8, i), .35))

#      name: (maker, variations, loudness in dB (loudest 60 ms, K-weighted), share of plate in dB)
SFX = dict(tap=(tap, 4, -21, -24), select=(select, 2, -20.5, -18), deselect=(deselect, 2, -22, -20), deal=(deal, 4, -20, -20), flip=(flip, 4, -18.5, -18), strike=(strike, 4, -13.5, -14), pierce=(pierce, 2, -14.5, -11), block=(block, 3, -14.5, -14),
           coin=(coin1, 4, -20, -14), coins=(coins, 3, -18.5, -13), heal=(heal, 1, -17.5, -9), hurt=(hurt, 3, -14.5, -15), knockout=(knockout, 1, -11.5, -12), burn=(burn, 2, -18.5, -15), buy=(buy, 2, -18, -13), shuffle=(shuffle, 2, -19, -19),
           throne=(throne, 1, -11.5, -10), win=(win, 1, -12.5, -13), lose=(lose, 1, -16, -9), error=(error, 1, -18.5, -22), turn=(turn, 2, -20, -9), lock=(lock, 2, -17, -17), page=(page, 3, -21, -20), achievement=(achievement, 1, -16.5, -8), drum=(drum1, 3, -14, -14))
def loud(x):
    k = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585], x, axis=0); k = lfilter([1, -2, 1], [1, -1.99004745483398, .99007225036621], k, axis=0)
    p = (k ** 2).sum(1) / 2; w = int(.06 * SR); c = np.cumsum(np.concatenate([[0], p, np.zeros(w)])); return 10 * np.log10(((c[w:] - c[:-w]) / w).max() + 1e-12)
def one(a):
    global R
    name, i = a; f, _, lev, send = SFX[name]; R = rng("sfx", name, i); x = f(i); x = np.pad(x, ((0, int((.15 if send <= -18 else .5 if send <= -12 else 1.) * SR)), (0, 0))); y = x + wet(x, plate() if send > -18 else booth(), send + (4 if send <= -18 else 0)); y = hp(y, 38, 1); y *= db(lev - loud(y)); pk = np.abs(y).max()
    if pk > .8: y = soft(np.pad(y, ((0, 64), (0, 0))), -2)[:len(y)]
    o = max(0, int(np.argmax(np.abs(y).max(1) > pk * .01)) - 48); y = y[o:] if name not in ("win",) else y      # nothing before the stroke
    e = np.abs(y).max(1) > 10 ** (min(-50, lev - 36) / 20); last = min(len(y), np.max(np.nonzero(e)) + 400); y = y[:last]; k = min(len(y) // 3, int(.25 * SR)); y[-k:] *= np.cos(np.linspace(0, np.pi / 2, k))[:, None] ** 2; return y
if __name__ == "__main__":
    MARK, at = .1, .4; jobs = [(n, i) for n, s in SFX.items() for i in range(s[1])]; sprite, table = [np.zeros((int(at * SR), 2))], {}; sprite[0][int(MARK * SR)] = .8
    with ProcessPoolExecutor(3) as pool: made = list(pool.map(one, jobs))
    for (name, i), y in zip(jobs, made): d = len(y) / SR; table.setdefault(name, []).append([round(at, 4), round(d, 4)]); gap = round(at + d + .07, 3); sprite.append(np.concatenate([y, np.zeros((int(round(gap * SR)) - int(round(at * SR)) - len(y), 2))])); at = gap
    x = np.concatenate(sprite); size = build.encode(x, "sfx", 128); js = ROOT + "/v2/js/audio.js"; s = open(js).read(); body = "{ " + ", ".join(f"{k}: {json.dumps(v)}" for k, v in table.items()) + " }"
    open(js, "w").write(re.sub(r"(const SPRITE = )\{.*?\};", lambda m: m[1] + body + ";", s, count=1, flags=re.S)); print(f"{len(x)/SR:.1f}s {size/1e6:.2f}MB peak {true_peak(x):.1f}"); print(" ".join(f"{k}:{v[0][1]:.2f}x{len(v)}" for k, v in table.items()))

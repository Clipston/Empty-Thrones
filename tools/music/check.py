"""Does the writing agree with itself? Semitone clashes that are held on a beat, within a track and between the layers of a hall; and notes outside what an instrument can play.
python check.py [names...]"""
import sys, collections
from build import pieces
N = "C C# D Eb E F F# G Ab A Bb B".split(); nm = lambda m: N[m % 12] + str(m // 12 - 1)
RANGE = {"violins": (55, 91), "violas": (48, 84), "cellos": (36, 74), "basses": (28, 55), "violin": (55, 96), "horns": (36, 77), "trombones": (36, 68), "tuba": (28, 58), "trumpets": (54, 84), "oboe": (58, 88), "clarinet": (50, 88), "flute": (60, 94), "bassoon": (34, 72), "duduk": (52, 77), "harp": (28, 100), "guitar": (38, 83), "choir": (40, 84), "timpani": (37, 55), "tranh": (46, 84)}
def clashes(tracks):
    ev = [(t.name, p, e, t.bars * t.beats) for t in tracks for p, l in t.parts.items() if t.cfg[p]["who"][0] != "drums" for e in l]; out = collections.Counter(); where = collections.defaultdict(list)
    for beat in range(tracks[0].bars * tracks[0].beats):
        on = {(tn.split("-")[-1] + "/" + p, e["m"]) for tn, p, e, L in ev if e["at"] <= beat % L + .05 and e["at"] + e["dur"] > beat % L + .7}
        for a in on:
            for c in on:
                if a[1] < c[1] and (c[1] - a[1]) in (1, 13): k = (a[0], c[0]); out[k] += 1; where[k].append(f"{beat // tracks[0].beats + 1}.{beat % tracks[0].beats + 1} {nm(a[1])}-{nm(c[1])}")
    for k, n in out.most_common(12): print("  ", n, k, where[k][:6])
    return sum(out.values())
if __name__ == "__main__":
    A = pieces(); want = sys.argv[1:]; groups = collections.defaultdict(list); [groups[n.split("-")[0] if n.endswith(("-calm", "-stir", "-storm")) else n].append(t) for n, t in A.items()]; bad = 0
    for g, ts in groups.items():
        if want and g not in want: continue
        assert len({(t.period, t.bars, t.beats) for t in ts}) == 1, g + ": layers of one hall must be equally long"; print(g, f"{ts[0].period:.1f}s, {ts[0].bars} bars"); print("   held clashes:", clashes(ts))
        for t in ts:
            for p, l in t.parts.items():
                lo, hi = RANGE.get(t.cfg[p]["who"][0].split(" ")[0], (0, 127)); out = [f"{nm(e['m'])} at bar {int(e['at'] // t.beats) + 1}" for e in l if t.cfg[p]["who"][0] != "drums" and not lo <= e["m"] <= hi]
                if out: bad += 1; print("   out of range:", t.name, p, out[:6])
                if any(e["at"] >= t.bars * t.beats + .01 or e["at"] < 0 for e in l): print("   past the last bar:", t.name, p)
    sys.exit(bad > 0)

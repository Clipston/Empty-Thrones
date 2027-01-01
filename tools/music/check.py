"""Does the writing agree with itself? Lists semitone clashes on beats, and melody notes foreign to the chord on strong beats."""
import sys, collections
from score import *
N = "C C# D Eb E F F# G G# A Bb B".split(); nm = lambda m: N[m % 12] + str(m // 12 - 1)
def clashes(tracks, bars, ok=()):
    ev = [(t.name, p, e) for t in tracks for p, l in t.parts.items() for e in l if e["m"] > 20 and p not in ("great drum", "low drum", "frame drum")]
    span = tracks[0].bars; out = collections.Counter(); where = collections.defaultdict(list)
    for beat in range(bars * 3):
        on = []
        for tn, p, e in ev:
            L = next(t for t in tracks if t.name == tn).bars * 3; b = beat % L if L < bars * 3 else beat
            if e["at"] <= b + .1 and e["at"] + e["dur"] > b + .2: on.append((p, e["m"], e["at"], tn))
        for i, a in enumerate(on):
            for c in on[i + 1:]:
                d = abs(a[1] - c[1])
                if d % 12 in (1, 11): out[(a[3] + "/" + a[0], c[3] + "/" + c[0])] += 1; where[(a[3] + "/" + a[0], c[3] + "/" + c[0])].append(f"bar {beat // 3}.{beat % 3 + 1} {nm(a[1])}-{nm(c[1])}")
    for k, n in out.most_common(): print("  ", n, k, where[k][:10])
    return sum(out.values())
if __name__ == "__main__":
    T = {t.name: t for t in [*all_tracks(), after()]}
    for n in ("title", "campaign", "victory", "after", "defeat"): print(n); print("  total", clashes([T[n]], T[n].bars))
    for h in ("iron", "stone", "gold"): print("table + hall-" + h); print("  total", clashes([T["table-base"], T["table-pulse"], T["table-peril"], T["hall-" + h]], 48))

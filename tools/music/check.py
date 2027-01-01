"""Does the writing agree with itself? Chord shapes against their names, grooves against the bar, and semitone clashes that are held on a beat."""
import sys, collections
from score import *
N = "C C# D Eb E F F# G G# A Bb B".split(); nm = lambda m: N[m % 12] + str(m // 12 - 1)
SPELL = {"Em": "E G B", "Em7": "E G B D", "Em9": "E G B F#", "B/D#": "B D# F#", "B/D#h": "B D# F#", "G/D": "G B D", "A/C#": "A C# E", "Cmaj7": "C E G B", "C": "C E G", "Cadd9": "C E G D", "G/B": "G B D", "G": "G B D", "Am9": "A C E G B", "Am": "A C E", "Am7": "A C E G", "D/F#": "D F# A", "D": "D F# A", "Dsus": "D G A", "Bsus": "B E F#", "B7": "B D# F# A", "E": "E G# B", "A": "A C# E", "Asus": "A D E B", "C#m7": "C# E G# B"}
bad = 0
for book, name in ((CH, "low"), (HI, "high"), (FIVE, "two fingers")):
    for c, sh in book.items():
        got = {m % 12 for _, m in (sh if book is FIVE else notes_of(sh))}; want = {midi(x + "4") % 12 for x in SPELL[c].split()}
        if not got <= want or (book is CH and root(c) % 12 != min(m for _, m in notes_of(sh)) % 12): bad += 1; print("  chord", name, c, [N[g] for g in got], "should be", SPELL[c])
for k, g in GROOVE.items():
    for p, row in g.items():
        if len(row) != 16: bad += 1; print("  groove", k, p, len(row))
SKIP = ("kit", "toms", "cymbals")
def clashes(tracks, bars):
    ev = [(t.name.replace("table-", ""), p, e, t.bars * 4) for t in tracks for p, l in t.parts.items() if p not in SKIP for e in l]; out = collections.Counter(); where = collections.defaultdict(list)
    for beat in range(bars * 4):
        on = {(tn + "/" + p, e["m"]) for tn, p, e, L in ev if e["at"] <= beat % L + .05 and e["at"] + e["dur"] > beat % L + .7}
        for a in on:
            for c in on:
                if a[1] < c[1] and (c[1] - a[1]) in (1, 13): k = (a[0], c[0]); out[k] += 1; where[k].append(f"{beat // 4 + 1}.{beat % 4 + 1} {nm(a[1])}-{nm(c[1])}")
    for k, n in out.most_common(14): print("  ", n, k, where[k][:7])
    return sum(out.values())
if __name__ == "__main__":
    T = {t.name: t for t in [*all_tracks(), after()]}; S = [T["table-" + k] for k in ("calm", "stir", "drive", "blaze")]
    for n in ("title", "campaign", "victory", "after", "defeat"): print(n); print("  total", clashes([T[n]], T[n].bars))
    print("table"); print("  total", clashes(S, 32))
    for h in ("iron", "stone", "gold"): print("table-calm + hall-" + h); print("  total", clashes([S[0], T["hall-" + h]], 32))
    sys.exit(bad > 0)

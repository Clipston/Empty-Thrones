"""Where the orchestra sits. Violins left, violas and cellos right of the middle, basses behind them, horns back left, low brass back right, drums at the back wall."""
def strings(t, level=-24, hall=-4, seed=1, **k):
    """the four sections, for held notes -> {name: put}"""
    return {n: t.part(n, n, seed, level=level + up, pan=pan, hall=hall, **{**eq, **k}) for n, up, pan, eq in (("violins", 0, -.4, dict(eq=[(2600, -1.5, .8)], air=3)), ("violas", 0, .18, dict(air=2)), ("cellos", 1, .38, dict(eq=[(240, -1.5, .8)], air=2)), ("basses", -1, .28, dict(high=5000)))}

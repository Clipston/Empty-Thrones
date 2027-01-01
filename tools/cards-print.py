# Sets the print on the card faces (cards/*.webp) slightly larger: same face, same words, same line breaks, same art.
#   python3 tools/cards-print.py FOLDER      FOLDER has the faces as they were first drawn (needs pillow, numpy, fonttools and brotli)
#   mkdir /tmp/first && git archive 8b7517a cards | tar x -C /tmp/first && python3 tools/cards-print.py /tmp/first/cards
# The words and where their lines break are in tools/cards-print.json; tests/v2.test.mjs checks them against the engine.
# The old print is filled with the same spot of parchment from the cards that are bare there. Nothing else on a card changes.
import io, json, re, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from fontTools.ttLib import TTFont

WAS, SIZE = 24.4, 26                        # height of the print, in pixels of the 440 x 669 face: as first drawn, and now
WAS_PITCH, PITCH, FOOT, MID = 33, 34, 477, 219.5
INK = np.array((36, 21, 8))
src, WORDS = sys.argv[1], json.load(open("tools/cards-print.json"))
file = lambda n: re.sub(r"['\u2019]", "", n.lower()).replace(" ", "-") + ".webp"

f = TTFont("v2/fonts/crimson-text-latin-700-normal.woff2"); f.flavor = None; buf = io.BytesIO(); f.save(buf)
font = lambda px: ImageFont.truetype(io.BytesIO(buf.getvalue()), px)
def blur(a, r):
    k = np.exp(-np.arange(-3 * r, 3 * r + 1) ** 2 / (2 * r * r)); k /= k.sum()
    for ax in (0, 1): a = np.apply_along_axis(lambda v: np.convolve(np.pad(v, 3 * r, "edge"), k, "valid"), ax, a)
    return a
def spread(m, n): return np.asarray(Image.fromarray((m * 255).astype("uint8")).filter(ImageFilter.MaxFilter(n))) > 0

Y0, Y1 = 436, 606
cards = {n: np.asarray(Image.open(f"{src}/{file(n)}").convert("RGB")).astype(float) for n in WORDS}
part = np.stack([c[Y0:Y1] for c in cards.values()]); lum = part.mean(3)
light = np.stack([np.asarray(Image.fromarray(l.astype("uint8")).filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.MinFilter(13))).astype(float) for l in lum])
ink = np.zeros(lum.shape, bool); ruler = font(100)
for i, lines in enumerate(WORDS.values()):  # dark strokes, and only where a line of print is
    for j, t in enumerate(lines):
        half = ruler.getlength(t) * WAS / 200 + 7; foot = FOOT + j * WAS_PITCH - Y0; box = np.zeros(lum.shape[1:], bool)
        box[foot - 22:foot + 11, int(MID - half):int(MID + half) + 1] = True; ink[i] |= box & spread(lum[i] < light[i] * .8, 7)
free = ~ink; n = free.sum(0)[..., None]; clean = (part * free[..., None]).sum(0) / np.maximum(n, 1); some = (n > 0).astype(float)
# bare on no card: the light of the parchment round it, with the grain of the parchment a little lower down
shade = blur(clean * some, 6) / np.maximum(blur(some, 6), .02)
grain = part[:, 130:160, :].mean(0); grain = np.tile(grain - blur(grain, 6), (6, 1, 1))[:Y1 - Y0]
clean = np.where(n > 0, clean, shade + grain); print("bare on no card:", int((n == 0).sum()), "pixels")

for i, (name, lines) in enumerate(WORDS.items()):
    im = cards[name].copy(); m = blur(ink[i].astype(float), 1)[..., None]; im[Y0:Y1] = im[Y0:Y1] * (1 - m) + clean * m
    k = 4; mask = Image.new("L", (440 * k, 669 * k)); d = ImageDraw.Draw(mask); big = font(SIZE * k)
    for j, t in enumerate(lines): assert d.textlength(t, font=big) / k < 374, (name, t); d.text((MID * k, (FOOT + 1 + j * PITCH) * k), t, font=big, fill=255, anchor="ms")
    a = np.asarray(mask.resize((440, 669), Image.LANCZOS)).astype(float)[..., None] / 255 * .97
    Image.fromarray((im * (1 - a) + INK * a).clip(0, 255).astype("uint8")).save(f"cards/{file(name)}", quality=92, method=6)

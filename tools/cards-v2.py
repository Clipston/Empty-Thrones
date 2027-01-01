# Takes the printed cards (cards/*.webp) apart for the new versions: blank faces with a taller parchment, and the round emblems.
#   python3 tools/cards-v2.py      (needs pillow and numpy; writes v2/img/)
# The new versions print name and rules on top as live text (v2/js/cards.js), so they can be read at any size.
import numpy as np
from PIL import Image, ImageDraw
W, H, TOP = 440, 669, 246   # TOP: where the parchment begins (428 on the printed cards)
load = lambda n: np.asarray(Image.open(f"cards/{n}.webp").convert("RGBA")).astype(float)
def blend(a, b, k):   # stack b under a, fading over k rows
    t = np.linspace(0, 1, k)[:, None, None]; return np.concatenate([a[:-k], a[-k:] * (1 - t) + b[:k] * t, b[k:]])
def tall(rows, h, k=30):   # rows mirrored and repeated until h is reached
    out, flip = rows, True
    while len(out) < h: out = blend(out, rows[::-1] if flip else rows, k); flip = not flip
    return out[:h]
def even(a, edge, lift=1.0, skip=(0, 0)):   # take the repeats' light and dark bands out; darken only towards the last `edge` rows
    a = a.copy(); mid = a[:, 60:380, :3].mean((1, 2)); k = np.ones(len(a)); k[-edge:] = 1 - .16 * np.linspace(0, 1, edge) ** 2
    f = np.median(mid) * lift * k / mid; f[:skip[0]] = 1; f[len(a) - skip[1]:] = f[len(a) - skip[1] - 1]; a[:, 24:416, :3] *= f[:, None, None]; return a
for fac, src in dict(helmet="strike", castle="shield", chest="gather").items():
    back, card = load("back-" + fac), load(src)
    field = even(blend(back[:160], tall(back[462:600], 160), 40)[:TOP], 60, 1.05, (24, 0))
    clean = tall(card[494:590], H - TOP, 24); low = card[590:]
    sheet = blend(clean[: H - TOP - len(low) + 24], low, 24)
    sheet = even(sheet, 60, 1.07, (0, 46)); head = card[426:450]; k = np.linspace(0, 1, 12)[:, None, None]
    sheet[:12] = head[:12]; sheet[12:24] = head[12:24] * (1 - k) + sheet[12:24] * k
    face = np.concatenate([field, sheet])[:H]
    frame = np.zeros((H, W), bool); frame[:, :22] = frame[:, -22:] = True   # the iron frame, unbroken down both sides
    src_frame = card.copy(); face[TOP - 60: TOP + 200][frame[TOP - 60: TOP + 200]] = src_frame[TOP - 60: TOP + 200][frame[TOP - 60: TOP + 200]]
    Image.fromarray(face.clip(0, 255).astype("uint8")).save(f"v2/img/face-{fac}.webp", quality=88, method=6)
def disc(card, cx, cy, r, name, size=None):
    s = 4; im = Image.open(f"cards/{card}.webp").convert("RGBA").crop((cx - r, cy - r, cx + r, cy + r)); m = Image.new("L", (2 * r * s,) * 2, 0)
    ImageDraw.Draw(m).ellipse((0, 0, 2 * r * s - 1, 2 * r * s - 1), fill=255); im.putalpha(m.resize((2 * r, 2 * r), Image.LANCZOS)); im.save(f"v2/img/{name}.webp", quality=90, method=6)
for c, n in dict(strike="helmet", shield="castle", gather="chest").items(): disc(c, 220, 112, 73, n)
for c, n in {"the-conquerors-throne": "throne-helmet", "the-castle-throne": "throne-castle", "the-chest-throne": "throne-chest"}.items(): disc(c, 220, 112, 73, n)
for c in ("strike", "shield", "gather"): disc(c, 220, 288, 91, "move-" + c)
disc("shield", 354, 87, 35, "cost-0"); disc("strike", 354, 87, 35, "cost-1"); disc("assassin", 354, 87, 35, "cost-2")

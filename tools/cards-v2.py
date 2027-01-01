# Cuts the round emblems out of the printed cards (cards/*.webp), for use beside words in the new versions.
#   python3 tools/cards-v2.py      (needs pillow; writes v2/img/)
from PIL import Image, ImageDraw
def disc(card, cx, cy, r, name, size=None):
    s = 4; im = Image.open(f"cards/{card}.webp").convert("RGBA").crop((cx - r, cy - r, cx + r, cy + r)); m = Image.new("L", (2 * r * s,) * 2, 0)
    ImageDraw.Draw(m).ellipse((0, 0, 2 * r * s - 1, 2 * r * s - 1), fill=255); im.putalpha(m.resize((2 * r, 2 * r), Image.LANCZOS)); im.save(f"v2/img/{name}.webp", quality=90, method=6)
for c, n in dict(strike="helmet", shield="castle", gather="chest").items(): disc(c, 220, 112, 73, n)
disc("shield", 220, 288, 91, "move-shield"); disc("assassin", 354, 87, 35, "cost-2")

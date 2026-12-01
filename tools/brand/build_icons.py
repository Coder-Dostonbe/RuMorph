"""Builds the app icons from the logo Doston supplied (brand/zabon-original.png).

    python tools/brand/build_icons.py      # needs Pillow

The original is a picture with the full logo on the left and the app icon on the right. The icon's
symbol (the Z with the speech bubble and the book) is taken from the right-hand tile and put on a
dark blue background, so it stays sharp and the tile's glow does not leak into the corners:

- brand/zabon-icon.png: a rounded tile with an orange-to-blue border, like the original's icon.
  Windows icons and the logo inside the app are made from it.
- brand/zabon-android.png: the symbol on a background that fills the square, with the symbol in
  the middle half. Android cuts its own shape (circle, squircle) out of it.

Then: npx tauri icon ../../brand/zabon-icon.png -o src-tauri/icons (Windows; in apps/client), and
the Android set from zabon-android.png (CI does it in the Android build).
"""

from __future__ import annotations

import math
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
BRAND = ROOT / "brand"
SOURCE = BRAND / "zabon-original.png"
SYMBOL_BOX = (1075, 305, 1425, 645)        # the symbol in the right-hand tile, with a margin
BORDER = [(0.0, (255, 140, 30)), (0.5, (170, 80, 190)), (1.0, (30, 110, 255))]


def symbol_layers(original: Image.Image) -> tuple[Image.Image, Image.Image, tuple[int, int, int, int]]:
    """The symbol, its alpha and its bounding box. The tile's haze (luminance 20-40) is left out,
    the symbol (luminance 70 and more) kept, with a soft step for smooth antialiased edges."""
    crop = original.crop(SYMBOL_BOX)
    lum = crop.convert("L")
    # The tile's border glow reaches into the top-left corner of the crop: not part of the symbol.
    ImageDraw.Draw(lum).rectangle((0, 0, 110, 55), fill=0)
    ImageDraw.Draw(lum).rectangle((0, 0, 25, 120), fill=0)

    def step(v: int, lo: int = 30, hi: int = 78) -> int:
        t = min(1.0, max(0.0, (v - lo) / (hi - lo)))
        return int(255 * t * t * (3 - 2 * t))

    alpha = lum.point(step).filter(ImageFilter.GaussianBlur(1.2))
    bbox = lum.point(lambda v: 255 if v > 85 else 0).getbbox()
    return crop, alpha, bbox


def background(size: int) -> Image.Image:
    """Dark blue, a little lighter towards the edges, like the original tile."""
    bg = Image.new("RGB", (size, size))
    px = bg.load()
    c = size / 2
    for y in range(size):
        for x in range(size):
            t = min(1.0, math.hypot(x - c, y - c) / (size * 0.72))
            px[x, y] = (int(3 + 5 * t), int(7 + 15 * t), int(28 + 40 * t))
    return bg


def square(size: int, fraction: float, layers) -> Image.Image:
    """The symbol centred on the background, its longer side `fraction` of the square."""
    crop, alpha, bbox = layers
    scale = size * fraction / max(bbox[2] - bbox[0], bbox[3] - bbox[1])
    dims = (round(crop.width * scale), round(crop.height * scale))
    sym, mask = crop.resize(dims, Image.LANCZOS), alpha.resize(dims, Image.LANCZOS)
    cx, cy = (bbox[0] + bbox[2]) / 2 * scale, (bbox[1] + bbox[3]) / 2 * scale
    pos = (round(size / 2 - cx), round(size / 2 - cy))
    bg = background(size)
    region = bg.crop((pos[0], pos[1], pos[0] + dims[0], pos[1] + dims[1]))
    # Where the symbol is darker than the new background, the background shows.
    bg.paste(ImageChops.lighter(region, sym), pos, mask)
    return bg


def border_colour(t: float) -> tuple[int, int, int]:
    for (t0, c0), (t1, c1) in zip(BORDER, BORDER[1:]):
        if t <= t1:
            k = (t - t0) / (t1 - t0)
            return tuple(int(c0[i] + (c1[i] - c0[i]) * k) for i in range(3))
    return BORDER[-1][1]


def tile(size: int, layers) -> Image.Image:
    radius, margin = round(size * 0.22), round(size * 0.035)
    box = (margin, margin, size - 1 - margin, size - 1 - margin)
    gradient = Image.new("RGB", (size, size))
    gp = gradient.load()
    for y in range(size):
        for x in range(size):
            gp[x, y] = border_colour(min(1.0, max(0.0, ((x + y) / (2 * size) - 0.2) / 0.6)))
    ring = Image.new("L", (size, size), 0)
    ImageDraw.Draw(ring).rounded_rectangle(box, radius=radius, outline=255, width=max(2, round(size * 0.012)))
    glow = ring.filter(ImageFilter.GaussianBlur(size * 0.012)).point(lambda v: min(255, int(v * 1.6)))
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(gradient, (0, 0), glow)
    fill = Image.new("L", (size, size), 0)
    ImageDraw.Draw(fill).rounded_rectangle(box, radius=radius, fill=255)
    art = Image.new("RGB", (size, size))
    art.paste(square(size, 0.60, layers).resize((size - 2 * margin, size - 2 * margin), Image.LANCZOS), (margin, margin))
    out.paste(art, (0, 0), fill)
    out.paste(gradient, (0, 0), ring)
    return out


def main() -> None:
    layers = symbol_layers(Image.open(SOURCE).convert("RGB"))
    tile(1024, layers).save(BRAND / "zabon-icon.png")
    sharpen = ImageFilter.UnsharpMask(radius=2, percent=50, threshold=2)
    square(1024, 0.50, layers).filter(sharpen).save(BRAND / "zabon-android.png")
    icon = Image.open(BRAND / "zabon-icon.png")
    icon.resize((256, 256), Image.LANCZOS).save(ROOT / "apps" / "client" / "public" / "brand" / "zabon.png")
    print("wrote brand/zabon-icon.png, brand/zabon-android.png, apps/client/public/brand/zabon.png")


if __name__ == "__main__":
    main()

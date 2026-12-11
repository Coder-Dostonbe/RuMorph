"""Builds the KALIT app icons from the approved FLOW picture (design/brand/flow-reference.webp).

    python tools/brand/build_flow_icons.py      # needs Pillow and NumPy

The picture is used as it is: its ribbons, the two faces, the sound wave and the colours are not
redrawn. Only what each platform needs around it is added.

- brand/kalit-icon.png (1024, transparent corners): the picture's rounded tile with the black
  outside made transparent. Windows icons and the logo inside the app come from it.
- brand/kalit-android-bg.png (1024): the tile's own background, smoothed and extended so that it
  fills the whole square. Android cuts its own shape (circle, squircle) out of it.
- brand/kalit-android-fg.png (1024, transparent): the emblem from the picture, scaled to fit
  Android's safe zone (the middle 61 %), fading out at its edges into the background layer.
- brand/kalit-android.png: the two layers together, for launchers without adaptive icons.
- brand/kalit-android.json: the manifest for `tauri icon` (default image plus the two layers).

Then, in apps/client:
    npx tauri icon ../../brand/kalit-icon.png -o src-tauri/icons            # Windows (+ others)
    npx tauri icon ../../brand/kalit-android.json -o <tmp> && copy <tmp>/android to src-tauri/icons
"""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "design" / "brand" / "flow-reference.webp"
BRAND = ROOT / "brand"
SIZE = 1024

# Measured on the 1254 px reference: the tile spans 17..1229 with a bright rim about 30 px wide;
# the emblem (ribbons, faces, wave) spans x 104..1125, y 185..1065.
EMBLEM_CENTRE = (614.0, 625.0)
EMBLEM_RADII = (532.0, 462.0)       # an ellipse just around the emblem
FEATHER = 48.0                      # the emblem fades out over this many reference pixels
RIM = 48                            # the tile's rim, left out of the background samples
EMBLEM_SHARE = 0.56                  # emblem width / icon width on Android (safe zone is 0.61)


def smoothstep(x: np.ndarray, lo: float, hi: float) -> np.ndarray:
    t = np.clip((x - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def tile_alpha(rgb: np.ndarray) -> np.ndarray:
    """1 inside the rounded tile, 0 in the black outside, a soft step along the edge."""
    level = rgb.max(axis=2).astype(np.float64)
    outside = Image.fromarray(((level < 10) * 255).astype(np.uint8))
    # Only the black that is connected to the corners is outside; dark parts of the art stay.
    mark = outside.copy()
    for corner in ((0, 0), (mark.width - 1, 0), (0, mark.height - 1), (mark.width - 1, mark.height - 1)):
        ImageDraw.floodfill(mark, corner, 128)
    connected = np.asarray(mark) == 128
    edge = smoothstep(level, 4.0, 40.0)
    return np.where(connected, 0.0, np.where(level < 60, np.maximum(edge, 0.0), 1.0)) * (~connected | (level >= 10))


def windows_icon(rgb: np.ndarray) -> Image.Image:
    alpha = tile_alpha(rgb)
    # The edge pixels were blended with black; take the black back out so the rim keeps its colour.
    colour = rgb.astype(np.float64) / np.maximum(alpha[..., None], 1e-3)
    colour = np.clip(colour, 0, 255)
    rgba = np.dstack([colour, alpha * 255]).astype(np.uint8)
    return Image.fromarray(rgba, "RGBA").resize((SIZE, SIZE), Image.LANCZOS)


def ellipse_mask(shape: tuple[int, int], centre, radii, feather: float) -> np.ndarray:
    """1 inside the ellipse shrunk by `feather`, falling smoothly to 0 at its edge."""
    h, w = shape
    y, x = np.mgrid[0:h, 0:w].astype(np.float64)
    # Distance to the ellipse edge, in pixels along the smaller radius (good enough for a fade).
    r = np.hypot((x - centre[0]) / radii[0], (y - centre[1]) / radii[1])
    inside_px = (1.0 - r) * min(radii)
    return smoothstep(inside_px, 0.0, feather)


def push_pull(values: np.ndarray, weights: np.ndarray) -> np.ndarray:
    """Fills the pixels without samples from the ones around them (a pyramid fill), giving a
    smooth field that continues the known colours outwards."""
    levels = [(values * weights[..., None], weights.copy())]
    while min(levels[-1][1].shape) > 1:
        v, w = levels[-1]
        h, wd = (w.shape[0] + 1) // 2 * 2, (w.shape[1] + 1) // 2 * 2
        v = np.pad(v, ((0, h - v.shape[0]), (0, wd - v.shape[1]), (0, 0)))
        w = np.pad(w, ((0, h - w.shape[0]), (0, wd - w.shape[1])))
        v2 = v.reshape(h // 2, 2, wd // 2, 2, 3).sum(axis=(1, 3))
        w2 = w.reshape(h // 2, 2, wd // 2, 2).sum(axis=(1, 3))
        levels.append((v2, w2))
    v, w = levels[-1]
    est = v / np.maximum(w, 1e-9)[..., None]
    for v, w in reversed(levels[:-1]):
        up = np.asarray(Image.fromarray(np.clip(est, 0, 255).astype(np.uint8)).resize((w.shape[1], w.shape[0]), Image.BILINEAR), dtype=np.float64)
        known = v / np.maximum(w, 1e-9)[..., None]
        a = np.clip(w, 0, 1)[..., None]
        est = a * known + (1 - a) * up
    return est


def android_layers(rgb: np.ndarray) -> tuple[Image.Image, Image.Image]:
    h, w = rgb.shape[:2]
    scale = SIZE * EMBLEM_SHARE / (2 * EMBLEM_RADII[0] - 2 * FEATHER)  # canvas px per reference px
    span = SIZE / scale                                                  # reference px across the canvas
    ox, oy = EMBLEM_CENTRE[0] - span / 2, EMBLEM_CENTRE[1] - span / 2    # canvas origin in the reference

    # Background samples: inside the tile, off its rim, outside the emblem.
    inside = tile_alpha(rgb) > 0.99
    inside = np.asarray(Image.fromarray((inside * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(2 * RIM + 1))) > 0
    away = ellipse_mask((h, w), EMBLEM_CENTRE, (EMBLEM_RADII[0] + 30, EMBLEM_RADII[1] + 30), 1.0) < 0.01
    weights = (inside & away).astype(np.float64)

    # The field is solved on a coarse grid covering the whole canvas, then smoothed and enlarged.
    grid = 192
    step = span / grid
    gy, gx = np.mgrid[0:grid, 0:grid]
    sx = np.clip((ox + (gx + 0.5) * step).astype(int), 0, w - 1)
    sy = np.clip((oy + (gy + 0.5) * step).astype(int), 0, h - 1)
    valid = (ox + (gx + 0.5) * step >= 0) & (ox + (gx + 0.5) * step < w) & (oy + (gy + 0.5) * step >= 0) & (oy + (gy + 0.5) * step < h)
    # Average each grid cell over the reference (box filter) so single bright pixels do not leak in.
    blur_w = np.asarray(Image.fromarray((weights * 255).astype(np.uint8)).filter(ImageFilter.BoxBlur(int(step))), dtype=np.float64) / 255
    blur_v = np.dstack([
        np.asarray(Image.fromarray((rgb[..., c] * weights).astype(np.uint8)).filter(ImageFilter.BoxBlur(int(step))), dtype=np.float64)
        for c in range(3)
    ])
    cell_w = np.where(valid, blur_w[sy, sx], 0.0)
    cell_v = blur_v[sy, sx] / np.maximum(blur_w[sy, sx], 1e-9)[..., None]
    field = push_pull(cell_v, (cell_w > 0.6).astype(np.float64))
    bg = Image.fromarray(np.clip(field, 0, 255).astype(np.uint8)).resize((SIZE, SIZE), Image.BICUBIC)
    bg = bg.filter(ImageFilter.GaussianBlur(SIZE / 40))

    # Foreground: the reference under the emblem ellipse, scaled and placed in the middle.
    alpha = ellipse_mask((h, w), EMBLEM_CENTRE, EMBLEM_RADII, FEATHER)
    fg_full = Image.fromarray(np.dstack([rgb, alpha * 255]).astype(np.uint8), "RGBA")
    fg = fg_full.transform((SIZE, SIZE), Image.AFFINE, (1 / scale, 0, ox, 0, 1 / scale, oy), resample=Image.BICUBIC)
    return bg, fg


def main() -> None:
    rgb = np.asarray(Image.open(SOURCE).convert("RGB"))
    BRAND.mkdir(exist_ok=True)
    windows_icon(rgb).save(BRAND / "kalit-icon.png")
    bg, fg = android_layers(rgb)
    bg.save(BRAND / "kalit-android-bg.png")
    fg.save(BRAND / "kalit-android-fg.png")
    flat = bg.convert("RGBA")
    flat.alpha_composite(fg)
    flat.convert("RGB").save(BRAND / "kalit-android.png")
    manifest = {
        "default": "kalit-android.png",
        "android_bg": "kalit-android-bg.png",
        "android_fg": "kalit-android-fg.png",
        "android_fg_scale": 100,
    }
    (BRAND / "kalit-android.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    logo = Image.open(BRAND / "kalit-icon.png").resize((256, 256), Image.LANCZOS)
    logo.save(ROOT / "apps" / "client" / "public" / "brand" / "kalit.png")
    print("wrote brand/kalit-icon.png, kalit-android{,-bg,-fg}.png, kalit-android.json, apps/client/public/brand/kalit.png")


if __name__ == "__main__":
    main()

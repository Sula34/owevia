#!/usr/bin/env python3
"""
Regenerate OWEVIA logo assets from ONE uncropped master source.

REQUIRED SOURCE (not in repo — you must add it):
  assets/images/logo-master-source.png

  Must be a transparent PNG of the OWEVIA mark with the FULL bottom purple
  fold visible (smooth curve, not a flat horizontal cut). Export from Figma/
  Canva/design tool at 1024×1024 or larger with ~20% empty space on all sides.

DO NOT use as source:
  - logo-source.png (500×500, bottom already cropped)
  - logo-on-bg.png, logo-solid.png, logo-cutout.png (derivatives of cropped export)
  - Any screenshot or Photos "Crop" preview

Original upload (deleted from disk):
  IMG_6155.png — user-provided logo from Aug 27 2026, before pipeline processing.

Outputs (when source validates):
  logo-mark-padded.png  ← rendered by LogoMark.tsx (all in-app JS logos)
  splash-icon.png, icon.png, android-icon-foreground.png, favicon.png, logo-plate-*.png
"""

from __future__ import annotations

import sys
from collections import deque
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets" / "images"
SOURCE = ASSETS / "logo-master-source.png"
CANVAS = 1024
PADDING_RATIO = 0.20  # 20% inset on every side

# Known-bad sources — bottom fold was already cropped during export
BLOCKED_SOURCES = {
    "logo-source.png",
    "logo-on-bg.png",
    "logo-solid.png",
    "logo-cutout.png",
    "logo-app.png",
    "logo-mark.png",
    "logo.png",
    "logo-mark-padded.png",
    "splash-icon.png",
}

PLATE_BACKGROUNDS = {
    "logo-plate-white.png": (255, 255, 255),
    "logo-plate-dark.png": (18, 26, 42),
    "logo-plate-light.png": (243, 246, 251),
    "logo-plate-login.png": (238, 244, 255),
}


def sat(r: int, g: int, b: int) -> int:
    return max(r, g, b) - min(r, g, b)


def has_flat_bottom_cut(image: Image.Image) -> tuple[bool, str]:
    """Detect razor-blade slice only when content also touches the canvas bottom."""
    pixels = image.load()
    width, height = image.size
    alpha = image.split()[3]
    bbox = alpha.getbbox()
    if not bbox:
        return True, "fully transparent"
    left, top, right, bottom = bbox
    bottom_margin = height - bottom
    if bottom_margin >= height * 0.05:
        return False, "content has bottom padding — not a crop artifact"
    content_h = bottom - top
    scan_from = max(top, bottom - max(12, int(content_h * 0.08)))
    for y in range(bottom, scan_from, -1):
        colored = [
            x
            for x in range(left, right + 1)
            if pixels[x, y][3] > 40 and sat(*pixels[x, y][:3]) >= 12
        ]
        if len(colored) < 20:
            continue
        span = max(colored) - min(colored)
        if span > (right - left) * 0.35:
            return True, f"flat bottom cut at y={y} (span {span}px, margin {bottom_margin}px)"
    return False, "no flat bottom cut detected"


def validate_padded(image: Image.Image) -> tuple[bool, str]:
    """Validate final padded output used in the app."""
    width, height = image.size
    alpha = image.split()[3]
    bbox = alpha.getbbox()
    if not bbox:
        return False, "fully transparent"
    left, top, right, bottom = bbox
    margins = (left, width - right, top, height - bottom)
    min_margin = min(margins)
    if min_margin < width * 0.15:
        return False, f"min padding {min_margin}px ({min_margin/width:.1%}) — need ≥15%"
    flat, flat_msg = has_flat_bottom_cut(image)
    if flat:
        return False, flat_msg
    return True, f"ok: min padding {min_margin}px ({min_margin/width:.1%})"


def crop_to_content(image: Image.Image) -> Image.Image:
    alpha = image.split()[3]
    bbox = alpha.getbbox()
    if not bbox:
        raise RuntimeError("No opaque pixels in master source")
    return image.crop(bbox)


def fit_padded(content: Image.Image, size: int, padding_ratio: float) -> Image.Image:
    inner = int(round(size * (1 - 2 * padding_ratio)))
    scale = min(inner / content.width, inner / content.height)
    scaled_w = max(1, int(round(content.width * scale)))
    scaled_h = max(1, int(round(content.height * scale)))
    scaled = content.resize((scaled_w, scaled_h), Image.Resampling.LANCZOS)

    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    left = (size - scaled_w) // 2
    top = (size - scaled_h) // 2
    canvas.paste(scaled, (left, top), scaled)
    return canvas


def composite_on_background(mark: Image.Image, rgb: tuple[int, int, int]) -> Image.Image:
    background = Image.new("RGBA", mark.size, (*rgb, 255))
    background.alpha_composite(mark)
    return background.convert("RGB")


def write_png(image: Image.Image, path: Path) -> None:
    image.save(path, format="PNG", optimize=True)
    print(f"wrote {path.relative_to(ROOT)}")


def main() -> None:
    if not SOURCE.exists():
        print("ERROR: Missing required uncropped master source.", file=sys.stderr)
        print(f"  Add file: {SOURCE.relative_to(ROOT)}", file=sys.stderr)
        print("  See script header for requirements.", file=sys.stderr)
        sys.exit(1)

    if SOURCE.name in BLOCKED_SOURCES:
        print(f"ERROR: {SOURCE.name} is a known cropped derivative.", file=sys.stderr)
        sys.exit(1)

    master = Image.open(SOURCE).convert("RGBA")
    content = crop_to_content(master)
    mark = fit_padded(content, CANVAS, PADDING_RATIO)

    for name, image in {
        "logo-mark-padded.png": mark,
        "splash-icon.png": mark,
        "android-icon-foreground.png": mark,
    }.items():
        write_png(image, ASSETS / name)

    write_png(composite_on_background(mark, (255, 255, 255)), ASSETS / "icon.png")
    for name, rgb in PLATE_BACKGROUNDS.items():
        write_png(composite_on_background(mark, rgb), ASSETS / name)
    write_png(mark.resize((192, 192), Image.Resampling.LANCZOS), ASSETS / "favicon.png")

    ok2, message2 = validate_padded(mark)
    print(f"output validate: {message2}")
    if not ok2:
        print("ERROR: Generated mark still fails validation.", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()

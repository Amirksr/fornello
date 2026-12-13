#!/usr/bin/env python3
"""
Cuts every dish out of its photo for the menu hover preview (the dish floats and turns without its background).

  pip install rembg onnxruntime pillow numpy opencv-python-headless
  python scripts/make-cutouts.py                 # all dishes: public/menu/<id>.<ext> -> public/menu/cutout/<id>.webp
  python scripts/make-cutouts.py tiramisu doogh  # only these

The background is removed with rembg (isnet-general-use; the model, about 180 MB, is downloaded on the first run) and then
cleaned up: faint leftovers are dropped, small pieces are kept (arancini, bruschetta), the dark fringe of the old background is
trimmed, and the pizzas, which are photographed at a slight angle, are straightened into a circle so they can turn like a
turntable. Output: WebP with alpha, at most 640 px on the long side. Look at the results on a dark AND a light background.
"""
import argparse
import os
import sys

import cv2
import numpy as np
from PIL import Image
from rembg import new_session, remove

PIZZAS = {"margherita", "marinara", "diavola", "quattro-formaggi", "capricciosa", "fornello"}
GLASSES = {"lemonade", "doogh", "sparkling-water"}  # transparent: no edge trimming
# Dishes photographed from the side only bob (a turning side view would show the picture upside down), so they keep their own
# proportions and are not centred on a square canvas: the glasses, the tiramisu, the panna cotta and the espresso cup.
UPRIGHT = GLASSES | {"tiramisu", "panna-cotta", "espresso"}
# The other flat dishes turn on a turntable, so they are put on a square canvas, centred. The photos are taken at an angle, which
# squashes the dish vertically; these factors stretch it back (the dishes that are not round get a smaller one).
TURNTABLE = {"bruschetta": 1.3, "arancini": 1.15, "caprese": 1.3, "garlic-bread": 1.3, "nutella-calzone": 1.4}
ALPHA_FLOOR = {"tiramisu": 150, "panna-cotta": 60, "nutella-calzone": 60}  # default 25; higher drops ghost shadows of plates
GRAY_CLEAN = {"tiramisu": 0.24, "bruschetta": 0.13}  # also drop dark grey pixels below this saturation (left-overs of the plate)
OPEN = {"tiramisu": 9, "bruschetta": 9}  # drop structures thinner than this many pixels (hairs of the plate rim)
SIZE = 640
EXTENSIONS = (".webp", ".jpg", ".jpeg", ".png")


def keep_pieces(alpha, ratio=0.03):
    """Keeps the main piece and every piece at least `ratio` of its size, drops specks."""
    count, labels, stats, _ = cv2.connectedComponentsWithStats((alpha > 128).astype(np.uint8))
    areas = stats[1:, cv2.CC_STAT_AREA]
    keep = [i + 1 for i, area in enumerate(areas) if area >= ratio * areas.max()]
    mask = cv2.dilate(np.isin(labels, keep).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    return (alpha * mask).astype(np.uint8)


def remove_gray(rgb, alpha, saturation):
    top = rgb.max(2).astype(int)
    low = rgb.min(2).astype(int)
    grey = ((top - low) / (top + 1) < saturation) & (top < 165)
    alpha = alpha.copy()
    alpha[grey] = 0
    return cv2.GaussianBlur(keep_pieces(alpha), (0, 0), 0.8)


def crop(rgb, alpha, pad=0.03):
    ys, xs = np.where(alpha > 20)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    margin = int(max(x1 - x0, y1 - y0) * pad)
    x0, y0 = max(0, x0 - margin), max(0, y0 - margin)
    rgb, alpha = rgb[y0 : y1 + margin, x0 : x1 + margin], alpha[y0 : y1 + margin, x0 : x1 + margin]
    scale = SIZE / max(alpha.shape)
    size = (max(1, round(alpha.shape[1] * scale)), max(1, round(alpha.shape[0] * scale)))
    image = Image.fromarray(np.dstack([rgb, alpha]), "RGBA").resize(size, Image.LANCZOS)
    return image


def to_circle(rgb, alpha):
    """A pizza photographed at an angle is an ellipse: stretch it back to a circle centred on a square canvas."""
    contours, _ = cv2.findContours((alpha > 128).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    (cx, cy), (d1, d2), angle = cv2.fitEllipse(max(contours, key=cv2.contourArea))
    radius = SIZE * 0.47
    rotate = np.vstack([cv2.getRotationMatrix2D((cx, cy), angle, 1.0), [0, 0, 1]])
    scale = np.array([[2 * radius / d1, 0, 0], [0, 2 * radius / d2, 0], [0, 0, 1]], dtype=np.float64)
    move = np.array([[1, 0, SIZE / 2 - cx * 2 * radius / d1], [0, 1, SIZE / 2 - cy * 2 * radius / d2], [0, 0, 1]], dtype=np.float64)
    matrix = (move @ scale @ rotate)[:2]
    warped = [cv2.warpAffine(layer, matrix, (SIZE, SIZE), flags=cv2.INTER_CUBIC) for layer in (rgb, alpha)]
    return Image.fromarray(np.dstack(warped), "RGBA"), max(d1, d2) / min(d1, d2)


def to_turntable(rgb, alpha, stretch):
    """Undoes the camera's foreshortening, centres the dish and scales it so that it stays inside a circle while it turns."""
    ys, xs = np.where(alpha > 20)
    rgb, alpha = rgb[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1], alpha[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]
    height, width = alpha.shape
    size = (width, round(height * stretch))
    rgb, alpha = cv2.resize(rgb, size, interpolation=cv2.INTER_CUBIC), cv2.resize(alpha, size, interpolation=cv2.INTER_CUBIC)
    cy, cx = (size[1] - 1) / 2, (size[0] - 1) / 2
    py, px = np.nonzero(alpha > 20)
    scale = SIZE * 0.47 / np.sqrt(((py - cy) ** 2 + (px - cx) ** 2).max())
    matrix = np.array([[scale, 0, SIZE / 2 - cx * scale], [0, scale, SIZE / 2 - cy * scale]], dtype=np.float64)
    warped = [cv2.warpAffine(layer, matrix, (SIZE, SIZE), flags=cv2.INTER_CUBIC) for layer in (rgb, alpha)]
    return Image.fromarray(np.dstack(warped), "RGBA")


def main():
    parser = argparse.ArgumentParser(description="Cut dishes out of their photos.")
    parser.add_argument("ids", nargs="*", help="dish ids (default: every photo in --src)")
    parser.add_argument("--src", default="public/menu")
    parser.add_argument("--out", default="public/menu/cutout")
    args = parser.parse_args()

    files = {}
    for name in sorted(os.listdir(args.src)):
        stem, ext = os.path.splitext(name)
        if ext.lower() in EXTENSIONS and (not args.ids or stem in args.ids):
            files.setdefault(stem, os.path.join(args.src, name))
    if not files:
        sys.exit("no photos found")
    os.makedirs(args.out, exist_ok=True)
    session = new_session("isnet-general-use")

    for dish, path in files.items():
        cut = np.array(remove(Image.open(path).convert("RGB"), session=session))
        rgb, alpha = cut[..., :3], cut[..., 3]
        alpha = keep_pieces(np.where(alpha < ALPHA_FLOOR.get(dish, 25), 0, alpha).astype(np.uint8))
        if dish not in GLASSES:  # trim the dark fringe left by the old background
            alpha = cv2.GaussianBlur(cv2.erode(alpha, np.ones((3, 3), np.uint8)), (0, 0), 0.9)
        if dish in GRAY_CLEAN:
            alpha = remove_gray(rgb, alpha, GRAY_CLEAN[dish])
        if dish in OPEN:
            alpha = keep_pieces(cv2.morphologyEx(alpha, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (OPEN[dish],) * 2)))
        note = ""
        if dish in PIZZAS:
            image, ratio = to_circle(rgb, alpha)
            note = f" (was an ellipse, ratio {ratio:.2f})"
        elif dish in TURNTABLE:
            image = to_turntable(rgb, alpha, TURNTABLE[dish])
            note = f" (turntable, stretched x{TURNTABLE[dish]})"
        else:
            image = crop(rgb, alpha)
        target = os.path.join(args.out, f"{dish}.webp")
        image.save(target, "WEBP", quality=86, method=6)
        print(f"{dish:18}{image.size[0]}x{image.size[1]:<5}{os.path.getsize(target) // 1024:4d} KB{note}")


if __name__ == "__main__":
    main()

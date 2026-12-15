#!/usr/bin/env python3
"""
Cuts every dish out of its photo for the menu hover preview (the dish floats above the menu without its background).

  pip install rembg onnxruntime pillow numpy opencv-python-headless
  python scripts/make-cutouts.py                 # all dishes: public/menu/<id>.<ext> -> public/menu/cutout/<id>.webp
  python scripts/make-cutouts.py tiramisu doogh  # only these

The background is removed with rembg (isnet-general-use; the model, about 180 MB, is downloaded on the first run) and then cleaned
up: faint leftovers are dropped, small pieces are kept (arancini), and the dark fringe of the old background is trimmed.
rembg treats a plate or a board as background, so for the dishes that stand on one (BASES) the plate is added back: a dark plate is an
ellipse, found with GrabCut in a narrow band round a rough guess and then smoothed into a true ellipse; the wooden board is found by
its colour (convex hull). The pizzas are the only dishes that turn, so they alone are straightened from an ellipse into a circle on a
square canvas; every other dish keeps its own proportions. Output: WebP with alpha, at most 640 px on the long side. Look at the
results on a dark AND a light background.
"""
import argparse
import os
import sys

import cv2
import numpy as np
from PIL import Image
from rembg import new_session, remove

PIZZAS = {"margherita", "marinara", "diavola", "quattro-formaggi", "capricciosa", "fornello"}  # they turn: made into circles
GLASSES = {"lemonade", "doogh", "sparkling-water"}  # transparent: no edge trimming
ALPHA_FLOOR = {"panna-cotta": 60, "nutella-calzone": 60}  # default 25; higher drops ghost shadows of plates
# Dishes on a plate or board that rembg drops. A plate: a rough ellipse (centre x, centre y, half width, half height, angle) as
# fractions of the photo; the board is found by its colour.
BASES = {
    "arancini": ("plate", (0.491, 0.5275, 0.4425, 0.3125, -3.0)),
    "bruschetta": ("plate", (0.4825, 0.511, 0.4075, 0.3025, -4.5)),
    "tiramisu": ("plate", (0.499, 0.586, 0.392, 0.200, 0.0)),
    "garlic-bread": ("board", None),
}
SIZE = 640
EXTENSIONS = (".webp", ".jpg", ".jpeg", ".png")


def keep_pieces(alpha, ratio=0.03):
    """Keeps the main piece and every piece at least `ratio` of its size, drops specks."""
    count, labels, stats, _ = cv2.connectedComponentsWithStats((alpha > 128).astype(np.uint8))
    areas = stats[1:, cv2.CC_STAT_AREA]
    keep = [i + 1 for i, area in enumerate(areas) if area >= ratio * areas.max()]
    mask = cv2.dilate(np.isin(labels, keep).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    return (alpha * mask).astype(np.uint8)


def disk(shape, ellipse, scale):
    height, width = shape
    mask = np.zeros(shape, np.uint8)
    cx, cy, ax, ay, angle = ellipse
    cv2.ellipse(mask, (int(cx * width), int(cy * height)), (int(ax * width * scale), int(ay * height * scale)), angle, 0, 360, 1, -1)
    return mask


def plate_mask(rgb, guess):
    """GrabCut in a band round the guessed ellipse, then the best ellipse through the result (a plate is an ellipse)."""
    shape = rgb.shape[:2]
    mask = np.full(shape, cv2.GC_BGD, np.uint8)
    mask[disk(shape, guess, 1.10) > 0] = cv2.GC_PR_BGD
    mask[disk(shape, guess, 1.0) > 0] = cv2.GC_PR_FGD
    mask[disk(shape, guess, 0.88) > 0] = cv2.GC_FGD
    cv2.grabCut(cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR), mask, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK)
    found = ((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD)).astype(np.uint8)
    found = (found & disk(shape, guess, 1.05)) | disk(shape, guess, 0.95)
    found = cv2.morphologyEx(found, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    contours, _ = cv2.findContours(found, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    (cx, cy), (d1, d2), angle = cv2.fitEllipse(max(contours, key=cv2.contourArea))
    smooth = np.zeros(shape, np.uint8)
    cv2.ellipse(smooth, (int(cx), int(cy)), (int(d1 / 2 * 1.012), int(d2 / 2 * 1.012)), angle, 0, 360, 1, -1)
    return smooth


def board_mask(rgb, food):
    """The wooden board: brown pixels joined to the food, then their convex hull (a board is convex)."""
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
    brown = ((hsv[..., 0] >= 4) & (hsv[..., 0] <= 26) & (hsv[..., 1] > 60) & (hsv[..., 2] > 35)).astype(np.uint8)
    brown = cv2.morphologyEx(brown, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
    count, labels, stats, _ = cv2.connectedComponentsWithStats(((brown > 0) | (food > 128)).astype(np.uint8))
    main = (labels == 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))).astype(np.uint8)
    hull = np.zeros_like(main)
    cv2.fillConvexPoly(hull, cv2.convexHull(cv2.findNonZero(main)), 1)
    return hull


def crop(rgb, alpha, pad=0.03):
    ys, xs = np.where(alpha > 20)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    margin = int(max(x1 - x0, y1 - y0) * pad)
    x0, y0 = max(0, x0 - margin), max(0, y0 - margin)
    rgb, alpha = rgb[y0 : y1 + margin, x0 : x1 + margin], alpha[y0 : y1 + margin, x0 : x1 + margin]
    scale = SIZE / max(alpha.shape)
    size = (max(1, round(alpha.shape[1] * scale)), max(1, round(alpha.shape[0] * scale)))
    return Image.fromarray(np.dstack([rgb, alpha]), "RGBA").resize(size, Image.LANCZOS)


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
        note = ""
        if dish in BASES:  # put the plate or board back (rembg treats it as background)
            kind, guess = BASES[dish]
            photo = np.array(Image.open(path).convert("RGB"))
            base = plate_mask(photo, guess) if kind == "plate" else board_mask(photo, alpha)
            rgb = photo
            alpha = np.maximum(alpha, base * 255).astype(np.uint8)
            note = f" (with its {kind})"
        if dish not in GLASSES:  # trim the dark fringe left by the old background
            alpha = cv2.GaussianBlur(cv2.erode(alpha, np.ones((3, 3), np.uint8)), (0, 0), 0.9)
        if dish in PIZZAS:
            image, ratio = to_circle(rgb, alpha)
            note = f" (turns: was an ellipse, ratio {ratio:.2f})"
        else:
            image = crop(rgb, alpha)
        target = os.path.join(args.out, f"{dish}.webp")
        image.save(target, "WEBP", quality=86, method=6)
        print(f"{dish:18}{image.size[0]}x{image.size[1]:<5}{os.path.getsize(target) // 1024:4d} KB{note}")


if __name__ == "__main__":
    main()

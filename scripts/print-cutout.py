#!/usr/bin/env python3
"""Print a soft, photographic cut-out through a 45-degree newspaper dot screen
in the two inks of the site.

    python3 scripts/print-cutout.py in.webp out.webp --cell 10 --white .92 --gamma 1

Always start from the plain picture: a printed one cannot be printed again.
Used for the large files of ai-audio-research (10 .92 1.05), amorak (10 .85 .8),
pausedeserve (10 .95 1), shadowframes (10 .8 1, the paper frame then cleaned by
hand), sounddesign (9 .92 .85), ray and
hushabye-2. Drawn objects stay plain, and so do the small -s files, where the
dots would turn into noise. Needs Pillow and NumPy; not part of the build."""
import argparse

import numpy as np
from PIL import Image, ImageFilter

INK = np.array([22, 17, 19.0])
PAPER = np.array([248, 246, 240.0])
FINE = 3  # the dots are drawn three times as large and then averaged


def screen(shape, cell):
    """Thresholds from 0 to 1, spread evenly, highest in the middle of a dot."""
    y, x = np.mgrid[0:shape[0], 0:shape[1]].astype(float)
    turn = np.pi * 2 / cell / np.sqrt(2)
    height = np.cos((x + y) * turn) + np.cos((x - y) * turn)
    ranks = np.sort(height[: int(cell * 6), : int(cell * 6)].ravel())
    return np.searchsorted(ranks, height) / len(ranks)


def main():
    parser = argparse.ArgumentParser(description="Print a cut-out through a newspaper dot screen.")
    parser.add_argument("source")
    parser.add_argument("target")
    parser.add_argument("--cell", type=float, default=10, help="distance between dots in pixels")
    parser.add_argument("--white", type=float, default=0.92, help="grey that already prints as bare paper, 0 to 1")
    parser.add_argument("--gamma", type=float, default=1, help="below 1 prints lighter, above 1 darker")
    parser.add_argument("--quality", type=int, default=60)
    options = parser.parse_args()

    image = Image.open(options.source).convert("RGBA")
    alpha = np.asarray(image.getchannel("A")).astype(float)
    grey = np.asarray(image.convert("RGB")).astype(float).mean(2)
    light = np.clip((grey - INK.mean()) / (PAPER.mean() - INK.mean()), 0, 1)

    soft = Image.fromarray((light * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(options.cell * 0.18))
    sharp = soft.filter(ImageFilter.UnsharpMask(options.cell * 1.2, 90, 2))
    large = sharp.resize((image.width * FINE, image.height * FINE), Image.BICUBIC)
    tone = np.clip(np.asarray(large).astype(float) / 255 / options.white, 0, 1) ** options.gamma
    dots = (tone > screen(tone.shape, options.cell * FINE) * 0.985 + 0.0075).astype(float)
    dots[tone >= 0.985] = 1
    printed = dots.reshape(image.height, FINE, image.width, FINE).mean((1, 3))
    edge = light > 0.965  # the pale edge left by the scissors stays clean
    printed[edge] = np.maximum(printed[edge], light[edge])

    colours = INK + (PAPER - INK) * printed[..., None]
    result = np.dstack([colours, alpha]).round().astype("uint8")
    Image.fromarray(result, "RGBA").save(options.target, quality=options.quality, method=6, alpha_quality=90)


if __name__ == "__main__":
    main()

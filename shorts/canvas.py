"""Smooth drawing on top of Pillow.

Pillow gives letters smooth edges, but shapes get hard, jagged ones. So each
shape is painted 4 times bigger on a small mask, shrunk, and laid on the picture.
"""

from functools import lru_cache
from math import ceil, cos, floor, pi, sin
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

import style

SMOOTH = 4
FONTS = Path(__file__).resolve().parent.parent / "fonts"


@lru_cache(maxsize=None)
def font(name, size):
    # The basic layout keeps != and >= as they are typed. The other layout joins
    # them into one sign, which is confusing for beginners.
    return ImageFont.truetype(str(FONTS / name), size, layout_engine=ImageFont.Layout.BASIC)


def drawable(text, name):
    # JetBrains Mono has no U+02BB, the sign in the Uzbek letters oʻ and gʻ.
    # U+2018 looks the same and is in the font.
    return text.replace("\u02bb", "\u2018") if name.startswith("JetBrains") else text


def text_width(text, name, size):
    return font(name, size).getlength(drawable(text, name))


def cap_height(name, size):
    """Height of a number or a capital letter, used to centre text."""
    return -font(name, size).getbbox("0", anchor="ls")[1]


def fit_size(lines, name, biggest, width, smallest=24):
    """The biggest text size at which every line fits in the width."""
    size = biggest
    while size > smallest and max(text_width(line, name, size) for line in lines) > width:
        size -= 1
    return size


def mix(first, second, amount):
    """A colour between two colours: 0 gives the first, 1 gives the second."""
    a, b = ([int(colour[i : i + 2], 16) for i in (1, 3, 5)] for colour in (first, second))
    return "#%02X%02X%02X" % tuple(round(x + (y - x) * amount) for x, y in zip(a, b))


class Canvas:
    def __init__(self, width=style.WIDTH, height=style.HEIGHT, colour=style.BACKGROUND):
        self.image = Image.new("RGB", (width, height), colour)
        self.letters = ImageDraw.Draw(self.image)
        self.texts = []  # (text, left, top, right, bottom) of all text, to check later

    def _lay(self, left, top, right, bottom, fill, paint):
        """`fill` is a colour, or a Canvas to show through the shape."""
        x, y = floor(left) - 1, floor(top) - 1
        width, height = ceil(right) + 1 - x, ceil(bottom) + 1 - y
        mask = Image.new("L", (width * SMOOTH, height * SMOOTH))
        paint(ImageDraw.Draw(mask), lambda px, py: ((px - x) * SMOOTH, (py - y) * SMOOTH))
        mask = mask.reduce(SMOOTH)
        area = (x, y, x + width, y + height)
        self.image.paste(fill.image.crop(area) if isinstance(fill, Canvas) else fill, area, mask)

    def box(self, left, top, right, bottom, radius, fill, border=0):
        """A box with round corners. With a border, only the edge is drawn."""
        def paint(mask, at):
            x1, y1 = at(right, bottom)
            mask.rounded_rectangle(
                (*at(left, top), x1 - 1, y1 - 1), radius * SMOOTH,
                None if border else 255, 255 if border else None, round(border * SMOOTH),
            )
        self._lay(left, top, right, bottom, fill, paint)

    def polygons(self, shapes, fill):
        points = [p for shape in shapes for p in shape]
        xs, ys = zip(*points)
        def paint(mask, at):
            for shape in shapes:
                mask.polygon([at(*p) for p in shape], 255)
        self._lay(min(xs), min(ys), max(xs), max(ys), fill, paint)

    def oval(self, x, y, rx, ry, fill, turn=0, egg=0):
        """`turn` is in radians. `egg` makes the left end thinner."""
        points = []
        for i in range(90):
            a = 2 * pi * i / 90
            px, py = rx * cos(a), ry * sin(a) * (1 + egg * cos(a))
            points.append((x + px * cos(turn) - py * sin(turn), y + px * sin(turn) + py * cos(turn)))
        self.polygons([points], fill)

    def text(self, x, y, text, name, size, fill):
        """Text that starts at x. The letters stand on the line y."""
        text, face = drawable(text, name), font(name, size)
        self.letters.text((x, y), text, fill, face, anchor="ls")
        left, top, right, bottom = face.getbbox(text, anchor="ls")
        self.texts.append((text, x + left, y + top, x + right, y + bottom))

    def middle_text(self, x, y, text, name, size, fill):
        """Text with its centre at x, y."""
        self.text(
            x - text_width(text, name, size) / 2, y + cap_height(name, size) / 2,
            text, name, size, fill,
        )

"""Smooth drawing on top of Pillow.

Pillow gives letters smooth edges, but shapes get hard, jagged ones. So each
shape is painted 4 times bigger on a small mask, shrunk, and laid on the picture.
"""

from functools import lru_cache
from math import ceil, cos, floor, pi, sin
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

import style
from shorts.lesson import LessonError

SMOOTH = 4
CIRCLE = [(cos(pi * i / 30), sin(pi * i / 30)) for i in range(60)]
FONTS = Path(__file__).resolve().parent.parent / "fonts"

# Text stays between these lines.
LEFT = style.SAFE_LEFT
RIGHT = style.WIDTH - style.SAFE_RIGHT
TOP = style.SAFE_TOP
BOTTOM = style.HEIGHT - style.SAFE_BOTTOM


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


def ink_width(text, name, size):
    """Like text_width, but without the empty space after the last letter."""
    box = font(name, size).getmask(drawable(text, name)).getbbox()
    return box[2] if box else 0


def cap_height(name, size):
    """Height of a number or a capital letter, used to centre text."""
    return -font(name, size).getbbox("0", anchor="ls")[1]


def fit_size(lines, name, biggest, width):
    """The biggest text size at which every line fits in the width."""
    size = round(biggest)
    while max(text_width(line, name, size) for line in lines) > width:
        size -= 1
        if size < style.SMALLEST_SIZE:
            raise LessonError(f"This is too long for the picture, make it shorter: {max(lines, key=len)}")
    return size


def two_lines(text):
    """Splits a text into two lines of about the same length."""
    words = text.split()
    ways = [(" ".join(words[:i]), " ".join(words[i:])) for i in range(1, len(words))]
    return min(ways, key=lambda way: max(map(len, way)), default=[text])


def mix(first, second, amount):
    """A colour between two colours: 0 gives the first, 1 gives the second."""
    a, b = ([int(colour[i : i + 2], 16) for i in (1, 3, 5)] for colour in (first, second))
    return "#%02X%02X%02X" % tuple(round(x + (y - x) * amount) for x, y in zip(a, b))


@lru_cache(maxsize=512)
def box_mask(size, place, radius, border):
    mask = Image.new("L", size)
    ImageDraw.Draw(mask).rounded_rectangle(
        place, radius, None if border else 255, 255 if border else None, border
    )
    return mask.reduce(SMOOTH)


class Canvas:
    def __init__(self, width=style.WIDTH, height=style.HEIGHT, colour=style.BACKGROUND):
        self.image = Image.new("RGB", (width, height), colour)
        self.letters = ImageDraw.Draw(self.image)
        self.texts = []  # (text, left, top, right, bottom) of all text, to check later

    def copy(self):
        new = Canvas.__new__(Canvas)
        new.image, new.texts = self.image.copy(), self.texts[:]
        new.letters = ImageDraw.Draw(new.image)
        return new

    def _lay(self, left, top, right, bottom, fill, paint):
        """Paints a big mask, shrinks it, and lays the fill on the picture through it.

        `fill` is a colour, or a Canvas that is seen through the shape.
        """
        x, y = floor(left) - 1, floor(top) - 1
        width, height = ceil(right) + 1 - x, ceil(bottom) + 1 - y
        mask = paint((width * SMOOTH, height * SMOOTH), x, y)
        area = (x, y, x + width, y + height)
        self.image.paste(fill.image.crop(area) if isinstance(fill, Canvas) else fill, area, mask)

    def box(self, left, top, right, bottom, radius, fill, border=0):
        """A box with round corners. With a border, only the edge is drawn."""
        def paint(size, x, y):
            place = (left - x, top - y, right - x, bottom - y)
            x0, y0, x1, y1 = (round(p * SMOOTH) for p in place)
            return box_mask(
                size, (x0, y0, x1 - 1, y1 - 1), round(radius * SMOOTH), round(border * SMOOTH)
            )
        self._lay(left, top, right, bottom, fill, paint)

    def ring(self, x, y, radius, thick, fill, amount=1):
        """A ring that starts at the top. An amount of 0.5 is half a ring."""
        def paint(size, x0, y0):
            mask = Image.new("L", size)
            place = [(x - radius - x0), (y - radius - y0), (x + radius - x0), (y + radius - y0)]
            ImageDraw.Draw(mask).arc(
                [p * SMOOTH for p in place], -90, 360 * amount - 90, 255, round(thick * SMOOTH)
            )
            return mask.reduce(SMOOTH)
        self._lay(x - radius, y - radius, x + radius, y + radius, fill, paint)

    def polygons(self, shapes, fill):
        """Shapes with corners at (x, y). They become one shape if they touch."""
        xs, ys = zip(*(point for shape in shapes for point in shape))
        def paint(size, x0, y0):
            mask = Image.new("L", size)
            draw = ImageDraw.Draw(mask)
            for shape in shapes:
                draw.polygon([((x - x0) * SMOOTH, (y - y0) * SMOOTH) for x, y in shape], 255)
            return mask.reduce(SMOOTH)
        self._lay(min(xs), min(ys), max(xs), max(ys), fill, paint)

    def oval(self, x, y, rx, ry, fill, turn=0, egg=0):
        """`turn` is in radians. `egg` makes the left end thinner."""
        c, s, points = cos(turn), sin(turn), []
        for a, b in CIRCLE:
            px, py = rx * a, ry * b * (1 + egg * a)
            points.append((x + px * c - py * s, y + px * s + py * c))
        self.polygons([points], fill)

    def text(self, x, y, text, name, size, fill):
        """Text that starts at x. The letters stand on the line y."""
        text, face = drawable(text, name), font(name, size)
        self.letters.text((x, y), text, fill, face, anchor="ls")
        left, top, right, bottom = face.getbbox(text, anchor="ls")
        self.texts.append((text, x + left, y + top, x + right, y + bottom))

    def middle_text(self, x, y, text, name, size, fill):
        """Text with its centre at x, y."""
        size = max(1, round(size))
        self.text(
            x - text_width(text, name, size) / 2, y + cap_height(name, size) / 2,
            text, name, size, fill,
        )

"""What the pictures are made of: boxes, small tags, and texts that change."""

import json

import style
from shorts.canvas import cap_height, mix, text_width
from shorts.timing import part, pop

LABEL = 58    # height of the name above the boxes
NUMBERS = 64  # height of the index numbers under them
LIT = "\x1f"  # text between two of these signs is yellow


def as_typed(value):
    """Text gets double quotes, as people type it in code."""
    return json.dumps(value, ensure_ascii=False) if isinstance(value, str) else repr(value)


def lit(text):
    return f"{LIT}{text}{LIT}"


def plain(text):
    return text.replace(LIT, "")


def box_width(texts, usual, most, size=style.LONG_VALUE):
    """The width of a box. A long text makes it wider than usual, if there is space."""
    sizes = [text_width(plain(text), style.FONT_VALUE, size) for text in texts]
    return min(max(usual, max(sizes, default=0) + 40), most)


def most_grow(width):
    """A new box gets a bit too big for a moment. A wide box has less space for that."""
    return 1 + 24 / width


class Picture:
    """One kind of picture. This one is empty, for lessons that need no picture.

    `started` has the steps that have started, each with the seconds since then.
    From that a picture draws itself, so any moment of the video can be drawn alone.
    """

    SHOWS = ()  # the words after "show:" that it understands

    def __init__(self, lesson):
        self.lesson = lesson
        self.height = LABEL + style.LIST_BOX_HEIGHT + NUMBERS if self.SHOWS else 0

    def busy(self, step):
        """How many seconds the animation of a step needs."""
        return 0.6

    def lines(self, step):
        """The lines that run in a step, as (seconds after its start, line)."""
        return [(0, step.line)]

    def glow(self, started):
        """Parts of the output that light up, as (row, first letter, end, how much)."""
        return ()

    def draw(self, canvas, top, zoom, started):
        pass


class Cells:
    """The texts that the boxes have shown, and how many seconds ago they came."""

    def __init__(self):
        self.past = {}  # place: [(seconds ago, text), ...]; the text None means no box

    def text(self, place):
        past = self.past.get(place)
        return past[-1][1] if past else None

    def put(self, place, ago, text):
        """A box gets a new text. If `ago` is below 0, this has not happened yet."""
        if ago >= 0 and self.text(place) != text:
            self.past.setdefault(place, []).append((ago, text))

    def show(self, ago, texts, beat):
        """Puts all texts at once. New boxes come one by one, `beat` seconds apart."""
        new = 0
        for place, text in texts.items():
            is_new = self.text(place) is None
            self.put(place, ago - beat * new * is_new, text)
            new += is_new
        for place in self.past:
            if place not in texts:
                self.put(place, ago, None)

    def hide(self, ago, texts):
        """Boxes with another value now get a question mark, so the guess stays a guess."""
        for place in self.past:
            if self.text(place) not in (None, texts.get(place)):
                self.put(place, ago, lit("?"))

    def look(self, place):
        """(text, size of the text, size of the box). The size 1 is the full size."""
        past = self.past.get(place)
        if not past:
            return "", 0, 0
        ago, text = past[-1]
        before = past[-2][1] if len(past) > 1 else None
        if text is None:
            return before, 1, 1 - part(ago, 0, 0.2)
        if before is None:
            return text, 1, pop(part(ago, 0, 0.35))
        if ago < 0.1:
            return before, 1 - ago / 0.1, 1
        return text, pop(part(ago, 0.1, 0.25)), 1


def label(canvas, x, top, zoom, text, light):
    """The name of a list, a variable or a dictionary, above its boxes."""
    if light:
        ink = mix(style.BACKGROUND, style.QUIET, light)
        canvas.text(x, top + 26 * zoom, text, style.FONT_CODE, round(style.LABEL_SIZE * zoom), ink)


def pill(canvas, x, y, width, height, colour, grow=1, border=0):
    if grow > 0.2:
        w, h = width / 2 * grow, height / 2 * grow
        canvas.box(x - w, y - h, x + w, y + h, h, colour, border)


def value_text(canvas, x, y, text, size, ink):
    """A value with its centre at x, y."""
    size, name = round(size), style.FONT_VALUE
    if size < 2:
        return
    x -= text_width(plain(text), name, size) / 2
    for i, piece in enumerate(text.split(LIT)):
        if piece.strip():
            colour = style.RUNNING_LINE if i % 2 else ink
            start = x + text_width(piece, name, size) - text_width(piece.lstrip(), name, size)
            canvas.text(start, y + cap_height(name, size) / 2, piece.strip(), name, size, colour)
        x += text_width(piece, name, size)


def value_box(canvas, left, top, width, height, text, size, grow=1, text_grow=1, dark=0, edge=0):
    """A blue box with a value. `dark` fades it, `edge` lights up its edge."""
    if grow < 0.05:
        return
    grow = min(grow, most_grow(width))
    x, y, w, h = left + width / 2, top + height / 2, width / 2 * grow, height / 2 * grow
    place = x - w, y - h, x + w, y + h, style.LIST_CORNER * grow
    colour = mix(style.BOX, style.BACKGROUND, style.FADE * dark)
    canvas.box(*place, colour)
    if edge:
        canvas.box(*place, mix(colour, style.RUNNING_LINE, edge), border=style.TAKEN_EDGE)
    ink = mix(style.TEXT, colour, style.FADE * 0.75 * dark)
    value_text(canvas, x, y, text, size * grow * text_grow, ink)

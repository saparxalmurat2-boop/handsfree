"""The pictures between the code and the caption.

A picture gets the steps that have started and how many seconds ago. From that
it draws itself, so any moment of the video can be drawn alone.
"""

import ast
from math import sin

import style
from shorts.canvas import LEFT, RIGHT, fit_size, mix
from shorts.timing import flash, part, pop, smooth

LABEL = 58       # height of the name above the boxes
NUMBERS = 64     # height of the index numbers under them


def as_typed(value):
    """Text gets double quotes, as people type it in code."""
    return f'"{value}"' if isinstance(value, str) else repr(value)


def value_box(canvas, left, top, width, height, corner, text, size, grow=1, dark=0, edge=0):
    """A blue box with a value. `dark` fades it, `edge` lights up its edge."""
    if grow < 0.05:
        return
    x, y = left + width / 2, top + height / 2
    place = (
        x - width * grow / 2, y - height * grow / 2,
        x + width * grow / 2, y + height * grow / 2, corner * grow,
    )
    colour = mix(style.BOX, style.BACKGROUND, style.FADE * dark)
    canvas.box(*place, colour)
    if edge:
        canvas.box(*place, mix(colour, style.RUNNING_LINE, edge), border=style.TAKEN_EDGE)
    ink = mix(style.TEXT, colour, style.FADE * 0.75 * dark)
    canvas.middle_text(x, y, text, style.FONT_VALUE, size * grow, ink)


def pill(canvas, x, y, zoom, colour, grow, border=0):
    if grow > 0.2:
        w, h = 34 * grow * zoom, 26 * grow * zoom
        canvas.box(x - w, y - h, x + w, y + h, h, colour, border)


class ListPicture:
    """A list as boxes with index numbers under them."""

    SHOWS = ("list", "index", "slice")
    BOX_BEAT = 0.12                      # seconds from one box to the next
    INDEX_BEAT = 0.16
    TAKE_START, TAKE_BEAT = 0.5, 0.42

    def __init__(self, lesson):
        self.lesson = lesson
        self.height = LABEL + style.LIST_BOX_HEIGHT + NUMBERS
        # With an "index" step the numbers wait for it. If not, they come with the boxes.
        self.numbers_wait = any(step.show == "index" for step in lesson.steps)

    def name(self, step):
        if step.show == "slice":
            self.lesson.picked(step.target, step.line)  # complains if it is not a slice
            return ast.unparse(ast.parse(step.target, mode="eval").body.value)
        return step.target

    def values(self, step):
        value = self.lesson.value(self.name(step), step.line)
        return [as_typed(item) for item in value]

    def busy(self, step):
        """How many seconds the animation of a step needs."""
        if step.show == "list":
            return self.BOX_BEAT * len(self.values(step)) + 0.35
        if step.show == "index":
            return self.INDEX_BEAT * len(self.values(step)) + 0.35
        taken, _ = self.lesson.picked(step.target, step.line)
        return self.TAKE_START + self.TAKE_BEAT * (len(taken) + 1)

    def take_time(self, number):
        return self.TAKE_START + self.TAKE_BEAT * number

    def draw(self, canvas, top, zoom, started):
        mine = [(step, age) for step, age in started if step.show in self.SHOWS]
        if not mine:
            return
        # Each "list" step draws a new list. The steps after it belong to that list.
        newest = max((i for i, (step, _) in enumerate(mine) if step.show == "list"), default=0)
        step, age = mine[newest]
        later = {s.show: (s, a) for s, a in mine[newest:]}

        cut, cut_age = later.get("slice", (None, 0))
        taken, stop = self.lesson.picked(cut.target, cut.line) if cut else ([], None)
        dark = smooth(part(cut_age, 0, 0.3)) if cut else 0
        _, numbers_age = later.get("index", (None, -1)) if self.numbers_wait else (None, age)

        name, values = self.name(step), self.values(step)
        if name.isidentifier():
            ink = mix(style.BACKGROUND, style.QUIET, part(age, 0, 0.3))
            canvas.text(LEFT, top + 26 * zoom, name, style.FONT_CODE, round(style.LABEL_SIZE * zoom), ink)

        top += LABEL * zoom
        height = style.LIST_BOX_HEIGHT * zoom
        width = min(style.LIST_BOX, (RIGHT - LEFT + style.LIST_GAP) / len(values) - style.LIST_GAP)
        size = fit_size(values, style.FONT_VALUE, style.VALUE_SIZE * zoom, width - 20)

        for i, value in enumerate(values):
            left = LEFT + i * (width + style.LIST_GAP)
            light = part(cut_age, self.take_time(taken.index(i)), 0.32) if i in taken else 0
            value_box(
                canvas, left, top - style.TAKEN_UP * pop(light), width, height, style.LIST_CORNER,
                value, size, grow=pop(part(age, self.BOX_BEAT * i, 0.35)),
                dark=dark * (1 - smooth(light)), edge=smooth(light),
            )
            self.draw_number(
                canvas, left + width / 2, top + height + 38 * zoom, zoom, i,
                numbers_age - self.INDEX_BEAT * i, light,
                first=bool(taken) and i == taken[0],
                stopped=part(cut_age, self.take_time(len(taken)), 0.4) if cut and i == stop else 0,
            )

    def draw_number(self, canvas, x, y, zoom, number, age, light, first, stopped):
        come = smooth(part(age, 0, 0.3))
        if not come:
            return
        y -= 14 * (1 - come)
        ink = mix(style.RUNNING_LINE, style.QUIET, smooth(part(age, 0.45, 0.45)))
        ink = mix(style.BACKGROUND, mix(ink, style.RUNNING_LINE, light), come)
        if first:
            pill(canvas, x, y, zoom, style.RUNNING_LINE, pop(light))
            ink = mix(ink, style.BACKGROUND, light)
        elif stopped:
            x += sin(stopped * 14) * 9 * (1 - stopped)  # shakes: "no"
            pill(canvas, x, y, zoom, style.LEFT_OUT, pop(stopped), border=4)
            ink = mix(ink, style.LEFT_OUT, stopped)
        canvas.middle_text(x, y, str(number), style.FONT_VALUE, style.INDEX_SIZE * zoom, ink)

    def glow(self, started):
        """Parts of the output that light up: (line, first letter, end, how much)."""
        for step, age in started:
            if step.show != "slice":
                continue
            result = self.lesson.value(step.target, step.line)
            taken, _ = self.lesson.picked(step.target, step.line)
            for row, line in enumerate(self.lesson.output):
                at = line.find(repr(result)) + 1
                if at < 1:
                    continue
                for order in range(len(taken)):
                    end = at + len(repr(result[order]))
                    yield row, at, end, flash(part(age, self.take_time(order), 0.8))
                    at = end + 2

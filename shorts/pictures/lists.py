"""A list as boxes with index numbers under them."""

import ast
from dataclasses import dataclass
from math import sin

import style
from shorts.canvas import LEFT, RIGHT, fit_size, mix, text_width
from shorts.lesson import LessonError
from shorts.pictures.parts import LABEL, Cells, Picture, as_typed, box_width, label, pill, value_box
from shorts.timing import flash, part, pop, smooth


@dataclass
class Look:
    """How a box looks. Everything goes from 0 to 1."""

    light: float = 0  # it moves up and gets a yellow edge
    dark: float = 0   # it fades
    start: float = 0  # its index number gets a yellow pill
    stop: float = 0   # its index number gets a red ring, because the code stops before it
    minus: int = 0    # its index number in the code, if the code counts from the end, such as -1
    full: float = 1   # the size of its value; 0 while the value flies away


def as_boxes(value):
    """What is in each box: {0: "10", 1: "20"}. The boxes of a text have one letter each."""
    return dict(enumerate(value if isinstance(value, str) else map(as_typed, value)))


class ListPicture(Picture):
    SHOWS = ("list", "index", "slice")

    # Seconds from one box to the next.
    BOX_BEAT = 0.12
    INDEX_BEAT = 0.16
    TAKE_BEAT = 0.42
    TAKE_START = 0.5

    def __init__(self, lesson, right=RIGHT):
        super().__init__(lesson)
        self.check_names()
        # With an "index" step the numbers wait for it. If not, they come with the boxes.
        self.numbers_wait = any(step.show == "index" for step in lesson.steps)

        lists = [boxes for step in lesson.steps for _, boxes in self.changes(step)]
        texts = [text for boxes in lists for text in boxes.values()]
        self.longest = max(texts, key=len, default="")
        self.places = max(map(len, lists), default=0)
        space = (right - LEFT) / max(1, self.places)
        self.gap = min(style.LIST_GAP, 0.12 * space)
        self.width = box_width(texts, style.LIST_BOX, space + self.gap / max(1, self.places) - self.gap)

    def check_names(self):
        """A slice of word needs the boxes of word, and not the boxes of another list."""
        now = None
        for step in self.lesson.steps:
            if step.show == "list":
                now = step.target
            elif step.show in ("index", "slice"):
                name = step.target if step.show == "index" else self.lesson.split(step.target)[0]
                if now is None or ast.dump(ast.parse(now)) != ast.dump(ast.parse(name)):
                    raise LessonError(
                        f'"show: {step.show} {step.target}" needs a "show: list {name}" step before it'
                    )

    def texts(self, name, line):
        try:
            return as_boxes(self.lesson.value(name, line))
        except TypeError:
            raise LessonError(f'"show: list {name}" does not work, because {name} is not a list') from None

    def at_the_end(self, name, line):
        """The boxes when the code prints, or none if the name is not a list any more."""
        try:
            return as_boxes(self.lesson.latest(name, line))
        except TypeError:
            return {}

    def changes(self, step):
        """What a step puts into the boxes, as (seconds after its start, boxes)."""
        return [(0, self.texts(step.target, step.line))] if step.show == "list" else []

    def busy(self, step):
        if step.show == "list":
            return self.BOX_BEAT * self.places + 0.35
        if step.show == "index":
            return self.INDEX_BEAT * self.places + 0.35
        if step.show == "slice":
            return self.take_time(len(self.lesson.picked(step.target, step.line)[0]) + 1)
        return super().busy(step)

    def take_time(self, number):
        return self.TAKE_START + self.TAKE_BEAT * number

    def value_size(self, zoom):
        space = self.width - min(20, 0.15 * self.width)
        return fit_size([self.longest], style.FONT_VALUE, style.VALUE_SIZE * zoom, space)

    def middle(self, place):
        return LEFT + place * (self.width + self.gap) + self.width / 2

    def looks(self, started):
        """How every box looks now."""
        looks = [Look() for _ in range(self.places)]
        step, age = [(s, a) for s, a in started if s.show in ("list", "slice")][-1]
        if step.show != "slice":
            return looks
        taken, stop = self.lesson.picked(step.target, step.line)
        minus = self.lesson.from_the_end(step.target, step.line)
        for i, look in enumerate(looks):
            look.minus = minus.get(i, 0)
            look.dark = smooth(part(age, 0, 0.3))
            if i in taken:
                look.light = part(age, self.take_time(taken.index(i)), 0.32)
                look.dark *= 1 - smooth(look.light)
                look.start = look.light if i == taken[0] else 0
            elif i == stop:
                look.stop = part(age, self.take_time(len(taken)), 0.4)
        return looks

    def draw(self, canvas, top, zoom, started):
        cells, name, name_age, numbers_age = Cells(), None, 0, None
        for step, age in started:
            for wait, boxes in self.changes(step):
                cells.show(age - wait, boxes, self.BOX_BEAT)
            if step.show == "list" and step.target != name:
                name, name_age = step.target, age
            elif step.show == "index":
                numbers_age = age
            elif step.show in ("guess", "output") and name:
                cells.hide(age, self.at_the_end(name, step.line))
        if not name:
            return
        if name.isidentifier():
            label(canvas, LEFT, top, zoom, name, self.label_light(started) * part(name_age, 0, 0.3))

        top += LABEL * zoom
        height, size = style.LIST_BOX_HEIGHT * zoom, self.value_size(zoom)
        for i, look in enumerate(self.looks(started)):
            text, text_grow, grow = cells.look(i)
            value_box(
                canvas, self.middle(i) - self.width / 2, top - style.TAKEN_UP * pop(look.light),
                self.width, height, text, size, grow, text_grow * look.full, look.dark, smooth(look.light),
            )
            if not grow:
                continue
            age = cells.past[i][0][0]
            if self.numbers_wait:
                age = min(age, -1 if numbers_age is None else numbers_age - self.INDEX_BEAT * i)
            self.draw_number(canvas, self.middle(i), top + height + 38 * zoom, zoom, i, age, look)

    def label_light(self, started):
        return 1

    def draw_number(self, canvas, x, y, zoom, number, age, look):
        come = smooth(part(age, 0, 0.3))
        if not come:
            return
        y -= 14 * (1 - come)
        ink = mix(style.RUNNING_LINE, style.QUIET, smooth(part(age, 0.45, 0.45)))
        ink = mix(style.BACKGROUND, mix(ink, style.RUNNING_LINE, look.light), come)
        if look.minus and (look.start or look.stop):
            number = look.minus
        size = round(style.INDEX_SIZE * zoom)
        wide = max(68 * zoom, text_width(str(number), style.FONT_VALUE, size) + 20 * zoom)
        if look.start:
            pill(canvas, x, y, wide, 52 * zoom, style.RUNNING_LINE, pop(look.start))
            ink = mix(ink, style.BACKGROUND, look.start)
        elif look.stop:
            x += sin(look.stop * 14) * 9 * (1 - look.stop)  # shakes: "no"
            pill(canvas, x, y, wide, 52 * zoom, style.LEFT_OUT, pop(look.stop), border=4)
            ink = mix(ink, style.LEFT_OUT, look.stop)
        canvas.middle_text(x, y, str(number), style.FONT_VALUE, size, ink)

    def glow(self, started):
        for step, age in started:
            if step.show != "slice":
                continue
            result = self.lesson.value(step.target, step.line)
            if isinstance(result, (list, tuple)):
                texts, before, between = [repr(item) for item in result], 1, 2
            elif isinstance(result, str):
                texts, before, between = list(result), 0, 0
            else:
                texts, before, between = [str(result)], 0, 0
            for row, line in enumerate(self.lesson.output):
                at = line.find(str(result))
                if at < 0:
                    continue
                at += before
                for order, text in enumerate(texts):
                    yield row, at, at + len(text), flash(part(age, self.take_time(order), 0.8))
                    at += len(text) + between

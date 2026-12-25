"""A list as boxes with index numbers under them."""

from dataclasses import dataclass
from math import sin

import style
from shorts.canvas import LEFT, RIGHT, fit_size, mix
from shorts.lesson import LessonError
from shorts.pictures.parts import LABEL, Cells, Picture, as_typed, label, pill, value_box
from shorts.timing import flash, part, pop, smooth


@dataclass
class Look:
    """How a box looks. Everything goes from 0 to 1."""

    light: float = 0  # it moves up and gets a yellow edge
    dark: float = 0   # it fades
    start: float = 0  # its index number gets a yellow pill
    stop: float = 0   # its index number gets a red ring, because the code stops before it
    full: float = 1   # the size of its value; 0 while the value flies away


class ListPicture(Picture):
    SHOWS = ("list", "index", "slice")

    # Seconds from one box to the next.
    BOX_BEAT = 0.12
    INDEX_BEAT = 0.16
    TAKE_BEAT = 0.42
    TAKE_START = 0.5

    def __init__(self, lesson, right=RIGHT):
        super().__init__(lesson)
        shows = [step.show for step in lesson.steps]
        for show in ("index", "slice"):
            if show in shows and "list" not in shows[: shows.index(show)]:
                raise LessonError(f'"show: {show}" needs a "show: list" step before it')
        # With an "index" step the numbers wait for it. If not, they come with the boxes.
        self.numbers_wait = "index" in shows

        lists = [self.texts(s.target, s.line) for s in lesson.steps if s.show == "list"]
        self.places = max(map(len, lists), default=0)
        self.width, self.gap = style.LIST_BOX, style.LIST_GAP
        if self.places:
            self.gap = min(self.gap, 0.12 * (right - LEFT) / self.places)
            self.width = min(self.width, (right - LEFT + self.gap) / self.places - self.gap)
        self.longest = max((text for texts in lists for text in texts.values()), key=len, default="")

    def texts(self, name, line):
        """What is in each box: {0: "10", 1: "20"}."""
        value = self.lesson.value(name, line)
        try:
            items = list(value)
        except TypeError:
            raise LessonError(f'"show: list {name}" does not work, because {name} is not a list') from None
        return dict(enumerate(items if isinstance(value, str) else map(as_typed, items)))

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
        for i, look in enumerate(looks):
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
            if step.show == "list":
                cells.show(age, self.texts(step.target, step.line), self.BOX_BEAT)
                if step.target != name:
                    name, name_age = step.target, age
            elif step.show == "index":
                numbers_age = age
            elif step.show in ("guess", "output") and name:
                cells.hide(age, self.texts(name, step.line))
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
        if look.start:
            pill(canvas, x, y, 68 * zoom, 52 * zoom, style.RUNNING_LINE, pop(look.start))
            ink = mix(ink, style.BACKGROUND, look.start)
        elif look.stop:
            x += sin(look.stop * 14) * 9 * (1 - look.stop)  # shakes: "no"
            pill(canvas, x, y, 68 * zoom, 52 * zoom, style.LEFT_OUT, pop(look.stop), border=4)
            ink = mix(ink, style.LEFT_OUT, look.stop)
        canvas.middle_text(x, y, str(number), style.FONT_VALUE, style.INDEX_SIZE * zoom, ink)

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

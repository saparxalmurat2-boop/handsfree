"""A dictionary as cards: the key on top, its value in the box below."""

import ast

import style
from shorts.canvas import LEFT, RIGHT, fit_size, mix, text_width
from shorts.lesson import LessonError
from shorts.lines import stroke
from shorts.pictures.parts import (
    LABEL, Cells, Picture, as_typed, box_width, label, most_grow, plain, value_text,
)
from shorts.timing import flash, part, pop, smooth


class DictPicture(Picture):
    SHOWS = ("dict", "change", "lookup")

    CARD_BEAT = 0.35  # seconds from one card to the next

    # Seconds in a "change" step.
    CROSS = 0.5       # a line goes through the old value
    REPLACE = 1.05    # the old value goes to the side and the new one comes

    # Seconds in a "lookup" step.
    POINT = 0.45      # the key points at its value
    FOUND = 0.8       # the value lights up

    def __init__(self, lesson):
        super().__init__(lesson)
        shows = [step.show for step in lesson.steps if step.show in self.SHOWS]
        if shows[0] != "dict":
            raise LessonError(f'"show: {shows[0]}" needs a "show: dict" step before it')
        self.name = next(step.target for step in lesson.steps if step.show == "dict")

        keys, texts = {}, []
        for step in lesson.steps:
            if step.show in self.SHOWS:
                now = self.texts(step.line)
                if step.show != "dict" and self.key(step) not in now:
                    raise LessonError(f"{as_typed(self.key(step))} is not in {self.name} at line {step.line}")
                keys.update(now if step.show == "dict" else {self.key(step): ""})
                texts += now.values()
        self.keys, self.longest = list(keys), max(texts, key=len, default="")
        space = (RIGHT - LEFT + style.CARD_GAP) / max(1, len(self.keys)) - style.CARD_GAP
        self.width = box_width([*map(as_typed, self.keys), *texts], style.CARD, space)

    def texts(self, line):
        """The value of every key: {"Ali": "20"}."""
        value = self.lesson.value(self.name, line)
        if not isinstance(value, dict):
            raise LessonError(f'"show: dict {self.name}" does not work, because {self.name} is not a dictionary')
        return {key: as_typed(item) for key, item in value.items()}

    def key(self, step):
        """The key in a target like ages["Ali"]."""
        name, inside = self.lesson.split(step.target)
        if name != self.name:
            raise LessonError(f'"show: {step.show} {step.target}" needs a "show: dict {name}" step before it')
        return self.lesson.value(ast.unparse(inside), step.line)

    def old(self, step):
        """The value that a "change" step replaces, or None for a new key."""
        before = self.lesson.moment(step.line).before.get(self.name, {})
        return as_typed(before[self.key(step)]) if self.key(step) in before else None

    def busy(self, step):
        if step.show == "dict":
            return self.CARD_BEAT * len(self.texts(step.line)) + 0.35
        if step.show == "change":
            return self.REPLACE + 0.4
        if step.show == "lookup":
            return self.FOUND + 0.8
        return super().busy(step)

    def glow(self, started):
        for step, age in started:
            if step.show == "lookup":
                for place in self.lesson.in_output(*self.lesson.moment(step.line).printed):
                    yield *place, flash(part(age, self.FOUND + 0.1, 0.9))

    def draw(self, canvas, top, zoom, started):
        cells, crossed, on = Cells(), {}, []
        for step, age in started:
            if step.show == "dict":
                cells.show(age, self.texts(step.line), self.CARD_BEAT)
            elif step.show in ("guess", "output"):
                cells.hide(age, self.texts(step.line))
            else:
                key, now = self.key(step), self.texts(step.line)
                if step.show == "change":
                    old = self.old(step)
                    cells.put(key, age, old)
                    cells.put(key, age - (self.REPLACE if old else 0.3), now[key])
                    crossed[key] = old, age
                else:
                    cells.put(key, age, now[key])
                on.append((step, key, age))

        age = next((age for step, age in started if step.show == "dict"), 0)
        if self.name.isidentifier():
            label(canvas, LEFT, top, zoom, self.name, part(age, 0, 0.3))
        for i, key in enumerate(self.keys):
            left = LEFT + i * (self.width + style.CARD_GAP)
            self.draw_card(canvas, left, top + LABEL * zoom, zoom, key, cells, crossed.get(key), on)

    def draw_card(self, canvas, left, top, zoom, key, cells, crossed, on):
        text, text_grow, grow = cells.look(key)
        if grow < 0.05:
            return
        grow = min(grow, most_grow(self.width))

        # The key of the last step is on. Its card lights up, and the other cards fade.
        was = [k == key for _, k, _ in on[-2:-1]]
        light = dark = point = found = 0
        if on:
            step, now, age = on[-1]
            go = smooth(part(age, 0, 0.3))
            light = any(was) * (1 - go) + (now == key) * go
            dark = (was == [False]) * (1 - go) + (now != key) * go
            if now == key and step.show == "lookup":
                point, found = smooth(part(age, self.POINT, 0.25)), part(age, self.FOUND, 0.35)
            elif now == key:
                found = part(age, self.REPLACE, 0.35)

        edge, corner = style.TAKEN_EDGE, style.LIST_CORNER
        key_height, height = style.KEY_HEIGHT * zoom, (style.KEY_HEIGHT + style.LIST_BOX_HEIGHT) * zoom
        middle_x, middle_y = left + self.width / 2, top + height / 2 - style.TAKEN_UP * light

        def place(x0, y0, x1, y1):
            """From a place on the full card to the picture, while the card grows."""
            return (
                middle_x + (x0 - self.width / 2) * grow, middle_y + (y0 - height / 2) * grow,
                middle_x + (x1 - self.width / 2) * grow, middle_y + (y1 - height / 2) * grow,
            )

        def faded(colour):
            return mix(colour, style.BACKGROUND, style.FADE * dark)

        frame = faded(mix(style.PANEL, style.RUNNING_LINE, light))
        blue = faded(style.BOX)
        canvas.box(*place(0, 0, self.width, height), corner * grow, frame)
        box = place(edge, key_height, self.width - edge, height - edge)
        canvas.box(*box, (corner - edge) * grow, blue)
        x, y = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2

        kind = "string" if isinstance(key, str) else "number"
        ink = faded(mix(style.CODE[kind], style.CODE_ON_RUNNING_LINE[kind], light))
        name = as_typed(key)
        size = fit_size([name], style.FONT_VALUE, style.KEY_SIZE * zoom, self.width - 24)
        canvas.middle_text(x, box[1] - key_height * grow / 2, name, style.FONT_VALUE, size * grow, ink)

        if point:  # the key points at its value
            down = box[1] + 24 * zoom * point
            canvas.polygons([[(x - 26 * zoom, box[1] - 2), (x + 26 * zoom, box[1] - 2), (x, down)]], frame)

        size = fit_size([self.longest], style.FONT_VALUE, style.VALUE_SIZE * zoom, self.width - 40)
        ink = mix(style.TEXT, blue, style.FADE * 0.75 * dark)
        if crossed and crossed[0]:
            old, age = crossed
            self.draw_old(canvas, x, y, zoom, old, age, size, text)
            if age >= self.REPLACE:  # the old value has left, so the new one can come at once
                text_grow = pop(part(age, self.REPLACE + 0.12, 0.25))
        value_text(canvas, x, y, text, size * grow * text_grow * (1 + 0.15 * flash(found)), ink)

    def draw_old(self, canvas, x, y, zoom, old, age, size, new):
        """The old value: a line goes through it, and then it moves to the side."""
        name, go = style.FONT_VALUE, smooth(part(age, self.REPLACE, 0.3))
        small = min(size, round(style.OLD_SIZE * zoom))
        half = text_width(old, name, small) / 2
        side = x - self.width / 2 + style.TAKEN_EDGE + 24 * zoom + half
        fade = 0.35 * go
        if side + half + 16 * zoom > x - text_width(plain(new), name, size) / 2:
            go, fade = 0, part(age, self.REPLACE, 0.12)  # no space there, so it goes away
        if fade == 1:
            return

        x, size = x + (side - x) * go, size + (small - size) * go
        if age >= self.REPLACE:
            value_text(canvas, x, y, old, size, mix(style.TEXT, style.BOX, fade))
        cross = smooth(part(age, self.CROSS, 0.3))
        if cross:  # a slanted line, because with a flat one a 0 looks like an 8
            w, h = text_width(old, name, round(size)) / 2 + 4 * zoom, size * 0.42
            line = [(x - w, y + h), (x - w + 2 * w * cross, y + h - 2 * h * cross)]
            stroke(canvas, line, size * 0.075, mix(style.LEFT_OUT, style.BOX, fade))

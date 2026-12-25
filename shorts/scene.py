"""Puts a whole lesson on the screen.

From top to bottom: the question and Py, the code, the picture, the caption and
the output. Scene(lesson).draw(t) gives the picture at t seconds.
"""

from math import ceil

from pygments.lexers import PythonLexer
from pygments.token import Comment, Keyword, Name, Number, Operator, String

import style
from shorts import py_snake
from shorts.canvas import (
    BOTTOM, LEFT, RIGHT, TOP, Canvas, cap_height, fit_size, font, ink_width, mix, text_width, two_lines,
)
from shorts.lesson import LessonError
from shorts.pictures import picture_for
from shorts.timing import BREATH, flash, part, pop, smooth, step_lengths


def colour_name(token):
    for name, kinds in (
        ("comment", [Comment]),
        ("string", [String]),
        ("number", [Number]),
        ("keyword", [Keyword, Operator.Word]),
        ("function", [Name.Builtin, Name.Function]),
    ):
        if any(token in kind for kind in kinds):
            return name
    return "text"


class Scene:
    def __init__(self, lesson, voice=None):
        self.lesson = lesson
        self.voice = voice
        self.picture = picture_for(lesson)

        # When every step starts. Times are whole pictures, 30 in a second.
        busy = [self.picture.busy(step) for step in lesson.steps]
        lengths = step_lengths(lesson.steps, busy, voice and voice.seconds())
        times = [sum(lengths[:i]) for i in range(1, len(lengths) + 1)]
        *self.starts, self.end = [round(time * style.FPS) / style.FPS for time in times]
        self.speaks = [start + BREATH for start in (0, *self.starts)]  # when the voice starts
        shows = [step.show for step in lesson.steps]
        self.guess = self.starts[shows.index("guess")]
        self.answer = self.starts[shows.index("output")]

        # When the yellow bar goes to which line.
        self.moves = []
        for step, start in zip(lesson.steps, self.starts):
            for wait, line in self.picture.lines(step):
                if not self.moves or self.moves[-1][1] != line:
                    self.moves.append((start + wait, line))

        self.find_places()
        self.draw_still_parts()
        for time in (*self.starts[1:], self.end):  # if a text is too long, we know it now
            self.draw(time - 1 / style.FPS)

    def find_places(self):
        """Where everything goes. A long lesson gets a zoom smaller than 1."""
        rows = len(self.lesson.code)
        heights = [
            style.QUESTION_HEIGHT,
            2 * style.PADDING + style.LINE_HEIGHT * rows,
            style.GAP + self.picture.height if self.picture.height else 0,
            style.CAPTION_HEIGHT,
            style.OUTPUT_HEIGHT + style.OUTPUT_LINE * (len(self.lesson.output) - 1),
        ]
        self.zoom = min(1, (BOTTOM - TOP) / sum(heights))
        if self.zoom < style.SMALLEST_ZOOM:
            raise LessonError("This is too much for one Short. Use fewer lines of code or print less")
        ends = [TOP + self.zoom * sum(heights[: i + 1]) for i in range(len(heights))]
        self.code_top, self.code_end, self.picture_end, self.output_top, self.output_end = ends
        self.line_height = style.LINE_HEIGHT * self.zoom

    def line_middle(self, line):
        return self.code_top + style.PADDING * self.zoom + self.line_height * (line - 0.5)

    # ---- Parts that never move, drawn once ---------------------------------

    def draw_still_parts(self):
        self.base = Canvas()
        self.draw_question(self.base)
        self.base.box(LEFT, self.code_top, RIGHT, self.code_end, style.CORNER, style.PANEL)
        self.write_code(self.base, style.CODE)

        # A yellow page has the same code in dark letters. We see the page only
        # through the bar, so the letters change exactly at the edge of the bar.
        self.page = Canvas(colour=style.RUNNING_LINE)
        self.write_code(self.page, style.CODE_ON_RUNNING_LINE)

    def draw_question(self, canvas):
        lines, name = two_lines(self.lesson.question), style.FONT_QUESTION
        size = fit_size(lines, name, style.QUESTION_SIZE * self.zoom, style.QUESTION_WIDTH)
        first = TOP - font(name, size).getbbox(lines[0], anchor="ls")[1]
        for i, line in enumerate(lines):
            canvas.text(LEFT, first + i * size * 1.14, line, name, size, style.TEXT)

    def write_code(self, canvas, colours):
        code, name = self.lesson.code, style.FONT_CODE
        size = fit_size(code, name, style.CODE_SIZE * self.zoom, RIGHT - LEFT - 2 * style.INSET)
        while max(ink_width(line, name, size) for line in code) > RIGHT - style.TAIL - LEFT - style.INSET:
            size -= 1
        row, x = 1, LEFT + style.INSET
        for token, text in PythonLexer(stripnl=False).get_tokens("\n".join(code)):
            for i, piece in enumerate(text.split("\n")):
                if i:
                    row, x = row + 1, LEFT + style.INSET
                if piece.strip():
                    base = self.line_middle(row) + cap_height(name, size) / 2
                    canvas.text(x, base, piece, name, size, colours[colour_name(token)])
                x += text_width(piece, name, size)

    # ---- One moment of the video -------------------------------------------

    def draw(self, t):
        canvas = self.base.copy()
        started = [(s, t - start) for s, start in zip(self.lesson.steps, self.starts) if t >= start]
        line_y = self.draw_running_line(canvas, t)
        py_snake.draw(
            canvas, RIGHT, self.code_top, self.zoom, line_y, t, self.starts, self.guess, self.answer
        )
        self.picture.draw(canvas, self.code_end + style.GAP * self.zoom, self.zoom, started)
        self.draw_caption(canvas, started)
        self.draw_output(canvas, t, started)
        return canvas

    def draw_running_line(self, canvas, t):
        """The yellow bar. Returns the height that Py points at."""
        past = [(start, line) for start, line in self.moves if t >= start]
        if not past:
            return self.line_middle(self.moves[0][1])
        start, line = past[-1]
        moved = smooth(part(t - start, 0, 0.3))
        y, left = self.line_middle(line), LEFT + 12
        if len(past) == 1:  # the bar comes out of Py's tail
            left = RIGHT - 12 - self.line_height - (RIGHT - LEFT - 24 - self.line_height) * moved
        else:
            before = self.line_middle(past[-2][1])
            y = before + (y - before) * moved
        half = self.line_height / 2 - 2
        canvas.box(left, y - half, RIGHT - 12, y + half, 16, self.page)
        return y

    def draw_caption(self, canvas, started):
        if not started:
            return
        step, age = started[-1]
        text, come = step.caption, smooth(part(age, 0.12, 0.25))
        if len(started) > 1 and age < 0.12:  # the caption before this one goes away
            text, come = started[-2][0].caption, 1 - age / 0.12
        if not come:
            return
        name, biggest = style.FONT_CAPTION, style.CAPTION_SIZE * self.zoom
        lines = [text]
        if text_width(text, name, round(biggest * 0.8)) > RIGHT - LEFT:
            lines, biggest = two_lines(text), biggest * 0.8
        size = fit_size(lines, name, biggest, RIGHT - LEFT)
        middle = (self.picture_end + self.output_top) / 2
        middle += 14 * (1 - come) if age >= 0.12 else 0
        for i, line in enumerate(lines):
            y = middle + (i - (len(lines) - 1) / 2) * size * 1.2 + cap_height(name, size) / 2
            canvas.text(LEFT, y, line, name, size, mix(style.BACKGROUND, style.TEXT, come))

    def draw_output(self, canvas, t, started):
        zoom, lines = self.zoom, self.lesson.output
        top, end = self.output_top, self.output_end
        shown, grow = t >= self.answer, part(t, self.answer, 0.35)
        new = 1 - part(t, self.answer, 1.0) if shown else 0
        canvas.box(LEFT, top, RIGHT, end, style.CORNER, style.OUTPUT)
        edge = mix(style.BORDER, style.RUNNING_LINE, new)
        canvas.box(LEFT, top, RIGHT, end, style.CORNER, edge, border=3 + 3 * new)

        first = top + style.OUTPUT_HEIGHT * zoom / 2
        left, name, size = LEFT + style.INSET, style.FONT_CAPTION, round(style.LABEL_SIZE * zoom)
        base = first + cap_height(name, size) / 2
        canvas.text(left, base, style.OUTPUT_LABEL, name, size, style.QUIET)
        left += text_width(style.OUTPUT_LABEL, name, size) + 32

        name = style.FONT_VALUE
        biggest = style.OUTPUT_SIZE if len(lines) == 1 else style.OUTPUT_LINE * 0.8
        size = fit_size(lines, name, biggest * zoom, RIGHT - style.INSET - left)
        if not shown:
            self.draw_countdown(canvas, t, left, first, size)
            return
        size = max(1, round(size * (0.6 + 0.4 * pop(grow))))
        glow = list(self.picture.glow(started))
        for row, line in enumerate(lines):
            x, base = left, first + style.OUTPUT_LINE * zoom * row + cap_height(name, size) / 2
            cuts = sorted({0, len(line), *(i for r, a, b, _ in glow if r == row for i in (a, b))})
            for a, b in zip(cuts, cuts[1:]):
                light = max((much for r, c, d, much in glow if r == row and c <= a and b <= d), default=0)
                canvas.text(x, base, line[a:b], name, size, mix(style.TEXT, style.RUNNING_LINE, light))
                x += text_width(line[a:b], name, size)

    def draw_countdown(self, canvas, t, left, middle, size):
        """A question mark, and in the guess step a ring that counts 3, 2, 1."""
        name, age = style.FONT_VALUE, t - self.guess
        light = part(age, 0, 0.25)
        beat = 1 + 0.12 * flash(age % 1) * (light > 0)
        width = text_width("?", name, size)
        ink = mix(style.QUIET, style.RUNNING_LINE, light)
        canvas.middle_text(left + width / 2, middle, "?", name, size * beat, ink)
        if light:
            radius = 42 * self.zoom * pop(light)
            x = RIGHT - style.INSET - 42 * self.zoom
            canvas.ring(x, middle, radius, 7, style.BORDER)
            canvas.ring(x, middle, radius, 7, style.RUNNING_LINE, 1 - age / style.GUESS)
            number = str(ceil(style.GUESS - age))
            canvas.middle_text(x, middle, number, name, 42 * self.zoom * pop(light), style.TEXT)

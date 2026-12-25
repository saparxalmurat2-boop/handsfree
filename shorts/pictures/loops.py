"""Variables as boxes, and a loop that goes over a list and changes them."""

import ast
from dataclasses import dataclass, replace
from math import pi, sin

import style
from shorts.canvas import LEFT, RIGHT, fit_size, mix, text_width
from shorts.lesson import LessonError, Moment
from shorts.lines import curve
from shorts.pictures.lists import ListPicture
from shorts.pictures.parts import LABEL, LIT, Cells, as_typed, lit, pill, plain, value_box
from shorts.timing import flash, part, pop, smooth


def with_hole(text):
    """The sum 0 + 5 with an empty place for the number that comes out of the list."""
    if LIT not in text:
        return text
    before, number, after = text.split(LIT, 2)
    return before + lit(" " * len(number)) + after


@dataclass
class Beat:
    """One line of code that runs in the loop."""

    start: float     # seconds after the step starts
    length: float
    moment: Moment
    sums: dict       # what is put into which variable, such as {"total": "0 + 5"}
    over: bool       # this is the first line after the loop

    def at(self, x):
        """The second when a part of this line is done: 0 is the start, 1 the end."""
        return self.start + self.length * x


class LoopPicture(ListPicture):
    SHOWS = (*ListPicture.SHOWS, "variable", "loop")

    # How many seconds the lines of the loop get.
    NEXT = 0.5     # the loop goes to the next box
    CHANGE = 1.3   # a variable changes
    OTHER = 0.5
    AFTER = 0.7    # the first line after the loop
    LONGEST = 7    # a loop that needs more time runs faster

    # The parts of a line that changes a variable, from 0 to 1.
    FLY = 0.06     # the number leaves its box, and the variable shows "0 +  "
    LAND = 0.46    # the number is in the empty place: "0 + 5"
    NEW = 0.8      # the variable shows the result

    def __init__(self, lesson):
        names = [step.target for step in lesson.steps if step.show == "variable"]
        self.names = list(dict.fromkeys(names))
        self.has_list = any(step.show == "list" for step in lesson.steps)
        space = (RIGHT - LEFT) * (0.4 if self.has_list else 1)
        self.variable_width = min(
            style.VARIABLE_BOX, (space + style.LIST_GAP) / max(1, len(self.names)) - style.LIST_GAP
        )
        self.variables = [
            LEFT + i * (self.variable_width + style.LIST_GAP) for i in range(len(self.names))
        ]
        right = RIGHT
        if self.has_list and self.names:  # the variables go to the right side
            move = RIGHT - self.variables[-1] - self.variable_width
            self.variables = [left + move for left in self.variables]
            right = self.variables[0] - style.VARIABLE_GAP
        super().__init__(lesson, right)
        self.loops = {step: self.follow(step) for step in lesson.steps if step.show == "loop"}

    # ---- What happens in the loop ------------------------------------------

    def statement(self, line):
        """The code on a line, in a form that Python can look into."""
        for node in ast.walk(ast.parse("\n".join(self.lesson.code))):
            if isinstance(node, ast.stmt) and node.lineno == line:
                return node

    def follow(self, step):
        """The lines that really ran in the loop, and the first line after it."""
        loop, moments = self.statement(step.line), self.lesson.moments
        if not isinstance(loop, (ast.For, ast.While)):
            raise LessonError(f'"show: loop" needs a line with "for" or "while", not line {step.line}')
        if isinstance(loop, ast.For) and not self.has_list:
            raise LessonError(f'"show: loop" needs a "show: list {ast.unparse(loop.iter)}" step before it')
        beats, start = [], 0
        for moment in moments[moments.index(self.lesson.moment(step.line)) :]:
            sums, over = {}, not loop.lineno <= moment.line <= loop.end_lineno
            if over:
                length = self.AFTER
            elif moment.line == loop.lineno:
                length = self.NEXT
            else:
                sums = {
                    name: self.fill_in(moment, loop) for name in self.names
                    if name in moment.after and moment.after[name] != moment.before.get(name)
                }
                length = self.CHANGE if sums else self.OTHER
            beats.append(Beat(start, length, moment, sums, over))
            start += length
            if over:
                break
        faster = min(1, self.LONGEST / start)
        return [replace(b, start=b.start * faster, length=b.length * faster) for b in beats]

    def fill_in(self, moment, loop):
        """The right side of "total = total + n", with the real values: 0 + 5."""
        node = self.statement(moment.line)
        if isinstance(node, ast.AugAssign):  # total += n
            node = ast.BinOp(node.target, node.op, node.value)
        elif isinstance(node, ast.Assign):
            node = node.value
        else:
            return ""

        class Fill(ast.NodeTransformer):
            def visit_Name(self, name):
                try:
                    value = eval(ast.unparse(name), {}, moment.before)
                except Exception:
                    return name
                if callable(value):
                    return name
                text = as_typed(value)
                from_loop = isinstance(loop, ast.For) and ast.unparse(name) == ast.unparse(loop.target)
                return ast.Name(lit(text) if from_loop else text)

            visit_Subscript = visit_Name

        text = ast.unparse(Fill().visit(node))
        width = text_width(plain(text), style.FONT_VALUE, style.SMALLEST_SIZE)
        return text if width < self.variable_width - 40 else ""

    def busy(self, step):
        return self.loops[step][-1].at(1) if step.show == "loop" else super().busy(step)

    def lines(self, step):
        if step.show == "loop":
            return [(beat.start, beat.moment.line) for beat in self.loops[step]]
        return super().lines(step)

    def glow(self, started):
        yield from super().glow(started)
        for step, age in started:
            for beat in self.loops.get(step, ()):
                for place in self.lesson.in_output(*beat.moment.printed):
                    yield *place, flash(part(age, beat.at(0.2), 0.9))

    # ---- Drawing -----------------------------------------------------------

    def running(self, started):
        """The loop step that has started: (step, its age, when it goes to each box)."""
        for step, age in reversed(started):
            if step.show == "loop":
                turns = [b.start for b in self.loops[step] if b.moment.line == step.line]
                return step, age, turns
        return None, 0, []

    def looks(self, started):
        step, age, turns = self.running(started)
        looks = super().looks(started)
        if step and self.has_list:
            for i, look in enumerate(looks):
                come = part(age, turns[i] + 0.1, 0.25) if i < len(turns) else 0
                look.dark = smooth(part(age, turns[i + 1], 0.25)) if i + 1 < len(turns) else 0
                look.light = come * (1 - look.dark)
            for beat, _, place, go in self.flights(step, age, turns):
                looks[place].full = pop(part(go, 0.4, 0.5))
        return looks

    def label_light(self, started):
        step, age, _ = self.running(started)  # the name tag of the loop needs the place
        return 1 - part(age, 0, 0.2) if step else 1

    def draw(self, canvas, top, zoom, started):
        super().draw(canvas, top, zoom, started)
        self.draw_variables(canvas, top, zoom, started)
        step, age, turns = self.running(started)
        if step and self.has_list:
            name = ast.unparse(self.statement(step.line).target)
            size = fit_size([name], style.FONT_VALUE, style.TAG_SIZE * zoom, self.width + self.gap)
            width = max(60 * zoom, text_width(name, style.FONT_VALUE, size) + 28 * zoom)
            self.draw_tag(canvas, top, zoom, name, size, width, age, turns)
            for flight in self.flights(step, age, turns):
                self.draw_flight(canvas, top, zoom, width, *flight)

    def draw_variables(self, canvas, top, zoom, started):
        cells, lights = Cells(), dict.fromkeys(self.names, 0)
        for step, age in started:
            if step.show == "variable":
                cells.put(step.target, age, as_typed(self.lesson.value(step.target, step.line)))
            elif step.show in ("guess", "output"):
                now = self.lesson.moment(step.line).after
                cells.hide(age, {name: as_typed(now[name]) for name in self.names if name in now})
            elif step.show == "loop":
                beats = self.loops[step]
                for name in self.names:
                    if name in beats[0].moment.before:
                        cells.put(name, age, as_typed(beats[0].moment.before[name]))
                for beat in beats:
                    for name, text in beat.sums.items():
                        if text:
                            landed = age >= beat.at(self.LAND)
                            cells.put(name, age - beat.at(self.FLY), text if landed else with_hole(text))
                        cells.put(name, age - beat.at(self.NEW), as_typed(beat.moment.after[name]))
                        lights[name] += flash(part(age, beat.at(self.LAND), beat.length * 0.5))
                if beats[-1].over:  # the variables that this line uses light up
                    for node in ast.walk(self.statement(beats[-1].moment.line)):
                        if isinstance(node, ast.Name) and node.id in lights:
                            lights[node.id] = smooth(part(age, beats[-1].at(0.1), 0.3))

        for name, left in zip(self.names, self.variables):
            text, text_grow, grow = cells.look(name)
            if not grow:
                continue
            height = style.LIST_BOX_HEIGHT * zoom
            value_box(
                canvas, left, top + LABEL * zoom, self.variable_width, height,
                text, self.variable_size(text, zoom), grow, text_grow, edge=min(1, lights[name]),
            )
            # The name is under the box, where a list has its index numbers.
            size = fit_size([name], style.FONT_CODE, style.LABEL_SIZE * zoom, self.variable_width)
            ink = mix(style.BACKGROUND, style.QUIET, part(cells.past[name][0][0], 0, 0.3))
            x, y = left + self.variable_width / 2, top + LABEL * zoom + height + 38 * zoom
            canvas.middle_text(x, y, name, style.FONT_CODE, size, ink)

    def variable_size(self, text, zoom):
        return fit_size([plain(text)], style.FONT_VALUE, style.VALUE_SIZE * zoom, self.variable_width - 40)

    def draw_tag(self, canvas, top, zoom, name, size, width, age, turns):
        """The name of the loop variable, on top of the box that the loop is at."""
        turn = sum(start <= age for start in turns) - 1
        since = age - turns[turn]
        place, grow = min(turn, self.places - 1), pop(part(since, 0.2, 0.3)) if turn == 0 else 1
        x, y = self.middle(place), top + (LABEL - 24) * zoom - style.TAKEN_UP - 6
        if turn > place:  # the loop is over
            grow = 1 - part(since, 0, 0.2)
        elif turn > 0:
            go = smooth(part(since, 0, 0.35))
            x += (self.middle(place - 1) - x) * (1 - go)
            y -= 10 * sin(pi * go)
        pill(canvas, x, y, width, 42 * zoom, style.RUNNING_LINE, grow)
        if grow > 0.2:
            canvas.middle_text(x, y, name, style.FONT_VALUE, size * grow, style.BACKGROUND)

    def flights(self, step, age, turns):
        """Numbers that are flying now: (beat, variable, box, how far from 0 to 1)."""
        for beat in self.loops[step]:
            go = part(age, beat.at(self.FLY), beat.length * (self.LAND - self.FLY))
            for name, text in beat.sums.items():
                if LIT in text and 0 < go < 1:
                    yield beat, name, sum(start <= beat.start for start in turns) - 1, go

    def draw_flight(self, canvas, top, zoom, tag_width, beat, name, place, go):
        """A number flies out of its box and into the empty place in the variable."""
        text = beat.sums[name]
        before, number, _ = text.split(LIT, 2)
        size = self.variable_size(text, zoom)
        left = self.variables[self.names.index(name)] + self.variable_width / 2
        left -= text_width(plain(text), style.FONT_VALUE, size) / 2
        left += text_width(before, style.FONT_VALUE, size)
        land = left + text_width(number, style.FONT_VALUE, size) / 2

        x, y = self.middle(place), top + (LABEL + style.LIST_BOX_HEIGHT / 2) * zoom
        over = top + 20 * zoom
        around = (tag_width + text_width(number, style.FONT_VALUE, self.value_size(zoom))) / 2 + 8
        path = curve([
            (x, y - style.TAKEN_UP),
            (x + around, y - 66 * zoom),  # to the right of the name tag
            (x + around + 50, over),
            (land - 60, over),
            (land - 6, y - 44 * zoom),
            (land, y),
        ])
        x, y = path[round(smooth(go) * (len(path) - 1))]
        size = self.value_size(zoom) + (size - self.value_size(zoom)) * go
        canvas.middle_text(x, y, number, style.FONT_VALUE, size, style.RUNNING_LINE)

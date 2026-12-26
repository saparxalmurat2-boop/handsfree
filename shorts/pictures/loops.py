"""Variables as boxes, and a loop that goes over a list and changes them."""

import ast
from dataclasses import dataclass, replace
from math import pi, sin

import style
from shorts.canvas import LEFT, RIGHT, fit_size, mix, text_width
from shorts.lesson import LessonError, evaluate
from shorts.lines import curve
from shorts.pictures.lists import ListPicture, as_boxes
from shorts.pictures.parts import (
    LABEL, LIT, Cells, as_typed, box_width, lit, pill, plain, value_box,
)
from shorts.timing import flash, part, pop, smooth


def with_hole(text):
    """The sum 0 + 5 with an empty place for the number that comes out of the list."""
    if LIT not in text:
        return text
    before, number, after = text.split(LIT, 2)
    return before + lit(" " * len(number)) + after


def look_up(expression, variables, form=as_typed):
    """A value as text, or None if there is no such variable at that moment."""
    try:
        return form(evaluate(expression, variables))
    except Exception:
        return None


@dataclass
class Beat:
    """One line of code that runs in the loop."""

    start: float     # seconds after the step starts
    length: float
    line: int
    over: bool       # this is the first line after the loop
    printed: tuple   # what the line prints
    sums: dict       # how variables change, such as {"total": "0 + 5"}
    after: dict      # the variables after the line, such as {"total": "5"}
    boxes: dict      # the list after the line, or None if there is no list

    def at(self, x):
        """The second when a part of this line is done: 0 is the start, 1 the end."""
        return self.start + self.length * x


@dataclass
class Loop:
    before: dict     # the variables before the loop
    beats: list
    name: str = ""   # the variable of a for loop, such as n
    turns: tuple = ()  # the seconds when a for loop looks for its next box
    went: int = 0    # how many boxes it found


class LoopPicture(ListPicture):
    SHOWS = (*ListPicture.SHOWS, "variable", "loop")

    # How many seconds the lines of the loop get.
    NEXT = 0.5     # the loop goes to the next box
    CHANGE = 1.3   # a variable or the list changes
    OTHER = 0.5
    AFTER = 0.7    # the first line after the loop
    LONGEST = 7    # a loop that needs more time runs faster
    FASTEST = 0.3  # but nobody can follow it if it needs less than this part of its time

    # The parts of a line that changes a variable, from 0 to 1.
    FLY = 0.06     # the number leaves its box, and the variable shows "0 +  "
    LAND = 0.46    # the number is in the empty place: "0 + 5"
    NEW = 0.8      # the variable shows the result

    def __init__(self, lesson):
        self.lesson = lesson
        shown = [step for step in lesson.steps if step.show == "variable"]
        for step in shown:
            lesson.value(step.target, step.line)  # a wrong name stops here
        self.names = list(dict.fromkeys(step.target for step in shown))
        right = self.place_variables(any(step.show == "list" for step in lesson.steps))
        self.loops = {step: self.follow(step) for step in lesson.steps if step.show == "loop"}
        super().__init__(lesson, right)

    def place_variables(self, has_list):
        """Finds (left, width) of every variable. Returns where a list next to them has to end."""
        def share(much):
            count = max(1, len(self.names))
            return ((RIGHT - LEFT) * much + style.LIST_GAP) / count - style.LIST_GAP

        usual = min(style.VARIABLE_BOX, share(0.4 if has_list else 1))
        most = share(0.5 if has_list else 1)
        texts = {
            name: {look_up(name, moment.after) for moment in self.lesson.moments} - {None}
            for name in self.names
        }
        needs = {name: box_width(texts[name], usual, RIGHT - LEFT) for name in self.names}
        widths = dict.fromkeys(needs, max(needs.values(), default=usual))
        if not has_list:  # there is space, so all the values can have the same big letters
            big = [box_width(texts[name], usual, most, style.VALUE_SIZE) for name in self.names]
            widths = {name: max(width, *big) for name, width in widths.items()}
        long = [name for name, need in needs.items() if need > most]
        if long:  # a long value gets the space that the other boxes do not need
            for name, need in needs.items():
                label = text_width(name, style.FONT_CODE, style.LABEL_SIZE)
                widths[name] = min(most, max(need, label))
            free = most * len(widths) - sum(widths.values())
            for name in long:
                widths[name] += free / len(long)

        first = left = RIGHT - sum(widths.values()) - style.LIST_GAP * (len(widths) - 1) if has_list else LEFT
        self.variables = {}
        for name, width in widths.items():
            self.variables[name] = left, width
            left += width + style.LIST_GAP
        return first - style.VARIABLE_GAP if has_list and self.names else RIGHT

    # ---- What happens in the loop ------------------------------------------

    def statement(self, line):
        """The code on a line, in a form that Python can look into."""
        for node in ast.walk(ast.parse("\n".join(self.lesson.code))):
            if isinstance(node, ast.stmt) and node.lineno == line:
                return node

    def follow(self, step):
        """What really happens in the loop of a step."""
        code = self.statement(step.line)
        if not isinstance(code, (ast.For, ast.While)):
            raise LessonError(f'"show: loop" needs a line with "for" or "while", not line {step.line}')
        if code.body[0].lineno == step.line:
            raise LessonError(f"Put the inside of the loop at line {step.line} on a new line")
        earlier = self.lesson.steps[: self.lesson.steps.index(step)]
        shown = next((s for s in reversed(earlier) if s.show == "list"), None)

        beats = self.beats(step, code, shown.target if shown else None)
        before = self.lesson.moment(step.line).before
        loop = Loop({name: look_up(name, before) for name in self.names}, beats)
        if isinstance(code, ast.For):
            loop.name = ast.unparse(code.target).strip("()")
            loop.turns = [beat.start for beat in beats if beat.line == step.line]
            loop.went = sum(a.line == step.line and not b.over for a, b in zip(beats, beats[1:]))
            if not shown or loop.went > len(self.texts(shown.target, shown.line)):
                raise LessonError(f'"show: loop" needs a "show: list {ast.unparse(code.iter)}" step before it')
        return loop

    def beats(self, step, code, shown):
        """The lines that ran in the loop, and the first line after it."""
        beats, start, turn = [], 0, -1
        moments, first = self.lesson.moments, self.lesson.moment(step.line)
        for moment in moments[moments.index(first) :]:
            if moment.depth > first.depth:
                continue  # a line of a function that the loop calls
            before = {name: look_up(name, moment.before) for name in self.names}
            after = {name: look_up(name, moment.after) for name in self.names}
            old, boxes = (
                look_up(shown, variables, as_boxes) if shown else None
                for variables in (moment.before, moment.after)
            )
            sums, over = {}, not code.lineno <= moment.line <= code.body[-1].end_lineno
            if over:
                length = self.AFTER
            elif moment.line == step.line:
                length, turn = self.NEXT, turn + 1
            else:
                box = f"list({shown})[{turn}]"
                sums = {
                    name: self.fill_in(moment, code, box, name) for name in self.names
                    if after[name] not in (None, before[name])
                }
                length = self.CHANGE if sums or boxes != old else self.OTHER
            beats.append(Beat(start, length, moment.line, over, moment.printed, sums, after, boxes))
            start += length
            if over:
                break
        faster = min(1, self.LONGEST / start)
        if faster < self.FASTEST:
            raise LessonError(f"The loop at line {step.line} is too long to show. Let it run about 10 times")
        return [replace(b, start=b.start * faster, length=b.length * faster) for b in beats]

    def fill_in(self, moment, loop, box, name):
        """The right side of "total = total + n", with the real values: 0 + 5.

        `box` is the code for the value in the box that the loop is at. If this value
        is a part of the sum, it is marked with LIT, and it will fly out of its box.
        """
        node = self.statement(moment.line)
        if isinstance(node, ast.AugAssign):  # total += n
            changed, node = [node.target], ast.BinOp(node.target, node.op, node.value)
        elif isinstance(node, ast.Assign):
            changed, node = node.targets, node.value
        else:
            return ""
        if ast.unparse(ast.parse(name)) not in map(ast.unparse, changed):
            return ""  # "n > 3" changes with n, but the sum is only for n

        def names(code):
            return {part.id for part in ast.walk(code) if isinstance(part, ast.Name)}

        class Fill(ast.NodeTransformer):
            def visit_Name(self, code):  # n
                text = look_up(ast.unparse(code), moment.before)
                if text is None or text.startswith("<"):  # a function, not a value
                    return code
                by_loop = isinstance(loop, ast.For) and names(code) & names(loop.target)
                in_box = by_loop and text == look_up(box, moment.before)
                return ast.Name(lit(text) if in_box else text)

            visit_Subscript = visit_Name  # nums[i]

        text = ast.unparse(Fill().visit(node))
        width = text_width(plain(text), style.FONT_VALUE, style.SMALLEST_SIZE)
        return text if width < self.variables[name][1] - 40 else ""

    def busy(self, step):
        return self.loops[step].beats[-1].at(1) if step.show == "loop" else super().busy(step)

    def lines(self, step):
        if step.show == "loop":
            return [(beat.start, beat.line) for beat in self.loops[step].beats]
        return super().lines(step)

    def changes(self, step):
        if step.show == "loop":
            beats = self.loops[step].beats
            return [(beat.at(self.NEW), beat.boxes) for beat in beats if beat.boxes is not None]
        return super().changes(step)

    def glow(self, started):
        yield from super().glow(started)
        for step, age in started:
            for beat in self.loops[step].beats if step.show == "loop" else ():
                for place in self.lesson.in_output(*beat.printed):
                    yield *place, flash(part(age, beat.at(0.2), 0.9))

    # ---- Drawing -----------------------------------------------------------

    def running(self, started):
        """The for loop that is at the boxes now, and the seconds since it started."""
        for step, age in reversed(started):
            if step.show in ("list", "slice"):
                break
            if step.show == "loop" and self.loops[step].went:
                return self.loops[step], age
        return None, 0

    def looks(self, started):
        looks = super().looks(started)
        loop, age = self.running(started)
        if loop:
            for i, look in enumerate(looks[: loop.went]):
                if i + 1 < len(loop.turns):
                    look.dark = smooth(part(age, loop.turns[i + 1], 0.25))
                look.light = part(age, loop.turns[i] + 0.1, 0.25) * (1 - look.dark)
            for _, _, place, go in self.flights(loop, age):
                looks[place].full = pop(part(go, 0.4, 0.5))
        return looks

    def label_light(self, started):
        loop, age = self.running(started)  # the name tag of the loop needs the place
        return 1 - part(age, 0, 0.2) if loop else 1

    def draw(self, canvas, top, zoom, started):
        super().draw(canvas, top, zoom, started)
        self.draw_variables(canvas, top, zoom, started)
        loop, age = self.running(started)
        if loop:
            space = max(self.width + self.gap, style.VARIABLE_BOX)
            size = fit_size([loop.name], style.FONT_VALUE, style.TAG_SIZE * zoom, space)
            width = max(60 * zoom, text_width(loop.name, style.FONT_VALUE, size) + 28 * zoom)
            self.draw_tag(canvas, top, zoom, loop, size, width, age)
            for flight in self.flights(loop, age):
                self.draw_flight(canvas, top, zoom, width, *flight)

    def draw_variables(self, canvas, top, zoom, started):
        cells, lights = Cells(), dict.fromkeys(self.names, 0)
        for step, age in started:
            if step.show == "variable":
                cells.put(step.target, age, as_typed(self.lesson.value(step.target, step.line)))
            elif step.show in ("guess", "output"):
                cells.hide(age, {name: as_typed(self.lesson.latest(name, step.line)) for name in self.names})
            elif step.show == "loop":
                loop = self.loops[step]
                for name, text in loop.before.items():
                    if text:
                        cells.put(name, age, text)
                for beat in loop.beats:
                    for name, text in beat.sums.items():
                        if text:
                            landed = age >= beat.at(self.LAND)
                            cells.put(name, age - beat.at(self.FLY), text if landed else with_hole(text))
                        lights[name] += flash(part(age, beat.at(self.LAND), beat.length * 0.5))
                    for name, text in beat.after.items():
                        if text:
                            cells.put(name, age - beat.at(self.NEW), text)
                    if beat.over:  # the variables that this line uses light up
                        for node in ast.walk(self.statement(beat.line)):
                            if isinstance(node, ast.Name) and node.id in lights:
                                lights[node.id] = smooth(part(age, beat.at(0.1), 0.3))

        for name, (left, width) in self.variables.items():
            text, text_grow, grow = cells.look(name)
            if not grow:
                continue
            height = style.LIST_BOX_HEIGHT * zoom
            value_box(
                canvas, left, top + LABEL * zoom, width, height,
                text, self.variable_size(name, text, zoom), grow, text_grow, edge=min(1, lights[name]),
            )
            # The name is under the box, where a list has its index numbers.
            size = fit_size([name], style.FONT_CODE, style.LABEL_SIZE * zoom, width)
            ink = mix(style.BACKGROUND, style.QUIET, part(cells.past[name][0][0], 0, 0.3))
            x, y = left + width / 2, top + LABEL * zoom + height + 38 * zoom
            canvas.middle_text(x, y, name, style.FONT_CODE, size, ink)

    def variable_size(self, name, text, zoom):
        space = self.variables[name][1] - 40
        return fit_size([plain(text)], style.FONT_VALUE, style.VALUE_SIZE * zoom, space)

    def draw_tag(self, canvas, top, zoom, loop, size, width, age):
        """The name of the loop variable, on top of the box that the loop is at."""
        turn = sum(start <= age for start in loop.turns) - 1
        since, grow = age - loop.turns[turn], 1
        place = min(turn, loop.went - 1)
        x, y = self.middle(place), top + (LABEL - 24) * zoom - style.TAKEN_UP - 6
        if turn == 0:
            grow = pop(part(since, 0.2, 0.3))
        elif turn > place:  # there are no more boxes
            grow = 1 - part(since, 0, 0.2)
        else:
            go = smooth(part(since, 0, 0.35))
            x += (self.middle(place - 1) - x) * (1 - go)
            y -= 10 * sin(pi * go)
        x = min(max(x, LEFT + width / 2), RIGHT - width / 2)  # a long name next to a thin box
        pill(canvas, x, y, width, 42 * zoom, style.RUNNING_LINE, grow)
        if grow > 0.2:
            canvas.middle_text(x, y, loop.name, style.FONT_VALUE, size * grow, style.BACKGROUND)

    def flights(self, loop, age):
        """Numbers that are flying now: (beat, variable, box, how far from 0 to 1)."""
        for beat in loop.beats:
            go = part(age, beat.at(self.FLY), beat.length * (self.LAND - self.FLY))
            for name, text in beat.sums.items():
                if LIT in text and 0 < go < 1:
                    yield beat, name, sum(start <= beat.start for start in loop.turns) - 1, go

    def draw_flight(self, canvas, top, zoom, tag_width, beat, name, place, go):
        """A number flies out of its box and into the empty place in the variable."""
        text = beat.sums[name]
        before, number, _ = text.split(LIT, 2)
        size = self.variable_size(name, text, zoom)
        left, width = self.variables[name]
        left += (width - text_width(plain(text), style.FONT_VALUE, size)) / 2
        left += text_width(before, style.FONT_VALUE, size)
        land = left + text_width(number, style.FONT_VALUE, size) / 2

        x, y = self.middle(place), top + (LABEL + style.LIST_BOX_HEIGHT / 2) * zoom
        over = top + 20 * zoom
        around = (tag_width + text_width(number, style.FONT_VALUE, self.value_size(zoom))) / 2 + 8
        # A tag that is wider than the box: first straight up, away from the next number.
        up = [(x, y - 58 * zoom)] if tag_width > self.width else []
        path = curve([
            (x, y - style.TAKEN_UP), *up,
            (x + around, y - 66 * zoom),  # to the right of the name tag
            (x + around + 50, over),
            (land - 60, over),
            (land - 6, y - 44 * zoom),
            (land, y),
        ])
        x, y = path[round(smooth(go) * (len(path) - 1))]
        size = self.value_size(zoom) + (size - self.value_size(zoom)) * go
        canvas.middle_text(x, y, number, style.FONT_VALUE, size, style.RUNNING_LINE)

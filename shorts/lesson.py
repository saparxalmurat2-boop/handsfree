"""Reads a lesson file and runs its code."""

import ast
import contextlib
import copy
import io
import sys
from dataclasses import dataclass, field
from pathlib import Path

import yaml

# Every word for "show:", with an example.
SHOWS = {
    "list": "list nums",
    "index": "index nums",
    "slice": "slice nums[1:4]",
    "variable": "variable total",
    "loop": "loop",
    "dict": "dict ages",
    "change": 'change ages["Ali"]',
    "lookup": 'lookup ages["Ali"]',
    "guess": "guess",
    "output": "output",
}
MOST_LINES = 10_000  # a loop that never ends is stopped here
PLAIN = (int, float, complex, str, bytes, type(None), list, tuple, dict, set, range)
FILE = "<lesson>"


class LessonError(Exception):
    """Something in the lesson file has to be fixed."""


@dataclass(frozen=True)
class Step:
    line: int      # the running line, 1 is the first
    show: str      # one of SHOWS
    target: str    # what to show it for, such as nums[1:4]
    caption: str


@dataclass
class Moment:
    """One line of code that ran."""

    line: int
    before: dict     # the variables before the line ran
    after: dict      # the variables after it
    printed: tuple   # what it printed: from which letter to which letter of the output


@dataclass
class Lesson:
    name: str
    question: str
    code: list      # the lines of code
    steps: list
    moments: list   # what really happened, line by line
    output: list    # the lines the code really printed
    known: dict = field(default_factory=dict)

    def moment(self, line):
        """The first time that a line ran."""
        for moment in self.moments:
            if moment.line == line:
                return moment
        raise LessonError(f"Line {line} of the code never runs")

    def value(self, expression, line):
        """What an expression gives right after a line ran."""
        if (expression, line) not in self.known:
            variables = self.moment(line).after
            try:
                self.known[expression, line] = eval(expression, {}, variables)
            except Exception as error:
                raise LessonError(f'I cannot show "{expression}" at line {line}: {error}') from error
        return self.known[expression, line]

    def picked(self, target, line):
        """Which places a slice takes: nums[1:4] gives [1, 2, 3], nums[-1] gives [4].

        Also returns the place where it stops, or None if it goes to the end.
        """
        name, inside = self.split(target)
        length = len(self.value(name, line))
        if not isinstance(inside, ast.Slice):
            return [range(length)[self.value(ast.unparse(inside), line)]], None
        ends = inside.lower, inside.upper, inside.step
        start, stop, step = (self.value(ast.unparse(e), line) if e else None for e in ends)
        end = slice(start, stop, step).indices(length)[1]
        places = list(range(length)[start:stop:step])
        return places, end if stop is not None and 0 <= end < length else None

    def split(self, target):
        """Splits nums[1:4] into its name and what is inside the brackets."""
        try:
            part = ast.parse(target, mode="eval").body
            return ast.unparse(part.value), part.slice
        except (SyntaxError, AttributeError):
            raise LessonError(f'"{target}" needs brackets, such as nums[1:4] or ages["Ali"]') from None

    def in_output(self, first, end):
        """Where a part of the printed text is, as (row, first letter, end)."""
        for row, line in enumerate(self.output):
            if max(first, 0) < min(end, len(line)):
                yield row, max(first, 0), min(end, len(line))
            first, end = first - len(line) - 1, end - len(line) - 1


def first_lines(code):
    """Code can go on over several lines: {2: 1, 3: 1} says that lines 2 and 3 belong to line 1."""
    first = {}
    for node in ast.walk(ast.parse(code)):
        if isinstance(node, ast.stmt):
            end = node.body[0].lineno - 1 if hasattr(node, "body") else node.end_lineno
            first.update(dict.fromkeys(range(node.lineno, end + 1), node.lineno))
    return {line: start for line, start in first.items() if list(first.values()).count(start) > 1}


def no_input(*_):
    raise LessonError("The code cannot use input(), because nobody can type in a video")


def run(code):
    """Runs the code for real. Returns every line that ran, and the output."""
    printed, seen, world = io.StringIO(), [], {"__name__": "__main__", "input": no_input}

    def keep(variables):
        return {
            name: copy.deepcopy(value) for name, value in variables.items()
            if not name.startswith("__") and isinstance(value, PLAIN)
        }

    def watch(frame, event, _):
        if frame.f_code.co_filename != FILE:
            return None
        if event == "line":
            line = first.get(frame.f_lineno, frame.f_lineno)
            if seen and seen[-1][0] == line and line in first:
                return watch
            if len(seen) >= MOST_LINES:
                raise LessonError("The code runs too long. Is there a loop that never ends?")
            seen.append((line, keep({**world, **frame.f_locals}), len(printed.getvalue())))
        return watch

    try:
        first = first_lines(code)
        with contextlib.redirect_stdout(printed):
            sys.settrace(watch)
            try:
                exec(compile(code, FILE, "exec"), world)
            finally:
                sys.settrace(None)
    except SyntaxError as error:
        raise LessonError(f"Line {error.lineno} of the code is not correct Python: {error.msg}") from None
    except (Exception, SystemExit) as error:
        if isinstance(error, LessonError):
            raise
        line = seen[-1][0] if seen else 1
        raise LessonError(f"Line {line} of the code stopped: {type(error).__name__}: {error}") from None

    seen.append((0, keep(world), len(printed.getvalue())))
    moments = [
        Moment(line, before, after, (first, end))
        for (line, before, first), (_, after, end) in zip(seen, seen[1:])
    ]
    return moments, printed.getvalue().rstrip("\n")


def read_steps(data, lines):
    if not isinstance(data, list):
        raise LessonError('"steps:" must be a list, and every step starts with "- line:"')
    steps = []
    for number, step in enumerate(data, 1):
        step = step if isinstance(step, dict) else {}
        show, _, target = str(step.get("show", "")).partition(" ")
        if show not in SHOWS:
            raise LessonError(f'Step {number}: "show" can be {", ".join(SHOWS)}. It cannot be "{show}"')
        if " " in SHOWS[show] and not target.strip():
            raise LessonError(f'Step {number}: "show: {show}" needs more, such as "show: {SHOWS[show]}"')
        if step.get("line") not in range(1, lines + 1):
            raise LessonError(f'Step {number}: "line" must be a number from 1 to {lines}')
        if not step.get("caption"):
            raise LessonError(f'Step {number}: "caption" is missing')
        steps.append(Step(step["line"], show, target.strip(), str(step["caption"])))

    order = [step.show for step in steps if step.show in ("guess", "output")]
    guess = next((i for i, step in enumerate(steps) if step.show == "guess"), -1)
    if order != ["guess", "output"] or steps[guess + 1].show != "output":
        raise LessonError('The steps need one "show: guess", and "show: output" right after it')
    return steps


def load(path):
    path = Path(path)
    try:
        data = yaml.safe_load(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        raise LessonError("This file does not exist") from None
    except yaml.YAMLError as error:
        mark = getattr(error, "problem_mark", None)
        where = f"line {mark.line + 1} of the file" if mark else "the file"
        raise LessonError(f"I cannot read {where}. Check the quotes and the spaces there") from None
    for key in ("question", "code", "steps"):
        if not isinstance(data, dict) or not data.get(key):
            raise LessonError(f'"{key}:" is missing')

    code = str(data["code"]).rstrip()
    lines = code.split("\n")
    steps = read_steps(data["steps"], len(lines))
    moments, output = run(code)
    if not output:
        raise LessonError("The code prints nothing, so there is no answer to guess")
    return Lesson(path.stem, str(data["question"]), lines, steps, moments, output.split("\n"))

"""Reads a lesson file and runs its code."""

import ast
import contextlib
import copy
import io
import sys
from dataclasses import dataclass
from pathlib import Path

import yaml

SHOWS = ("list", "index", "slice", "guess", "output")
MOST_LINES = 10_000  # a loop that never ends is stopped here
PLAIN = (int, float, complex, str, bytes, type(None), list, tuple, dict, set, range)
FILE = "<lesson>"


class LessonError(Exception):
    """Something in the lesson file has to be fixed."""


@dataclass
class Step:
    line: int      # the running line, 1 is the first
    show: str      # one of SHOWS
    target: str    # what to show it for, such as nums[1:4]
    caption: str


@dataclass
class Moment:
    """One line of code that ran."""

    line: int
    before: dict   # the variables before the line ran
    after: dict    # the variables after it
    printed: str   # everything printed so far


@dataclass
class Lesson:
    name: str
    question: str
    code: list      # the lines of code
    steps: list
    moments: list   # what really happened, line by line
    output: list    # the lines the code really printed

    def moment(self, line):
        """The first time that a line ran."""
        for moment in self.moments:
            if moment.line == line:
                return moment
        raise LessonError(f"Line {line} of the code never runs")

    def value(self, expression, line):
        """What an expression gives right after a line ran."""
        try:
            return eval(expression, {}, self.moment(line).after)
        except LessonError:
            raise
        except Exception as error:
            raise LessonError(f'I cannot show "{expression}" at line {line}: {error}') from error

    def picked(self, target, line):
        """Which places a slice takes: nums[1:4] gives [1, 2, 3].

        Also returns the place where it stops, or None if it goes to the end.
        """
        try:
            part = ast.parse(target, mode="eval").body
            name, cut = ast.unparse(part.value), part.slice
            ends = [cut.lower, cut.upper, cut.step]
        except (SyntaxError, AttributeError):
            raise LessonError(f'"slice {target}" should look like "slice nums[1:4]"') from None
        start, stop, step = (self.value(ast.unparse(e), line) if e else None for e in ends)
        length = len(self.value(name, line))
        places = list(range(length)[start:stop:step])
        end = slice(start, stop, step).indices(length)[1]
        return places, end if stop is not None and 0 <= end < length else None


def run(code):
    """Runs the code for real. Returns every line that ran, and the output."""
    printed, seen, world = io.StringIO(), [], {"__name__": "__main__"}

    def keep(variables):
        return {
            name: copy.deepcopy(value) for name, value in variables.items()
            if not name.startswith("__") and isinstance(value, PLAIN)
        }

    def watch(frame, event, _):
        if frame.f_code.co_filename != FILE:
            return None
        if event == "line":
            if len(seen) >= MOST_LINES:
                raise LessonError("The code runs too long. Is there a loop that never ends?")
            seen.append((frame.f_lineno, keep({**world, **frame.f_locals}), printed.getvalue()))
        return watch

    try:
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

    seen.append((0, keep(world), printed.getvalue()))
    moments = [
        Moment(line, before, after, text)
        for (line, before, _), (_, after, text) in zip(seen, seen[1:])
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
        raise LessonError(f"The file is not correct YAML. {error}") from None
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

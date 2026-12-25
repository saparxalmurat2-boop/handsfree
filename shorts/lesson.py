"""Reads a lesson file and runs its code."""

import ast
import contextlib
import io
from dataclasses import dataclass
from pathlib import Path

import yaml

SHOWS = ("list", "index", "guess", "output", "slice")


class LessonError(Exception):
    """Something in the lesson file has to be fixed."""


@dataclass
class Step:
    line: int      # the running line, 1 is the first
    show: str      # one of SHOWS
    target: str    # what to show it for, such as nums[1:4]
    caption: str


@dataclass
class Lesson:
    name: str
    question: str
    code: list       # the lines of code
    steps: list
    output: list     # the lines the code really printed
    variables: dict  # the variables the code really made

    def value(self, expression):
        return eval(expression, dict(self.variables))

    def picked(self, target):
        """Which places a slice takes: nums[1:4] gives [1, 2, 3].

        Also returns the place where it stops, or None if it goes to the end.
        """
        try:
            part = ast.parse(target, mode="eval").body
            name, cut = ast.unparse(part.value), part.slice
            ends = [cut.lower, cut.upper, cut.step]
        except (SyntaxError, AttributeError):
            raise LessonError(f'"slice {target}" should look like: slice nums[1:4]') from None
        start, stop, step = (self.value(ast.unparse(e)) if e else None for e in ends)
        length = len(self.value(name))
        places = list(range(length)[start:stop:step])
        end = slice(start, stop, step).indices(length)[1]
        return places, end if stop is not None and 0 <= end < length else None


def run(code):
    """Run the code for real. Returns what it printed and its variables."""
    printed, variables = io.StringIO(), {"__name__": "__main__"}
    try:
        with contextlib.redirect_stdout(printed):
            exec(compile(code, "lesson", "exec"), variables)
    except Exception as error:
        raise LessonError(f"The code stopped: {type(error).__name__}: {error}") from error
    return printed.getvalue(), variables


def load(path):
    path = Path(path)
    data = yaml.safe_load(path.read_text(encoding="utf-8"))
    for key in ("question", "code", "steps"):
        if not isinstance(data, dict) or not data.get(key):
            raise LessonError(f'The lesson needs "{key}:"')

    code = data["code"].rstrip()
    lines = code.split("\n")
    steps = []
    for number, step in enumerate(data["steps"], 1):
        show, _, target = str(step.get("show", "")).partition(" ")
        if show not in SHOWS:
            raise LessonError(f"Step {number}: show can be {', '.join(SHOWS)}, not {show!r}")
        if step.get("line") not in range(1, len(lines) + 1):
            raise LessonError(f"Step {number}: line must be a number from 1 to {len(lines)}")
        steps.append(Step(step["line"], show, target.strip(), str(step.get("caption", ""))))

    printed, variables = run(code)
    return Lesson(
        path.stem, str(data["question"]), lines, steps, printed.rstrip("\n").split("\n"), variables
    )

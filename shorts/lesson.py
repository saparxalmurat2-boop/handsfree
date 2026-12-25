"""Reads a lesson file and runs its code."""

import ast
import contextlib
import copy
import io
import re
import sys
import traceback
from collections.abc import Iterator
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
    say: str = ""  # what the voice says


@dataclass
class Moment:
    """One line of code that ran."""

    line: int
    depth: int       # 0 in the main code, 1 in a function that it calls, and so on
    printed: tuple   # what it printed: from which letter to which letter of the output
    before: dict     # the variables before the line ran
    after: dict = field(default_factory=dict)  # the variables after it


@dataclass
class Lesson:
    name: str
    question: str
    code: list      # the lines of code
    steps: list
    moments: list   # what really happened, line by line
    output: list    # the lines the code really printed
    known: dict = field(default_factory=dict)

    def sentences(self):
        """Everything the voice says, or nothing if this lesson has no voice."""
        says = [step.say for step in self.steps if step.say]
        return says and [self.question, *says]

    def moment(self, line):
        """The first time that a line ran."""
        for moment in self.moments:
            if moment.line == line:
                return moment
        raise LessonError(f"Line {line} of the code never runs")

    def value(self, expression, line):
        """What an expression gives right after a line ran."""
        if (expression, line) not in self.known:
            moment = self.moment(line)
            try:
                self.known[expression, line] = evaluate(expression, moment.after)
            except Exception as error:
                raise LessonError(f'I cannot show "{expression}" at line {line}: {error}') from error
        return self.known[expression, line]

    def latest(self, expression, line):
        """Like value. But if a function had this variable and is done, its last value."""
        key = expression, line, "latest"
        if key not in self.known:
            for moment in (self.moment(line), *reversed(self.moments)):
                try:
                    self.known[key] = evaluate(expression, moment.after)
                    break
                except Exception:
                    continue
        return self.known[key]

    def picked(self, target, line):
        """Which places a slice takes: nums[1:4] gives [1, 2, 3], nums[-1] gives [4].

        Also returns the place where it stops, or None if it goes to the end.
        """
        name, inside = self.split(target)
        self.value(target, line)  # a wrong index, such as nums[9], stops here
        length = len(self.value(name, line))
        if not isinstance(inside, ast.Slice):
            return [range(length)[self.value(ast.unparse(inside), line)]], None
        ends = inside.lower, inside.upper, inside.step
        start, stop, step = (self.value(ast.unparse(e), line) if e else None for e in ends)
        end = slice(start, stop, step).indices(length)[1]
        places = list(range(length)[start:stop:step])
        return places, end if stop is not None and 0 <= end < length else None

    def from_the_end(self, target, line):
        """The places that the code counts from the end: nums[-1] gives {4: -1}."""
        name, inside = self.split(target)
        length = len(self.value(name, line))
        ends = (inside.lower, inside.upper) if isinstance(inside, ast.Slice) else (inside,)
        typed = [self.value(ast.unparse(end), line) for end in ends if end]
        return {length + number: number for number in typed if isinstance(number, int) and number < 0}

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


def evaluate(expression, variables):
    """The value of an expression, such as nums[0] or zip(names, ages)."""
    value = eval(expression, dict(variables))
    return list(value) if isinstance(value, Iterator) else value


def run(code):
    """Runs the code for real. Returns every line that ran, and the output."""
    printed, moments, running, count = io.StringIO(), [], {}, 0
    world = {"__name__": "__main__", "input": no_input}

    def variables(frame):
        return {
            name: copy.deepcopy(value) for name, value in {**world, **frame.f_locals}.items()
            if not name.startswith("__") and isinstance(value, PLAIN)
        }

    def watch(frame, event, _):
        nonlocal count
        name, moment, here = frame.f_code.co_name, running.get(frame), printed.tell()
        if frame.f_code.co_filename != FILE or (name[0] == "<" and name != "<module>"):
            return None  # not in the lesson, or a small part of a line, such as a lambda
        if event == "line":
            count += 1
            if len(moments) > MOST_LINES or count > 100 * MOST_LINES:
                raise LessonError("The code runs too long. Is there a loop that never ends?")
            line = first.get(frame.f_lineno, frame.f_lineno)
            if moment and moment.line == line:
                return watch  # the same line goes on, as in [n * n for n in nums]
        if moment and event in ("line", "return"):
            moment.after, moment.printed = variables(frame), (moment.printed[0], here)
            del running[frame]
        if event == "line":
            running[frame] = Moment(line, len(running), (here, here), variables(frame))
            moments.append(running[frame])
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
    except LessonError:
        raise
    except (Exception, SystemExit) as error:
        frames = traceback.extract_tb(error.__traceback__)
        line = [frame.lineno for frame in frames if frame.filename == FILE][-1]
        raise LessonError(f"Line {line} of the code stopped: {type(error).__name__}: {error}") from None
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
        if "say" in step and not str(step["say"] or "").strip():
            raise LessonError(f'Step {number}: "say" is empty. Write a sentence, or take this line out')
        say = str(step.get("say", "")).strip()
        steps.append(Step(step["line"], show, target.strip(), str(step["caption"]), say))

    order = [step.show for step in steps if step.show in ("guess", "output")]
    guess = next((i for i, step in enumerate(steps) if step.show == "guess"), -1)
    if order != ["guess", "output"] or steps[guess + 1].show != "output":
        raise LessonError('The steps need one "show: guess", and "show: output" right after it')
    return steps


def load(path):
    path = Path(path)
    try:
        text = path.read_text(encoding="utf-8")
        if re.search(r"^code:\s*$", text, re.MULTILINE):
            raise LessonError('Write "code: |" and not only "code:". The | keeps the lines apart')
        data = yaml.safe_load(text)
    except FileNotFoundError:
        raise LessonError("This file does not exist") from None
    except UnicodeDecodeError:
        raise LessonError("I cannot read this file. Save it as UTF-8 in your editor") from None
    except yaml.YAMLError as error:
        mark = getattr(error, "problem_mark", None)
        where = f"line {mark.line + 1} of the file" if mark else "the file"
        raise LessonError(f"I cannot read {where}. Check the quotes and the spaces there") from None
    for key in ("question", "code", "steps"):
        if not isinstance(data, dict) or not data.get(key):
            raise LessonError(f'"{key}:" is missing')

    code = str(data["code"]).rstrip().expandtabs(4)
    lines = code.split("\n")
    steps = read_steps(data["steps"], len(lines))
    moments, output = run(code)
    if not output:
        raise LessonError("The code prints nothing, so there is no answer to guess")
    return Lesson(path.stem, str(data["question"]), lines, steps, moments, output.split("\n"))

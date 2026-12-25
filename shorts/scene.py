"""Draws one picture of a lesson.

From top to bottom: the question and Py, the code, the list, the caption and
the output. All colours and sizes come from style.py.
"""

from pygments.lexers import PythonLexer
from pygments.token import Comment, Keyword, Name, Number, Operator, String

import style
from shorts import py_snake
from shorts.canvas import Canvas, cap_height, fit_size, font, mix, text_width

# Text stays between these lines.
LEFT = style.SAFE_LEFT
RIGHT = style.WIDTH - style.SAFE_RIGHT
TOP = style.SAFE_TOP
BOTTOM = style.HEIGHT - style.SAFE_BOTTOM


def two_lines(text):
    """Splits the question into two lines of about the same length."""
    words = text.split()
    ways = [(" ".join(words[:i]), " ".join(words[i:])) for i in range(1, len(words))]
    return min(ways, key=lambda way: max(map(len, way)), default=[text])


def draw_question(canvas, question):
    lines, name = two_lines(question), style.FONT_QUESTION
    size = fit_size(lines, name, style.QUESTION_SIZE, style.QUESTION_WIDTH)
    first = TOP - font(name, size).getbbox(lines[0], anchor="ls")[1]
    for i, line in enumerate(lines):
        canvas.text(LEFT, first + i * size * 1.14, line, name, size, style.TEXT)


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


def write_code(canvas, code, x, top, size, colours):
    name = style.FONT_CODE
    base = top + (style.LINE_HEIGHT + cap_height(name, size)) / 2
    at = x
    for token, text in PythonLexer(stripnl=False).get_tokens("\n".join(code)):
        for i, part in enumerate(text.split("\n")):
            if i:
                base, at = base + style.LINE_HEIGHT, x
            if part:
                canvas.text(at, base, part, name, size, colours[colour_name(token)])
                at += text_width(part, name, size)


def draw_code(canvas, code, running):
    """The code box, the running line and Py. Returns where the box ends."""
    top = TOP + style.QUESTION_HEIGHT
    bottom = top + 2 * style.PADDING + style.LINE_HEIGHT * len(code)
    line_top = top + style.PADDING + style.LINE_HEIGHT * (running - 1)
    size = fit_size(code, style.FONT_CODE, style.CODE_SIZE, RIGHT - LEFT - 2 * style.INSET)
    place = LEFT + style.INSET, top + style.PADDING, size

    canvas.box(LEFT, top, RIGHT, bottom, style.CORNER, style.PANEL)
    write_code(canvas, code, *place, style.CODE)

    # A yellow page has the same code in dark letters. We see the page only
    # through the bar, so the letters change exactly at the edge of the bar.
    page = Canvas(colour=style.RUNNING_LINE)
    write_code(page, code, *place, style.CODE_ON_RUNNING_LINE)
    canvas.box(LEFT + 12, line_top + 2, RIGHT - 12, line_top + style.LINE_HEIGHT - 2, 16, page)

    py_snake.draw(canvas, RIGHT, top, line_top + style.LINE_HEIGHT / 2)
    return bottom


def draw_list(canvas, top, name, values, taken=None, stop=None):
    """A list as boxes with index numbers. Returns where the drawing ends.

    `taken` are the places that a slice takes, `stop` is where it stops.
    """
    canvas.text(LEFT, top + 26, name, style.FONT_CODE, style.LABEL_SIZE, style.QUIET)
    top += 58
    room = (RIGHT - LEFT - style.LIST_GAP * (len(values) - 1)) / len(values)
    width, height = min(style.LIST_BOX, room), style.LIST_BOX_HEIGHT
    size = fit_size(values, style.FONT_VALUE, style.VALUE_SIZE, width - 20)
    index_y = top + height + 38

    for i, value in enumerate(values):
        left = LEFT + i * (width + style.LIST_GAP)
        middle = left + width / 2
        on = taken is not None and i in taken
        off = taken is not None and i not in taken
        box_top = top - style.TAKEN_UP if on else top
        place = left, box_top, left + width, box_top + height, style.LIST_CORNER

        colour = mix(style.BOX, style.BACKGROUND, style.FADE if off else 0)
        canvas.box(*place, colour)
        if on:
            canvas.box(*place, style.RUNNING_LINE, border=style.TAKEN_EDGE)
        ink = mix(style.TEXT, colour, style.FADE * 0.75 if off else 0)
        canvas.middle_text(middle, box_top + height / 2, value, style.FONT_VALUE, size, ink)

        ink = style.RUNNING_LINE if on else style.QUIET
        pill = middle - 34, index_y - 26, middle + 34, index_y + 26, 26
        if on and i == taken[0]:
            canvas.box(*pill, style.RUNNING_LINE)
            ink = style.BACKGROUND
        elif i == stop:
            canvas.box(*pill, style.LEFT_OUT, border=4)
            ink = style.LEFT_OUT
        canvas.middle_text(middle, index_y, str(i), style.FONT_VALUE, style.INDEX_SIZE, ink)
    return index_y + 26


def draw_output(canvas, lines):
    """The output box. Returns where it starts."""
    top = BOTTOM - style.OUTPUT_HEIGHT
    middle = (top + BOTTOM) / 2
    canvas.box(LEFT, top, RIGHT, BOTTOM, style.CORNER, style.OUTPUT)
    canvas.box(LEFT, top, RIGHT, BOTTOM, style.CORNER, style.BORDER, border=3)

    left, name, size = LEFT + style.INSET, style.FONT_CAPTION, style.LABEL_SIZE
    canvas.text(left, middle + cap_height(name, size) / 2, style.OUTPUT_LABEL, name, size, style.QUIET)
    left += text_width(style.OUTPUT_LABEL, name, size) + 32

    name = style.FONT_VALUE
    size = fit_size(lines, name, style.OUTPUT_SIZE, RIGHT - style.INSET - left)
    canvas.text(left, middle + cap_height(name, size) / 2, lines[0], name, size, style.TEXT)
    return top


def draw_caption(canvas, caption, top, bottom):
    name = style.FONT_CAPTION
    size = fit_size([caption], name, style.CAPTION_SIZE, RIGHT - LEFT)
    canvas.text(LEFT, (top + bottom + cap_height(name, size)) / 2, caption, name, size, style.TEXT)


def draw_still(lesson):
    """The picture at the end of a slice lesson, with everything on the screen."""
    canvas = Canvas()
    last = lesson.steps[-1]
    name = last.target.split("[")[0]
    values = [repr(value) for value in lesson.value(name)]

    draw_question(canvas, lesson.question)
    code_end = draw_code(canvas, lesson.code, last.line)
    list_end = draw_list(canvas, code_end + style.GAP, name, values, *lesson.picked(last.target))
    output_top = draw_output(canvas, lesson.output)
    draw_caption(canvas, last.caption, list_end, output_top)
    return canvas

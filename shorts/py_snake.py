"""Py, the snake.

The body is one curved line with a changing thickness. Py lies on top of the
code box, looks at the running line and points at it with the tail.
"""

from math import hypot, pi, sin

import style
from shorts.timing import flash, part, smooth

GAP = 4       # pixels between the points of a curve
EDGE = 4      # dark edge that keeps Py apart from what is behind
TURN = -0.14  # how much the head leans
EGG = 0.12    # the nose is a bit thinner than the back of the head


def curve(corners, gap=GAP):
    """A smooth line through the corners, as points `gap` pixels apart."""
    p = [corners[0], *corners, corners[-1]]
    fine = []
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        for i in range(12):
            t = i / 12
            fine.append(tuple(
                0.5 * (2 * b[k] + (c[k] - a[k]) * t
                       + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t ** 2
                       + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)
                for k in (0, 1)
            ))
    fine.append(corners[-1])
    points, at = [fine[0]], gap
    for (x0, y0), (x1, y1) in zip(fine, fine[1:]):
        length = hypot(x1 - x0, y1 - y0)
        while at <= length:
            points.append((x0 + (x1 - x0) * at / length, y0 + (y1 - y0) * at / length))
            at += gap
        at -= length
    return points


class Tube:
    """A thick line. `thickness` gives the half width at each point."""

    def __init__(self, points, thickness):
        self.ribs = []
        for i, (x, y) in enumerate(points):
            (x0, y0), (x1, y1) = points[max(i - 1, 0)], points[min(i + 1, len(points) - 1)]
            length = hypot(x1 - x0, y1 - y0) or 1
            self.ribs.append((x, y, (x1 - x0) / length, (y1 - y0) / length, thickness(i)))

    def at(self, i, side, more=0, bend=0):
        """A point across the line: side -1 is Py's back, 0 the middle, 1 the belly."""
        x, y, dx, dy, half = self.ribs[i]
        half += more
        ahead = bend * half * (1 - side * side)
        return x - dy * half * side + dx * ahead, y + dx * half * side + dy * ahead

    def draw(self, canvas, fill, back=-1, belly=1, more=0):
        one = [self.at(i, back, more) for i in range(len(self.ribs))]
        other = [self.at(i, belly, more) for i in range(len(self.ribs))]
        canvas.polygons(list(zip(one, one[1:], other[1:], other)), fill)

    def cap(self, canvas, i, fill, more=0):
        x, y, _, _, half = self.ribs[i]
        canvas.oval(x, y, half + more, half + more, fill)

    def stripe(self, canvas, i, width, fill, back=-1, belly=1):
        """A stripe across the line, a bit round like on a real body."""
        sides = [back + (belly - back) * k / 8 for k in range(9)]
        canvas.polygons([
            [self.at(i, s, bend=0.3) for s in sides]
            + [self.at(i + width, s, bend=0.3) for s in reversed(sides)]
        ], fill)


def stroke(canvas, corners, half, fill):
    """A thin curved line with round ends."""
    line = Tube(curve(corners), lambda i: half)
    line.draw(canvas, fill)
    line.cap(canvas, 0, fill)
    line.cap(canvas, -1, fill)


def draw(canvas, right, top, line_y, t, taps, guess, answer):
    """Py at t seconds.

    `right`, `top` is the corner of the code box that Py lies on. Py taps the
    line at the times in `taps`, looks at the viewer from `guess` to `answer`,
    and then is happy.
    """
    happy = part(t, answer, 1.4)
    hop = 18 * abs(sin(2 * pi * happy)) * (1 - happy)
    breath = 3 * sin(2 * pi * t / 2.4)
    up = hop + breath
    pull = sum(20 * abs(sin(2 * pi * x)) * (1 - x) for x in (part(t - tap, 0.2, 0.55) for tap in taps))

    points = curve([
        (right - 88, top - 150 - up),
        (right - 80, top - 114 - up),
        (right - 103, top - 74 - up * 0.4),
        (right - 94, top - 36),
        (right - 56, top - 23),
        (right - 24, top - 48),
        (right + 2, top - 82 + breath),
        (right + 38, top - 84 + breath),
        (right + 57, top - 48),
        (right + 54, (top - 48 + line_y - 34) / 2),
        (right + 47 + pull * 0.4, line_y - 34),
        (right + 22 + pull * 0.8, line_y - 4),
        (right - 24 + pull, line_y),
    ])
    last = len(points) - 1
    body = Tube(points, lambda i: 23 - 18 * max(0, 1 - (last - i) * GAP / 220) ** 1.3)

    # The dark edge of the whole snake first, then the snake itself.
    head = right - 104, top - 176 - up
    body.draw(canvas, style.BACKGROUND, more=EDGE)
    body.cap(canvas, -1, style.BACKGROUND, more=EDGE)
    draw_tongue(canvas, *head, 1 - 0.75 * flash(part(t % 2.7, 1.8, 0.35)))
    canvas.oval(*head, 70 + EDGE, 52 + EDGE, style.BACKGROUND, TURN, EGG)

    body.draw(canvas, style.PY_BODY)
    body.cap(canvas, -1, style.PY_BODY)
    body.draw(canvas, style.PY_BELLY, back=0.42)
    body.stripe(canvas, 4, 5, style.PY_STRIPE)  # shadow under the head
    for i in range(16, last - 14, 9):
        body.stripe(canvas, i, 3, style.PY_STRIPE, belly=0.2)

    draw_face(canvas, *head)
    if t >= answer and happy < 1:
        draw_closed_eyes(canvas, *head, bend=1)
    elif t % 3.3 > 3.17:
        draw_closed_eyes(canvas, *head, bend=-0.5)  # a blink
    else:
        at_viewer = smooth(part(t, guess, 0.25)) - smooth(part(t, answer, 0.25))
        draw_eyes(canvas, *head, (right - 520, line_y), at_viewer)


def draw_tongue(canvas, x, y, out):
    def at(dx, dy):
        return x - 58 - (dx - 58) * out, y + dy
    stroke(canvas, [(x - 50, y + 18), at(78, 26), at(96, 24)], 3.5, style.PY_TONGUE)
    for end in (14, 34):
        stroke(canvas, [at(96, 24), at(112, end)], 3.2, style.PY_TONGUE)


def draw_face(canvas, x, y):
    canvas.oval(x, y, 70, 52, style.PY_BODY, TURN, EGG)
    canvas.oval(x + 30, y + 18, 13, 8, style.PY_CHEEK, TURN)
    smile = [(x - 48, y + 18), (x - 34, y + 28), (x - 14, y + 29), (x + 4, y + 19)]
    stroke(canvas, smile, 2.6, style.PY_PUPIL)


def draw_eyes(canvas, x, y, look_at, at_viewer):
    for eye_x, eye_y, size in ((x - 30, y - 16, 18), (x + 12, y - 21, 22)):
        dx, dy = look_at[0] - eye_x, look_at[1] - eye_y
        away = (1 - at_viewer) / hypot(dx, dy)
        px, py = eye_x + dx * away * size * 0.36, eye_y + dy * away * size * 0.4
        canvas.oval(eye_x, eye_y, size, size * 1.1, style.PY_EYE)
        canvas.oval(px, py, size * 0.55, size * 0.6, style.PY_PUPIL)
        canvas.oval(px + size * 0.18, py - size * 0.22, size * 0.17, size * 0.17, style.PY_EYE)


def draw_closed_eyes(canvas, x, y, bend):
    """Happy eyes bend up, a blink bends down."""
    for eye_x, eye_y, size in ((x - 30, y - 14, 17), (x + 12, y - 19, 20)):
        arc = [
            (eye_x + size * side, eye_y - size * high * bend)
            for side, high in ((-0.85, -0.4), (-0.5, 0.3), (0, 0.55), (0.5, 0.3), (0.85, -0.4))
        ]
        stroke(canvas, arc, 3.2, style.PY_PUPIL)

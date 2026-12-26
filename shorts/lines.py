"""Curved lines. Py is made of them."""

from math import hypot


def curve(corners, gap=4):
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
        if len(one) > 1:  # a very short line is only a dot, and has no sides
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

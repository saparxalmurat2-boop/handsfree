"""Finds text that is cut off or lies on other text."""

from shorts.canvas import BOTTOM, LEFT, RIGHT, TOP


def problems(canvas):
    texts = [text for text in canvas.texts if text[0].strip()]
    for text, left, top, right, bottom in texts:
        # On the left it may be a bit more, because a small j starts before its place.
        if left < LEFT - 5 or top < TOP - 1 or right > RIGHT + 1 or bottom > BOTTOM + 1:
            yield f'"{text}" is outside the safe zone'
    for i, (text, left, top, right, bottom) in enumerate(texts):
        for other, left2, top2, right2, bottom2 in texts[i + 1 :]:
            if min(right, right2) - max(left, left2) > 1 and min(bottom, bottom2) - max(top, top2) > 1:
                yield f'"{text}" and "{other}" lie on each other'

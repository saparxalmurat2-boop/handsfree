"""When things happen. All times are in seconds."""

from math import pi, sin

import style
from shorts.lesson import LessonError

PAUSE = 0.5   # after an animation, before the next step
BREATH = 0.1  # before and after a sentence of the voice


def part(age, start, length):
    """How much of a movement is done: 0 before it starts, 1 after it ends."""
    return min(1.0, max(0.0, (age - start) / length))


def smooth(x):
    """Slow at the start and at the end."""
    return x * x * (3 - 2 * x)


def pop(x):
    """Goes a bit too far and comes back."""
    return 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2


def flash(x):
    """Up, and down again."""
    return sin(pi * x)


def step_lengths(steps, busy, spoken=None):
    """How long the start of the video and then each step stay on the screen.

    A step gets the time to read its caption, to finish its animation and to say its
    sentence. `busy` says how long each animation is, and `spoken` how long the voice
    needs for the question and for each step. Then the video is made longer or shorter
    so that it fits between SHORTEST and LONGEST. The guess always keeps its time.
    """
    spoken = [seconds and seconds + 2 * BREATH for seconds in spoken or [0] * (len(steps) + 1)]
    intro = round(max(style.INTRO, spoken[0]) * style.FPS) / style.FPS
    least, wish = [], []
    for step, needs, speech in zip(steps, busy, spoken[1:]):
        if step.show == "guess":
            if speech > style.GUESS:
                raise LessonError(
                    f'The voice needs {speech:.1f} seconds for "{step.say}", but there are only '
                    f"{style.GUESS} seconds to guess. Say less there"
                )
            least.append(style.GUESS)
            wish.append(style.GUESS)
        else:
            least.append(max(needs + PAUSE, speech))
            wish.append(max(least[-1], 0.6 + len(step.caption) / style.LETTERS_PER_SECOND))
    wish[-1] += style.LAST_LOOK

    total = intro + sum(wish)
    if total > style.LONGEST:
        spare = sum(wish) - sum(least)
        cut = (total - style.LONGEST) / spare if spare else 2
        if cut > 1:
            raise LessonError(
                f"This lesson needs {intro + sum(least):.0f} seconds, but a video can have "
                f"{style.LONGEST}. Take out a step or make the code shorter" + " or say less" * any(spoken)
            )
        wish = [w - (w - l) * cut for w, l in zip(wish, least)]
    elif total < style.SHORTEST:
        extra = (style.SHORTEST - total) / sum(step.show != "guess" for step in steps)
        wish = [w + (step.show != "guess") * extra for w, step in zip(wish, steps)]

    lengths = [round(w * style.FPS) / style.FPS for w in wish]
    total = intro + sum(lengths)
    lengths[-1] += min(max(total, style.SHORTEST), style.LONGEST) - total
    return [intro, *lengths]

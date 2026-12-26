"""The pictures between the code and the caption. Each file has one kind."""

from shorts.lesson import LessonError
from shorts.pictures.dicts import DictPicture
from shorts.pictures.lists import ListPicture
from shorts.pictures.loops import LoopPicture
from shorts.pictures.parts import Picture

KINDS = (Picture, ListPicture, LoopPicture, DictPicture)


def picture_for(lesson):
    """The kind of picture that can show all steps of a lesson."""
    shows = {step.show for step in lesson.steps} - {"guess", "output"}
    for kind in KINDS:
        if shows <= set(kind.SHOWS):
            return kind(lesson)
    raise LessonError(f"One lesson cannot show all of these: {', '.join(sorted(shows))}")

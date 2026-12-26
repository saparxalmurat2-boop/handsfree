"""Turns a lesson file into a vertical YouTube Short.

    python make.py lessons/slicing.yaml            makes out/slicing.mp4
    python make.py lessons/slicing.yaml --preview  makes out/slicing_preview.png

How to add a lesson: lessons/README.md
"""

import argparse
import sys
from pathlib import Path

try:
    from shorts import video
    from shorts.lesson import LessonError, load
    from shorts.scene import Scene
    from shorts.voice import load_voice
except ModuleNotFoundError as error:
    sys.exit(f"{error.name} is not installed. Run: pip install -r requirements.txt")

HERE = Path(__file__).resolve().parent
OUT = HERE / "out"
VOICE = HERE / "voice"  # one recording for each lesson, such as voice/slicing.mp3


def main():
    parser = argparse.ArgumentParser(description="Turns a lesson file into a vertical YouTube Short.")
    parser.add_argument("lesson", help="the lesson file, such as lessons/slicing.yaml")
    parser.add_argument(
        "--preview", action="store_true",
        help="make one picture with 9 moments of the video, without the full render",
    )
    arguments = parser.parse_args()
    sys.stdout.reconfigure(errors="replace")  # some old terminals cannot show every letter

    OUT.mkdir(exist_ok=True)
    try:
        lesson = load(arguments.lesson)
        voice = load_voice(lesson, VOICE)
        scene = Scene(lesson, voice)
        if arguments.preview:
            path = OUT / f"{lesson.name}_preview.png"
            found = video.save_preview(scene, path)
        else:
            path = OUT / f"{lesson.name}.mp4"
            found = video.save_video(scene, path)
    except (LessonError, OSError) as error:
        sys.exit(f"{arguments.lesson}: {error}")

    print(f"Saved {path} ({scene.end:.1f} seconds)")
    for problem, time in found.items():
        print(f"Please fix, at {time:.1f} s: {problem}")
    if lesson.sentences() and not voice and not arguments.preview:
        VOICE.mkdir(exist_ok=True)
        print(f"The video has no sound yet. Record these lines, wait one second after each, and save "
              f"them as {VOICE / lesson.name}.mp3 (m4a and wav work too):", *lesson.sentences(), sep="\n    ")


if __name__ == "__main__":
    main()

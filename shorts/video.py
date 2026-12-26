"""Saves the video, or one picture with 9 moments of it."""

import contextlib
import subprocess
import sys

import imageio_ffmpeg
from PIL import Image

import style
from shorts.canvas import Canvas
from shorts.check import problems


def save_video(scene, path):
    """Returns the problems it found: {what is wrong: the first time, in seconds}."""
    total, found = round(scene.end * style.FPS), {}
    unfinished, sound = path.with_suffix(".part.mp4"), path.with_suffix(".part.wav")
    hear, speak = [], []
    if scene.voice:
        scene.voice.save(sound, scene.speaks, scene.end)
        hear, speak = ["-i", str(sound)], scene.voice.for_ffmpeg()
    command = [
        imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-loglevel", "error",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{style.WIDTH}x{style.HEIGHT}",
        "-r", str(style.FPS), "-i", "-", *hear,
        # The settings YouTube asks for. Without bt709 the colours change a little.
        "-vf", "scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd,format=yuv420p,"
        "setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709",
        "-c:v", "libx264", "-preset", "medium", "-crf", "16",
        "-g", str(style.FPS // 2), "-bf", "2", *speak, "-movflags", "+faststart", str(unfinished),
    ]
    encoder = subprocess.Popen(command, stdin=subprocess.PIPE)
    try:
        for number in range(total):
            t = number / style.FPS
            canvas = scene.draw(t)
            for problem in problems(canvas):
                found.setdefault(problem, t)
            encoder.stdin.write(canvas.image.tobytes())
            if number % 15 == 0 or number == total - 1:
                print(f"\r{100 * (number + 1) // total}%", end="", file=sys.stderr, flush=True)
        encoder.stdin.close()
        if encoder.wait():
            raise OSError("ffmpeg could not save the video")
        unfinished.replace(path)
    finally:  # when something went wrong, this leaves no half a video
        print(file=sys.stderr)
        with contextlib.suppress(OSError):
            encoder.stdin.close()
        encoder.wait()
        unfinished.unlink(missing_ok=True)
        sound.unlink(missing_ok=True)
    return found


def save_preview(scene, path):
    """9 moments, from the first picture of the video to the last."""
    width, height, gap, label = style.WIDTH * 2 // 5, style.HEIGHT * 2 // 5, 24, 40
    sheet = Canvas(3 * width + 4 * gap, 3 * (height + label) + 4 * gap, "#475569")
    last, found = round(scene.end * style.FPS) - 1, {}
    for i in range(9):
        t = round(last * i / 8) / style.FPS
        canvas = scene.draw(t)
        for problem in problems(canvas):
            found.setdefault(problem, t)
        x, y = gap + (width + gap) * (i % 3), gap + (height + label + gap) * (i // 3)
        sheet.text(x, y + 28, f"{t:.1f} s", style.FONT_CAPTION, 28, style.TEXT)
        sheet.image.paste(canvas.image.resize((width, height), Image.LANCZOS), (x, y + label))
    sheet.image.save(path)
    return found

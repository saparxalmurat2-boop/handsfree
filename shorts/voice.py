"""The voice that explains the code.

A lesson has one recording, such as voice/append.mp3. In it somebody reads the
question and then every "say" of the lesson, and waits one second after each.
Here the sentences are cut out of the recording, so that each one can start
together with its step.
"""

import subprocess
import wave
from array import array
from math import log10
from operator import mul

import imageio_ffmpeg

import style
from shorts.lesson import LessonError

RATE = 48_000    # samples in one second
WINDOW = 0.01    # the recording is looked at in pieces of this many seconds
PAUSE = 0.6      # a silence that is longer than this ends a sentence
CLICK = 0.06     # a sound that is shorter than this is not a word
BEFORE = 0.1     # kept before the first loud piece of a sentence: soft letters start there
AFTER = 0.25     # and after the last one


class Voice:
    """The sounds of a lesson: the question, then one for each step. Silent steps have none."""

    def __init__(self, sounds, level):
        self.sounds = sounds
        self.louder = style.VOICE_LEVEL - level  # in decibels

    def seconds(self):
        return [len(sound) / RATE for sound in self.sounds]

    def for_ffmpeg(self):
        """The same loudness for every recording, but never so loud that it cracks."""
        limit = "alimiter=limit=0.8:level=0:latency=1"
        return [
            "-af", f"volume={self.louder:.1f}dB,{limit},pan=stereo|c0=c0|c1=c0",
            "-c:a", "aac", "-aac_pns", "0", "-b:a", "192k",
        ]

    def save(self, path, starts, end):
        """Writes the whole sound of the video, silent where nobody speaks."""
        track = array("h", bytes(2 * round(end * RATE)))
        for start, sound in zip(starts, self.sounds):
            first = round(start * RATE)
            track[first : first + len(sound)] = sound
        with wave.open(str(path), "wb") as file:
            file.setnchannels(1)
            file.setsampwidth(2)
            file.setframerate(RATE)
            file.writeframes(track.tobytes())


def load_voice(lesson, folder):
    """The voice of a lesson, or None if there is no recording yet."""
    files = sorted(path for path in folder.glob("*") if path.stem.lower() == lesson.name.lower())
    if not files:
        return None
    if len(files) > 1:
        raise LessonError(f"There are two recordings, {files[0].name} and {files[1].name}. Keep only one")
    name = f"{folder.name}/{files[0].name}"
    wanted = lesson.sentences()
    if not wanted:
        raise LessonError(f'There is a recording, {name}, but no step has "say:"')

    sound = read_sound(files[0], name)
    found, level = find_sentences(sound, len(wanted))
    if len(found) != len(wanted):
        times = ", ".join(f"{first / RATE:.1f}" for first, _ in found)
        heard = f"{len(found)}, at these seconds: {times}" if found else "no voice"
        raise LessonError(
            f"The lesson has {len(wanted)} sentences to read: the question and {len(wanted) - 1} times "
            f'"say". But in {name} I hear {heard}. '
            "Wait one second after every sentence, and not inside a sentence"
        )
    cut = iter([soft_ends(sound[first:end]) for first, end in found])
    speaks = [True, *(bool(step.say) for step in lesson.steps)]
    return Voice([next(cut) if here else array("h") for here in speaks], level)


def read_sound(path, name):
    """Any sound file, as one long row of numbers."""
    done = subprocess.run(
        [
            imageio_ffmpeg.get_ffmpeg_exe(), "-loglevel", "error", "-i", str(path),
            "-t", "120", "-vn", "-ac", "1", "-ar", str(RATE), "-f", "s16le", "-",
        ],
        stdin=subprocess.DEVNULL, capture_output=True,
    )
    if done.returncode or not done.stdout:
        raise LessonError(f"I cannot read {name}. Save the recording as mp3, m4a or wav")
    return array("h", done.stdout)


def find_sentences(sound, wanted):
    """Where every sentence starts and ends, and how loud the speaker is, in decibels.

    People breathe in between two sentences. If this is so loud that we do not find as many
    sentences as we want, we listen again and leave out more of the soft sounds.
    """
    size = round(WINDOW * RATE)
    power = [
        sum(map(mul, piece, piece)) / size / 32768**2
        for piece in (sound[i : i + size] for i in range(0, len(sound) - size + 1, size))
    ]
    levels = [10 * log10(p + 1e-10) for p in power]
    ranked = sorted(levels) or [-100]
    noise, speech = ranked[len(ranked) // 10], ranked[len(ranked) * 19 // 20]
    tries = []
    for softer in (30, 25, 20):
        quiet = max(speech - softer, min(noise + 8, speech - 10), -60)
        loud = [i for i, level in enumerate(levels) if level > quiet]
        words = [group for group in together(loud, 0.15) if len(group) * WINDOW >= CLICK]
        tries.append(together([i for group in words for i in group], PAUSE))
    groups = next((groups for groups in tries if len(groups) == wanted), tries[0])
    found = [
        (max(0, round((group[0] * WINDOW - BEFORE) * RATE)), round((group[-1] * WINDOW + WINDOW + AFTER) * RATE))
        for group in groups
    ]
    heard = [power[i] for group in groups for i in group]
    return found, 10 * log10(sum(heard) / len(heard)) if heard else -100


def together(places, gap):
    """Groups the places that have a silence of at most `gap` seconds between them."""
    groups = []
    for place in places:
        if groups and (place - groups[-1][-1] - 1) * WINDOW <= gap:
            groups[-1].append(place)
        else:
            groups.append([place])
    return groups


def soft_ends(sound):
    """Without this, the noise of the room would start and stop with a click."""
    size = min(round(0.03 * RATE), len(sound) // 2)
    for i in range(size):
        sound[i] = sound[i] * i // size
        sound[-1 - i] = sound[-1 - i] * i // size
    return sound

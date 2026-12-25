# How to add a new lesson

One lesson is one small file in this folder. You do not change any Python code.

No idea for a lesson? [PLAN.md](PLAN.md) has 30 days of ideas with code and answers.

First time only: `pip install -r requirements.txt` (Python 3.9 or newer).

1. **Copy a lesson** that is close to your idea, and give the copy a new name, such as `my_lesson.yaml`.
   - `slicing.yaml` for lists and text
   - `append.yaml` for a list that changes
   - `for_loop.yaml` for loops and variables
   - `dictionary.yaml` for dictionaries
2. **Change the question and the code.** The code really runs, and it must print something.
3. **Write the steps.** They say what happens in the video, from first to last.
4. **Look at it:** `python make.py lessons/my_lesson.yaml --preview` makes `out/my_lesson_preview.png`.
5. **Make the video:** `python make.py lessons/my_lesson.yaml` makes `out/my_lesson.mp4`.

If something is wrong or does not fit, the program tells you what to fix.

## Example

This is `append.yaml`:

```yaml
question: "Bu kod nima chiqaradi?"

code: |
  nums = [10, 20, 30]
  nums.append(40)
  print(len(nums))

steps:
  - line: 1
    show: list nums
    caption: "Roʻyxatda 3 ta son bor"
    say: "Roʻyxatda uchta son bor."

  - line: 3
    show: guess
    caption: "Sizningcha, nima chiqadi?"
    say: "Sizningcha, nima chiqadi?"

  - line: 3
    show: output
    caption: "Toʻgʻri topdingizmi?"
    say: "Javob: toʻrt."

  - line: 2
    show: list nums
    caption: "40 oxiriga qoʻshildi"
    say: "append qirqni roʻyxat oxiriga qoʻshadi."

  - line: 3
    show: variable len(nums)
    caption: "len 4 ta sonni sanadi"
    say: "len sonlarni sanaydi: endi ular toʻrtta."
```

Every step has these parts:

- `line`: which line of the code is running. The first line is 1.
- `show`: what to draw. The words are in the table below.
- `caption`: a short text in Uzbek, in quotes.
- `say`: what the voice says. A step without `say` is silent.

## Words for "show"

| Write this | The video shows |
|---|---|
| `list nums` | The list as boxes with index numbers. A text gets one box for each letter. Write it again at a later line to show how the list changed. |
| `index nums` | The index numbers come one by one. |
| `slice nums[1:4]` | The boxes that the code takes light up. `nums[0]` and `nums[-1]` work too. |
| `variable total` | One box with the value of `total`. `len(nums)` and `n > 3` work too. |
| `loop` | The whole loop, turn by turn. `line` is the line with `for` or `while`. Before a `for` loop, show its list. |
| `dict ages` | The dictionary as cards: the key on top, the value below. |
| `change ages["Ali"]` | The old value goes away and the new one comes. |
| `lookup ages["Ali"]` | The key points at its value. |
| `guess` | A question mark and 3 seconds to guess. |
| `output` | The real answer. It always comes right after `guess`. |

A good order: show the data, then `guess`, then `output`, then explain why.

`dict`, `change` and `lookup` cannot be in one lesson with the other pictures.

## Voice

1. Write a `say` line in the steps, in quotes. Write numbers as words: "oʻn", not "10".
2. Record your voice with your phone, everything in one file. First read the question, then every `say` line. **Wait one second after each sentence.**
3. Put the file in the `voice` folder, with the name of the lesson: `voice/my_lesson.m4a`. Files such as mp3, wav and ogg work too.
4. Make the video again. The program finds the sentences, sets the loudness, and starts each sentence with its step.

You can also let a computer read the lines. Days 1 to 13 of the plan use the voice "Javohir" from vidIQ.

Without a recording you get a video without sound, and the program shows you the lines to read.

## What fits

- Up to 7 lines of code, and about 35 letters in one line
- Lists with up to 10 numbers
- Loops with up to 10 turns (3 to 5 look best)
- About 15 seconds of voice. The `guess` sentence must be shorter than 2.5 seconds.

The video gets its length by itself, always 12 to 20 seconds.

All colours, sizes, fonts, times and the loudness are in `style.py`.

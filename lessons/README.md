# How to add a new lesson

One lesson is one small file in this folder. You do not change any Python code.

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

  - line: 3
    show: guess
    caption: "Sizningcha, nima chiqadi?"

  - line: 3
    show: output
    caption: "Toʻgʻri topdingizmi?"

  - line: 2
    show: list nums
    caption: "40 oxiriga qoʻshildi"

  - line: 3
    show: variable len(nums)
    caption: "len 4 ta sonni sanadi"
```

Every step has three parts:

- `line`: which line of the code is running. The first line is 1.
- `show`: what to draw. The words are in the table below.
- `caption`: a short text in Uzbek, in quotes.

## Words for "show"

| Write this | The video shows |
|---|---|
| `list nums` | The list as boxes with index numbers. A text gets one box for each letter. Write it again at a later line to show how the list changed. |
| `index nums` | The index numbers come one by one. |
| `slice nums[1:4]` | The boxes that the code takes light up. `nums[0]` and `nums[-1]` work too. |
| `variable total` | One box with the value of `total`. `len(nums)` works too. |
| `loop` | The whole loop, turn by turn. `line` is the line with `for` or `while`. Before a `for` loop, show its list. |
| `dict ages` | The dictionary as cards: the key on top, the value below. |
| `change ages["Ali"]` | The old value goes away and the new one comes. |
| `lookup ages["Ali"]` | The key points at its value. |
| `guess` | A question mark and 3 seconds to guess. |
| `output` | The real answer. It always comes right after `guess`. |

A good order: show the data, then `guess`, then `output`, then explain why.

`dict`, `change` and `lookup` cannot be in one lesson with the other pictures.

## What fits

- Up to 7 lines of code, and about 35 letters in one line
- Lists with up to 10 numbers
- Loops with up to 10 turns (3 to 5 look best)

The video gets its length by itself, always 12 to 20 seconds.

All colours, sizes, fonts and times are in `style.py`.

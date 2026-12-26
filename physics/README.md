# Freebody

An interactive study app for the four AP Physics exams (Physics 1, Physics 2, C: Mechanics, and C: Electricity and Magnetism), in English and Uzbek.

It is a plain web page. There is no build step and nothing to install, and it has no connection to the Android app in this repository.

## Run it

Open `index.html` in a browser, or serve the folder:

    cd physics
    python3 -m http.server 8000

Everything it needs is in the folder, so it works without a network connection.

## What's in it

- 42 simulation labs. You drag things, watch the graphs draw themselves, and answer predictions before you see the result.
- 20 lessons built around those labs, covering every unit of all four courses.
- 460 practice questions; the numerical ones get new numbers each time. A wrong answer is matched to the mistake that produces it.
- Trainers for free-body diagrams, linearizing data, and derivations, plus free-response questions with rubrics.
- Timed exams in the May 2027 format (42 multiple-choice in 85 minutes, 4 free-response in 95).
- An equation library and an English–Uzbek word list. In Uzbek, every question has a button that shows it in English, the language of the exam.

Exam scores are shown as percent correct. The College Board hasn't published cut scores for the new format, so the app doesn't predict a 1–5.

## How the code is laid out

Plain scripts that share one global, `FB`, loaded in order by `index.html`.

| Folder | What it holds |
| --- | --- |
| `js/core` | number and expression checking, question building, saved progress, spaced review |
| `js/labs` | the simulation engine and the labs |
| `js/content` | courses, lessons, question bank, free response, equations, words |
| `js/i18n` | Uzbek text for the labs and labels |
| `js/ui`, `js/views` | drawing, questions, trainers, and the pages |
| `vendor` | KaTeX (MIT) and Mona Sans (OFL) |

Progress is kept in the browser. When the page is published as a claude.ai artifact, progress also syncs between your devices, and you can ask Claude about a question or have it score a written answer. Outside claude.ai those buttons don't appear.

## Tests

    node --test tests/*.test.mjs

They check the physics of the labs against known results, that each question has one right answer and distinct wrong ones, that free-response points match the official totals, and that no Uzbek text is missing.

AP is a trademark of College Board, which was not involved in making this app and does not endorse it.

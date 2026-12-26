# Maths from zero

A maths course for a phone: 60 short lessons with graphs and worked examples in 9 topics, practice on a maths keypad, 43 exam questions marked step by step, and searchable formulas. It works without internet and keeps progress on the device.

Open it: https://ismailovsub-netizen.github.io/maths/

All questions and explanations were written for this app.

## Change it

The sources are in `src/`. The app that people open is the built copy on the `gh-pages` branch.

- `lessons.txt`, `quiz.txt`, `cards.txt`, `exam.txt`: the content. The top of each file explains its format. Never rename or reorder what has an id, because saved progress uses it.
- `gen.js`: the random questions. `app.js`, `app.css`, `body.html`: the app.
- The lesson videos are only on `gh-pages`, in `v/`: `<lesson id>.mp4`, `.vtt` (captions) and `.jpg` (first picture). `src/publish.sh` copies them there and lists their length, size and version in `videos.txt`; a lesson without a video there has no button. `offline-videos.js` plays them, and downloads them into the app when asked.
- `python3 src/build.py` writes the app into `site/`.
- `python3 src/checkmaths.py` checks the exam answers, `node src/selftest.js` the random questions, and `node src/check.js` walks through the whole app (needs Playwright).

# Study Helper

A local study app for one course at a time: notes, syllabus tracker, past-paper bank, model answers and a quiz. Everything it shows comes from plain files in `content/`, so you edit Markdown and JSON, not code.

Ships with **Network Programming (CACS 355, TU BCA semester VI)**: simple-language notes for all 12 units (definitions, real examples, exam takeaways, and a line-by-line explanation under every program — all 95 complete Java programs compile), the full syllabus, 61 questions from five past papers each with a review answer, two model sets with answers, 39 four-option MCQs and 85 key terms. On top sits a study-game layer: XP, levels, a daily streak, badges, a Pomodoro focus timer and three arcade games, plus a timed **TU-style Exam mode** with browser-side integrity checks.

## Run it

You need Node.js 20 or newer.

```bash
npm install
npm run dev        # opens on http://localhost:5173 — edits to content/ reload instantly
```

To get a folder you can open without the dev server:

```bash
npm run build      # writes dist/
npm run preview    # serves dist/ on http://localhost:4173
```

Your ticks, practised questions, quiz history, XP, badges and theme are saved in the browser's local storage. Clearing site data resets them.

## What's inside

| Page | What it does |
|---|---|
| **Home** | today's XP goal, streak, level, "continue where you left off", syllabus bar, quick-start buttons, unit tiles, badges, most-asked topics, optional exam countdown |
| **Notes** | unit notes with code highlighting, contents list, reading progress line, "mark unit finished" (+50 XP) |
| **Syllabus** | tick topics (+5 XP each, once) and see progress weighted by teaching hours |
| **Old questions** | filter by paper, unit, group; tally marks show how often a topic is asked; **Show answer** for a review answer; mark practised (+15 XP) |
| **Model questions** | practice sets with hints and sample answers |
| **Quiz** | multiple choice by unit (+10 XP right, +2 for trying); typed short answers are supported for subjects that have them |
| **Study Arcade** | Rapid Fire, Flashcard Flip, Term Matcher |
| **Focus timer** | 25/5 Pomodoro in the top bar; +25 XP per finished session; survives reloads |
| **Exam mode** | timed TU-pattern paper (Groups A/B/C) in fullscreen with study aids locked; self-grading against model answers, unit breakdown, signed receipt, XP |

### XP, levels, streak, badges

- **Levels** need 100, 300, 600, 1000, 1500… XP and are named Loopback, Ping, Packet, Datagram, Handshake, Socket, Stream, Server, Protocol, Router, Backbone, Architect.
- **Streak** counts consecutive days on which you earned any XP.
- **Badges** — general ones (7-Day Streak, Deep Focus, Quick Draw…) live in `src/lib/badges.js`. Course ones live in `subject.json` under `badges`, using rules: `notes`, `syllabusUnits`, `syllabusPercent`, `quizCorrect`, `practised`, `allNotes`.

## Exam mode (`#/exam`)

Open it from the sidebar, the phone tab bar, or **Start mock exam** on Home.

**Papers**

- **TU Standard Mock** — a new paper each attempt: Group A **multiple-choice questions only** (four options A–D, one correct answer, marked instantly) from `quiz.json`, Groups B and C from `model-questions.json` and `old-questions.json`. The generator spreads questions across units, avoids two near-identical questions, allows at most one "short notes on any two" question per group, and can be limited to chosen units. Questions and options are shuffled with a seed tied to the attempt id.
- **Model set** / **Past paper** — one bundled set or paper as written. The bundled papers only list Groups B and C, so Group A can be added from the quiz bank (on by default).

**During the attempt**

- 3-hour countdown (from `subject.json`), warnings at 30, 10 and 1 minutes, automatic submit at zero.
- Question palette: answered, flagged for review, visited but unanswered, not visited; per-group "answered / required" counts and a note when you answer more than the rule asks.
- Written answers have a code-block button (Java by default), Tab indentation inside code blocks and a Markdown preview.
- Answers autosave to `localStorage` under the attempt id. A reload resumes the same attempt and the clock keeps running.

**After submitting**

- Group A shows your option against the correct one, a one-line reason and the MCQ score. Written answers show the model or review answer, keyword coverage, a suggested mark and a mark you set yourself.
- "Attempt any X of Y": the best X answers in each group count.
- Unit breakdown with links to the notes for weak units, the full integrity log, and **Finalize grades** which signs the result and awards XP once (20 for finishing, up to 60 for the score, +25 for a pass, +15 for a pass with no strikes; an attempt ended by the strike limit gets 20).
- Two scores: your self-graded score, and an **integrity-adjusted** score used for XP and badges, where each self-grade is capped at what keyword coverage and length support and blank answers score 0.
- Exam badges: **Exam Ready** (pass a full paper), **Clean Sheet** (pass with zero strikes), **Distinction** (80% in a TU Standard Mock).

### Integrity checks and their limits

While an attempt runs (and only then), `src/lib/examIntegrity.js` and `src/components/ExamGuard.jsx`:

| Check | What happens |
|---|---|
| Fullscreen | requested on start; leaving it blurs the questions and starts a grace countdown (`graceSeconds`); each exit, and each grace period that runs out, is a strike |
| Tab / window focus | `visibilitychange` and `blur` log one strike per time away, with how long you were gone |
| Strike limit | at `maxStrikes` the paper is submitted automatically |
| Input | right-click, copy/cut/paste and drag-and-drop are blocked; F12, Ctrl/Cmd+Shift+I/J/C, Ctrl/Cmd+U, Ctrl/Cmd+S and Ctrl/Cmd+P are blocked where the browser lets a page see them |
| Study aids | sidebar, phone tab bar, search (`Ctrl K`, `/`) and the focus timer are hidden; a running focus session is paused; every other route redirects to `#/exam` until you submit or abort (abort is recorded as an incomplete attempt, no XP) |
| One tab | a `localStorage` heartbeat plus `BroadcastChannel` lock the attempt to one tab; moving it to another tab is a strike |
| Receipt | each submit, grade and abort appends a hash-chained receipt: SHA-256 over the attempt (answers, timestamps, violation log, grades) and an HMAC signature with a non-extractable Web Crypto key kept in IndexedDB. Hand-edited scores show as **Tampered** and do not count for badges |

A reload is not a strike: the next page load logs "Reopened" instead.

These checks deter casual cheating and leave an honest log. A web page cannot see a phone or a second computer, stop OS screenshots, or block DevTools opened from the browser menu, and someone with DevTools open can still ask the browser to sign with the device key. The app says this on the disclosure screen before every attempt.

### Optional backend for strict proctoring

Everything above works offline. For real verification, a server should own the parts a browser cannot be trusted with. **Export submission (JSON)** on the review page, and `buildSubmissionPayload()` in `src/lib/examReceipt.js`, produce a self-describing payload (`study-helper.exam-submission/v1`): attempt metadata, paper question ids and option order, answers, violation log, receipt hashes and signature, client hints, and empty `serverChecks` slots.

If `exam.integrity.submitEndpoint` in `subject.json` (or `VITE_EXAM_ENDPOINT` at build time) is set, the payload is POSTed there when grades are finalized. A server would:

- issue the attempt id, seed and start time itself and reject submissions after its own deadline (server-side timer);
- bind the attempt to a session, device or IP (device lock);
- re-grade objective answers from its own key and keep its own signing key;
- optionally require Safe Exam Browser (check SEB's config-key / browser-exam-key request headers) or webcam proctoring.

## Folder structure

```
study-helper/
├── content/                          ← your study data (the only folder you need to edit)
│   └── network-programming/          ← one folder per subject
│       ├── subject.json              name, code, exam pattern, units and hours
│       ├── research.md               master file — shown first in Notes
│       ├── notes/
│       │   ├── unit-01-introduction.md
│       │   ├── unit-02-internet-addresses.md
│       │   ├── unit-06-client-sockets.md
│       │   └── unit-10-udp.md
│       ├── syllabus.json             units → topics (drives the tracker)
│       ├── old-questions.json        papers, topic labels, questions
│       ├── model-questions.json      practice sets with hints
│       ├── answers/                  review answers (Markdown) for old and model questions
│       ├── quiz.json                 four-option MCQs (also Exam mode Group A)
│       └── terms.json                key terms for the arcade games (optional)
├── src/
│   ├── main.jsx                      entry point
│   ├── App.jsx                       layout, theme, keyboard shortcuts, routing
│   ├── index.css                     Tailwind setup, colour tokens, Markdown styles
│   ├── lib/
│   │   ├── game.jsx                  XP, levels, streak, badges, toasts (GameProvider)
│   │   ├── badges.js                 badge definitions and rule checker
│   │   ├── gameData.js               builds flashcards, matcher rounds, rapid-fire questions
│   │   ├── content.js                loads every subject from content/
│   │   ├── contentSchema.js          MCQ and content validators (shared by the app and npm run validate)
│   │   ├── answers.js                reads answers/*.md and attaches them to questions
│   │   ├── examEngine.js             builds exam papers, grades attempts, keyword scoring
│   │   ├── examIntegrity.js          proctor: fullscreen, focus, input blocks, single-tab lock
│   │   ├── examReceipt.js            hash-chained signed receipts, verification, backend payload
│   │   ├── examSession.js            active attempt, autosaved draft and integrity log
│   │   ├── markdown.js               Markdown → HTML, code highlighting, contents list
│   │   ├── frontmatter.js            reads the --- block at the top of notes
│   │   ├── search.js                 global search index
│   │   ├── store.js                  localStorage hook
│   │   └── router.js                 hash routes (#/notes/unit-06…)
│   ├── components/
│   │   ├── ExamGuard.jsx             integrity layer UI (fullscreen gate, strikes, tab lock)
│   │   ├── exam/                     ExamRunner.jsx  ExamReview.jsx  AnswerEditor.jsx
│   │   ├── Sidebar.jsx  MobileNav.jsx  SearchDialog.jsx  FocusTimer.jsx
│   │   ├── Toasts.jsx   BadgeIcon.jsx  Ring.jsx  Markdown.jsx
│   │   └── Tally.jsx    Highlight.jsx  Icons.jsx
│   ├── games/
│   │   ├── Flashcards.jsx  Matcher.jsx  RapidFire.jsx
│   └── pages/
│       ├── Home.jsx  Notes.jsx  Syllabus.jsx  OldQuestions.jsx
│       └── ModelQuestions.jsx  Quiz.jsx  Arcade.jsx  Exam.jsx
├── scripts/
│   ├── validate-content.mjs          npm run validate — schema checks for content/
│   └── check-java.mjs                npm run check:java — compiles every Java program in content/
├── index.html
├── vite.config.js
└── package.json
```

## Adding a new subject

1. Copy `content/network-programming/` to `content/your-subject/`.
2. Edit `subject.json` (title, code, units with hours).
3. Replace the other files with your data. Any file you leave out simply shows an empty page that tells you which file to add.
4. Restart `npm run dev`. A subject picker appears in the sidebar once there are two or more subjects.

## File formats

### Notes — `research.md` and `notes/*.md`

```markdown
---
title: Socket for Servers
unit: 7
summary: One sentence shown under the title.
---

# Unit 7 — Socket for Servers   (this first heading is replaced by the title above)

## Key ideas
...
```

- `##` and `###` headings become the "On this page" list and are searchable.
- Fenced code blocks are highlighted: `java`, `javascript`, `python`, `bash`, `xml`/`html`, `json`, `sql`, `c`, `markdown`. Add more in `src/lib/markdown.js`.
- Tables, task lists (`- [ ]`) and links work (GitHub-flavoured Markdown).
- Files whose name starts with `_` are ignored — handy for drafts or templates.
- Quote blocks that start with a bold label become coloured callouts. The bundled notes use them for a consistent, memorisable layout:

| Start the quote with | Shown as |
|---|---|
| `> **Definition:**` | blue box — a 1–2 sentence, exam-ready definition |
| `> **Think of it like this:**` | yellow box — an everyday analogy |
| `> **Example:**` | green box — a real networking or TU scenario |
| `> **Line by line:**` + a `> - ` list | explanation box under a program: each key line and why it matters |
| `> **Exam takeaways:**` | orange box — bullets to memorise |
| `> **Common mistake:**` | red box — a typical exam error |

### Exam pattern in `subject.json` (optional)

```json
"exam": {
  "fullMarks": 60, "passMarks": 24, "time": "3 hours",
  "durationMinutes": 180,
  "warningsAtMinutes": [30, 10, 1],
  "groups": [
    { "id": "A", "title": "Objective", "rule": "Attempt all", "pattern": "10 × 1 = 10",
      "type": "objective", "count": 10, "attempt": 10, "marks": 1, "sources": ["quiz"] },
    { "id": "B", "title": "Short answer", "rule": "Attempt any six", "pattern": "6 × 5 = 30",
      "type": "descriptive", "count": 7, "attempt": 6, "marks": 5, "sources": ["model", "old"] },
    { "id": "C", "title": "Long answer", "rule": "Attempt any two", "pattern": "2 × 10 = 20",
      "type": "long", "count": 3, "attempt": 2, "marks": 10, "sources": ["model", "old"] }
  ],
  "integrity": {
    "fullscreen": true, "graceSeconds": 15, "maxStrikes": 3,
    "blockClipboard": true, "blockShortcuts": true,
    "shuffleQuestions": true, "shuffleOptions": true, "singleSession": true,
    "submitEndpoint": ""
  }
}
```

- `count` is how many questions the mock puts in a group, `attempt` how many count ("attempt any X of Y"), `marks` the marks per question. If you leave them out they are read from `pattern` ("6 × 5 = 30").
- `sources`: `quiz` (objective), `model`, `old`. The mock keeps only questions whose total marks match the group's `marks`; a "short notes" question (e.g. 3 × 2.5) becomes "attempt any 2 parts".
- `durationMinutes` falls back to `time`, then 180. A model set's own `time` is used for that set.
- `maxStrikes: 0` turns off auto-submit on strikes (they are still logged). Every field is optional; missing ones use the TU BCA defaults above.

### `syllabus.json`

```json
{ "units": [ { "unit": 1, "topics": [ { "id": "1.1", "title": "Network programming features and scope" } ] } ] }
```

Topic `id`s are what your ticks are saved against. Keep them stable.

### `old-questions.json`

```json
{
  "papers": [ { "id": "2025", "label": "2025", "note": "2021 batch", "order": 5 } ],
  "topics": { "rmi": "RMI" },
  "questions": [
    { "id": "2025-B7", "paper": "2025", "group": "B", "no": "7", "marks": "5",
      "unit": 12, "topics": ["rmi"], "text": "Explain the RMI architecture…" }
  ]
}
```

- `order` sorts papers (higher is newer).
- `unit` can be a number, a list like `[6, 10]`, or `null` for questions outside the syllabus.
- **Frequency** is worked out for you: a topic's tally is the number of different papers it appears in. Reuse the same topic key across papers to make this work.

### `model-questions.json`

```json
{ "sets": [ { "id": "set-a", "title": "Model set A", "description": "…", "time": "3 hours",
  "questions": [ { "id": "a1", "group": "B", "marks": "2+3", "unit": 2,
    "text": "…", "hint": "…" } ] } ] }
```

The sample answer can still go in an `"answer"` field (Markdown), but the bundled answers now live in `answers/` (below), which is easier to write and keeps code readable.

### `answers/*.md` — review answers

One Markdown file per topic. The front matter lists which questions it answers — old-question ids and/or model ids written `set-id/question-id`:

````markdown
---
title: Multithreaded TCP prime/composite server
questions: set-a/a6, b2019-C10
---
> **Definition:** …

```java
// complete program
```

> **Line by line:**
> - `new Thread(() -> handle(client)).start()` — each client gets its own thread …

> **Exam takeaways:**
> - …
````

- A file answer wins over an `"answer"` field in the JSON.
- The same answer appears under **Show answer** in Old questions, in Model questions, and on the Exam mode review screen.
- For a question split into parts (`8a`, `8b`, `8c`), each part id gets its own answer; the exam review joins them.

### `terms.json` (optional — powers the arcade)

```json
{ "terms": [
  { "id": "t-socket", "unit": 6, "kind": "class", "term": "Socket",
    "definition": "Client end of a TCP connection", "detail": "new Socket(host, port)…" }
] }
```

`kind` is one of `class`, `method`, `option`, `port`, `concept` and drives the flashcard filters. Keep `definition` short (under ~60 characters) so it fits the Term Matcher. Without this file the games still run from `quiz.json` and `old-questions.json`.

### Badges in `subject.json` (optional)

```json
"badges": [
  { "id": "rmi-master", "title": "RMI Master", "icon": "remote",
    "description": "Finish Unit 12, tick its topics and get 3 RMI quiz answers right.",
    "rule": { "notes": [12], "syllabusUnits": [12], "quizCorrect": { "units": [12], "count": 3 } } }
]
```

Icons: `plug`, `server`, `lock`, `send`, `remote`, `flag`, `check`, `book`, `paper`, `star`, `bolt`, `flame`, `target`, `cards`, `puzzle`, `timer`, `trophy`.

### `quiz.json`

```json
{ "questions": [
  { "id": "q1", "unit": 1, "type": "mcq", "question": "…", "options": ["A", "B", "C", "D"], "answer": 2, "explanation": "…" }
] }
```

- `answer` is the zero-based index (0–3) of the one correct option; `explanation` is the one-line reason shown after answering and in the exam review.
- **Exam mode Group A uses only valid MCQs:** `type: "mcq"`, exactly **4** non-empty, distinct options, and an `answer` from 0 to 3. Anything else is left out of the exam (and reported by `npm run validate`). Options are shuffled with the attempt's seed, so their order in the file doesn't matter.
- The Quiz page still accepts typed items for other subjects — `{ "type": "short", "accept": ["three-tier", "3-tier"] }`, compared ignoring case, spaces and punctuation — but they never appear in Exam mode.

## Checking content

```bash
npm run validate          # schema checks: broken MCQs, unknown papers or units, marks that don't add up, missing answers
npm run validate -- --verbose
npm run check:java        # compiles every complete Java program in notes and answers (needs a JDK)
```

In `npm run dev`, content problems are also printed as a warning in the browser console.

## Migration notes (content schema)

These changes came with the MCQ-only Group A and the rewritten study content. Saved progress, XP, badges and exam receipts are unaffected.

| What changed | Before | Now |
|---|---|---|
| `quiz.json` typed items | 12 `"type": "short"` items with `accept` lists | converted to 4-option MCQs (`options`, `answer`); `accept` removed. All 39 items are MCQs |
| `quiz.json` correct positions | 21 of 27 answers were option B | correct options spread evenly over A–D (Exam mode shuffles them anyway) |
| `subject.json` → `exam.groups[].objectiveTypes` | `["mcq"]` | removed — objective groups are always MCQ-only; the field is ignored if present |
| `model-questions.json` → `answer` | Markdown inside the JSON | moved to `answers/*.md`; the JSON field still works for other subjects |
| `old-questions.json` → answers | none | every question answered in `answers/*.md` (or an optional `"answer"` field) |
| Exam attempts saved before this change | could contain a typed objective item | still verify; such an item is shown as "no longer used" and scores 0 |

## Keyboard

| Key | Does |
|---|---|
| `Ctrl K` / `⌘K` or `/` | search everything |
| `↑` `↓` `Enter` | move through and open search results |
| `1`–`4` | answer a multiple-choice question |
| `Enter` | next quiz question |
| `Space` / `←` / `→` | flip a flashcard / review again / got it |
| `1`–`4` | answer in Rapid Fire |
| `1`–`4` or `A`–`D` | choose an option in Exam mode Group A |

## Notes on the bundled data

- The 2017, 2018 and 2019 papers are labelled by batch because the scans don't print the exam year.
- 2025 Q11 (Traceroute) is outside the syllabus, so it is filed under "Outside syllabus".
- Question wording was lightly cleaned from the scans; marks and numbering match the originals.

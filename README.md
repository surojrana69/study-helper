# Study Helper

A local study app for one course at a time: notes, syllabus tracker, past-paper bank, model answers and a quiz. Everything it shows comes from plain files in `content/`, so you edit Markdown and JSON, not code.

Ships with **Network Programming (CACS 355, TU BCA semester VI)**: simple-language notes for all 12 units (every Java example compiles), the full syllabus, 61 questions from five past papers, two model sets with answers, 39 quiz questions and 85 key terms. On top sits a study-game layer: XP, levels, a daily streak, badges, a Pomodoro focus timer and three arcade games.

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
| **Old questions** | filter by paper, unit, group; tally marks show how often a topic is asked; mark practised (+15 XP) |
| **Model questions** | practice sets with hints and sample answers |
| **Quiz** | multiple choice and short answer by unit (+10 XP right, +2 for trying) |
| **Study Arcade** | Rapid Fire, Flashcard Flip, Term Matcher |
| **Focus timer** | 25/5 Pomodoro in the top bar; +25 XP per finished session; survives reloads |

### XP, levels, streak, badges

- **Levels** need 100, 300, 600, 1000, 1500… XP and are named Loopback, Ping, Packet, Datagram, Handshake, Socket, Stream, Server, Protocol, Router, Backbone, Architect.
- **Streak** counts consecutive days on which you earned any XP.
- **Badges** — general ones (7-Day Streak, Deep Focus, Quick Draw…) live in `src/lib/badges.js`. Course ones live in `subject.json` under `badges`, using rules: `notes`, `syllabusUnits`, `syllabusPercent`, `quizCorrect`, `practised`, `allNotes`.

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
│       ├── model-questions.json      practice sets with hints and answers
│       ├── quiz.json                 multiple-choice and short-answer questions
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
│   │   ├── markdown.js               Markdown → HTML, code highlighting, contents list
│   │   ├── frontmatter.js            reads the --- block at the top of notes
│   │   ├── search.js                 global search index
│   │   ├── store.js                  localStorage hook
│   │   └── router.js                 hash routes (#/notes/unit-06…)
│   ├── components/
│   │   ├── Sidebar.jsx  MobileNav.jsx  SearchDialog.jsx  FocusTimer.jsx
│   │   ├── Toasts.jsx   BadgeIcon.jsx  Ring.jsx  Markdown.jsx
│   │   └── Tally.jsx    Highlight.jsx  Icons.jsx
│   ├── games/
│   │   ├── Flashcards.jsx  Matcher.jsx  RapidFire.jsx
│   └── pages/
│       ├── Home.jsx  Notes.jsx  Syllabus.jsx  OldQuestions.jsx
│       └── ModelQuestions.jsx  Quiz.jsx  Arcade.jsx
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
- A quote block that starts with `**Think of it like this:**` is shown as a highlighted analogy box.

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
    "text": "…", "hint": "…", "answer": "Markdown, including ```java code```" } ] } ] }
```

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
  { "id": "q1", "unit": 1, "type": "mcq", "question": "…", "options": ["A", "B", "C", "D"], "answer": 1, "explanation": "…" },
  { "id": "q3", "unit": 1, "type": "short", "question": "…", "accept": ["three-tier", "3-tier"], "explanation": "…" }
] }
```

`answer` is the zero-based index of the right option. Short answers are compared ignoring case, spaces and punctuation, so `three-tier`, `Three Tier` and `threetier` all match. If the checker marks you wrong unfairly, use "My answer means the same thing — count it".

## Keyboard

| Key | Does |
|---|---|
| `Ctrl K` / `⌘K` or `/` | search everything |
| `↑` `↓` `Enter` | move through and open search results |
| `1`–`4` | answer a multiple-choice question |
| `Enter` | next quiz question |
| `Space` / `←` / `→` | flip a flashcard / review again / got it |
| `1`–`4` | answer in Rapid Fire |

## Notes on the bundled data

- The 2017, 2018 and 2019 papers are labelled by batch because the scans don't print the exam year.
- 2025 Q11 (Traceroute) is outside the syllabus, so it is filed under "Outside syllabus".
- Question wording was lightly cleaned from the scans; marks and numbering match the originals.

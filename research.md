# Study Helper — project research

The research behind Study Helper: who it's for, the exam it prepares students for, what the past papers show, why the app works the way it does, and what is still unknown.

This file is about the **project**. The course content for Network Programming has its own master file at [`content/network-programming/research.md`](content/network-programming/research.md), which the app shows first in Notes. This file sits outside `content/`, so the app never loads it.

*Last updated: 22 December 2026*

---

## 1. The problem

Students in Tribhuvan University's BCA programme prepare for a single three-hour written exam per course. Most revision happens in the last few weeks before it, from scattered sources: photocopied old papers, class notes, YouTube, and PDF "solutions" of mixed quality.

Study Helper puts one course in one place and lets a student:

- **learn** each unit from notes written for exams (definition → example → program → takeaways);
- **see what is asked** most often in past papers, and read an answer to every question;
- **practise recall** with quizzes and arcade games;
- **rehearse the real exam** under timed, distraction-free conditions, then mark it against model answers.

### Constraints that shaped the design

| Constraint | Consequence |
|---|---|
| Unreliable or metered internet | Local-first: no account, no server, no CDN at runtime. Everything is bundled and progress stays in `localStorage`. |
| Shared or older laptops, many phones | Small bundle, no heavy UI framework, readable on a 390 px screen, works in any modern browser. |
| Content changes each semester; teachers aren't programmers | All study material is plain Markdown and JSON in `content/`. Adding a subject means adding a folder. |
| Students study alone, often at night | Gamification (XP, streaks, badges) keeps them coming back; Exam mode gives an honest self-test with no proctor. |

---

## 2. The exam being prepared for

### TU BCA theory paper format

TU BCA theory papers (Faculty of Humanities & Social Sciences) use one fixed pattern, confirmed across several courses and years:

| Group | Questions | Rule | Marks |
|---|---|---|---|
| A | 10 multiple-choice questions (four options) | attempt all | 10 × 1 = **10** |
| B | 7 short-answer questions | attempt any 6 | 6 × 5 = **30** |
| C | 3 long-answer questions | attempt any 2 | 2 × 10 = **20** |

Full marks **60**, pass marks **24**, time **3 hours**. Internal assessment and practical marks come on top and are outside the app's scope.

Observations from the five bundled CACS 355 papers:

- The papers we transcribed list **only Groups B and C**. The numbering shows Group A existed: in the 2025 paper Group B starts at Q2, and in the 2018-batch paper at Q11. Group A in the app is therefore built from our own quiz bank, not from real past MCQs (see §9).
- A 5-mark question is often split **2 + 3** or **2.5 + 2.5**. "Short notes on any two" (3 × 2.5, attempt 2) appears most years.
- Ten-mark Group C questions are usually a **complete program** (server + client) or a "difference + program" pair.

### The course: CACS 355 Network Programming (BCA semester VI)

12 units, 45 teaching hours in total. The Java networking stack: `InetAddress`, URL/URI, HTTP, `URLConnection`, client and server sockets, JSSE, NIO, UDP, multicast and RMI.

---

## 3. What the past papers show (CACS 355)

Source: `content/network-programming/old-questions.json`. 61 questions from 5 papers (2025, 2024, and the 2019, 2018 and 2017 batch papers), 43 in Group B and 18 in Group C.

### Marks by unit across all five papers

"Marks set" counts every question printed, including ones a student could skip. "Per teaching hour" divides the average marks per paper by the unit's syllabus hours: how many exam marks an hour of study is likely to be worth.

| Unit | Title | Hours | Questions | Marks set (5 papers) | Avg / paper | Per teaching hour |
|---|---|---|---|---|---|---|
| 7 | Socket for Servers | 5 | 7 | 65 | 13.0 | 2.6 |
| 4 | HTTP | 2 | 6 | 25 | 5.0 | **2.5** |
| 12 | RMI | 2 | 5 | 21 | 4.2 | **2.1** |
| 9 | Nonblocking I/O | 3 | 5 | 30 | 6.0 | 2.0 |
| 10 | UDP | 5 | 7 | 45 | 9.0 | 1.8 |
| 11 | IP Multicast | 2 | 4 | 15 | 3.0 | 1.5 |
| 2 | Internet Addresses | 4 | 6 | 29 | 5.8 | 1.5 |
| 1 | Introduction | 3 | 4 | 20 | 4.0 | 1.3 |
| 3 | URLs and URIs | 5 | 5 | 22.5 | 4.5 | 0.9 |
| 5 | URLConnections | 5 | 5 | 22.5 | 4.5 | 0.9 |
| 8 | Secure Socket | 4 | 5 | 17.5 | 3.5 | 0.9 |
| 6 | Socket for Clients | 5 | 3 | 12.5 | 2.5 | 0.5 |
| — | outside the syllabus (traceroute, 2025) | — | 1 | 10 | — | — |

(Questions covering two units are split evenly between them.)

### Topics asked most often (number of papers out of 5)

| Topic | Papers |
|---|---|
| RMI | 5 |
| Secure sockets / JSSE | 5 |
| UDP client/server program | 4 |
| Multicast | 4 |
| NetworkInterface · Blocking vs non-blocking I/O · Cookies · Multithreaded TCP server · Client–server model · HTTP and its methods | 3 each |

### What this means for study and for the app

- **Server programs are the single biggest source of marks.** Unit 7 gives 13 marks per paper. A multithreaded TCP server (echo, daytime, prime check, chat) is the most reusable thing to learn, so the notes and answers use the same `accept()` → thread → read/reply skeleton throughout.
- **Short units pay well.** HTTP, RMI and multicast take 6 teaching hours together but appear in nearly every paper. The Home page and the Old questions "Most asked first" sort are built to make this visible.
- **27 of 61 questions ask for a program.** Every program in the notes and answers is complete, compiles, and has a line-by-line explanation, so students can reproduce it from memory.
- **Unit 6 is rarely asked on its own** but is the base for units 7, 8 and 10. The notes still teach it fully.
- **Questions repeat with small changes** (even/odd → BS-to-AD, daytime → echo). Answers that share a topic share one file in `answers/`, and the exam generator avoids putting two near-identical questions in one mock paper.

---

## 4. Learning design: why the features exist

| Feature | Learning principle | Where |
|---|---|---|
| Quiz, Rapid Fire, Exam mode | **Retrieval practice (testing effect):** recalling information strengthens memory more than re-reading it (Roediger & Karpicke, 2006; rated "high utility" by Dunlosky et al., 2013). | `pages/Quiz.jsx`, `games/`, `pages/Exam.jsx` |
| Daily streak, mock papers mixing every unit | **Spaced and interleaved practice:** short sessions spread over days beat cramming, and mixing topics helps you tell similar ones apart (Cepeda et al., 2006; Dunlosky et al., 2013). | `lib/game.jsx`, `lib/examEngine.js` |
| A line-by-line explanation under every program | **Worked-example effect:** novices learn more from studying fully worked solutions than from solving problems unaided (Sweller & Cooper, 1985). | notes, `answers/` |
| Definition / analogy / example callouts | **Concrete examples and elaboration:** tying an abstract idea to a familiar one ("a socket is a phone call") improves recall and transfer. | `lib/markdown.js` callouts |
| "Exam takeaways" boxes | **Small chunks to memorise:** a few bullets per unit, written the way they would be written in the exam. | end of each note |
| Self-grading against model answers | **Metacognition and feedback:** comparing your answer with a model shows what you didn't know; keyword coverage gives a sanity check. | `components/exam/ExamReview.jsx` |
| XP, levels, badges | **Motivation:** rewards for effort and steady habits, kept small so they don't replace learning. Exam XP uses the integrity-capped score so it can't be gamed with generous self-marking. | `lib/game.jsx`, `lib/badges.js` |
| Focus timer (25/5) | **Time-boxed study blocks**, paused automatically during an exam. | `components/FocusTimer.jsx` |

### Writing standard for study content

Every concept: a 1–2 sentence **definition** you could write in the exam → an everyday **analogy** → a real **example** (ports, sockets, a TU or college scenario). Every program: complete, compilable, followed by a **line-by-line** explanation of each key line and why it matters. Every unit and answer ends with **exam takeaways**. The full template is in `content/network-programming/research.md`.

---

## 5. Technical decisions

| Decision | Why | Alternatives considered |
|---|---|---|
| React 19 + Vite, static build | Fast dev loop, small output, `dist/` opens without a server | Next.js (needs a server for most features), plain HTML (hard to maintain) |
| Hash routing (`#/notes/…`) | Works from `file://` and any static host with no rewrite rules | History API routing (breaks when opened from a folder) |
| Content as files, loaded with `import.meta.glob` | Teachers edit Markdown and JSON; new subjects need no code changes; content is bundled for offline use | A CMS or database (needs hosting and accounts) |
| `localStorage` for progress, IndexedDB only for the exam signing key | No backend, survives reloads, private to the device | Cloud sync (needs accounts; out of scope) |
| Tailwind CSS v4, Atkinson Hyperlegible font | Consistent design tokens; a font designed for legibility, including for low-vision readers | Component libraries (heavier, generic look) |
| `marked` + `highlight.js` | Small, GitHub-flavoured Markdown with code highlighting; custom renderer for callouts | MDX (compile step, harder for non-developers) |
| Schema checks in plain JS (`lib/contentSchema.js`) shared by the app and `npm run validate` | One rule set; errors caught before students see them | JSON Schema plus a validator library (extra dependency) |

---

## 6. Exam integrity: what a browser can and cannot do

The aim was "honest practice", not secure assessment. Without a server, a determined student can always get around client-side checks. The research question was which checks are worth having, and how to say clearly what they can't do.

### Browser capabilities used

| Need | Web platform feature | Limits found |
|---|---|---|
| Distraction-free screen | Fullscreen API (`requestFullscreen`, `fullscreenchange`) | Needs a user gesture; Esc always exits; not available for page content on iPhone Safari, so the app records "unsupported" and continues. |
| Detect leaving the exam | Page Visibility API (`visibilitychange`) and `window` `blur`/`focus` | Also fires on reload, OS notifications and DevTools focus. The app counts one strike per time away and ignores events while the page is unloading. |
| Block copy/paste and context menu | `copy`, `cut`, `paste`, `contextmenu`, `drop` events (capture phase) | Reliable inside the page; can't stop a phone camera or a second device. |
| Block DevTools and print shortcuts | `keydown` capture with `preventDefault()` | Some browsers never pass F12 or Cmd+Option+I to the page; DevTools from the menu can't be blocked. |
| One tab per attempt | `BroadcastChannel` plus a `localStorage` heartbeat lock | A second browser or profile has separate storage and isn't detected. |
| Tamper-evident results | Web Crypto SHA-256 and HMAC with a **non-extractable** key stored in IndexedDB; hash-chained ledger | The key can't be read out, but code run in DevTools can still ask the browser to sign with it. This detects hand-edited scores, not a determined attacker. |
| Survive reloads | Absolute deadline (`endsAt`) and autosaved draft in `localStorage` | Changing the system clock affects a client-only timer; only a server timer prevents that. |

### Threat model

| Threat | Mitigation in the app | What's left |
|---|---|---|
| Glancing at notes in another tab | Focus strikes, fullscreen overlay that blurs the questions, auto-submit at the strike limit | A second device |
| Using the app's own search, notes or old questions | Exam lockdown hides navigation, search and the focus timer, and redirects every route to `#/exam` | — |
| Pasting a prepared answer | Paste and drop blocked and logged | Retyping from another screen |
| Editing `localStorage` to fake a pass | Signed, hash-chained receipts; badges read only verified receipts | Signing via DevTools; deleting everything and starting over |
| Over-generous self-marking | Badge and XP score caps each self-mark by keyword coverage and answer length; blank answers score 0 | A keyword-stuffed answer |
| Two tabs sharing one attempt | Single-session lock; taking over is a logged strike | Two browsers |

### Path to real proctoring

Strict verification needs a server that owns the timer, the seed, the answer key and the signing key. The app already exports a self-describing payload (`study-helper.exam-submission/v1`, built in `lib/examReceipt.js`) and can POST it to a configured endpoint.

The documented route to locking down the device is **Safe Exam Browser (SEB)**. When configured to, SEB adds an `X-SafeExamBrowser-ConfigKeyHash` header to every request: a SHA-256 hash of the requested URL combined with the hash of the SEB Config Key. The server recomputes it to check that the approved SEB configuration is being used (SEB developer documentation). Newer SEB versions also offer a JavaScript API for reading the keys.

---

## 7. Data snapshot (Network Programming)

| Item | Count |
|---|---|
| Units / teaching hours | 12 / 45 |
| Syllabus topics | 65 |
| Past papers / questions | 5 / 61 (43 in Group B, 18 in Group C) |
| Past questions with a review answer | 61 / 61 |
| Model sets / questions with answers | 2 / 12 |
| Answer files (`answers/*.md`) | 49 |
| Quiz items (all 4-option MCQs, valid for Group A) | 39 |
| Key terms (`terms.json`) | 83 |
| Notes | 12 units + course master file, about 169 KB of Markdown |
| Complete Java programs that compile (`npm run check:java`) | 95 (plus 9 short fragments) |
| Content errors and warnings (`npm run validate`) | 0 / 0 |

---

## 8. How the work was checked

- `npm run validate`: schema checks on every content file (MCQ shape, units, papers, marks, exam pattern arithmetic, answer coverage).
- `npm run check:java`: every complete program in the notes and answers compiled with `javac`.
- Exam engine tests (run in Node): 300 seeded mock papers, each with exactly 10 valid MCQs in Group A; the same seed always produces the same paper; spread across units; at most one "short notes" question per group.
- End-to-end browser tests in headless Chrome: fullscreen exit and grace period, focus strikes, paste blocking, route lockdown, a reload that doesn't count as a strike, second-tab lock and takeover, strike-limit and time-out auto-submit, abort, grading, receipt verification, tamper detection, and a badge unlock, on desktop and phone sizes.

---

## 9. Open questions and next steps

1. **Real Group A questions.** Transcribe the MCQs from recent CACS 355 papers into `quiz.json` so Group A reflects what TU actually asks; today the 39 MCQs are our own.
2. **Curriculum changes.** Recent TU BCA model questions use new course codes (e.g. "BCA 102" for Programming in C, where the older curriculum used CACS codes). Check whether semester VI Network Programming has a new code or syllabus, and update `subject.json` and `syllabus.json` if so.
3. **Keyword scoring quality.** The badge-score cap depends on keywords taken from the answers. Compare it with teacher-marked scripts to tune the 0.35 leeway and the length factor in `gradeAttempt` (`src/lib/examEngine.js`).
4. **BS calendar.** The BS→AD program follows the past question's fixed-difference assumption; a real converter needs a BS month-length table.
5. **More subjects.** The content format is subject-agnostic; the next semester VI courses can be added as folders. Each needs papers, answers and MCQs.
6. **Server mode.** An optional backend for verified mocks (server timer and seed, device binding, server-side grading, SEB check) using the existing submission payload.
7. **Accessibility pass.** Screen-reader test of the exam palette and the review screen; reduced-motion check on the arcade games.
8. **README fix.** The README says 85 key terms; `terms.json` has 83.

---

## Sources

**TU BCA exam format**

- NN Education — *TU BCA First Semester: Digital Logic (CACS105) — Complete Syllabus Overview* (evaluation scheme: Group A 10 MCQs × 1, Group B 6 of 7 × 5, Group C 2 of 3 × 10). https://nneducation.com/tu-bca-first-semester-syllabus-digital-logic/
- Studocu — *BCA CACS 101 & 105 Model Questions*, TU FOHSS 2019 (Group A "Attempt all the questions [10×1 = 10]", "Circle the correct answer"). https://www.studocu.com/row/document/tribhuvan-university/computer-application/bca-first-semesters-model-questions/113858771
- TU Papers — *BCA 4th Semester Database Management System Question Paper 2024* (Full Marks 60, Pass Marks 24, 3 hours; Group B "Attempt any SIX [6×5=30]"). https://www.tupapers.com/course/bca/fourth-semester/database-management-system/database-management-system-2024/
- TU Papers — *Programming in C Model Question 2026, BCA 1st Semester* (new course code BCA 102). https://www.tupapers.com/course/bca/first-semester/programming-in-c/programming-in-c-2026-modelquestion/
- Course data: five CACS 355 papers (2025, 2024, 2019/2018/2017 batches) transcribed in `content/network-programming/old-questions.json`.

**Safe Exam Browser**

- Safe Exam Browser — *SEB Config Key* developer documentation. https://www.safeexambrowser.org/developer/seb-config-key.html
- Safe Exam Browser — *SEB integration into LMS and other exam solutions*. https://safeexambrowser.org/developer/seb-integration.html

**Learning science**

- Roediger, H. L., & Karpicke, J. D. (2006). Test-enhanced learning: Taking memory tests improves long-term retention. *Psychological Science*, 17(3), 249–255.
- Dunlosky, J., Rawson, K. A., Marsh, E. J., Nathan, M. J., & Willingham, D. T. (2013). Improving students' learning with effective learning techniques. *Psychological Science in the Public Interest*, 14(1), 4–58.
- Cepeda, N. J., Pashler, H., Vul, E., Wixted, J. T., & Rohrer, D. (2006). Distributed practice in verbal recall tasks: A review and quantitative synthesis. *Psychological Bulletin*, 132(3), 354–380.
- Sweller, J., & Cooper, G. A. (1985). The use of worked examples as a substitute for problem solving in learning algebra. *Cognition and Instruction*, 2(1), 59–89.

**Web platform**

- MDN Web Docs: Fullscreen API, Page Visibility API, Clipboard events, BroadcastChannel, Web Crypto API (`SubtleCrypto.generateKey` with `extractable: false`), IndexedDB.

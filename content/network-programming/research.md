---
title: Course master file
unit: 0
summary: One page that ties the course together — exam pattern, unit map, what to revise and where each kind of data lives.
---

# Network Programming

CACS 355, BCA semester VI, Tribhuvan University.

This file is the front page of the course inside Study Helper. Keep it short and practical: what the exam looks like, which units carry the most weight, and what you still need to do. Detailed notes go in `notes/unit-XX-*.md`.

## How the exam is set

| Group | Rule | Marks |
|---|---|---|
| A | Attempt all — multiple choice (4 options, one correct) | 10 × 1 = 10 |
| B | Attempt any six | 6 × 5 = 30 |
| C | Attempt any two | 2 × 10 = 20 |

Full marks 60, pass marks 24, three hours. Short-note questions are usually split 2.5 + 2.5. Practise the whole paper under exam conditions in **Exam mode**.

## Unit map

| Unit | Title | Hours | Notes file |
|---|---|---|---|
| 1 | Introduction | 3 | `unit-01-introduction.md` |
| 2 | Internet Addresses | 4 | `unit-02-internet-addresses.md` |
| 3 | URLs and URIs | 5 | `unit-03-urls-and-uris.md` |
| 4 | HTTP | 2 | `unit-04-http.md` |
| 5 | URLConnections | 5 | `unit-05-urlconnections.md` |
| 6 | Socket for Clients | 5 | `unit-06-client-sockets.md` |
| 7 | Socket for Servers | 5 | `unit-07-server-sockets.md` |
| 8 | Secure Socket | 4 | `unit-08-secure-sockets.md` |
| 9 | Nonblocking I/O | 3 | `unit-09-nonblocking-io.md` |
| 10 | UDP | 5 | `unit-10-udp.md` |
| 11 | IP Multicast | 2 | `unit-11-ip-multicast.md` |
| 12 | RMI | 2 | `unit-12-rmi.md` |

Every unit file follows the same four parts: **What is this chapter about?**, **Core concepts**, **Java code examples** and **Exam corner** (past questions plus exam takeaways). Inside them, each concept has a short **definition**, an everyday analogy and a real **example**; every program is followed by a **line-by-line** explanation. Mark a unit finished at the bottom of its page to earn 50 XP.

Review answers for old and model questions live in `answers/*.md` and show up under **Show answer** in Old questions, in Model questions, and on the Exam mode review screen.

## What keeps coming back

Pulled from the five past papers in the question bank. Open **Old questions** and sort by frequency for the live count.

- RMI — all five papers, as a short note, the architecture or a small program
- Secure sockets / JSSE — all five papers
- Multicast — four papers
- UDP client/server programs — four papers, usually in group C
- Multithreaded TCP server (daytime, echo, prime check) — three papers, always group C
- NetworkInterface, cookies, HTTP methods, client–server model, blocking vs non-blocking I/O — three papers each

## Program checklist

Programs that have appeared in past papers. Be able to write each one from memory.

- [ ] List all network interfaces
- [ ] Print IP and MAC address, say whether it is IPv4 or IPv6
- [ ] Split a URL into its parts
- [ ] Download a web page with `URL.openStream()`
- [ ] Read headers with `getContentType()`, `getContentLength()`, `getHeaderField(i)`
- [ ] Cookie policy that blocks `.gov` cookies
- [ ] Display socket information (address, port, local address, local port)
- [ ] Daytime server, single and multithreaded
- [ ] Two-way TCP chat
- [ ] Secure client socket with `SSLSocketFactory`
- [ ] UDP send/receive, even/odd server, BS → AD date converter
- [ ] UDP port scanner from 1024 upward
- [ ] Join a multicast group
- [ ] RMI: area of a triangle

## Writing a unit file

Copy this skeleton into `notes/unit-XX-name.md`. The block between the `---` lines is read by the app — `unit` decides where the file is listed, which quiz and question filters link to it, and which badge it counts towards.

Write callouts as quote blocks that start with a bold label — the app colours each kind:

| Start the quote with | Shown as |
|---|---|
| `> **Definition:**` | blue definition box — 1–2 exam-ready sentences |
| `> **Think of it like this:**` | yellow analogy box |
| `> **Example:**` | green real-world / TU scenario box |
| `> **Line by line:**` then one `> - ` bullet per key line | code explanation box under a program |
| `> **Exam takeaways:**` | orange bullet list to memorise |
| `> **Common mistake:**` | red warning box |

````markdown
---
title: Socket for Servers
unit: 7
summary: One sentence on what this unit is about.
---

# Unit 7 — Socket for Servers

## What is this chapter about?
Two or three plain sentences.

## Core concepts
### ServerSocket
> **Definition:** one or two sentences you could write in the exam.

- Short bullets, tables and ASCII diagrams.

> **Think of it like this:** an everyday analogy for the hard idea.

> **Example:** a real situation — ports, sockets, a TU or college scenario.

## Java code examples
```java
// a complete program that compiles
```

> **Line by line:**
> - `new ServerSocket(5000)` — what the line does, and why it matters.

## Exam corner
### Most-asked questions from this unit
- **2024, Q10** — Socket vs ServerSocket; chat application. *(3 + 7)*

### Exam takeaways
> **Exam takeaways:**
> - the facts to memorise
````

## Where everything lives

| What | File | Edit it when |
|---|---|---|
| Subject name, exam pattern, units | `subject.json` | starting a new subject |
| Syllabus topics | `syllabus.json` | the syllabus changes |
| Past papers | `old-questions.json` | a new paper comes out |
| Model sets with hints and answers | `model-questions.json` | you write practice answers |
| Quiz questions (also Exam mode Group A) | `quiz.json` — 4-option MCQs | you find a fact worth drilling |
| Review answers | `answers/*.md` | you write or improve an answer |
| Key terms for the arcade games | `terms.json` | you meet a class, port or option worth memorising |
| Course badges | `badges` in `subject.json` | you want a new goal to chase |
| Notes | `notes/*.md` and this file | always |

## Resources

- Elliotte Rusty Harold, *Java Network Programming*, 4th ed., O'Reilly — the course follows this book's chapter order
- Java SE API docs for `java.net`, `java.nio`, `javax.net.ssl`, `java.rmi`
- Past papers: 2025, 2024, 2017–2019 batch sets (already in the question bank)

## Revision log

| Date | What I covered | Next |
|---|---|---|
| | | |

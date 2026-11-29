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
| B | Attempt any six | 6 × 5 = 30 |
| C | Attempt any two | 2 × 10 = 20 |

Full marks 60, pass marks 24, three hours. Short-note questions are usually split 2.5 + 2.5.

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

Every unit file follows the same four parts: **What is this chapter about?**, **Core concepts**, **Java code examples** and **Exam corner** (past questions plus a five-point cheat sheet). Mark a unit finished at the bottom of its page to earn 50 XP.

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

Write analogies as quote blocks starting with `**Think of it like this:**` — the app shows them as highlighted callouts.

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
- Short bullets, tables and ASCII diagrams.

> **Think of it like this:** an everyday analogy for the hard idea.

## Java code examples
```java
// every line commented so a beginner can follow
```

## Exam corner
### Most-asked questions from this unit
- **2024, Q10** — Socket vs ServerSocket; chat application. *(3 + 7)*

### Quick revision cheat sheet
1. ...
````

## Where everything lives

| What | File | Edit it when |
|---|---|---|
| Subject name, exam pattern, units | `subject.json` | starting a new subject |
| Syllabus topics | `syllabus.json` | the syllabus changes |
| Past papers | `old-questions.json` | a new paper comes out |
| Model sets with hints and answers | `model-questions.json` | you write practice answers |
| Quiz questions | `quiz.json` | you find a fact worth drilling |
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

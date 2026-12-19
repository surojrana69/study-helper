---
title: Scope of Java sockets and Node.js
questions: 2025-B2
---
> **Definition:** **network programming** is writing programs that exchange data over a network using protocols such as TCP, UDP and HTTP. **Java sockets** (`java.net.Socket`, `ServerSocket`, `DatagramSocket`) and **Node.js** (JavaScript on the server, `net`/`http` modules) are two common platforms for it.

**Scope of Java sockets**

- Client–server applications: chat, file transfer, banking back-ends, multiplayer game servers.
- Low-level control: TCP streams, UDP datagrams, multicast, timeouts and socket options.
- Secure communication with JSSE (`SSLSocket`), scalable servers with NIO, distributed objects with RMI.
- Strengths: platform independent, strongly typed, multithreaded, large standard library — good for big enterprise systems.

**Scope of Node.js**

- Event-driven, **non-blocking** I/O on a single thread with an **event loop** — handles thousands of light connections.
- Real-time apps: chat, notifications, live dashboards (WebSockets / Socket.IO), REST APIs and microservices.
- Same language (JavaScript) on browser and server; huge npm package library.
- Weakness: CPU-heavy work blocks the event loop.

| | Java sockets | Node.js |
|---|---|---|
| Concurrency model | thread per client (or NIO) | single-threaded event loop |
| Typical use | enterprise servers, Android back-ends | real-time web apps, APIs |
| Language | Java (compiled, typed) | JavaScript (dynamic) |

> **Example:** an e-banking server in Nepal is commonly written in Java for reliability and security; the bank's live chat-support widget might run on Node.js for many simultaneous light connections.

> **Exam takeaways:**
> - Java sockets: reliable, portable, threaded, full TCP/UDP/SSL/RMI toolkit.
> - Node.js: event loop, non-blocking, ideal for real-time, many-connection apps.
> - Give one application example for each.

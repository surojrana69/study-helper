---
title: Client–server model and design considerations
questions: b2019-B2
---
> **Definition:** the **client–server model** divides a network application into **servers**, which wait on a known port and provide a service, and **clients**, which start the communication and request that service, using an agreed protocol.

> **Think of it like this:** a restaurant — customers (clients) order from a menu (protocol), the kitchen (server) cooks and returns the food.

> **Example:** a browser (client) requests `https://tu.edu.np` from TU's web server on port 443; the server returns the page.

Types: two-tier (client ↔ server), three-tier (presentation → logic → database), N-tier; the alternative is peer-to-peer.

**Design considerations of a network application**

1. **Protocol choice** — TCP for reliable, ordered data (files, chat); UDP for speed (video, games).
2. **Concurrency** — iterative (one client at a time) or concurrent (thread per client / thread pool / NIO).
3. **State** — stateful (remembers clients, e.g. sessions) or stateless (each request independent, easier to scale).
4. **Message format** — text lines, JSON or binary; character set (UTF-8); how a message ends.
5. **Reliability and timeouts** — handle dropped connections, set timeouts, retry.
6. **Security** — authentication, encryption (TLS), input validation.
7. **Performance and scalability** — caching, connection reuse, load balancing, non-blocking I/O.
8. **Port and addressing** — well-known port for the server; naming via DNS.

> **Exam takeaways:**
> - Server = passive, waits on a port; client = active, connects.
> - Name at least five design points: protocol, concurrency, state, format, timeouts, security, scale.

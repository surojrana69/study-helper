---
title: Client–server model and Java as a network programming language
questions: b2018-B12, b2017-B2
---
> **Definition:** the **client–server software model** splits an application into **servers** that provide services on known ports and **clients** that request those services over a network using a protocol.

> **Example:** a chat app: the server waits on port 5000; each user's app (client) connects, sends messages, and the server forwards them.

**Features / strengths of Java for network programming**

1. **Built-in networking libraries** — `java.net` (sockets, URLs, HTTP), `java.nio` (non-blocking I/O), `javax.net.ssl` (TLS), `java.rmi` (remote objects).
2. **Platform independence** — the same bytecode runs on Windows, Linux and Mac.
3. **Multithreading** — easy concurrent servers with `Thread` and thread pools.
4. **Security** — no pointers, type safety, security manager model, JSSE.
5. **Robust error handling** — checked exceptions (`IOException`) force handling of network failures.
6. **Object serialization and RMI** — send objects or call remote methods directly.
7. **Rich ecosystem** — mature tools and frameworks.

**Weaknesses**

1. No raw sockets or ICMP — tools like ping/traceroute are hard.
2. JVM start-up time and memory use are higher than C/C++.
3. Classic blocking I/O needs one thread per client (NIO is more complex).
4. Less low-level control over the network stack.

> **Exam takeaways:**
> - Define client and server roles first.
> - Strengths: libraries, portability, threads, security, exceptions, RMI. Weaknesses: no raw sockets, heavy JVM, blocking I/O.

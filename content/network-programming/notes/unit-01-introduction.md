---
title: Introduction
unit: 1
summary: What network programming is, why Java is good at it, and how client–server programs are planned.
---

# Unit 1 — Introduction

## What is this chapter about?

Network programming means writing programs that talk to other programs over a network, the same way you send a message and wait for a reply. This unit gives you the vocabulary every later unit uses: client, server, protocol, IP address, port. It also explains why Java is a comfortable language for this work.

## Core concepts

### Network and network programming

> **Definition:** **Network programming** is writing programs that exchange data with other programs over a network using agreed rules called **protocols** (such as TCP, UDP and HTTP).

- A **network** is a group of computers joined so they can share data, like houses on a street joined by roads.
- Data travels in small pieces called **packets**, like a long letter cut into numbered postcards and put back together at the other end.
- An **IP address** finds the computer. A **port number** (0–65535) finds the program on that computer.

> **Think of it like this:** the internet is a postal system. The IP address is the building's street address; the port is the flat number, so the letter reaches the right program and not just the right computer.

> **Example:** when you open `https://tu.edu.np`, your browser (a program) sends an HTTP request to port 443 on the TU web server's IP address. The web server program answers with the page.

### Scope — where network programming is used

| Area | Everyday example | Java tool you will learn |
|---|---|---|
| Web clients | a browser, a news app | `URL`, `HttpURLConnection` (units 3–5) |
| Servers | a website, a game server | `ServerSocket` (unit 7) |
| Chat and messaging | Messenger, Viber | TCP `Socket` (units 6–7) |
| Live video, online games | YouTube Live, PUBG | UDP `DatagramSocket` (unit 10) |
| Sending to many at once | stock price feeds, IPTV | `MulticastSocket` (unit 11) |
| Secure payment and login | eSewa, internet banking | `SSLSocket` (unit 8) |
| Calling code on another computer | a remote calculator service | RMI (unit 12) |
| Network tools | ping, port scanner, traceroute | `InetAddress`, sockets |

### Languages, tools and platforms

- **Java** — networking is built in (`java.net`, `java.nio`, `javax.net.ssl`, `java.rmi`). The same program runs on Windows, Linux and Mac.
- **Node.js** — JavaScript on the server. One thread handles many connections with an **event loop** (it keeps checking a to-do list instead of waiting on one job). Popular for chat apps and web APIs.
- **Python** — `socket` and `asyncio` modules; quick for scripts.
- **C / C++** — the original BSD sockets; very fast, but you manage memory yourself.
- **Tools** — `ping` (is the host alive?), `telnet` / `nc` (type raw text to a server), `netstat` (which ports are open?), Wireshark (see the real packets).

> **Example:** a Java socket server and a Node.js server can both serve the same Android app. Java is chosen for large, strongly typed back-ends (banking); Node.js for many light, real-time connections (chat, notifications).

### Client and server

> **Definition:** a **server** is a program that waits on a known port for requests and answers them; a **client** is a program that starts the conversation by sending a request.

- One machine can run both: your laptop is a client when you browse and a server when you run a local web server.
- The server is **passive** (it waits); the client is **active** (it connects).

```
  CLIENT                                 SERVER
  (browser, app)                         (waiting on host:port)
     |                                        |
     | ---------- 1. request -------------->  |
     |                                        |  2. do the work
     | <--------- 3. response --------------  |
```

### The client–server model

> **Definition:** the **client–server model** divides a networked application into **servers** that provide a service and **clients** that request it; the two communicate using an agreed **protocol**.

> **Think of it like this:** a restaurant. Customers (clients) order from a menu (the protocol). The kitchen (server) cooks and sends the food back. The kitchen never visits customers; it waits for orders.

| Type | How it is split | Example |
|---|---|---|
| Two-tier | client talks straight to the server | chat client ↔ chat server |
| Three-tier | presentation → application logic → database | browser → Spring/Node app → MySQL |
| N-tier | more layers (cache, load balancer, many services) | Daraz, Netflix |

**Peer-to-peer (P2P)** is the other model: every machine is both client and server, as in BitTorrent.

> **Example:** TU's exam result site is three-tier: your browser shows the page, an application server checks your symbol number, and a database holds the marks.

### Designing network software — what to decide first

1. **Protocol** — TCP when every byte must arrive in order (files, chat); UDP when speed matters more than a lost packet (video, games).
2. **Concurrency** — an *iterative* server serves one client at a time (one cashier); a *concurrent* server gives each client a thread (more counters).
3. **State** — *stateful* servers remember clients (a shopping cart); *stateless* servers treat every request alone (a vending machine).
4. **Message format** — text lines, JSON or raw bytes; agree on UTF-8 and on how a message ends.
5. **Failures and timeouts** — networks drop; always set a timeout so a program never hangs forever.
6. **Security** — encrypt with TLS, check passwords, never trust input.
7. **Performance and scale** — reuse connections, cache answers, use non-blocking I/O for many users.

> **Common mistake:** writing only "client sends, server replies". In a 5-mark answer, name at least five design considerations from the list above.

### Why Java is good for networking

**Strengths (features):**

- **Built-in libraries** — sockets, URLs, HTTP, SSL and RMI ship with the JDK.
- **Platform independent** — the same `.class` file runs on every operating system.
- **Multithreading** — `new Thread(...)` lets a server serve many clients at once.
- **Secure and robust** — no pointer errors, strong type checking, a security manager model.
- **Checked exceptions** — network calls throw `IOException`, so you must plan for failure.
- **Distributed objects** — RMI lets one Java program call methods in another.

**Weaknesses:**

- No easy access to **raw sockets** or ICMP (used by `ping` and traceroute).
- The JVM uses more memory and starts slower than a C program.
- Classic blocking I/O needs one thread per client, which gets heavy with thousands of users (NIO, unit 9, fixes this).

## Java code examples

### Example 1 — who am I? (your first network program)

```java
import java.net.InetAddress;

public class WhoAmI {
    public static void main(String[] args) throws Exception {
        InetAddress me = InetAddress.getLocalHost();
        System.out.println("Name: " + me.getHostName());
        System.out.println("IP:   " + me.getHostAddress());
    }
}
```

> **Line by line:**
> - `import java.net.InetAddress;` — brings in the class that represents an IP address. Every networking class lives in `java.net`.
> - `throws Exception` — network calls can fail (no network, unknown host), so `main` passes errors up instead of catching them. Fine for a short exam program.
> - `InetAddress.getLocalHost()` — a **factory method** that returns this computer's address object. `InetAddress` has no public constructor.
> - `me.getHostName()` — the computer's name, e.g. `my-laptop`.
> - `me.getHostAddress()` — the IP as text, e.g. `192.168.1.5`.

### Example 2 — a tiny client that reads from a real server

This connects to a public time server on **port 13** (the daytime service) and prints the one line it sends.

```java
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.Socket;

public class TimeClient {
    public static void main(String[] args) throws Exception {
        try (Socket socket = new Socket("time.nist.gov", 13)) {
            BufferedReader in = new BufferedReader(
                    new InputStreamReader(socket.getInputStream()));
            System.out.println("Server says: " + in.readLine());
        }
    }
}
```

> **Line by line:**
> - `new Socket("time.nist.gov", 13)` — looks up the host name (DNS) and opens a **TCP connection** to port 13. This one line is the "client connects" step of the client–server model.
> - `try ( ... )` — try-with-resources: the socket is **closed automatically** at the end, even if an error happens. Forgetting to close sockets leaks resources.
> - `socket.getInputStream()` — the raw bytes coming **from** the server.
> - `new InputStreamReader(...)` — turns bytes into characters.
> - `new BufferedReader(...)` — adds `readLine()`, so we can read one whole line of text.
> - `in.readLine()` — waits until the server sends a line (the date and time), then prints it.

## Exam corner

### Most-asked questions from this unit

- **2025, Q2** — Scope and applications of Java sockets and Node.js in network programming. *(5)*
- **2019 batch, Q2** — Define the client–server model; explain design considerations. *(5)*
- **2018 batch, Q12** — Client–server model; strengths and weaknesses of Java. *(5)*
- **2017 batch, Q2** — Client–server model; features of Java as a network language. *(5)*

The client–server definition appears in three of five papers — learn it word for word.

### Exam takeaways

> **Exam takeaways:**
> - **Network programming** = programs exchanging data over a network using protocols (TCP, UDP, HTTP).
> - **IP address** finds the computer; **port** finds the program.
> - **Server** waits on a known port and answers; **client** starts the conversation.
> - Designs: **two-tier, three-tier, N-tier**, and **peer-to-peer**.
> - Design checklist: **protocol, concurrency, state, message format, timeouts, security, scale**.
> - Java strengths: **built-in libraries, portable, threads, secure, checked exceptions, RMI**. Weaknesses: **no raw sockets/ICMP, heavier JVM, thread-per-client blocking I/O**.

**Key terms:** protocol · packet · IP address · port · client · server · two-tier · three-tier · P2P · iterative server · concurrent server · stateful · stateless

---
title: Introduction
unit: 1
summary: What network programming is, why Java is good at it, and how client–server programs are planned.
---

# Unit 1 — Introduction

## What is this chapter about?

This chapter sets the scene. Network programming simply means writing programs that talk to other programs over a network, the same way you send a message and wait for a reply. You will meet the client–server idea that every later unit builds on, and see why Java is a comfortable language for this work.

## Core concepts

### What network programming means

- A **network** is a group of computers joined together so they can share data — like houses on a street joined by roads.
- **Network programming** is writing code that sends and receives that data. Your program might fetch a web page, run a chat server, or call a method on another computer.
- Every message travels as small pieces called **packets** — like a long letter cut into numbered postcards. They are put back together at the other end.

> **Think of it like this:** the internet is a postal system. An **IP address** is the building's street address. A **port number** is the flat number inside the building, so the letter reaches the right program, not just the right computer.

### Scope — where network programming is used

| Area | Everyday example | Java tool you will learn |
|---|---|---|
| Web clients | browsers, app that shows news | `URL`, `HttpURLConnection` (units 3–5) |
| Servers | a website, a game server | `ServerSocket` (unit 7) |
| Chat and messaging | Messenger, Viber | TCP `Socket` (units 6–7) |
| Live video, games | YouTube Live, PUBG | UDP `DatagramSocket` (unit 10) |
| Broadcasting to many | stock price feeds, IPTV | `MulticastSocket` (unit 11) |
| Secure payments, login | eSewa, internet banking | `SSLSocket` (unit 8) |
| Remote programs | calling code on another server | RMI (unit 12) |
| Network tools | ping, port scanner, traceroute | `InetAddress`, sockets |

### Languages, tools and platforms

- **Java** — networking is built into the standard library (`java.net`, `java.nio`, `javax.net.ssl`, `java.rmi`). Write once, run on Windows, Linux or Mac.
- **Node.js** — JavaScript on the server. It handles many connections with one thread using an **event loop** (a to-do list it keeps checking instead of waiting on one job). Great for chat apps and APIs.
- **Python** — the `socket` and `asyncio` modules; quick for scripts and tools.
- **C / C++** — the original BSD sockets; very fast, but you manage memory yourself.
- **Tools** you will use while learning: `ping` (is the host alive?), `telnet` or `nc` (type raw text to a server), `netstat` (which ports are open?), Wireshark (see the actual packets).

### Client and server

- A **server** is a program that waits for requests and answers them. It sits on a known port, like a shop that opens at a fixed address.
- A **client** is a program that starts the conversation by sending a request, like a customer walking into the shop.
- One machine can run both. Your laptop is a client when you browse, and a server if you run a local web server.

```
  CLIENT                                 SERVER
  (browser, app)                         (waiting on host:port)
     |                                        |
     | ---------- 1. request -------------->  |
     |                                        |  2. do the work
     | <--------- 3. response --------------  |
     |                                        |
```

### The client–server model

**Definition:** the client–server model splits a networked application into two roles — **servers** that provide a service, and **clients** that ask for it — which talk using an agreed set of rules called a **protocol**.

> **Think of it like this:** a restaurant. Customers (clients) order from a menu (the protocol). The kitchen (server) cooks and sends food back. The kitchen does not visit customers; it waits for orders.

Kinds of client–server design:

| Type | How it is split | Example |
|---|---|---|
| Two-tier | client talks straight to the server | a chat client and chat server |
| Three-tier | presentation → logic → database | browser → Spring/Node app → MySQL |
| N-tier | more layers (cache, load balancer, many services) | Daraz, Netflix |

Peer-to-peer (P2P) is the other model: every machine is both client and server, like BitTorrent.

### Designing network software — what to decide first

1. **Which protocol?** TCP if every byte must arrive in order (files, chat). UDP if speed matters more than the odd lost packet (video, games).
2. **How many clients at once?** An *iterative* server serves one client at a time — like one cashier with a queue. A *concurrent* server gives each client a thread — like opening more counters.
3. **Does the server remember clients?** *Stateful* (remembers, like a shopping cart) or *stateless* (each request stands alone, like a vending machine).
4. **Message format.** Plain text lines, JSON, or raw bytes. Agree on the character set (UTF-8) and how a message ends.
5. **Failures and timeouts.** Networks drop. Always set a timeout so your program doesn't hang forever.
6. **Security.** Encrypt with TLS, check passwords, never trust input.
7. **Speed and scale.** Reuse connections, cache answers, use non-blocking I/O for many users.

### Why Java is good for networking

Strengths:

- **Batteries included** — sockets, URLs, HTTP, SSL and RMI all ship with the JDK.
- **Runs anywhere** — the same `.class` file works on every operating system.
- **Easy threads** — `new Thread(...)` lets a server serve many people at once.
- **Safe by design** — no pointer mistakes, strong type checking, and a security model.
- **Forces you to handle errors** — network calls throw `IOException`, so you must plan for failure.
- **Remote objects** — RMI lets one Java program call methods in another.

Weaknesses:

- No easy access to **raw sockets** or ICMP (the protocol `ping` uses), so tools like traceroute are awkward.
- The JVM uses more memory and starts slower than a C program.
- Classic blocking I/O needs one thread per client, which gets heavy with thousands of users (NIO in unit 9 fixes this).

## Java code examples

### Example 1 — your first network program: who am I?

```java
import java.net.InetAddress;            // the class that represents an IP address

public class WhoAmI {
    public static void main(String[] args) throws Exception {
        // Ask Java for this computer's own address
        InetAddress me = InetAddress.getLocalHost();

        // Print the computer's name, e.g. "my-laptop"
        System.out.println("Name: " + me.getHostName());

        // Print its IP address, e.g. "192.168.1.5"
        System.out.println("IP:   " + me.getHostAddress());
    }
}
```

### Example 2 — a tiny client that reads from a real server

This connects to a public time server on port 13 (the daytime service) and prints the one line it sends back.

```java
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.Socket;

public class TimeClient {
    public static void main(String[] args) throws Exception {
        // 1. Open a TCP connection to the server's address and port
        try (Socket socket = new Socket("time.nist.gov", 13)) {

            // 2. Wrap the raw byte stream so we can read text line by line
            BufferedReader in = new BufferedReader(
                    new InputStreamReader(socket.getInputStream()));

            // 3. The server sends one line with the date and time
            System.out.println("Server says: " + in.readLine());
        } // 4. try-with-resources closes the socket for us
    }
}
```

## Exam corner

### Most-asked questions from this unit

- **2025, Q2** — Scope and applications of Java sockets and Node.js in network programming. *(5)*
- **2019 batch, Q2** — Define the client–server model; explain design considerations. *(5)*
- **2018 batch, Q12** — Client–server model; strengths and weaknesses of Java. *(5)*
- **2017 batch, Q2** — Client–server model; features of Java as a network language. *(5)*

The client–server definition has been asked in three of the five papers — learn it word for word.

### Quick revision cheat sheet

1. **Network programming** = programs talking to programs over a network using protocols like TCP, UDP and HTTP.
2. **Server** waits on a known port and answers; **client** starts the conversation.
3. **Two-tier, three-tier, N-tier** and **peer-to-peer** are the main designs.
4. **Design checklist:** protocol, concurrency, state, data format, timeouts, security, scale.
5. **Java strengths:** built-in libraries, portable, threads, safe, forced error handling, RMI. **Weaknesses:** no raw sockets, heavier JVM, blocking I/O needs many threads.

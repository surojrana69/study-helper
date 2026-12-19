---
title: Socket for Servers
unit: 7
summary: Writing servers with ServerSocket — accepting clients, serving many at once with threads, logging, server options, and small HTTP servers.
---

# Unit 7 — Socket for Servers

## What is this chapter about?

Unit 6 was the customer; this unit is the shop. You will write programs that wait on a port, accept clients, and serve many of them at the same time with threads. Group C almost always has a server program, so this is one of the most valuable units.

## Core concepts

### What a server socket does

> **Definition:** a **server socket** (`java.net.ServerSocket`) is a socket that **binds** to a port on the server, **listens** for incoming connection requests, and **accepts** them, returning a new `Socket` for each client.

> **Think of it like this:** a hotel reception. The receptionist (ServerSocket) stays at the front desk at a known address. When a guest arrives, the receptionist hands them to a staff member (a new Socket) and goes back to waiting for the next guest.

```
          ServerSocket on port 5000
                    │
   client A ──►  accept() ──► Socket A ──► thread A serves A
   client B ──►  accept() ──► Socket B ──► thread B serves B
   client C ──►  accept() ──► Socket C ──► thread C serves C
                    │
           (loops forever, waiting for the next one)
```

> **Example:** a college library server listens on port 6000. Each student's Android app connects; the server accepts each one and answers "book available / not available".

### The basic server life cycle (constructing and connecting)

1. **Create and bind:** `ServerSocket server = new ServerSocket(port)` — binds to the port and starts listening.
2. **Accept:** `Socket client = server.accept()` — **blocks** until a client connects, then returns a socket for that client.
3. **Communicate:** `client.getInputStream()` / `client.getOutputStream()`.
4. **Close the client:** `client.close()`.
5. **Loop** back to step 2. Close the `ServerSocket` only when the whole server stops.

### Socket vs ServerSocket

| | `Socket` | `ServerSocket` |
|---|---|---|
| Used by | client (and the server, once per client) | server only |
| Main job | connect, send, receive, close | bind, listen, accept |
| Starts the conversation? | yes (connects) | no, waits in `accept()` |
| Has streams? | yes — input and output | no — it only hands out Sockets |
| Port | any free port (client side) | a fixed, well-known port |
| Typical constructor | `new Socket("host", 80)` | `new ServerSocket(80)` |
| Key methods | `getInputStream`, `getOutputStream`, `close` | `accept`, `bind`, `close`, `setSoTimeout` |

### Serving binary data

Some protocols send bytes, not text: the **time protocol** (port 37) sends seconds since 1 January 1900 as 4 raw bytes. Use `OutputStream.write(byte[])`, not a `Writer`.

### Multithreaded servers

> **Definition:** a **multithreaded (concurrent) server** handles each client in a separate thread, so many clients are served at the same time; an **iterative** server serves one client at a time.

> **Think of it like this:** an iterative server is a shop with one cashier — everybody queues. A multithreaded server opens a new counter for every customer.

- **Thread per client:** `new Thread(() -> handle(client)).start();` — simple, but 10,000 clients = 10,000 threads.
- **Thread pool:** `ExecutorService pool = Executors.newFixedThreadPool(50); pool.submit(task);` — a fixed team of workers takes jobs from a queue; safer under heavy load.

**Advantages of a threaded server**

1. One slow client no longer blocks everyone else.
2. Uses multi-core CPUs.
3. The server keeps accepting new clients while old ones are served.
4. Each client's code stays simple, straight-line logic.

> **Example:** on result day hundreds of students connect at once; a single-threaded server would make the 300th student wait for 299 others to finish.

### Writing to and reading from clients

Exactly like unit 6. A `PrintWriter(out, true)` flushes automatically on every `println`.

### Closing server sockets

- Close each client `Socket` when done with it; close the `ServerSocket` when the server shuts down (frees the port; check with `isClosed()`).
- After closing, the port may stay in **TIME_WAIT** for a minute; `setReuseAddress(true)` lets you restart quickly.

### Logging

> **Definition:** **logging** is recording server events to a file or console — an **audit log** (who connected, when, what was asked, response size) and an **error log** (exceptions and unexpected problems).

- Use `java.util.logging.Logger`: `Logger.getLogger("requests")`, then `logger.info(...)`, `logger.warning(...)`, `logger.log(Level.SEVERE, "msg", ex)`. Loggers are thread-safe. Never log passwords.

> **Think of it like this:** a shop's register book — every visitor noted (audit), anything that broke written in red (errors).

### Constructing server sockets

| Constructor | Meaning |
|---|---|
| `ServerSocket(int port)` | listen on this port, on all network cards |
| `ServerSocket(int port, int backlog)` | also set the **backlog** — how many clients may queue for `accept()` (default 50) |
| `ServerSocket(port, backlog, InetAddress bindAddr)` | listen on one specific network card |
| `ServerSocket()` + `bind(SocketAddress)` | **construct without binding** — set options first, then bind |

`new ServerSocket(0)` asks the OS for any free port. **`BindException`** = port already in use (or below 1024 without admin rights).

### Getting information about a server socket

`getInetAddress()` (local address; `0.0.0.0` = all cards), `getLocalPort()` (useful after port 0), `toString()`.

### Server socket options

| Option | Method | Meaning |
|---|---|---|
| **SO_TIMEOUT** | `setSoTimeout(ms)` | how long `accept()` waits before `SocketTimeoutException` (0 = forever) |
| **SO_REUSEADDR** | `setReuseAddress(true)` | bind even if the port is in TIME_WAIT — set **before** `bind()` |
| **SO_RCVBUF** | `setReceiveBufferSize(n)` | default receive buffer for accepted sockets — set before `bind()` |
| **Class of service** | `setPerformancePreferences(connTime, latency, bandwidth)` | what matters most, e.g. `(0, 1, 2)` = bandwidth first |

### HTTP servers from the textbook

- **Single-file server** — sends the same file for every request: read the request line, send `HTTP/1.0 200 OK`, headers, blank line, file bytes.
- **Redirector** — answers every request with `302 Found` and a `Location:` header to a new site.
- **JHTTP (full server)** — maps the path to a file under a root folder, guesses the MIME type, sends 200 or 404, uses a thread pool, and blocks `../` paths that try to escape the root.

## Java code examples

### Example 1 — daytime server (one client at a time)

```java
import java.io.OutputStreamWriter;
import java.io.Writer;
import java.net.ServerSocket;
import java.net.Socket;
import java.util.Date;

public class DaytimeServer {
    public static void main(String[] args) throws Exception {
        try (ServerSocket server = new ServerSocket(1313)) {
            System.out.println("Daytime server listening on port 1313");
            while (true) {
                try (Socket client = server.accept()) {
                    Writer out = new OutputStreamWriter(client.getOutputStream(), "US-ASCII");
                    out.write(new Date().toString() + "\r\n");
                    out.flush();
                }
            }
        }
    }
}
```

> **Line by line:**
> - `new ServerSocket(1313)` — bind and listen. The real daytime port 13 needs admin rights, so 1313 is used for testing.
> - `while (true)` — a server runs forever, serving client after client.
> - `server.accept()` — **blocks** until a client connects, then returns a `Socket` for that client.
> - `try (Socket client = ...)` — the client socket closes automatically after we reply.
> - `new OutputStreamWriter(client.getOutputStream(), "US-ASCII")` — a text writer to the client.
> - `out.write(new Date().toString() + "\r\n")` — the whole daytime protocol: send the current date/time as one line.
> - `out.flush()` — push it out before the socket closes.

### Example 2 — multithreaded TCP echo server

Asked in 2025 (10 marks).

```java
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.PrintWriter;
import java.net.ServerSocket;
import java.net.Socket;

public class EchoServer {
    public static void main(String[] args) throws Exception {
        try (ServerSocket server = new ServerSocket(7007)) {
            System.out.println("Echo server ready on 7007");
            while (true) {
                Socket client = server.accept();
                new Thread(() -> serve(client)).start();
            }
        }
    }

    private static void serve(Socket client) {
        try (client;
             BufferedReader in = new BufferedReader(new InputStreamReader(client.getInputStream()));
             PrintWriter out = new PrintWriter(client.getOutputStream(), true)) {
            String line;
            while ((line = in.readLine()) != null) {
                out.println("Echo: " + line);
            }
        } catch (Exception e) {
            System.err.println("Client error: " + e.getMessage());
        }
    }
}
```

> **Line by line:**
> - `new ServerSocket(7007)` — listen on 7007 (the standard echo port is 7).
> - `Socket client = server.accept()` — wait for the next client.
> - `new Thread(() -> serve(client)).start()` — **the multithreading line**: each client is handed to its own thread, and the main thread immediately loops back to `accept()` for the next client.
> - `try (client; ...)` — closes this client's socket and streams when its thread finishes.
> - `new BufferedReader(new InputStreamReader(client.getInputStream()))` — read the client's lines.
> - `new PrintWriter(client.getOutputStream(), true)` — `true` = auto-flush after each `println`.
> - `while ((line = in.readLine()) != null)` — keep serving until the client disconnects (`null`).
> - `out.println("Echo: " + line)` — the echo protocol: send back what was received.
> - `catch` — one client's error is logged without stopping the server.

A client to test it: `new Socket("localhost", 7007)`, then `println` a line and `readLine()` the echo — or simply `telnet localhost 7007`.

### Example 3 — multithreaded daytime server with a thread pool and logging

```java
import java.io.OutputStreamWriter;
import java.io.Writer;
import java.net.ServerSocket;
import java.net.Socket;
import java.util.Date;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.logging.Level;
import java.util.logging.Logger;

public class PooledDaytimeServer {
    private static final Logger log = Logger.getLogger("daytime");

    public static void main(String[] args) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(20);
        try (ServerSocket server = new ServerSocket(1313)) {
            while (true) {
                Socket client = server.accept();
                pool.submit(() -> {
                    try (client) {
                        log.info("Request from " + client.getRemoteSocketAddress());
                        Writer out = new OutputStreamWriter(client.getOutputStream());
                        out.write(new Date() + "\r\n");
                        out.flush();
                    } catch (Exception e) {
                        log.log(Level.WARNING, "Error serving client", e);
                    }
                });
            }
        }
    }
}
```

> **Line by line:**
> - `Logger.getLogger("daytime")` — one shared, thread-safe logger for all client threads.
> - `Executors.newFixedThreadPool(20)` — 20 reusable worker threads; extra clients wait in a queue instead of creating unlimited threads.
> - `server.accept()` — the main thread only accepts.
> - `pool.submit(() -> { ... })` — hands the client to a free worker.
> - `log.info("Request from " + client.getRemoteSocketAddress())` — **audit log**: who connected (IP:port) and when.
> - `out.write(new Date() + "\r\n")` + `flush()` — the daytime reply.
> - `log.log(Level.WARNING, ..., e)` — **error log** with the exception details.

### Example 4 — two-way chat: server and client

Asked in 2024 (7 marks) and the 2017 batch (10 marks).

```java
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.PrintWriter;
import java.net.ServerSocket;
import java.net.Socket;

public class ChatServer {
    public static void main(String[] args) throws Exception {
        try (ServerSocket server = new ServerSocket(5000);
             Socket client = server.accept();
             BufferedReader in = new BufferedReader(new InputStreamReader(client.getInputStream()));
             PrintWriter out = new PrintWriter(client.getOutputStream(), true);
             BufferedReader keyboard = new BufferedReader(new InputStreamReader(System.in))) {

            System.out.println("Client connected. Type 'bye' to quit.");
            String fromClient;
            while ((fromClient = in.readLine()) != null) {
                System.out.println("Client: " + fromClient);
                if (fromClient.equalsIgnoreCase("bye")) break;
                System.out.print("You: ");
                String reply = keyboard.readLine();
                out.println(reply);
                if (reply.equalsIgnoreCase("bye")) break;
            }
        }
    }
}
```

> **Line by line (server):**
> - `new ServerSocket(5000)` then `server.accept()` — listen on 5000 and wait for one chat partner.
> - `in` — reads lines **from** the client; `out` (auto-flush) — writes lines **to** the client.
> - `keyboard` — reads what the server user types (`System.in`).
> - `while ((fromClient = in.readLine()) != null)` — wait for the client's message; `null` means the client left.
> - `equalsIgnoreCase("bye")` — either side can end the chat by typing `bye`.
> - `keyboard.readLine()` then `out.println(reply)` — type a reply and send it.

```java
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.PrintWriter;
import java.net.Socket;

public class ChatClient {
    public static void main(String[] args) throws Exception {
        try (Socket socket = new Socket("localhost", 5000);
             BufferedReader in = new BufferedReader(new InputStreamReader(socket.getInputStream()));
             PrintWriter out = new PrintWriter(socket.getOutputStream(), true);
             BufferedReader keyboard = new BufferedReader(new InputStreamReader(System.in))) {

            while (true) {
                System.out.print("You: ");
                String msg = keyboard.readLine();
                out.println(msg);
                if (msg.equalsIgnoreCase("bye")) break;
                String reply = in.readLine();
                if (reply == null) break;
                System.out.println("Server: " + reply);
                if (reply.equalsIgnoreCase("bye")) break;
            }
        }
    }
}
```

> **Line by line (client):**
> - `new Socket("localhost", 5000)` — connect to the chat server (use the server's IP on another computer).
> - `keyboard.readLine()` + `out.println(msg)` — type a message and send it (the client speaks first).
> - `in.readLine()` — wait for the server's reply; `null` = the server hung up.
> - The two programs take turns: client sends → server replies → client sends…

### Example 5 — construct without binding, set options, then bind

```java
import java.net.InetSocketAddress;
import java.net.ServerSocket;

public class ConfiguredServer {
    public static void main(String[] args) throws Exception {
        ServerSocket server = new ServerSocket();
        server.setReuseAddress(true);
        server.setReceiveBufferSize(128 * 1024);
        server.setSoTimeout(30_000);
        server.setPerformancePreferences(0, 1, 2);
        server.bind(new InetSocketAddress(6000), 100);
        System.out.println("Listening: " + server);
        System.out.println("Port: " + server.getLocalPort());
        server.close();
    }
}
```

> **Line by line:**
> - `new ServerSocket()` — created but **not bound**, so options that must come before binding can be set.
> - `setReuseAddress(true)` — SO_REUSEADDR: restart even if the port is in TIME_WAIT.
> - `setReceiveBufferSize(128 * 1024)` — SO_RCVBUF for every accepted socket.
> - `setSoTimeout(30_000)` — SO_TIMEOUT: `accept()` throws `SocketTimeoutException` after 30 s with no client.
> - `setPerformancePreferences(0, 1, 2)` — bandwidth matters most, then latency, then connection time.
> - `bind(new InetSocketAddress(6000), 100)` — now bind to port 6000 with a backlog queue of 100.
> - `server` / `getLocalPort()` — print information about the server socket.

## Exam corner

### Most-asked questions from this unit

- **2025, Q10** — TCP echo server using threads, with code and advantages. *(7 + 3)*
- **2024, Q10** — Socket vs ServerSocket; simple console chat application. *(3 + 7)*
- **2019 batch, Q10** — Multithreaded TCP server and client: is the number prime or composite? *(10)*
- **2018 batch, Q19** — Multithreaded TCP client and server for a daytime service. *(10)*
- **2017 batch, Q6** — Server-side daytime program. *(5)*
- **2017 batch, Q9** — Constructing and connecting server sockets; server socket options. *(10)*
- **2017 batch, Q10** — Basic two-way communication between client and server. *(10)*

The pattern is always the same: `accept()` in a loop → a new thread per client → read, process, reply.

### Exam takeaways

> **Exam takeaways:**
> - `ServerSocket` = **bind, listen, accept**; each `accept()` returns a new `Socket` for one client.
> - Life cycle: create/bind → `accept()` (blocks) → streams → close client → loop.
> - Multithreaded = `new Thread(() -> handle(client)).start()` or a thread pool. Advantages: no blocking, uses all cores, keeps accepting, simple per-client code.
> - Constructors: `(port)`, `(port, backlog)`, `(port, backlog, bindAddr)`, or `()` + `bind()` to set options first.
> - Options: **SO_TIMEOUT** (accept waits), **SO_REUSEADDR**, **SO_RCVBUF**, `setPerformancePreferences`.
> - Log with `java.util.logging.Logger` (audit + errors). Close client sockets and the server socket.
> - Daytime = port **13**, echo = **7**, time = **37**.

**Key terms:** ServerSocket · bind · listen · accept · backlog · iterative server · multithreaded server · thread pool · BindException · TIME_WAIT · audit log · SO_TIMEOUT · SO_REUSEADDR

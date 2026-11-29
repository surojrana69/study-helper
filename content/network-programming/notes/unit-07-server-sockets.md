---
title: Socket for Servers
unit: 7
summary: Writing servers with ServerSocket — accepting clients, serving many at once with threads, logging, server options, and small HTTP servers.
---

# Unit 7 — Socket for Servers

## What is this chapter about?

Unit 6 was the customer. This unit is the shop. You will write programs that wait on a port, accept clients, and serve many of them at the same time with threads. Group C almost always has a server program in it, so this is one of the most valuable units.

## Core concepts

### What a server socket does

A `java.net.ServerSocket` **binds** to a port, **listens**, and **accepts** connections. For each client it accepts, it hands you an ordinary `Socket` to talk on.

> **Think of it like this:** a hotel reception. The receptionist (ServerSocket) stays at the front desk on a known address. When a guest arrives, the receptionist hands them over to a staff member (a new Socket) and goes back to waiting for the next guest.

```
          ServerSocket on port 5000
                    │
   client A ──►  accept() ──► Socket A ──► thread A serves A
   client B ──►  accept() ──► Socket B ──► thread B serves B
   client C ──►  accept() ──► Socket C ──► thread C serves C
                    │
           (loops forever, waiting for the next one)
```

### The basic server life cycle

1. `ServerSocket server = new ServerSocket(port)` — bind and start listening.
2. `Socket client = server.accept()` — **blocks** (waits) until a client connects.
3. Use `client.getInputStream()` / `getOutputStream()` to talk.
4. `client.close()` — finish with that client.
5. Go back to step 2.

### Socket vs ServerSocket

| | `Socket` | `ServerSocket` |
|---|---|---|
| Used by | client (and the server, once per client) | server only |
| Main job | connect, send, receive, close | bind, listen, accept |
| Starts the conversation? | yes, calls `connect` | no, waits in `accept()` |
| Has streams? | yes — input and output | no — it only hands out Sockets |
| Port | any free port (client) | a fixed, known port |
| Typical constructor | `new Socket("host", 80)` | `new ServerSocket(80)` |

### Serving binary data

Some protocols send bytes, not text. The **time protocol** (port 37) sends the number of seconds since 1 January 1900 as 4 raw bytes. Use `OutputStream.write(byte[])` instead of a `Writer`.

### Multithreaded servers

An **iterative** server handles one client at a time — like a shop with one cashier: everybody waits. A **multithreaded** server starts a new thread for each client — like opening a new counter for every customer.

Two styles:

- **Thread per client:** `new Thread(() -> handle(client)).start();` Simple, but 10,000 clients means 10,000 threads.
- **Thread pool:** `ExecutorService pool = Executors.newFixedThreadPool(50); pool.submit(task);` A fixed team of workers takes jobs from a queue. Safer under heavy load.

**Advantages of a threaded server:**

1. One slow client no longer blocks everyone else.
2. Uses multi-core CPUs properly.
3. The server keeps accepting new clients while old ones are being served.
4. Each client's code is simple, straight-line logic.

### Writing to and reading from clients

Exactly like unit 6: `client.getInputStream()` to read, `client.getOutputStream()` to write, `flush()` after writing. A `PrintWriter(out, true)` flushes automatically on every `println`.

### Closing server sockets

- Close each client `Socket` when you're done with it.
- Close the `ServerSocket` when the whole server shuts down — this frees the port. `isClosed()` tells you if it's closed.
- After closing, the port may stay in **TIME_WAIT** for a minute. `setReuseAddress(true)` lets you restart quickly.

### Logging — what and how

- **What to log:** an **audit log** (who connected, when, what they asked for, response size) and an **error log** (exceptions and unexpected problems). Don't log passwords.
- **How:** use `java.util.logging.Logger`. Get one with `Logger.getLogger("requests")`; write with `logger.info(...)`, `logger.warning(...)`, `logger.log(Level.SEVERE, "msg", ex)`. Logger is thread-safe, so every client thread can use the same one.

> **Think of it like this:** a shop's register book. Every visitor is noted (audit), and anything that broke is written in red (errors). When something goes wrong at 3 a.m., the log is your witness.

### Constructing server sockets

| Constructor | Meaning |
|---|---|
| `ServerSocket(int port)` | listen on this port, on all network cards |
| `ServerSocket(int port, int backlog)` | also set the **backlog** — how many clients may queue waiting for `accept()` (default 50) |
| `ServerSocket(port, backlog, InetAddress bindAddr)` | listen on one specific network card only |
| `ServerSocket()` + `bind(SocketAddress)` | **construct without binding** — set options first, then bind |

`new ServerSocket(0)` asks the OS for any free port. A `BindException` means the port is already in use (or below 1024 without admin rights).

### Getting information about a server socket

- `getInetAddress()` — the local address it listens on (`0.0.0.0` means all cards).
- `getLocalPort()` — the port (useful after asking for port 0).
- `toString()` — `ServerSocket[addr=0.0.0.0/0.0.0.0,localport=5000]`.

### Server socket options

| Option | Method | Meaning |
|---|---|---|
| **SO_TIMEOUT** | `setSoTimeout(ms)` | how long `accept()` waits before throwing `SocketTimeoutException` (0 = forever) |
| **SO_REUSEADDR** | `setReuseAddress(true)` | bind even if the port is still in TIME_WAIT — set **before** `bind()` |
| **SO_RCVBUF** | `setReceiveBufferSize(n)` | default receive buffer for accepted sockets — set before `bind()` to matter for big buffers |
| **Class of service** | `setPerformancePreferences(connTime, latency, bandwidth)` | tell the OS what matters most, e.g. `(0, 1, 2)` = bandwidth first |

### HTTP servers — three small ones from the book

- **Single-file server** — sends the same file to every request, whatever the URL. Shows the minimum: read the request line, send `HTTP/1.0 200 OK`, headers, blank line, file bytes.
- **Redirector** — answers every request with `HTTP/1.0 302 Found` and a `Location:` header pointing to a new site. Useful when a site moves.
- **Full-fledged HTTP server (JHTTP)** — reads the requested path, finds the file under a root folder, guesses its MIME type with `URLConnection.getFileNameMap()`, sends 200 or 404, and uses a thread pool for many clients. It also refuses paths that try to escape the root folder (`../`).

## Java code examples

### Example 1 — daytime server (single client at a time)

```java
import java.io.OutputStreamWriter;
import java.io.Writer;
import java.net.ServerSocket;
import java.net.Socket;
import java.util.Date;

public class DaytimeServer {
    public static void main(String[] args) throws Exception {
        // Port 13 needs admin rights on most systems, so we use 1313 for testing
        try (ServerSocket server = new ServerSocket(1313)) {
            System.out.println("Daytime server listening on port 1313");

            while (true) {                                    // serve clients forever
                try (Socket client = server.accept()) {       // wait for the next client
                    Writer out = new OutputStreamWriter(client.getOutputStream(), "US-ASCII");
                    out.write(new Date().toString() + "\r\n"); // send today's date and time
                    out.flush();                               // push it out
                }                                              // client socket closes here
            }
        }
    }
}
```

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
        try (ServerSocket server = new ServerSocket(7007)) {        // echo is normally port 7
            System.out.println("Echo server ready on 7007");
            while (true) {
                Socket client = server.accept();                     // wait for a client
                new Thread(() -> serve(client)).start();             // give it its own thread
            }
        }
    }

    // Runs in a separate thread for each client
    private static void serve(Socket client) {
        try (client;                                                  // close when done
             BufferedReader in = new BufferedReader(new InputStreamReader(client.getInputStream()));
             PrintWriter out = new PrintWriter(client.getOutputStream(), true)) {  // true = auto-flush

            String line;
            while ((line = in.readLine()) != null) {                 // until the client hangs up
                out.println("Echo: " + line);                        // send the same line back
            }
        } catch (Exception e) {
            System.err.println("Client error: " + e.getMessage());
        }
    }
}
```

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
    private static final Logger log = Logger.getLogger("daytime");   // one shared, thread-safe logger

    public static void main(String[] args) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(20);      // 20 worker threads

        try (ServerSocket server = new ServerSocket(1313)) {
            while (true) {
                Socket client = server.accept();
                pool.submit(() -> {                                   // a worker takes the job
                    try (client) {
                        log.info("Request from " + client.getRemoteSocketAddress());   // audit log
                        Writer out = new OutputStreamWriter(client.getOutputStream());
                        out.write(new Date() + "\r\n");
                        out.flush();
                    } catch (Exception e) {
                        log.log(Level.WARNING, "Error serving client", e);              // error log
                    }
                });
            }
        }
    }
}
```

### Example 4 — two-way chat: server and client

Asked in 2024 (7 marks) and the 2017 batch (10 marks).

```java
// ChatServer.java — run this first
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.PrintWriter;
import java.net.ServerSocket;
import java.net.Socket;

public class ChatServer {
    public static void main(String[] args) throws Exception {
        try (ServerSocket server = new ServerSocket(5000);
             Socket client = server.accept();                                   // wait for one friend
             BufferedReader in = new BufferedReader(new InputStreamReader(client.getInputStream()));
             PrintWriter out = new PrintWriter(client.getOutputStream(), true);
             BufferedReader keyboard = new BufferedReader(new InputStreamReader(System.in))) {

            System.out.println("Client connected. Type 'bye' to quit.");
            String fromClient;
            while ((fromClient = in.readLine()) != null) {          // 1. read the client's message
                System.out.println("Client: " + fromClient);
                if (fromClient.equalsIgnoreCase("bye")) break;

                System.out.print("You: ");
                String reply = keyboard.readLine();                 // 2. type a reply
                out.println(reply);                                 // 3. send it
                if (reply.equalsIgnoreCase("bye")) break;
            }
        }
    }
}
```

```java
// ChatClient.java — run this second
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
                String msg = keyboard.readLine();          // 1. type a message
                out.println(msg);                          // 2. send it
                if (msg.equalsIgnoreCase("bye")) break;

                String reply = in.readLine();              // 3. wait for the server's reply
                if (reply == null) break;                  // server hung up
                System.out.println("Server: " + reply);
                if (reply.equalsIgnoreCase("bye")) break;
            }
        }
    }
}
```

### Example 5 — construct without binding, set options, then bind

```java
import java.net.InetSocketAddress;
import java.net.ServerSocket;

public class ConfiguredServer {
    public static void main(String[] args) throws Exception {
        ServerSocket server = new ServerSocket();          // created but not bound yet

        server.setReuseAddress(true);                       // SO_REUSEADDR: restart quickly
        server.setReceiveBufferSize(128 * 1024);            // SO_RCVBUF for accepted sockets
        server.setSoTimeout(30_000);                        // accept() gives up after 30 s
        server.setPerformancePreferences(0, 1, 2);          // care most about bandwidth

        server.bind(new InetSocketAddress(6000), 100);      // now bind, backlog of 100
        System.out.println("Listening: " + server);         // info via toString()
        System.out.println("Port: " + server.getLocalPort());
        server.close();
    }
}
```

## Exam corner

### Most-asked questions from this unit

- **2025, Q10** — TCP echo server using threads, with code and advantages. *(7 + 3)*
- **2024, Q10** — Socket vs ServerSocket; simple console chat application. *(3 + 7)*
- **2019 batch, Q10** — Multithreaded TCP server and client: is the number prime or composite? *(10)*
- **2018 batch, Q19** — Multithreaded TCP client and server for a daytime service. *(10)*
- **2017 batch, Q6** — Server-side daytime program. *(5)*
- **2017 batch, Q9** — Constructing and connecting server sockets; server socket options. *(10)*
- **2017 batch, Q10** — Basic two-way communication between client and server. *(10)*

This unit has the most past questions of any unit, and a multithreaded server has been asked three years running. The pattern is always the same: `accept()` in a loop, a new thread per client, then the read → process → reply logic.

### Quick revision cheat sheet

1. `ServerSocket` = **bind, listen, accept**; each `accept()` returns a new `Socket` for one client.
2. Multithreaded = `new Thread(() -> handle(client)).start()` or a thread pool. Advantages: no blocking, uses all cores, keeps accepting.
3. Constructors: `(port)`, `(port, backlog)`, `(port, backlog, bindAddr)`, or `()` + `bind()` to set options first.
4. Options: **SO_TIMEOUT** (accept waits), **SO_REUSEADDR**, **SO_RCVBUF**, `setPerformancePreferences`.
5. Log with `java.util.logging.Logger`: audit who/when/what, plus errors. Close client sockets and the server socket.

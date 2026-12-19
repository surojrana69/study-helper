---
title: Socket for Clients
unit: 6
summary: Opening TCP connections with Socket, reading and writing, the different constructors, finding out about a socket, and the options you can tune.
---

# Unit 6 — Socket for Clients

## What is this chapter about?

URLs and HTTP sit on top of something simpler: the **socket**. This unit shows how a client program opens a TCP connection to any server, sends and receives bytes, and tunes the connection with options like timeouts. Units 7–8 build on this.

## Core concepts

### What a socket is

> **Definition:** a **socket** is one endpoint of a two-way communication link between two programs on a network, identified by an **IP address and a port number**. In Java, `java.net.Socket` is a **client** TCP socket.

> **Think of it like this:** a phone call. Your phone is your socket, the other person's phone is theirs. Once connected, both can talk and listen until someone hangs up.

**Functions of a client socket (`Socket`)**

1. **Connect** to a remote machine
2. **Send** data
3. **Receive** data
4. **Close** the connection

A server needs three more — **bind** to a port, **listen**, and **accept** connections — which is `ServerSocket`'s job (unit 7).

> **Definition:** **TCP** (Transmission Control Protocol) is a connection-oriented transport protocol that delivers a reliable, ordered stream of bytes, resending lost packets — like registered post with tracking.

```
  your program                                     server program
  ┌──────────┐   TCP connection (two-way pipe)   ┌──────────┐
  │  Socket  │ ════════════════════════════════  │  Socket  │
  │ 192.168. │   getOutputStream()  ───────►      │ port 13  │
  │ 1.5:52344│   ◄─────── getInputStream()        │          │
  └──────────┘                                   └──────────┘
```

> **Example:** when your browser loads `tu.edu.np`, it opens a TCP socket from `192.168.1.5:52344` (your IP, a random local port) to `202.70.x.x:443` (TU's IP, the HTTPS port).

### TCP sockets vs UDP sockets

| | TCP socket (`Socket`, `ServerSocket`) | UDP socket (`DatagramSocket`) |
|---|---|---|
| Connection | connection-oriented (handshake first) | connectionless |
| Reliability | guaranteed, ordered, no duplicates | may lose, duplicate or reorder packets |
| Data unit | continuous byte **stream** | separate **datagrams** (packets) |
| Speed / overhead | slower, more overhead | faster, little overhead |
| Java API | `getInputStream()` / `getOutputStream()` | `send(DatagramPacket)` / `receive(DatagramPacket)` |
| Applications | web (HTTP), email (SMTP), file transfer (FTP), chat | DNS lookups, video/voice calls, online games, live streaming |

> **Think of it like this:** TCP is a phone call — connect first, every word arrives in order. UDP is sending postcards — no setup, each card travels alone and a few may get lost.

### Investigating protocols with telnet

`telnet time.nist.gov 13` connects and prints the time. Typing into telnet is exactly what your program does — it shows you what to send and what comes back.

### Reading from and writing to servers

- `socket.getInputStream()` — bytes **from** the server; wrap in `InputStreamReader` + `BufferedReader` for text lines.
- `socket.getOutputStream()` — bytes **to** the server; wrap in `OutputStreamWriter` or `PrintWriter`.
- **Always `flush()`** after writing. Output is buffered like a bucket — nothing is sent until you tip it out.
- `shutdownOutput()` says "I've finished sending" while still allowing reading.

> **Common mistake:** forgetting `flush()` — the client waits for a reply while its request is still sitting in the buffer, so both sides hang.

### Constructing and connecting sockets

| Constructor | When to use it |
|---|---|
| `Socket(String host, int port)` | usual way: look up and connect immediately |
| `Socket(InetAddress host, int port)` | you already have the address |
| `Socket(host, port, InetAddress localAddr, int localPort)` | choose which of *your* network cards to connect from |
| `Socket()` then `connect(SocketAddress, timeoutMs)` | set options first, then connect with a timeout |
| `Socket(Proxy proxy)` | connect through a SOCKS proxy |

- Errors: `UnknownHostException` (name not found), `ConnectException` (nothing listening on that port), `SocketTimeoutException` (too slow).
- **`InetSocketAddress`** bundles IP + port: `new InetSocketAddress("tu.edu.np", 80)`; used with `connect()`.

### Getting information about a socket

| Method | Gives |
|---|---|
| `getInetAddress()` | remote machine's address |
| `getPort()` | remote port (e.g. 80) |
| `getLocalAddress()` | your own address for this connection |
| `getLocalPort()` | your own port, chosen by the OS (e.g. 52344) |
| `isConnected()` | has it *ever* connected? (stays true after close!) |
| `isClosed()` | has it been closed? |
| `isBound()` | has it got a local port? |
| `toString()` | `Socket[addr=..., port=..., localport=...]` |

Open **right now** = `s.isConnected() && !s.isClosed()`.

### Socket options (configuring a TCP client socket)

> **Definition:** **socket options** are settings that change how the operating system handles a socket (buffering, timeouts, delays, closing behaviour).

| Option | Method | What it does |
|---|---|---|
| **TCP_NODELAY** | `setTcpNoDelay(true)` | Send small packets immediately, turning off **Nagle's algorithm** (which waits to bundle tiny pieces, like waiting to fill a bus). For games and terminals. |
| **SO_LINGER** | `setSoLinger(true, secs)` | How long `close()` waits to deliver unsent data; `0` = drop it and reset. |
| **SO_TIMEOUT** | `setSoTimeout(ms)` | How long `read()` waits before `SocketTimeoutException` (socket stays open). `0` = forever. |
| **SO_RCVBUF / SO_SNDBUF** | `setReceiveBufferSize(n)` / `setSendBufferSize(n)` | Size of receive/send buffers; bigger is better for large transfers. A hint to the OS. |
| **SO_KEEPALIVE** | `setKeepAlive(true)` | After ~2 hours of silence, send a probe so dead connections are noticed. |
| **OOBINLINE** | `setOOBInline(true)` | Receive urgent bytes (`sendUrgentData()`) in the normal stream. |
| **SO_REUSEADDR** | `setReuseAddress(true)` | Reuse a port still in TIME_WAIT; set before binding. |
| **IP_TOS** | `setTrafficClass(int)` | Ask routers for low delay / high throughput / reliability (express vs economy post). |

> **Example:** a PUBG-style game client sets `TCP_NODELAY` so each movement is sent at once, and `SO_TIMEOUT` so it can show "Reconnecting…" instead of freezing.

### Sockets in GUI applications

- **Whois** — a text protocol on port **43**: send a domain name plus `\r\n`, the server replies with who owns it.
- Put socket code in its own class (a **network client library**, e.g. `Whois.lookUp(name)`) and never run it on the Swing event thread — use a background thread or `SwingWorker` so the window doesn't freeze.

## Java code examples

### Example 1 — read from a server (daytime client)

```java
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.Socket;

public class DaytimeClient {
    public static void main(String[] args) {
        try (Socket socket = new Socket("time.nist.gov", 13)) {
            socket.setSoTimeout(15000);
            BufferedReader in = new BufferedReader(
                    new InputStreamReader(socket.getInputStream(), "US-ASCII"));
            System.out.println(in.readLine());
        } catch (Exception e) {
            System.err.println("Could not get the time: " + e);
        }
    }
}
```

> **Line by line:**
> - `new Socket("time.nist.gov", 13)` — DNS lookup + TCP connect to port 13 (daytime). Inside `try (...)` so it closes automatically.
> - `socket.setSoTimeout(15000)` — SO_TIMEOUT: if no data arrives within 15 s, `readLine()` throws instead of waiting forever.
> - `getInputStream()` wrapped in `InputStreamReader(..., "US-ASCII")` and `BufferedReader` — read the server's bytes as text lines.
> - `in.readLine()` — the daytime server sends exactly one line (the date and time) and closes.
> - `catch (Exception e)` — prints a friendly message for `UnknownHostException`, `ConnectException` or a timeout.

### Example 2 — write to a server and read the reply (whois)

```java
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStreamWriter;
import java.io.Writer;
import java.net.Socket;

public class WhoisClient {
    public static void main(String[] args) throws Exception {
        try (Socket socket = new Socket("whois.verisign-grs.com", 43)) {
            Writer out = new OutputStreamWriter(socket.getOutputStream(), "US-ASCII");
            out.write("google.com\r\n");
            out.flush();

            BufferedReader in = new BufferedReader(new InputStreamReader(socket.getInputStream()));
            String line;
            while ((line = in.readLine()) != null) {
                System.out.println(line);
            }
        }
    }
}
```

> **Line by line:**
> - `new Socket("whois.verisign-grs.com", 43)` — connect to a whois server (port 43).
> - `new OutputStreamWriter(socket.getOutputStream(), "US-ASCII")` — a text writer on the bytes going **to** the server.
> - `out.write("google.com\r\n")` — the whois request is just the domain name ending with `\r\n`.
> - `out.flush()` — actually sends the buffered text; without it the server never sees the request.
> - The `while` loop reads every reply line until the server closes the connection (`readLine()` returns `null`).

### Example 3 — display socket information

Asked in the 2017 batch paper.

```java
import java.net.Socket;

public class SocketInfo {
    public static void main(String[] args) throws Exception {
        try (Socket s = new Socket("www.google.com", 80)) {
            System.out.println("Remote address: " + s.getInetAddress());
            System.out.println("Remote port:    " + s.getPort());
            System.out.println("Local address:  " + s.getLocalAddress());
            System.out.println("Local port:     " + s.getLocalPort());
            System.out.println("Open now?       " + (s.isConnected() && !s.isClosed()));
            System.out.println(s);
        }
    }
}
```

> **Line by line:**
> - `new Socket("www.google.com", 80)` — connect so there is real information to show.
> - `getInetAddress()` — the server's address (`www.google.com/142.250.x.x`).
> - `getPort()` — the server's port, **80**.
> - `getLocalAddress()` — which of *our* IPs the OS used (e.g. `/192.168.1.5`).
> - `getLocalPort()` — the temporary port the OS chose for our end (e.g. 52344).
> - `isConnected() && !isClosed()` — the correct "open right now" test.
> - `System.out.println(s)` — `toString()` shows all of it on one line.

### Example 4 — construct first, set options, then connect with a timeout

```java
import java.net.InetSocketAddress;
import java.net.Socket;

public class TunedSocket {
    public static void main(String[] args) throws Exception {
        Socket s = new Socket();
        s.setTcpNoDelay(true);
        s.setKeepAlive(true);
        s.setSoTimeout(10_000);
        s.setReceiveBufferSize(64 * 1024);
        s.setSoLinger(true, 5);
        s.setTrafficClass(0x10);

        s.connect(new InetSocketAddress("example.com", 80), 3000);
        System.out.println("Connected: " + s);
        System.out.println("TCP_NODELAY on? " + s.getTcpNoDelay());
        s.close();
    }
}
```

> **Line by line:**
> - `new Socket()` — an unconnected socket, so options can be set first (some, like buffer size, work best before connecting).
> - `setTcpNoDelay(true)` — TCP_NODELAY: send small writes immediately.
> - `setKeepAlive(true)` — SO_KEEPALIVE: detect a dead peer on an idle connection.
> - `setSoTimeout(10_000)` — SO_TIMEOUT: `read()` waits at most 10 s.
> - `setReceiveBufferSize(64 * 1024)` — SO_RCVBUF: ask for a 64 KB receive buffer.
> - `setSoLinger(true, 5)` — SO_LINGER: `close()` waits up to 5 s to finish sending.
> - `setTrafficClass(0x10)` — IP_TOS: request "low delay" service.
> - `connect(new InetSocketAddress("example.com", 80), 3000)` — connect, but give up after 3 s.
> - `getTcpNoDelay()` — read an option back to confirm it.

## Exam corner

### Most-asked questions from this unit

- **2019 batch, Q5** — Functions of a socket; configuration options of a TCP client socket. *(5)*
- **2018 batch, Q15** — Define a socket; differentiate TCP and UDP sockets with applications. *(5)*
- **2017 batch, Q5** — Program to display socket information (address, port, local address, local port). *(5)*

### Exam takeaways

> **Exam takeaways:**
> - **Socket** = one endpoint (IP + port) of a two-way connection. Client socket functions: **connect, send, receive, close**.
> - **TCP**: connection-oriented, reliable, ordered stream (web, email, chat). **UDP**: connectionless, fast, unreliable datagrams (DNS, video, games).
> - Read with `getInputStream()`, write with `getOutputStream()`, always **`flush()`**.
> - `new Socket()` + `connect(addr, timeout)` = set options first, then connect with a timeout.
> - Info: `getInetAddress`, `getPort`, `getLocalAddress`, `getLocalPort`; open now = `isConnected() && !isClosed()`.
> - Options: **TCP_NODELAY, SO_LINGER, SO_TIMEOUT, SO_RCVBUF/SNDBUF, SO_KEEPALIVE, OOBINLINE, SO_REUSEADDR, IP_TOS**.

**Key terms:** socket · TCP · stream · InetSocketAddress · flush · ConnectException · SocketTimeoutException · Nagle's algorithm · TCP_NODELAY · SO_TIMEOUT · SO_LINGER · SO_KEEPALIVE · whois

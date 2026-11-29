---
title: Socket for Clients
unit: 6
summary: Opening TCP connections with Socket, reading and writing, the different constructors, finding out about a socket, and the options you can tune.
---

# Unit 6 — Socket for Clients

## What is this chapter about?

URLs and HTTP sit on top of something simpler: the **socket**. This chapter shows how a client program opens a TCP connection to any server, sends and receives bytes, and tunes the connection with options like timeouts. Everything in units 7–8 builds on this.

## Core concepts

### What a socket is

A **socket** is one end of a two-way connection between two programs. It is identified by an **IP address + port number**.

> **Think of it like this:** a phone call. Your phone is your socket, the other person's phone is theirs. Once the call connects, both can talk and listen until someone hangs up.

A `java.net.Socket` (client socket) can do four things:

1. **Connect** to a remote machine
2. **Send** data
3. **Receive** data
4. **Close** the connection

A server needs three more — **bind** to a port, **listen**, and **accept** connections — which is the job of `ServerSocket` (unit 7).

**TCP** (Transmission Control Protocol) is what `Socket` uses. TCP promises every byte arrives, in order, with no duplicates. It does this by numbering packets and resending lost ones — like registered post with tracking.

```
  your program                                     server program
  ┌──────────┐   TCP connection (two-way pipe)   ┌──────────┐
  │  Socket  │ ════════════════════════════════  │  Socket  │
  │ 192.168. │   getOutputStream()  ───────►      │ port 13  │
  │ 1.5:52344│   ◄─────── getInputStream()        │          │
  └──────────┘                                   └──────────┘
```

### Investigating protocols with telnet

Before writing code, you can "speak" a text protocol by hand: `telnet time.nist.gov 13` connects and prints the time. Typing into telnet is exactly what your program will do — it teaches you what to send and what comes back.

### Reading from and writing to servers

- `socket.getInputStream()` — bytes **from** the server. Wrap in `InputStreamReader` + `BufferedReader` to read text lines.
- `socket.getOutputStream()` — bytes **to** the server. Wrap in `OutputStreamWriter` or `PrintWriter`.
- **Always `flush()`** after writing. Output is buffered, like a bucket — nothing is sent until you tip it out. A forgotten `flush()` is the number one reason a client hangs.
- `shutdownOutput()` tells the server "I've finished sending" while still allowing reading.

### Constructing and connecting sockets

| Constructor | When to use it |
|---|---|
| `Socket(String host, int port)` | the usual way: look up and connect immediately |
| `Socket(InetAddress host, int port)` | you already have the address |
| `Socket(host, port, InetAddress localAddr, int localPort)` | pick which of *your* network cards to connect from (e.g. Ethernet, not Wi-Fi) |
| `Socket()` then `connect(SocketAddress, timeoutMs)` | construct first, set options, then connect with a timeout |
| `Socket(Proxy proxy)` | connect through a SOCKS proxy |

- Possible errors: `UnknownHostException` (name not found), `ConnectException` (nothing listening on that port), `SocketTimeoutException` (too slow).
- **Socket addresses:** `InetSocketAddress` bundles an IP and port into one object: `new InetSocketAddress("tu.edu.np", 80)`. Used with `connect()`. `getRemoteSocketAddress()` and `getLocalSocketAddress()` return them.

### Getting information about a socket

| Method | Gives |
|---|---|
| `getInetAddress()` | remote machine's address |
| `getPort()` | remote port (e.g. 80) |
| `getLocalAddress()` | your own address used for this connection |
| `getLocalPort()` | your own port, picked by the OS (e.g. 52344) |
| `isConnected()` | has it *ever* connected? (stays true after close!) |
| `isClosed()` | has it been closed? |
| `isBound()` | has it got a local port? |
| `toString()` | `Socket[addr=..., port=..., localport=...]` |

To check if a socket is open **right now**: `s.isConnected() && !s.isClosed()`.

### Socket options

| Option | Method | What it does, in plain words |
|---|---|---|
| **TCP_NODELAY** | `setTcpNoDelay(true)` | Send small packets immediately. Normally TCP waits to bundle tiny pieces together (**Nagle's algorithm**) — like waiting to fill a bus. Turn it off for games and terminals where every keystroke matters. |
| **SO_LINGER** | `setSoLinger(true, secs)` | How long `close()` waits to deliver unsent data. `0` = drop it and reset at once. |
| **SO_TIMEOUT** | `setSoTimeout(ms)` | How long `read()` waits. After that it throws `SocketTimeoutException`, but the socket stays open. `0` = wait forever. |
| **SO_RCVBUF / SO_SNDBUF** | `setReceiveBufferSize(n)` / `setSendBufferSize(n)` | Size of the incoming/outgoing waiting areas. Bigger = better for large transfers. Only a hint to the OS. |
| **SO_KEEPALIVE** | `setKeepAlive(true)` | After about 2 hours of silence, send a tiny "are you there?" packet so dead connections are noticed. |
| **OOBINLINE** | `setOOBInline(true)` | Receive "urgent" bytes (sent with `sendUrgentData()`) in the normal stream instead of dropping them. |
| **SO_REUSEADDR** | `setReuseAddress(true)` | Let a new socket use a port that is still in the closing (TIME_WAIT) state. Set before binding. |
| **IP_TOS** | `setTrafficClass(int)` | Ask routers for a class of service: low delay, high throughput, reliability. Like choosing express or economy post. Routers may ignore it. |

### Sockets in GUI applications

- **Whois** — a simple text protocol on port **43**. You send a domain name plus `\r\n`; the server replies with who owns it. The book builds a Swing window around it.
- **Network client library** — wrap the socket code in its own class (e.g. `Whois` with a `lookUp(name)` method) so the GUI just calls methods. Never run network code on the Swing event thread — the window would freeze. Use a background thread or `SwingWorker`.

## Java code examples

### Example 1 — read from a server (daytime client)

```java
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.Socket;

public class DaytimeClient {
    public static void main(String[] args) {
        // try-with-resources closes the socket automatically at the end
        try (Socket socket = new Socket("time.nist.gov", 13)) {   // connect to port 13

            socket.setSoTimeout(15000);   // give up if nothing arrives in 15 s

            // Turn incoming bytes into readable text lines
            BufferedReader in = new BufferedReader(
                    new InputStreamReader(socket.getInputStream(), "US-ASCII"));

            System.out.println(in.readLine());   // the server sends one line
        } catch (Exception e) {
            System.err.println("Could not get the time: " + e);
        }
    }
}
```

### Example 2 — write to a server and read the reply (whois)

```java
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStreamWriter;
import java.io.Writer;
import java.net.Socket;

public class WhoisClient {
    public static void main(String[] args) throws Exception {
        try (Socket socket = new Socket("whois.verisign-grs.com", 43)) {   // whois uses port 43
            // 1. Send the domain we want to look up, ending with \r\n
            Writer out = new OutputStreamWriter(socket.getOutputStream(), "US-ASCII");
            out.write("google.com\r\n");
            out.flush();   // don't forget! otherwise nothing is sent

            // 2. Read every line the server sends back
            BufferedReader in = new BufferedReader(new InputStreamReader(socket.getInputStream()));
            String line;
            while ((line = in.readLine()) != null) {
                System.out.println(line);
            }
        }
    }
}
```

### Example 3 — display socket information

Asked in the 2017 batch paper.

```java
import java.net.Socket;

public class SocketInfo {
    public static void main(String[] args) throws Exception {
        try (Socket s = new Socket("www.google.com", 80)) {
            System.out.println("Remote address: " + s.getInetAddress());   // who we connected to
            System.out.println("Remote port:    " + s.getPort());          // 80
            System.out.println("Local address:  " + s.getLocalAddress());  // our side
            System.out.println("Local port:     " + s.getLocalPort());     // chosen by the OS
            System.out.println("Open now?       " + (s.isConnected() && !s.isClosed()));
            System.out.println(s);                                         // toString() summary
        }
    }
}
```

### Example 4 — construct first, set options, then connect with a timeout

```java
import java.net.InetSocketAddress;
import java.net.Socket;

public class TunedSocket {
    public static void main(String[] args) throws Exception {
        Socket s = new Socket();                    // not connected yet

        // Options set before connecting
        s.setTcpNoDelay(true);                      // send small packets at once
        s.setKeepAlive(true);                       // detect dead connections
        s.setSoTimeout(10_000);                     // read() waits at most 10 s
        s.setReceiveBufferSize(64 * 1024);          // ask for a 64 KB receive buffer
        s.setSoLinger(true, 5);                     // close() waits up to 5 s to finish sending
        s.setTrafficClass(0x10);                    // IP_TOS: ask for low delay

        // Connect, but give up after 3 seconds
        s.connect(new InetSocketAddress("example.com", 80), 3000);
        System.out.println("Connected: " + s);
        System.out.println("TCP_NODELAY on? " + s.getTcpNoDelay());
        s.close();
    }
}
```

## Exam corner

### Most-asked questions from this unit

- **2019 batch, Q5** — Functions of a socket; configuration options of a TCP client socket. *(5)*
- **2018 batch, Q15** — Define a socket; differentiate TCP and UDP sockets with applications. *(5)*
- **2017 batch, Q5** — Program to display socket information (address, port, local address, local port). *(5)*

Socket options also appear inside server and UDP questions, so the options table pays off three times.

### Quick revision cheat sheet

1. A socket = IP + port at one end of a TCP connection. Client socket jobs: **connect, send, receive, close**.
2. Read with `getInputStream()`, write with `getOutputStream()`, and always **`flush()`**.
3. `new Socket()` + `connect(addr, timeout)` lets you set options first and time out the connect.
4. Info: `getInetAddress`, `getPort`, `getLocalAddress`, `getLocalPort`; open = `isConnected() && !isClosed()`.
5. Options: **TCP_NODELAY**, **SO_LINGER**, **SO_TIMEOUT**, **SO_RCVBUF/SNDBUF**, **SO_KEEPALIVE**, **OOBINLINE**, **SO_REUSEADDR**, **IP_TOS**.

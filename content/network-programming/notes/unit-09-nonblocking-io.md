---
title: Nonblocking I/O
unit: 9
summary: Java NIO — why blocking I/O struggles with many clients, and how buffers, channels and selectors let one thread serve thousands.
---

# Unit 9 — Nonblocking I/O

## What is this chapter about?

The servers in unit 7 give every client its own thread. That works for dozens of clients, not tens of thousands. Java **NIO** (New I/O) solves this with three tools — **buffers**, **channels** and **selectors** — so one thread can look after many connections. Short in hours, but asked in **every** past paper.

## Core concepts

### Blocking vs non-blocking I/O

> **Definition:** in **blocking I/O**, a call such as `read()` or `accept()` stops the thread until the operation completes. In **non-blocking I/O**, the call returns immediately — with data or with nothing — so one thread can check many connections.

> **Think of it like this:** a blocking waiter takes one table's order and stands beside it until they finish eating — 100 tables need 100 waiters. A non-blocking waiter walks around the room and stops only at tables that raise a hand (the selector) — one waiter manages the room.

| | Blocking I/O (`java.io`) | Non-blocking I/O (`java.nio`) |
|---|---|---|
| A read with no data… | waits | returns at once (0 bytes) |
| Threads needed | one per connection | one (or a few) for many connections |
| Works with | streams (`InputStream`, `OutputStream`) | buffers and channels |
| Direction | a stream is one-way | a channel is two-way |
| Socket classes | `Socket`, `ServerSocket` | `SocketChannel`, `ServerSocketChannel` + `Selector` |
| Code style | simple, top to bottom | event-driven, more complex |
| Best for | few clients, simple programs | thousands of clients (chat, game servers) |

> **Example:** a Viber-style chat server with 20,000 mostly idle users. Blocking I/O would need 20,000 threads (huge memory); NIO serves them with one selector thread that only wakes for users who actually send something.

### The central abstractions of NIO

> **Definition:** Java NIO is built on three **central abstractions**: **buffers** (containers that hold data), **channels** (two-way connections that move data into and out of buffers) and **selectors** (objects that watch many non-blocking channels and report which are ready).

```
            ┌───────────── Selector (one thread) ─────────────┐
            │  "Which channels are ready?"                    │
            └──────┬──────────────┬──────────────┬───────────┘
                   │ SelectionKey │              │
             SocketChannel   SocketChannel   ServerSocketChannel
                   │              │              │
               ByteBuffer     ByteBuffer     (accepts new clients)
```

(Some books add **charsets** — encoders/decoders between bytes and text — as a fourth.)

### Buffers

> **Definition:** a **buffer** is a fixed-size container of primitive data (e.g. `ByteBuffer`) with a **capacity**, **position**, **limit** and optional **mark**; every NIO read and write goes through a buffer.

> **Think of it like this:** a tray with a sliding marker — the marker (position) shows where the next item goes or comes from, and a stop (limit) shows where to stop.

| Value | Meaning |
|---|---|
| **capacity** | total size — never changes |
| **position** | where the next read or write happens |
| **limit** | the first index you must not touch |
| **mark** | a saved position to return to with `reset()` |

Always `0 ≤ mark ≤ position ≤ limit ≤ capacity`.

```
 After put("Hi!") — writing mode
 ┌───┬───┬───┬───┬───┬───┬───┬───┐
 │ H │ i │ ! │   │   │   │   │   │
 └───┴───┴───┴───┴───┴───┴───┴───┘
   0   1   2   3   4   5   6   7
               ^ position = 3          limit = capacity = 8

 After flip() — reading mode
   ^ position = 0
               ^ limit = 3  (you may read indexes 0, 1, 2)
```

**Buffer handling methods**

| Group | Methods | What they do |
|---|---|---|
| Creating | `ByteBuffer.allocate(n)`, `allocateDirect(n)`, `wrap(byte[])` | make a buffer; *direct* lives outside the Java heap (faster I/O) |
| Filling | `put(b)`, `put(byte[])` | write at position, position moves forward |
| Draining | `get()`, `get(byte[])` | read at position, position moves forward |
| Switching | `flip()` | done filling → ready to read: limit = position, position = 0 |
| | `clear()` | ready to fill again: position = 0, limit = capacity (data not erased) |
| | `rewind()` | read again from the start: position = 0 |
| Compacting | `compact()` | move unread bytes to the front, then keep filling |
| Duplicating / slicing | `duplicate()`, `slice()` | another view of the same data / of position…limit only |
| Marking | `mark()`, `reset()` | bookmark a position, jump back |
| Checking | `remaining()`, `hasRemaining()` | how much is left between position and limit |
| Conversion / views | `getInt()`, `putDouble()`, `asIntBuffer()`, `order(ByteOrder.LITTLE_ENDIAN)` | numbers and other views of the bytes |
| Object methods | `equals()`, `compareTo()`, `hashCode()` | compare the *remaining* elements |

> **Exam takeaways:** the golden cycle is **fill (`put`/`read`) → `flip()` → drain (`get`/`write`) → `clear()` or `compact()` → fill again**.

### Channels

> **Definition:** a **channel** is a two-way connection to an I/O source (socket or file) that reads data into buffers and writes data from buffers, and can be put in non-blocking mode.

| Channel | Like… | Key methods |
|---|---|---|
| `SocketChannel` | a client `Socket` | `open(addr)`, `read(buf)`, `write(buf)`, `configureBlocking(false)`, `finishConnect()` |
| `ServerSocketChannel` | a `ServerSocket` | `open()`, `bind(addr)`, `accept()` (returns `null` if nobody waits, in non-blocking mode) |
| `DatagramChannel` | a UDP socket | `send`, `receive` |
| `Channels` (utility) | adapter | `newInputStream(ch)`, `newOutputStream(ch)`, `newChannel(stream)` |
| Asynchronous channels | `AsynchronousSocketChannel` … | return a `Future` or call a `CompletionHandler` — no selector |

Socket options on channels: `channel.setOption(StandardSocketOptions.TCP_NODELAY, true)`.

### Readiness selection — Selector and SelectionKey

> **Definition:** a **selector** monitors many registered non-blocking channels and tells one thread which of them are ready for accept, connect, read or write; a **SelectionKey** is the registration ticket linking one channel to the selector.

1. `Selector selector = Selector.open();`
2. `channel.configureBlocking(false);` — only non-blocking channels can register.
3. `channel.register(selector, SelectionKey.OP_ACCEPT);`
4. Loop: `selector.select()` waits until at least one channel is ready.
5. Iterate `selector.selectedKeys()`, handle each key, and **remove** it.

| Operation | Ready when… | Test |
|---|---|---|
| `OP_ACCEPT` | a new client is waiting | `key.isAcceptable()` |
| `OP_CONNECT` | a client connection finished | `key.isConnectable()` |
| `OP_READ` | data has arrived | `key.isReadable()` |
| `OP_WRITE` | there is room to send | `key.isWritable()` |

Key methods: `channel()`, `attach(obj)` / `attachment()` (store a per-client buffer), `interestOps(...)`, `cancel()`.

## Java code examples

### Example 1 — buffer basics

```java
import java.nio.ByteBuffer;

public class BufferBasics {
    public static void main(String[] args) {
        ByteBuffer buf = ByteBuffer.allocate(8);
        show("new", buf);
        buf.put((byte) 'H').put((byte) 'i').put((byte) '!');
        show("after put", buf);
        buf.flip();
        show("after flip", buf);
        while (buf.hasRemaining()) {
            System.out.print((char) buf.get());
        }
        System.out.println();
        buf.clear();
        show("after clear", buf);
    }

    static void show(String label, ByteBuffer b) {
        System.out.printf("%-11s position=%d limit=%d capacity=%d%n", label, b.position(), b.limit(), b.capacity());
    }
}
```

> **Line by line:**
> - `ByteBuffer.allocate(8)` — a new buffer: capacity 8, position 0, limit 8.
> - `put((byte) 'H').put(...).put(...)` — writes 3 bytes; each `put` moves position forward, so position = 3. `put` returns the buffer, so calls can be chained.
> - `buf.flip()` — switch to reading: limit = 3 (what we wrote), position = 0.
> - `while (buf.hasRemaining())` + `buf.get()` — read bytes until position reaches limit; prints `Hi!`.
> - `buf.clear()` — position 0, limit 8: ready to fill again (old bytes are just overwritten later).
> - `show(...)` — prints position, limit and capacity so you can watch them change.

### Example 2 — non-blocking echo server with a Selector

One thread, any number of clients.

```java
import java.net.InetSocketAddress;
import java.nio.ByteBuffer;
import java.nio.channels.SelectionKey;
import java.nio.channels.Selector;
import java.nio.channels.ServerSocketChannel;
import java.nio.channels.SocketChannel;
import java.util.Iterator;

public class NioEchoServer {
    public static void main(String[] args) throws Exception {
        ServerSocketChannel server = ServerSocketChannel.open();
        server.bind(new InetSocketAddress(9000));
        server.configureBlocking(false);

        Selector selector = Selector.open();
        server.register(selector, SelectionKey.OP_ACCEPT);
        System.out.println("NIO echo server on 9000");

        while (true) {
            selector.select();
            Iterator<SelectionKey> it = selector.selectedKeys().iterator();
            while (it.hasNext()) {
                SelectionKey key = it.next();
                it.remove();

                if (key.isAcceptable()) {
                    SocketChannel client = server.accept();
                    client.configureBlocking(false);
                    client.register(selector, SelectionKey.OP_READ, ByteBuffer.allocate(1024));
                    System.out.println("Connected: " + client.getRemoteAddress());
                } else if (key.isReadable()) {
                    SocketChannel client = (SocketChannel) key.channel();
                    ByteBuffer buf = (ByteBuffer) key.attachment();
                    int n = client.read(buf);
                    if (n == -1) {
                        key.cancel();
                        client.close();
                        continue;
                    }
                    buf.flip();
                    client.write(buf);
                    buf.compact();
                }
            }
        }
    }
}
```

> **Line by line:**
> - `ServerSocketChannel.open()` + `bind(new InetSocketAddress(9000))` — the NIO version of `new ServerSocket(9000)`.
> - `server.configureBlocking(false)` — required before registering with a selector.
> - `Selector.open()` + `server.register(selector, OP_ACCEPT)` — "tell me when a new client arrives".
> - `selector.select()` — the only place the thread waits: until at least one channel is ready.
> - `selector.selectedKeys().iterator()` — the keys whose channels are ready right now.
> - `it.remove()` — **must** remove each handled key, or it appears again next time.
> - `key.isAcceptable()` → `server.accept()` — a new client; make it non-blocking and register it for `OP_READ` with its own 1 KB buffer attached.
> - `key.isReadable()` → `key.channel()` and `key.attachment()` — which client sent data, and its buffer.
> - `client.read(buf)` — fills the buffer; returns **-1** when the client hung up → `cancel()` the key and close.
> - `buf.flip()` → `client.write(buf)` → `buf.compact()` — the buffer cycle: switch to reading, echo the bytes, keep any bytes not yet written.

### Example 3 — a simple NIO client

```java
import java.net.InetSocketAddress;
import java.nio.ByteBuffer;
import java.nio.channels.SocketChannel;
import java.nio.charset.StandardCharsets;

public class NioClient {
    public static void main(String[] args) throws Exception {
        try (SocketChannel ch = SocketChannel.open(new InetSocketAddress("localhost", 9000))) {
            ch.write(ByteBuffer.wrap("hello NIO\n".getBytes(StandardCharsets.UTF_8)));
            ByteBuffer reply = ByteBuffer.allocate(1024);
            ch.read(reply);
            reply.flip();
            System.out.print(StandardCharsets.UTF_8.decode(reply));
        }
    }
}
```

> **Line by line:**
> - `SocketChannel.open(new InetSocketAddress("localhost", 9000))` — connects (in blocking mode, which is fine for a simple client).
> - `ByteBuffer.wrap(bytes)` — a buffer that already holds our message with position 0 and limit = length, so it is ready to be written.
> - `ch.write(...)` — sends the buffer's bytes to the server.
> - `ByteBuffer.allocate(1024)` + `ch.read(reply)` — receive the echo into an empty buffer.
> - `reply.flip()` — switch to reading before decoding.
> - `StandardCharsets.UTF_8.decode(reply)` — turns the bytes back into text.

## Exam corner

### Most-asked questions from this unit

- **2025, Q6** — Fundamental components of Java NIO; blocking vs non-blocking I/O. *(2 + 3)*
- **2024, Q6** — Explain the central abstractions of Java NIO. *(5)*
- **2019 batch, Q7** — Define a buffer; explain buffer handling methods. *(5)*
- **2018 batch, Q21** — Blocking vs non-blocking I/O; buffers and channels with an example. *(10)*
- **2017 batch, Q7** — Define non-blocking I/O; blocking vs non-blocking socket communication. *(5)*

### Exam takeaways

> **Exam takeaways:**
> - **Blocking** = thread waits on `read()`/`accept()`, one thread per client. **Non-blocking** = calls return at once; one thread + a selector serves many.
> - NIO's three abstractions: **buffers** (hold data), **channels** (move data, two-way), **selectors** (which channels are ready).
> - Buffer values: **capacity, position, limit, mark**. Cycle: **put → flip → get → clear/compact**.
> - `flip()`: limit = position, position = 0. `clear()`: position = 0, limit = capacity.
> - Channels: `SocketChannel`, `ServerSocketChannel`, `DatagramChannel`; `configureBlocking(false)` before `register`.
> - Selector loop: `select()` → iterate `selectedKeys()` → `isAcceptable / isReadable / isWritable` → `remove()` the key.

**Key terms:** blocking · non-blocking · NIO · buffer · capacity · position · limit · mark · flip · compact · channel · selector · SelectionKey · OP_ACCEPT · OP_READ

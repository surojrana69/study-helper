---
title: Nonblocking I/O
unit: 9
summary: Java NIO — why blocking I/O struggles with many clients, and how buffers, channels and selectors let one thread serve thousands.
---

# Unit 9 — Nonblocking I/O

## What is this chapter about?

The servers in unit 7 give every client its own thread. That works for dozens of clients, not tens of thousands. Java **NIO** (New I/O) solves this with three tools — **buffers**, **channels** and **selectors** — so a single thread can look after many connections. This unit is short in hours but appears in almost every exam.

## Core concepts

### Blocking vs non-blocking I/O

**Blocking I/O:** when you call `read()`, your thread stops and waits until data arrives.

> **Think of it like this:** a waiter who takes one table's order and then stands next to them until they finish eating. To serve 100 tables you need 100 waiters.

**Non-blocking I/O:** `read()` returns immediately — with data, or with nothing. A **selector** tells you which connections have something ready.

> **Think of it like this:** one waiter walks around the whole restaurant and only stops at tables that raise a hand. One person can manage the room.

| | Blocking I/O (`java.io`) | Non-blocking I/O (`java.nio`) |
|---|---|---|
| A read with no data… | waits | returns at once (0 bytes) |
| Threads needed | one per connection | one (or a few) for many connections |
| Works with | streams (`InputStream`, `OutputStream`) | buffers and channels |
| Direction | stream is one-way | channel is two-way |
| Code style | simple, top to bottom | more complex, event-driven |
| Best for | few clients, simple programs | thousands of clients (chat, game servers) |

### The three central abstractions of NIO

```
            ┌───────────── Selector (one thread) ─────────────┐
            │  "Which channels are ready?"                    │
            └──────┬──────────────┬──────────────┬───────────┘
                   │ SelectionKey │              │
             SocketChannel   SocketChannel   ServerSocketChannel
                   │              │              │
               ByteBuffer     ByteBuffer     (accepts new clients)
```

1. **Buffers** — fixed-size containers that hold the data. Every read and write goes through one.
2. **Channels** — the connections (to a socket or a file) that move data into and out of buffers. Two-way, and can be non-blocking.
3. **Selectors** — watch many channels and report which ones are ready to accept, read or write.

### Buffers

A buffer is like a **tray with a sliding marker**. It has four numbers:

| Value | Meaning |
|---|---|
| **capacity** | total size of the tray — never changes |
| **position** | where the next read or write happens |
| **limit** | the first spot you must not touch |
| **mark** | a saved position you can return to with `reset()` |

Always: `0 ≤ mark ≤ position ≤ limit ≤ capacity`.

```
 After put("Hi!") — writing mode
 ┌───┬───┬───┬───┬───┬───┬───┬───┐
 │ H │ i │ ! │   │   │   │   │   │
 └───┴───┴───┴───┴───┴───┴───┴───┘
   0   1   2   3   4   5   6   7
               ^ position = 3          limit = capacity = 8

 After flip() — reading mode
 ┌───┬───┬───┬───┬───┬───┬───┬───┐
 │ H │ i │ ! │   │   │   │   │   │
 └───┴───┴───┴───┴───┴───┴───┴───┘
   ^ position = 0
               ^ limit = 3  (you may read indexes 0, 1, 2)
```

**Buffer methods you must know:**

| Group | Methods | What they do |
|---|---|---|
| Creating | `ByteBuffer.allocate(n)`, `allocateDirect(n)`, `wrap(byte[])` | make a new buffer; *direct* lives outside the Java heap (faster for I/O) |
| Filling | `put(b)`, `put(byte[])` | write into the buffer at position |
| Draining | `get()`, `get(byte[])` | read from the buffer at position |
| Switching | `flip()` | done filling → ready to read: limit = position, position = 0 |
| | `clear()` | ready to fill again: position = 0, limit = capacity (data not erased) |
| | `rewind()` | read again from the start: position = 0 |
| Compacting | `compact()` | move unread bytes to the front, then continue filling |
| Duplicating | `duplicate()` | a second view of the same data with its own position/limit |
| Slicing | `slice()` | a new buffer that covers only position…limit of the old one |
| Marking | `mark()`, `reset()` | bookmark a position, jump back to it |
| Checking | `remaining()`, `hasRemaining()` | how much is left between position and limit |
| Bulk | `put(byte[] src)`, `get(byte[] dst)` | move a whole array in one call |
| Conversion | `getInt()`, `putDouble()`, `asCharBuffer()`, `order(ByteOrder.LITTLE_ENDIAN)` | read/write numbers; view as other types |
| View buffers | `asIntBuffer()`, `asLongBuffer()` … | treat the same bytes as ints, longs, etc. |
| Object methods | `equals()`, `compareTo()`, `hashCode()`, `toString()` | compare the *remaining* elements |

The golden rule: **fill → `flip()` → drain → `clear()` (or `compact()`) → fill again.**

### Channels

| Channel | Like… | Key methods |
|---|---|---|
| `SocketChannel` | a client `Socket` | `open(addr)`, `read(buf)`, `write(buf)`, `configureBlocking(false)`, `finishConnect()` |
| `ServerSocketChannel` | a `ServerSocket` | `open()`, `bind(addr)`, `accept()` (returns null if nobody waiting in non-blocking mode) |
| `DatagramChannel` | a UDP socket (unit 10) | `send`, `receive` |
| `Channels` class | an adapter | `Channels.newInputStream(ch)`, `newOutputStream(ch)`, `newChannel(stream)` — mix old streams and new channels |
| Asynchronous channels | `AsynchronousSocketChannel`, `AsynchronousServerSocketChannel` | operations return a `Future` or call a `CompletionHandler` when done — no selector needed |

**Socket options on channels:** `channel.setOption(StandardSocketOptions.TCP_NODELAY, true)`, `SO_RCVBUF`, `SO_REUSEADDR`, `SO_KEEPALIVE`, etc. `supportedOptions()` lists them.

### Readiness selection — Selector and SelectionKey

1. `Selector selector = Selector.open();`
2. Make each channel non-blocking: `channel.configureBlocking(false);`
3. Register it with what you're interested in: `channel.register(selector, SelectionKey.OP_ACCEPT);`
4. Loop: `selector.select()` waits until at least one channel is ready.
5. Go through `selector.selectedKeys()`, handle each key, and **remove it** from the set.

**`SelectionKey`** is the ticket that ties one channel to the selector.

| Operation | Ready when… | Test |
|---|---|---|
| `OP_ACCEPT` | a new client is waiting (server channels) | `key.isAcceptable()` |
| `OP_CONNECT` | a client connection finished | `key.isConnectable()` |
| `OP_READ` | data has arrived | `key.isReadable()` |
| `OP_WRITE` | there's room to send | `key.isWritable()` |

Useful key methods: `channel()` (which channel), `attach(obj)` / `attachment()` (store a buffer per client), `interestOps(...)` (change what you watch), `cancel()`.

## Java code examples

### Example 1 — buffer basics

```java
import java.nio.ByteBuffer;

public class BufferBasics {
    public static void main(String[] args) {
        ByteBuffer buf = ByteBuffer.allocate(8);          // capacity 8, position 0, limit 8
        show("new", buf);

        buf.put((byte) 'H').put((byte) 'i').put((byte) '!');   // fill 3 bytes
        show("after put", buf);                                // position 3

        buf.flip();                                       // switch to reading: limit 3, position 0
        show("after flip", buf);

        while (buf.hasRemaining()) {                      // drain until position == limit
            System.out.print((char) buf.get());
        }
        System.out.println();

        buf.clear();                                      // ready to fill again
        show("after clear", buf);
    }

    static void show(String label, ByteBuffer b) {
        System.out.printf("%-11s position=%d limit=%d capacity=%d%n", label, b.position(), b.limit(), b.capacity());
    }
}
```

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
        // 1. Open the server channel, bind it, and make it non-blocking
        ServerSocketChannel server = ServerSocketChannel.open();
        server.bind(new InetSocketAddress(9000));
        server.configureBlocking(false);

        // 2. One selector watches everything; start by watching for new clients
        Selector selector = Selector.open();
        server.register(selector, SelectionKey.OP_ACCEPT);
        System.out.println("NIO echo server on 9000");

        while (true) {
            selector.select();                                    // 3. wait until something is ready

            Iterator<SelectionKey> it = selector.selectedKeys().iterator();
            while (it.hasNext()) {
                SelectionKey key = it.next();
                it.remove();                                      // must remove, or we'd see it again

                if (key.isAcceptable()) {                         // 4a. a new client is knocking
                    SocketChannel client = server.accept();
                    client.configureBlocking(false);
                    // watch this client for incoming data, and give it its own buffer
                    client.register(selector, SelectionKey.OP_READ, ByteBuffer.allocate(1024));
                    System.out.println("Connected: " + client.getRemoteAddress());

                } else if (key.isReadable()) {                    // 4b. a client sent data
                    SocketChannel client = (SocketChannel) key.channel();
                    ByteBuffer buf = (ByteBuffer) key.attachment();

                    int n = client.read(buf);                     // fill the buffer
                    if (n == -1) {                                // client hung up
                        key.cancel();
                        client.close();
                        continue;
                    }
                    buf.flip();                                   // switch to reading mode
                    client.write(buf);                            // echo the bytes back
                    buf.compact();                                // keep anything not yet written
                }
            }
        }
    }
}
```

### Example 3 — a simple NIO client (blocking mode is fine here)

```java
import java.net.InetSocketAddress;
import java.nio.ByteBuffer;
import java.nio.channels.SocketChannel;
import java.nio.charset.StandardCharsets;

public class NioClient {
    public static void main(String[] args) throws Exception {
        try (SocketChannel ch = SocketChannel.open(new InetSocketAddress("localhost", 9000))) {
            // wrap() makes a buffer that already contains our message, ready to read
            ch.write(ByteBuffer.wrap("hello NIO\n".getBytes(StandardCharsets.UTF_8)));

            ByteBuffer reply = ByteBuffer.allocate(1024);
            ch.read(reply);                          // fill with the server's answer
            reply.flip();                            // switch to reading
            System.out.print(StandardCharsets.UTF_8.decode(reply));   // bytes → text
        }
    }
}
```

## Exam corner

### Most-asked questions from this unit

- **2025, Q6** — Fundamental components of Java NIO; blocking vs non-blocking I/O. *(2 + 3)*
- **2024, Q6** — Explain the central abstractions of Java NIO. *(5)*
- **2019 batch, Q7** — Define a buffer; explain buffer handling methods. *(5)*
- **2018 batch, Q21** — Blocking vs non-blocking I/O; buffers and channels with an example. *(10)*
- **2017 batch, Q7** — Define non-blocking I/O; blocking vs non-blocking socket communication. *(5)*

Five questions in five papers. "Blocking vs non-blocking" plus "buffers, channels, selectors" is almost guaranteed.

### Quick revision cheat sheet

1. Blocking = thread waits on `read()`, one thread per client. Non-blocking = returns at once; one thread + a selector serves many.
2. NIO's three abstractions: **buffers** (hold data), **channels** (move data, two-way), **selectors** (report which channels are ready).
3. Buffer values: capacity, position, limit, mark. Cycle: **put → flip → get → clear/compact**.
4. Channels: `SocketChannel`, `ServerSocketChannel`, `DatagramChannel`; call `configureBlocking(false)` before `register`.
5. Selector loop: `select()` → iterate `selectedKeys()` → `isAcceptable / isReadable / isWritable` → `remove()` the key.

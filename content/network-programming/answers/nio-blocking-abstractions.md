---
title: Blocking vs non-blocking I/O and the NIO abstractions
questions: set-a/a4, 2025-B6, 2024-B6, b2017-B7
---
> **Definition:** in **blocking I/O** a call such as `read()` stops the thread until data arrives. In **non-blocking I/O** the call returns immediately — with data or with nothing — so one thread can serve many connections, using a **selector** to learn which are ready.

| Blocking I/O | Non-blocking I/O |
|---|---|
| `read()` waits until data arrives | `read()` returns at once, possibly 0 bytes |
| one thread per connection | one thread serves many connections |
| stream-oriented (`InputStream`, `OutputStream`) | buffer-oriented (`ByteBuffer`) |
| streams are one-way | channels are two-way |
| `java.io`: `Socket`, `ServerSocket` | `java.nio`: `SocketChannel`, `ServerSocketChannel`, `Selector` |
| simple code, poor scaling | more complex, scales to thousands of clients |

> **Think of it like this:** a blocking waiter stands at one table until it finishes; a non-blocking waiter walks the room and stops only where a hand is raised.

**Fundamental components (central abstractions) of Java NIO**

1. **Buffers** — fixed-size containers of primitive data (`ByteBuffer`, `CharBuffer`…) with **capacity, position, limit, mark**. All data passes through buffers. Cycle: put → `flip()` → get → `clear()`/`compact()`.
2. **Channels** — two-way connections to sockets or files that read into and write from buffers (`SocketChannel`, `ServerSocketChannel`, `DatagramChannel`, `FileChannel`); can be made non-blocking with `configureBlocking(false)`.
3. **Selectors** — let one thread monitor many registered channels; `select()` waits until some are ready, and each **`SelectionKey`** says which operation is ready (`OP_ACCEPT`, `OP_CONNECT`, `OP_READ`, `OP_WRITE`).
4. (Often added) **Charsets** — encoders/decoders between bytes and characters.

> **Example:** a chat server with 10,000 mostly idle users: blocking I/O needs 10,000 threads; NIO uses one selector thread that wakes only for users who send something.

```java
ServerSocketChannel server = ServerSocketChannel.open();
server.bind(new InetSocketAddress(9000));
server.configureBlocking(false);
Selector selector = Selector.open();
server.register(selector, SelectionKey.OP_ACCEPT);
while (true) {
    selector.select();
    for (SelectionKey key : selector.selectedKeys()) { /* accept or read */ }
    selector.selectedKeys().clear();
}
```

> **Line by line:**
> - `ServerSocketChannel.open()` + `bind(...)` — the channel version of a server socket on port 9000.
> - `configureBlocking(false)` — makes the channel non-blocking; required before registering.
> - `Selector.open()` — one selector to watch every channel.
> - `register(selector, SelectionKey.OP_ACCEPT)` — "tell me when a client wants to connect".
> - `selector.select()` — the only waiting point: blocks until at least one channel is ready.
> - `selectedKeys()` loop — handle each ready channel (accept new clients, read data), then `clear()` the set.

> **Exam takeaways:**
> - Blocking = wait, thread per client; non-blocking = return at once, one thread + selector.
> - Three abstractions: **buffers, channels, selectors** (+ charsets).
> - Buffer values: capacity, position, limit, mark; `flip()` switches from writing to reading.

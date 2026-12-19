---
title: Blocking vs non-blocking I/O; buffers and channels with an example
questions: b2018-C21
---
> **Definition:** **blocking I/O** makes a thread wait inside `read()`/`accept()` until the operation completes; **non-blocking I/O** returns immediately so one thread can manage many connections. Java NIO does non-blocking I/O with **buffers** (hold data), **channels** (move data to and from buffers) and **selectors** (report ready channels).

| Blocking | Non-blocking |
|---|---|
| thread waits for data | call returns at once (maybe 0 bytes) |
| one thread per client | one thread, many clients (selector) |
| streams, one-way | channels, two-way, with buffers |
| `Socket`, `ServerSocket` | `SocketChannel`, `ServerSocketChannel` |
| simple but poor scaling | complex but scales to thousands |

**Mechanism of buffers and channels**

1. Allocate a buffer: `ByteBuffer buf = ByteBuffer.allocate(1024)` (capacity 1024, position 0, limit 1024).
2. **Channel → buffer:** `channel.read(buf)` fills the buffer; position moves forward.
3. `buf.flip()` — limit = position, position = 0: switch to draining.
4. **Buffer → channel:** `channel.write(buf)` sends the bytes between position and limit.
5. `buf.clear()` (or `compact()` to keep unsent bytes) — ready to fill again. Repeat.
6. For non-blocking: `channel.configureBlocking(false)` and register with a `Selector`.

```java
import java.net.InetSocketAddress;
import java.nio.ByteBuffer;
import java.nio.channels.ServerSocketChannel;
import java.nio.channels.SocketChannel;

public class ChannelEcho {
    public static void main(String[] args) throws Exception {
        try (ServerSocketChannel server = ServerSocketChannel.open()) {
            server.bind(new InetSocketAddress(9000));
            System.out.println("Waiting on 9000");
            try (SocketChannel client = server.accept()) {
                ByteBuffer buf = ByteBuffer.allocate(1024);
                while (client.read(buf) != -1) {
                    buf.flip();
                    while (buf.hasRemaining()) client.write(buf);
                    buf.clear();
                }
            }
        }
    }
}
```

> **Line by line:**
> - `ServerSocketChannel.open()` + `bind(new InetSocketAddress(9000))` — a server **channel** on port 9000.
> - `server.accept()` — returns a `SocketChannel` for the client (blocking mode here, to keep the example short).
> - `ByteBuffer.allocate(1024)` — the **buffer** all data passes through.
> - `client.read(buf)` — channel → buffer; returns -1 when the client closes.
> - `buf.flip()` — switch from filling to draining.
> - `while (buf.hasRemaining()) client.write(buf)` — buffer → channel until every byte is sent (echo).
> - `buf.clear()` — empty the buffer for the next read.

For many clients, add `configureBlocking(false)`, a `Selector`, and handle `OP_ACCEPT`/`OP_READ` keys in a loop.

> **Exam takeaways:**
> - Blocking = wait, thread per client; non-blocking = selector, one thread.
> - Buffer cycle with a channel: read → flip → write → clear/compact.

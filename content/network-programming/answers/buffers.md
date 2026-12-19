---
title: Buffers and buffer handling methods
questions: b2019-B7
---
> **Definition:** a **buffer** in Java NIO is a fixed-size container for primitive data (e.g. `ByteBuffer`) that channels read data into and write data from. It tracks **capacity**, **position**, **limit** and **mark** (`0 ≤ mark ≤ position ≤ limit ≤ capacity`).

> **Think of it like this:** a tray with a sliding marker — the marker (position) shows where the next item goes or comes from; the stop (limit) shows where to stop.

**Buffer handling methods**

| Group | Methods | Effect |
|---|---|---|
| Create | `allocate(n)`, `allocateDirect(n)`, `wrap(array)` | new buffer (direct = outside the heap, faster I/O) |
| Put / get | `put()`, `get()` (relative and absolute, bulk with arrays) | write / read at position |
| Flip | `flip()` | limit = position, position = 0 — switch from filling to draining |
| Clear | `clear()` | position = 0, limit = capacity — ready to fill again |
| Rewind | `rewind()` | position = 0 — read again |
| Compact | `compact()` | move unread data to the start, then continue filling |
| Mark / reset | `mark()`, `reset()` | remember a position and return to it |
| Remaining | `remaining()`, `hasRemaining()` | elements between position and limit |
| Duplicate / slice | `duplicate()`, `slice()` | another view of the same data |
| Views / conversion | `asIntBuffer()`, `getInt()`, `order()` | treat bytes as other types |

```java
import java.nio.ByteBuffer;

public class BufferDemo {
    public static void main(String[] args) {
        ByteBuffer b = ByteBuffer.allocate(10);
        b.put((byte) 1).put((byte) 2).put((byte) 3);
        b.flip();
        System.out.println("First: " + b.get() + ", remaining " + b.remaining());
        b.mark();
        System.out.println("Second: " + b.get());
        b.reset();
        System.out.println("Second again: " + b.get());
        b.compact();
        System.out.println("After compact position=" + b.position() + " limit=" + b.limit());
        b.clear();
    }
}
```

> **Line by line:**
> - `ByteBuffer.allocate(10)` — capacity 10, position 0, limit 10.
> - `put(1).put(2).put(3)` — write three bytes; position becomes 3.
> - `b.flip()` — limit 3, position 0: ready to read.
> - `b.get()` — reads 1; `remaining()` is now 2.
> - `b.mark()` then `get()` then `reset()` — remember position 1, read 2, jump back to position 1, read 2 again.
> - `b.compact()` — copies the unread byte (3) to index 0, sets position to 1 and limit to capacity — ready to add more.
> - `b.clear()` — reset for a fresh fill.

> **Exam takeaways:**
> - Four values: capacity, position, limit, mark.
> - Cycle: put → flip → get → clear/compact.

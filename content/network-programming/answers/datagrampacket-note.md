---
title: DatagramPacket (short note)
questions: b2019-B8b
---
> **Definition:** **`java.net.DatagramPacket`** represents one UDP datagram: a byte array of data plus, for sending, the destination address and port, or, after receiving, the sender's address and port.

- **Receiving constructor:** `DatagramPacket(byte[] buf, int length)` — empty packet filled by `DatagramSocket.receive()`.
- **Sending constructor:** `DatagramPacket(byte[] buf, int length, InetAddress address, int port)` (or with a `SocketAddress`).
- **Getters:** `getData()`, `getLength()` (bytes actually received), `getOffset()`, `getAddress()`, `getPort()`, `getSocketAddress()`.
- **Setters:** `setData()`, `setLength()`, `setAddress()`, `setPort()` — reuse one packet in a loop.
- Max size about 64 KB; UDP does not guarantee delivery or order.

```java
byte[] data = "Hi".getBytes();
DatagramPacket out = new DatagramPacket(data, data.length, InetAddress.getByName("localhost"), 9876);
DatagramPacket in = new DatagramPacket(new byte[1024], 1024);
```

> **Line by line:**
> - `"Hi".getBytes()` — UDP carries bytes.
> - first `new DatagramPacket(..., address, 9876)` — a **sending** packet with destination.
> - second `new DatagramPacket(new byte[1024], 1024)` — a **receiving** packet; after `receive()` use `in.getLength()` and `in.getAddress()`.

> **Exam takeaways:**
> - Packet = data + address; socket = sender/receiver.
> - Receive vs send constructors; always use `getLength()`.

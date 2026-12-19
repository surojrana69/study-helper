---
title: UDP
unit: 10
summary: Fast, connectionless messaging with DatagramPacket and DatagramSocket — clients, servers, options, and the UDP programs that appear in Group C.
---

# Unit 10 — UDP

## What is this chapter about?

TCP is careful and reliable; UDP is fast and simple. This unit shows how to send separate little messages called **datagrams** with no connection set-up. You'll write UDP clients and servers (a favourite Group C question), learn the UDP socket options, and meet the NIO version, `DatagramChannel`.

## Core concepts

### The UDP protocol

> **Definition:** **UDP** (User Datagram Protocol) is a connectionless transport protocol that sends independent messages called **datagrams** with no handshake, no acknowledgement and no guarantee of delivery or order.

> **Think of it like this:** TCP is a phone call — connect first, and you know you were heard. UDP is dropping postcards in a post box — quick and cheap, but one may get lost or arrive after a later one, and nobody tells you.

| | TCP | UDP |
|---|---|---|
| Connection | set up first (handshake) | none — just send |
| Delivery | guaranteed, in order, no duplicates | may be lost, duplicated or out of order |
| Data | continuous **stream** of bytes | separate **datagrams** (each up to ~64 KB) |
| Speed / overhead | slower, 20-byte+ header | faster, tiny 8-byte header |
| Java classes | `Socket`, `ServerSocket` | `DatagramSocket`, `DatagramPacket` |
| Used for | web, email, file transfer, chat | DNS (port 53), live video, online games, VoIP, DHCP |

> **Example:** in a Zoom or Messenger video call a late packet is useless — you'd rather skip one frame than freeze waiting for it, so voice and video use UDP. A DNS lookup is one small question and one small answer, so UDP avoids the cost of a TCP handshake.

### The two UDP classes

```
   DatagramPacket = the postcard           DatagramSocket = the post box
   ┌───────────────────────────┐           ┌────────────────────┐
   │ data: "Hello"             │  send()   │  local port 9876   │
   │ to:   192.168.1.7 : 9876  │ ───────►  │  send / receive    │
   └───────────────────────────┘           └────────────────────┘
```

There is **no separate server socket class**: client and server both use `DatagramSocket`; the server simply uses a fixed port.

### The DatagramPacket class

> **Definition:** a **`DatagramPacket`** is one UDP message: a byte array of data plus (for sending) the destination address and port, or (after receiving) the sender's address and port.

| Constructor | Used for |
|---|---|
| `DatagramPacket(byte[] buf, int length)` | **receiving** — an empty postcard to be filled |
| `DatagramPacket(byte[] buf, int offset, int length)` | receiving into part of an array |
| `DatagramPacket(byte[] buf, int length, InetAddress addr, int port)` | **sending** — data plus where it goes |
| `DatagramPacket(byte[] buf, int length, SocketAddress addr)` | sending, address + port in one object |

- **Getters:** `getAddress()`, `getPort()`, `getData()`, `getLength()`, `getOffset()`, `getSocketAddress()`.
- **Setters:** `setData()`, `setLength()`, `setAddress()`, `setPort()`, `setSocketAddress()` — reuse one packet in a loop.

> **Common mistake:** using `getData().length` after `receive()`. The array may be 1024 bytes while the message is 9 — always use `getLength()`.

### The DatagramSocket class

> **Definition:** a **`DatagramSocket`** is the UDP socket that sends and receives `DatagramPacket`s through a local port.

| Constructor | Used by |
|---|---|
| `DatagramSocket()` | clients — the OS picks a free port |
| `DatagramSocket(int port)` | servers — a known port |
| `DatagramSocket(int port, InetAddress addr)` | servers on one network card |
| `DatagramSocket(SocketAddress addr)` | same, address + port together (`null` = unbound) |

- `send(packet)` — returns at once. `receive(packet)` — **waits** until a packet arrives, then fills in data, length, address and port.
- `connect(host, port)` — "only talk to this one address" (ignores others, lets you skip the address on sends); `disconnect()`; `isConnected()`, `getLocalPort()`, `close()`.

### UDP socket options

| Option | Method | Meaning |
|---|---|---|
| **SO_TIMEOUT** | `setSoTimeout(ms)` | how long `receive()` waits before `SocketTimeoutException` — essential, since a lost reply would freeze you |
| **SO_RCVBUF** | `setReceiveBufferSize(n)` | space for waiting incoming packets; too small = packets dropped |
| **SO_SNDBUF** | `setSendBufferSize(n)` | space for outgoing packets |
| **SO_REUSEADDR** | `setReuseAddress(true)` | several sockets share a port (multicast) — set before binding |
| **SO_BROADCAST** | `setBroadcast(true)` | allow sending to `255.255.255.255` (everyone on the LAN) |
| **IP_TOS** | `setTrafficClass(int)` | request a class of service, e.g. low delay for voice |

### UDP applications in the textbook

- **Simple UDP clients** — one request, one reply (daytime, time, chargen).
- **UDPServer** — a reusable base class whose loop receives a packet and calls an overridable `respond()`; echo and daytime servers are tiny subclasses.
- **UDP echo client** — two threads: one sends typed lines, one receives replies (which may arrive out of order).

### DatagramChannel

> **Definition:** **`DatagramChannel`** is the NIO channel for UDP; it sends and receives `ByteBuffer`s and can be non-blocking and registered with a `Selector`.

- `DatagramChannel.open()` + `bind(new InetSocketAddress(port))`.
- `send(ByteBuffer, SocketAddress)` and `receive(ByteBuffer)` (returns the sender, or `null` in non-blocking mode).
- `connect(addr)` + `read`/`write` for one peer; `configureBlocking(false)` + a selector for many.

## Java code examples

### Example 1 — UDP echo server and client

Covers "send and receive a message using connectionless sockets" (2025).

```java
import java.net.DatagramPacket;
import java.net.DatagramSocket;

public class UDPServer {
    public static void main(String[] args) throws Exception {
        try (DatagramSocket socket = new DatagramSocket(9876)) {
            System.out.println("UDP server waiting on 9876");
            byte[] buffer = new byte[1024];
            while (true) {
                DatagramPacket request = new DatagramPacket(buffer, buffer.length);
                socket.receive(request);
                String message = new String(request.getData(), 0, request.getLength(), "UTF-8");
                System.out.println("Got: " + message + " from " + request.getAddress());
                byte[] reply = ("Echo: " + message).getBytes("UTF-8");
                socket.send(new DatagramPacket(reply, reply.length, request.getAddress(), request.getPort()));
            }
        }
    }
}
```

> **Line by line (server):**
> - `new DatagramSocket(9876)` — bind to a known port so clients know where to send.
> - `byte[] buffer = new byte[1024]` — space for an incoming message (up to 1 KB).
> - `new DatagramPacket(buffer, buffer.length)` — an empty "receive" packet (no address).
> - `socket.receive(request)` — waits until a datagram arrives, then fills the packet with the data, its length, and the sender's address and port.
> - `new String(request.getData(), 0, request.getLength(), "UTF-8")` — convert **only the received bytes** to text.
> - `request.getAddress()` / `request.getPort()` — who sent it; we reply to exactly that address and port.
> - `socket.send(new DatagramPacket(reply, reply.length, address, port))` — a "send" packet carries data **and** destination.

```java
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;

public class UDPClient {
    public static void main(String[] args) throws Exception {
        try (DatagramSocket socket = new DatagramSocket()) {
            socket.setSoTimeout(5000);
            byte[] data = "Hello UDP".getBytes("UTF-8");
            InetAddress server = InetAddress.getByName("localhost");
            socket.send(new DatagramPacket(data, data.length, server, 9876));

            byte[] buffer = new byte[1024];
            DatagramPacket response = new DatagramPacket(buffer, buffer.length);
            socket.receive(response);
            System.out.println(new String(response.getData(), 0, response.getLength(), "UTF-8"));
        }
    }
}
```

> **Line by line (client):**
> - `new DatagramSocket()` — no port number: the OS picks any free port for the client.
> - `setSoTimeout(5000)` — if the reply is lost, `receive()` throws after 5 s instead of waiting forever.
> - `"Hello UDP".getBytes("UTF-8")` — UDP sends bytes, so convert the text.
> - `InetAddress.getByName("localhost")` — the server's address (use its IP on another machine).
> - `socket.send(new DatagramPacket(data, data.length, server, 9876))` — no connect step: just address the packet and send.
> - `socket.receive(response)` — wait for the echo; print it using `getLength()`.

### Example 2 — even or odd server (2018 batch, 10 marks)

Use the client from Example 1 with port 9877 and send a number such as `"17"`.

```java
import java.net.DatagramPacket;
import java.net.DatagramSocket;

public class EvenOddServer {
    public static void main(String[] args) throws Exception {
        try (DatagramSocket socket = new DatagramSocket(9877)) {
            byte[] buf = new byte[256];
            while (true) {
                DatagramPacket p = new DatagramPacket(buf, buf.length);
                socket.receive(p);
                String text = new String(p.getData(), 0, p.getLength()).trim();
                String answer;
                try {
                    long n = Long.parseLong(text);
                    answer = n + (n % 2 == 0 ? " is even" : " is odd");
                } catch (NumberFormatException e) {
                    answer = "Please send a whole number";
                }
                byte[] out = answer.getBytes();
                socket.send(new DatagramPacket(out, out.length, p.getAddress(), p.getPort()));
            }
        }
    }
}
```

> **Line by line:**
> - `new DatagramSocket(9877)` and the `receive` loop — same pattern as the echo server.
> - `.trim()` — removes spaces or a newline the client may have sent.
> - `Long.parseLong(text)` — text → number; throws `NumberFormatException` for input like `abc`.
> - `n % 2 == 0 ? " is even" : " is odd"` — **the only line specific to this question**: the remainder after dividing by 2 decides even or odd.
> - `catch (NumberFormatException e)` — send a helpful message instead of crashing the server.
> - `socket.send(...p.getAddress(), p.getPort())` — reply to the client who asked.

### Example 3 — BS to AD date converter over UDP (2019 batch, 10 marks)

Assume BS is ahead of AD by 56 years, 8 months and 17 days.

```java
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.time.LocalDate;

public class DateServer {
    public static void main(String[] args) throws Exception {
        try (DatagramSocket socket = new DatagramSocket(9878)) {
            byte[] buf = new byte[256];
            while (true) {
                DatagramPacket p = new DatagramPacket(buf, buf.length);
                socket.receive(p);
                String bs = new String(p.getData(), 0, p.getLength()).trim();
                String reply;
                try {
                    LocalDate ad = LocalDate.parse(bs).minusYears(56).minusMonths(8).minusDays(17);
                    reply = "BS " + bs + " = AD " + ad;
                } catch (Exception e) {
                    reply = "Send the date as yyyy-mm-dd";
                }
                byte[] out = reply.getBytes();
                socket.send(new DatagramPacket(out, out.length, p.getAddress(), p.getPort()));
            }
        }
    }
}
```

> **Line by line (server):**
> - `new DatagramSocket(9878)` — the date server's port.
> - `String bs = new String(...).trim()` — the BS date the client sent, e.g. `2081-08-14`.
> - `LocalDate.parse(bs)` — reads a `yyyy-MM-dd` date.
> - `.minusYears(56).minusMonths(8).minusDays(17)` — applies the difference given in the question to get the AD date.
> - `catch (Exception e)` — bad format → send instructions back.
> - `socket.send(...)` — reply to the client's address and port.

> **Common mistake:** `LocalDate` rejects BS dates such as day 32 (some BS months have 32 days). Mention in the exam that the program uses the question's fixed-difference assumption; a real converter needs a BS calendar table.

```java
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.util.Scanner;

public class DateClient {
    public static void main(String[] args) throws Exception {
        System.out.print("Enter a BS date (yyyy-mm-dd): ");
        String bs = new Scanner(System.in).nextLine();
        try (DatagramSocket socket = new DatagramSocket()) {
            socket.setSoTimeout(5000);
            byte[] data = bs.getBytes();
            socket.send(new DatagramPacket(data, data.length, InetAddress.getByName("localhost"), 9878));
            DatagramPacket reply = new DatagramPacket(new byte[256], 256);
            socket.receive(reply);
            System.out.println(new String(reply.getData(), 0, reply.getLength()));
        }
    }
}
```

> **Line by line (client):**
> - `new Scanner(System.in).nextLine()` — the user types the BS date.
> - `new DatagramSocket()` + `setSoTimeout(5000)` — any port, and don't wait forever.
> - `socket.send(new DatagramPacket(data, data.length, InetAddress.getByName("localhost"), 9878))` — send the date to the server.
> - `new DatagramPacket(new byte[256], 256)` + `receive(reply)` — wait for the converted date and print it.

### Example 4 — scan local UDP ports from 1024 up (2024)

```java
import java.net.DatagramSocket;
import java.net.SocketException;

public class UDPPortScanner {
    public static void main(String[] args) {
        for (int port = 1024; port <= 65535; port++) {
            try (DatagramSocket probe = new DatagramSocket(port)) {
                // the port is free
            } catch (SocketException e) {
                System.out.println("A UDP service is running on port " + port);
            }
        }
    }
}
```

> **Line by line:**
> - `for (int port = 1024; port <= 65535; port++)` — ports below 1024 are reserved; the question asks from 1024 upward to the maximum 65535.
> - `new DatagramSocket(port)` — try to **bind** to the port. If it works, nobody else is using it; try-with-resources closes it at once.
> - `catch (SocketException e)` — binding failed (`BindException`, a subclass), so another program already owns that UDP port → report it.

### Example 5 — the same echo idea with DatagramChannel

```java
import java.net.InetSocketAddress;
import java.net.SocketAddress;
import java.nio.ByteBuffer;
import java.nio.channels.DatagramChannel;

public class ChannelEchoServer {
    public static void main(String[] args) throws Exception {
        try (DatagramChannel channel = DatagramChannel.open()) {
            channel.bind(new InetSocketAddress(9879));
            ByteBuffer buf = ByteBuffer.allocate(1024);
            while (true) {
                buf.clear();
                SocketAddress from = channel.receive(buf);
                buf.flip();
                channel.send(buf, from);
            }
        }
    }
}
```

> **Line by line:**
> - `DatagramChannel.open()` + `bind(new InetSocketAddress(9879))` — NIO equivalent of `new DatagramSocket(9879)`.
> - `ByteBuffer.allocate(1024)` — one reusable buffer.
> - `buf.clear()` — ready to fill before each receive.
> - `channel.receive(buf)` — fills the buffer and returns the sender's address.
> - `buf.flip()` — switch the buffer to reading mode.
> - `channel.send(buf, from)` — send the same bytes back to the sender.

## Exam corner

### Most-asked questions from this unit

- **2025, Q5** — Program to send and receive a message using connectionless sockets. *(5)*
- **2024, Q7** — UDP socket options; program to scan local UDP ports from 1024 upward. *(2.5 + 2.5)*
- **2019 batch, Q8b** — Short note on `DatagramPacket`. *(2.5)*
- **2019 batch, Q11** — UDP server and client converting a BS date to AD. *(10)*
- **2018 batch, Q15** — TCP vs UDP sockets with applications. *(5)*
- **2018 batch, Q20** — UDP server replying whether a number is even or odd. *(10)*
- **2017 batch, Q11** — Features of `DatagramPacket` and `DatagramSocket`; simple UDP client. *(10)*

Learn Example 1 by heart; every variation only changes the line that builds the reply.

### Exam takeaways

> **Exam takeaways:**
> - **UDP** = connectionless, unreliable, fast, message-based (DNS, video, games). **TCP** = connection, reliable, stream.
> - **`DatagramPacket`** = data + address (the postcard). **`DatagramSocket`** = sends and receives (the post box). No separate server socket class.
> - Receive packet: `(buf, buf.length)`. Send packet: `(buf, len, address, port)`. Text: `new String(getData(), 0, getLength())`.
> - Server replies to `request.getAddress()` / `request.getPort()`; client sets `setSoTimeout` in case the reply is lost.
> - Options: **SO_TIMEOUT, SO_RCVBUF, SO_SNDBUF, SO_REUSEADDR, SO_BROADCAST, IP_TOS**. NIO version: **`DatagramChannel`**.

**Key terms:** UDP · datagram · connectionless · DatagramPacket · DatagramSocket · getLength · SO_TIMEOUT · SO_BROADCAST · broadcast address · port scanner · DatagramChannel

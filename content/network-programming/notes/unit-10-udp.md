---
title: UDP
unit: 10
summary: Fast, connectionless messaging with DatagramPacket and DatagramSocket — clients, servers, options, and the UDP programs that appear in Group C.
---

# Unit 10 — UDP

## What is this chapter about?

TCP is careful and reliable; UDP is fast and simple. This chapter shows how to send separate little messages called **datagrams** with no connection set-up at all. You'll write UDP clients and servers (a favourite Group C question), learn the UDP socket options, and meet the NIO version, `DatagramChannel`.

## Core concepts

### The UDP protocol

**UDP** (User Datagram Protocol) sends each message on its own, with no handshake, no acknowledgement and no ordering.

> **Think of it like this:** TCP is a phone call — you connect first, and you know the other person heard you. UDP is throwing postcards in a post box — quick and cheap, but a postcard can get lost or arrive after a later one, and nobody tells you.

| | TCP | UDP |
|---|---|---|
| Connection | set up first (handshake) | none — just send |
| Delivery | guaranteed, in order, no duplicates | may be lost, duplicated or out of order |
| Data | a continuous **stream** of bytes | separate **datagrams** (each up to about 64 KB) |
| Speed and overhead | slower, bigger headers | faster, tiny 8-byte header |
| Java classes | `Socket`, `ServerSocket` | `DatagramSocket`, `DatagramPacket` |
| Used for | web, email, file transfer, chat | DNS (port 53), live video, online games, VoIP, DHCP |

Why use UDP at all? For live things, a late packet is useless anyway — in a video call you'd rather skip a frame than freeze waiting for it.

### The two UDP classes

```
   DatagramPacket = the postcard           DatagramSocket = the post box
   ┌───────────────────────────┐           ┌────────────────────┐
   │ data: "Hello"             │  send()   │  local port 9876   │
   │ to:   192.168.1.7 : 9876  │ ───────►  │  send / receive    │
   └───────────────────────────┘           └────────────────────┘
```

Unlike TCP, there's **no separate server socket**. Both client and server use `DatagramSocket`; the server just uses a fixed port.

### The DatagramPacket class

**Constructors:**

| Constructor | Used for |
|---|---|
| `DatagramPacket(byte[] buf, int length)` | **receiving** — an empty postcard waiting to be written on |
| `DatagramPacket(byte[] buf, int offset, int length)` | receiving into part of an array |
| `DatagramPacket(byte[] buf, int length, InetAddress addr, int port)` | **sending** — data plus where it's going |
| `DatagramPacket(byte[] buf, int length, SocketAddress addr)` | sending, with address and port in one object |

**Get methods:** `getAddress()` and `getPort()` (who sent it / where it's going), `getData()` (the byte array), `getLength()` (how many bytes are real data), `getOffset()`, `getSocketAddress()`.

**Setter methods:** `setData(byte[])`, `setLength(int)`, `setAddress(InetAddress)`, `setPort(int)`, `setSocketAddress(...)`. Reusing one packet object saves memory in a loop.

**Important:** after `receive()`, use `getLength()`, not `getData().length` — the array may be bigger than the message.

### The DatagramSocket class

**Constructors:**

| Constructor | Used by |
|---|---|
| `DatagramSocket()` | clients — the OS picks any free port |
| `DatagramSocket(int port)` | servers — listen on a known port |
| `DatagramSocket(int port, InetAddress addr)` | servers that listen on one network card |
| `DatagramSocket(SocketAddress addr)` | same, with address + port together (`null` = unbound) |

**Sending and receiving:**

- `send(packet)` — post it. Returns at once.
- `receive(packet)` — **waits** until a packet arrives, then fills in the packet's data, length, address and port.

**Managing connections:** UDP has no real connection, but `connect(host, port)` tells the socket "only talk to this one address". After that it ignores packets from anyone else and lets you skip the address on sends. `disconnect()` undoes it. `isConnected()`, `getInetAddress()`, `getPort()`, `getLocalPort()` give information. `close()` frees the port.

### UDP socket options

| Option | Method | Meaning |
|---|---|---|
| **SO_TIMEOUT** | `setSoTimeout(ms)` | how long `receive()` waits before throwing `SocketTimeoutException` — essential, since a lost reply would otherwise freeze you |
| **SO_RCVBUF** | `setReceiveBufferSize(n)` | space for packets waiting to be read; too small and extra packets are dropped |
| **SO_SNDBUF** | `setSendBufferSize(n)` | space for packets waiting to be sent |
| **SO_REUSEADDR** | `setReuseAddress(true)` | let several sockets share a port (needed for multicast, unit 11) — set before binding |
| **SO_BROADCAST** | `setBroadcast(true)` | allow sending to a **broadcast** address like `255.255.255.255` (everyone on the local network) |
| **IP_TOS** | `setTrafficClass(int)` | ask for a class of service, e.g. low delay for voice |

### UDP applications in the book

- **Simple UDP clients** — send one request, wait for one reply (daytime, time, chargen).
- **UDPServer** — a reusable base class: a loop that receives a packet and calls a `respond()` method you override. Echo and daytime servers are tiny subclasses.
- **UDP echo client** — uses two threads: one sends lines typed by the user, the other receives replies. Because UDP has no connection, replies might not come back in order.

### DatagramChannel

The NIO version of `DatagramSocket` (see unit 9 for buffers and selectors).

- `DatagramChannel.open()` then `bind(new InetSocketAddress(port))`.
- `send(ByteBuffer, SocketAddress)` and `receive(ByteBuffer)` (returns the sender's address, or `null` in non-blocking mode if nothing has arrived).
- `connect(addr)` + `read` / `write` for a single peer.
- `configureBlocking(false)` + register with a `Selector` to handle many conversations on one thread.

## Java code examples

### Example 1 — UDP echo server and client

Covers "send and receive a message using connectionless sockets" (2025).

```java
// UDPServer.java
import java.net.DatagramPacket;
import java.net.DatagramSocket;

public class UDPServer {
    public static void main(String[] args) throws Exception {
        try (DatagramSocket socket = new DatagramSocket(9876)) {     // listen on a known port
            System.out.println("UDP server waiting on 9876");
            byte[] buffer = new byte[1024];

            while (true) {
                // An empty packet for receive() to fill
                DatagramPacket request = new DatagramPacket(buffer, buffer.length);
                socket.receive(request);                                  // waits for a datagram

                // Turn only the real bytes (getLength) into text
                String message = new String(request.getData(), 0, request.getLength(), "UTF-8");
                System.out.println("Got: " + message + " from " + request.getAddress());

                // Reply to the same address and port the request came from
                byte[] reply = ("Echo: " + message).getBytes("UTF-8");
                socket.send(new DatagramPacket(reply, reply.length, request.getAddress(), request.getPort()));
            }
        }
    }
}
```

```java
// UDPClient.java
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;

public class UDPClient {
    public static void main(String[] args) throws Exception {
        try (DatagramSocket socket = new DatagramSocket()) {   // any free port
            socket.setSoTimeout(5000);                          // don't wait forever for a reply

            // 1. Build the outgoing packet: data + server address + port
            byte[] data = "Hello UDP".getBytes("UTF-8");
            InetAddress server = InetAddress.getByName("localhost");
            socket.send(new DatagramPacket(data, data.length, server, 9876));

            // 2. Wait for the answer
            byte[] buffer = new byte[1024];
            DatagramPacket response = new DatagramPacket(buffer, buffer.length);
            socket.receive(response);

            System.out.println(new String(response.getData(), 0, response.getLength(), "UTF-8"));
        }
    }
}
```

### Example 2 — even or odd server (2018 batch, 10 marks)

The client is the same as Example 1 — just send a number like `"17"`.

```java
import java.net.DatagramPacket;
import java.net.DatagramSocket;

public class EvenOddServer {
    public static void main(String[] args) throws Exception {
        try (DatagramSocket socket = new DatagramSocket(9877)) {
            byte[] buf = new byte[256];
            while (true) {
                DatagramPacket p = new DatagramPacket(buf, buf.length);
                socket.receive(p);                                            // wait for a number
                String text = new String(p.getData(), 0, p.getLength()).trim();

                String answer;
                try {
                    long n = Long.parseLong(text);                            // text → number
                    answer = n + (n % 2 == 0 ? " is even" : " is odd");       // the actual check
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

### Example 3 — BS to AD date converter over UDP (2019 batch, 10 marks)

The question says to assume BS is ahead of AD by 56 years, 8 months and 17 days.

```java
// DateServer.java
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
                String bs = new String(p.getData(), 0, p.getLength()).trim();   // e.g. "2081-08-14"

                String reply;
                try {
                    // Parse as a plain yyyy-MM-dd date, then subtract the given difference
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

```java
// DateClient.java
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

### Example 4 — scan local UDP ports from 1024 up (2024)

```java
import java.net.DatagramSocket;
import java.net.SocketException;

public class UDPPortScanner {
    public static void main(String[] args) {
        for (int port = 1024; port <= 65535; port++) {
            // If we can open a socket on the port, nobody else is using it.
            try (DatagramSocket probe = new DatagramSocket(port)) {
                // port is free — nothing to report
            } catch (SocketException e) {
                // Opening failed: some other program already has this port
                System.out.println("A UDP service is running on port " + port);
            }
        }
    }
}
```

### Example 5 — the same echo idea with DatagramChannel

```java
import java.net.InetSocketAddress;
import java.net.SocketAddress;
import java.nio.ByteBuffer;
import java.nio.channels.DatagramChannel;

public class ChannelEchoServer {
    public static void main(String[] args) throws Exception {
        try (DatagramChannel channel = DatagramChannel.open()) {
            channel.bind(new InetSocketAddress(9879));        // listen on 9879
            ByteBuffer buf = ByteBuffer.allocate(1024);

            while (true) {
                buf.clear();                                   // ready to fill
                SocketAddress from = channel.receive(buf);     // wait for a datagram
                buf.flip();                                    // ready to read
                channel.send(buf, from);                       // send the same bytes back
            }
        }
    }
}
```

## Exam corner

### Most-asked questions from this unit

- **2025, Q5** — Program to send and receive a message using connectionless sockets. *(5)*
- **2024, Q7** — UDP socket options; program to scan local UDP ports from 1024 upward. *(2.5 + 2.5)*
- **2019 batch, Q8b** — Short note on `DatagramPacket`. *(2.5)*
- **2019 batch, Q11** — UDP server and client converting a BS date to AD. *(10)*
- **2018 batch, Q15** — TCP vs UDP sockets with applications. *(5)*
- **2018 batch, Q20** — UDP server that replies whether a number is even or odd. *(10)*
- **2017 batch, Q11** — Features of `DatagramPacket` and `DatagramSocket`; simple UDP client. *(10)*

A UDP program appears in four of the five papers. Learn Example 1 by heart; every variation only changes the middle line that builds the reply.

### Quick revision cheat sheet

1. UDP = connectionless, unreliable, fast, message-based. TCP = connection, reliable, stream.
2. `DatagramPacket` = the data + address (the postcard). `DatagramSocket` = sends and receives (the post box). No separate server socket class.
3. Receive packet: `(buf, buf.length)`. Send packet: `(buf, len, address, port)`. Read text with `new String(getData(), 0, getLength())`.
4. Server replies to `request.getAddress()` and `request.getPort()`. Client sets `setSoTimeout` in case the reply is lost.
5. Options: **SO_TIMEOUT, SO_RCVBUF, SO_SNDBUF, SO_REUSEADDR, SO_BROADCAST, IP_TOS**. NIO version: `DatagramChannel`.

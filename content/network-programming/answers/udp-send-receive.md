---
title: Send and receive a message with connectionless (UDP) sockets
questions: 2025-B5
---
> **Definition:** a **connectionless socket** sends data without first setting up a connection. In Java this is UDP: `DatagramSocket` sends and receives `DatagramPacket`s, each carrying its own destination address and port.

> **Example:** DNS lookups and online game updates use UDP because each small message stands alone and speed matters more than guaranteed delivery.

```java
import java.net.DatagramPacket;
import java.net.DatagramSocket;

public class UDPReceiver {
    public static void main(String[] args) throws Exception {
        try (DatagramSocket socket = new DatagramSocket(9876)) {
            byte[] buf = new byte[1024];
            DatagramPacket packet = new DatagramPacket(buf, buf.length);
            System.out.println("Waiting on port 9876...");
            socket.receive(packet);
            String msg = new String(packet.getData(), 0, packet.getLength(), "UTF-8");
            System.out.println("Received \"" + msg + "\" from " + packet.getAddress() + ":" + packet.getPort());

            byte[] reply = "Message received".getBytes("UTF-8");
            socket.send(new DatagramPacket(reply, reply.length, packet.getAddress(), packet.getPort()));
        }
    }
}
```

```java
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;

public class UDPSender {
    public static void main(String[] args) throws Exception {
        try (DatagramSocket socket = new DatagramSocket()) {
            socket.setSoTimeout(5000);
            byte[] data = "Hello from BCA".getBytes("UTF-8");
            socket.send(new DatagramPacket(data, data.length, InetAddress.getByName("localhost"), 9876));

            DatagramPacket reply = new DatagramPacket(new byte[1024], 1024);
            socket.receive(reply);
            System.out.println("Reply: " + new String(reply.getData(), 0, reply.getLength(), "UTF-8"));
        }
    }
}
```

> **Line by line:**
> - `new DatagramSocket(9876)` — the receiver binds to a known port.
> - `new DatagramPacket(buf, buf.length)` — an empty packet for receiving.
> - `socket.receive(packet)` — waits for a datagram, then fills in data, length, sender address and port.
> - `new String(packet.getData(), 0, packet.getLength(), "UTF-8")` — only the bytes actually received.
> - `socket.send(new DatagramPacket(reply, ..., packet.getAddress(), packet.getPort()))` — reply to whoever sent the message.
> - `new DatagramSocket()` (sender) — no port: the OS chooses one.
> - `setSoTimeout(5000)` — don't wait forever if the reply is lost (UDP doesn't guarantee delivery).
> - `new DatagramPacket(data, data.length, InetAddress.getByName("localhost"), 9876)` — a sending packet carries the destination; there is no `connect` step.

> **Exam takeaways:**
> - UDP = no connection; every packet carries its address.
> - Receive packet `(buf, len)`; send packet `(buf, len, address, port)`.
> - Use `getLength()` and set a timeout on the client.

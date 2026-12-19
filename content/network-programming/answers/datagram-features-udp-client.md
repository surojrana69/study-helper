---
title: Features of DatagramPacket and DatagramSocket; a simple UDP client
questions: b2017-C11
---
> **Definition:** **`DatagramPacket`** is one UDP message (data + address and port); **`DatagramSocket`** is the UDP socket that sends and receives those packets through a local port. Together they give connectionless communication.

**Features of `DatagramPacket`**

- Holds a byte array, an offset and a length; max ~64 KB of data.
- Receive constructor `(byte[] buf, int len)`; send constructor `(byte[] buf, int len, InetAddress addr, int port)`.
- Getters: `getData()`, `getLength()`, `getOffset()`, `getAddress()`, `getPort()`, `getSocketAddress()`.
- Setters: `setData()`, `setLength()`, `setAddress()`, `setPort()` — one packet can be reused.
- After receiving it records the sender's address and port, so the receiver can reply.

**Features of `DatagramSocket`**

- Constructors: `DatagramSocket()` (any port, clients), `DatagramSocket(int port)` (servers), `DatagramSocket(int port, InetAddress)`.
- `send(packet)` returns immediately; `receive(packet)` blocks until a packet arrives.
- No connection needed; optional `connect(addr, port)` restricts it to one peer; `disconnect()`, `close()`.
- Options: `setSoTimeout`, `setReceiveBufferSize`, `setSendBufferSize`, `setBroadcast`, `setReuseAddress`, `setTrafficClass`.
- Same class used by both client and server (no separate server socket).

```java
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.net.SocketTimeoutException;

public class SimpleUDPClient {
    public static void main(String[] args) throws Exception {
        String host = args.length > 0 ? args[0] : "localhost";
        try (DatagramSocket socket = new DatagramSocket()) {
            socket.setSoTimeout(3000);
            byte[] data = "Hello server".getBytes("UTF-8");
            DatagramPacket request = new DatagramPacket(data, data.length, InetAddress.getByName(host), 9876);
            socket.send(request);

            DatagramPacket response = new DatagramPacket(new byte[1024], 1024);
            try {
                socket.receive(response);
                System.out.println("Reply from " + response.getAddress() + ": "
                        + new String(response.getData(), 0, response.getLength(), "UTF-8"));
            } catch (SocketTimeoutException e) {
                System.out.println("No reply — the packet or reply may have been lost (UDP is unreliable)");
            }
        }
    }
}
```

> **Line by line:**
> - `new DatagramSocket()` — client socket on any free port.
> - `setSoTimeout(3000)` — `receive()` waits at most 3 s.
> - `new DatagramPacket(data, data.length, InetAddress.getByName(host), 9876)` — sending packet: bytes + server address + port.
> - `socket.send(request)` — send without any connection.
> - `new DatagramPacket(new byte[1024], 1024)` — empty receiving packet.
> - `socket.receive(response)` — wait for the reply; print it with `getLength()` and `getAddress()`.
> - `catch (SocketTimeoutException e)` — handles a lost packet, which is normal for UDP.

> **Exam takeaways:**
> - Packet = data + address; socket = send/receive; same class for client and server.
> - Client: socket → timeout → send packet → receive packet.

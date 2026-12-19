---
title: Multicast group and multicast sockets
questions: set-a/a5, 2024-B8, b2018-B17
---
> **Definition:** **IP multicast** sends one UDP packet to a group address and the network delivers a copy to every host that joined. A **multicast group** is the set of hosts that share one **Class D** address (`224.0.0.0`–`239.255.255.255`); hosts can join or leave at any time.

**Working with multicast sockets (`MulticastSocket`)**

1. **Create** a `MulticastSocket` bound to the group's port: `new MulticastSocket(4446)`.
2. **Join** the group: `joinGroup(groupAddress)` — the host tells its router through **IGMP**.
3. **Receive** packets sent to the group with `receive(packet)`; or **send** with `send(new DatagramPacket(data, len, group, port))`.
4. Limit how far sent packets travel with **`setTimeToLive(ttl)`** (1 = local network).
5. **Leave** with `leaveGroup(group)` and `close()`.

Senders don't have to join; multicast always uses **UDP**.

> **Example:** a cricket-score server sends each update once to `239.1.1.1:4446`; every student PC in the lab that joined the group sees it.

```java
import java.net.DatagramPacket;
import java.net.InetAddress;
import java.net.MulticastSocket;

public class MulticastReceiver {
    public static void main(String[] args) throws Exception {
        InetAddress group = InetAddress.getByName("230.0.0.1");
        try (MulticastSocket ms = new MulticastSocket(4446)) {
            ms.joinGroup(group);
            byte[] buf = new byte[1024];
            DatagramPacket p = new DatagramPacket(buf, buf.length);
            ms.receive(p);
            System.out.println("Received: " + new String(p.getData(), 0, p.getLength()));
            ms.leaveGroup(group);
        }
    }
}
```

> **Line by line:**
> - `InetAddress.getByName("230.0.0.1")` — the group's Class D address.
> - `new MulticastSocket(4446)` — a UDP socket on the group's port (SO_REUSEADDR is on, so several receivers can share it).
> - `ms.joinGroup(group)` — **joins the computer to the multicast group**; from now on packets sent to 230.0.0.1:4446 reach this socket.
> - `new DatagramPacket(buf, buf.length)` + `ms.receive(p)` — wait for the next group message.
> - `new String(p.getData(), 0, p.getLength())` — the message text.
> - `ms.leaveGroup(group)` — stop receiving before closing.

Sender: `new MulticastSocket()` → `setTimeToLive(1)` → `send(new DatagramPacket(data, data.length, group, 4446))`.

> **Exam takeaways:**
> - Group = Class D address 224.0.0.0–239.255.255.255; joined through IGMP.
> - Receiver: create → `joinGroup` → `receive` → `leaveGroup`.
> - TTL limits reach; multicast is UDP only.

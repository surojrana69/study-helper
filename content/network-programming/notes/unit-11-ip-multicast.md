---
title: IP Multicast
unit: 11
summary: Sending one packet to many receivers at once — multicast addresses and groups, how routers handle them, and MulticastSocket in Java.
---

# Unit 11 — IP Multicast

## What is this chapter about?

Sometimes one sender needs to reach many receivers: live scores, a stock ticker, a class broadcast. Sending a separate copy to each person wastes bandwidth. **Multicast** sends one packet to a *group address*, and the network delivers a copy to everyone who joined. In Java this is `MulticastSocket`. Asked in four of five papers — great marks per hour.

## Core concepts

### Unicast, broadcast and multicast

> **Definition:** **IP multicast** is a one-to-many delivery method in which a sender transmits a single UDP packet to a **multicast group address**, and the network delivers a copy to every host that has joined that group.

| Type | Who receives | Comparison |
|---|---|---|
| **Unicast** | exactly one machine | a phone call |
| **Broadcast** | every machine on the local network, wanted or not | a school loudspeaker |
| **Multicast** | only machines that **joined** the group | an FM radio station — only those tuned to 97.9 hear it |

```
                         ┌──► receiver A (joined 230.0.0.1)
 sender ──► one packet ──┼──► receiver B (joined 230.0.0.1)
  to 230.0.0.1           ├──► receiver C (joined 230.0.0.1)
                         └─x  machine D (not joined — gets nothing)
```

> **Example:** a college computer lab: the teacher's PC multicasts the screen to group `239.1.1.1`; all 40 student PCs that joined receive it, while the network carries only one copy per link instead of 40.

### Multicast addresses and groups

> **Definition:** a **multicast group** is a set of hosts that share one **multicast address** (Class D, `224.0.0.0`–`239.255.255.255` in IPv4). Hosts may join or leave at any time, and a host may belong to several groups.

| Range | Use |
|---|---|
| `224.0.0.0`–`224.0.0.255` | local network control (never forwarded by routers), e.g. `224.0.0.1` = all hosts here |
| `224.0.1.0`–`238.255.255.255` | global, internet-wide groups |
| `239.0.0.0`–`239.255.255.255` | private, inside an organisation (like `192.168.x.x` for multicast) |

- IPv6 multicast addresses start with `ff`.
- `InetAddress.isMulticastAddress()` tests an address.

### Clients and servers

- A **sender** does not need to join; it sends UDP datagrams to the group address and port.
- A **receiver** must **join the group** so the network delivers copies to it.
- Multicast uses **UDP only** — TCP needs one-to-one connections.

### Routers and routing

- Hosts tell their router which groups they want with **IGMP** (Internet Group Management Protocol) — like signing up for a newsletter at the front desk.
- Routers copy a packet only towards branches that have members, so each link carries **one** copy.
- **TTL** (Time To Live) limits how far a packet travels: each router subtracts 1; at 0 it is dropped.

| TTL | Reach (roughly) |
|---|---|
| 0 | this machine only |
| 1 | local network (default) |
| 16 | your site / campus |
| 32 | your region |
| 64–255 | continent / worldwide |

> **Think of it like this:** TTL is how many bus changes a letter is allowed. With TTL 1 it can't leave your street.

Many home routers and ISPs don't forward multicast, so it works best inside a campus or office network.

### Multicast sockets

> **Definition:** **`java.net.MulticastSocket`** is a subclass of `DatagramSocket` that can **join and leave multicast groups**, send to groups and control the TTL of outgoing packets.

| Constructor | Meaning |
|---|---|
| `MulticastSocket()` | any free port (fine for a sender) |
| `MulticastSocket(int port)` | receive on the group's port |
| `MulticastSocket(SocketAddress addr)` | bind to address + port (`null` = unbound; set options, then `bind`) |

| Method | What it does |
|---|---|
| `joinGroup(InetAddress group)` | start receiving the group's packets |
| `joinGroup(SocketAddress group, NetworkInterface ni)` | join on a specific card (newer, preferred) |
| `leaveGroup(...)` | stop receiving |
| `send(DatagramPacket)` | send to the group (packet addressed to the group) |
| `receive(DatagramPacket)` | wait for the next group packet |
| `setTimeToLive(int)` / `getTimeToLive()` | how far sent packets may travel |
| `setLoopbackMode(boolean disable)` | whether you hear your own packets |
| `setNetworkInterface(...)` | which card to send from |

`MulticastSocket` turns on **SO_REUSEADDR** automatically, so several programs on one machine can join the same group and port.

**Working with multicast sockets — receiver:** create `MulticastSocket(port)` → `joinGroup(group)` → loop `receive(packet)` → `leaveGroup(group)` → `close()`.

**Sender:** create `MulticastSocket()` → `setTimeToLive(1)` → `send(new DatagramPacket(data, len, group, port))`.

## Java code examples

### Example 1 — join a multicast group and receive (2018 batch)

```java
import java.net.DatagramPacket;
import java.net.InetAddress;
import java.net.MulticastSocket;

public class MulticastReceiver {
    public static void main(String[] args) throws Exception {
        InetAddress group = InetAddress.getByName("230.0.0.1");
        int port = 4446;
        try (MulticastSocket socket = new MulticastSocket(port)) {
            socket.joinGroup(group);
            System.out.println("Joined " + group.getHostAddress() + ", waiting for messages...");
            byte[] buf = new byte[1024];
            for (int i = 0; i < 5; i++) {
                DatagramPacket packet = new DatagramPacket(buf, buf.length);
                socket.receive(packet);
                String msg = new String(packet.getData(), 0, packet.getLength(), "UTF-8");
                System.out.println("From " + packet.getAddress() + ": " + msg);
            }
            socket.leaveGroup(group);
        }
    }
}
```

> **Line by line:**
> - `InetAddress.getByName("230.0.0.1")` — a Class D multicast address (the group). No DNS lookup is needed for an IP string.
> - `int port = 4446` — every member of the group listens on the same port.
> - `new MulticastSocket(port)` — a UDP socket bound to that port, with SO_REUSEADDR on.
> - `socket.joinGroup(group)` — **the key line**: sends an IGMP join so the network starts delivering this group's packets to us.
> - `new DatagramPacket(buf, buf.length)` + `socket.receive(packet)` — wait for the next packet sent to the group.
> - `new String(packet.getData(), 0, packet.getLength(), "UTF-8")` — the message text; `packet.getAddress()` is the sender.
> - `socket.leaveGroup(group)` — stop receiving before closing.

`joinGroup(InetAddress)` still compiles but is deprecated since Java 14; the newer form is `socket.joinGroup(new InetSocketAddress(group, port), NetworkInterface.getByName("eth0"))`.

### Example 2 — send to the group

```java
import java.net.DatagramPacket;
import java.net.InetAddress;
import java.net.MulticastSocket;

public class MulticastSender {
    public static void main(String[] args) throws Exception {
        InetAddress group = InetAddress.getByName("230.0.0.1");
        int port = 4446;
        try (MulticastSocket socket = new MulticastSocket()) {
            socket.setTimeToLive(1);
            for (int i = 1; i <= 5; i++) {
                byte[] data = ("Score update #" + i).getBytes("UTF-8");
                socket.send(new DatagramPacket(data, data.length, group, port));
                System.out.println("Sent update " + i);
                Thread.sleep(1000);
            }
        }
    }
}
```

> **Line by line:**
> - `new MulticastSocket()` — any free port; a sender doesn't need to join the group.
> - `socket.setTimeToLive(1)` — TTL 1: packets stay on the local network (routers won't forward them).
> - `new DatagramPacket(data, data.length, group, port)` — addressed to the **group**, not to one machine.
> - `socket.send(...)` — one send; every joined receiver gets a copy.
> - `Thread.sleep(1000)` — one update per second.

Run two or three receivers in separate terminals, then the sender: every receiver gets every message from one send.

## Exam corner

### Most-asked questions from this unit

- **2024, Q8** — Define a multicast group; explain working with multicast sockets. *(2 + 3)*
- **2019 batch, Q8c** — Short note on multicast socket. *(2.5)*
- **2018 batch, Q17** — Define IP multicast; program to join a multicast group. *(5)*
- **2017 batch, Q8b** — Short note on multicast sockets. *(2.5)*

### Exam takeaways

> **Exam takeaways:**
> - **Multicast** = one sender, one packet, many **joined** receivers. Unicast = one; broadcast = everyone on the LAN.
> - Group addresses: **Class D, 224.0.0.0–239.255.255.255**; `239.x` = private. Multicast runs on **UDP** only.
> - Hosts join through **IGMP**; routers copy packets only towards members. **TTL** limits reach (1 = local network).
> - Receiver: `MulticastSocket(port)` → `joinGroup(group)` → `receive()` → `leaveGroup()`. Sender: send to the group address and port.
> - Other methods: `setTimeToLive`, `setLoopbackMode`, `setNetworkInterface`. SO_REUSEADDR is on automatically.

**Key terms:** unicast · broadcast · multicast · multicast group · Class D · IGMP · TTL · MulticastSocket · joinGroup · leaveGroup · loopback mode

---
title: IP Multicast
unit: 11
summary: Sending one packet to many receivers at once — multicast addresses and groups, how routers handle them, and MulticastSocket in Java.
---

# Unit 11 — IP Multicast

## What is this chapter about?

Sometimes one sender needs to reach many receivers: live scores, a stock ticker, a class broadcast. Sending a separate copy to each person wastes bandwidth. **Multicast** sends one packet to a *group address*, and the network delivers a copy to everyone who joined. In Java this is done with `MulticastSocket`.

## Core concepts

### Unicast, broadcast and multicast

| Type | Who receives | Comparison |
|---|---|---|
| **Unicast** | exactly one machine | a phone call |
| **Broadcast** | every machine on the local network, wanted or not | a school loudspeaker announcement |
| **Multicast** | only the machines that **joined** the group | an FM radio station — only people tuned to 97.9 hear it |

```
                         ┌──► receiver A (joined 230.0.0.1)
 sender ──► one packet ──┼──► receiver B (joined 230.0.0.1)
  to 230.0.0.1           ├──► receiver C (joined 230.0.0.1)
                         └─x  machine D (not joined — gets nothing)
```

### Multicast addresses and groups

- A **multicast group** is a set of hosts that share one **multicast address**. Any host can join or leave at any time, and a host can be in many groups.
- Multicast addresses are **Class D**: `224.0.0.0` to `239.255.255.255` (IPv4). In IPv6 they start with `ff`.
- Some ranges are reserved:

| Range | Use |
|---|---|
| `224.0.0.0`–`224.0.0.255` | local network control (never forwarded by routers), e.g. `224.0.0.1` = all hosts here |
| `224.0.1.0`–`238.255.255.255` | global, internet-wide groups |
| `239.0.0.0`–`239.255.255.255` | private, inside an organisation (like `192.168.x.x` for multicast) |

- `InetAddress.isMulticastAddress()` tells you if an address is in the multicast range.

### Clients and servers

- A **sender** (server) doesn't need to join the group. It just sends UDP datagrams to the group address and port.
- A **receiver** (client) must **join the group** so the network knows to deliver copies to it.
- Multicast always uses **UDP**. There's no TCP multicast, because TCP needs a one-to-one connection.

### Routers and routing

- Multicast needs routers that understand it. Hosts tell their local router which groups they want using **IGMP** (Internet Group Management Protocol) — like signing up for a newsletter at the front desk.
- Routers copy a packet only where branches have members, so each link carries **one** copy, not one per receiver.
- **TTL** (Time To Live) limits how far a packet travels. Each router subtracts 1; at 0 the packet is dropped.

| TTL | Reach (roughly) |
|---|---|
| 0 | this machine only |
| 1 | local network (the default) |
| 16 | your site / campus |
| 32 | your region |
| 64–255 | continent / worldwide |

> **Think of it like this:** TTL is how many bus changes a letter is allowed. With TTL 1 it can't leave your street.

Many home routers and ISPs don't forward multicast at all, so it works best inside a campus or office network.

### Working with multicast sockets

`java.net.MulticastSocket` is a `DatagramSocket` that can join groups.

**The constructors:**

| Constructor | Meaning |
|---|---|
| `MulticastSocket()` | any free port (fine for a sender) |
| `MulticastSocket(int port)` | receive on this port (receivers must use the group's port) |
| `MulticastSocket(SocketAddress addr)` | bind to an address and port (`null` = create unbound, set options, then `bind`) |

**Communicating with a group:**

| Method | What it does |
|---|---|
| `joinGroup(InetAddress group)` | start receiving the group's packets |
| `joinGroup(SocketAddress group, NetworkInterface ni)` | join on a specific network card (the newer, preferred form) |
| `leaveGroup(...)` | stop receiving |
| `send(DatagramPacket)` | send to the group — address the packet to the group address |
| `receive(DatagramPacket)` | wait for the next group packet |
| `setTimeToLive(int ttl)` / `getTimeToLive()` | how far sent packets may travel |
| `setLoopbackMode(boolean disable)` | whether you hear your own packets |
| `setInterface(...)` / `setNetworkInterface(...)` | which card to send from |

Several programs on one machine can join the same group because `MulticastSocket` turns on **SO_REUSEADDR** automatically.

**Steps for a receiver:**

1. `MulticastSocket ms = new MulticastSocket(port);`
2. `ms.joinGroup(groupAddress);`
3. Loop: `ms.receive(packet);`
4. `ms.leaveGroup(groupAddress); ms.close();`

**Steps for a sender:**

1. `MulticastSocket ms = new MulticastSocket();` (or a plain `DatagramSocket`)
2. `ms.setTimeToLive(1);`
3. `ms.send(new DatagramPacket(data, len, groupAddress, port));`

## Java code examples

### Example 1 — join a multicast group and receive (2018 batch)

```java
import java.net.DatagramPacket;
import java.net.InetAddress;
import java.net.MulticastSocket;

public class MulticastReceiver {
    public static void main(String[] args) throws Exception {
        InetAddress group = InetAddress.getByName("230.0.0.1");   // a Class D group address
        int port = 4446;                                          // everyone in the group uses this port

        try (MulticastSocket socket = new MulticastSocket(port)) {
            socket.joinGroup(group);                               // tell the network "I'm in"
            System.out.println("Joined " + group.getHostAddress() + ", waiting for messages...");

            byte[] buf = new byte[1024];
            for (int i = 0; i < 5; i++) {                          // receive five messages
                DatagramPacket packet = new DatagramPacket(buf, buf.length);
                socket.receive(packet);                            // waits for the next group packet
                String msg = new String(packet.getData(), 0, packet.getLength(), "UTF-8");
                System.out.println("From " + packet.getAddress() + ": " + msg);
            }

            socket.leaveGroup(group);                              // stop receiving
        }
    }
}
```

`joinGroup(InetAddress)` still works but is marked deprecated in Java 14+. The newer form is
`socket.joinGroup(new InetSocketAddress(group, port), NetworkInterface.getByName("eth0"))`.

### Example 2 — send to the group

```java
import java.net.DatagramPacket;
import java.net.InetAddress;
import java.net.MulticastSocket;

public class MulticastSender {
    public static void main(String[] args) throws Exception {
        InetAddress group = InetAddress.getByName("230.0.0.1");
        int port = 4446;

        try (MulticastSocket socket = new MulticastSocket()) {   // senders don't need to join
            socket.setTimeToLive(1);                              // stay on the local network

            for (int i = 1; i <= 5; i++) {
                byte[] data = ("Score update #" + i).getBytes("UTF-8");
                // Address the packet to the GROUP, not to a single machine
                socket.send(new DatagramPacket(data, data.length, group, port));
                System.out.println("Sent update " + i);
                Thread.sleep(1000);                               // one message per second
            }
        }
    }
}
```

Run two or three receivers in separate terminals, then the sender: every receiver gets every message from one send.

## Exam corner

### Most-asked questions from this unit

- **2024, Q8** — Define a multicast group; explain working with multicast sockets. *(2 + 3)*
- **2019 batch, Q8c** — Short note on multicast socket. *(2.5)*
- **2018 batch, Q17** — Define IP multicast; program to join a multicast group. *(5)*
- **2017 batch, Q8b** — Short note on multicast sockets. *(2.5)*

Four of the five papers. For only two teaching hours, this is one of the best mark-per-hour units.

### Quick revision cheat sheet

1. Multicast = one sender, one packet, many **joined** receivers. Unicast = one, broadcast = everyone on the local network.
2. Group addresses are **Class D: 224.0.0.0–239.255.255.255**. Multicast runs on **UDP** only.
3. Hosts join through **IGMP**; routers copy packets only towards members. **TTL** limits how far packets travel (1 = local network).
4. `MulticastSocket(port)` → `joinGroup(group)` → `receive()` → `leaveGroup()`. Senders just send to the group address and port.
5. Other methods: `setTimeToLive`, `setLoopbackMode`, `setNetworkInterface`. SO_REUSEADDR is on, so many receivers can share a port.

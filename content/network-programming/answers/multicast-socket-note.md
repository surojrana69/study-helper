---
title: Multicast socket (short note)
questions: b2019-B8c, b2017-B8b
---
> **Definition:** a **multicast socket** (`java.net.MulticastSocket`) is a UDP socket that can **join** a multicast group, so it receives every datagram sent to that group's Class D address (224.0.0.0–239.255.255.255), and can send datagrams to the group.

- Subclass of `DatagramSocket`; multicast uses UDP only.
- Constructors: `MulticastSocket()`, `MulticastSocket(int port)`, `MulticastSocket(SocketAddress)`.
- Key methods: `joinGroup()`, `leaveGroup()`, `send()`, `receive()`, `setTimeToLive()` (how many routers packets may cross; 1 = LAN), `setLoopbackMode()`, `setNetworkInterface()`.
- SO_REUSEADDR is enabled, so several programs can listen on the same group and port.
- Routers learn group membership through IGMP and forward one copy per link.

> **Example:** IPTV or a stock-price feed — one stream sent once reaches every subscriber who joined the group.

```java
MulticastSocket ms = new MulticastSocket(4446);
ms.joinGroup(InetAddress.getByName("230.0.0.1"));
```

> **Line by line:**
> - `new MulticastSocket(4446)` — UDP socket on the group's port.
> - `joinGroup(InetAddress.getByName("230.0.0.1"))` — start receiving packets sent to group 230.0.0.1.

> **Exam takeaways:**
> - MulticastSocket = DatagramSocket + join/leave groups + TTL.
> - Class D addresses; UDP only.

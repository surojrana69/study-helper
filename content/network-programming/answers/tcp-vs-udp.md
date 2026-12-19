---
title: Socket, and TCP vs UDP sockets
questions: b2018-B15
---
> **Definition:** a **socket** is one endpoint of a two-way communication link between two programs on a network, identified by an IP address and a port number. Java provides TCP sockets (`Socket`, `ServerSocket`) and UDP sockets (`DatagramSocket`).

| | TCP socket | UDP socket |
|---|---|---|
| Connection | connection-oriented (3-way handshake) | connectionless |
| Reliability | guaranteed delivery, in order, no duplicates | no guarantee; packets may be lost or reordered |
| Data | continuous byte stream | separate datagrams (≤ ~64 KB) |
| Flow/congestion control | yes | no |
| Speed / header | slower, 20+ byte header | faster, 8-byte header |
| Java classes | `Socket`, `ServerSocket`, streams | `DatagramSocket`, `DatagramPacket` |
| Broadcast / multicast | no | yes |
| **Applications** | HTTP/HTTPS web, email (SMTP, IMAP), FTP, SSH, chat apps | DNS, DHCP, VoIP/video calls, online games, live streaming, IPTV multicast |

> **Think of it like this:** TCP is a phone call — connect first, everything arrives in order. UDP is postcards — no setup, each travels alone, some may get lost.

> **Example:** downloading your admit card PDF uses TCP (every byte must arrive); a Messenger video call uses UDP (a lost frame is better than a frozen call).

> **Exam takeaways:**
> - Socket = IP + port endpoint.
> - TCP: reliable stream, connection. UDP: fast datagrams, no connection.
> - Give two applications for each.

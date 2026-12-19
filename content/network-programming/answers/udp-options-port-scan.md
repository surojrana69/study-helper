---
title: UDP socket options and a local UDP port scanner
questions: 2024-B7
---
> **Definition:** **UDP socket options** are settings on a `DatagramSocket` that control how the operating system sends and receives datagrams.

| Option | Method | Meaning |
|---|---|---|
| **SO_TIMEOUT** | `setSoTimeout(ms)` | max time `receive()` waits before `SocketTimeoutException` |
| **SO_RCVBUF** | `setReceiveBufferSize(n)` | buffer for incoming packets (too small → packets dropped) |
| **SO_SNDBUF** | `setSendBufferSize(n)` | buffer for outgoing packets |
| **SO_REUSEADDR** | `setReuseAddress(true)` | several sockets may bind the same port (multicast) |
| **SO_BROADCAST** | `setBroadcast(true)` | allow sending to broadcast addresses like 255.255.255.255 |
| **IP_TOS** | `setTrafficClass(int)` | request a class of service (low delay, high throughput) |

**Scanning idea:** try to bind a `DatagramSocket` to each port. If binding fails, some other program already uses that UDP port.

```java
import java.net.DatagramSocket;
import java.net.SocketException;

public class UDPPortScanner {
    public static void main(String[] args) {
        for (int port = 1024; port <= 65535; port++) {
            try (DatagramSocket probe = new DatagramSocket(port)) {
                // free port: nothing to report
            } catch (SocketException e) {
                System.out.println("UDP port " + port + " is in use");
            }
        }
    }
}
```

> **Line by line:**
> - `for (int port = 1024; port <= 65535; port++)` — scan from 1024 upward (below 1024 are well-known, privileged ports) to the highest port.
> - `new DatagramSocket(port)` — try to bind to the port; try-with-resources closes it at once if it works.
> - `catch (SocketException e)` — binding failed (`BindException`), so a service is already running there → print it.

> **Exam takeaways:**
> - Options: SO_TIMEOUT, SO_RCVBUF, SO_SNDBUF, SO_REUSEADDR, SO_BROADCAST, IP_TOS.
> - Port scan = try to bind; failure means "in use".

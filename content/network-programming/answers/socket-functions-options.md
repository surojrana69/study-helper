---
title: Functions of a socket and TCP client socket options
questions: b2019-B5
---
> **Definition:** a **socket** is one endpoint of a two-way network connection, identified by an IP address and port. A TCP client socket in Java is `java.net.Socket`.

**Functions (basic operations) of a socket**

1. **Connect** to a remote machine.
2. **Send** data.
3. **Receive** data.
4. **Close** the connection.
5. (Server sockets also) **Bind** to a port, **Listen** for connections, **Accept** connections.

**Configuration options of a TCP client socket**

| Option | Method | Purpose |
|---|---|---|
| **TCP_NODELAY** | `setTcpNoDelay(true)` | disable Nagle's algorithm: send small packets immediately (games, terminals) |
| **SO_LINGER** | `setSoLinger(true, seconds)` | how long `close()` waits to send remaining data |
| **SO_TIMEOUT** | `setSoTimeout(ms)` | max wait for `read()`; then `SocketTimeoutException` |
| **SO_RCVBUF / SO_SNDBUF** | `setReceiveBufferSize` / `setSendBufferSize` | buffer sizes for large transfers |
| **SO_KEEPALIVE** | `setKeepAlive(true)` | probe idle connections to detect a dead peer |
| **OOBINLINE** | `setOOBInline(true)` | receive urgent data in the normal stream |
| **SO_REUSEADDR** | `setReuseAddress(true)` | reuse a port in TIME_WAIT |
| **IP_TOS** | `setTrafficClass(int)` | request low delay / high throughput / reliability |

```java
import java.net.InetSocketAddress;
import java.net.Socket;

public class ClientOptions {
    public static void main(String[] args) throws Exception {
        try (Socket s = new Socket()) {
            s.setTcpNoDelay(true);
            s.setSoTimeout(10000);
            s.setKeepAlive(true);
            s.setSoLinger(true, 5);
            s.connect(new InetSocketAddress("example.com", 80), 3000);
            System.out.println("NoDelay=" + s.getTcpNoDelay() + " Timeout=" + s.getSoTimeout());
        }
    }
}
```

> **Line by line:**
> - `new Socket()` — unconnected, so options can be set first.
> - `setTcpNoDelay(true)` — send small writes at once.
> - `setSoTimeout(10000)` — reads wait at most 10 s.
> - `setKeepAlive(true)` — detect a dead connection.
> - `setSoLinger(true, 5)` — `close()` waits up to 5 s to deliver unsent data.
> - `connect(new InetSocketAddress("example.com", 80), 3000)` — connect with a 3 s connect timeout.
> - `getTcpNoDelay()` / `getSoTimeout()` — read options back.

> **Exam takeaways:**
> - Socket functions: connect, send, receive, close (+ bind, listen, accept for servers).
> - Options: TCP_NODELAY, SO_LINGER, SO_TIMEOUT, SO_RCVBUF/SNDBUF, SO_KEEPALIVE, OOBINLINE, SO_REUSEADDR, IP_TOS.

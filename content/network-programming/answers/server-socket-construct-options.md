---
title: Constructing and connecting server sockets; server socket options
questions: b2017-C9
---
> **Definition:** a **`ServerSocket`** is the server-side socket that binds to a port, listens for connection requests and accepts them, returning a `Socket` for each client.

**Procedure for constructing and connecting**

1. **Construct (and bind):** `new ServerSocket(port)` binds to the port and starts listening. Or construct **unbound** with `new ServerSocket()`, set options, then `bind(new InetSocketAddress(port), backlog)`.
2. **Accept:** `Socket client = server.accept()` blocks until a client connects.
3. **Communicate:** use `client.getInputStream()` / `getOutputStream()`.
4. **Close** the client socket; loop to `accept()` again.
5. **Close** the `ServerSocket` when the server shuts down.

| Constructor | Meaning |
|---|---|
| `ServerSocket(int port)` | bind to port on all interfaces (backlog 50) |
| `ServerSocket(int port, int backlog)` | also set the queue length for pending connections |
| `ServerSocket(int port, int backlog, InetAddress bindAddr)` | bind to one specific local interface |
| `ServerSocket()` | create unbound; call `bind()` later |

Errors: `BindException` (port in use or privileged), `IOException`.

**Server socket options**

| Option | Method | Purpose |
|---|---|---|
| **SO_TIMEOUT** | `setSoTimeout(ms)` | `accept()` waits at most this long, then `SocketTimeoutException` (0 = forever) |
| **SO_REUSEADDR** | `setReuseAddress(true)` | allow binding while the old port is in TIME_WAIT — set before `bind()` |
| **SO_RCVBUF** | `setReceiveBufferSize(n)` | default receive buffer for accepted sockets — set before `bind()` |
| **Performance preferences** | `setPerformancePreferences(connTime, latency, bandwidth)` | relative importance of connection time, latency and bandwidth |

```java
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.SocketTimeoutException;

public class ServerOptionsDemo {
    public static void main(String[] args) throws Exception {
        ServerSocket server = new ServerSocket();
        server.setReuseAddress(true);
        server.setReceiveBufferSize(64 * 1024);
        server.setPerformancePreferences(1, 2, 0);
        server.bind(new InetSocketAddress(6000), 100);
        server.setSoTimeout(15000);
        System.out.println("Listening on " + server.getLocalPort());
        try (Socket client = server.accept()) {
            System.out.println("Client: " + client.getRemoteSocketAddress());
        } catch (SocketTimeoutException e) {
            System.out.println("No client in 15 s");
        } finally {
            server.close();
        }
    }
}
```

> **Line by line:**
> - `new ServerSocket()` — unbound, so pre-bind options can be set.
> - `setReuseAddress(true)` — SO_REUSEADDR: restart quickly on the same port.
> - `setReceiveBufferSize(64 * 1024)` — SO_RCVBUF for accepted sockets.
> - `setPerformancePreferences(1, 2, 0)` — latency matters most, then connection time, bandwidth least.
> - `bind(new InetSocketAddress(6000), 100)` — bind to port 6000 with a backlog of 100 waiting clients.
> - `setSoTimeout(15000)` — SO_TIMEOUT: `accept()` gives up after 15 s.
> - `server.accept()` — wait for a client; print its address, or catch the timeout.
> - `server.close()` — free the port.

> **Exam takeaways:**
> - Construct/bind → accept → streams → close; or unbound + options + `bind()`.
> - Options: SO_TIMEOUT, SO_REUSEADDR, SO_RCVBUF, performance preferences.

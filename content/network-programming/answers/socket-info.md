---
title: Program to display socket information
questions: b2017-B5
---
> **Definition:** **socket information** is the pair of endpoints of a connection — the remote address and port, and the local address and port the operating system chose — available from `Socket` getter methods.

```java
import java.net.Socket;

public class SocketInfo {
    public static void main(String[] args) throws Exception {
        String host = args.length > 0 ? args[0] : "www.google.com";
        try (Socket s = new Socket(host, 80)) {
            System.out.println("Remote address: " + s.getInetAddress());
            System.out.println("Remote port   : " + s.getPort());
            System.out.println("Local address : " + s.getLocalAddress());
            System.out.println("Local port    : " + s.getLocalPort());
            System.out.println("Connected     : " + (s.isConnected() && !s.isClosed()));
            System.out.println("Summary       : " + s);
        }
    }
}
```

> **Line by line:**
> - `args.length > 0 ? args[0] : "www.google.com"` — host from the command line, or a default.
> - `new Socket(host, 80)` — connect so the socket has real endpoints.
> - `getInetAddress()` — the remote machine's address (`www.google.com/142.250.x.x`).
> - `getPort()` — the remote port, 80.
> - `getLocalAddress()` — our IP used for this connection (e.g. `/192.168.1.5`).
> - `getLocalPort()` — the temporary port the OS chose for our end (e.g. 52344).
> - `isConnected() && !isClosed()` — true while the connection is open.
> - `s` (`toString()`) — `Socket[addr=..., port=80, localport=52344]`.

> **Exam takeaways:**
> - Four getters: `getInetAddress`, `getPort`, `getLocalAddress`, `getLocalPort`.

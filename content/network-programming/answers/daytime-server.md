---
title: Server-side program for a daytime service
questions: b2017-B6
---
> **Definition:** the **daytime service** is a simple TCP service on port **13** that sends the current date and time as a single line of text to any client that connects, then closes the connection.

```java
import java.io.OutputStreamWriter;
import java.io.Writer;
import java.net.ServerSocket;
import java.net.Socket;
import java.util.Date;

public class DaytimeServer {
    public static void main(String[] args) throws Exception {
        int port = 1313;
        try (ServerSocket server = new ServerSocket(port)) {
            System.out.println("Daytime server running on port " + port);
            while (true) {
                try (Socket client = server.accept()) {
                    Writer out = new OutputStreamWriter(client.getOutputStream(), "US-ASCII");
                    out.write(new Date().toString() + "\r\n");
                    out.flush();
                } catch (Exception e) {
                    System.err.println("Error: " + e.getMessage());
                }
            }
        }
    }
}
```

> **Line by line:**
> - `int port = 1313` — the standard port is 13, but ports below 1024 need admin rights, so 1313 is used for testing.
> - `new ServerSocket(port)` — bind and listen.
> - `while (true)` — keep serving clients.
> - `server.accept()` — wait for a client; inside `try (...)` so its socket closes after the reply.
> - `new OutputStreamWriter(client.getOutputStream(), "US-ASCII")` — text writer to the client.
> - `out.write(new Date().toString() + "\r\n")` — send the date and time as one line.
> - `out.flush()` — push it out before closing.
> - `catch` — one bad client doesn't stop the server.

Test with `telnet localhost 1313`.

> **Exam takeaways:**
> - Daytime = port 13, one line, then close.
> - ServerSocket → accept loop → write date → flush → close.

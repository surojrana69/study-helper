---
title: Multithreaded TCP daytime server and client
questions: b2018-C19
---
> **Definition:** the **daytime service** (RFC 867, TCP port **13**) sends the current date and time as one line of text to any client that connects. A **multithreaded** daytime server serves each client in its own thread.

```java
import java.io.PrintWriter;
import java.net.ServerSocket;
import java.net.Socket;
import java.util.Date;

public class DaytimeServerMT {
    public static void main(String[] args) throws Exception {
        try (ServerSocket server = new ServerSocket(1313)) {
            System.out.println("Daytime server on 1313");
            while (true) {
                Socket client = server.accept();
                new Thread(() -> {
                    try (client; PrintWriter out = new PrintWriter(client.getOutputStream(), true)) {
                        out.println(new Date());
                        System.out.println("Served " + client.getInetAddress());
                    } catch (Exception e) {
                        System.err.println(e);
                    }
                }).start();
            }
        }
    }
}
```

```java
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.Socket;

public class DaytimeClient {
    public static void main(String[] args) throws Exception {
        try (Socket s = new Socket("localhost", 1313);
             BufferedReader in = new BufferedReader(new InputStreamReader(s.getInputStream()))) {
            System.out.println("Server time: " + in.readLine());
        }
    }
}
```

> **Line by line:**
> - `new ServerSocket(1313)` — listen (port 13 needs admin rights, so 1313 is used for testing).
> - `server.accept()` — wait for a client.
> - `new Thread(() -> { ... }).start()` — each client gets its own thread; the main loop returns to `accept()` at once.
> - `try (client; PrintWriter out = ...)` — auto-flushing writer; socket closed when done.
> - `out.println(new Date())` — the daytime protocol: send the current date/time line.
> - Client: `new Socket("localhost", 1313)` → `in.readLine()` → print the time.

> **Exam takeaways:**
> - Daytime = port 13, one line of date/time.
> - Multithreaded pattern: accept loop + new thread per client.

---
title: Multithreaded TCP echo server and its advantages
questions: 2025-C10
---
> **Definition:** an **echo server** sends back whatever a client sends. A **threaded (multithreaded) TCP echo server** serves each connected client in its own thread so many clients can be echoed at the same time.

**How it is created**

1. Create `ServerSocket(port)` — bind and listen.
2. Loop forever: `Socket client = server.accept()` — wait for a client.
3. Start a new thread (or hand to a thread pool) for that client.
4. In the thread: wrap the socket's streams, `readLine()` each message, `println()` it back, until the client disconnects; then close the socket.
5. The main thread immediately returns to `accept()`.

```java
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.PrintWriter;
import java.net.ServerSocket;
import java.net.Socket;

public class ThreadedEchoServer {
    public static void main(String[] args) throws Exception {
        try (ServerSocket server = new ServerSocket(7007)) {
            System.out.println("Echo server on 7007");
            while (true) {
                Socket client = server.accept();
                new Thread(new EchoHandler(client)).start();
            }
        }
    }
}

class EchoHandler implements Runnable {
    private final Socket client;
    EchoHandler(Socket client) { this.client = client; }

    public void run() {
        try (client;
             BufferedReader in = new BufferedReader(new InputStreamReader(client.getInputStream()));
             PrintWriter out = new PrintWriter(client.getOutputStream(), true)) {
            String line;
            while ((line = in.readLine()) != null) {
                out.println("Echo: " + line);
            }
        } catch (Exception e) {
            System.err.println("Client error: " + e.getMessage());
        }
    }
}
```

> **Line by line:**
> - `new ServerSocket(7007)` — listen on 7007 (standard echo port is 7, which needs admin rights).
> - `server.accept()` — blocks until a client connects and returns its `Socket`.
> - `new Thread(new EchoHandler(client)).start()` — **the multithreading step**: each client runs in its own thread.
> - `class EchoHandler implements Runnable` — the work one thread does; the socket is passed in the constructor.
> - `try (client; ...)` — closes the socket and streams when the client leaves.
> - `PrintWriter(..., true)` — auto-flush so each echo is sent immediately.
> - `while ((line = in.readLine()) != null)` + `out.println("Echo: " + line)` — read a line, send it back; `null` = client disconnected.

**Advantages of the threaded server**

1. One slow client does not block the others.
2. Many clients are served at the same time (uses multi-core CPUs).
3. The server keeps accepting new connections while serving old ones.
4. Per-client code stays simple; a thread pool (`Executors.newFixedThreadPool`) can cap resource use.

> **Exam takeaways:**
> - `ServerSocket` → `accept()` loop → new thread per client → read/echo/close.
> - Advantages: no blocking, concurrency, continuous accepting, simple code.

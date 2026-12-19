---
title: Multithreaded TCP prime/composite server and client
questions: set-a/a6, b2019-C10
---
> **Definition:** a **multithreaded TCP server** accepts each client connection with `ServerSocket.accept()` and serves it in a separate thread, so many clients are handled at the same time.

**Plan:** server listens on port 5000 → `accept()` in a loop → each client gets a new thread → thread reads a number, checks it, replies "prime" or "composite". Client connects, sends a number, prints the reply.

> **Example:** forty students in a lab run the client at once; with threads each gets an answer immediately instead of waiting in a queue.

```java
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.PrintWriter;
import java.net.ServerSocket;
import java.net.Socket;

public class PrimeServer {
    public static void main(String[] args) throws IOException {
        try (ServerSocket server = new ServerSocket(5000)) {
            System.out.println("Prime server listening on 5000");
            while (true) {
                Socket client = server.accept();
                new Thread(() -> handle(client)).start();
            }
        }
    }

    static void handle(Socket s) {
        try (s;
             BufferedReader in = new BufferedReader(new InputStreamReader(s.getInputStream()));
             PrintWriter out = new PrintWriter(s.getOutputStream(), true)) {
            int n = Integer.parseInt(in.readLine().trim());
            String reply;
            if (n < 2) reply = n + " is neither prime nor composite";
            else reply = n + (isPrime(n) ? " is prime" : " is composite");
            out.println(reply);
        } catch (Exception e) {
            System.err.println("Client error: " + e);
        }
    }

    static boolean isPrime(int n) {
        for (int i = 2; (long) i * i <= n; i++) {
            if (n % i == 0) return false;
        }
        return true;
    }
}
```

> **Line by line (server):**
> - `new ServerSocket(5000)` — bind and listen on port 5000.
> - `while (true)` + `server.accept()` — wait for each client; `accept()` returns a `Socket` for that client.
> - `new Thread(() -> handle(client)).start()` — **multithreading**: the client is served in its own thread while the main thread goes back to `accept()`.
> - `try (s; ...)` — closes the client socket and streams when the thread finishes.
> - `in.readLine().trim()` + `Integer.parseInt(...)` — read the number the client sent and convert it from text.
> - `if (n < 2)` — 0 and 1 are neither prime nor composite.
> - `isPrime(n)` — tries divisors from 2 up to √n (`i * i <= n`); any exact division (`n % i == 0`) means composite.
> - `out.println(reply)` — `PrintWriter(..., true)` auto-flushes, so the reply is sent immediately.

```java
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.PrintWriter;
import java.net.Socket;
import java.util.Scanner;

public class PrimeClient {
    public static void main(String[] args) throws IOException {
        try (Socket s = new Socket("localhost", 5000);
             PrintWriter out = new PrintWriter(s.getOutputStream(), true);
             BufferedReader in = new BufferedReader(new InputStreamReader(s.getInputStream()))) {
            System.out.print("Enter a number: ");
            int n = new Scanner(System.in).nextInt();
            out.println(n);
            System.out.println("Server: " + in.readLine());
        }
    }
}
```

> **Line by line (client):**
> - `new Socket("localhost", 5000)` — connect to the server (use its IP from another computer).
> - `new PrintWriter(s.getOutputStream(), true)` — auto-flushing writer to the server.
> - `new Scanner(System.in).nextInt()` — the user types a number.
> - `out.println(n)` — send it as one line.
> - `in.readLine()` — wait for and print the server's answer, e.g. `17 is prime`.

> **Exam takeaways:**
> - Server pattern: `ServerSocket` → `accept()` loop → `new Thread(...)` per client → read, process, reply.
> - Prime test up to √n; handle n < 2 separately.
> - Advantage of threads: one slow client never blocks the others.

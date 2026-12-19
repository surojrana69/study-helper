---
title: Socket vs ServerSocket, and a two-way TCP chat
questions: 2024-C10, b2017-C10
---
> **Definition:** a **`Socket`** is one endpoint of a TCP connection used to send and receive data; a **`ServerSocket`** waits on a port for connection requests and creates a `Socket` for each client it accepts.

| `Socket` | `ServerSocket` |
|---|---|
| used by the client (and by the server once per client) | used only by the server |
| connects, sends, receives, closes | binds, listens, accepts |
| starts the conversation | waits in `accept()` |
| has input and output streams | has no streams; returns Sockets |
| `new Socket("host", 5000)` | `new ServerSocket(5000)` |

**Chat (two-way communication):** the server accepts one client; both sides take turns reading a line from the other and sending a line typed on the keyboard, until someone types `bye`.

```java
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.PrintWriter;
import java.net.ServerSocket;
import java.net.Socket;

public class ChatServer {
    public static void main(String[] args) throws Exception {
        try (ServerSocket server = new ServerSocket(5000);
             Socket client = server.accept();
             BufferedReader in = new BufferedReader(new InputStreamReader(client.getInputStream()));
             PrintWriter out = new PrintWriter(client.getOutputStream(), true);
             BufferedReader keyboard = new BufferedReader(new InputStreamReader(System.in))) {
            System.out.println("Client connected");
            String msg;
            while ((msg = in.readLine()) != null && !msg.equalsIgnoreCase("bye")) {
                System.out.println("Client: " + msg);
                System.out.print("Server: ");
                out.println(keyboard.readLine());
            }
        }
    }
}
```

```java
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.PrintWriter;
import java.net.Socket;

public class ChatClient {
    public static void main(String[] args) throws Exception {
        try (Socket socket = new Socket("localhost", 5000);
             BufferedReader in = new BufferedReader(new InputStreamReader(socket.getInputStream()));
             PrintWriter out = new PrintWriter(socket.getOutputStream(), true);
             BufferedReader keyboard = new BufferedReader(new InputStreamReader(System.in))) {
            String msg;
            while (true) {
                System.out.print("Client: ");
                msg = keyboard.readLine();
                out.println(msg);
                if (msg.equalsIgnoreCase("bye")) break;
                String reply = in.readLine();
                if (reply == null) break;
                System.out.println("Server: " + reply);
            }
        }
    }
}
```

> **Line by line:**
> - `new ServerSocket(5000)` + `server.accept()` — the server listens and waits for the client; `accept()` returns the client's `Socket`.
> - `new Socket("localhost", 5000)` — the client connects (use the server's IP across computers).
> - `in` — `BufferedReader` over `getInputStream()`: lines from the other side.
> - `out` — `PrintWriter(..., true)` over `getOutputStream()`: auto-flushed lines to the other side.
> - `keyboard` — reads what the user types (`System.in`).
> - Server loop: `in.readLine()` (wait for the client) → print → `out.println(keyboard.readLine())` (type and send a reply); stops on `bye` or when the client disconnects (`null`).
> - Client loop: type → `out.println(msg)` → `in.readLine()` (wait for the reply) → print; `bye` ends it.

> **Exam takeaways:**
> - ServerSocket = bind/listen/accept; Socket = connect/send/receive/close.
> - Chat = two streams per side + keyboard input, taking turns.

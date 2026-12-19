---
title: UDP even/odd server and client
questions: b2018-C20
---
> **Definition:** in a **UDP client–server** program the client sends a datagram to the server's port and the server sends a datagram back to the client's address and port — no connection is set up.

```java
import java.net.DatagramPacket;
import java.net.DatagramSocket;

public class EvenOddServer {
    public static void main(String[] args) throws Exception {
        try (DatagramSocket socket = new DatagramSocket(9877)) {
            System.out.println("Even/odd server on 9877");
            byte[] buf = new byte[256];
            while (true) {
                DatagramPacket p = new DatagramPacket(buf, buf.length);
                socket.receive(p);
                String text = new String(p.getData(), 0, p.getLength()).trim();
                String answer;
                try {
                    long n = Long.parseLong(text);
                    answer = n + (n % 2 == 0 ? " is even" : " is odd");
                } catch (NumberFormatException e) {
                    answer = "Not a number";
                }
                byte[] out = answer.getBytes();
                socket.send(new DatagramPacket(out, out.length, p.getAddress(), p.getPort()));
            }
        }
    }
}
```

```java
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.util.Scanner;

public class EvenOddClient {
    public static void main(String[] args) throws Exception {
        System.out.print("Enter a number: ");
        String num = new Scanner(System.in).nextLine();
        try (DatagramSocket socket = new DatagramSocket()) {
            socket.setSoTimeout(5000);
            byte[] data = num.getBytes();
            socket.send(new DatagramPacket(data, data.length, InetAddress.getByName("localhost"), 9877));
            DatagramPacket reply = new DatagramPacket(new byte[256], 256);
            socket.receive(reply);
            System.out.println("Server: " + new String(reply.getData(), 0, reply.getLength()));
        }
    }
}
```

> **Line by line:**
> - `new DatagramSocket(9877)` — server port.
> - `socket.receive(p)` — wait for a number; `p` also holds the client's address and port.
> - `Long.parseLong(text)` — text → number (exception if not numeric).
> - `n % 2 == 0 ? " is even" : " is odd"` — remainder 0 when divided by 2 means even.
> - `socket.send(... p.getAddress(), p.getPort())` — reply to the client.
> - Client: read a number, `new DatagramSocket()`, `setSoTimeout(5000)`, send to port 9877, `receive` the reply and print it.

> **Exam takeaways:**
> - UDP skeleton + one decision line (`n % 2`).
> - Reply to the sender's address/port; client timeout.

---
title: UDP server and client converting a BS date to AD
questions: b2019-C11
---
> **Definition:** a **UDP client–server program** exchanges independent datagrams: the client sends a request packet to the server's port, and the server replies to the address and port the request came from.

**Plan:** client reads a BS date (`yyyy-mm-dd`) → sends it in a datagram → server subtracts 56 years, 8 months, 17 days (as the question assumes) → sends back the AD date → client prints it.

```java
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.time.LocalDate;

public class BsToAdServer {
    public static void main(String[] args) throws Exception {
        try (DatagramSocket socket = new DatagramSocket(9878)) {
            System.out.println("BS→AD server on 9878");
            byte[] buf = new byte[256];
            while (true) {
                DatagramPacket req = new DatagramPacket(buf, buf.length);
                socket.receive(req);
                String bs = new String(req.getData(), 0, req.getLength()).trim();
                String reply;
                try {
                    LocalDate ad = LocalDate.parse(bs).minusYears(56).minusMonths(8).minusDays(17);
                    reply = "BS " + bs + " = AD " + ad;
                } catch (Exception e) {
                    reply = "Invalid date. Use yyyy-mm-dd";
                }
                byte[] out = reply.getBytes();
                socket.send(new DatagramPacket(out, out.length, req.getAddress(), req.getPort()));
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

public class BsToAdClient {
    public static void main(String[] args) throws Exception {
        Scanner sc = new Scanner(System.in);
        System.out.print("Enter BS date (yyyy-mm-dd): ");
        String bs = sc.nextLine();
        try (DatagramSocket socket = new DatagramSocket()) {
            socket.setSoTimeout(5000);
            byte[] data = bs.getBytes();
            socket.send(new DatagramPacket(data, data.length, InetAddress.getByName("localhost"), 9878));
            DatagramPacket resp = new DatagramPacket(new byte[256], 256);
            socket.receive(resp);
            System.out.println(new String(resp.getData(), 0, resp.getLength()));
        }
    }
}
```

> **Line by line:**
> - `new DatagramSocket(9878)` — server binds to a known port.
> - `socket.receive(req)` — wait for a client's date; the packet also records who sent it.
> - `new String(req.getData(), 0, req.getLength()).trim()` — the BS date text, e.g. `2081-08-14`.
> - `LocalDate.parse(bs)` — read it as year-month-day.
> - `.minusYears(56).minusMonths(8).minusDays(17)` — apply the difference the question gives → AD date `2024-11-27`.
> - `catch (Exception e)` — wrong format → error message instead of a crash.
> - `socket.send(new DatagramPacket(out, ..., req.getAddress(), req.getPort()))` — reply to the client.
> - Client: `new DatagramSocket()` (any port), `setSoTimeout(5000)` (in case the reply is lost), send to `localhost:9878`, `receive` and print.

> **Common mistake:** `LocalDate` rejects day 32, which exists in some BS months. State that the program follows the question's fixed-difference assumption.

> **Exam takeaways:**
> - Same UDP skeleton as every UDP question; only the conversion line changes.
> - Server replies to `getAddress()` / `getPort()`; client uses a timeout.

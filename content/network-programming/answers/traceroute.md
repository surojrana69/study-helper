---
title: Traceroute — principle and a Java program
questions: 2025-C11
---
> **Definition:** **traceroute** (`tracert` on Windows) is a network tool that shows the path packets take to a destination by listing every router (hop) on the way and the time each took to reply.

**Working principle (TTL)**

1. Every IP packet has a **TTL** (Time To Live). Each router subtracts 1; when TTL reaches 0 the router drops the packet and sends back an **ICMP "Time Exceeded"** message containing its own address.
2. Traceroute sends a packet with TTL = 1 → the first router replies → hop 1 is known.
3. It repeats with TTL = 2, 3, … each time learning the next router.
4. When the packet finally reaches the destination, the destination replies (ICMP Echo Reply, or "Port Unreachable" for UDP probes), and the trace ends.
5. Usually three probes per hop are sent and their round-trip times printed; `*` means no reply.

> **Example:** `tracert tu.edu.np` from a home in Kathmandu shows your Wi-Fi router, the ISP's routers, then the TU server — useful to see where a slow connection is delayed.

**Java note:** Java has no access to raw sockets or ICMP, so it cannot build these packets itself (a weakness of Java for network tools). A Java program can (a) run the operating system's tool and read its output, or (b) test reachability with a limited TTL using `InetAddress.isReachable(netIf, ttl, timeout)`.

```java
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.InetAddress;

public class TraceRoute {
    public static void main(String[] args) throws Exception {
        String host = args.length > 0 ? args[0] : "tu.edu.np";
        boolean windows = System.getProperty("os.name").toLowerCase().contains("win");
        ProcessBuilder pb = windows ? new ProcessBuilder("tracert", "-d", host)
                                    : new ProcessBuilder("traceroute", "-n", host);
        pb.redirectErrorStream(true);
        Process p = pb.start();
        try (BufferedReader in = new BufferedReader(new InputStreamReader(p.getInputStream()))) {
            String line;
            while ((line = in.readLine()) != null) System.out.println(line);
        }
        p.waitFor();

        InetAddress target = InetAddress.getByName(host);
        for (int ttl = 1; ttl <= 30; ttl++) {
            if (target.isReachable(null, ttl, 2000)) {
                System.out.println(host + " reached within " + ttl + " hops");
                break;
            }
        }
    }
}
```

> **Line by line:**
> - `String host = ...` — destination from the command line, default `tu.edu.np`.
> - `System.getProperty("os.name")` — Windows uses `tracert`, Linux/Mac use `traceroute`.
> - `new ProcessBuilder("tracert", "-d", host)` — run the OS tool; `-d`/`-n` skip slow reverse DNS lookups.
> - `redirectErrorStream(true)` + `pb.start()` — start it and merge its error output with normal output.
> - The `BufferedReader` loop — print each hop line the tool produces.
> - `p.waitFor()` — wait for the tool to finish.
> - `target.isReachable(null, ttl, 2000)` — pure-Java check: tries to reach the host with a maximum TTL; the first TTL that succeeds is the hop count (it cannot name the routers in between).

> **Exam takeaways:**
> - Principle: increasing TTL → each router returns ICMP Time Exceeded → path revealed hop by hop.
> - Java can't send ICMP itself: run `tracert`/`traceroute` or use `isReachable(netIf, ttl, timeout)`.

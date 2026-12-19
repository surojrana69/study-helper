---
title: Program to list all network interfaces
questions: 2024-C11b
---
> **Definition:** a **network interface** is a connection point between a computer and a network (Wi-Fi card, Ethernet card, loopback). `NetworkInterface.getNetworkInterfaces()` returns all of them.

```java
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.util.Collections;

public class ListInterfaces {
    public static void main(String[] args) throws Exception {
        for (NetworkInterface ni : Collections.list(NetworkInterface.getNetworkInterfaces())) {
            System.out.println("Name: " + ni.getName() + " (" + ni.getDisplayName() + ")");
            System.out.println("  Up: " + ni.isUp() + "  Loopback: " + ni.isLoopback());
            for (InetAddress a : Collections.list(ni.getInetAddresses())) {
                System.out.println("  Address: " + a.getHostAddress());
            }
        }
    }
}
```

> **Line by line:**
> - `NetworkInterface.getNetworkInterfaces()` — factory method returning every interface as an `Enumeration`.
> - `Collections.list(...)` — turns the `Enumeration` into a `List` so a for-each loop works.
> - `ni.getName()` / `getDisplayName()` — e.g. `wlan0` and "Intel Wi-Fi 6 AX201".
> - `ni.isUp()` / `isLoopback()` — is the card active? is it the 127.0.0.1 loopback?
> - `ni.getInetAddresses()` — each card can have several IPs (IPv4 and IPv6); the inner loop prints them.

**Sample output:** `Name: lo (Software Loopback Interface 1)`, `Address: 127.0.0.1`; `Name: wlan0 (...)`, `Address: 192.168.1.5`.

> **Exam takeaways:**
> - One call: `NetworkInterface.getNetworkInterfaces()`.
> - Loop interfaces, then loop each one's addresses.

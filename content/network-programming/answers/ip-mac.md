---
title: InetAddress, IP and MAC address, IPv4 or IPv6
questions: b2019-B3, b2018-B13
---
> **Definition:** **`InetAddress`** is the Java class that represents an IP address (and host name). It is used to look up host names (DNS), get the local machine's address and test addresses. A **MAC address** is the permanent hardware address of a network card, read with `NetworkInterface.getHardwareAddress()`.

**Uses of `InetAddress`:** DNS lookup (`getByName`), reverse lookup (`getHostName`), local address (`getLocalHost`), address tests (`isLoopbackAddress`, `isSiteLocalAddress`, `isMulticastAddress`), reachability (`isReachable`). Subclasses: `Inet4Address` (4 bytes) and `Inet6Address` (16 bytes).

```java
import java.net.Inet4Address;
import java.net.Inet6Address;
import java.net.InetAddress;
import java.net.NetworkInterface;

public class IpMacInfo {
    public static void main(String[] args) throws Exception {
        InetAddress ip = InetAddress.getLocalHost();
        System.out.println("Host name : " + ip.getHostName());
        System.out.println("IP address: " + ip.getHostAddress());

        if (ip instanceof Inet4Address) System.out.println("Version   : IPv4");
        else if (ip instanceof Inet6Address) System.out.println("Version   : IPv6");

        NetworkInterface ni = NetworkInterface.getByInetAddress(ip);
        byte[] mac = (ni == null) ? null : ni.getHardwareAddress();
        if (mac == null) {
            System.out.println("MAC       : not available");
        } else {
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < mac.length; i++) {
                sb.append(String.format("%02X%s", mac[i], i < mac.length - 1 ? "-" : ""));
            }
            System.out.println("MAC       : " + sb);
        }
    }
}
```

> **Line by line:**
> - `InetAddress.getLocalHost()` — the computer's own address object.
> - `getHostName()` / `getHostAddress()` — computer name and IP text (e.g. `192.168.1.5`).
> - `ip instanceof Inet4Address` / `Inet6Address` — the real object is one of these subclasses: IPv4 or IPv6.
> - `NetworkInterface.getByInetAddress(ip)` — the network card that owns this IP (may be null).
> - `ni.getHardwareAddress()` — the MAC as 6 bytes, or null (loopback / hidden), so we check.
> - `String.format("%02X%s", mac[i], ...)` — each byte as two upper-case hex digits, with `-` between them: `A4-5E-60-12-34-56`.

> **Exam takeaways:**
> - IP via `InetAddress.getLocalHost()`; MAC via `NetworkInterface.getHardwareAddress()`.
> - IPv4 vs IPv6 via `instanceof Inet4Address` (or `getAddress().length == 4`).

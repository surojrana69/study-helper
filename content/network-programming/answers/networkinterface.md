---
title: NetworkInterface — purpose, factory and getter methods
questions: 2025-B3, b2017-B3
---
> **Definition:** **`java.net.NetworkInterface`** represents a network interface on the local machine — a physical or virtual network connection such as Wi-Fi, Ethernet, loopback or a VPN — together with its name, IP addresses and hardware (MAC) address.

**Purpose / use:** find which network cards a computer has, which IPs each card owns, read the MAC address, check whether a card is up, and choose a card to send from (for example in multicast).

**Factory methods** (no public constructor):

| Method | Returns |
|---|---|
| `getNetworkInterfaces()` | all interfaces (an `Enumeration`) |
| `getByName(String name)` | the interface named e.g. `"eth0"` |
| `getByInetAddress(InetAddress a)` | the interface that owns this IP |
| `getByIndex(int i)` | the interface with this index |

**Getter methods / features:** `getName()`, `getDisplayName()`, `getInetAddresses()`, `getHardwareAddress()` (MAC), `isUp()`, `isLoopback()`, `isVirtual()`, `getMTU()`, `getIndex()`.

> **Example:** a laptop shows `lo` (127.0.0.1), `wlan0` (192.168.1.5, MAC A4-5E-60-…) and `eth0` (down when the cable is unplugged).

```java
import java.net.InetAddress;
import java.net.NetworkInterface;

public class InterfaceInfo {
    public static void main(String[] args) throws Exception {
        NetworkInterface lo = NetworkInterface.getByInetAddress(InetAddress.getLoopbackAddress());
        System.out.println("Loopback card: " + lo.getName() + " (" + lo.getDisplayName() + ")");
        System.out.println("Up? " + lo.isUp() + ", MTU " + lo.getMTU());

        NetworkInterface eth = NetworkInterface.getByName("eth0");
        System.out.println(eth == null ? "No eth0 on this machine" : "eth0 addresses: " + eth.getInetAddresses().hasMoreElements());
    }
}
```

> **Line by line:**
> - `NetworkInterface.getByInetAddress(InetAddress.getLoopbackAddress())` — factory method: the card that owns 127.0.0.1.
> - `getName()` / `getDisplayName()` — short name (`lo`) and readable name.
> - `isUp()` / `getMTU()` — getters: is it active, and the largest packet size it can carry.
> - `NetworkInterface.getByName("eth0")` — factory method by name; returns `null` if there is no such card, so we check before using it.

> **Exam takeaways:**
> - NetworkInterface = a local network card; no constructor.
> - Factory: `getNetworkInterfaces`, `getByName`, `getByInetAddress`, `getByIndex`.
> - Getters: name, display name, addresses, **MAC (`getHardwareAddress`)**, isUp, isLoopback, MTU.

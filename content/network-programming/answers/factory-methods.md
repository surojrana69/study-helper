---
title: Factory methods of InetAddress
questions: set-a/a1
---
> **Definition:** a **factory method** is a static method that creates and returns an object, used instead of a public constructor.

**Why `InetAddress` uses them:** it has no public constructor. Factory methods can (1) return a **cached** address instead of asking DNS again, (2) return the right **subclass** (`Inet4Address` or `Inet6Address`), and (3) do the slow **DNS lookup before** the object is created.

| Factory method | Returns |
|---|---|
| `getByName(String host)` | one address for a host name |
| `getAllByName(String host)` | all addresses of a host (array) |
| `getLocalHost()` | this computer's address |
| `getByAddress(byte[] addr)` | an address built from raw bytes, no lookup |

> **Think of it like this:** a shop counter — you don't build the product with `new`, you ask the counter and get a ready one.

```java
import java.net.InetAddress;

public class FactoryDemo {
    public static void main(String[] args) throws Exception {
        InetAddress a = InetAddress.getByName("www.tu.edu.np");
        InetAddress me = InetAddress.getLocalHost();
        InetAddress loop = InetAddress.getByAddress(new byte[] {127, 0, 0, 1});
        System.out.println("TU: " + a.getHostAddress());
        System.out.println("Me: " + me);
        System.out.println("Loopback: " + loop);
        for (InetAddress x : InetAddress.getAllByName("google.com")) {
            System.out.println("Google: " + x.getHostAddress());
        }
    }
}
```

> **Line by line:**
> - `InetAddress.getByName("www.tu.edu.np")` — factory method 1: DNS lookup for one IP of the host.
> - `InetAddress.getLocalHost()` — factory method 2: this machine's name and IP.
> - `InetAddress.getByAddress(new byte[] {127, 0, 0, 1})` — factory method 3: builds an address from four bytes without any lookup.
> - `a.getHostAddress()` — prints the IP as text, e.g. `202.70.x.x`.
> - `InetAddress.getAllByName("google.com")` — factory method 4: every address of the host; the loop prints each.

> **Exam takeaways:**
> - No `new InetAddress()` — always a factory method.
> - Advantages: caching, correct subclass, lookup before creation.
> - Name the four: `getByName`, `getAllByName`, `getLocalHost`, `getByAddress`.

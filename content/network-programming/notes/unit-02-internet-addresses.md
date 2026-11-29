---
title: Internet Addresses
unit: 2
summary: How Java represents IP addresses with InetAddress, the difference between IPv4 and IPv6, and listing your network cards with NetworkInterface.
---

# Unit 2 — Internet Addresses

## What is this chapter about?

Before two computers can talk, one has to find the other. This chapter shows how Java turns a name like `tu.edu.np` into an IP address, how to tell IPv4 from IPv6, and how to list the network cards (Wi-Fi, Ethernet) on your own machine.

## Core concepts

### IP addresses and host names

- An **IP address** is a number that identifies a machine on a network, like a phone number.
- A **host name** is the human-friendly name, like `www.tu.edu.np`.
- **DNS** (Domain Name System) is the internet's phone book: you give it a name, it gives you the number.

```
 "www.tu.edu.np"  ──► DNS lookup ──►  202.70.91.xxx
   (host name)                         (IP address)
```

### The `InetAddress` class

`java.net.InetAddress` holds one IP address (and the host name if known).

It has **no public constructor** — you can't write `new InetAddress()`. Instead you call **factory methods**.

> **Think of it like this:** a factory method is a counter at a shop. You don't build the product yourself; you ask the counter and it hands you a ready one — maybe one from the shelf (cached) or a special version (subclass).

| Factory method | What you get |
|---|---|
| `InetAddress.getByName("tu.edu.np")` | one address for that name (does a DNS lookup) |
| `InetAddress.getAllByName("google.com")` | an array of every address the name has |
| `InetAddress.getLocalHost()` | this computer's own address |
| `InetAddress.getLoopbackAddress()` | `127.0.0.1` — the machine talking to itself |
| `InetAddress.getByAddress(new byte[]{...})` | builds from raw bytes, no lookup |

**Why use factory methods?** They can (1) reuse a cached result instead of asking DNS again, (2) return the right subclass — `Inet4Address` or `Inet6Address`, and (3) do the slow lookup before the object exists.

**Getter methods:**

| Method | Returns |
|---|---|
| `getHostName()` | the name, e.g. `www.tu.edu.np` |
| `getCanonicalHostName()` | the full "official" name (does a reverse lookup) |
| `getHostAddress()` | the address as text, e.g. `"192.168.1.5"` |
| `getAddress()` | the address as raw bytes (`byte[]`) |

**Address-type tests** (all return `true` or `false`):

| Method | True for | Real-world meaning |
|---|---|---|
| `isLoopbackAddress()` | `127.x.x.x`, `::1` | talking to yourself |
| `isSiteLocalAddress()` | `10.x`, `172.16–31.x`, `192.168.x` | private home/office network |
| `isLinkLocalAddress()` | `169.254.x.x` | auto-picked when no router answered |
| `isMulticastAddress()` | `224.0.0.0`–`239.255.255.255` | a group address (unit 11) |
| `isAnyLocalAddress()` | `0.0.0.0` | "any address on this machine" |

**Testing reachability:** `isReachable(timeoutMs)` tries to ping the host and returns `true` if it answers in time. Firewalls often block this, so `false` doesn't always mean the machine is off.

**Object methods:** two `InetAddress` objects are `equals()` if their IP addresses match, even if the names differ. `toString()` prints `name/address`.

### IPv4 vs IPv6 — `Inet4Address` and `Inet6Address`

| | IPv4 (`Inet4Address`) | IPv6 (`Inet6Address`) |
|---|---|---|
| Size | 32 bits = 4 bytes | 128 bits = 16 bytes |
| Looks like | `192.168.1.5` | `2001:db8::1` |
| How many | about 4.3 billion | practically unlimited |
| Loopback | `127.0.0.1` | `::1` |

> **Think of it like this:** IPv4 is a 4-digit house-number system that ran out of numbers. IPv6 is a 16-digit system — every grain of sand could have one.

To check which one you have: `addr instanceof Inet4Address`, or `addr.getAddress().length == 4`.

### The `NetworkInterface` class

A **network interface** is a network card or connection on your own machine — Wi-Fi (`wlan0`), Ethernet (`eth0`), the loopback (`lo`), or a VPN.

**Factory methods:**

| Method | Finds |
|---|---|
| `NetworkInterface.getNetworkInterfaces()` | every interface on the machine |
| `NetworkInterface.getByName("eth0")` | one interface by its name |
| `NetworkInterface.getByInetAddress(addr)` | the interface that owns this IP |
| `NetworkInterface.getByIndex(n)` | one by its index number |

**Getter methods:** `getName()`, `getDisplayName()`, `getInetAddresses()`, `getHardwareAddress()` (the **MAC address** — a card's permanent serial number), `isUp()`, `isLoopback()`, `getMTU()` (largest packet size).

### Two useful programs from the book

- **SpamCheck** — to check if `1.2.3.4` is a known spammer, reverse it and look up `4.3.2.1.sbl.spamhaus.org`. If DNS finds it, the IP is blacklisted.
- **Web log processor** — server logs store visitors as IP numbers. The program reads each line and swaps the IP for a host name with `getByName(ip).getHostName()`. Because each lookup is slow, it uses a thread pool to do many at once.

## Java code examples

### Example 1 — look up a host

```java
import java.net.InetAddress;

public class Lookup {
    public static void main(String[] args) throws Exception {
        // Ask DNS for the address of a host name
        InetAddress a = InetAddress.getByName("www.google.com");

        System.out.println("Name:    " + a.getHostName());      // the name we asked for
        System.out.println("Address: " + a.getHostAddress());   // the IP as text

        // Some sites have several addresses — list all of them
        InetAddress[] all = InetAddress.getAllByName("www.google.com");
        for (InetAddress each : all) {
            System.out.println("  " + each.getHostAddress());
        }

        // Is it answering? Wait up to 3 seconds
        System.out.println("Reachable: " + a.isReachable(3000));
    }
}
```

### Example 2 — show IP and MAC, and say IPv4 or IPv6

Asked in two past papers.

```java
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;

public class IpAndMac {
    public static void main(String[] args) throws Exception {
        // This computer's IP address
        InetAddress ip = InetAddress.getLocalHost();
        System.out.println("IP address: " + ip.getHostAddress());

        // Inet4Address is the IPv4 subclass; anything else is IPv6
        if (ip instanceof Inet4Address) {
            System.out.println("Type: IPv4");
        } else {
            System.out.println("Type: IPv6");
        }

        // Find the network card that owns this IP
        NetworkInterface card = NetworkInterface.getByInetAddress(ip);

        // The MAC address comes back as raw bytes (null if not available)
        byte[] mac = (card == null) ? null : card.getHardwareAddress();
        if (mac == null) {
            System.out.println("MAC address: not available");
            return;
        }

        // Turn each byte into two hex digits: AA-BB-CC-DD-EE-FF
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < mac.length; i++) {
            sb.append(String.format("%02X", mac[i]));   // %02X = 2-digit uppercase hex
            if (i < mac.length - 1) sb.append("-");      // dash between pairs
        }
        System.out.println("MAC address: " + sb);
    }
}
```

### Example 3 — list every network interface

```java
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.util.Collections;

public class ListInterfaces {
    public static void main(String[] args) throws Exception {
        // getNetworkInterfaces() returns an Enumeration; Collections.list makes it loop-friendly
        for (NetworkInterface ni : Collections.list(NetworkInterface.getNetworkInterfaces())) {
            System.out.println(ni.getName() + "  (" + ni.getDisplayName() + ")");
            System.out.println("   up: " + ni.isUp() + ", loopback: " + ni.isLoopback());

            // Each card can have several addresses (IPv4 and IPv6)
            for (InetAddress addr : Collections.list(ni.getInetAddresses())) {
                System.out.println("   address: " + addr.getHostAddress());
            }
        }
    }
}
```

## Exam corner

### Most-asked questions from this unit

- **2025, Q3** — Purpose of `NetworkInterface`; its factory and getter methods with examples. *(2.5 + 2.5)*
- **2024, Q9** — Explain factory methods with an example *(5)*, plus download a web page (see unit 3).
- **2024, Q11b** — Write a program to list all interfaces. *(4)*
- **2019 batch, Q3** — Show IP and MAC address and check IPv4 or IPv6. *(5)*
- **2018 batch, Q13** — Use of `InetAddress`; retrieve IP and MAC. *(5)*
- **2017 batch, Q3** — Use and basic features of `NetworkInterface`. *(5)*

`NetworkInterface` has come up in three papers and the IP + MAC program in two. Practise Example 2 until you can write it from memory.

### Quick revision cheat sheet

1. `InetAddress` has **no constructor** — use `getByName`, `getAllByName`, `getLocalHost`, `getByAddress`.
2. `getHostName()` gives the name, `getHostAddress()` gives the IP text, `getAddress()` gives raw bytes.
3. **IPv4 = 4 bytes** (`Inet4Address`), **IPv6 = 16 bytes** (`Inet6Address`). Check with `instanceof`.
4. `NetworkInterface.getNetworkInterfaces()` lists cards; `getHardwareAddress()` gives the **MAC**.
5. Format the MAC with `String.format("%02X", b)` and dashes between bytes.

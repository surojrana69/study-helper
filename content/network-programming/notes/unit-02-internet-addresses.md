---
title: Internet Addresses
unit: 2
summary: How Java represents IP addresses with InetAddress, the difference between IPv4 and IPv6, and listing your network cards with NetworkInterface.
---

# Unit 2 — Internet Addresses

## What is this chapter about?

Before two computers can talk, one must find the other. This unit shows how Java turns a name like `tu.edu.np` into an IP address (`InetAddress`), how to tell IPv4 from IPv6, and how to list the network cards on your own machine (`NetworkInterface`).

## Core concepts

### IP address, host name and DNS

> **Definition:** an **IP address** is a number that uniquely identifies a device on a network; a **host name** is its human-friendly name; **DNS** (Domain Name System) translates host names into IP addresses.

- IP address ≈ phone number, host name ≈ contact name, DNS ≈ the phone's contact list.

```
 "www.tu.edu.np"  ──► DNS lookup ──►  202.70.91.xxx
   (host name)                         (IP address)
```

> **Example:** typing `ping tu.edu.np` in the command prompt first asks DNS for the IP, then sends packets to that number. Java's `InetAddress.getByName("tu.edu.np")` does the same lookup.

### The `InetAddress` class

> **Definition:** `java.net.InetAddress` is the Java class that represents an IP address (and its host name, if known). It has **no public constructor**; objects are created with static **factory methods**.

> **Definition:** a **factory method** is a static method that creates and returns an object instead of the programmer calling `new`.

> **Think of it like this:** a factory method is a shop counter. You don't build the product; you ask the counter and it hands you a ready one — maybe from the shelf (a cached result) or a special model (a subclass).

**Factory methods**

| Factory method | What you get |
|---|---|
| `InetAddress.getByName("tu.edu.np")` | one address for that name (DNS lookup) |
| `InetAddress.getAllByName("google.com")` | every address the name has (array) |
| `InetAddress.getLocalHost()` | this computer's own address |
| `InetAddress.getLoopbackAddress()` | `127.0.0.1` — the machine talking to itself |
| `InetAddress.getByAddress(new byte[]{...})` | built from raw bytes, no lookup |

**Why factory methods?** They can (1) return a **cached** result instead of asking DNS again, (2) return the right **subclass** — `Inet4Address` or `Inet6Address`, and (3) do the slow **lookup before** the object exists.

**Getter methods**

| Method | Returns |
|---|---|
| `getHostName()` | the name, e.g. `www.tu.edu.np` |
| `getCanonicalHostName()` | the full official name (reverse lookup) |
| `getHostAddress()` | the IP as text, e.g. `"192.168.1.5"` |
| `getAddress()` | the IP as raw bytes (`byte[]`) |

**Address-type tests** (return `true`/`false`)

| Method | True for | Meaning |
|---|---|---|
| `isLoopbackAddress()` | `127.x.x.x`, `::1` | talking to yourself |
| `isSiteLocalAddress()` | `10.x`, `172.16–31.x`, `192.168.x` | private home/office network |
| `isLinkLocalAddress()` | `169.254.x.x` | auto-picked when no router answered |
| `isMulticastAddress()` | `224.0.0.0`–`239.255.255.255` | a group address (unit 11) |
| `isAnyLocalAddress()` | `0.0.0.0` | any address on this machine |

- **`isReachable(timeoutMs)`** tries to ping the host. Firewalls often block it, so `false` does not always mean the machine is off.
- **`equals()`** compares IP addresses, not names. **`toString()`** prints `name/address`.

> **Example:** your college Wi-Fi gives you `192.168.10.25`. `isSiteLocalAddress()` returns `true` because 192.168.x.x is a private range that is not reachable directly from the internet.

### IPv4 vs IPv6 — `Inet4Address` and `Inet6Address`

> **Definition:** **IPv4** addresses are 32 bits (4 bytes) written as four decimal numbers; **IPv6** addresses are 128 bits (16 bytes) written as eight groups of hex digits.

| | IPv4 (`Inet4Address`) | IPv6 (`Inet6Address`) |
|---|---|---|
| Size | 32 bits = 4 bytes | 128 bits = 16 bytes |
| Looks like | `192.168.1.5` | `2001:db8::1` |
| How many | about 4.3 billion | practically unlimited |
| Loopback | `127.0.0.1` | `::1` |

> **Think of it like this:** IPv4 is a short house-number system that ran out of numbers; IPv6 is so long every grain of sand could have one.

Check which you have with `addr instanceof Inet4Address` or `addr.getAddress().length == 4`.

### The `NetworkInterface` class

> **Definition:** `java.net.NetworkInterface` represents a **network interface** — a physical or virtual network connection on the local machine (Wi-Fi, Ethernet, loopback, VPN) — with its name, IP addresses and MAC address.

**Purpose:** find which cards a machine has, which IPs each card owns, read the **MAC address**, and choose a card to send from (e.g. for multicast).

**Factory methods**

| Method | Finds |
|---|---|
| `NetworkInterface.getNetworkInterfaces()` | every interface (an `Enumeration`) |
| `NetworkInterface.getByName("eth0")` | one interface by name |
| `NetworkInterface.getByInetAddress(addr)` | the interface that owns this IP |
| `NetworkInterface.getByIndex(n)` | one interface by index |

**Getter methods:** `getName()`, `getDisplayName()`, `getInetAddresses()`, `getHardwareAddress()` (MAC — the card's permanent hardware ID), `isUp()`, `isLoopback()`, `getMTU()` (largest packet size).

> **Example:** a laptop typically shows `lo` (loopback, 127.0.0.1), `wlan0` (Wi-Fi, 192.168.1.5, MAC `A4-5E-60-…`) and maybe `eth0` (Ethernet, down when unplugged).

### Two programs from the textbook

- **SpamCheck** — to test whether `1.2.3.4` is a known spammer, reverse it and look up `4.3.2.1.sbl.spamhaus.org`; if DNS finds it, the IP is blacklisted.
- **Web log processor** — replaces each visitor IP in a server log with its host name using `getByName(ip).getHostName()`, with a thread pool because each lookup is slow.

## Java code examples

### Example 1 — look up a host

```java
import java.net.InetAddress;

public class Lookup {
    public static void main(String[] args) throws Exception {
        InetAddress a = InetAddress.getByName("www.google.com");
        System.out.println("Name:    " + a.getHostName());
        System.out.println("Address: " + a.getHostAddress());

        InetAddress[] all = InetAddress.getAllByName("www.google.com");
        for (InetAddress each : all) {
            System.out.println("  " + each.getHostAddress());
        }

        System.out.println("Reachable: " + a.isReachable(3000));
    }
}
```

> **Line by line:**
> - `InetAddress.getByName("www.google.com")` — factory method; asks DNS for one IP of the host. Throws `UnknownHostException` if the name doesn't exist.
> - `a.getHostName()` / `a.getHostAddress()` — the name we asked for and the IP as text.
> - `InetAddress.getAllByName(...)` — big sites have several servers; this returns all their addresses as an array.
> - `for (InetAddress each : all)` — prints each address (you may see both IPv4 and IPv6).
> - `a.isReachable(3000)` — waits up to 3000 ms for a ping-like reply; `false` can simply mean a firewall blocked it.

### Example 2 — show IP and MAC, and say IPv4 or IPv6

Asked in two past papers.

```java
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;

public class IpAndMac {
    public static void main(String[] args) throws Exception {
        InetAddress ip = InetAddress.getLocalHost();
        System.out.println("IP address: " + ip.getHostAddress());

        if (ip instanceof Inet4Address) {
            System.out.println("Type: IPv4");
        } else {
            System.out.println("Type: IPv6");
        }

        NetworkInterface card = NetworkInterface.getByInetAddress(ip);
        byte[] mac = (card == null) ? null : card.getHardwareAddress();
        if (mac == null) {
            System.out.println("MAC address: not available");
            return;
        }

        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < mac.length; i++) {
            sb.append(String.format("%02X", mac[i]));
            if (i < mac.length - 1) sb.append("-");
        }
        System.out.println("MAC address: " + sb);
    }
}
```

> **Line by line:**
> - `InetAddress.getLocalHost()` — this computer's IP address object.
> - `ip instanceof Inet4Address` — `getLocalHost()` really returns a subclass; `Inet4Address` means IPv4, otherwise it is `Inet6Address` (IPv6). This is the "check IPv4 or IPv6" part of the question.
> - `NetworkInterface.getByInetAddress(ip)` — finds the network card that owns this IP. It can be `null` (e.g. the name maps to loopback).
> - `card.getHardwareAddress()` — the MAC address as 6 raw bytes; `null` for loopback or if the OS hides it, so we check before using it.
> - `String.format("%02X", mac[i])` — prints each byte as two upper-case hex digits (`0A`, `5E`), the normal MAC format.
> - `if (i < mac.length - 1) sb.append("-")` — puts a dash between pairs, giving `A4-5E-60-12-34-56`.

### Example 3 — list every network interface

```java
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.util.Collections;

public class ListInterfaces {
    public static void main(String[] args) throws Exception {
        for (NetworkInterface ni : Collections.list(NetworkInterface.getNetworkInterfaces())) {
            System.out.println(ni.getName() + "  (" + ni.getDisplayName() + ")");
            System.out.println("   up: " + ni.isUp() + ", loopback: " + ni.isLoopback());
            for (InetAddress addr : Collections.list(ni.getInetAddresses())) {
                System.out.println("   address: " + addr.getHostAddress());
            }
        }
    }
}
```

> **Line by line:**
> - `NetworkInterface.getNetworkInterfaces()` — factory method returning every interface as an `Enumeration`.
> - `Collections.list(...)` — converts the `Enumeration` to a `List`, so a for-each loop works.
> - `ni.getName()` / `ni.getDisplayName()` — short name (`wlan0`) and readable name ("Intel Wi-Fi 6").
> - `ni.isUp()` / `ni.isLoopback()` — is the card active? is it the 127.0.0.1 loopback?
> - `ni.getInetAddresses()` — one card can own several IPs (an IPv4 and one or more IPv6), so we loop over them too.

## Exam corner

### Most-asked questions from this unit

- **2025, Q3** — Purpose of `NetworkInterface`; its factory and getter methods with examples. *(2.5 + 2.5)*
- **2024, Q9** — Explain factory methods with an example *(5)*, plus download a web page (unit 3).
- **2024, Q11b** — Program to list all network interfaces. *(4)*
- **2019 batch, Q3** — Show IP and MAC address and check IPv4 or IPv6. *(5)*
- **2018 batch, Q13** — Use of `InetAddress`; retrieve IP and MAC. *(5)*
- **2017 batch, Q3** — Use and basic features of `NetworkInterface`. *(5)*

### Exam takeaways

> **Exam takeaways:**
> - `InetAddress` = an IP address object; **no constructor**, use factory methods `getByName`, `getAllByName`, `getLocalHost`, `getByAddress`.
> - Factory methods allow **caching**, **subclass choice** and **lookup before creation**.
> - `getHostName()` → name · `getHostAddress()` → IP text · `getAddress()` → raw bytes.
> - **IPv4 = 32 bits / 4 bytes** (`Inet4Address`), **IPv6 = 128 bits / 16 bytes** (`Inet6Address`); test with `instanceof`.
> - `NetworkInterface` = a local network card; `getNetworkInterfaces()` lists them, `getHardwareAddress()` gives the **MAC**.
> - Format a MAC with `String.format("%02X", b)` and dashes.

**Key terms:** DNS · factory method · loopback · site-local · link-local · Inet4Address · Inet6Address · NetworkInterface · MAC address · MTU

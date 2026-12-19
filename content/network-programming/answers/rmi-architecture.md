---
title: RMI architecture and the role of each part
questions: 2025-B7
---
> **Definition:** **RMI** (Remote Method Invocation) lets an object in one JVM invoke methods on an object in another JVM as if it were local. Its architecture is a set of layers on the client and server that hide the network.

```
 CLIENT JVM                          SERVER JVM
 Client program                      Remote object (implementation)
      │                                     ▲
 Stub ─────────────────────────────── Skeleton
      │                                     ▲
 Remote Reference Layer ───────────── Remote Reference Layer
      │                                     ▲
 Transport Layer ═══════ TCP/IP ═════ Transport Layer
            └────── RMI Registry (port 1099) ──────┘
```

| Part | Role |
|---|---|
| **Client application** | calls the remote method, e.g. `t.area(10, 5)` |
| **Stub** | client-side proxy with the same interface as the remote object; **marshals** the method name and arguments and sends them; unmarshals the result |
| **Skeleton** | server-side counterpart; **unmarshals** the request, calls the real method, marshals the result (replaced by reflection since Java 5) |
| **Remote Reference Layer** | manages references from stubs to remote objects and the invocation semantics (e.g. unicast) |
| **Transport Layer** | creates and manages TCP connections between the JVMs and carries the data |
| **RMI Registry** | naming service on port 1099; servers `bind`/`rebind` a name to a stub, clients `lookup` the name to get the stub |
| **Remote object** | the server object that implements the remote interface and does the work |

**Flow of a call:** client → stub (marshal) → remote reference → transport → network → transport → remote reference → skeleton (unmarshal) → remote object → result returns the same way.

> **Think of it like this:** a delivery app — the app (stub) packs your order, the roads (transport) carry it, the restaurant's counter (skeleton) unpacks it for the kitchen (remote object), and the food comes back.

> **Exam takeaways:**
> - Layers: stub/skeleton → remote reference → transport; registry for naming.
> - Marshalling = packing arguments into bytes; unmarshalling = unpacking.
> - Registry default port 1099.

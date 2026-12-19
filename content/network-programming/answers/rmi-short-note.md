---
title: RMI (short note)
questions: b2018-B18b
---
> **Definition:** **RMI** (Remote Method Invocation) is a Java API that lets an object in one JVM call methods of an object in another JVM, possibly on a different computer, with normal method-call syntax.

- **Remote interface** — `extends java.rmi.Remote`; every method `throws RemoteException`.
- **Remote object** — implements the interface; exported with `UnicastRemoteObject`.
- **Stub / skeleton** — client proxy marshals arguments; server side unmarshals and calls the object.
- **Layers** — stub/skeleton, remote reference layer, transport layer (TCP).
- **RMI registry** — naming service on port 1099: server `rebind`s, client `lookup`s.
- Java-to-Java only; arguments must be primitives, `Serializable` or remote objects.

> **Example:** a desktop app calls `resultService.getGPA("7820123")`; the method runs on the college server and returns the GPA.

> **Exam takeaways:**
> - Call methods on remote objects like local ones.
> - Interface extends Remote; registry on 1099; stub marshals.

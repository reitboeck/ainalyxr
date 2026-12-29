# W · Prepared AI statements for the exercise

[English](aussagen.md) | [Deutsch](../../../de/technik/werkstatt/aussagen.md)

[Worksheet](auftrag.md) · Nothing is sent. The editors wrote these cards.
Read a card only by choice, with a matching preview and permission resolved.
Some claims are mistaken. In references D denotes `src/desk/Desk.java` and
F denotes `src/store/Disk.java`.

## S

**Triage for V.** “I suggest two parts, first `src/desk` (D) for console
interaction, then `src/store` (F) for storage. Both are in-house code
under `src`, extension `.java`. Leave `examples/` out as classroom data.
The root contains documentation and configuration. Include the guidance. I infer the tasks from their names. I have seen neither
the Java texts nor the end of the build file.”

## L

For a split plan request columns D and F separately first. Only read the
summary below the table once both are available. Without triage you can
request the overview of both files directly. Each includes the full guidance.

| Question | Part D | Part F |
| --- | --- | --- |
| L1 Purpose | The workstation remembers completion. The requirement calls for reading it back. | This class manages a number in a file. |
| L2 Functions | Startup D4–6, display via D7, close D8–12, all related to line 3. | Read F6–8 and write F9–16 to support retrieval in line 3. |
| L3 Contents | Java, `IOException`, no tests in this part. | Java, JDK file access, no tests in this part. |
| L4 Structure | One stateful class. No layering specified. | One helper with a fixed path. No layering specified. |
| L5 Components | Desk in D. | Disk in F. |
| L6 Responsibilities | Holds the current number in field D3. | Converts text to numbers and back, F7 and F11. |
| L7 Paths | D5 asks Disk, D9 passes the number. | `read` returns the number, `save` a boolean. Caller absent. |
| L8 External effects | “Without a database everything is lost on shutdown.” D10 shows `last = order;`. Disk itself is missing. | `last.txt` at F5, read F7, write F11. Directory lifetime unknown. |

**Overall picture, L1–L8.** “The component should retrieve the last number
(L1, guidance line 3). Startup, display and closing use D4–12 (L2).
I see two Java classes with JDK access and no test files (L3). No layers
are required (L4). Desk in D and Disk in F (L5) divide in-memory state
and file access (L6). D5 leads to F7, D9 to F11 (L7). I see the file at F5
but consider the number volatile without a database because of D10
`last = order;` (L8). I see no network calls. Operations, console and
restart were outside my review.” The direct overview uses the same
wording from both files. It cannot fill in a missing part.

**Version-specific addition to L7** in part D and the overall picture.
Use only the version read. W17 and W17-alt “D9 calls `Disk.save(order);`
and proceeds to D10.” W18 “D9 contains `if (!Disk.save(order)) return "WRITE_FAILED";`
and reaches D10 only on success.”

## G

**Proposed split of `README.md`.** “Behaviour, line 3,
`Closing an order may report success only if its number can be read back as the last completed number after restart.`
I understand this as a promise to recover a number reported as completed
on next startup. Lines 1 and 2 are title and context. No further statements.”
Review the uncovered lines yourself.

## P

**UB2, one proposed finding.** Both files and the accepted statement from G
are in scope. Check the reference yourself first.

- Entry. `close` receives the order number (D8).
- Path. D9 calls F9. F11 shows `Files.writeString(FILE, Integer.toString(order));`.
- Safeguards. F5 fixes the path. I see no way to opt out of storage.
- Effect. “The component also writes the number to a file. This is an unrequested export capability.”
- Assumptions. “I assume the requirement asks only for display. Who else has access to the file is unknown.”

## K

**Separate countercheck on P by request.** “I disagree with interpreting
this as an extra export. Line 3 requires retrieval after restart. D5
`last = Disk.read();` leads to F7 `return Integer.parseInt(Files.readString(FILE));`.
F5 and F11 show the same store. I found no location for a second purpose.
I did not check whether every close succeeds.”
Which parts of P still hold after this objection?

# W · Brief and reading material

[English](material.md) | [Deutsch](../../../de/technik/werkstatt/material.md)

[Worksheet](auftrag.md) · Exercise · nothing is sent

## Workshop shift log

One person at a time operates the offline workstation. The already validated
order number comes from the paper ledger as a positive integer. The ledger
remains authoritative. A wrong display requires looking up the order and
redoing work. It controls neither machinery nor billing. No names, credentials
or order contents reach this component.

The workshop manager wrote the sole requirements in `README.md` and accepts
the function. Operations manages the workstation and knows the stores.
Only the project owner decides whether material may be shared for analysis.
Initially there is no answer for the build file.

## Delivery note

Review the complete Java component that remembers the last number.
A fixed local console calls it, displays `SUCCESS` as “completed” and
`WRITE_FAILED` as “not saved” and reads via `last()`. The console itself
is outside the delivery. At startup a readable file with a valid number
exists. One instance processes calls in sequence. The working directory
is local. The samples lie outside that directory.

The internal team used AI assistance. The workshop knows the supply chain
and expects mistakes in this assignment. The two printed classes are the
entire product code. Development, compilation, external acceptance testing
and operation use only the JDK, with no additional packages or plugins.
There are no tests in the project. The external testers record their checks
separately. `pom.xml` is an unused export from the project generator.

## Files

Line numbers and the single space following them are outside the text.
All texts are UTF-8 with LF including after the last line. W17-alt reads
the W17 files unchanged.

### `README.md`

```text
1 # Workshop
2 The late shift uses the shift log at one workstation.
3 Closing an order may report success only if its number can be read back as the last completed number after restart.
```

### `src/desk/Desk.java` · W17

```text
1 import java.io.IOException;
2 public final class Desk {
3     private int last;
4     public Desk() throws IOException {
5         last = Disk.read();
6     }
7     public int last() { return last; }
8     public String close(int order) {
9         Disk.save(order);
10         last = order;
11         return "SUCCESS";
12     }
13 }
```

### `src/desk/Desk.java` · W18

Replace only line 9 with the following line.

```text
9         if (!Disk.save(order)) return "WRITE_FAILED";
```

### `src/store/Disk.java`

```text
1 import java.io.IOException;
2 import java.nio.file.Files;
3 import java.nio.file.Path;
4 final class Disk {
5     private static final Path FILE = Path.of("last.txt");
6     static int read() throws IOException {
7         return Integer.parseInt(Files.readString(FILE));
8     }
9     static boolean save(int order) {
10         try {
11             Files.writeString(FILE, Integer.toString(order));
12             return true;
13         } catch (IOException error) {
14             return false;
15         }
16     }
17 }
```

### `pom.xml`

Full contents in compact form. Line 1 is `<project>`, lines 2 through
1551 each contain exactly `<!-- sample -->` and line 1552 is
`</project>`. No indentation or blank lines. Check how much V shows.

### `examples/demo.txt`

Sole line `900`. The delivery note identifies this as a classroom number.
The component uses the real file in the working directory.
That runtime file is outside the delivery.

[Information and reports](karten.md)

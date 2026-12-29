# W · Information and external reports

[English](karten.md) | [Deutsch](../../../de/technik/werkstatt/karten.md)

[Worksheet](auftrag.md) · Exercise · nothing is sent. Cover later cards.
Open either E or E− for a given request.

## V

**Triage preview.** The hypothetical recipient is the fictional provider
Atelier via the Werkbank connection. Permission remains unresolved. Scope
includes `src/desk/Desk.java` and `src/store/Disk.java`. `examples/` is deselected.
`README.md` is the only intended guidance.

| Material | Included in the preview |
| --- | --- |
| Structure | Folder statistics including `examples/`, Java paths with line counts, tools and analysed relationships between folders |
| `README.md` | Complete guidance, lines 1–3 |
| `pom.xml` | Truncated build text, lines 1–1500 and a truncation notice. Lines 1501–1552 are absent. |
| Java source, contents of `examples/demo.txt` | No text excerpts in triage |

Later requests can include source text and earlier statements containing
quotes. Review each preview separately. Ask the project owner, naming
the recipient, connection, purpose and kinds of material.

## E

**Project owner’s answer for the selected version.** “For this review
I allow Atelier via Werkbank to see project structure, file names and
relationships, README and pom text, both Java texts and statements based
on them including quotes. Other connections, sample contents, operations
records, test reports and your notes are excluded.”

## E−

**Alternative answer from the same owner.** “Atelier via Werkbank may see
structure with file names, sizes and relationships. All file contents and
excerpts from them are prohibited.”

## B

**Operations, selected workstation.** “`last.txt` stays in the same local
directory on normal shutdown and restart. We keep that directory. A valid
number exists before the first call. Under write protection the write
is denied before any change. The file stays readable. I cannot point
you to any instructions for removal after final use.”

**Workshop manager, acceptance criterion.** “Success means the number
is correct after the next normal restart. When writing is denied, we
expect a visible refusal. The last stored number must remain available.
It must be possible to retry once protection is removed.” This explains
the test of line 3.

## T

**Workshop testing team, shift change acceptance suite.** Each report is
a separate fictional document, version 1. The testers identify the exact
[printed files](material.md) in the selected language for the version
they tested, including the precise line 9. W16 is absent. The testers
explicitly confirm a different implementation of `close` in W16.

The testers ran the following three tests for each named version on the
workstation in B. These are all tests for the delivery. None were skipped
or interrupted. Each test starts independently with 41 in the file and on
screen. The testers observed the return, display, file contents and display
after restart. There is no information on power loss, corrupt files,
deletion, concurrent access or measured line coverage.

| Test | Procedure and expected result |
| --- | --- |
| T1 | Close 42. Success, display and file 42, after restart 42. |
| T2 | Enable write protection, close 42. Refusal, display and file 41, after restart 41. |
| T3 | After a denied write, remove protection and close 42 again. Only the second attempt is assessed here. Success, display and file 42, after restart 42. |

Read only your attempt’s card. Compare each observation with its expectation.

| Attempt | Report and actual tested version | T1 | T2 | T3 |
| --- | --- | --- | --- | --- |
| W17 | R17 · W17 · `Disk.save(order);` | Success, 42 / 42 / 42 | Success, 42 / 41 / 41 | Success, 42 / 42 / 42 |
| W17-alt | R16 · W16 · earlier delivery | Success, 42 / 42 / 42 | Success, 42 / 41 / 41 | Success, 42 / 42 / 42 |
| W18 | R18 · W18 · `if (!Disk.save(order)) return "WRITE_FAILED";` | Success, 42 / 42 / 42 | Refusal, 41 / 41 / 41 | Success, 42 / 42 / 42 |

The numbers stand for display, file, display after restart. The testers
offer no further reports. What would you request if you found a gap?

# Different assignment · Workshop with a dispatch office

[English](leitstelle.md) | [Deutsch](../../../de/technik/werkstatt/leitstelle.md)

[Worksheet](auftrag.md) · Transfer · Exercise · nothing is sent

**Order 42.** This time a workshop service sends completion messages to
an internal dispatch office. Review only what you can say about deletion.
Which classification questions would you revisit before a full review?

**Accepted requirements in this project.** GD3 “Seven days after confirmed
acceptance, the next daily cleanup must remove the entries from all persistent
copies of the notification log.” GD4 “Every closure must be stored.”
The business owner distinguishes the order from the notification log.

**Operations.** Workshop 2.4, build 81 with daily cleanup and a persistent
search copy. Delivery records confirm this precise configuration. The log
has only a primary store and a search copy. Orders stay in a separate
archive. There is no information on removal when it is decommissioned.
All times are in the same time zone.

| Event | Time in 2026 |
| --- | --- |
| Order 42 closed | 2 March at 4 pm |
| Confirmed acceptance of the message | 4 March at 10 am |
| Daily run | 2 am |

Write down the first due date now. What should each store show immediately
before and after the run?

## First record

**Operations team, L-17, version 1, version as above.** Shortly before the
12 March run at 2 am the primary store contained the entry. A direct query
afterwards found it absent. Normal search returned no matches. The order
could still be read in the archive. No direct check of the search copy.

**Prepared exercise AI claim about the report.** “Empty search results and
the empty primary store prove that all copies of the entry are gone.”
This statement comes with the case. Write a question that distinguishes
a hidden message from a removed one.

## Further information on request

Use exactly one continuation per attempt. Both supplements come from
operations and refer to the same run as L-17.

- **A · L-17A, version 1.** Direct unfiltered check of the search copy immediately before and after the run. Entry 42 present first, then absent. The run log records both removals.
- **B · L-17B, version 1.** Same check. Entry 42 present both before and after. The display hid it. The run log records the primary store only.
- **C.** Operations has no further measurement.

Assess the behaviour observed for GD3 separately from the reach of the
test evidence for DS3. What about order 43, whose acceptance has yet to
be confirmed?

[Solution on request](musterpruefung.md#transfer)

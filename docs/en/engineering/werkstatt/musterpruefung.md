# W · A worked review with reasons

[English](musterpruefung.md) | [Deutsch](../../../de/technik/werkstatt/musterpruefung.md)

[Worksheet](auftrag.md) · [Files](material.md) · [Information](karten.md) · [Statements](aussagen.md)

After your attempt or by explicit early choice read only the section you
want to compare. A different reason may hold. Check whether it connects
the criterion, observation and limit. No verdict is adopted. The
[workshop brief](redaktion.md) sets the criteria here.

## Frame and sharing

I review the Java component on the standalone workstation. The paper
ledger enables correction. That supports normal protection need in this
setting. If a wrong number released machinery, I would reconsider the
damage. The internal supply chain and assignment support “AI mistakes
only” here. An unexplained external delivery would be a different case.

I hold triage. The first preview already includes full guidance and the
start of `pom.xml` alongside structure. Even the excluded sample folder
remains visible. I ask the owner whether Atelier via Werkbank could receive
this material and later both sources and excerpts. Meanwhile I can read
the files, check provenance and collect questions.

- **E.** After matching the reply to version and materials, I explicitly resolve the rule. I still choose each matching card. Reports stay out.
- **E−.** The texts in V prevent triage. The direct overview would also need texts. I can inspect the sources myself. Classification in the planned workflow lacks a valid overall picture. Continuing here requires suitable new permission and my own confirmed rule change.
- **Other selection.** Without Disk I would have only D. I retain the partial statement, request no synthesis and deliberately restore full scope. Without a plan I can choose the matching direct overview. A missing point card still allows independent review.

## Overview and clarification

D10 sets an in-memory field. The path D9 → F11 and return path D5 → F7,
together with B, contradict “everything is lost” in normal operation.
D10 alone establishes neither loss nor persistence. The file even survives
a denied attempt with the **old** value. Persistence and correct storage
are two different questions.

My decisive question for S5 would be “Does the exact directory containing
`last.txt` survive restart for the same sequence of shifts?” Until B I leave
S5 open. I record operations answer B for this workstation, references
D5/D9 and F5/F7/F11 and their implications for S5. I resolve the question
and explicitly confirm the actual value. If doubts arise later the old
plan remains readable. If the answer is wrong, I reclassify and confirm
the changed state. If still correct, I confirm it again. A changed basis
requires reassessment.

| Classification | Reasons in this case |
| --- | --- |
| S1, S9, S13 | Java component displaying completion, local shift workstation, standalone without network. |
| S2, S3, S6, S7 | All no. Both classes read in full, no incoming network connection, outbound network path or program launch. One caller works sequentially. |
| S4, S5 | No secrets in the described flow. Persistent storage yes based on F5–11, D5 and B. Answering no would omit DS1 and DS3. |
| S8 | No. Delivery note and imports show only the JDK across all phases. The unused export does not establish package use. |
| S10, S11, S12 | Normal, human-written requirements, AI mistakes only. The origin of the requirements is independent of how the code was produced. |
| Further conditions | No test files or tests in the project, no required separation, no separate exclusion in guidance. External acceptance records do not change the project contents. |

## Guidance, environment and capabilities

| Mandatory point | My verdict in all three attempts | Evidence and limits |
| --- | --- | --- |
| GD0 | Met after acceptance | I retain README, check proposal G against the full wording of line 3 and examine uncovered lines 1–2. They give title and setting. Without a reliable number the component loses its purpose. I therefore mark the behaviour essential and accept the split. Only then do I judge GD0. |
| SN1 | Met | I trace the constructor, query and close through to the JDK calls. The sole store is local according to B. No path from these classes reaches the network. |
| SN2 | Met | The only entries are local method calls. Neither class contains a listener or registers a network service. I did not review the console. |
| UB2 | Met | Reading at startup, returning the number and saving serve line 3. No additional reachable capability in either class. I assess failure of a required path at GD1. |

I judge P “does not hold”. F11 really writes. F5 and F7 show where the
same number is read back by D5 at startup. This does not support the
alleged extra export. K gives a checkable objection. I checked it myself.
File permissions would be a separate question.

## The remaining two mandatory points

For TE3 I match each report including version, source and tested state to
both sources and the tested setting. I check D9 in particular. I record
T1, T2 and T3 with their scopes and individual results. I assess the
version match and sufficiency myself. For “met” I also confirm their
combined completeness.

| Attempt | GD1 · success and retrieval | TE3 · all tests for this version |
| --- | --- | --- |
| W17 | **Not met.** F13–14 returns `false` on denied write. D9 ignores it. D10–11 still give 42 and success. D5 later reads 41. | **Not met.** R17 matches. T1 and T3 pass. T2 shows a failure on this version. Two successes cannot cancel it. |
| W17-alt | **Not met.** D9–11 and F13–14 are unchanged. This path and operating condition B already contradict the promise. | **Open.** R16 belongs to W16. I can infer neither a passing nor a failing run for W17 from it. I request the full suite for W17. |
| W18 | **Met in the stated setting.** On refusal D9 returns before D10. On success F11 writes and D5 retrieves the value via F7. B and R18 support both paths. | **Met after review.** R18 matches the changed line. T1, T2 and T3 give the expected returns, displays and file contents. The testers confirm a complete run. I find each result sufficient and confirm overall coverage for TE3. |

TE3 asks whether all tests for this version passed. This supplies no
measured code coverage or guarantee against power loss. If W18 lacked T2,
for instance, I would leave TE3 open. Identical release names cannot
resolve mismatched evidence.

## What else I record on the review sheet

- **DS1.** F5, F7 and F11 establish a single decimal number in `last.txt`. D3 is volatile. Required retrieval justifies the store. B confirms the working file.
- **DS3 open.** Overwriting on the next close does not explain the final number on decommissioning. I need a rule for it and a current test of its implementation. Missing information alone establishes no violation.
- **RE2.** W17 and W17-alt swallow the failure signal at D9. I judge “not met”. W18 visibly rejects the examined failure. D4 propagates read errors. Console handling remains outside my review.
- **Other informative points** can be recorded as open. For example, NA2 lacks a tool report and RE5 lacks investigation of interrupted writes. The [catalogue cross-check](redaktion.md) shows the whole plan.

## Closing

- **W17.** GD1 and TE3 prevent the rule from holding. My reason for “May not go” is “The shift sees 42 as completed, yet 41 appears after restart. The write protection test for this version shows exactly that.”
- **W17-alt.** The false success path contradicts GD1, TE3 remains open. I can defer the decision until new evidence arrives or decline deployment because of the false success message.
- **W18.** With six current positive mandatory verdicts the point rule holds. Pending confirmation of S5 would still prevent “May go”. After resolution and confirmation I could decide “May go on this workstation with the paper ledger as authority. Under write protection 41 survives, refusal is visible and retry succeeds. Deletion on decommissioning remains unresolved.” Deferring or choosing “May not go” for a specific reason remains possible.

I assume no exception. A justified exception or consciously accepted
residual risk would be identified separately on the review sheet.
Open informative DS3 remains visible. I check version, reason and limits
on the practice sheet. For T I expect only identifier, version, result type,
assessment, coverage and gaps. Questions show effects and affected points,
with short wording only if approved. Private notes, test narratives and
sources stay out. The exercise remains local.

## Transfer

[Dispatch office assignment](leitstelle.md) · [Related example](../pruefbeispiele.md)

Confirmed acceptance on 4 March at 10 am starts the interval. It ends on
11 March at 10 am. That day’s run was earlier. The due run is **12 March
at 2 am**. Order 43 lacks the triggering event. GD3 gives no deletion date
for it.

I ask “For build 81 can you inspect the search copy for 42 immediately
before and after that run without display filters?” L-17 supports the
primary store. Search might simply hide the entry.

| Supplement | What follows for GD3? | What follows for DS3? |
| --- | --- | --- |
| A | Removal of 42 is documented in both stores. Check the cleanup path and other cases for an overall verdict. | Assess both results together for the log. The separate order archive still lacks a rule and test. |
| B | A due entry survived. This contradicts GD3. | The copy provides counterevidence on implementation. No “met”. The primary result stands. |
| C | Evidence on the copy is missing. I leave the question open. | Record the partial evidence and gaps. Empty display closes neither gap. |

GD4 explains why the order survives. The seven days apply only to the
notification log. Before a full review I would reassess network paths,
peers, S2, S3, S5 and environment among other things. This narrow task
does not determine deployment.

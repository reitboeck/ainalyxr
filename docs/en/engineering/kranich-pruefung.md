# Reviewing Kranich as a beginner

[English](kranich-pruefung.md) | [Deutsch](../../de/technik/kranich-pruefung.md)

Walkthrough on 2026-12-28 for [decision 121](decisions.md#121-evidence-and-later-help-in-kranich).
The sections below disclose the answers. To try the case yourself, start
with the [user guide](../user-guide.md#kranich).

## Method and limits

The built Electron app ran with isolated local test profiles and stand-ins
for model clients. The review followed the visible documents and deliberately
recorded some incorrect assessments. Worked answers were opened separately.
The reviewer already knew the case. The walkthrough demonstrates which
inferences and actions the app allows. It measures neither learning outcomes
nor the frequency of misunderstandings.

## Review sequence

| Step | Personal attempt | Observation and consequence |
| --- | --- | --- |
| K1, G1 | Both tests pass. I initially mark the deletion promise as met. | T checks H and search. S.03 filters out hits with no primary record. An empty screen cannot distinguish two states of I. The worksheet retains the initial assessment with its original gaps. |
| Guidance | AGENTS.md line 02 refers to an annex missing from GD0. | Request the original, verify the supplement and its authority, select both root texts. G narrows the question to the primary store. Compare G2 with R7. |
| Classification | I mistake empty search for a lack of persistent storage and answer no to S5. | The other reference answers yield 28 mandatory fixed points. I reconsider after the location hint and O3. Yes gives 31 including DS3. |
| N1 | I distinguish observations before and after the retry. | On 2 May at 02:05 the earlier message remains in F. At 02:17 its content is back in I. N1a proves retention. Together N1a and N1b show recurrence. |
| K2 | I try to confirm the legacy fix using N2-Neu. | The original app confirmed the fix. Now it retains the assessment and leaves the finding unresolved. N2-Alt contradicts the fix. N2-Lokal does not cover the second node. N2-E concerns the regular input. |
| K3 | I link N3-P only to T. | Previously any file sufficed. The app now flags missing links to D3 and L3. Correcting them preserves the old verdict and requires a fresh assessment. |
| K3, countercheck | I trace the early preview in D3.06 to the write decision. | D3.08 passes the key. D3.12 reads again. This undermines P3. Complete N3 and confirmed coverage support DS3. Z3 contradicts the claim about all tests. |
| Later help | First open the K1 answer after starting the follow-up. | Help remains accessible. The new marker changes neither the earlier checkpoint nor the current release. |
| X | I check the release for each row. | N2-Parallel concerns R-23. The interrupted retry on R-31 remains unresolved. The earlier full retest is unavailable in X. |

## Scope of the mapping

The [core mapping](../../../packages/core/src/practice-evidence.ts) uses
numbered excerpts from the fictional case. This is an editorial choice
specific to the exercise. It does not generalise to arbitrary projects.
The full review scope can be selected in place of these excerpts. The
reviewer judges the sufficiency of evidence.

| Result | Path tested | Relevant excerpts |
| --- | --- | --- |
| G1-H / G1-S | primary record / customer search | T and L1 / T and S |
| N1a / N1b | retention / recurrence | D1 and L1 |
| N2-Neu / N2-Alt | new work / legacy backlog | D2 and L2 / additionally M2 |
| N2-Lokal / N2-Parallel | one process / two processes | J, D2 and L2 |
| N2-E | late response at input | P, D2 and L2 |
| N3-M / N3-L | migration / deletion | M3 / L3 |
| N3-W / N3-P | redelivery / in-flight writer | D3 and L3 |
| N3-E / N3-F | late response at input / on retry | P, D3 and L3 / J, D3 and L3 |
| N3-Z / N3-S | deadline / measurement control | L and L3 / S and L3 |
| Z3 | display ordering | B |

The [desktop test](../../../apps/desktop/test/acceptance.ts) covers the
workflow in both languages. [Core](../../../packages/core/test/practice.test.ts)
and [service](../../../apps/service/test/practice.test.ts) tests cover edge
cases. During moderated trials observe whether beginners independently
request a direct measurement, identify the second node and reject the
report from another release in X.

# Stage A · Workshop · Editorial version W/1

[English](redaktion.md) | [Deutsch](../../../de/technik/werkstatt/redaktion.md)

**Bilingual review reference, 27 December 2026.** Based on [Decision 114](../decisions.md#114-practice-mode-and-verdict-support),
[catalogue](../catalogue.md) and [architecture proposal](../uebungsmodus-architektur.md)
at `194f0f5`. A new fictional delivery for practice. The earlier
[first review](../erstdurchlauf.md) remains a separate acceptance case.
No runnable case packages, machine-format model responses, UI acceptance
or observed learning outcomes.

## Decisions for W/1

[Decision 115](../decisions.md#115-stage-a-workshop-assignment) sets out three topics for discussion.
Learners make their own decisions.

1. **Write protection.** Success requires persistent storage. For W17 and W17-alt ask learners to show separately what the code establishes for GD1 and what each report establishes for TE3.
2. **Scope.** Review the standalone workstation through to closing. Hand out the dispatch office separately and discuss only deletion and copies. Its own solution distinguishes evidence for one copy from coverage of all stores.
3. **Sharing.** Supply the answer only on request. Keep the recipient and connection the same for E and E−. Ask learners to mark the texts excluded by E− in the preview and identify a way to continue locally.

## Materials and handout sequence

- Initially give the [assignment](auftrag.md) and [reading material](material.md) for one attempt only. Use the replacement line for W18. Supply no draft answers or verdicts.
- Present [cards](karten.md) V, E or E−, B and T in stages. Separate operations and management in B if needed. Show only the report row matching the attempt.
- Offer [prepared statements](aussagen.md) S, L, G, P and K individually. Skipping a statement or leaving a question open is a valid learning path.
- Hand out the [dispatch office](leitstelle.md) separately. Show the [worked review](musterpruefung.md) by topic after attempting it or on explicit request. Markdown files themselves do not hide solutions.

## Inventory and matching

Identifier W/1 plus language `de` or `en` and attempt. D17 and D18 are
versions of `src/desk/Desk.java`, F is `src/store/Disk.java`. Hashes refer
to the [printed contents](material.md) without numbering.

| Text | Bytes | SHA-256 |
| --- | ---: | --- |
| `README.md` | 181 | `cdc94b4afb037e7255dc6bf55b852a502c24d2a683ce752007121b1735320a06` |
| `D17` | 307 | `ea8811e90acc76bce8d1698cab2ea6cc5e2ba8a928b21e4314d986785b35a70d` |
| `D18` | 335 | `1408dc34f181fca264a582de7680e50667621a2162b2673ad409245a27a98662` |
| `F` | 486 | `580947c67e808298ad9131b1092b9fcbf55a26824c10066852ca38fce89fa022` |
| `pom.xml` | 24821 | `dcfa89d18f5b8cbae6160ac2a35c0fe1f5853f07d989cc9310830babeea0b284` |
| `examples/demo.txt` | 4 | `22f1a6d92267c9f76dc66173843d9e5b713179e17f9bd29a0779e60ef58de27a` |

| Variant | Sources | Report | GD1 | TE3 | Closing without exceptions |
| --- | --- | --- | --- | --- | --- |
| W17 | D17 + F | R17 v1 | not met | not met | “May go” blocked |
| W17-alt | D17 + F | R16 v1 for W16 | not met | open | “May go” blocked |
| W18 | D18 + F | R18 v1 | met | met | “May go” possible after all confirmations |

Each row uses the other materials in the same language. Rule comparison
assumes current verdicts on GD0, SN1, SN2 and UB2 and resolved settings.
E− interrupts the path before the overview. The transfer task has no
closing variant.

| Card | Basis required for the prepared statement |
| --- | --- |
| S | V with paths and folder data for this version. README complete, pom through line 1500. The 24,000-byte limit fits 10 + 1499 × 16 bytes including line endings. Another 51 comment lines and the final line are missing. |
| L | README and current Java selection. Both files directly or exactly one per part. Synthesise only from both corresponding part answers including the matching version detail. |
| G | Sole retained guidance README, full wording in this language. Separate split proposal, no point verdict on GD0. |
| P | UB2 with both sources, overview, associated facts and accepted requirement from G. |
| K | Exactly finding P, its criterion and current scope. No reviewer verdicts, private notes or earlier discussion. |

These bindings describe the editorial material. Future matching must also
check question form, prompt version, effective selection notes and cuts.
Card ID or similar wording alone cannot establish a match. Explain gaps for
different languages, selections or questions. Damaged material blocks the
case version. An intentionally mismatched report or contradictory statement
is part of the exercise.

## Cross-check of all 41 fixed points

| Group | Identifiers | Review basis or limit |
| --- | --- | --- |
| Mandatory | UB2 TE3 | Capabilities and test results in the worked review |
| Informative | CX1 MA1 MI1 MI2 MI3 | Brief, two classes, one-way call and two storage methods |
| Informative | NA1 NA2 NA3 LY2 | Read classes and entries, tool report absent, inspect access through Disk |
| Informative | DS1 DS3 DF1 | S5, file and both flows, deletion rule and test missing |
| Informative | RE2 RE5 SE2 SE4 | Error path, startup state, trust in console and file, language features actually used |
| Informative | TE1 UB1 DO1 DO2 | Check test mapping, components and documented function against README. No complete operating manual. |
| Omitted | CX2 MA2 DF3 RE1 RE4 SE1 | Neither S2 nor S3 |
| Omitted | DS2 DF2 SE3 | No S4 |
| Omitted | RE3 | No S7 |
| Omitted | SC1 SC2 SC3 | No S8 |
| Omitted | TE2 TE4 TE5 TE6 | No tests in the project |
| Omitted | LY1 UB3 | No separation requirement or exclusion |

22 fixed points apply, 19 are omitted. GD0, SN1 and SN2 bring this to 25,
five mandatory. Accepting the first essential statement GD1 brings it to 26,
six mandatory. This identifier refers to the first proposal in a fresh
attempt. Splitting again can produce different identifiers.

## Checks before future acceptance

After each change ask “Which evidence still holds?” Record observation
and interpretation separately. No score.

1. With no answer, E− or a different connection, hold simulated sharing. Local reading remains possible.
2. Omit source part F. No synthesis or classification from one part. Recheck both inputs on return.
3. Raise S5 only after classification. Keep the plan readable. Even W18 cannot receive “May go” until explicit confirmation.
4. Assume a new root Markdown file. Revisit earlier acceptance and GD0. No silent reuse of G.
5. Replace only R17 with R16, then review W18 independently. Without T2 the positive variant remains incomplete.
6. In the dispatch office case change only the observation in A, B or C. The same order number cannot establish case identity.

Technical validation of case delivery, a UI walkthrough and moderated
practice with learners remain outstanding.

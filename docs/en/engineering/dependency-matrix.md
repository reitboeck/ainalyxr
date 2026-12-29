# When does a review result still hold?

[English](dependency-matrix.md) | [Deutsch](../../de/technik/abhaengigkeitsmatrix.md)

This review describes the implementation and the tests linked below. The
[decision record](decisions.md) and [catalogue rules](catalogue.md) remain authoritative.
Decisions 92 and 93 record the additional rules.

## Changes and their effects

**S** means stale, still visible and, for verdicts, excluded from the release rule. **R** means
recomputed from current data. **C** requires the reviewer's confirmation. **H** denotes an earlier
state. **–** means no direct effect. A slash separates cases explained in the last column.
Checks take place on rereading the project or making a change in the app. No cell triggers a model call.

| Change | Facts | Classification | Answer at point | Verdict at point | Closing | Condition or exception |
| --- | --- | --- | --- | --- | --- | --- |
| File edited, deleted or renamed | R | C/– | S | S | S | File sent or relied on. Renaming counts as removal and addition. Every file in scope matters for closing. |
| File added to or removed from scope | R | C/– | S/H | S/– | S | A whole answer needs the same selection. Groups depend on their set of source files. A verdict depends on its own basis. |
| Another file now makes a network call | R | – | S/– | S | S | S3 may remain “yes”. CX2 and UB2 are examples of affected points. An unrelated group stays current. |
| Only the guidance selection at GD0 changes | R | C/– | S/– | S/– | S/– | Once all candidates are decided, the selection also applies when .md is selected explicitly. The overview stands. UB1–3 name differing guidance. |
| New undecided Markdown file in the root | R | C/– | S/– | S/– | S/– | Acceptance becomes stale. GD0 needs renewed acceptance and a fresh verdict of “met”. Earlier statements and verdicts are retained (100). |
| Acceptance of the guidance withdrawn | R | – | H/S | H/S | S | GD points become former points. GD0 “met” depends on the specific acceptance. UB and DO compare the requirements actually supplied. |
| Same GD id, different question on renewed acceptance | R | – | S | S | S | A sibling verdict stays valid. Changing only the question leaves the requirement wording for UB and DO intact. |
| Documentation edited or deselected | R | – | S | S | S/– | DO1 and DO2 have their own selection. Even outside code scope the decision goes stale if the release rule changes its result. |
| Test directory excluded | R | C/– | S/H | S/– | S | TE1, TE2, TE4, TE5 and TE6 use what was read in scope. TE3 knows the test files by path. |
| A package file goes from read to omitted | R | C/– | S/– | S | S/– | SC and affected package rules distinguish this gap even with the same hash. |
| Protection need, threat assumption or classification fixed anew | R | C | H/– | H/S/– | S | Applicability and mandatory status are recomputed. Protection need also affects guidance acceptance. Former points do not count. |
| Target catalogue, picture or position changed | R | C | S/H/– | S/H/– | S | S13 binds the catalogue file and, for a picture, the position. Only changed EN/SN points and affected comparisons such as the TE4 target require renewed review (92). |
| New overview with the same files | R | C/– | – | – | S/– | Claims such as the functions used by DO are redisplayed. A different AI claim alone currently requires no fresh point review. Fixing the classification anew affects closing. |
| Follow-up review starts | – | – | – | – | H | The reference stays fixed. Earlier valid answers are distinct from new checks. The previous decision stays with its state (94, 96). |
| Fix confirmed | – | – | – | R/C | – | Only the affected finding ceases to block. “Met” requires a fresh individual verdict. |
| Evidence or association withdrawn | – | – | – | R | S | The earlier “holds” applies again. |
| New AI answer | – | – | H | – | S/– | A later AI deviation is highlighted. The verdict and judged findings remain (92). A changed set of findings can make the decision stale. |
| Finding confirmed or verdict set anew | – | – | – | R | S | “Holds” without a valid fix prevents “met”. Accepting residual risk and “not applicable” with reasons remain separate verdicts. |
| Private reflections or preview | – | – | – | – | – | Drafts stay in the window. A conflict requires reassessment before adoption (116). |
| Saved reason changed | – | – | – | R/– | S | A point is judged anew. An unchanged finding judgement retains its effect on the point. Both changes require a fresh closing decision (116). |
| External evidence changed or removed | – | – | – | S | S | Only the corresponding verdict goes stale. The decision goes stale even for an informing point. Initial entry and unchanged text have no effect (92). |
| Model or fixed prompt version changed | – | – | H/– | – | – | The group division can change. The report shows the prompt version. Resuming a run has its own conditions. |

**Classification.** A confirmed row reopens only when its basis changes. Point review pauses without
a valid confirmation. Fixing the classification again replaces the basis of the earlier decision.
The release rule is computed from the mandatory points in force. Only the reviewer decides “may go”.

## What is compared?

| Result or storage location | Comparison, behaviour and relevant decisions |
| --- | --- |
| `project.json` | Opening requires the correct project path and valid fields. Scope, threat, environment and model choice have independent tokens. A conflict blocks the affected field. The language becomes binding just before the first prompt handover. A language conflict or write failure stops dispatch (47, 104, 105). |
| `opened.json`, `besuch.json` | After a write failure the opening date in the project list may differ from the last saved file list. The comparison gives its own date. Review states retain their own hashes (81, 104). |
| Scope and tool selection | Excluded analysis tools contribute no file listings, excerpts or import counts to triage. The tool notice counts in the comparison. A planned area cannot undo the exclusion (29, 54, 93). |
| Scope during triage | Each scope edit has its own identifier. A change during the call preserves the manual selection. The names of omitted build files enter the comparison. Deliberate GD0 and tool exclusions appear separately from gaps the plan can close (101). |
| Triage in `plan.json` | Hash of the structure, connections, tool and guidance notes and excerpts sent. The report compares excerpts. Reapplying a stale or unverified plan requires explicit confirmation. Parts and gaps still follow the current scope (54, 93). |
| `parts/`, `overview.json`, `zusammenfassung/` | A part requires the same code paths, unchanged files sent and complete answers. Only current parts allow synthesis. The overview distinguishes changed files from newly included files it did not describe. Intermediate stages are never reused for a new synthesis (16, 62, 86). |
| `files/`, `notes.json` | A comment binds the file hash and the claims, imports and effects sent with it. Changed or unverified inputs block display in code, follow-ups and adoption of further hints (93). File and line notes retain their anchor. Project, overview, classification and point notes are reviewer statements. Editing and deleting check the individual note. Notes never go to a model (34, 104). |
| `classification.json` and `kataloge/` | Basis per proposal and confirmation. S13 includes catalogue key, hash and position when applicable. A stale overview blocks fixing the classification anew. Catalogues may only tighten the plan (24, 26–28). |
| Editing GD0 | A file decision depends on the file, its classification and its previous decision. A split depends on the files sent and their previous statements. A new classification replaces only the classification known at preview time. |
| `vorgabe.json` | Sorting and splitting reference the files sent. Acceptance records files, hashes, statement ids and protection need. Earlier statements remain visible if acceptance is stale. Known names apply until sorting is complete (69, 83, 86). |
| [Countercheck](countercheck.md) in history | Finding id, check point, criterion, hashes of sent files, truncations and omitted groups. A cycle transition during the call or an intervening accepted countercheck of the same finding leaves a historical record only. No effect on the point answer, judgement or closing decision (98). |
| `review.json` · answers | Per point, files sent, time, group if any and variable standard when asked. Whole and group answers remain distinct. The kind asked most recently is in force. DO receives documentation and accepted behaviour requirements (84, 86, 88, 90). |
| `review.json` · verdicts | Guidance, all files supporting facts before the display limit, and files of the answers in force at judgement. MI2 considers the whole import graph. For variable questions and rules the standard is compared too (36, 87). |
| `review.json` · findings | Judged findings retain the original hashes of their cited files after a new answer. Hints taken over retain the originating comment. Missing evidence blocks a follow-up. A verified quote proves only its wording (36, 77, 91). |
| `review.json` · closing | Scope and hashes, classification with answers, target catalogue, acceptance, mandatory ids, point and finding verdicts and rule result. A changed rule result also marks a previous refusal stale (36). |
| `historie/objekte/` · states and history | Fixed revision with file hashes, selection, standard, validity reasons, gaps and pending calls. Replaced and withdrawn observations stay in history. Later results leave earlier states unchanged (94, 95). |
| Follow-up review | Cycle ID, reference state, jobs and files per group. Manual check with area and limits. Association by observation ID and criterion. Fix with revision, supporting files and checked place, removal with caller checks or external evidence version (94, 96). |
| Follow-up result | Uses the current basis during the cycle. Records the cycle, revision, findings, associations, evidence versions, groups and gaps at closing. Later edits affect the working state. Missing earlier assessments remain unknown (97). |
| Review state comparison | Two states of the same project or a state and the loaded files. Each side retains its own validity assessment. A hash at a different path is a lead only. The line viewer requires two verified texts (94). |
| `widersprueche.json`, `fixes.json` | Marks require the overview and all file evidence. Work instructions depend on the overview, files sent and GD0 selection note. An effective mark disables copying only for the corresponding contradiction (45, 85, 99). |
| `rueckfragen.json` | Anchor, hashes of files sent and for comments the particular comment version. A new comment moves its earlier follow-ups into history (91). |
| Summary and report | Overview, classification, catalogue, GD0, division and review history are checked together. The report also checks marks and work instructions. On a change, rebuild once and stop on a second conflict (103). |
| Submitting a verdict | Effective selection, accepted guidance, classification, criteria and review history matter. Unrelated GD0 draft edits allow the verdict to proceed (103). |
| Preview and dispatch | The confirmation covers the project, target, inputs and model choice. A changed request is refused before handover. A secret release covers the specific request and the reported hits (20, 56, 64, 102). |
| `laeufe.json`, `verbrauch.json`, `quota.json` | Resuming checks state, hashes, scope, model, prompt, targets and a digest of the material. Older runs without evidence remain visible. Consumption is history and quota is a snapshot. Neither supplies a verdict (19, 59, 89, 90, 102). |
| `verworfen/`, check sheet, report, ZIP | Discarded answers remain unchanged and are never reused. The check sheet and report reflect the current review. Stored group calls remain individually traceable. ZIP exports the stored data (33, 36, 57, 90). |

**Older data.** Where a comparison value for a variable standard is missing, the basis is unproven.
An older finding can inherit hashes from its exact original answer. If that answer is gone and
a cited place cannot be evidenced, the warning remains. No result is retroactively bound to today's
files. Without the full earlier list of evidence, a path omitted then and since removed cannot be
reconstructed reliably.

## Reproduction and controls

These tests use invented data. Service tests involving AI answers use the stand-in client.
Run `pnpm build` and `pnpm test` in the repository to check ainalyxr itself.

| Test | Observed before the fix | What the test checks |
| --- | --- | --- |
| [Guidance](../../../apps/service/test/statements.test.ts) | A changed GD question kept its status under the same id. Excluded Markdown went along as code. | New standard, unchanged sibling, mixed call, file view and documentation exception. Additional control for UB and DO after withdrawal. |
| [Catalogue](../../../apps/service/test/classification.test.ts) | EN1 and TE4 counted after reconfirmation despite a new rule and higher target. | The same id is insufficient after either change. EN2 stays current. |
| [Review](../../../apps/service/test/review.test.ts) | New network site, fourth documentation file, new source file, test and package selection or a change in the release rule result went unnoticed. | Affected verdicts, whole answer and decision go stale. MI1 and TE3 serve as controls. |
| [Whole answer](../../../packages/core/test/review.test.ts) and [groups](../../../packages/core/test/groups.test.ts) | Replacing an answer lost a judged finding's original file state. | Earlier findings are checked against the original evidence. Older data with and without the matching answer are tested separately. |
| [Report](../../../apps/service/test/report.test.ts) and [group changes](../../../apps/service/test/check-groups.test.ts) | Changed guidance sent with parts still allowed synthesis. Stored earlier calls were absent. | No synthesis from stale parts. Changes in both directions with separate calls. |
| [Check points](../../../packages/core/test/review.test.ts), [sorting and splitting](../../../packages/core/test/statements.test.ts), [instructions](../../../packages/core/test/fixes.test.ts), [follow-ups](../../../packages/core/test/followups.test.ts) | Malformed required lists were treated as empty or shortened. | A missing or malformed list discards the entire answer. Empty lists are accepted where the form allows them. |
| [Evidence and later answers](../../../apps/service/test/review.test.ts), [check sheet](../../../apps/ui/test/review.test.ts) | Changed evidence had no effect. A subsequent AI deviation was not apparent at the verdict. | Separate effects on verdict and decision, including after reopening. The notice stays distinct from a verdict. |
| [Routes](../../../packages/core/test/picture.test.ts) and [package lists](../../../apps/service/test/classification.test.ts) | Reordering a list or changing the opposite direction invalidated unrelated verdicts. | Only affected directions and substantive rule changes count. S13 still needs confirmation. |
| [Follow-ups](../../../apps/service/test/followups.test.ts), [hint position](../../../packages/core/test/followups.test.ts), [both hosts](../../../apps/service/test/review-hosts.ts) | A malformed hint shifted the anchor. Concurrent questions at one anchor could merge. History could change after preview. | Original index, reservation before reading history, comparison with the confirmed preview and appending under the shared write lock. |
| [Comments and triage](../../../apps/service/test/context.test.ts), [adoption](../../../apps/service/test/review.test.ts) | New imports or changed claims left comments current. Old plans could be reapplied without review. | Changes and controls, legacy results, imports, calls in progress, excerpts and confirmation tied to the displayed state. |
| [Desktop acceptance](../../../apps/desktop/test/acceptance.ts) | Existing tests did not exercise the running UI or PDF output. | [Steps and limits](testing.md#desktop-acceptance) for both languages. |

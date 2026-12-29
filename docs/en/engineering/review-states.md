# Comparing review states and tracing findings

[English](review-states.md) | [Deutsch](../../de/technik/pruefstaende.md)

**25 December 2026 · stages 1 to 5 implemented.** The two-state viewer is part of the product
direction (2). Review rounds with history, a focus on changes and a notice about changes to
the guidance have been requested (72). The [decision record](decisions.md) and
[catalogue rules](catalogue.md) govern the product. The [six product decisions](#product-decisions)
are recorded in entry 94. The [workflow](#comparing-states-and-starting-a-follow-up-review),
[architecture](#proposed-architecture) and [acceptance cases](#delivery-and-acceptance)
are proposals unless a decision is cited.

## Implemented in stages 1 and 2

- [The core](../../../packages/core/src/review.ts) returns reasons for stale verdicts and
  decisions alongside the current review. [review-history.ts](../../../packages/core/src/review-history.ts)
  records that assessment in a state and orders observations by revision.
- [The service](../../../apps/service/src/project.ts) rechecks files and selection before
  capture. [Storage](../../../apps/service/src/review-store.ts) publishes the decision,
  state and history together. For cancelled, held or failed
  checks the history contains only the outcome, task and affected points or group.
  Data stays in ainalyxr’s project folder. The ZIP includes
  published entries with earlier quotes.
- [Status](../user-guide.md#review-states-and-finding-history) lists named and automatic
  states and shows finding history through the selected revision (94, 95).
  Web and desktop use `GET /api/states`, `POST /api/states` and `GET /api/history` with
  an optional state ID in `state`. Verdict and decision changes use `POST /api/review`.
  Both write operations require the project, revision, basis and operation ID.

## Implemented in stage 3

[Comparing review states](../user-guide.md#compare-review-states) is read-only.
[comparison.ts](../../../packages/core/src/comparison.ts) compares both endpoints.
File content, selection, imports, effects, guidance, check points, findings and decisions
stay separate. Only newer states contain recorded import edges, effects, test selection,
package gaps and comparisons for individual classification questions. Unknown bases remain
visible. Even positive matches are subject to reading limits.

- `POST /api/compare` takes the project, revision, basis, left state ID and either
  another ID or `null` for the loaded working state. The service builds the working
  state with the same function as a saved state. It verifies all published revisions
  and retains only the file lists needed for the comparison.
- `POST /api/compare/file` takes a comparison ID and a file index. The service determines
  the relative path. The reviewer can supply a folder on each side as an alternative to Git.
  [compare-source.ts](../../../apps/service/src/compare-source.ts) checks regular files,
  the reading limit and the hash. Both texts must match before the read-only
  [viewer](../../../apps/ui/src/app/diff.component.ts) receives them.

## Implemented in stage 4

[Follow-up reviews](../user-guide.md#follow-up-review) implement decisions 94 and 96.
[cycles.ts](../../../packages/core/src/cycles.ts) checks actions against the reference
and current criterion. The service handles start, end, association, withdrawal, manual
check and fix confirmation through `POST /api/cycles`. It verifies project, operation,
basis, revision and files and publishes the event in the same history as verdicts.
`POST /api/review` closes the cycle together with its decision and state.
Reopening the project resumes an active cycle.

- Answers carry the cycle ID. Late results belong to the original job across a cycle
  change. Coverage uses today's file sets and distinguishes still valid answers, repeated
  groups, omissions and interrupted jobs. Manual checks carry the area, limits, file
  hashes and criterion.
- Observations keep their IDs and judgements. New observations are presented for association,
  including moved quotes. Withdrawing an association requires a reason. Dependent fixes
  lose their effect.
- [review.ts](../../../packages/core/src/review.ts) checks evidence and effective blocks.
  Confirmation revisions distinguish actions even with identical timestamps. A fresh
  individual verdict records which confirmation was considered.

**Interpretation.** The reviewer is responsible for the meaning of the checked place and
the scope of the manual check. The app verifies the file version and that the line exists.
Removal requires evidence of the original path and no current reading gap. Because the
reviewer describes callers in free text, confirmation conservatively covers all files in
the current code scope. For a path no longer listed the service also checks existence
without reading file contents or following links. External evidence is bound by version
only. Pending associations
prevent “not found again”.

## Implemented in stage 5

[The assessment](../../../packages/core/src/cycle-report.ts) groups observations of a
finding only after a confirmed association at the same check point (97). Pending
associations count separately. Each row distinguishes AI claims, checked places,
reviewer judgements, manual checks and evidence. Coverage includes outstanding and
interrupted checks and omitted groups.

- During an active cycle the core computes the result from the working state. At
  closing the service records the result and closing event in one revision, including
  when ending without a decision. For earlier cycles without that assessment, only
  the details recorded at closing are available.
- `GET /api/cycles` and `GET /api/report` accept an optional cycle ID in `cycle`.
  The app binds selection to the project, revision and basis. The [same component](../../../apps/ui/src/app/cycle-report.component.ts)
  shows the result separately from the current working state in the overview, check
  sheet and PDF.
- The action log remains in the app and ZIP. The project list derives file count and
  uncompressed size from the same selection as the export. Damaged history blocks
  export. Only version information remains for removed external evidence. Deleting a
  project also removes review states and cycles.

## What a reviewer needs to know after the next delivery

1. Which files and requirements have changed since my last review?
2. Which verdicts still count, what should I check again and why?
3. What happened to each finding and what evidence supports that account?

A comparison shows the changes. A follow-up review records what was actually examined.
Both draw on the same evidence. The reviewer can start a follow-up review even if the code
is identical, for example after a requirement changes or a new test report arrives.

### Starting point before stage 1

| Where | Previous behaviour | Gap before stage 1 |
| --- | --- | --- |
| [Project.visit](../../../apps/service/src/project.ts) and `besuch.json` | Each open compares with the last visit and writes the new reference (81). | The review from three visits ago can no longer be selected. |
| [reviewOf and changedReview](../../../packages/core/src/review.ts) | Check applicability, verdicts, the rule and the decision against the current state. Confirmed findings still count after another answer. | These functions alone cannot reconstruct withdrawn or replaced verdicts. |
| [withAnswers and withGroupAnswers](../../../packages/core/src/review.ts) | Replace the affected open AI findings. Judged findings and hints taken from comments stay. | An open finding first seen between two closing decisions can disappear before the next decision. |
| [Project store](../../../apps/service/src/store.ts) | A project has a path-based key. Export and deletion cover its data folder (31). | A second source folder has no shared review history by itself. |

**Check before stage 1.** With invented data at CX2, set “met” and then judge
a finding as “holds”. A new answer with no findings after a file change leaves the confirmed
finding marked as earlier and stale. It still blocks “met”. The same sequence with an open
finding removes it from the working list. Changing “holds” to “does not hold” on the
original basis brings back the earlier “met”. This fits the current meaning of the
verdicts. A later fix therefore needs a separate action.

## Product decisions

The highlighted rules correspond to [decision 94](decisions.md#94-review-states-and-findings-in-a-follow-up-review).
The following paragraphs explain them and propose implementation details.

### 1. When is a review state captured?

**Manually with a name and automatically whenever “may go” or “may not go” is recorded.**

Manual capture is available even before classification (95). A refusal is an important reference for the
next delivery. Opening still updates only the last visit. Withdrawal is a later action.
The state at the time remains readable.

### 2. Where does the viewer get the earlier text?

**Use earlier source from local Git or a second folder only if the hash matches. Otherwise
show file changes only. Keep no extra source copies.**

Check the local Git content belonging to the state or the same relative file in a second
folder chosen explicitly. Use that folder only as a source for comparison. It inherits
neither verdicts nor the project key. If a local change was never committed or preserved
elsewhere, the earlier text may remain unavailable.

[git.ts](../../../apps/service/src/git.ts) provides full local object IDs and reads regular files
up to the text limit. Known paths only, no checkout, fetching, filters,
hooks or external comparison programs. Apply the same reading limits to the second folder.
Never load paths outside it, links, submodules or ignored files. Check SHA-256 before
decoding. Show a reason for a mismatch, missing content or binary file in place of a blank
side. Identify changes confined to encoding or line endings as well. Both Monaco panes are
read-only, without save, commands to apply changes or active links.

### 3. When is it the same finding?

**Only a continuing finding ID at a matching point links automatically. New AI observations
and moved places require confirmation.**

Carrying a prior finding forward is no new hit. When linking, show the
point and criterion, earlier and current quotes, hashes, paths, groups and uncertain places
side by side. Title, B number, path, time or similar wording alone are insufficient. If the
point changed meaning, show only a reference to the former finding.

The reviewer can link, keep separate or defer. Each observation has at most one effective
link. Several observations may belong to one finding. All original IDs and B numbers remain
discoverable. Count unresolved candidates separately until decided. Correct a mistaken link by
recording its reversal. Recheck any confirmation relying on that link. Earlier reports retain
their state. Linking transfers no verdict to a new observation.

### 4. What establishes a fix?

**The reviewer confirms a fix with a reason and current evidence.**

This may be a place checked against current content, documented removal
including an examination of remaining callers or external evidence tied to the state.
Under decision 111 one current, sufficient test result for that same point can also
support the fix. The app
checks the binding to files, criterion and evidence version. The reviewer owns the conclusion.
External evidence remains the reviewer's statement. The app executes no project tests.
Another AI answer is optional.

If the evidence or a supporting file changes or the link is reversed, mark the confirmation
stale and reassess its effect. Show a new observation as a possible recurrence. A confirmed
link and human judgement that the issue persists establish recurrence. The previous fix
remains visible.

### 5. When does “holds” cease to block the point?

**Confirmation lifts only the block from that finding. The earlier “holds” remains
recorded. “Met” requires a new point verdict.**

Other confirmed findings keep their effect. Without a valid
fix the current rule still applies, including the reasoned exceptions “not applicable” and
“residual risk accepted”. A subsequent “met” requires a new individual verdict, even if the
file hash is unchanged. Confirmation cannot reactivate a previous “met” or allow bulk
confirmation. The former verdict remains visible. An explicit “not met” stands until the
reviewer changes it.

The core needs one shared function for effective confirmed findings and a comparison of the
fix revision against the latest individual verdict. A stale confirmation restores the block
at a point still in force. If the point leaves the plan, the record stays historical.
Changes to this effect form part of the closing decision's basis. This would extend 36 and 92.

| Sequence at a mandatory point with no exception | Effect on “met” |
| --- | --- |
| P was “met”. Two findings were subsequently confirmed. | Both block the point. |
| A new answer mentions neither. | Both blocks remain. |
| The reviewer confirms a fix for the first. | The second still blocks the point. |
| The reviewer also confirms the second fix. | “Met” is available again. The earlier verdict still does not count. |
| The reviewer sets “met” again. | P counts while its basis holds. Closing remains a separate decision. |
| Evidence for the first fix is withdrawn. | The first block returns. The second fix still holds. |

### 6. What carries forward into the next review?

**Valid point verdicts continue to count. The follow-up review requires its own closing decision.**

This applies even on identical code. The old decision stays with its
state. Simply comparing states has no such effect. Show the rule holding, an undecided
current cycle and an earlier decision separately. A reference A gives context. A cycle based
on A uses the current verdicts and never restores outdated verdicts from A.

## Comparing states and starting a follow-up review

A **review state** records the files read, the standard and the results available for one
project. It can have gaps. The **working state** is the mutable view from the most recent
read. The app shows when it was read. A **comparison** reads two states of one project in a
chosen direction. A **follow-up review** is the work starting from a deliberately chosen
reference state. It may include many rounds of questions (84), file groups (90), runs with
consumption limits (89) and manual checks.

1. On the status page, offer a separate comparison beside the changes since the last open.
   The reference is on the left. The working state or another saved state is on the right.
   Name, date, short ID and decision at the time distinguish states with identical names.
2. The summary separates **project changes**, **changes to the standard**, **impact on the
   review** and **findings**. Each reason leads to the point and from there to the file or
   evidence. Going the other way shows which points rely on a file.
3. Starting a follow-up review pins the reference and lists the affected points and gaps.
   The reviewer selects the work to do now. The full mandatory plan remains visible. Looking
   at another comparison leaves the reference in place. To switch, close or explicitly end
   the current cycle and record the outstanding work.
4. A new answer, a manual check and a verdict are separate steps. The existing estimates,
   model limits, prompt preview, confirmation and run budgets govern AI questions. Use whole
   current questions or groups. A comparison sends neither earlier source nor notes to a model.
5. The comparison of two saved states is read-only. Comparing A with C compares the endpoints
   directly. The history also shows the intervening steps in B. Swapping the two sides leaves
   the history and verdicts untouched.

### What changed and what follows

The [dependency matrix](dependency-matrix.md) remains the basis. For each row the core returns
the values on both sides, a reason code, affected IDs and provenance. An unknown side is
explicit throughout.

| Comparison | Effect on the follow-up review |
| --- | --- |
| Path, hash of bytes read, readability, selection in scope | Distinguish added, changed, unchanged and removed from deselected, unreadable and previously unknown. Only report removal when established. A Git change alone invalidates no verdict. |
| Same hash at another path | Removal and addition when checking validity. Show a possible move, listing all candidates when there are copies. |
| Facts, imports and outward effects | Include new supporting files before any display limit. MI2 covers the complete import graph. A neighbour reachable by import is a lead to inspect. A verdict goes stale only if its actual basis changes. |
| Guidance text, selection at GD0, acceptance or question changed | Separate notice about the changed standard. Compare acceptance, GD points and the requirements sent for UB and DO separately. Weaker guidance is no evidence of a fix. |
| Classification, target catalogue, position, mandatory set | Show S13 and renewed confirmation separately. List added, former and changed points. Retain unaffected points under 92. |
| Documentation selection, package gap or test basis changed | Check each point's own selection and reading limits even outside code scope. A changed rule outcome can make the decision stale. |
| New AI answer, changed external evidence or new comment | Separate a later deviation notice, an evidence change under 92 and the actual comment or triage context under 93. |
| Older standard or evidence missing | Show as unchecked with a reason. Never backdate a current value. Unknown earlier scope prevents a full account of added files. |

There are two distinct comparisons. The difference A → B explains the changes since A.
A verdict in B is checked against **its own** stored basis. Identical file lists cannot
revive a verdict that was already stale in A. A new verdict set after the change in B
may already count.

## From the first observation to rechecking

An **observation** is one original claim with its origin, cited place and quote check.
A **finding** connects its observations over time. An **entry** records an action or result
and the basis it used. Even a valid answer with zero findings creates a record of the
check. It adds no observation.

| Independent dimension (72, 73) | Example | What it establishes |
| --- | --- | --- |
| Execution | G1 answered, G2 held at the run limit | Only the call for G1 completed. ainalyxr executes no project code. |
| Evidence | Quote confirmed at the cited place, found elsewhere or unverified | In the first case the wording at the stated place was checked. The conclusion remains an AI claim. |
| Handling | Link proposed, accepted or rejected, fix submitted for verification | The work is traceable. A proposal leaves the finding unchanged. |
| Decision | Reviewer recorded “holds” with a date | Applies to that finding on its basis. Point verdict and closing decision are separate. |

A missing value stays unknown. Cancelled, discarded or failed calls provide no finding
comparison. The existing answer rules apply. The [countercheck](countercheck.md) records
the AI contradiction and citation check separately (98). “Does not hold” judges the original claim.
“Fix confirmed” records that a valid finding was remedied later.

### Establish coverage first

Determine today's task for each point. Use the required files for whole questions, today's
file sets for groups and the documentation for DO. For each task show execution, the files
used and their hashes, standard, stated omissions and origin of the result. For manual checks,
the reviewer records what was inspected and the limits. Simply opening a file does not count.

- **Rechecked** requires a completed check in this cycle on the right basis. A previous
  answer that still applies appears separately as “still current”.
- **Partially checked** names missing groups, files not sent, cuts and aspects explicitly
  left out. Compare regrouped files by their membership. An earlier whole answer cannot fill
  a group gap.
- **Not rechecked** gives the reason, such as deselected, pending or cancelled. If the data
  needed to tell are missing, coverage remains **unchecked**.
- **No longer applicable** describes a former point outside today's plan. Its decision stays
  in the history. Leaving the plan is no evidence of a code change.

“Not found again” requires a new check covering **this** finding under the relevant standard
and in the right area. This includes the old locations or their confirmed successors and
the context they need. If the area cannot be narrowed down, require the entire current
point. Report any gaps, uncertain answer, changed guidance or unresolved candidates.
An empty list alone is insufficient, as is the absence of a file. A current positive
observation remains visible even if other areas were missed.

### Example report

An invented application with network access. A was the first delivery, B a revision.
Other mandatory points are omitted here.

| Finding | Evidence in the A → B comparison | Account in B |
| --- | --- | --- |
| B1 · CX2 | The reviewer verified removal of an unauthorised outgoing connection at the changed caller and confirmed the fix with a reason. | Fix confirmed. The point verdict is a separate step. |
| B2 · RE1 | A new observation about the same missing error handling in a moved file was linked. The reviewer confirmed the problem persists. | Still present. Both locations remain associated with their respective states. |
| B3 · DF1 | The new check covered the earlier data path. No new observation or unresolved candidate. | Not found again. The earlier “holds” remains effective. |
| B4 · RE2 | A first observation of a different problem awaits judgement. | Newly reported. When the problem began is unknown. |
| B5 · MA1 | Only G1 was repeated. This finding concerns G2. | Not rechecked. MA1 as a whole was partially checked. |

The report distinguishes **four earlier findings** and **one new finding**. A second
observation of B2 counts among observations and only once under the finding. Each earlier
finding has one outcome row, even with unknown coverage or a former point. Open candidates
are separate. Notices about changed guidance and the full list of points not rechecked stay
accessible from a filtered comparison. The release rule covers all current mandatory points.
These five rows alone say nothing about release.

## Proposed architecture

### Data and identity

| Object | Contents and lifetime |
| --- | --- |
| `ReviewState` | Immutable ID, project ID, name, trigger, time, schema and rule version, language, last included revision, references to manifest, standard and result at that time. The name is for display only. |
| `FileManifest` | For each known relative path, available SHA-256 of bytes, text readability, role and selection plus known reasons for reading gaps and omissions. Overall limits and optionally the full local Git object ID. |
| `ReviewStandard` | Classification with confirmation and answer fingerprint, protection need, threat assumption, target key, catalogue hash, position, guidance selection and acceptance. Applicability, mandatory status, criterion, supporting files and relevant facts for each point. |
| `ReviewResult` | Answers and verdicts with their own bases, validity and reasons at the time, rule outcome, decision and limits. Reference immutable content. Never rely on later replacements in `review.json`. |
| `ReviewCycle` | Own ID, reference state, starting revision, selection and end. The reference determines what to compare. The starting revision determines what happened in the cycle. |
| `Finding` | Stable finding ID within the project, B number, original point with its criterion and first observation. Further links are derived from history up to the target revision. |
| `Observation` | Unique ID, original B number and origin from answer, group or comment, point, criterion, claim, original places, quote checks and hashes at the time. |
| `HistoryEntry` | ID, increasing project revision, time, cycle, kind, affected IDs, basis at the time and required reason. Links, corrections and withdrawals add entries. |
| `Coverage` | Expected and actually checked sets per task, origin, omissions and reason for stopping. Call and result refer to the same task captured in advance. |

**Content** and **identity** of a state are independent. Two decisions on identical files
have different IDs. Identical immutable content may share storage. To compare values the core
sorts sets and object keys independently of locale, preserves meaningful order and distinguishes
missing from empty. The service hashes the versioned representation. Translated messages,
display order, abbreviated Git references and filenames alone cannot identify a state. If rule
versions cannot be compared, the old assessment remains readable and the difference unknown.

### Ownership of the rules

- **[Core](../../../packages/core/src/review.ts)**. Reuse the comparisons in `reviewOf`,
  `basisOf`, `verdictChanges`, `decisionChanges` and [review-basis.ts](../../../packages/core/src/review-basis.ts)
  as shared pure functions. Return reason keys and parameters.
  `compareStates(left, right)` compares endpoints, `coverageOf(cycle, tasks, entries)`
  determines coverage and `findingHistory(entries, revision)` returns history up to a
  chosen revision. The current release rule stays in `reviewOf`. Display, individual verdict,
  bulk confirmation and closing use the same effective findings.
- **[Service](../../../apps/service/src/project.ts)**. A separate store coordinates all open
  instances of the same project. It reads complete bases, validates IDs and revisions and
  stores changes together with their entries. This includes `withAnswers`, `withGroupAnswers`,
  `withHint` and withdrawal of a hint. Starting to record history only at the next closing
  decision would be too late.
- **[Both hosts](../../../apps/service/src/application.ts)**. The same application operations
  over HTTP and the [desktop contract](../../../apps/desktop/src/contract.ts).
  The window receives only the chosen data. No file system access or new port.
- **[UI](../../../apps/ui/src/app)**. Angular displays the comparison incrementally. Page file
  lists and histories, request a line comparison only for the selected file. Discard outdated
  responses after a change of project, state or file. A shared view model supplies the check
  sheet and PDF in both languages.

### Service boundary

Proposed operations under `/api`. The service binds each request to the open project.
Responses identify the revision used. Writes also require the revision shown to the
reviewer and a unique operation ID.

| Operation | Contract |
| --- | --- |
| `GET /states`, `POST /states` | List summaries or capture a named state from the checked working basis. |
| `POST /compare` | Two state IDs or one ID and a working revision yield changes, impact and limits. Read-only, no change to `besuch.json`. |
| `POST /compare/file` | A comparison ID and file index yield verified text or a reason per missing side. No arbitrary paths or Git expressions from findings. |
| `POST /cycles` | Start a cycle with a fixed reference or explicitly end it. Resuming loads the same cycle. |
| `GET /history`, `POST /history` | Read history up to the target revision or validate a typed action to link, recheck or correct. The service creates the entry itself. |
| `POST /review`, `POST /check`, `GET /report` | Extend existing operations for verdicts, checks and reports. Comparing states starts no job. |

### Consistency and storage

1. **Read.** Bring the files read, the gaps and stored results together. Show missing
   classification and pending work. Before capture, recheck relevant selection, file hashes,
   catalogues and revision. If different, name affected paths and require a fresh read. A file
   system without snapshots cannot guarantee a common instant across files. The state attests
   to the bytes read and the period of the read.
2. **Write.** Under a project-wide write lock, check the expected revision. A second host
   using the same data folder must observe the same lock. Report concurrent changes as
   conflicts. Repeating an accepted operation ID with the same payload returns its result.
3. **Publish.** First write and verify immutable content-addressed objects under
   `historie/objekte/`. An extended `review.json` holds the working review and a reference to
   the last valid history entry with the state index. One atomic rename publishes both.
   A closing decision and its state succeed or fail together. A state never references the
   file publishing it.
4. **Late answers.** Bind work to project, cycle, point, criterion and files actually sent.
   Recheck before accepting. A late answer belongs to its original task and cannot fill a
   new gap. Discarded answers remain exclusively under `verworfen/`. Cancellation records
   only the outcome.
5. **Recovery.** Use only complete objects reachable from the valid reference. Exclude orphaned
   files from export after a crash. Report unknown schemas, hash mismatches and missing entries,
   and refuse changes relying on them. Never overwrite damaged history with an empty review.

**Migration.** The service reads both legacy `review.json` and the new format. On the
next review change or state capture it records the existing results as the first revision.
The `legacy` marker indicates unknown earlier history. The old `readReview` rejects the
new format. The project list understands both formats. The scan for the earliest project
language skips history. The [upgrade test](countercheck.md) with the service
built from `1c43114` also checks writes from the earlier version. Installed app packages remain untested.

**Retention.** Keep only the result data needed for comparison. Structured test evidence
follows the output limits in decision 111. For external evidence retain
only presence, point ID and a version key advanced on change or removal. Removed evidence text
must never reappear via history, PDF or ZIP. The current statement stays at the point. No
copies of prompts, credentials or environment files. Results may contain quotes. Warn at
export, include committed history and checksums, exclude temporary files. Project deletion
also covers history (31). Show scope and storage used beforehand.

## Delivery and acceptance

| Order | Deliverable | Acceptance cases using invented data |
| --- | --- | --- |
| 1 | Shared comparison reasons in the core and versioned storage | Distinguish A and B with identical files, different verdicts and the same name. An already stale verdict remains stale. Old data without a basis stay unchecked. |
| 2 | Write states and history together, including previously replaced open findings | Two answers between A and B, a switch from whole to grouped questions and a withdrawn comment hint preserve all origins. Double submission, concurrent windows, a full disk and an interrupted write yield at most one complete closing decision. |
| 3 | Read-only comparison with impact and line view | New network call, changed meaning of a GD question with the same ID, changed TE4 target, unchanged EN2, deselected documentation, duplicate files and missing Git content. No substitute text on a hash mismatch. |
| 4 | Follow-up review, links and fixes | Check B1 through B5 above. Also two confirmed findings at the same mandatory point, a reversed link, evidence changed later, a recurrence in C and a verdict renewed in B. A remains unchanged. |
| 5 | Summary, check sheet, PDF, export and deletion | Cancellation, omitted group, stale answer after a project switch and missing history objects stay visible. No removed evidence text in report or export. Identical reasons and counts in German and English. |

Use table-driven tests for the core, the [stand-in client](../../../apps/service/test/stand-in.mjs)
for storage and jobs and [desktop acceptance](testing.md#desktop-acceptance) for the visible
workflow. The steps describe development order. Expose saved states in the UI only once the
corresponding observations are reliably preserved. Summarising multiple findings and
package import remain separate requests (72).

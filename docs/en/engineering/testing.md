# Testing

[English](testing.md) | [Deutsch](../../de/technik/tests.md)

```shell
pnpm test
```

checks the shared interface types first and then runs Vitest in each package.
[Desktop acceptance](#desktop-acceptance) has its own command.

## Build and packaging

The [UI tests](../../../apps/ui/test/viewer-build.test.ts) reject a
missing, duplicate or embedded DOMPurify copy and licence text under
a different package name. The [packaging tests](../../../apps/desktop/test/packaging.test.ts)
simulate a successful process with no new result, an older app, empty
files and missing notices. Test data is invented.

For the [build trial](../build-from-source.md) install from the frozen
lockfile in a fresh directory per Node version. Check the executable,
signature and files in `Contents/Resources/licenses/` after packaging.
To compare packaged applications on the same Mac, run in each copy.

```shell
shasum -a 256 build/desktop/ainalyxr-darwin-arm64/ainalyxr.app/Contents/Resources/app.asar
```

This comparison covers the archive. The ad-hoc signature and Electron
runtime are outside it.

## Verdict support

[UI tests](../../../apps/ui/test/verdict-help.test.ts) cover separate drafts,
preview, conflicts, evidence requirements and the read-only closing review.
[Core tests](../../../packages/core/test/review.test.ts) check the need for
a fresh decision after changing a finding reason. [Desktop acceptance](../../../apps/desktop/test/acceptance.ts)
covers preview in the write protection case, concurrent edits and separation
of private reflections from adopted reasons in the journal and PDF.

## Help at a check point

[Editorial tests](../../../apps/ui/test/handbook.test.ts) check all 41 fixed
IDs, GD0, the general GD and EN methods, all classification questions and
eight other decisions against the catalogue and in both languages. They
compare the [review matrix](hilfen-pruefung.md) with the topic list and match
the questions and criteria in the long examples against the core. They
check evidence hints, exercise fields, translations, separate solutions and the rejection
of duplicate sections or solution rows in the five long workshop examples. The [service test](../../../apps/service/test/flow.test.ts)
checks a different project, a wrong hash, same-length changes and missing
files. Desktop acceptance covers search without a project, returning focus
to a visible topic in its expanded group, all 44 topics with their solutions
and evidence hints, opening S5 without confirming it and returning
to GD1 and EN2. It also checks the external test hint in Apply at TE3. It also checks an MI3 draft note, keyboard navigation into the viewer, a change during
reading, focus return and refusal to reopen the changed location. Assessing
how well new reviewers understand the help still requires [user testing](erprobung.md).

## Journal and output boundaries

[Presentation tests](../../../apps/ui/test/point-help.test.ts) cover MI3 endpoints
and purpose, the kind of outward effect and the AI assignment at UB2.
[Core](../../../packages/core/test/review-support.test.ts) and
[service](../../../apps/service/test/support.test.ts) cover versions, multiple
targets, partial answers, retries, conflicts, legacy data, corruption, historical
cutoffs, print checks and ZIP. A note changed during the read stops output
even if the journal revision stays the same. [Failure tests](../../../apps/service/test/review-history.test.ts)
simulate a full disk and a withheld handover. Desktop acceptance prepares
fictional entries via internal storage. It checks explicit retrieval of private
history, the check sheet and PDF output before and after withdrawal in both
languages. PDF text checks require `pdftotext`. Desktop acceptance also records
a statement and a question, cancels quit with a draft open and checks
clarification, renewed confirmation and output without private text. Service
tests cover individual and bulk verdicts, S5, new versions, reassignment
of lost targets and sharing restrictions while queued. The
[review requests](../../../apps/service/test/review-questions.test.ts) account
for earlier AI statements in documentation checks as well.

## Interfaces

[The type check](../../../apps/ui/test/contracts.ts) uses the current sources of
the service, core and UI. It checks required fields in the project summary, file
view, overview, work instructions for contradictions and report. It also checks
for specific fields that must stay out of the history and report. For example, a state manifest in the history
or source text in a report comment fails the check. For legacy call metadata and
individual model payloads typed as `unknown` in the service, it only checks for
the presence of the fields.

[The web request tests](../../../apps/ui/test/review-api.test.ts) cover multiple
selected files, a closed project and the error message for an expired comparison.
They replace `fetch` and require no server.

## What is tested

- **packages/core**: the domain rules directly: scope and folder rule, facts and
  name lists, answer checks (form, cited places, quotes), classification and
  mandatory rules, verdicts, unremarkable, release rule, staleness, statements and
  acceptance, catalogue reading (every refusal), picture and route comparison,
  prompts in both languages (limits, answer-form keys, the injection sentence).
- **apps/service**: the application function end to end against temporary
  project folders and a temporary data folder, with a stand-in client
  (`apps/service/test/stand-in.mjs`) that answers by recognising the prompt. No
  test calls a real model. Covered: opening, triage, overview, parts, staged
  summary, comments, check-point questions, splitting the guidance, discarding,
  cancelling, the two-call gate, export and delete, languages, settings, secrets.
- **apps/ui**: the plain-TypeScript logic beside the components (next step,
  sheet, report, layout, notes, split, projects …).
- **apps/desktop**: the security helpers and the contract between window and host.

[Review state tests](../../../apps/service/test/review-history.test.ts) cover older data,
competing windows, repeated operations, simulated disk exhaustion and damaged history.
Further tests trace replaced findings, withdrawn hints, late answers and ZIP contents.
Desktop acceptance saves before classification, checks both closing decisions and reads
finding history up to a selected state after reopening.

[Core cases](../../../packages/core/test/review.test.ts) for follow-up reviews cover
two findings at one mandatory point, removal with callers and withdrawal of evidence.
[Service tests](../../../apps/service/test/review.test.ts) cover recurrence in a third
state, late answers and reopening. They also distinguish a moved observation from a
new finding and an actual removal from a file now ignored by Git. The [group test](../../../apps/service/test/check-groups.test.ts)
repeats only one of two groups. Desktop acceptance records a manual check, ends the cycle
without a decision and confirms a fix followed by an individual point verdict.

The [report case](../../../packages/core/test/review.test.ts) covers five findings,
six observations, a pending association and switching between whole and grouped
answers. [UI tests](../../../apps/ui/test/cycle-report.test.ts) cover selection
and switching projects. Desktop acceptance compares an active and an earlier
cycle in the overview, check sheet and printed PDF in German and English. Service
tests cover [ZIP and deletion](../../../apps/service/test/review.test.ts),
[missing history objects](../../../apps/service/test/review-history.test.ts) and
[refused deletion](../../../apps/service/test/store.test.ts).

## Review states and follow-up reviews

The [service history tests](../../../apps/service/test/review-history.test.ts)
also exercise changes between reads.

| Case | Expected outcome |
| --- | --- |
| A job finishes during a closing decision | The automatic state and cycle result agree on pending jobs in that cycle. |
| Overview claims change with identical files and timestamp | A stale window cannot save a state on the previous basis. |
| Saved project settings become unreadable or disappear | Neither a new state nor a decision enters the journal. A newly opened project still permits immediate capture. |
| One journal read fails | The summary reports the error and shows no verdicts. The next successful refresh restores them. |
| An earlier closure is selected during a later review | The report retains the original result, including after the later cycle ends. |

## Opening projects and concurrent edits

- [Opening projects](../../../apps/service/test/project-session.test.ts) covers
  absent, damaged and foreign settings, a project switch during a write,
  edits from two tabs and conflicts on individual notes. A queued triage
  stops on a project language conflict. If another window changes only
  the threat assumption, triage continues and preserves the new setting.
- [Cancellation](../../../apps/service/test/cancel.test.ts) uses stand-ins to
  check language binding while queued, when a slot opens, during model loading
  in LM Studio and when the Codex probe refuses the client.
- [History](../../../apps/service/test/review-history.test.ts) simulates a full
  disk while saving the language and replacing the visit comparison.
  [Tools](../../../apps/service/test/tools.test.ts) covers an explicit decision
  to include a tool again in a second window.
- [Desktop acceptance](../../../apps/desktop/test/acceptance.ts) changes a note
  while its editor is open and checks the warning, draft and file in both
  languages. [Two hosts](../../../apps/service/test/review-hosts.ts) additionally
  test stale deletion and a concurrent change to the review frame.

## Changes during a read

Tests inject changes between reads and check the automatic rebuild and the stop on a second change (103).

| Case | Expected outcome | Test |
| --- | --- | --- |
| Both attempts encounter changes | Summary and report stop after two reads and explain why. | [Review history](../../../apps/service/test/review-history.test.ts) |
| A request specifies the project, revision and review basis | The rebuilt result is readable. Printing requires a fresh request (109). Replaying the outdated request fails. | [Service](../../../apps/service/test/store.test.ts), [UI](../../../apps/ui/test/cycle-report.test.ts) |
| Another window edits GD0 | A draft edit allows an unrelated verdict. Acceptance or exclusion blocks the verdict from the earlier view. | [Guidance](../../../apps/service/test/statements.test.ts) |
| The first job binds the project language | The summary still lists the job. The UI continues watching started jobs after a failed refresh. | [Service](../../../apps/service/test/review-history.test.ts), [UI](../../../apps/ui/test/notices.test.ts) |
| A new overview arrives and classification is then withdrawn | The summary never combines the earlier overview with the later classification. The report also detects withdrawal. | [Review history](../../../apps/service/test/review-history.test.ts) |
| The selected cycle ends and another starts | The selected outcome stays distinct from the new live cycle. | [Review history](../../../apps/service/test/review-history.test.ts) |
| The selected target catalogue changes | Summary and review basis use the same catalogue. | [Classification](../../../apps/service/test/classification.test.ts) |
| Another window excludes a guidance file | File list, GD0 and review basis agree. | [Guidance](../../../apps/service/test/statements.test.ts) |
| A contradiction is marked immaterial | The report includes the mark and disables copying the corresponding instruction. | [Work instructions](../../../apps/service/test/fixes.test.ts) |

## Overview and classification

| Case | Expected outcome | Test |
| --- | --- | --- |
| Two windows confirm S2 and S3 concurrently | Both confirmations survive reopening. | [Service](../../../apps/service/test/classification.test.ts) |
| A stored answer or binding is damaged | The classification starts empty. The project list shows no fixed classification. Reading leaves the file unchanged. | [Core](../../../packages/core/test/classification.test.ts), [Service](../../../apps/service/test/classification.test.ts) |
| One file changes and `constructor` and `toString` are added | Overview, classification and report show one changed and two previously uncovered files. | [Coverage](../../../apps/service/test/classification.test.ts) |
| Empty scope in the English UI | The refusal is in English and no job starts. | [Language](../../../apps/service/test/i18n-service.test.ts) |
| Another start during preparation or while a group runs | Preparation runs once. During the call the second start returns the existing job. | [Stages](../../../apps/service/test/synthesis-stages.test.ts) |

## File comments and follow-up questions

| Case | Expected outcome | Test |
| --- | --- | --- |
| A claim changes or another answer arrives after the preview | The app requires fresh confirmation. No job starts. | [Context](../../../apps/service/test/context.test.ts), [follow-ups](../../../apps/service/test/followups.test.ts) |
| The selected statement contains a possible key | The call is held for release. The message names only the location. | [Held calls](../../../apps/service/test/held.test.ts) |
| Two processes ask about the same comment | The same anchor is reserved. Questions about the whole comment and a section can run concurrently. Both answers survive. | [Desktop and web service](../../../apps/service/test/review-hosts.ts) |
| Damaged history or interrupted write | Unreadable history stays untouched. No view counts temporary comments. | [Follow-ups](../../../apps/service/test/followups.test.ts), [context](../../../apps/service/test/context.test.ts) |

## Contradictions and work instructions

- [Core](../../../packages/core/test/fixes.test.ts) covers missing evidence,
  incomplete bindings of earlier marks and unreadable marks.
- [Service](../../../apps/service/test/fixes.test.ts) covers concurrent marks,
  outdated confirmations, different overviews with the same timestamp, selection
  notes changed in a second window and legacy data. A possible key in the GD0
  note holds the call. A key outside the code excerpt does not.
- [UI](../../../apps/ui/test/fixes.test.ts) checks grouping after a mark and prevents
  copying an instruction replaced since it was displayed.

## Review comparison test matrix

| Case | Expected outcome | Test |
| --- | --- | --- |
| Reading gap, different path, identical copies, identical finding text | No inferred removal, match or fix | [Core](../../../packages/core/test/comparison.test.ts) |
| New network site, deselected documentation, changed evidence | File references, no earlier evidence text | [Review](../../../apps/service/test/review.test.ts) |
| New undecided Markdown file after acceptance | GD0 and the PDF name the file. A file in a subfolder leaves acceptance current. Unchanged statements retain their verdicts. | [Guidance](../../../apps/service/test/statements.test.ts), [Desktop](../../../apps/desktop/test/acceptance.ts) |
| Excluded analysis tool | No build file reaches triage. Even a deeper area in the plan cannot bring the files back. A review state can be saved immediately after opening a project with a newly recognised tool. | [Tools](../../../apps/service/test/tools.test.ts) |
| Malformed triage reply | An invalid send decision invalidates the entire answer. Scope and previous plan survive. | [Plan](../../../packages/core/test/plan.test.ts), [Service](../../../apps/service/test/tools.test.ts) |
| Scope in two windows | Independent edits and simultaneous new notes survive. An outdated triage preview cannot authorise sending. | [Tools](../../../apps/service/test/tools.test.ts), [Context](../../../apps/service/test/context.test.ts) |
| File selection | Imports and local facts follow the scope. Documentation has its own rules. Guidance sent through GD0 does not appear as a plan gap. | [Scope](../../../apps/service/test/scope.test.ts) |
| Scope during triage | Edits survive in the same and a second window. The preview names omitted build files. A click applies the plan. The PDF retains the reasons for deliberate exclusions. | [Context](../../../apps/service/test/context.test.ts), [Desktop](../../../apps/desktop/test/acceptance.ts) |
| GD0 in two windows | Independent file decisions survive. The summary and file view agree on roles and scope. A triage plan that has become stale needs confirmation before changing scope. A stale confirmation or late split cannot overwrite a correction. | [Guidance](../../../apps/service/test/statements.test.ts) |
| Damaged guidance data | Invalid GD counters, inconsistent decisions and incomplete runs are refused. | [Split](../../../packages/core/test/statements.test.ts) |
| Different question with the same GD ID | Only affected verdicts and answers become stale | [Guidance](../../../apps/service/test/statements.test.ts) |
| S13, new TE4 target and changed EN1 rule | EN2 stays current | [Classification](../../../apps/service/test/classification.test.ts) |
| Fourth successful comparison, refused request, reopening | Only the last three successful comparisons in the same instance can load text. | [Service](../../../apps/service/test/comparison.test.ts) |
| Earlier commit, another folder, wrong hash, link, binary file | Only matching regular text, no new visit | [Service](../../../apps/service/test/comparison.test.ts) |
| Same bytes, changed selection or outstanding groups | Impact stays visible | [Interface](../../../apps/ui/test/comparison.test.ts) |
| Two decisions, swapped sides, changed guidance and local text source | States unchanged and read-only Monaco comparison in both languages | [Desktop](../../../apps/desktop/test/acceptance.ts) |

## Findings and counterchecks

[Question preparation](../../../apps/service/test/review-questions.test.ts) can be
tested without opening a project. Tests compare preview and call, separate
documentation from code and check group membership. The
[group tests](../../../apps/service/test/check-groups.test.ts) check that a potential
key in the second group holds the entire selection before any call starts.
[Verification before saving](../../../apps/service/test/open.test.ts) also covers
changed binary files and new read gaps.

The [core tests](../../../packages/core/test/challenge.test.ts) cover required fields,
malformed quotes and separation of contradiction and evidence. The
[service tests](../../../apps/service/test/review.test.ts) check file selection,
reviewer data, cancellation, discarded answers and an entire cycle during an active
call. Desktop acceptance checks confirmation, mandatory reasons and PDF content in
both languages. Additional [acceptance runs](countercheck.md) for upgrades, concurrent
hosts and large histories run separately.

## Jobs and reports

| Case | Expected result | Test |
| --- | --- | --- |
| A selected file has been removed | The report lists the missing selection once and marks the earlier call stale. | [Report](../../../apps/service/test/report.test.ts) |
| Two jobs finish together in two open instances of the same project | The log and totals include both calls. | [Usage](../../../apps/service/test/usage.test.ts) |
| Project switch with identical files | Confirmation for the first project cannot launch a call for the second. | [Projects](../../../apps/service/test/store.test.ts) |
| Same part names with different assignments or a changed GD0 note | Resuming is blocked. Reviewer notes and plan hints alone leave the request unchanged. Older runs without evidence remain visible. | [Context](../../../apps/service/test/context.test.ts) |
| Scope or classification changes while waiting | The obsolete question is never sent or charged. An independent answer and a manual checkpoint allow the next group to proceed. | [Context](../../../apps/service/test/context.test.ts), [Groups](../../../apps/service/test/check-groups.test.ts) |
| Changes within a batch (102) | Unchanged group questions proceed, including after an unrelated GD0 draft edit in another window. Changing part assignments stops every waiting part in the shared overview preview. | [Groups](../../../apps/service/test/check-groups.test.ts), [Context](../../../apps/service/test/context.test.ts) |
| Extra provider preparation | The last check runs after local model loading and after Codex preparation. The test server also receives an unload request after refusal. | [Local test server](../../../apps/service/test/cancel.test.ts), [Codex stand-in](../../../apps/service/test/codex.test.ts) |
| Same secret location with different surrounding material | The earlier release cannot authorise the call. | [Context](../../../apps/service/test/context.test.ts) |
| Cancellation just as a queue place becomes free | The client receives no call. The place is released and usage stays unchanged. | [Cancellation](../../../apps/service/test/cancel.test.ts) |
| Two windows resume the same run or one dismisses it first | At most one resumption succeeds. A dismissed run cannot be resumed. | [Runs](../../../apps/service/test/runs.test.ts) |
| A part finishes after the run was dismissed | The result is preserved and the run stays off the list. | [Runs](../../../apps/service/test/runs.test.ts) |
| Dismissing a held run with jobs in another project | The live summary retains language information and the jobs from other projects. | [Projects](../../../apps/service/test/store.test.ts) |

## Test evidence (107, 111)

- [Core](../../../packages/core/test/review.test.ts) covers all eleven T points,
  older verdicts, informing points, shared sources, partial scopes, new files,
  criteria, reading gaps, residual risk, repairs and frozen assessments.
- [Service](../../../apps/service/test/support.test.ts) checks linking, clarification,
  withdrawal, reopening, closing and separate contents of journal, report and ZIP.
- [Form](../../../apps/ui/test/test-evidence.test.ts) checks required fields,
  file selection and versions. Desktop acceptance follows TE3 from free text
  through explicit assessment and combined coverage to the check sheet and
  searches the generated PDF for private example text in both languages.

## Desktop acceptance

In both languages the run checks that the classification side panel
mentions non-applicability with a reason and decisive questions as part
of the release rule. Classification and closing use the same rule text.

```shell
pnpm test:acceptance
```

This builds ainalyxr and runs the [desktop test](../../../apps/desktop/test/acceptance.ts)
in German and English with separate temporary profiles for the
[first review](erstdurchlauf.md) and the remaining cases. The Electron window stays
in the background. The driver uses Angular controls. The folder and save dialogs return
test paths. The actual preload, IPC, service host, persistence and PDF printing run as in the
desktop app. The stand-in client supplies all AI answers. The test only reads the invented
Java sources and removes its temporary folders on exit.

| Change in the test project | Expected result |
| --- | --- |
| Draft in the interview and in Kranich | Cancelling a discard allows editing to continue. Escape in the open reference index returns to its summary. |
| Smallest desktop window at 200 percent zoom | The workspace remains usable and the focused question is unobstructed. Practice tabs do not overlap and a long requirement wraps in the worksheet. |
| File list and return from a check point | The list has one tab stop. Arrows move between entries. Enter and Space return from the point to the list of checks. |
| Search the handbook for deletion | Title, identifier and combined search find the same check. |
| Two identically named Kranich checkpoints | The numbers distinguish them. The earlier index remains limited to the evidence available then. |
| Triage, two parts and synthesis | A comment created before synthesis becomes stale in the open tab as new claims arrive. It can be renewed. |
| Mark after receiving work instructions | Only the affected instruction loses its copy button. The report lists it separately with the reason. |
| Questions before and after renewal | The earlier answer remains visible and marked as earlier. After confirmation the new question reaches the stand-in without the old history. |
| Classify the project, classify, split and accept the guidance | The choice at GD0 changes the note sent along. A new triage provides the baseline for the next checks. |
| Later AI deviation at MA1 | The human verdict remains met. Both the point view and the PDF show a notice. |
| Closing and reopening | Once all mandatory points have been judged, the reviewer can record and withdraw permission to release. The stored refusal and external evidence persist. |
| Remove evidence at TE3 | Verdict and closing decision become stale. The removed evidence is absent from the new PDF. |
| Change rule EN1 and confirm S13 again | EN1 becomes stale, EN2 remains current. |
| Change A.java | Triage, overview, MI2 and the later MA1 answer become stale. The MA1 verdict that predates the answer stays current. |
| Narrow the scope and reapply the plan | Cancelling keeps the scope. Only confirmation applies the suggestion. The plan stays stale. |
| Restore the source and change the README | Triage, overview and GD0 become stale. The report flags the stale plan. |
| Previous storage format without context | The comment and plan are unverified. The report identifies the missing list of texts originally sent. The comment can be renewed even after the decision. |

The test verifies that PDF printing completed. When `pdftotext` is available it also checks
text in the resulting PDFs. Otherwise it reports the skipped text check. Native file dialogs
and an installed package are outside this run. See the [service context tests](../../../apps/service/test/context.test.ts)
for legacy data, changes during a call and edits outside the excerpt limit.

## Rules for tests

- Test behaviour and the failure case. A test that only raises coverage is noise.
- Never call a model. Extend the stand-in instead.
- Never run code of a reviewed project, not even in a test. Fixtures are invented
  projects.
- Texts: a test that checks a sentence checks it in both languages, or checks the
  key, not the wording.

## What is checked by hand

Changes to the interface are looked at in the running app, in the browser host
with a separate data folder (`AINALYXR_DATA`, `AINALYXR_PORT`), without sending
anything to a model unless the change is about that. The desktop app is checked
after `pnpm run package` on macOS.

Report automated checks, manual checks in the app and acceptance by the maintainer
separately. A passing suite does not make the product usable.

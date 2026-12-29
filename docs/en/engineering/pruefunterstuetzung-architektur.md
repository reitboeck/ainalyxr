# Review support architecture

[English](pruefunterstuetzung-architektur.md) | [Deutsch](../../de/technik/pruefunterstuetzung-architektur.md)

**Stage 4 · Architecture proposal, 26 December 2026 · Work packages A through D implemented.**
The product rules are in [decisions 106 to 112](decisions.md#106-subject-guidance-during-review).
The views, data structures, interfaces and delivery steps below are technical
proposals for discussion. The [current architecture](architecture.md) describes
the baseline at `cb7c33e`.

[Prior knowledge](pruefablauf.md) · [Teaching concept](pruefunterstuetzung.md) ·
[Five examples](pruefbeispiele.md) · [Acceptance cases](#acceptance-cases)

## Work package A in the product

[Topics and mapping](../../../apps/ui/src/app/point-help.ts) connect MI3, SE2,
DS3, RE1 and UB2 to [help at the point](../../../apps/ui/src/app/point-help.component.ts)
by exact ID. The app bundles the example file for each language. The handbook
and the point share a [reader](../../../apps/ui/src/app/lesson.component.ts)
with a separately expandable answer. The project catalogue remains authoritative.

“Apply” adds an investigation path and a search of text files in scope to
the existing facts, AI statements and evidence. The read-only viewer opens
above the form. For `POST /api/reading-place`, the service compares the open
project path, file path and SHA-256 with the requested version and reads the
file again for comparison. On return it checks the original location again
(`checkOnly`). A mismatch leaves the original reference visible. Reopening the
project remains a separate action. There is no continuous file monitoring.

Help keeps reading position and form entries in the open window. Before leaving
the handbook for another work page it warns about unsaved entries. Interview and clarification belong to C.
Test evidence belongs to D.

### Walkthrough for a first-time reviewer

Editorial review for someone who can read code. For each topic, find the next
action before revealing the solution, then challenge the likely misconception
with a counterexample. The last column gives fresh tasks for future sessions.
There have been no observations with participants.

| Topic | Barrier and change | What would demonstrate transfer? |
| --- | --- | --- |
| MI3 | The purpose of an L7 connection appeared as another component. The endpoints and purpose are now separate. “Used by” shows imports. Find the call in the code. | One call passes a list of internal columns. The reader shows who would need to make changes if a column were renamed. |
| SE2 | Signing in can look sufficient. The steps distinguish identity, access to the specific record and the decision before the change. | For a bulk import, the reader identifies who is trusted to establish group membership and what remains uncertain without confirmation. |
| DS3 | Empty search results can look like deletion. The guide asks when retention starts and which copies were actually tested. | The test covers primary storage. The reader names the missing archive evidence without assuming the example retention period. |
| RE1 | A missing reply can look like rejection. The guide separates rejection, unavailability and an uncertain outcome. | A restart triggers another attempt. The reader asks for results at both ends, including possible duplicate processing. |
| UB2 | The L2 assignment was missing. It is now an AI claim alongside separate access to GD0. The exercise works without first reviewing the dispatch office. | For an extra export, the reader finds the exact requirement and checks the completeness of the assignment even when the AI supplies an ID. |

[Regression tests](../../../apps/ui/test/point-help.test.ts) cover presentation
of the data. In user sessions record where the reader proceeds independently,
needs a hint or would judge despite missing evidence. Successful navigation
alone cannot establish understanding.

## Work package B in the product

The [core](../../../packages/core/src/review-support.ts) checks structure,
versions and references. Publication order determines open questions and
affected targets. The [service](../../../apps/service/src/review-store.ts)
reads earlier projects without rewriting them. The first confirmed extension
entry publishes schema 3 with the latest extension revision. Records are bound
to the project in existing history objects. Read or validation errors never
result in publishing an empty replacement.

| Access | Content and boundary |
| --- | --- |
| Summary | Counts, affected targets, status and material types per provider. A saved state's timeline shows links open at that time without question wording. |
| `POST /api/support/details` | Explicit local read bound to project, revision and review basis. The explicit ZIP export also includes all published entries. |
| `POST /api/support/output` and report | Affected targets and unresolved effects separately for the working state and selected closure. Only wording approved today for that exact version of the question. |
| `POST /api/report/check` | Before printing or generating a PDF compare contents including file selection, cycle and approval with the prepared report. Live progress and quota are outside report scope. |

## Work package C in the product

The [interview](../../../apps/ui/src/app/interview.component.ts) stays in the
window until explicit adoption. Each preview covers one change. `POST /api/support`
takes a domain command with project, revision, review basis and operation ID.
The [service](../../../apps/service/src/project-support.ts) derives target keys
and comparison values. A new question version requires explicit reassignment
of lost targets. It never inherits a clarification for the earlier target.

[History](../../../apps/service/src/project-history.ts) publishes the question,
effects on verdicts and revision together. At runtime the service compares
the selected basis against the opened state. Saved states retain their open
links as of that time. Renewed confirmation binds the actual frame or
classification value. An interrupted change leaves “may go” pending. Reviewers
must update external information themselves.

[ProjectJobs](../../../apps/service/src/project-jobs.ts) checks material types
for each call after waiting and again under the project lock before binding
the language. For LM Studio a hash of scheme, host and port distinguishes
local endpoints. Account identity remains unknown for command-line clients.
Earlier statements with uncertain excerpts may contain any material type.
Both browser service and desktop must enforce these rules.

The `environment` material type in [decision 118](decisions.md#118-environment-requirements-in-model-requests)
follows the selected EN questions. The service takes the wording from the
review plan, scans it once per batch for possible secrets and assigns it
to every selected group. For follow-ups and counterchecks it is part of
the checked subject. The service binds the preview to the request.
A subsequent change of the applicable standard requires a new preview.
The UI shows the wording as text, including during separate approval
of a possible secret.

The service sets `materialVersion: 2` when creating or lifting a rule.
On replay the core extends older `guidance` rules lacking this version
to include `environment`. Only the effective scope changes. The service
identifies affected active rules in `extendedGuidance` for the UI.
Stored history stays intact.

## Work package D in the product

[Decision 111](decisions.md#111-assessing-test-results-coverage-and-use-as-evidence)
connects shared test evidence with verdicts, clarifications and confirmed fixes.
The service publishes the current evidence and the corresponding journal entry
together. The reviewer explicitly confirms the match with the project state
and overall coverage.

## Stage 5 in the product

[Decision 112](decisions.md#112-guidance-for-the-whole-catalogue-and-user-evaluation)
expands guidance to 44 topics and 24 decisions in the workflow.

- **Check points.** The five extended [workshop examples](pruefbeispiele.md)
  remain. [Short cases](../../../apps/ui/src/app/i18n/en/guides.ts) cover
  the remaining 36 fixed points, GD0 and one general method each for GD
  and EN. Built-in SN points also use the environment method. Only an actual
  point in the open plan can be a navigation target. Two EN points share
  guidance while retaining separate views, questions and verdicts. Solutions
  start closed when switching topics.
- **Workflow.** [Step guides](../../../apps/ui/src/app/i18n/en/steps.ts)
  cover 13 classification questions, three further conditions and eight
  decisions on the frame, scope, sending, findings, verdicts, closing,
  reports and follow-up review. Confirmation controls and existing evidence
  remain at the original step. Guidance cannot trigger a verdict, answer,
  dispatch or clarification request.
- **Reading.** The handbook groups points and filters topics and chapter
  headings. It uses the same local content as the relevant page. Apply
  selects existing AI statements from overview sections by topic. The
  selection offers a starting point and cannot establish completeness.
  The service determines applicability, criteria and mandatory status.
- **Authoring.** Short cases provide a concept and purpose, a pair of
  examples, an inspection path, countercheck, specialist question, transfer
  task and separate solution. German fields type the English texts.
  [Tests](../../../apps/ui/test/handbook.test.ts) compare coverage with the
  catalogue and detect duplicate or missing mappings. Only the reader
  holds the current expansion state. No learning profile or answers are stored.

The [evaluation guide](erprobung.md) provides six pairs of tasks and a blank
observation sheet. The [internal review](hilfen-pruefung.md) covers all 44 topics.
Independent specialist review and observations are pending.

## What the reviewer sees

Support starts at the pending decision. Anyone who already understands the
question can go straight to their own project. Examples are optional. The
handbook also offers topics without an open project.

| Level | Entry and content | Leaving the level |
| --- | --- | --- |
| **Understand** | Beside the question. A short definition, purpose and consequence. For S5, “Does anything stay stored after closing? Consider logs and copies too.” | Collapse or explore further. The answer stays unchanged. |
| **Learn** | Expandable reading area. Example, counterexample, countercheck, exercise and separately revealed explanation. Always marked as fictional. | Keep reading at the same point or move to the project. |
| **Apply** | Use existing facts, AI claims and evidence for this state. Identify paths examined and missing. Raise a substantive question or prepare a verdict. | Return to the original question, line and input. Only an explicit action saves a substantive change. |

### Example view at S5

This sketch shows the view after opening “Apply”. Project details are fictional.
Buttons denote proposed actions.

```text
Classification   ›   S5   Does the application keep data permanently?
Previously confirmed   No                  Recheck required

Understand       Learn       [Apply]

In this project
  Read          versand.ts · line 48 · possible write
  AI claim      L8 mentions a notification log · inspect location
  Open          Does the entry survive a restart?

Effect of the previous answer
  DS1 and DS3 are absent. When S4 is yes, DS2 also depends on S5.
  Reconfirm or change S5 before “may go”.

[View location]   [Edit question]   [Back to classification]
```

A possible write establishes neither duration nor purpose. “View location”
opens the read-only viewer. The classification page retains its input.
“Edit question” previews affected decisions and effects on previous verdicts
before saving. The app neither selects yes nor prematurely declares DS3
applicable.

### How support fits existing pages

| Location | Offer | What stays in place |
| --- | --- | --- |
| First project and frame | Offer the local interview. Review answers, assumptions and unresolved details side by side. “Later” returns to the ordinary frame. | Optional interview, no preselection. Frame and sharing rules apply even when skipped. |
| Preview and possible secrets | Explain recipients, material categories and the reason for holding a request. Offer local clarification. | Full preview and separate release of possible secrets. |
| Triage, overview and scope | Show which conclusion a gap limits. Jump to an existing file or requirement. | Warnings for stale plans, omitted parts and manual selection. |
| Classification, GD0 and target catalogue | Preview which points appear, disappear or become mandatory before confirmation. | Only existing domain rules calculate the effect. Reading never means acceptance. |
| Point, finding and viewer | Switch between question, evidence and code at the same location. Offer human clarification and AI follow-up separately. | Independent finding and point verdicts. No new kind of model call. |
| Status, closing and check sheet | Group questions by effect. Jump from a missing prerequisite to the affected choice. | The existing next-step bar remains the common navigation. A block still allows reasons for “may not go” to be recorded. |
| Previous review | Label historical state and gaps at the time. Offer an explicit switch to today's review. | Frozen results cannot be edited. |

**Proposed navigation.** In wide windows the workspace remains visible beside
the reading area. With limited space, help opens in its own view with the
same return path. Keyboard users can open and close help. Labelled headings,
expansion state and text identify the source. Colour or hover alone is
insufficient. Closing restores focus to the control that opened help.

The return path keeps project, current review or frozen state, point or
question, location with file hash, active level, scroll position and focus
per window. Input stays with the original form. After a change, show the old
reference and offer the new state. Never silently jump to the same line
number in a different version. Warn before discarding drafts on a project
switch or close. Cancelling preserves the draft. Forced termination can lose
unsaved input.

### How “Apply” connects the five examples to a project

When moving into a real project, the service maps the topic identifier to
the effective point and its existing data. Workshop data stays in the reading
area. The [sources at the point](../../../packages/core/src/review.ts)
determine which leads can be offered.

| Topic | Starting point in the project | Limit of the conclusion |
| --- | --- | --- |
| MI3 | Components and relationships from L5 and L7, import observations and callers in the viewer | Import counts cannot establish how narrow an interface is. |
| SE2 | Observed inputs, network access and writes, outward effects in L8 | The reviewer must establish the trust transition and actual decision. |
| DS3 | When S5 is yes, follow writes to stores and linked test evidence | Cleanup of the main store says nothing about other copies. |
| RE1 | When S3 is yes, follow the connection and L8 to error handling and the test report | A documented outage cannot automatically establish handling of explicit refusal. |
| UB2 | Trace observed capabilities and leads in L2 and L8 back to GD0 and accepted requirements | Missing or truncated guidance can limit the comparison. |

If the point is missing, explain the prerequisite and offer a path to
classification. Without an overview, locally readable locations remain
available. Label stale claims with their state. Follow-ups are available only
on eligible comments or findings. Neither switching to the project nor an
empty list of hits starts a call.

## Responsibilities

Two paths meet at presentation. Help supplies an explanation and possible
investigations. The effect of an answer comes from the same assessment as
the check sheet.

```text
DE/EN editorial content  →  local topics  →  Understand and Learn
                                                  ↓ topic ID
Project files            →  service       →  domain assessment  →  Apply
                               ↑                  ↓
                         project journal  ←  confirmed change
                                                  ↓
                                status, closing, check sheet and PDF
```

| Responsibility | Existing integration point | Proposed extension |
| --- | --- | --- |
| Editorial content and reading area | [Handbook content](../../../apps/ui/src/app/handbook-content.ts), [text rendering](../../../apps/ui/src/app/handbook.component.ts) | One local topic index for handbook and help, small typed text sections and separate fictional examples. |
| Interaction | [Navigation](../../../apps/ui/src/app/next.ts), [point view](../../../apps/ui/src/app/review.component.ts) | Shared help area with its own navigation state. Pure functions for return paths, grouping and preserving drafts. |
| Domain rules | [Classification](../../../packages/core/src/classification.ts), [review](../../../packages/core/src/review.ts), [history](../../../packages/core/src/review-history.ts) | Separate core modules for questions, evidence assessment and sharing rules. They supply reasoned outcomes to the existing evaluation. No file access. |
| Shared types | [Review contract](../../../packages/core/src/review-contract.ts), [calls](../../../packages/core/src/call-contract.ts), [UI](../../../apps/ui/src/app/api.ts) | Types for summaries, details, changes and output. UI imports only types from core. Service validates every input at runtime. |
| Project service | [Project](../../../apps/service/src/project.ts), [review context](../../../apps/service/src/project-review-context.ts), [history](../../../apps/service/src/project-history.ts) | A dedicated service for adopted statements and clarifications connects project context and journal. Keep assembly and delegation in `project.ts`. |
| Both hosts | [Application](../../../apps/service/src/application.ts) | Same reads and writes for browser and desktop. No separate decision path in the Electron window. |

### Maintaining knowledge

The handbook is currently bundled at build time. For help, the proposal is
one editorial entry per topic with a stable identifier, target step, short
explanation, paired example, investigation steps, countercheck, specialist
question, exercise and solution. The five [workshop examples](pruefbeispiele.md)
are the editorial model. The handbook and the question use the same source.

- German defines the required fields. Both languages need matching identities,
  sections and valid internal references. Editorial checks flag missing
  translations. No silent fallback to another language.
- Topic text contains no executable rules. Applicability, mandatory status,
  criterion and evidence type come from the current catalogue. Examples carry
  their own fictional frame. A stricter target catalogue in the open project
  remains independent.
- For dynamic GD and EN points a suitable generic lesson explains the
  procedure. Project requirements stay labelled as external text. They cannot
  replace editorial content or trigger actions or links.
- Lessons and examples are available locally. Language follows the app.
  Personal statements stay in their original language. A new text edition
  has no effect on a review. There is no learning analytics or automatic
  sharing of questions with a model.

## Domain data and lifetime

This breakdown describes concepts and relationships. It does not prescribe
file names or specific interfaces for new modules.

| Item | Identity and content | When does its effect change? |
| --- | --- | --- |
| Free draft | Window, project, starting question and unsaved input | Warn before discarding. No review effect or inclusion in backups. |
| Adopted project statement | Own ID, statement, source, known or assumed, use or requirement in question, version | A correction preserves the earlier state. Only an explicit choice changes frame or classification. |
| Substantive question | Persistent ID, reason, wording, expertise needed, evidence expected, history | An answer can concern several points. Receiving it alone resolves none. |
| Question link | Question and specific classification row, frame choice or point, with significance, basis, status and reason per link | Decisions and resolution apply to this link. A partial reply can leave other links open. |
| Test report | Own ID and version, shared source and state tested | Changing source or state affects points relying on them. Matching report names never establish identity. |
| Point result | Report reference, point identity, scope tested, result, limits and explicit judgement of sufficiency | Changing an individual result affects only its point. A report alone sets no verdict. |
| Sharing rule | Project, destination scope, material categories, explicitly unresolved or denied, version and reason for lifting it | Check current scope before each affected handover. Absence of an entry establishes no permission. |
| Approval of short wording | Question and version, exact short wording, approval or withdrawal, revision | Governs only what can appear on newly generated sheets and PDFs. |

**Adoption from the interview.** Preview the destination and exact wording of
each selected statement. Adopting a statement, opening a substantive question
and holding dispatch are separate actions. Before saving, indicate that the
adopted contents will appear in an explicit ZIP export. An explicit dispatch
restriction needs to be recorded and confirmed as such. Unsaved draft sentences
are neither interpreted semantically nor treated as permission. On failure
keep the input and explain that the restriction has not been saved project-wide.

### Questions and validity

A question can arise before the overview. The service must therefore be able
to write a statement, question or sharing rule even without a point list.
Matching names or current line numbers cannot establish identity.

| Step on an individual link | What the reviewer records | Effect |
| --- | --- | --- |
| Create | Target and significance, informational or decisive | An open decisive question appears at its target. |
| Partial answer | Information, source and remaining uncertainty | Unresolved parts remain open. No automatic downgrade to informational. |
| Resolve | Reason and evidence where needed, range of validity | This link is resolved. A superseded verdict remains superseded. |
| Downgrade | Why this question is not decisive for this target, with evidence where appropriate | The question stays traceable. Other links keep their effect. |
| Recheck | The earlier basis changed or cannot be compared. | “Recheck required” or “unverified” counts like an open question on a decisive link. |

The comparison basis for each resolution can include the actual question
version, applicable criterion, statements used, selected files and hashes,
relevant reading gaps and versions of evidence used. Completeness claims also
depend on the set of relevant files, including additions and removals. A Git
revision alone is insufficient. A change to help language, a visit or an
unrelated note provides no reason to reopen a question.

GD points depend on the accepted requirement and its source. EN points depend
on the specific catalogue entry and effective environment. When a target
disappears its previous link stays in history. If a replacement has no proven
identity, offer manual mapping. No clearance carries over while applicability
is uncertain. An external statement without a machine-verifiable source
remains a dated reviewer statement. The app cannot detect external changes
outside what it reads.

### What counts before a verdict

The core computes the reasons at the point, the existing mandatory rule and
the conditions for closing separately. The UI shows all applicable reasons.
The service rechecks them on save.

| Situation | Point and plan | Closing |
| --- | --- | --- |
| Open decisive question on a mandatory point | No “met”, including bulk confirmation. Earlier “met” stops counting. | The mandatory rule remains open without a valid qualifying verdict under existing rules. |
| Same on an informational point | Same effect on this point, no new obligation. | No general block from this question. A decision whose basis was superseded needs fresh consideration. |
| Several decisive questions | Check all affected links. Resolving just one is insufficient. | “May not go” and “Undecided” remain possible under existing rules. |
| Valid “not applicable” or accepted residual risk | Existing requirements and reasons apply. The question stays visible. | No exception can bypass reconfirmation of a disputed classification. |
| Question on a confirmed classification row | Show the plan with a warning and potential consequences. Independent verdicts remain editable. | Even if the mandatory rule holds, no new “may go” until the affected choice is reconfirmed or changed. |

**Example with S5.** S5 was no, so DS3 is missing. The reviewer flags unclear
persistence as decisive for S5. Looking only at existing mandatory points would
miss the case. Closing checks the row independently of the point plan. An
earlier “may go” remains with its historical state. Today's view identifies the
unresolved basis. Resolution and reconfirmation are distinct. If the answer
stands, the reviewer reconfirms S5 against current evidence. A changed answer
uses the existing reclassification process. The core rebuilds the plan with
DS1 and DS3, plus DS2 when S4 is yes. A newly applicable point receives no
verdict from the question.

### Shared test evidence

For the eleven T points in [decision 107](decisions.md#107-test-evidence-sharing-and-substantive-questions)
“met” requires relevant current evidence. The view shows the shared source
and state tested once. Each linked point has its own scope, specific result
and reviewer's assessment. A text field alone cannot establish adequacy.
ainalyxr runs no tests of the project.

| One report “Workshop, build 81” | Result and limit | Effect |
| --- | --- | --- |
| DS3 · L-17 | Removal from the notification log and its search copy documented. Check other stores separately. | The reviewer can confirm sufficiency for these two stores. “Met” requires adequate coverage of the entire relevant scope. |
| RE1 · V-10 to V-12 | Handling after refusal was outside the test. | Despite the shared source the decisive gap remains at RE1. |
| Correct only V-12 | The reviewer receives an updated result. | Reassess RE1. DS3 stays unchanged if its basis still matches. |
| Correct the shared build number | The source concerned a different state. | Recheck both links. Changing external evidence in use also affects closing under decision 92. |

Ticking a box cannot override a relevant failure or a decisive gap. The app
can check explicitly recorded contradictions. The reviewer judges how far
the report supports the conclusion. Each point's own question governs its
scope. TE3 also asks whether all tests passed for the state under review.
A failure irrelevant to DS3 can be decisive for TE3.

## Writing, reading and migration

### One write path for both hosts

Today [review-store.ts](../../../apps/service/src/review-store.ts) publishes
the working state and references to immutable journal objects through
`review.json`. [Classification](../../../apps/service/src/project-classification.ts)
lives in `classification.json`. Both use the project lock. Two file replacements
still do not constitute a single transaction.

**Proposal.** Keep adopted statements, question history, evidence links,
sharing restrictions and text approvals in the project journal. Separate
domain modules compute changes. The service publishes related effects in
the same revision. Avoid a second list of open points in UI state or in a
separate help file.

1. The client sends project, revision read, effective review basis, operation
   ID, target and intended change. A preview has no write effect. Names,
   display text and client-calculated permissions provide no authority.
2. Under the project lock the service checks current state. An exact replay
   of an operation uses its recorded outcome. Different content under the
   same ID or stale state causes a conflict. Preserve the draft. Never retry
   a decision automatically.
3. The core checks prerequisites. The question and effects on verdicts,
   current decision and outstanding reasons form one change. Editorial or
   UI changes produce no journal entry.
4. The service checks new objects before publication. On failure the last
   published state remains authoritative. Rebuild the summary from a
   consistent revision. Load large texts and full histories on demand.

**Classification case.** First record the need for clarification in the
journal. A later confirmation or change goes through existing classification.
Only after checking the stored row and relevant question state may the
journal record reconfirmation. If interrupted before the second step, “may go”
stays blocked. Even an identical answer cannot lift this block without
reconfirmation. The procedure must avoid reacquiring the same project lock
inside a locked operation.

**Two different comparisons.** Journal revision prevents a form from
overwriting a concurrent edit. Only the relevant subject matter determines
whether a verdict remains valid. A new DS3 question can force a concurrent
RE1 edit to refresh without invalidating an existing RE1 verdict. Global
revision alone cannot establish evidence validity and should not be included
indiscriminately in all model request confirmations.

### Reads and contracts

| Path | Proposed data | Boundary |
| --- | --- | --- |
| Project summary and next step | Counts by effect, open targets, reason codes and assessment state | One question with three links counts once. Count affected targets separately. |
| Local detail view | Question, links, history, project statements, current evidence and draft short wording | Explicit request for the open project and matching revision. No automatic use as general model context. |
| Confirmed change | Distinct commands for adoption, resolution, reassessment, test evidence, sharing rule and text approval | Finding, point and closing decisions remain separate operations. |
| State, subsequent review and comparison | Time, rules version, target identities, effects at the time, evidence versions and gaps | Historical assessment uses the state at the time. Never fill gaps in old states with current information. |
| Sheet and report | Output-specific view with current approval version | No full clarification log in hidden fields or the print document. |

### Older projects and failures

- The current reader accepts legacy data, schema 2 and schema 3. Only a confirmed change writes the new form. Existing journal
  objects remain unchanged. Preserve all prior history on first adoption.
- Legacy free text cannot establish an explicit assessment of sufficiency
  per scope. Where evidence is missing, show an old T verdict of “met” as
  unverified in today's review and stop counting it until reassessment.
  Show existing text and allow explicit adoption. Apply existing rules to
  earlier exceptions. Historical decisions remain visible as results at
  the time.
- Where an old version has no questions or sharing rules, no entry is
  evidenced. Corrupt or incomplete new data must never count as an empty
  list. Hold uncertain verdicts, closing and affected dispatches. Show the
  read failure and allow local reading where its basis is intact.
- Upgrade browser service and desktop together. An older service does not
  know the new sharing rules. An unknown journal version alone cannot reliably
  protect existing dispatch paths in that service. Test both hosts on a
  supported version as an acceptance condition for rollout.

## Dispatch and reports

### Model requests

[ProjectDispatch](../../../apps/service/src/project-dispatch.ts) currently
compares provider, model, effort and limits. These cannot prove a particular
access configuration or contract. The service also needs a locally recognisable
mapping to the access used, where available. Keep credentials, sign-in details
and secrets out of comparison values and the journal. If no unambiguous mapping
is possible, clarify any potentially applicable restriction before sending.

Candidate material categories include structure and paths, guidance and build
texts, source, documentation, and previous claims and excerpts being sent.
Use the actual content of each subrequest. A source excerpt in an earlier
answer still counts as source. Uncertain origin must not bypass a potentially
applicable restriction.

| Recorded restriction | Actual call | Expected effect |
| --- | --- | --- |
| All recipients, source unresolved | Triage with only structure, guidance and build texts without source excerpts | No block from this rule. Normal preview remains. |
| All recipients, guidance unresolved | Same triage including guidance | Hold even though no source file goes along. |
| Provider and access A, all content denied | Request using demonstrably different access B | This rule does not apply. Check other rules and confirmation. |
| Access A denied, client mapping unclear | Recipient cannot be distinguished from A | Clarify before dispatch. A different model name is insufficient. |
| Sharing withdrawn for a group while waiting | Multiple groups and dependent synthesis | Hold affected and dependent calls. Independent requests may continue. |

Explain the effect before preview. Check again after waiting and immediately
before handover under the project lock. In [ProjectJobs](../../../apps/service/src/project-jobs.ts)
the last check must precede first language binding. This covers model loading,
follow-ups, resumption and counterchecks. Every matching restriction applies.
Conflicts hold dispatch. No automatic resumption after clarification, silent
truncation or destination switches. No counted call if stopped before handover.
Already handed-over material cannot be recalled.

### Check sheet, PDF and ZIP

The assessment needs two times. The chosen review revision determines the
point, question and effects. Current permission for that exact question
version and wording determines whether to show the short text. When a new
question replaces the old, its wording must not appear in the earlier result.
The previous approval stays valid only for the earlier version until explicitly
withdrawn. A new version needs its own approval. Changing permission leaves
domain verdicts intact.

1. The service builds an output view from the selected review and current
   approvals. Full questions and free interview statements stay out of this
   view. Withdrawal removes the short wording there. Historical effects remain
   visible.
2. Cycle and file comment selection and the approval version form part of
   output control. Check current state with the service again just before
   opening the print dialog or generating a PDF. On change stop output and explain
   why. The rebuilt view has no print authorisation. After checking the current
   state the reviewer explicitly starts output again (109).
3. Control ends at handover to printing. Withdrawal cannot recall an existing
   file or print job already submitted. Approving short wording does not
   inspect other report contents for sensitive information.
4. An explicit [project ZIP](../../../apps/service/src/store.ts) includes the
   complete published clarification history and adopted information. Explain
   this difference in advance. Exclude free drafts and unpublished objects.

Existing [history](../../../packages/core/src/review-history.ts) keeps versions
of external evidence instead of its previous text. Preserve this protection.
Immutable states should contain evidence identifiers, versions, assessment
at the time and gaps. Evidence text belongs in the working state. Reference
evidence from the clarification log without copying its contents into the
question history.

## Acceptance cases

[Tests](testing.md) cover the implemented parts of A through D.
Full evaluation with users is pending. Check rules in the core and service and visible workflows in
German and English. Use existing stand-ins exclusively for model paths.

| Case | Setup and action | Expected result |
| --- | --- | --- |
| 01 | Skip guidance on the first project and open one topic later | Same standard and verdicts. No experience profile or call. |
| 02 | Search for DS3 in the handbook without a project and reveal the solution | Both languages reach the correct topic. The example retention period never becomes a project rule. |
| 03 | Edit S5, navigate to the location by keyboard, change the file in another window and return | Input and focus remain accessible. A changed reference needs checking instead of a jump to the wrong line. |
| 04 | Open the interview before classification, adopt one of two statements, close and export | Warn before discarding the second. Only the first appears in the ZIP. No preselection or language binding. |
| 05 | One question is decisive for DS3 and informational for MI3. A partial answer arrives. | One question, two links. DS3 stays open, MI3 independent. Short wording stays hidden without approval. |
| 06 | Decisive open question on an MI2 otherwise eligible for bulk confirmation | No “met” through individual verdict, bulk operation or direct service request. |
| 07 | Open a decisive question after “may go”, then downgrade with reasons | Preserve the earlier assessment in the saved state. Do not restore “met”. Require a fresh verdict and closing decision based on it. |
| 08 | S5 disputed, DS3 absent. Interrupt saving between classification and the record of reconfirmation. | Readable plan with warning. “May go” stays blocked until reconfirmation. Correct plan after confirmed change. |
| 09 | Edit example text, then a file used in a clarification | Only the latter triggers rechecking the dependent clarification. Missing comparison data yields “unverified”. |
| 10 | A new GD requirement has the title of a replaced one | No inherited evidence or automatically mapped clarification. |
| 11 | Exercise every T identifier with missing source, wrong state, unresolved contradiction or absent assessment of sufficiency | Each individual gap bars “met”. Adequate evidence permits human judgement and never sets it automatically. |
| 12 | DS3 and RE1 share a report. Edit one result, then the shared source. | Recheck the affected point first, then both. Apply decision 92 to closing. |
| 13 | Resolve concurrently from desktop and browser, then replay the first request exactly | Reject stale edit and keep the draft. Exact replay creates no second revision. |
| 14 | Restrict sharing before handover to a prepared client, leaving another group unchanged | No affected handover or first language binding for it. Independent group remains possible. Secret release never bypasses the restriction. |
| 15 | Ambiguous access or source inside an earlier claim sent along | Clarify potential overlap before dispatch. Local viewer remains accessible. |
| 16 | Withdraw short wording while preparing output and print an earlier cycle again | Recheck before handover excludes withdrawn text. Historical effects remain visible. Earlier files unchanged. |
| 17 | Open earlier states and T verdicts without evidence. Then read a corrupt journal reference. | Preserve historical assessment and show current verdict as unverified. Report damage separately and never continue with empty history. |
| 18 | Compare explicit ZIP export, print view, model preview and local detail view | Full clarification history only locally and in ZIP. No exported drafts or accidental question or evidence text in prompts. |

## Implementation order

1. **Read and return (implemented).** Connect the five existing topics to “Understand”,
   “Learn” and local “Apply”, including handbook, keyboard navigation and
   draft protection. No new domain writes yet. This allows early evaluation
   of usability.
2. **Journal and output boundaries (implemented).** Check contracts, version transitions,
   conflicts, separation of internal and output views and ZIP export before
   offering persistent adoption.
3. **Interview, questions and sharing (implemented).** Introduce classification, dispatch
   and closing decisions together with service enforcement and a return path
   to resolve issues. Never offer a control for a protection another host can
   bypass.
4. **Test evidence and follow-up review (implemented).** Check shared sources, individual
   results, earlier verdicts and effects across views together. Repeat all
   acceptance cases including large histories before release.

See [stage 5](#stage-5-in-the-product) for authoring and evaluation status. This design provides
criteria. It does not yet demonstrate that users understand the help in practice.

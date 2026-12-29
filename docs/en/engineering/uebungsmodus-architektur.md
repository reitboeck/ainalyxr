# Architecture for practice projects and verdict support

[English](uebungsmodus-architektur.md) | [Deutsch](../../de/technik/uebungsmodus-architektur.md)

**Proposal dated 27 December 2026. Stage B is available in real projects.** Based on the
[review concept](uebungsmodus.md), [architecture](architecture.md) and
[dependency matrix](dependency-matrix.md). Names of future components
describe responsibilities. They specify no new packages or API paths.

The [workshop review path](werkstatt/pruefweg.md) describes the optional introduction under decision 123. Kranich has been available as a separate in-depth exercise since decision 120. The complete workshop is a proposal.

[Decision 114](decisions.md#114-practice-mode-and-verdict-support) sets the boundaries.
[Decision 115](decisions.md#115-stage-a-workshop-assignment) governs the stage A materials.
Session switching, technical structure and acceptance stages remain proposals.

## Existing foundations and necessary boundaries

| Current observation | Design consequence |
| --- | --- |
| [Application](../../../apps/service/src/application.ts) holds the open project, connectors and ongoing work. [openSession](../../../apps/service/src/project-session.ts) resolves a real directory. | Give a case its own session with restricted capabilities. A fictional directory name or a hidden button cannot provide isolation. |
| [ProjectClassification](../../../apps/service/src/project-classification.ts) returns no classification without an overview. | Provide a complete checked overview for each fully supported route. Free variation may leave a gap that needs explaining. |
| [StoredRun](../../../packages/core/src/call-contract.ts) describes an actual model run with model, duration and usage. The [stand-in](../../../apps/service/test/stand-in.mjs) is an executable test helper. | Give prepared material its own provenance. Never invent model usage or distribute the test client. |
| [Review](../../../packages/core/src/review.ts) derives the plan, findings, verdicts, validity and rule from material and user decisions. [History](../../../apps/service/src/project-history.ts) stores changes and review states together. | Reuse the same domain functions. Neither the author nor the reference review can set the release rule's result. |
| The core already accepts verdict reasons. The [check sheet](../../../apps/ui/src/app/review.ts) and [report](../../../apps/ui/src/app/report.component.ts) use them. | Drafts need a private lifetime. Before saving, show the exact reason to be adopted and where it will appear. |

## Responsibilities across the four packages

| Location | Shared responsibility | Practice only |
| --- | --- | --- |
| `packages/core` | Existing classification, selection, GD0, evidence types, finding and point verdicts, test evidence, clarifications, validity, rule and decision. Derive factual notices with targets and effects from existing results. | Check case form and completeness, compare the variant and requested material, identify a matching reference. No file system, UI or grading. |
| `apps/service` | Derive domain input from project material. Check input and state before each change. | Load a bundled case, provide files as text, select prepared answers, publish changes in separate storage and build the practice view. |
| `apps/ui` | Reuse the bar, questions, viewer, substantive questions, test evidence and closing view. Bind prompts and drafts to the right target. | Case selection, visible labels, local preview, requests for more material, side-by-side reference and separate attempt management. |
| `apps/desktop` and local web host | Use the same domain commands and checks through the existing checked channels. | Restrict access to permitted practice operations. No new ports, system permissions or arbitrary file dialogs for practice. |

**Recommendation.** Start with a separate session in the same window and
an explicit switch. Project and practice views share controls. The service
selects the permitted processing path from the bound session. A UI-only
simulation would duplicate key evidence rules. Substituting a model client
would intervene too late and mix call history, costs and project state.

### Switching boundaries

1. Keep the existing project, its drafts, writes and ongoing jobs when
   opening practice. Practice cannot take them over, cancel them or
   authorise them. Switching remains possible during ongoing work
   (decision 120).
2. Select only a bundled case identifier, version, variant and language.
   Validate all material and any existing attempt before switching.
   On failure preserve the previous session. No caller-supplied path.
3. Issue a new session identifier. Bind reads, writes, return targets,
   drafts and late responses to mode, session and case or project.
   Switching or reopening the same case breaks the previous binding.
   Reject mismatches even with identical point IDs.
4. Suspend normal agent discovery, background requests, automatic resume
   and model choice in practice. The service also rejects direct requests
   from this session for real paths, Git, model calls, secret releases,
   ongoing jobs, handovers and project management. Practice cannot open
   or overwrite a real project. Returning explicitly ends the session
   first. Other windows keep their context.
5. Practice leaves the first real project offer intact. It cannot change
   project lists, visit comparison, language of a real project, model
   choice, quotas or costs. On return reread real data. Identify changes
   from the previous state in a conflict.

The current service can already look for clients during startup independently
of practice. Separate the practice entry before session-specific queries.
“No dispatch from practice” includes requests to local models. Other
independent sessions continue to operate under their own rules.

## Contents of a case

| Component | Content and binding |
| --- | --- |
| Case description | Stable identifier, version, variant, language, compatible catalogue and material versions, fictional assignment, available information and learning goals. Same substantive case in both languages. |
| Files to read | Unique relative paths, text, file hashes and explicit reading gaps. No real project data, links, executable case scripts, client profiles or arbitrary external packages. |
| Starting situation | Frame information, guidance, environment and sources from which a learner can decide. No confirmed answers, evidence assessments, user verdicts or releases in advance. |
| Prepared statements | Question type, material required, scope, complete answer, origin and version. Plausible misinterpretations are deliberately written. Their format remains valid. |
| External material | Statement, test report or counterexample with source, state and area. Reading it confirms neither the state match nor sufficiency. |
| Reference review | Separate reference for each variant and subject, locations, defensible reasons, counterexamples and limits. A sequence of actions serves editorial checks. Never load it as an attempt. |
| Attempt | Own identifier, bound case version, variant and language, revision, personal entries, explicitly requested prepared statements, review changes and states. No outside project data or covert reading history. |

Derive facts such as imports from the supplied file texts through the same
analysis used in projects. Authors cannot add missing facts to force a
desired preselection. A protocol inside the case is a fictional external
source. The app never runs the case's code or tests, even in practice.

### Conditions for publishing a case

Check each language independently. References to files, areas, requirements,
questions and results must be unambiguous. Render all material as text.
Unreadable, incomplete or inconsistently bound material blocks the affected
case version as a whole. Intentionally missing evidence and weak inferences
are part of the stated situation. Distinguish them from a damaged package.
Never silently switch languages to work around an error.

For each supported variant, authors need a complete route from start to
decision and an inventory of applicable mandatory points with corresponding
evidence or an explained gap. An independent second run changes at least
one assumption. Comparison must surface the difference. Review the case
again against a new catalogue before calling it fully playable.

## From selection to a prepared answer

1. **Build a local preview.** Derive the same selection as for the review
   task. Identify the hypothetical recipient as part of the case. Keep
   “Practice · nothing is sent” visible. Use an action such as “Show
   prepared statement”. Never use real credentials, costs or measurements.
2. **Check sharing in the case.** If permission is unresolved or denied
   for relevant material, block the simulated transfer. Keep questions,
   available information and local reading accessible. The learner changes
   a rule with a reason. The reference cannot authorise sharing.
3. **Determine the match.** Compare effective inputs from preview and
   preparation per type of call. These include case version, language,
   question form and prompt version, selected files and hashes, actual
   excerpts, truncation, selection notes, groups, accepted requirements,
   relevant criteria and earlier statements included. A private note or
   unrelated point does not change the match. Session and revision protect
   access separately. An incidental timestamp must not determine whether
   an editorial answer fits.
4. **Validate and adopt.** Only after an explicit local request use existing
   checks on answer form and locations. Only the displayed variant can be
   used. Recheck the state before publication. Discard a cut, malformed or
   incomplete response as a whole. Preserve the unchanged case material
   for diagnosis. Never fill gaps from a model or the reference.
5. **Show origin.** Keep “Prepared AI claim for practice” visible with
   findings, counterchecks and the check sheet. A matching quotation still
   proves only the quotation. Distinguish “No matching example” from
   “No deviation reported”.

| Difference | Available next steps |
| --- | --- |
| Triage does not match | Keep the learner's selection. A matching complete overview can be requested through the usual path without triage if available. |
| Changed scope with no matching overview | Explain the selection difference. Keep files and information accessible. Offer a return to the supported selection, preview changes and request confirmation. Classification awaits a valid basis. |
| A part is missing | Keep the others individually readable. No summary of an incomplete set. |
| No prepared point check | Review the point independently under existing evidence rules. Identify the missing model answer. No automatic finding or positive verdict. |
| Other free question or changed guidance | Retrieve only explicitly available and applicable information. A free question can remain open. No matching by similar wording. |
| Version changed on resume | Preserve the previous binding. If that version is unavailable, mark the attempt as unavailable for resumption and offer a fresh one. No silent rewrite. |

### Comparing with the reference review

Read the learner's plan and the reference independently. First show
differences in assumptions and scope, then comparable evidence, then
verdicts and reasons. Match variant, subject, applicability, specific
criterion and underlying basis. For GD and EN also compare the origin of
the statement or the catalogue rule. A matching title or locally assigned
GD number alone never suffices.

- **Different plan.** S5 is no, the reference includes DS3. “Your
  classification leaves out DS3. Check how long the file survives.”
  No failed point and no automatic change.
- **Same standard, different evidence.** The reference includes information
  from operations that the learner has yet to obtain. Name the difference.
  The information enters the learner's material only through the usual
  case route.
- **Comparable.** Show the learner's conclusion, reference, supporting
  observation, cross-check, defensible alternatives and remaining limits
  together. Different verdicts do not automatically mean an error. Without
  an attempt show only the explicitly requested example.
- **Unclear.** Without a clear match avoid direct comparison. Free text,
  risk trade-offs and authority remain matters of human judgement.

No action copies the reference into a verdict, no success percentage is
calculated and no event records reading the solution. A separate local
teaching view cannot guarantee secrecy of a bundled answer key.

## Verdict support in real projects

[Decision 116](decisions.md#116-optional-verdict-support-and-closing-review)
governs shared verdict support. The [component](../../../apps/ui/src/app/verdict-help.component.ts)
uses the same [draft store](../../../apps/ui/src/app/verdict-help.ts) for
points, findings and closing. The store belongs to the application window
and is cleared on successful project change. On conflict the app requests
the current state. Before adoption it checks project, revision and basis
again. Only verdict fields reach the service. Private reflections remain
in the window after adoption. The [closing review](../../../apps/ui/src/app/closing-check.ts)
uses the current list of blockers and the review sheet’s existing question output.

**Draft.** Keep it in the current window, separate by session, subject,
kind of verdict and starting state. Points, findings and closing may have
similar identifiers in different contexts. A change of context prevents
automatic reuse. Warn before discarding. No automatic persistence in notes,
history, usage, requests, reports or ZIPs.

**Adoption.** The reviewer can compose a reportable reason. Do not prefill
private sources, information or test texts. Show the complete proposed
wording, target and consequences for reports, ZIP and any existing decision.
Only after explicit confirmation save it together with the corresponding
verdict through the regular write path. Respect the existing 1,000-character
limit for reasons. Keep longer drafts and let the reviewer shorten them.
“Open” remains without a stored point verdict. Use the existing question
workflow with separate adoption when clarification is needed.

**Validity.** Changing a point or finding reason requires a fresh verdict
with a state check and makes an existing decision stale. Never
rewrite historical states. Merely viewing unchanged material writes
nothing. Explicitly renewing a stale verdict requires review even with
identical wording. The service verifies project, revision, basis and
operation. Keep drafts on conflict for reconsideration. Never reinterpret
empty legacy reasons. Existing mandatory reasons, blocks, bulk confirmation
and evidence rules stay in the core. An optional reason cannot substitute
for test evidence.

**Notices before closing.** Derive them read-only from the current core
view, question and evidence status and known gaps. Provide origin, target,
effect, state and possible action. The UI translates and links back. No
second release rule, persistent quality rating or interpretation of private
texts. Never apply today's gaps to earlier verdicts in a historical state.
Only the existing output path determines which question wording may be
shown today.

## Saving and resuming

Store attempts locally, separate from real projects. Case material is immutable. Attempts reference it and store
only explicitly adopted work and corresponding states. Bind writes to
attempt, revision, basis and operation. Preserve the last fully published
state on a crash. Refuse damaged data unchanged with a specific message.
A second window cannot overwrite or delete newer work.

“Try again” creates another attempt. “Resume” opens the selected state.
“Delete” identifies the attempt and consequences and removes only its data
after confirmation. Keep the bundled case, other attempts and real projects.
No transfer between modes or inclusion in real project ZIPs. Keep the labelled
practice sheet in the app. Initially exclude practice PDF and ZIP output. Apply the same boundary
to printing, clipboard actions in the app and menu commands. Specify any
later PDF output separately.

## Proposed sequence and acceptance

| Proposed stage | Evidence before proceeding |
| --- | --- |
| A · [Review reference](werkstatt/redaktion.md) | Check the workshop, variation, inventory and differentiated explanation in both languages against the catalogue. Identify evidence and limits for each expected verdict. |
| B · Shared verdict support | The same input yields identical verdicts and rule with help shown or hidden. Separately test discarding, deliberate adoption, conflict and renewed verdict after closing. |
| C · Separate practice path | Exercise opening, switching, missing versions, resumption and deletion with two windows. Deny direct disallowed commands over web and IPC. No client starts, project file access or real costs from practice. |
| D · Complete workshop | Test preview, S5, GD0, evidence, missing part, changed selection, wrong state, justified open verdict, negative and positive closing variants, return and reference comparison through the UI in both languages. |
| E · Transfer | Review document processing and ordering with their own evidence. A learner tries a new variant. Evaluate observations and interpretations separately. |

The positive closing variant needs independent matching material supporting
all applicable duties. A different test state or simply removing an error
message cannot establish this. A comparison cannot settle an unresolved
question. After returning to a real project, verify that its history and
report remain unchanged in the absence of independent changes.

**Acceptance boundary.** [Stage B tests](testing.md#verdict-support) cover real projects. [Kranich acceptance](kranich-pruefung.md) cannot establish complete workshop closing. This and the regular evaluation under decision 123 remain pending.

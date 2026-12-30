# Architecture

[English](architecture.md) | [Deutsch](../../de/technik/architektur.md)

ainalyxr is a pnpm monorepo in TypeScript with four packages. Domain rules, host
adapters and UI are kept apart so that the core can later serve a second shell (for
example an IDE plugin that only jumps to a location) or a team server.

```text
packages/core     domain logic: no file system, no network, no UI
apps/service      reads projects, stores results, starts model clients
apps/ui           Angular interface with a read-only Monaco viewer
apps/desktop      Electron shell around service and UI
```

## packages/core

Pure functions over data handed in. It never touches the disk.

| Module | Responsibility |
| --- | --- |
| `scope.ts`, `plan.ts` | which files are in scope, the folder rule, the triage plan |
| `facts.ts` | facts without AI: imports by regular expression, outward effects by fixed name lists |
| `tools.ts` | recognising analysis tools (Ghidra, REA) and probably foreign projects by fixed marks |
| `estimate.ts`, `models.ts` | token estimates per provider and material, model limits |
| `prompts.ts`, `triage.ts`, `fixes.ts`, `templates.ts` | the fixed prompts, and the same prompts with placeholders for display |
| `answers.ts`, `strict.ts` | formal checks of answers: form, cited places, quotes. Whole or not at all |
| `layers.ts` | the overview's claimed layers held against the imports read |
| `classification.ts` | S1–S13, the 41 fixed points, mandatory rules |
| `review.ts` | verdicts, findings, unremarkable, release rule, staleness |
| `statements.ts`, `sorting.ts` | which Markdown files of the root steer the build, the guidance split into requirements, acceptance, GD points |
| `frame.ts`, `environment.ts`, `picture.ts` | frame, target-environment catalogues, picture and route comparison |
| `notes.ts`, `progress.ts`, `quota.ts` | notes, progress parsing, quota |
| `groups.ts` | check points in groups of source files: the triage parts, split between whole files, with an estimate per group (decision 90) |
| `runs.ts` | the limit of a run, whether a call may still leave, stopped runs (decision 89) |
| `followups.ts` | follow-up questions to a comment or a finding: the place asked at, what goes along, the prompt, the answer read whole, stale and earlier (decision 91) |
| `i18n.ts`, `texts/de`, `texts/en` | all texts and prompts, typed by the German source |

## Shared interface types

[review-contract.ts](../../../packages/core/src/review-contract.ts) describes
review states, findings, follow-up reviews, comparisons and related requests.
Where the core computes a view, the function's return type defines the view.
For example, the history contains a summary of the selected state. The full
manifest stays in the service.
[call-contract.ts](../../../packages/core/src/call-contract.ts) describes jobs,
progress, held runs and the call and usage data in the report.

The live summary adds the display language, the project's language binding and
jobs from other projects. The report covers the reviewed project alone. The UI
can handle missing history fields from older services. It uses `import type` in
`api.ts` so no executable core code enters the UI bundle. The service continues
to validate incoming data at runtime.

## apps/service

Node.js, no runtime dependencies besides the core.

- `application.ts` is the one function both hosts call. It trusts nothing it is
  given; who may call it is the host's business.
- `project.ts` holds the state of an open project and connects the domain
  modules. Both hosts use the same methods of `Project`.
- [project-session.ts](../../../apps/service/src/project-session.ts) prepares
  the inventory, file contents and previous language. The service switches
  projects only after successfully building the summary.
- [project-settings.ts](../../../apps/service/src/project-settings.ts) checks
  `project.json` on opening and before every edit. The UI returns a token for
  the field it displayed. Under the project lock the service checks the token
  against its view and reads the current settings. It preserves independent
  edits. First-sight tool exclusions account for paths already handled.
  The service checks the selected environment before creating a catalogue.
- [project-notes.ts](../../../apps/service/src/project-notes.ts) checks project
  identity and the note version. The version covers text, anchor, ID and
  timestamps. It is computed on read, keeping the stored format unchanged.
- [project-visit.ts](../../../apps/service/src/project-visit.ts) compares and
  replaces `besuch.json` under one project lock. The project list receives the
  same timestamp in `opened.json`. Each file is replaced atomically. The Status
  page shows failures separately (104).
- [project-review-context.ts](../../../apps/service/src/project-review-context.ts)
  derives the review basis for the summary, questions, verdicts and saved states
  from selected files, overview, classification, target catalogue and guidance.
  The summary supplies the division it already read to form check groups.
  The comparison key covers the effective GD0 selection, accepted statements
  and review criteria. Unrelated draft edits leave it unchanged. The service
  rereads GD0 under the journal lock when writing.
- [project-summary.ts](../../../apps/service/src/project-summary.ts) builds the
  summary and report from the same data. It compares file identities and change
  times before and after reading results published by atomic replacement.
  For file comments and part answers the comparison uses their directories.
  The service also checks the content hash of the selected target catalogue.
  Only final validation takes the project lock. Progress, consumption and
  available quotas remain observations at the time of reading.
  On a change the service repeats the read once (103). `rebuiltFrom` records
  the project, revision and review basis of the first attempt so the service
  and UI can match the new result to the same request. Requests already
  outdated at the start are still refused. A rebuilt report has
  `printCheck: null`. Printing requires a new request even if a note change
  leaves the journal revision unchanged (109).
- [project-support.ts](../../../apps/service/src/project-support.ts) binds clarifications
  to current targets, standards and the selected basis. The journal retains
  prior verdicts and their consequences. [sharing.ts](../../../apps/service/src/sharing.ts)
  determines material types for dispatch checks per call (110).
- [project-dispatch.ts](../../../apps/service/src/project-dispatch.ts) binds
  confirmations to the project and material. It checks the frame, model choice,
  estimate and possible secrets. The UI returns the digest of the displayed
  preview. The service builds the prompt.
- [project-overview-calls.ts](../../../apps/service/src/project-overview-calls.ts)
  prepares overview, part and synthesis requests. The synthesis also depends
  on the actual answers for the parts.
- [project-check-calls.ts](../../../apps/service/src/project-check-calls.ts)
  handles check points, groups and counterchecks. Before sending, it compares
  the prepared question with the current question for the same scope.
  It checks each group separately (102). If they match, the answer uses the
  basis verified at handover. The original journal revision is retained so
  an intervening answer can still take precedence.
- `project-jobs.ts` manages a job from start to completion, including progress,
  queuing, cancellation, discarded answers and pending calls. After waiting,
  it rechecks cancellation, the request and the recipient before reserving
  tokens. Once each client is ready, the service checks the request and
  recipient one last time under the project lock and saves the project
  language (105). It releases the lock before handing over the prompt.
  Usage accounting starts at handover.
- `model-results.ts` describes stored results and records the model, consumption,
  language, prompt version and released locations of each call.
- `project-report.ts` assembles calls, file comparisons, contradictions and selected
  comments from the data used for the summary. It receives comments without source
  text.
- [project-overview.ts](../../../apps/service/src/project-overview.ts) checks
  overviews and part descriptions against the submitted files. On each read it
  compares stored hashes with the opened files. The summary and classification
  share separate counts for changed inputs and newly selected files.
- [project-synthesis.ts](../../../apps/service/src/project-synthesis.ts) measures
  part descriptions for the preview and the call. All stages use the approved
  selection and model limits. The next stage can start only once every group
  has a checked result.
- [project-classification.ts](../../../apps/service/src/project-classification.ts)
  brings together facts read from the project, overview claims and the selected
  frame. The core derives proposals and check points. On changes the service
  rereads the overview and classification under the project lock and replaces
  the classification file only after validation. Publishing an overview uses
  the same lock.
- [project-comments.ts](../../../apps/service/src/project-comments.ts) derives the
  context of a file comment and checks its anchors against the text. The file view,
  hint adoption and report use the same comment version. The summary reads only
  published comments whose storage name matches the file path. Only the answers
  requested for the report stay in memory.
- [project-followups.ts](../../../apps/service/src/project-followups.ts) assembles
  the statement, question, history and files. Before starting a file comment or
  follow-up, the service compares the confirmed preview with the current inputs.
  `project-jobs.ts` reserves the anchor across processes before reading history.
  Appending the answer to `rueckfragen.json` takes the project write lock again.
- [project-contradictions.ts](../../../apps/service/src/project-contradictions.ts)
  evaluates the overview's contradictions and marks for display, reporting and
  instruction selection. Under the project lock, an edit checks the displayed
  contradiction, its file hashes and its previous mark. Independent edits can
  coexist. Unreadable marks also stop report generation.
- [project-fixes.ts](../../../apps/service/src/project-fixes.ts) uses the same
  contradictions and excerpts for preview and dispatch. The answer retains its
  original W numbers. On read the service checks the overview, files and fingerprint
  of the guidance sent, including the GD0 selection note. Before copying, the app
  checks eligibility again for the individual instruction.
- [project-scope.ts](../../../apps/service/src/project-scope.ts) derives the
  effective selection from the inventory, folder rules, analysis tools and GD0.
  Triage needs the project structure before planning. Excluded tools appear only
  in the tool notice. Documentation has its own exclusions (88).
- [project-facts.ts](../../../apps/service/src/project-facts.ts) evaluates that
  selection locally. It builds imports, effects, signals, test and package data
  and the indexes for file comments together. A change of selection replaces
  the entire set of local facts.
- [project-triage.ts](../../../apps/service/src/project-triage.ts) prepares
  triage and part requests, validates answers before storing them and compares
  the plan with the material available now. Confirmation also binds the project
  and scope. Validity still follows the actual material sent (93).
- [project-guidance.ts](../../../apps/service/src/project-guidance.ts) reads
  `vorgabe.json` once per summary. File selection, selection note, local facts
  and GD points use that reading. Classification and splitting each prepare
  the preview and request in the same way. To save a change, the service
  reads again under the project lock, checks the affected data and replaces
  the file atomically. The lock stays free during model calls.
- `project-files.ts` reads the project on opening and compares the same paths,
  hashes and read gaps before saving. It accesses the project's Git through `git.ts`.
  Verification leaves the opened texts unchanged.
- `review-questions.ts` prepares whole, grouped and documentation questions.
  `challenge.ts` prepares a countercheck. Both capture the starting revision and
  cycle. Neither can call a model.
- `review-results.ts` checks the answer against the text sent. Under the write lock
  held by `review-store.ts` it then checks the current basis and every revision
  added since the start of the call.
- `client.ts` starts the local Claude Code client: no tools, no MCP servers, no
  setting sources, an empty working folder, no persisted session. The prompt holds
  reviewed source and must not end up in the client's session files, and the model
  must not be able to act.
- `codex.ts` and `lmstudio.ts` are the other two connectors; `connectors.ts` says
  where calls can go and never redirects a choice whose provider is gone.
- `gate.ts` lets at most two calls run at once across all projects (decision 56).
- `git.ts` reads git with every mechanism that could start a program of the
  repository switched off, and without `GIT_*` variables from the environment.
- `store.ts` and `zip.ts` list, export and delete ainalyxr's folders of projects.
- `project-storage.ts` provides the shared project lock and atomic file replacement.
  Review history, usage and held runs use the same lock as export and deletion.
  A job releases the lock before waiting for a model to answer.
- `usage-log.ts` takes over earlier results on first use and appends to
  `verbrauch.json` under the lock. `usage.ts` validates the entries and totals
  the reported consumption.
- `project-runs.ts` manages confirmations and held runs. It rereads `laeufe.json`
  and the current basis under the same lock when resuming. The digest of
  assignments and context contains no prompt or source text.
  Only one window can resume the same run. Late
  results are preserved even when the reviewer has dismissed the run.
- `runs.ts` keeps a run while it is under way: what it spent, which calls are under way, and that
  after the first call kept back none leaves (decision 89).
- `main.ts` is the web host: listens on `127.0.0.1` only and checks the `Host`
  header against its own names.

## apps/ui

[Verdict support](uebungsmodus-architektur.md#verdict-support-in-real-projects)
keeps drafts in the window. Only the confirmed reason joins the verdict
on the existing write path. The closing review groups notices from the
current review by effect. The core retains the release rule (decision 116).

Angular, zoneless, standalone components. Logic that can be tested without a
browser lives in plain `.ts` files beside the components (`review.ts`, `next.ts`,
`report.ts`, `split.ts` …) and has vitest tests. Texts come from `i18n/de` and
`i18n/en`, typed by the German file.

The Monaco editor is configured read-only: no save, completion or edit commands.
Reviewed material and model answers are rendered as text, never as HTML.

## apps/desktop

Electron. The window (`security.ts`) gets no Node, no network, no other page and
no permission; it reaches the service through two checked IPC channels
(`preload.ts`, `contract.ts`). The service runs in a utility process (`host.ts`) so
that reading and hashing a large project does not block the window, and no port is
opened.

## Data

Everything ainalyxr keeps lies under the data folder (`~/.ainalyxr`, or
`AINALYXR_DATA`):

```text
settings.json             language, colour scheme
quota.json                last Codex quota read
kataloge/                 target-environment catalogues (user files)
codex/                    Codex working folder
projects/<hash of path>/  one folder per opened project
  project.json, opened.json  the project's path, language and state
  besuch.json             last successfully saved file hashes (81, 104)
  plan.json, classification.json, overview.json, review.json, vorgabe.json …
  historie/objekte/       Immutable review revisions and review states
  files/                  results bound to single files (comments)
  parts/                  overviews of parts
  zusammenfassung/        group summaries of a staged overview, never read back
  verworfen/              discarded answers, laid down unchanged, never read back
  rueckfragen.json        follow-up questions with their answers (91)
  verbrauch.json          consumption per call
```

File names and stored keys are German and stay so in every language. Every
result is bound to the SHA-256 of the files it rests on; a changed file makes it
stale, nothing is reset or carried over.

On Linux [project-origin.ts](../../../apps/service/src/project-origin.ts)
derives new IDs from `linux`, a null byte and the exact spelling of the
absolute path resolved by Node. The review records the path in `.origin`.
Even all-lowercase paths stay separate from the old identifier.

For the old ID, even matching paths in `opened.json` and `project.json`
identify only a possible destination. The normal list, opening and access
by ID distinguish unresolved data from active reviews. Local inspection
returns an inventory and individual pages of text on request without
loading a project session. Before accepting confirmation the service
compares the entire contents under lock, including ZIP-only files.
It stores proof beside the destination, activating it only by renaming
the folder to `projects/verified/<id>`. The proof, destination, ID, device
and folder identity must agree. History retains its ID. Data later created
in the old location remains unresolved. Starting separately uses the new ID
without taking anything from the old review. Proof stays outside the ZIP.
Prepared output is checked again before handoff.

### Review states and history

[project-history.ts](../../../apps/service/src/project-history.ts) coordinates
judgements, named and automatic review states and follow-up reviews. `Project`
supplies the current basis and verifies the opened files and frame. The basis
includes the overview claims. A project may lack `project.json` before the first
save. If a previously saved file disappears or becomes unreadable during the
session, frame verification fails.

[project-state.ts](../../../apps/service/src/project-state.ts) builds saved states
and the working side of a comparison from the same facts. At closing the service
reads pending jobs once for both the automatic state and the follow-up result.
The result includes only jobs belonging to that cycle.

[project-history-view.ts](../../../apps/service/src/project-history-view.ts) uses
one journal revision for point verdicts, finding history and cycle results. A read
failure stays visible for that view. Only a live cycle result queries current jobs.

`packages/core/src/review-history.ts` defines saved states and changes.
`apps/service/src/review-store.ts` reads the earlier `review.json`, the format
with `schema: 2` and the extension for [statements and clarifications](pruefunterstuetzung-architektur.md)
with `schema: 3`. Only the first confirmed change with such content introduces
the new format. Under a project-wide lock the service checks the revision and detects
repeated operations. It writes and checks entries addressed by their SHA-256 first.
An atomic rename of `review.json` publishes the working review, references and checksum
together. Missing or corrupt entries block further changes. The ZIP contains only
referenced history objects. The [review states design](review-states.md) explains migration.

### Local review guidance

[Stage 5](pruefunterstuetzung-architektur.md#stage-5-in-the-product) shares bilingual
content across the handbook, individual checks and workflow decisions. Display
has no model or persistence endpoint of its own. Navigation uses the actual
point ID. The existing reader still checks project, path and file hash before
showing a source location.

### Test evidence

[The core](../../../packages/core/src/test-evidence.ts) separates shared reports,
individual results and withdrawals with reasons (111). A result binds the report
version, point, criterion, selected file hashes and reading gaps. For the entire
scope, additions count too. The verdict binds the result versions whose combined
coverage was confirmed. A clarification or fix cites one version at the same point.

Both hosts use the `/api/support` write path with project, revision, basis
and operation ID. [ProjectSupport](../../../apps/service/src/project-support.ts)
derives the binding in the service. Under the project lock,
[review-store.ts](../../../apps/service/src/review-store.ts) publishes the working
copy and journal references together. Digests of current entries must match the
journal on reads and writes. Only local detail requests and explicit ZIP exports
include current evidence texts. Review states and closed follow-up reviews
preserve the assessment at the time without those texts. Comparisons use
that stored projection.

### Follow-up review

[The core](../../../packages/core/src/cycles.ts) computes coverage and checks associations
and fixes. The [UI](../../../apps/ui/src/app/cycles.component.ts) uses the
[review write paths](review-states.md#implemented-in-stage-4). The service verifies
file hashes and lines and binds running jobs to their cycle.
[cycle-report.ts](../../../packages/core/src/cycle-report.ts) computes the result
of the active cycle and records it in the history at closing. The [overview, check
sheet and PDF](review-states.md#implemented-in-stage-5) share this assessment.
Selecting a cycle is read-only.

### Counterchecks

`packages/core/src/finding.ts` describes the five fields of a new finding. The core's
`challenge.ts` defines scope, answer form and validity. The service module of the same
name prepares the preview and call from the same material. `project-check-calls.ts` verifies the
confirmation. `review-results.ts` records each attempt as a separate revision.
An answer from another group of the same round or a manually saved state alone
leaves the answer applicable. If another answer to the same question was accepted
or the cycle changed in the meantime, the late answer stays in history. The UI and report read
the [result and limitations](countercheck.md) separately from the judgement.

### Review state comparison

`packages/core/src/comparison.ts` compares recorded bases and assessments.
`apps/service/src/project-comparisons.ts` checks the selected states and keeps
tokens and file indices for the last three successful comparisons per open
project. It asks `Project` for the working state only when that side is selected.
`compare-source.ts` and `git.ts` read matching text on demand.
The interface displays results in sections and requests the texts only when a file opens.
The [service boundary](review-states.md#implemented-in-stage-3) binds file selection
to a comparison of the open project. Another folder stays outside project storage.

## Trust boundaries

- **The reviewed project** is untrusted. It is read, never executed, never written
  to. Its git is read through `git.ts` only. Symbolic links are not followed.
- **Model answers** are untrusted. They are checked for form, their cited places
  against the files sent, and they are shown as text. An answer that fails is
  discarded whole.
- **Catalogue files** are user input, read strictly: one unknown key and the
  file is refused.
- **The user** confirms every model call in the app.

## Kranich practice

[Decision 120](decisions.md#120-kranich-as-the-first-interactive-exercise).
The modal Angular view keeps the existing workspace mounted. Only submitted
actions go to the common host through `POST /api/practice`. The practice
service has no project instance or model connectors. It returns selected
readings from a bundled edition. It reads no project files. The application
language stays unchanged.

`packages/core/src/practice.ts` checks actions, computes the catalogue using
`pointsFor` and derives evidence gaps. The service replays each attempt from
`practice/<UUID>.json` in the data directory. Checkpoints identify positions
in the journal. Under a lock it checks identity, material fingerprint and
revision before atomically replacing the file. An incompatible or damaged
edition stays untouched. There is no automatic migration yet.

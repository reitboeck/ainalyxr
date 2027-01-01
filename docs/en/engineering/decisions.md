# Decision record

[English](decisions.md) | [Deutsch](../../de/technik/entscheidungen.md)

This is the condensed record of the product decisions behind ainalyxr. Code comments cite its
entries as "decision N". The numbering follows the original German record, kept by the maintainer,
and entries are never renumbered or merged.

How to read an entry:

- **Decision** states what the maintainer decided, written as rules. Decisions are the maintainer's.
- **Behaviour** describes what was built and the rules the code follows. Where the maintainer did not
  decide a detail, the detail is still listed here if the code relies on it.
- **Interpreted** lists choices the implementer (an AI coding agent) made within a decision. They are
  binding as implemented, but they were not decided by the maintainer and may be revisited.
- **Superseded/changed by** names later entries that changed the entry. A later decision may
  supersede an earlier one; the earlier entry then says so here and keeps its original content.

Terms used throughout: the *overview* (L1 to L8) is the outside-in picture of a project; the
*triage* plans how a project is cut into *parts* that each fit one model call; the *scope* is the set
of files ainalyxr reads and may send; *guidance* means the project's own steering files (for example
`AGENTS.md`, `SPEC.md`); the *classification* (S1 to S13) decides which *check points* apply and
which are mandatory; the *release rule* says when "may go" is evidenced; the *frame* holds the target
environment and the threat assumption. Check-point ids are the English-based ids introduced in
decision 44; older entries are rewritten to use them.

Where an entry marks something as a **proposal**, it is not decided, even if it is built and visible
in the app.

## 1. What ainalyxr is
2026-11-21

**Decision**

- ainalyxr is a review application of its own. Its purpose is to decide whether the result of an AI
  meets the quality standard, up to the question whether the code may go into a critical environment.
- It is not a developer IDE and not an extension of an IDE. It replaces an earlier concept of a
  plugin for IntelliJ IDEA and PyCharm; all earlier considerations are superseded.
- It must also review languages and constructs for which JetBrains offers no support, down to a 6502
  assembler program from the 1980s.

## 2. The six fixed points
2026-11-21

**Decision**

1. *Core and shell.* The core depends on no IDE: catalogue, language access, prompts, checking of
   cited locations, findings and check sheet live in the core. The first shell is ainalyxr's own app. A
   plugin may later be a second shell whose only job is to jump to a location.
2. *Language access.* Three levels per language: language server, parser, plain text. The lower the
   level, the less evidence ainalyxr produces itself and the more must come from AI and human.
3. *Boundary of the app.* A viewer with line numbers, jump to location, search and comparison of two
   states. No editor, no completion, no debugger, no build.
4. *Execution.* The app can drive a sandbox in which the project is built and run. The motivation was
   an earlier review of a mid-sized project whose visible defects were only found by running it.
5. *Technology.* Not decided at this point.
6. *Earlier spike.* From an earlier technical spike, three results remain valid: the connection to an
   LLM and a local agent, the checking of cited locations, and discarding stale results. Its
   IDE-specific results are void. The app needs a spike of its own.

**Interpreted**

- Point 4 was read as: execution in a sandbox belongs to the app. The conditions were left open here.

**Superseded/changed by**

- Point 4: conditions for execution decided in 7. Point 5: technology decided in 7.
- Decision 94 specifies the comparison of two states in point 3. Implemented.

## 3. Earlier decisions that remain in force
2026-11-21

**Decision** (carried over from earlier rounds, as far as they fit the new product form)

- *Starting point.* There is no reference code to compare with. The origin is a requirement that an AI
  agent implemented, steered through files such as `AGENTS.md` or `SPEC.md`.
- *Frame of questions.* Four guiding questions: What does the code do? Is the architecture good? Does
  it do what was required? Does it have gaps or security problems?
- *Standard.* Two sources: the project's guidance and a fixed catalogue that follows the usual analysis
  of unknown code. The target environment's standard comes later.
- *Start of the review.* A classification confirmed by checkbox; check points are derived from it; a
  single point can only be deselected with a stated reason. The guidance is accepted as a whole; single
  statements can be changed.
- *Result.* Per check point: the standard, the facts, an AI answer with checked cited locations. The
  facts to read up on stand at the front; at the end there is a check sheet.
- *Verdicts.* Five per check point: open, evidenced automatically, met, not met, not applicable. Five
  per finding: open, holds, does not hold, needs a test, irrelevant.
- *Release rule.* The classification makes part of the check points mandatory. "May go" is evidenced
  only when every mandatory point is met or a named role has accepted the residual risk. ainalyxr shows
  whether the rule holds; it does not decide.
- *Roles.* Staggered by classification. At normal protection need one person checks and decides. At
  high need the roles are separated, with four eyes on mandatory points.
- *Effort.* Unremarkable points are confirmed in bulk per group. Deviations, open points and mandatory
  points are judged one by one.
- *AI.* Two connections: an LLM by host and token, and a local agent. A model is asked only on the
  user's click, possibly for a whole group at once. An answer is a claim.
- *Separation.* Facts, AI statements and human verdicts stay visibly apart.

**Superseded/changed by**

- A sixth verdict per check point, "residual risk accepted": 7.
- An exploration step before the classification: 8.
- Roles and four eyes are not built (36); the check sheet only states that a role is not evidenced.
- Points are asked in rounds across the groups, not per group: 84.

## 4. What the decision changed
2026-11-21

**Decision**

- IDE extension → own app.
- Facts from the IDE → facts through the three levels of language access.
- "ainalyxr runs no project code" → the app can drive a sandbox.
- Tests started in the IDE's test runner → who starts tests and where is to be settled.
- Token in the IDE's password store → storage to be settled. Unchanged: a token never stands in a
  project file, a prompt, an answer or a log.
- The views are to be designed anew for the app. The workflow of nine steps stays.

**Interpreted**

- That three items are "to be settled" was the implementer's inference, not a decision.

**Superseded/changed by**

- Tests and sandbox: 7. Ten steps instead of nine: 8. Token storage (keychain) remains undecided and
  unbuilt.

## 5. Open questions
2026-11-27 (state of the list on that date)

**Decision** (none; the list records what was open)

- Settled by 7: technology, sandbox minimum, operation, test start, the sibling-project question.
- Still open:
  - How large a unit sent to a model may be and how units are cut. What is found depends on it. A
    measurement on a reference project was started and cancelled by the maintainer; it is not
    evaluated.
  - Who writes the test for a decision question (the way itself is decided in 7).
  - Which language servers and parsers exist per language. Not examined.
  - How platform-bound claims are checked, how the scope divides files, and whether the sandbox may
    start third-party software that lies in a reviewed project.
  - How reading in depth leads to a verdict, that is, how file view and comments connect to check
    points, findings and verdicts.
  - How the overview is built when a project no longer fits into one call. A way exists since 11.

**Superseded/changed by**

- The overview of a large project: 11 and 62.
- Unit size settled by 60 and 62; reading in depth leads to a verdict through a finding taken over from a
  comment: 72.
- Test author and third-party software in a sandbox no longer open: 73.

## 6. Evidence
2026-11-21

**Decision** (none)

- The decisions rest on measurements and trial runs on reference projects: what a reading approach
  finds on a mid-sized project and what it misses; that merging, refuting and ranking claims hardly
  reduce the reading load while yes/no decision questions are usable; what a check sheet looks like on
  a small project; what a multi-language project with third-party material demands. These evidence
  documents are internal and not part of the public record.

## 7. Addendum: execution, operation, technology, mandatory points
2026-11-25

**Decision** (chosen from presented answers in an interview)

- *Execution.* The app runs project code only when the user confirms each single run, at every
  classification. What will be run is visible beforehand.
- *Sandbox minimum* depends on the threat assumption: a container for "AI errors only", a VM of its
  own for "hostile source".
- *Tests.* ainalyxr offers to start tests in its sandbox; they start only on the user's click;
  ainalyxr takes over the result.
- *Residual risk.* A sixth verdict per check point, "residual risk accepted". It replaces the verdict.
  The check sheet shows the prior state with it, for example "residual risk accepted (before: not
  met)", together with role, reason and date.
- *Reading load.* Each claim gets a decision question that can be answered yes or no against the code.
  A test for it runs in the sandbox, only on the user's confirmation. Its outcome is evidence, not a
  verdict.
- *Operation.* First a local service for one person, matching normal protection need. The core is cut
  so that a team server with sign-in is possible later. The first user is the maintainer, at normal
  protection need.
- *Technology.* TypeScript throughout, for core and UI. A local service with a browser UI first.
  Details that the technology proposal assigned to a spike are not decided (VM technology, keychain
  library, storage format details).
- *Sibling project.* ainalyxr learns from a sibling project used as a technology reference and does
  not build on it.
- *Same base, same versions* as that sibling project: Node.js, pnpm, TypeScript, vitest, esbuild,
  Angular, Monaco as a read-only viewer, later Electron as a desktop shell. Browser first, Electron
  later. Reason: these versions are cleared for use in managed environments.
- *Mandatory points.* The rules proposed for mandatory points are adopted as proposed: the measure,
  the mapping of catalogue points (normal protection need at most 11 mandatory points, high at most 26;
  with "hostile source" additionally NA3, SE4 and SC2 where not already mandatory), the rule for
  check points derived from the guidance (with load-bearing behaviour statements marked at GD0), the
  rules for deselection, and the condition for "unremarkable". SC2 was split into SC2 and SC3; the
  fixed catalogue therefore has 36 check points.

**Interpreted** (implementer's inferences, not decided)

- The execution decision is a rule for the app. Until a sandbox of the decided strength exists, nothing
  of a reviewed project is executed.
- What container and VM must look like is open. Plausible: no network, no mounted secrets, only the
  recorded project state, no access to the host's files.
- A test for a decision question written by an AI is itself a claim; its outcome proves only what the
  test actually checks.
- Any web page in the browser can reach a local service. Because the service holds tokens and drives a
  sandbox with foreign code, it needs at least: binding to 127.0.0.1 only, a key per session, and
  checks of Origin and Host. A token stays in the service (in the operating system's keychain) and
  never reaches the browser.
- Separate roles and four eyes need real identities. A local service for one person therefore does not
  cover high protection need.

**Superseded/changed by**

- Electron joined the base in 14. Sandbox, tests in the sandbox and the keychain are not built.
- Execution, sandbox, tests in the sandbox and the yes/no decision question settled by a test struck: 73.
- Changed by 87 and 88: the fixed catalogue has 41 points; TE4 to TE6 and the group DO with DO1 and DO2 are added.

## 8. Exploration first: the overview L1 to L8
2026-11-27

**Decision**

- Opening a project is cut from the outside in, from the large to the small. Eight questions form the
  fixed frame of the overview:
  - L1 What does the product do?
  - L2 Which functions does it have?
  - L3 What does it consist of?
  - L4 How is it structured?
  - L5 Which components exist?
  - L6 What does each single component do?
  - L7 How do the components communicate with each other?
  - L8 What do they communicate with outside? "Outside" covers every outward effect: network, files,
    environment, started programs, display.
- "Explore" is a step of its own before the classification; the workflow has ten steps instead of nine.
- The overview carries no verdict. The user reads it and sets nothing there. ainalyxr marks
  contradictions and gaps between guidance, facts read and AI statements; they are judged as findings at
  the check point concerned.
- The function inventory is part of the overview (L2) and not a new check point. The catalogue stays at
  36 points; the mandatory points of 7 are unaffected.
- Reading without AI runs at once. Before the first question goes to a model, the user sets the threat
  assumption.
- Cutting units along the overview's levels (product, component, path along a connection) is an
  assumption to be measured on a reference project. The procedure is presented and the maintainer's
  consent obtained before any run.

**Interpreted**

- The threat assumption is question S12 of the classification, drawn forward to the overview. What
  follows from it (the sandbox minimum of 7) does not change.
- Guidance files are read during exploration because the overview shows their statements. They become
  the standard only when the user accepts them.
- Consent to a measurement is not consent to send a project's source to a model; each run needs its own.
  Third-party material in a project is not part of the units, and nothing of a reviewed project is run.

**Not decided** (proposals): the fields of an overview entry, who supplies what for each question, the
mapping of the questions to check points and classification, the place of the overview in the check
sheet, the display order of groups.

**Superseded/changed by**

- The unit-cut measurement was cancelled (5). The threat assumption moved into the frame step (28).

## 9. The procedure chain
2026-11-27

**Decision**

- The review is supported by an AI.
- The way is standardized: at every stage, questions and answer form are fixed. This keeps the quality
  of the assessment high.
- Two depths: ainalyxr sets the overarching points, which are the same for every project. For analysis
  in depth it asks the user's permission first.
- Display: findings are shown so that the code can be examined with them. What is known about a file
  stands with the file. When going through the code, explanations stand between the lines, as detailed
  as a code commentary.
- Effort grows with the size of the project. It is stated in tokens and calls, never in money: calls
  run through the client available on the machine and use that client's budget, not an API billed per
  call.

**Behaviour** (the chain)

1. *Read without AI.* ainalyxr extracts facts from the code: files by kind, relations, entry points,
   places with outward effect. Nobody asks a model.
2. *Overview.* The eight questions of 8 over the whole project, asked by ainalyxr in a fixed form, on
   the user's click.
3. *Depth on permission.* Per file or component: what is known stands with it; AI explanations stand
   between the lines. Asked only after the user's permission; the question shows the estimated
   consumption.
4. *Judge.* Classification, check points, findings, human verdicts, check sheet, as decided in 3, 7 and 8.

- The consumption estimate was calibrated on 16 calls with Opus 5.5 through the client: about 6,300
  tokens base load per call, about 0.4 tokens per byte of code and about 0.55 per byte of other text.
  The overview level is input-heavy and grows with project size; depth is output-heavy and grows with
  the number of files actually opened. A model's output limit bounds how large a file can be commented
  in one call.

**Interpreted**

- Explanations are shown in the viewer between the lines and never written into the files. The code is
  unchanged; line numbers are those of the file.
- "Use the client" is the "local agent" connection of 3. The second connection, an LLM by host and
  token, is not withdrawn.
- Permission before depth adds to existing rules: models are asked only on a click, and the threat
  assumption is set before the first question.
- That projects become comparable through the fixed way is an inference; the maintainer named the
  quality of the assessment.
- AI explanations and their "look here" marks are claims. If most explanations carry such a mark, the
  mark loses its value.

**Superseded/changed by**

- How stage 2 works for large projects: 11 and 62. Stage 4 was built in 24 and 36. The link from stage 3
  to stage 4 (how in-depth reading becomes a verdict) remains undecided.

## 10. Mandate for a base: the Integrated Reviewing Environment
2026-11-27

**Decision**

- Build a base of the app, called IRE (Integrated Reviewing Environment), with scaffold and
  dependencies. It must: open a directory for analysis, estimate token consumption roughly, start the
  first analyses, show them clearly, offer further analyses, and extend analyses to further areas or
  files.
- In the maintainer's view the IRE is a UI plus a collection of carefully worded analysis prompts, plus
  the small features needed to move through code (syntax highlighting and the like).
- Layout:
  - `packages/core`: scope, consumption estimate, facts without AI, the analysis prompts, checking of
    answers. Knows neither file system nor UI.
  - `apps/service`: reads the project, keeps results bound to the file state, starts the local client.
    Listens only on 127.0.0.1.
  - `apps/ui`: file tree, scope, overview, file view with explanations between the lines, permission
    question with estimate.
- The implementer added three things, and the maintainer accepted the base with them: reading without
  AI, checking answers for form and anchors, and storing results bound to the file's hash.
- Deliberately not in the base: classification, check points, findings, verdicts, check sheet, sandbox,
  language servers, keychain, Electron.

**Interpreted**

- The rule for what lies in the scope by default was the implementer's proposal. It included
  third-party code in a reviewed project unless deselected by hand.

**Superseded/changed by**

- Electron: 14. Classification: 24. Check points, verdicts and check sheet: 36. Default scope: replaced
  by the triage plan (11) and the folder rule (54).

## 11. Triage before the overview
2026-11-27, addendum 2026-12-04

**Decision**

- A project that does not fit into one call is approached through a triage with a plan and part
  overviews, so that nobody has to cut the scope by hand:
  - *Triage.* A call with structure and selected text (clarified in 113).
    The model sees folder and file names with sizes, the
    guidance and build files, and the relations between folders that ainalyxr read.
  - *Plan.* The answer classifies each folder (own code, tests, data, generated, third-party material,
    configuration, documentation), says what is to be sent, names the source file extensions, and
    divides the project into parts that each fit one call.
  - *Scope.* The plan sets the scope. The user sees it and can change it.
  - *Part overviews.* The eight questions per part, on permission, with an estimate.
  - *Summary.* One call joins the part overviews into the overview of the whole project. It receives
    the part overviews with any source quotations. With only one part it is skipped.
- Stage 2 of the chain therefore has three steps. A small project can still be described in one call.

**Behaviour** (rules independent of the plan, which is an AI claim)

- Every file in the scope lands in exactly one part. Files the plan forgets appear in a part "Remaining
  files" marked as not assigned by the plan.
- A part too large for one call is split by path.
- The plan cannot pull binary files or unknown extensions into a prompt.
- The summary's cited locations are checked against the code like any other answer.
- While the triage runs, the UI must make visible that the plan is still outstanding; the old scope is
  not the result.

**Addendum 2026-12-04: the root entry.** A plan named the root directory by the label the folder list
uses for it and the app looked for a folder of that name; two root-level scripts ended up as remaining
files, causing an extra call and a summary. Decided fix:

- One name, one meaning: the root label (`(Wurzel)` in the German prompt) stands for the files directly
  in the root directory only, not for the folders below. The triage prompt says so explicitly. A folder
  that no part names still appears under remaining files.
- The scope has a working root row that can be ticked and unticked like a folder. Guidance files are not
  counted by it; they are always sent.
- Existing results: a part overview whose part gains files through the fix becomes stale; the overview
  of a part that no longer exists stays unused in the data folder.
- Known limits: if a model answers "." for the root, the files still end up as remaining files; a folder
  literally named like the root label is treated together with the root; package files in the root are
  read for the package list even when the root row is unticked.

**Superseded/changed by**

- Analysis tools are kept out of the plan's reach: 29. Folder rule of the scope: 54. Summaries too large
  for one call: 62.

## 12. Agents, model and effort
2026-12-03

**Decision**

- The app shows which agents exist on the machine. Model and effort are selectable, starting with the
  `claude` client.

**Behaviour**

- *Detection.* Searched in the search path and at known places. Only the client that ainalyxr uses is
  started, for version and sign-in state, without calling a model. Other agents are only searched as
  files, because starting them can install updates or reach outside.
- *Display.* Found, signed in and connected by ainalyxr are shown separately. A state that cannot be
  read is "unknown", never "signed out".
- *Sign-in data.* Kept: kind of sign-in, provider, subscription. Address and organisation that the client
  reports never leave the service.
- *Models.* A fixed list (Fable 5.2, Opus 5.5, Sonnet 5.5, Haiku 5.5), because no client command to list
  models is known. Whether the account may use a model only shows when calling it.
- *Effort.* `low` to `max`, or the client's default; with the default, ainalyxr passes nothing.
- *Scope of the choice.* A default per project, changeable in every consent question for that one call.
  The question names model, effort and sign-in.
- *Result.* Requested model and models reported by the client stand side by side. If the requested one
  is missing from the reported ones, the app says so.
- *Limits.* Context and output limits depend on the model. Values come from the vendor's model
  reference, not from measurement. An unknown model counts as small.
- *Provider.* Not selectable for `claude`; it follows from the sign-in. The app shows it.
- The estimate is measured for Opus 5.5 only; any other choice is marked as unmeasured.

**Interpreted**

- Proposed order (not decided then): LM Studio first, Codex once it is clear it can run without tools, and
  a per-project restriction to "local only".

**Superseded/changed by**

- LM Studio and Codex connected: 13. "Measured" narrowed to Opus 5.5 with effort `high`: 42. Codex input
  factors: 64. Agents view per provider: 63.

## 13. LM Studio and Codex
2026-12-03

**Decision**

- Both are connected. The order question of 12 is settled. A per-project restriction to "local only"
  remains undecided.
- Correction: the user's global instruction file for the Claude client was sent with every call without
  the consent question naming it. ainalyxr now starts the client with `--setting-sources ""`, so no user
  settings or instruction files apply. Since then "client default" means the client's built-in default,
  not the user's configured one.

**Behaviour** (implementer's choices following the rules of 12; not decided one by one)

- *Choice.* Provider, model and effort, as a default per project and per call. A stored choice without a
  provider (older data) counts as Claude.
- *Models.* For Codex from its bundled catalogue, for LM Studio from the server. Effort levels use the
  provider's own names.
- *No substitution.* If the chosen model is not available, nothing is sent. ainalyxr never switches to
  another model or provider on its own.
- *Consent question* names the recipient (Anthropic, OpenAI, or LM Studio on this machine) and the
  particulars of the route.
- *Detection* queries the connected agents (Claude, Codex, LM Studio) without calling a model. Others are
  still only searched as files.
- *LM Studio address.* Only this machine, without a token. Another host would be a decision of its own.
- *LM Studio context.* LM Studio's default context is too small. ainalyxr loads the model with a
  sufficient context and unloads it afterwards. An instance the user loaded with sufficient context is
  used and stays loaded.
- *LM Studio checks.* An answer is discarded when the context was full, the reported usage is missing,
  too little input was read, or a tool call occurs.
- *Codex home.* A directory of its own in ainalyxr's data folder, where the user signs in through the
  terminal. The user's own Codex home is never used, and its sign-in is never read or copied.
- *Codex tools.* Disabled through the model catalogue and Codex's switches, plus the read-only sandbox
  and an empty working directory.
- *Codex probe.* Before each call, Codex runs without project content against a local placeholder. If it
  offers any tool that can act, nothing is sent.
- *Codex answer.* Any event other than text or reasoning discards the answer. Environment variables
  starting with `OPENAI_` or `CODEX_` are not passed on.
- Limits the app states: Codex does not name the answering model; a connected LM Studio is no proof that
  the model runs locally (it may be served from another machine); LM Studio may log requests itself.

**Superseded/changed by**

- LM Studio calls originally ran one at a time; a global limit of two concurrent calls applies since 56.
- Codex quota: 61. Codex input estimate: 64.

## 14. Desktop shell with Electron
2026-12-03

**Decision**

- Electron (44.9.1) joins as a further shell. Core and service logic stay. The web server stays, for
  tests and a later team server.
- The first step covers the window, the folder dialog, reliable agent search, isolation and starting on
  macOS. Not part of it: installer, signing, keychain, Windows.
- Electron is removed from the list of things not in the base (10); the rest of that list stands.

**Behaviour** (implementer's choices)

- *Service logic.* All service calls live in a part without the web server; web server and desktop shell
  use the same logic.
- *No port.* The desktop shell opens no port. The window talks to the main process over an internal
  channel; the main process talks to a service process of its own.
- *Window.* No Node, context-isolated, in Chromium's sandbox. It knows two functions: a call to the
  service and the folder dialog.
- *Outward.* Pages load only from the built directory. Foreign addresses, navigation, new windows and
  downloads are blocked; all permissions are denied except writing to the clipboard.
- *Agent search.* Started from the Dock, the terminal's search path is missing. The shell asks the user's
  login shell once for it, which runs the user's startup files like any new terminal. Temporary
  directories of `fnm` are resolved to the permanent ones.
- *Quitting.* Closing the window quits the app. If an analysis runs, it asks first. Afterwards no program
  started by ainalyxr keeps running.
- *Data.* The same data folder as the browser service.

**Interpreted / open**

- Chromium's security updates are now ainalyxr's duty. Whether ainalyxr follows the sibling project's
  version updates is open.
- Both shells can run on the same data at the same time; they are not coordinated.

**Superseded/changed by**

- Packaging: 15. Agent-search correction (always ask in the home directory): 15.

## 15. Packaged app for the Dock
2026-12-03

**Decision**

- Package ainalyxr as an application for the Dock. Still not part of it: installer, a signature for
  other machines, keychain, Windows.

**Behaviour** (implementer's choices, modelled on the sibling project)

- `pnpm run package` builds `ainalyxr.app` for this machine (macOS, arm64). It no longer needs the
  repository afterwards.
- Content: one archive with three bundled files, the UI and its licence texts. No Forge modules.
- Fuses: no running as Node, no `NODE_OPTIONS`, no debugger by switch, load only from the archive, archive
  integrity check.
- Deviations from the sibling project: the UI lies inside the integrity-checked archive instead of next
  to it. Cookie encryption is off: ainalyxr has no cookies, and it would open the user's keychain.
- Signature: ad hoc, without a name, valid for this machine only.
- Dependencies: Forge 7.11.2 (`cli`, `plugin-fuses`) and Fuses 2.1.3. Forge references a node-gyp fork by
  a Git address, which pnpm blocks; the same fork is taken from the registry instead, and the block stays
  on.
- Correction to agent search: the login shell is always asked in the home directory. Asked in the app's
  start folder, `fnm` chose the Node version (and with it which `claude`) by that folder.

**Interpreted / limits**

- With several `claude` installations, ainalyxr takes the first one found; if it is momentarily missing
  (for example during a self-update), silently the next.
- The integrity check protects the archive, not against someone who can replace the whole app.

**Superseded/changed by**

- The draft icon was replaced in 48. Further installations are shown since 63.

## 16. Reliability of results
2026-12-03

**Decision**

- ainalyxr must not: let code drop out silently, make statements to meet a quota, merge things by name,
  produce a result despite gaps, or let reviewed material act on the tool.

**Behaviour** (rules and implementation are the implementer's; the maintainer did not decide them one by
one)

- *Nothing is missing unsaid.* "Not read" names every unreadable source file, every file outside Git
  and every truncated guidance file, with its reason. Overview and file view name what they do not cover,
  including files that entered the scope later.
- *Limits, never quotas.* Prompts set no minimum counts (no "at least one cited location", no "three key
  points", no "use marks sparingly"). What a maximum leaves out, the answer is asked to name; the app
  says when a list reached its limit.
- *Same name does not mean same thing.* Parts get unique names; all tasks of a component are shown, never
  overwritten by a namesake.
- *No result despite gaps.* Empty and truncated answers are discarded, never completed. Incomplete results
  are called incomplete and nothing (no summary) is built on them.
- *Reviewed material has no effect.* Programs that a project's Git configuration could start are switched
  off; where that is impossible, the query is skipped. Symbolic links are not followed. Texts from a
  project or a model are never rendered as HTML and never reach a shell. A project's Git is read only
  through `apps/service/src/git.ts`.
- Files ignored by Git are not read and not listed; the app says so.
- Results from before the rule stay; what they leave out is shown for them too.

**Interpreted** (proposal for the judging stage, later built in 36): a finding always has a checked cited
location; findings are never merged by title alone; an overall verdict is set by a human and is impossible
while a part is missing.

**Superseded/changed by**

- Every failure is listed: 30. Discarded answers are kept as raw files: 57.

## 17. Progress display
2026-12-03

**Decision**

- Build a progress display, so that a running analysis visibly moves and, at best, shows what is
  happening.

**Behaviour** (implementer's choices)

- A strip below the navigation, on every view, one row per running analysis.
- Content: a moving bar, the step, the elapsed time; with Claude also the section being written, the
  files named so far, and for a comment the current line.
- No percentage: nobody knows in advance how long an answer will be.
- No "reading file X": the model receives all files at once. What is shown comes from the answer being
  written; only files that were sent and lines that exist are named.
- Silence: after 20 seconds without a message, the strip says since when nothing arrived. The bar alone
  does not prove the agent is working.
- Only the client's final message is the answer. What arrives on the way is displayed, never stored and
  never evaluated.
- Claude is called with `--output-format stream-json --verbose --include-partial-messages`. Codex and LM
  Studio report nothing on the way; their rows show motion, step and time.

**Superseded/changed by**

- Waiting calls in the queue: 56. Staged summary rows: 62.

## 18. Quota display
2026-12-03

**Decision**

- Show how much quota the agents have left, first for Claude.

**Behaviour** (implementer's choices)

- *Source.* The client reports the state with each call on a subscription; ainalyxr reads it along. No
  extra call, no access to the sign-in.
- *Where.* In the header, in detail in the AI dialog, and in every question before a call.
- *Unit.* Percentage of the window left, rounded down. Never converted into tokens.
- *Age.* Always with its time. If the window has expired since, no value is shown.
- *Warning.* When the client warns or refused, when usage runs beyond the quota, and from 20 percent left.
  Nothing is blocked.
- *Unknown* before the first call and when the last call reported nothing (for example with an API key).
- *Storage.* Only the last state, per machine, in `quota.json` in ainalyxr's data folder, without account
  details.
- The reported field is undocumented by the vendor and may change; then the display says "unknown".

**Superseded/changed by**

- Codex quota: 61. Header/status placement: 52.
- In the status bar the time of the quota stands in the cell's title, not in the cell: 79.

## 19. Cancelling
2026-12-03, addendum 2026-12-04

**Decision**

- Every action must be cancellable.

**Behaviour** (implementer's choices)

- Cancellable: each running analysis, singly or all together, including one that is still waiting;
  opening a project; the agent search. Questions and the folder dialog were already cancellable.
- Analyses of a previously opened project keep running. They appear with their project in the strip, can
  be cancelled there, and their end is reported.
- Cancelling an analysis asks for confirmation, because its result is lost.
- After cancelling, nothing is stored, not even an answer that still arrives. An earlier result stays. If
  the answer was already accepted, it is too late, and the app says so.
- What was consumed stays consumed; how much is unknown. "Before anything was sent" is said only where it
  is certain.
- The client process is asked to terminate and killed after three seconds. With Codex, no further step
  starts.
- With LM Studio the request is closed. If a model is being loaded, cancelling waits for it so that
  ainalyxr can unload it again.

**Addendum 2026-12-04: the browser service ends what it started.** The service did not handle signals
and left clients running when it was killed. Decided ("yes, build it"):

- On SIGTERM, SIGINT or SIGHUP the service first stops everything, then ends, like the desktop shell. It
  accepts no new requests, says in one line how many calls it stops and that nothing of them is stored,
  and exits with the same signal.
- A second signal no longer waits: whatever still runs is killed at once instead of being left behind; a
  model loaded for a call is then not unloaded.
- Tests clean up their child processes even when they fail.
- Not covered: SIGKILL and crashes.

**Superseded/changed by**

- Waiting calls are cancelled before anything is sent: 56. Closing a project is refused while an analysis
  runs: 47.

## 20. Sending despite possible secrets
2026-12-04

**Decision**

- The block that stops a call because a line looks like a secret must be overridable by the user.

**Behaviour** (implementer's choices)

- Holding stays the default. Without a release nothing goes out.
- The notice names every place with the kind of pattern; each place can be viewed while the notice stays.
- Release: "send anyway", then a question with all places, the recipient, the consumption and the
  consequences. Several held calls with the same choice are asked together.
- Reach: only this call, these places with this content, and this recipient. If any of that changes,
  ainalyxr holds again. Nothing is remembered; there is no switch that turns the search off.
- Follow-up calls: an answer may quote a released place. Therefore part answers before the summary and
  overview statements before a comment are searched too.
- The result records that it was sent despite hits; stored are file, line and kind, never the matched
  text.
- Not overridable, and checked first: missing threat assumption (later: missing frame), model not
  available, too large for one call.
- The rule that no tokens reach prompts stands, unless the user releases these places for this call. Only
  the user judges whether a hit is a real secret. ainalyxr never releases a place itself.
- Limits the app states: the stored answer is unencrypted and may quote a released place verbatim; only
  fixed per-line patterns are known, and what matches none holds nothing.

**Superseded/changed by**

- Switching language between hold and release holds again: 37. Staged summaries: 62.

## 21. Architecture patterns and layers
2026-12-04

**Decision**

- Patterns in the code are to be recognised and marked. Step 1 of three proposed steps is built.

**Behaviour** (implementer's choices)

- Part of L4, not a call of its own: architecture patterns with reason, what the guidance requires, and the
  layers with their paths and what each may use.
- Limits in the prompt: no pattern just to name one; a folder name alone shows none. "May use" names what
  the pattern allows, not what the imports do.
- Comparison without AI: every read import between two layers that the stated layering does not allow is
  listed in the overview with file and line.
- Patterns and layers are an AI statement, the comparison is a fact. A hit is a contradiction between the
  two, not a verdict: the assignment or the import may be wrong.
- Not compared, and named: files in no layer, files claimed by two layers, languages without read imports,
  paths and names in the answer that do not exist, duplicate layer names.
- "No contradiction found" never stands without the note that imports are read only for Python, Java,
  TypeScript and JavaScript and that runtime connections are missing.
- Older overviews stay valid and are not incomplete; they say that nothing was compared.
- Addendum (same day): the comparison states in order the result (how many cross-layer imports were read,
  how many the AI's layering allows, which layer uses which without permission), what it means (two
  possible explanations, no verdict, the count says nothing about weight), what to do, and what the
  comparison does not see. "No contradiction" also states its meaning: it supports the AI's description and
  does not prove the pattern.

**Not built**: cycles between folders, design patterns within and across files (steps 2 and 3); mapping a
contradiction to a check point (MA1, LY1, LY2).

**Superseded/changed by**

- Layer contradictions appear in the report and can get AI work instructions: 45.

## 22. Layout of the UI
2026-12-04, addendum 2026-12-05

**Decision**

- The layout was becoming cluttered even on large screens; rework it, oriented on the JetBrains IDEs. A
  sketch was made first and accepted for building.

**Behaviour** (details are the implementer's)

- *Centre* belongs to code or overview. Tabs: Start, Overview, one per open file, each closable.
- *Tool windows.* Left: Files, Scope, Structure. Right: "About the file" and the overview map. Bottom:
  Analyses, Messages, Contradictions. One per side is open; the edge bars open, switch and close them.
- *Sizes.* Borders can be dragged; open windows and sizes survive a restart. In a small window the tool
  windows give way and the centre keeps at least 45 %.
- *Workflow* at the top as a step sequence. Steps not yet built are shown dashed and inert.
- *Start page* holds triage, plan and parts.
- *File.* What is known about a file (commented, read, contradictions) stands to the right of the code.
- *Contradictions.* An import against the overview's layers appears in four places: the bottom list, a dot
  in the file tree, the structure window, and as a fact between the lines of the code.
- *Status bar* shows state, threat assumption, AI, quota, contradictions, messages and running analyses.
  Agents are shown in a dialog.
- *Messages.* A message or a held call opens the bottom window by itself, so nothing goes unseen. A
  started call opens "Analyses" when nothing is open at the bottom.
- Unchanged: questions, prompts, checks and storage. The question before each call stays a dialog. Monaco
  stays read-only; explanations stand in the view, never in files.
- Addendum 2026-12-05 (tab bar): the tab bar has no visible scrollbar; the mouse wheel moves it sideways,
  and the selected tab (also a newly opened one at the end) scrolls into view by itself.

**Superseded/changed by**

- Step sequence: 23, 24, 28, 36. Tab arrows: 50. Status bar no longer changes anything: 52.

## 23. The next step in one place
2026-12-04

**Decision**

- The buttons that move the workflow on must be in one place and more visible. Depth comes with
  suggestions of files.
- Addendum (same day): commenting every file must not be a necessity. The first version had made "depth"
  a step and led from file to file; that was the implementer's interpretation, not a decision, and was
  withdrawn on the maintainer's word.

**Behaviour** (details are the implementer's)

- A "next step" bar below the step sequence, the same on every tab. It names the step, states the
  situation in one sentence, and has at most one highlighted button.
- Sequence: set threat assumption, start triage, create overviews of open parts, summarise parts, renew a
  stale overview.
- Buttons that move the workflow on stand only in the bar. What is not a next step stays where it was:
  creating or viewing a single part, repeating triage or summary.
- While a call of the step runs, the bar offers nothing to start, only the progress.
- Single files are an offer, not a step. When a file that can be commented is in front, the bar shows an
  ordinary, never highlighted button to have it commented. The bar never leads from file to file and
  counts nothing.
- *Files worth a closer look*, built from what is known: imports against the layers and outward effects by
  name list (facts), entry points of functions and outside places from the overview (AI statements). The
  list stands on the start page and says it is not a task list.
- Order: files with a contradiction first, then by number of reasons, facts before statements. This is a
  choice, not a risk ranking, and the list says so.
- Not suggested, and named: files outside the scope and overview paths that are no read file. A missing
  file is not thereby unremarkable.
- No button in the bar sends anything; the question before each call stays.
- The project summary carries per file the kinds of outward effect found (searched only in code in scope).

**Superseded/changed by**

- The guided way ends at the fixed classification since 24, and continues into check points (36, 55, 67).
  The frame step comes first since 28. A scope narrower than the plan is named first: 54.
- Opening a project again leads to the page "where you stand" (81), which names what the release rule still lacks; the next step stays in the bar.
- "Start the triage" stands in the box on the start page as well as in the bar (82).

## 24. Classification in the app
2026-12-04

**Decision**

- Build the classification, after a sketch that was accepted. Only the classification; check points,
  findings, verdicts, roles and check sheet are not part of it.
- Already decided before: the thirteen questions S1 to S13; confirmation by checkbox; pre-setting from
  what ainalyxr can read (3, 8); the threat assumption as S12 (8); and the table of which check point
  applies when and when it is mandatory (adopted in 7).

**Behaviour** (accepted with the sketch; details are the implementer's)

- *Where.* A "Classification" tab and step, a right-hand window "What follows", a status-bar cell. It
  exists only once an overview exists.
- *Pre-set with origin.* Every answer is pre-set and names its origin: fact (read by ainalyxr, with up to
  three places), AI statement (overview), guidance (a wording in a guidance file), or the user's own
  decision. The user confirms or changes; he fills nothing in.
- *Nothing found.* A pre-set "no" only means "nothing found" and is shown as such. Only the user's tick
  turns it into "no", as his decision.
- *Contradiction.* If a fact stands against a missing AI statement, the fact decides the pre-setting and
  the row names the contradiction. If only the overview says something, "yes" stands with the note that
  there is no read place.
- *Deviation.* Changing a pre-set yes or no needs a reason; without one the row cannot be confirmed.
- *Bulk confirmation.* One button confirms all unremarkable rows. Rows with contradiction, deviation or
  changed basis, and questions without proposal, are not included.
- *Without proposal.* S10 (protection need), S11 and S13 are not proposed; the user chooses.
- *What follows.* The right window counts how many of the 36 points apply, which are mandatory, which
  inform, which do not apply and why. Until fixed, the numbers are called provisional.
- *Fixing.* Only when all answers are confirmed. Afterwards nothing can change until "change
  classification" is pressed.
- *Binding.* Each confirmation remembers what it rested on. If the read code or the overview changes so
  that an answer would be pre-set differently, only that answer reopens; the others stay confirmed. A
  fixed classification is then no longer valid and says so.
- *Storage.* `classification.json` in ainalyxr's folder of the project. A damaged file is not repaired;
  the classification then starts empty.
- *Calls.* The classification sends nothing to a model; it reads what exists.
- *Sources of facts* (without AI, from name lists): listening entry, network access, started programs,
  writing data, concurrency, handling of secrets; third-party packages from `package.json`,
  `pyproject.toml`, `requirements.txt`, `pom.xml`, `build.gradle`, `go.mod`, `Cargo.toml`; tests by path;
  target environment and exclusions by phrases in guidance files. The lists are written for Python,
  JavaScript, TypeScript and Java and are hints, not proof: a hit proves the line, not the behaviour, and
  no hit proves nothing.

**Interpreted** (deviations from the sketch, decided while building)

1. Sixteen answers instead of thirteen. Three check points (UB3, TE2, LY1) depend on conditions the
   thirteen questions do not ask: whether tests exist, whether the guidance requires a separation, whether
   it explicitly excludes something. They are confirmed like questions; otherwise a "not found" would
   switch a point off without the user's decision.
2. S1 and S9 can be replaced by the user's own wording.
3. S2 and S5 are never pre-set "yes" from the overview: L8 does not say whether a connection is accepted
   or opened, or whether data is read or written. An entry there only asks for a look.
4. DF3 and SE3 are computed in simplified form and say so (DF3 with "S2 or S3", SE3 with S4).
5. If the scope holds files for which no name lists exist, the page names the extensions and their count.
6. Fixing is refused while the overview is stale.
7. No role is recorded; the page says that it does not state who fixed the classification.

**Superseded/changed by**

- Target environment catalogue at S13: 26. S2, S3, S9, S12 and S13 pre-set from the frame: 28. The guided
  way now ends at the fixed classification, replacing the statements in 22 and 23.

## 25. "Comment" instead of "explain"
2026-12-04

**Decision**

- The action to have a file explained is called "comment" (German "kommentieren lassen"), uniformly for
  button, state and result: commented, not commented, comment stale; "code with AI comment".

**Behaviour**

- Changed: UI texts and the two related service messages. Where the word alone could be confused with
  comments in the source, the UI says "AI comment" or "comment of the AI". The thing itself is unchanged:
  AI text between the lines, in the view and never in the file, marked as an AI statement (9).
- Not changed: the prompt (it already says "you comment"), names in code and in stored results, and older
  documents, where "explain" still means the same.

## 26. Catalogue of the target environment
2026-12-04

**Decision**

- S13 ("frame of the target environment") is to be filled by a catalogue of the target environment and
  brought into the review. A sketch was made first and accepted. Only the catalogue in the classification
  is built.
- Already decided before: the target environment's catalogue as the third source of the standard (3); S13
  as a classification question; the release rule (3).

**Behaviour** (accepted with the sketch; details are the implementer's)

- *Where catalogues lie.* With ainalyxr, never in the reviewed project: a project that brings its own
  standard reviews itself. Catalogues are files in the folder `kataloge` under ainalyxr's data folder; the
  app names the folder and rereads it on every display. There is no import dialog that opens files of the
  machine and no second copy that could diverge from the file.
- *Only tightens.* A catalogue makes points of the fixed catalogue mandatory and brings points of its own
  (EN1, EN2, …). It switches no point off and makes none less strict; the file format has no key for that.
  A point that does not apply to the project does not become mandatory through the catalogue, and this is
  stated.
- *Own points.* Text only, or with one of three rules: forbid a kind of effect, restrict third-party
  packages to a list, show the places of a kind. The kinds are those ainalyxr reads without AI: network,
  programs, inbound, writing, concurrent. Own points always apply; the catalogue says whether they are
  mandatory.
- *Comparison* without AI against what ainalyxr read. Outcomes besides "text only": a rule stands against
  a read place (with jump), nothing found, all packages on the list, places shown. A comparison is no
  verdict; "nothing found" never means "complied with" and is shown as such.
- *Origin.* "Target environment" is a fifth origin beside fact, AI statement, guidance and the user's
  decision, with a colour of its own. What comes from a catalogue is the operator's statement, not
  ainalyxr's.
- *What follows* counts the environment's points, names its mandatory points separately and says what
  was counted with. With a catalogue, "may go" means "may go into this environment".
- *One environment.* Exactly one catalogue or none per classification.
- *Binding.* The confirmation of S13 is bound to the file's content (SHA-256). If it changes, S13
  reopens, a fixed classification is no longer valid, and ainalyxr names what changed by comparing with
  the copy it laid down with the classification at confirmation.
- *File format.* JSON with German keys and a format number (documented with the engineering docs). A file
  is read whole or not at all: an unknown key, a wrong type, an unknown point or a duplicate id makes it
  unreadable; S13 names the file with the location of the error and does not offer it. Nothing is repaired
  or skipped (16): a silently dropped rule would look like a complied one. Symbolic links are not read. If
  a chosen catalogue is gone or unreadable, its points do not count, S13 says so and must be answered
  again.
- Limits the app states: the comparison matches names from lists for Python, JavaScript, TypeScript and
  Java only; package names are compared case-insensitively from the project files, without versions or
  transitive packages; a hit proves the line, not the behaviour; who confirmed S13 is not recorded.

**Open, not decided**: who writes and maintains a catalogue and how ainalyxr knows it comes from the
operator; several target environments per project; which rules operators need; which role accepts a
residual risk at an environment point; where catalogue and comparison stand in the check sheet.

**Superseded/changed by**

- Picture of the environment: 27. The environment is chosen in the frame since 28. EN points become check
  points in 36. Prefix renamed from the old id to EN in 44; a file still using the old prefix is refused.
  The format key was renamed with the product (46).
- The catalogue is the statement of the user of ainalyxr, with an editor for points and rules; place in the
  check sheet and the report; residual risk with roles; rules with the editor: 72.

## 27. Picture of the environment
2026-12-04

**Decision**

- An environment can be described as a clickable picture: zones, nodes, services and ways (servers,
  workstations and so on) can be added and removed. The kind of a node is freely extensible. A sketch was
  accepted; only the picture within the catalogue is built.

**Behaviour** (accepted with the sketch; details are the implementer's)

- *What a picture is.* Zones from outside to inside, nodes within zones, services at nodes (protocol and
  port at the service), ways between them. A way leads from a node to a service of another node and has a
  direction.
- *Describing* by clicking: zones, nodes, services and ways can be added, changed and removed; zones moved
  outward and inward. ainalyxr lays out the picture; nothing is drawn by hand. Removing a node removes its
  services and the ways from and to them. A zone can be removed only when no node is left in it.
- *Kind of node.* Free text with suggestions (server, workstation, foreign service, foreign users) and an
  own entry. "Foreign" is a separate tick. The kind does not affect the comparison.
- *Whose statement.* The picture is the operator's statement about the environment. ainalyxr does not
  check it and says so above the picture.
- *Position of the project.* The reviewer sets the project on a node, or there as a service, with a click.
  ainalyxr proposes nothing: where the software is to run does not stand in the code.
- *Comparison* without AI: network accesses read by ainalyxr against the ways from the project's node; a
  listening entry against the position as a service. States: fits a way, fits by protocol, only via an
  intermediate node, no way. A comparison is no verdict; "no way" means "not drawn in the picture", never
  "blocked".
- *Only tightens.* The picture makes nothing mandatory and switches nothing off. A catalogue point can
  refer to it with a fourth rule, `wege`: connections only along drawn ways (`hinaus`), reachable only as a
  drawn service (`herein`).
- *What follows* shows the position, the ways out, from where the project is reachable, and the comparison
  in one line.

**Interpreted** (where the sketch was silent or the build differs)

- ainalyxr writes catalogue files, and only on a click: "new target environment" (a new file with an
  empty picture, never replacing an existing one) and "save" in the picture (only into the file it was
  opened from, and only if that file still has the same content). What it writes is validated as strictly
  as any file it reads.
- Describing is a draft with save and discard. What is shown and compared is always the saved state, so
  that S13 reopens once per saved version, not per click. When the version field is a number, the app
  suggests the next one.
- Points and rules are still written by the operator into the file; the app has no input for them. Without
  a point using `wege`, the comparison is shown but counts at no point.
- Inbound is compared only by whether the project is placed as a service; ports and protocols in the code
  are not compared.
- L8 statements about the network stand next to a comparison row when they name the same file, otherwise
  separately. ainalyxr never maps words onto nodes (16: never merge by name alone).
- Protocols are free text with suggestions; for a protocol without a known library name, the app warns
  that nothing read will ever match it.
- The "network" name list was extended by libraries from which a protocol can be read (database, mail,
  FTP, LDAP, message-queue libraries). This changes what S3 and the rule "forbidden: network" find.
- Format 2 of the file with the key `umgebung`; format 1 is still read. A format-2 catalogue may consist of
  the picture alone. The picture too is read whole or not at all: an unknown zone, a way into nothing, a
  way to the own node, a duplicate way or a duplicate id makes the file unreadable. Limits: 12 zones, 200
  nodes, 30 services per node, 1000 ways.
- *Binding.* Saving changes the file's content: S13 reopens, a fixed classification is no longer valid,
  and ainalyxr names what changed in the picture. Setting, moving or removing the project's position also
  reopens S13. If the node or service of the position no longer exists, ainalyxr says so and the comparison
  of ways is missing until the project is placed again.
- Limits the app states: the protocol is read from the library name, the target only where the address
  stands literally on the same line; a network drive looks like a file; "no way" does not say the
  connection fails, and "fits a way" does not say it is allowed; whether code uses an intermediate node and
  whether that node forwards is said by neither picture nor code.

**Open, not decided**: who describes an environment and how ainalyxr knows the picture comes from the
operator; firewall rules, rights, users and operating systems in the picture; several positions of a
project; reading configuration to find targets; whether the project's zone suggests a protection need;
proxies as a state of their own; editing points and rules in the app; place in the check sheet.

**Superseded/changed by**

- The position belongs to the project's frame since 28, not to the classification.
- The picture is the statement of the user of ainalyxr; in the check sheet and the report; no protection need
  from the zone; firewall rules, rights, users, operating systems, proxies and targets from configuration
  requested: 72.

## 28. Frame first: target environment before the first question
2026-12-04, addenda the same day

**Decision**

- The target environment must be set much earlier and considered from the start: software on a standalone
  computer deserves a different assessment than a service in a network. A sketch with two parts was
  accepted; part 1 is requested and built. Part 2 (an AI question "in this environment", AI results bound
  to the environment, a table of what a change makes stale) is not requested.

**Behaviour** (accepted with the sketch; details are the implementer's)

- *Step "Frame".* A step of its own between "Read" and "Triage", with its own page and two settings: the
  target environment and the threat assumption. Opening a project without a complete frame shows this page
  first.
- *Answers.* Standalone without network, workstation in an intranet, service in an intranet, service
  reachable from the internet, an operator's environment, not yet known. ainalyxr proposes none: where the
  software is to run does not stand in the code.
- *What was read.* Above the answers stands what was read without AI (places that accept connections,
  access the network, write data, start a program). Each answer shows how many of its rules stand against
  something read, with jump to the place. If nothing stands against it, the page says that this does not
  mean the answer fits.
- *Before the first question.* Without a set target environment no question goes to a model; the service
  refuses it, not only the UI. "Not yet known" is an answer.
- *"Reviewed for" strip* above the work on every page: target environment, with a picture also node and
  service, plus the threat assumption, with a way to change. If something is missing, the strip says so.
- *Operator's environment* opens the catalogues: choose, create, set the project on a node. Catalogue,
  picture and comparison are as in 26 and 27.
- *Mandatory points* follow from the environment as soon as it is set, not only with S13's confirmation.
  The right window shows before the overview what the environment makes mandatory and brings along; the
  comparison without AI is available before the overview.
- *Suggested files.* Files where something read stands against the environment come first and carry the
  reason with a mark of its own.
- *The classification only confirms.* S2, S3, S9 and S13 are pre-set from the frame. S12 and S13 have no
  selection in the classification; they show the setting and lead to the frame.
- *Two layers.* Overview and comments ask the model, as before, without the target environment. They stay
  valid when the environment changes and say nothing about it. The app says so in the frame and in every
  question before sending.
- *Only tightens.* No situation and no catalogue switches off a point of the fixed catalogue, not even the
  standalone computer without network.

**How the environment enters the classification** (implementer's choices): it ticks, never unticks.

- S2 "accepts connections": if the environment says the project is a service there, "yes" is pre-set even
  when nothing listening was read, and the row says so. If it says the project accepts no connections and
  a listening entry was read, "yes" stays because the place stands in the project, and the row names the
  contradiction.
- S3 "goes to the network itself": the environment pre-sets nothing; a reachable network is not a used
  network. Only "no network" against a read network access is named as a contradiction.
- A picture never says "no network": a missing way is not drawn, never blocked. Whether the project is a
  service there follows from the set position; without a position the picture says nothing about the
  project.
- S9 is pre-set with name and description of the environment and can be replaced by the user's words. S13
  is the name from the frame.
- The answers' basis includes the environment. Changing it reopens the answers that rest on it, and a fixed
  classification is no longer valid.

**The simple situations are a proposal, not a decision.** They are built into ainalyxr and behave like a
catalogue. Which points they make mandatory and which own points (SN1 to SN5) they bring were chosen by the
implementer. The app marks this at the answer, on the environment page and in the right window. A
confirmation of S13 is bound to the proposal's number.

**Interpreted** (where the build differs from before or from the sketch)

- Environment and position belong to the project in the frame; the classification shows them and lets them
  be confirmed. An earlier S13 answer and position are not carried over: a silently adopted environment
  would be a setting the user did not make. A project with an overview also needs the frame before the next
  question goes to a model.
- Counted are the rules of a situation against which something read stands, with at most three places per
  answer, using the same comparison as a catalogue.
- SN3 shows the places with network access and decides nothing; whether a target lies in the own network is
  not read.
- A new catalogue is created in the frame under the operator's environment and is then selected for the
  project.
- With a fixed classification the answers are locked until the user chooses "change the target environment
  anyway"; the page first says what this causes. The service does not enforce the lock: a change reopens
  the answers and invalidates the classification, so nothing stays silently valid.
- The name `keiner.json` (German "none") is allowed for a catalogue file, since "none" is no longer an
  answer to S13 and "not yet known" is no file.
- "Not yet known": only the guidance and the fixed catalogue apply. The page says the review result then
  says nothing about whether the software may go into a particular environment. S13 carries the value
  visibly; nothing reads it as "no target environment needed".
- If the chosen catalogue is gone, the frame is incomplete and never done, the strip says so, the
  catalogue's points do not count, and S13 has no value. The same applies to a position that no longer
  exists in the picture.
- The word "frame" here is a third meaning beside the fixed frame of the eight overview questions (8) and
  S13's name.
- Limits the app states: the environment enters no prompt; a hit proves a line, not behaviour, and no hit
  does not mean absence; at most three places per point are compared; the simple situations know no mixed
  forms.

**Addendum 1 (same day): what stands at an answer.** A bare sentence like "something read stands against
it: one rule" read like a verdict. Now the answer states what the environment says, what ainalyxr read and
where (for example: this situation includes "does not go to the network" (SN1); ainalyxr read a network
access at one place in one file), followed by the note that this is a comparison of names, not a verdict.
More than three points are not listed one by one; the page says how many more there are.

**Addendum 2 (same day): the page asks.** The frame page was well structured but not clearly a place where
one must choose. Rebuilt after a clickable sketch shown in the conversation:

- Two numbered questions, "Where is the software to run?" and "What does the review assume?", with the
  number of open questions above them.
- Each answer is a row with a radio button that shows the stored answer, not the click: if the service
  refuses a change, it does not look done.
- The first unanswered question is outlined and asks for an answer. An answered question collapses to one
  line with "change"; the next moves up.
- At an answer stands only what in the code speaks against it, in one line with the place. Mandatory points
  and the full comparison stand at the chosen answer and in the right window. Below the answers stands once:
  if nothing red stands at an answer, ainalyxr read nothing against it, and that does not mean it fits.
- The operator's environment opens a second choice, "which catalogue?"; until one is chosen, the previous
  answer stays valid and the page says so.
- When both questions are answered, a button leads to the next step. "What a later change causes" is
  collapsible; the sentence that the AI does not learn the environment stays visible.

**Addendum 3: wrapping long cited locations.** A reference to a cited location at an answer and in the
detailed list wraps at its slashes. It is not shortened; the full path and the click stay. Each reference
is a block of its own; the browser may also break at a hyphen, and a single segment wider than the line
breaks within itself.

**Open, not decided**: part 2 of the sketch; the simple situations and their points; whether an environment
may switch a point off (so far: no); whether the environment should enter the overview prompts (the built
variant is "two layers"); whether a project should adopt an earlier S13 answer.

**Superseded/changed by**

- Further situations: 30 and 49. Changing the threat assumption only in the frame: 52.
- Switching off a point: never; the environment stays out of the overview prompts; no S13 adopted from another
  project; the simple situations accepted; part 2 stays an idea: 72.

## 29. Analysis tools in a reviewed directory, stage 1
2026-12-04

**Decision**

- Reviewed directories may contain fragments of analysis tools such as REA or Ghidra, possibly beside
  reconstructed software. They are to be found but not taken into the review of the product. The confirmed
  reading: tools and their leftovers are not the product; ainalyxr recognises them without AI while reading,
  names them with place and reason; they go to no model and into no read fact, but are never missing
  unsaid; they are excluded beforehand, and the user can take them back in.
- Stage 1 (named tools by fixed marks) is built. Stage 2 (foreign projects within the project in general)
  is not requested.

**Behaviour**

- Fixed marks, at any depth:
  - Ghidra installed: `ghidraRun` and `Ghidra/application.properties` in the same folder; the whole folder
    belongs to it.
  - Ghidra project: `X.gpr` with a folder `X.rep` beside it; both.
  - REA source: a `package.json` named `rea-agents`; the folder of that file.
  - REA installed: `node_modules/rea-agents/package.json`; the `rea-agents` folder.
  - REA installed: a `package.json` with `rea-agents` as its only dependency; the whole folder, even if its
    `node_modules` was not read.
- The root directory itself is never a finding: whoever reviews Ghidra or REA reviews the product. What lies
  inside another finding is not named a second time.
- *Excluded on first sight.* A recognised place enters the excluded folders once when opening, also in a
  project whose scope was already stored. ainalyxr remembers which places it treated so; one the user takes
  back in stays in.
- *The plan brings nothing back.* When the triage's proposal is applied to the scope, excluded tools stay
  out. Only the user takes them in.
- *Scope window.* A block "analysis tools": per finding the tool, the file count, the places, the state
  (excluded, excluded via a parent folder, or how many files are in scope) and "recognised by" with the
  mark. A tick includes or excludes a finding. Below stands which tools ainalyxr knows at all, and that
  "nothing recognised" does not mean none is there. The files window shows how many were recognised and
  excluded.
- *Triage.* Excluded tools appear in no list of the prompt. A section of its own names them with place,
  kind and file count and says that their files go to no model and must not be named as an area or part.
  Included ones appear like any other file.
- Read facts (frame, classification, comparisons) arise only from the scope; an excluded tool does not
  count there.
- Not recognised: analysis outputs (exports, listings, reports), decompiled code among the product's
  files, the reconstructed software itself, other tools. They have no fixed marks; the user excludes them in
  the scope.

**Interpreted**

- The marks and names of findings; that a folder that only installs REA counts wholly as REA; that the
  first-sight exclusion also applies to a stored scope and is remembered in ainalyxr's project file (never
  in the reviewed directory); that the triage names excluded tools instead of hiding them; that recognised
  places are not listed again among the folders.
- Known effect: opening a project with a stored scope the first time with this version changes the scope
  once; results bound to the old scope may become stale. A different version of Ghidra or REA with other
  files is not recognised.

**Superseded/changed by**

- "Set scope as planned" keeps the user's tool decisions: 54.
- Stage 2, foreign projects inside a project, built as a hint by fixed marks, never excluded by itself: 74.

## 30. Three noted issues fixed
2026-12-04

**Decision**

- Fix three issues the maintainer had noted earlier the same day.

**Behaviour**

1. *Opening clears the view first.* On "open", everything of the previous project disappears from the view
   (files, overview, open files, messages, held calls, an open consent question). In its place stands a
   note that the directory is being read, with the path, and that running analyses of the previous project
   continue and will appear under Analyses. If opening fails or is cancelled, the previous project stays
   open in the service (19), its view returns, the entered path stays for correction, and the message names
   the reason. Interpreted: what belongs to the view; that it returns on failure instead of staying empty;
   that the previous project's messages go once the new one opened.
2. *Situation "standalone with internet connection".* Points chosen by the maintainer from a proposal:
   mandatory RE1 (failure of the remote end); own points SN2 "accepts no connections" and SN5 "nothing goes
   unencrypted over the network". The situation says about the project: accepts no connections, a network
   is reachable. Unlike "workstation in an intranet" it does not bring SN3 (own network only), but SN5. It
   stands second, after "standalone without network". The situations are now proposal 2: an S13
   confirmation bound to proposal 1 reopens, even in a project that chose another situation. The situations
   as a whole remain a proposal, and the app says so.
3. *Messages name every failure.* A new failure used to replace an older one, against 16. Now "Messages" is
   a list: each failed call has its own entry; a newer failure of the same call replaces only its older one;
   cancelled calls share one entry; when a call later succeeds, what was said about it disappears (from a
   shared entry only that call). A message without a call (for example a refused change) is listed and not
   duplicated with the same text. Each message can be closed; with several there is "close all". The status
   bar counts all.

**Superseded/changed by**

- A sixth situation: 49 (proposal 3).

## 31. Recently opened, export, delete
2026-12-04

**Decision**

- Existing projects can be chosen from a history list, as in JetBrains IDEs. A project can be exported as a
  package to keep, and deleted from ainalyxr. Confirmed reading: the package holds only ainalyxr's results,
  never the source; a ZIP written without a new dependency; importing a package is not part of it.

**Behaviour**

- *Recently opened.* The list comes from ainalyxr's own store (`projects/` in the data folder), not from
  the browser, and is the same in browser and desktop app. It stands on the start page and behind a button
  next to "open"; in the desktop app also in the File menu. Each row names the path, the state (frame,
  triage, part overviews, overview, classification, comments) and when the project was last opened; the
  open one is marked; a directory that no longer exists is marked as not found. ainalyxr writes the time to
  `opened.json` in the project's folder on each open; for older projects the last change stands there,
  labelled so.
- *Export.* A ZIP with everything ainalyxr stored about the project (under `daten/`) and `inhalt.json` with
  date, path, id, and size and SHA-256 of every file, plus the note that the source is not included but
  answers and comments may contain excerpts. Target-environment catalogues belong to all projects and are
  not included. The desktop app asks where to save and writes the file itself; the browser receives a
  download. The archive is written with what Node brings; no new dependency.
- *Delete.* Only ainalyxr's folder of the project is deleted, never the project's directory and no
  catalogue. The row first states what will be lost (number and size of files, the state), that it cannot be
  undone, and what remains, with "export first", "delete permanently" and "do not delete". Refused while an
  analysis of the project runs or a project is being opened. If it is the open project, it is closed.

**Interpreted**

- The form of `inhalt.json` and the file name pattern (product name, folder name, date); that a failure to
  record the opening does not fail the opening; that the id the desktop window sends for an export is checked
  for the form of an id and the save path comes only from the dialog; that links and other special files in
  the folder are left out of the package and listed as omitted in `inhalt.json`; shortcut and menu name.

**Not built**: importing a package; assigning a moved directory to a stored project; whether stored results
match today's state (that shows only when opening).

**Superseded/changed by**

- Notes, review data, discarded answers and consumption are also part of the export: 34, 36, 57, 59.
- The top bar no longer has "Recently opened"; the list stands on the start page and in the File menu: 76.

## 32. Showing the prompts
2026-12-04

**Decision**

- ainalyxr shows the prompts it uses. They need not be functional: material to be analysed is shown as a
  placeholder.

**Behaviour**

- A "Prompts" view next to "recently opened", also without an open project. It shows every prompt ainalyxr
  sends (at the time five: triage, overview of a part, summary of parts, overview in one call, comment a
  file), each with when it is sent and what is inserted.
- The fixed text stands verbatim. Where material from the project or from earlier answers is inserted, a
  placeholder `‹…›` says what stands there, including sections that appear only under a condition or are
  truncated above a size.
- The view says that it shows what ainalyxr hands to the client, and that the client adds things ainalyxr
  does not see: an agent its own system prompt, LM Studio the model's chat template. ainalyxr itself adds
  nothing (checked for all three connections).
- Every consent question links to the prompt its call sends. If the triage planned only one part, that is
  the "overview in one call" prompt.
- Read-only, as text, never as HTML. The placeholder version is never sent.
- Prompts are built so that fixed text and material slots are separate. The sent prompt and the shown
  template come from the same functions, once filled from the project, once with placeholders. There is no
  second copy that could diverge from what is sent.

**Interpreted**

- The characters `‹` and `›`, the wording of placeholders and explanations, the order of prompts, and that
  the view opens over the consent question and returns to it when closed.

**Not built**: the filled prompt of a single result; editing or copying prompts.

**Superseded/changed by**

- Further prompts: check-point question (36), work instructions (45), splitting the guidance (69); staged
  summary paragraphs (62). Prompt version recorded per result: 42. Languages: 37.
- "Prompts" is an icon in the top bar: 76.

## 33. Report as PDF
2026-12-04, addendum the same day

**Decision**

- A report of the review's state as PDF, including documentation of what was examined how and where. Since
  no verdict exists yet at that point, it is a report of the state without verdict and without source text.

**Behaviour**

- A "report" button once a project is open. The dialog says what the report contains, that it contains no
  verdict and no source, and lists the commented files to choose from (all preselected). The desktop app
  produces the PDF with Electron's print function and asks where to save; the browser opens its print dialog,
  where saving as PDF is an option.
- Content (initial structure): a cover with project, path, state, date, frame and the note "interim state,
  no verdict"; the frame; what was read without AI (files, scope, excluded folders, analysis tools, gaps,
  folders); what was examined with AI (every call whose result is stored, with prompt, requested and
  answering model, time, duration, tokens, files and whether they are still unchanged, state, releases of
  possible secrets, and the triage plan); the overview (L1 to L8, cited locations, contradictions, layers
  against imports, file assignment, what the model did not see); the classification (each answer with state
  and origin, the check points that follow, environment points against what was read); the selected file
  comments; what was not examined; appendix A with the files sent per call, the start of their SHA-256 and
  their current state; appendix B with the prompts with placeholders (32).
- Read facts, AI statements and the reviewer's decisions carry visibly different marks. Stale results are
  shown as stale. What is missing stands in a section of its own, not in small print, beginning with: nothing
  was executed, and there is no verdict.
- No source: file comments come without the file and without the quotes they are anchored on. Overview
  answers may quote single lines; the cover says so.
- No new dependency. The report is rendered for printing only, as text, never as HTML. The PDF footer is
  fixed text with page numbers; nothing from the project enters it.
- Addendum: the classification stands in the report as a block per question (id and question with the state
  on the right; below it the answer at full width, a deviation reason, then each origin with its mark, and
  the notes) instead of a table that broke long answers into one word per line.

**Interpreted**

- Structure, order and wording of the report; all commented files preselected; comment quotes omitted; the
  file name pattern; contradictions counted as in the app. There is no version number on the cover because
  ainalyxr has none.

**Superseded/changed by**

- Notes: 34. Check sheet and decision: 36. Colours: 40, 41. Prompt versions: 42. Contradictions and work
  instructions: 45. Logo: 48. Consumption: 59. Staged summary: 62. Guidance as standard: 69. Section numbers
  shift accordingly.
- The report button is an icon, available from the overview on: 76.

## 34. Reviewer notes
2026-12-04

**Decision**

- The reviewer can take notes in various places, and they appear in the report. The implementer's reading
  (places, kind of note, storage, report, what does not belong) was accepted.

**Behaviour**

- *Places:* the project; a file, whole or marked lines in the viewer; a question of the overview (L1 to L8;
  L5 and L6 share one section and one place); a classification question, beside a deviation reason, which
  stays as it is. A note changes no answer.
- A note is free text with a date, without status, without verdict, and is not a finding. It can be changed
  at any time (the change date is shown) and deleted after a confirmation in the app. It goes to no model: no
  prompt is built from it, and every input says so, together with the fact that it appears in the report and
  the export and may be passed on with the PDF.
- A note on a file is bound to the file's hash as it was when written; the hash is set by the service, not
  the UI. If the file changes, the note stays where it was written and is marked as written to an earlier
  state of the file; if the file is missing, that is stated. It never moves to other lines.
- In the viewer: a button for a note on the marked lines (without a selection, the cursor line). Marking only
  reads; the viewer stays read-only and nothing is written into the file.
- "Notes: N" in the status bar opens all notes ordered by place, with a jump to each; notes on the project
  are created there.
- *Storage:* `notes.json` in ainalyxr's folder of the project, so it is part of the export (the table of
  contents says so) and deleted with the project; the project list and the delete confirmation name the
  number of notes. Changes are written one at a time, next to the old file and then renamed. A damaged file
  is refused whole, never repaired: ainalyxr then shows no note, says why and where the file lies, and writes
  nothing over it.
- *Report:* every note at its place (project under frame, overview under the question, classification under
  the row, file at its comment when included), plus a section of its own with all notes; file notes also
  without an AI comment, with line range and without code. A mark "note" separates them from facts, AI
  statements and decisions.

**Interpreted**

- Colour and wording; limits of 4,000 characters per note and 2,000 notes per project; that a note on the
  whole file is also bound to the hash; that notes on the overview stand only at the whole project's overview,
  not at a part's; that the report always contains all notes.

**Not built**: notes of several named persons (no roles yet); notes on single calls or on the triage plan; a
report without notes.

**Superseded/changed by**

- Notes on check points: 36. Notes in a column beside the code instead of above it: 51. Line notes as a bar in
  the gutter instead of a marker between lines: 53.

## 35. Check points and closing: sketch
2026-12-04

**Decision**

- The missing check points and closing are to be shown first as a sketch, then built: stage 1 the 36
  catalogue points with closing, stage 2 the splitting of the guidance.

**Behaviour** (the sketch; a proposal at this point)

- Shown because already decided: six verdicts per point, five per finding; a finding that holds makes its
  point not met; residual risk with prior state, role, reason and date; "not applicable" with reason; bulk
  confirmation only under the decided condition for "unremarkable", mandatory points one by one; ainalyxr shows
  the rule and does not decide; the decided order of the check sheet.
- Proposed:
  - GD0 stands as a mandatory point for the guidance until it is split into statements in stage 2; it cannot
    be met, only accepted as residual risk. This keeps the rule honest.
  - Per point a fixed question to a model with a fixed answer form (deviation yes, no, partly, unclear, plus
    single findings with cited locations), also per group, only on click with consumption and prompt. Single
    findings become findings the user judges; cited locations are checked.
  - At the point stand what ainalyxr read, statements from overview and file comments as AI statements, and
    notes on the same file. Notes still go to no model.
  - "External evidence" for points that need a test: the user's statement, not a fact.
  - The user's decision "may go", "may not go" or "not yet decided", with reason, date, role and state. "May
    go" is offered only when the rule holds; "may not go" always.
  - When a file changes, verdicts and decision stay and are marked stale, with the points that rest on the
    file; nothing silently resets.
  - The PDF report gets the check sheet and the decision.
- Open at the time: wording of the 36 questions; whether findings of different answers with the same cited
  location are merged; high protection need with separate roles and four eyes; a source for known
  vulnerabilities (SC3); where deselecting a mandatory point is shown.

**Superseded/changed by**

- Accepted and built as stage 1 in 36.
- A sixth part of the check sheet, the target environment, follows the parts named here: 74.

## 36. Check points and closing, stage 1
2026-12-04

**Decision**

- The sketch of 35 is accepted and stage 1 is to be built. Its proposals are thereby decided: GD0 can only be
  accepted as residual risk; a fixed AI question per point, also per group, only on click with consumption and
  prompt; facts, AI statements and notes stand at the point; "external evidence" is the user's statement, not a
  fact; "may go" is offered only when the rule holds, "may not go" always; a changed file marks verdicts and
  decision stale and resets nothing; the report gets check sheet and decision. Notes go to no model. Stage 2
  (splitting the guidance) is not requested at this point.

**Behaviour**

- Two steps after the classification, "Check points" and "Closing", available once the classification is
  fixed. The points that apply are the catalogue points the classification lets apply, plus GD0 and the EN
  points of the target-environment catalogue. Mandatory points come first in each group; what does not apply
  is named per group.
- Six verdicts per point (stored keys `offen`, `auto`, `erfuellt`, `nicht`, `na`, `risiko`: open, evidenced
  automatically, met, not met, not applicable, residual risk accepted). Five per finding (`offen`, `stimmt`,
  `stimmtnicht`, `test`, `unerheblich`: open, holds, does not hold, needs a test, irrelevant). "Not applicable"
  and "residual risk" need a reason; residual risk shows the prior state, the role and the date. A finding that
  holds makes its point "not met", and "met" is then blocked.
- At the point: what "met" means, what ainalyxr read (fact), statements of the overview (AI statement), notes on
  the point and on the files it names.
- Questions to a model per point or per group with a fixed answer form (deviation `ja`, `nein`, `teilweise`,
  `unklar`; single findings with cited locations; what was not seen), only on click, with consumption in
  tokens, a check against the client's limits and a link to the prompt (the sixth prompt in the prompts view).
  Single findings become numbered findings; every cited location is checked against the code and shown with its
  state.
- Bulk confirmation per group for unremarkable points under the decided condition; mandatory points, deviations
  and open points one by one.
- The state of the release rule in the right window and in the closing: what is met, what is pending, what is
  stale, with a jump to the point. ainalyxr does not decide.
- The decision: "may go" (`darf`), "may not go" (`darfnicht`) or not yet decided, with reason, date, role and
  state; it can be withdrawn at any time.
- Stale: if a file on which a verdict rests changes, the verdict stands as stale with the file; if the state
  changes, the decision stands as stale with its reason.
- Notes on check points, listed under their own heading.
- Report: release rule and decision on the cover; a section "check sheet" with its five parts in the decided
  order, the findings with cited locations and every point in detail; "what was not examined" names points
  without verdict, stale verdicts and a missing or stale decision.
- Storage: `review.json` in ainalyxr's folder of the project, so part of export and delete.

**Interpreted** (everything here is the implementer's choice or an observed limit)

- Wording of the 36 questions and of what "met" means per point.
- Only MI2 can be "evidenced automatically", because only there ainalyxr reads enough without AI.
- Not put to a model, each with a reason at the point: GD0, CX1, NA2, SC3, TE3.
- A question sends the guidance and the whole code in scope. A project that does not fit into one call cannot
  be asked; the app says so before sending.
- Estimate: output 1,200 tokens plus 2,500 per point; input plus 1,500 bytes per point; unmeasured.
- An answer is taken over whole or discarded, never completed. At most 12 findings per point as a limit in the
  prompt, asking what it left out; more than 40 findings or more than 10 cited locations on one finding discard
  the answer. Cited locations are not truncated.
- Asking again replaces the answer; judged findings stay, marked as from an earlier answer; unjudged ones go;
  numbers are never reused.
- Findings of different answers are not merged, not even with the same cited location; a finding belongs to
  the point whose answer named it.
- A verdict rests on the guidance, the files the facts name and the files of the last answer. Once a point was
  asked, any change in the code sent makes its verdict stale.
- A stale verdict counts for the rule only once it is set again (stricter than the sketch).
- "Not applicable" with a reason counts at a mandatory point (as decided in the mandatory-point rules).
- At high protection need the app shows "role not evidenced"; "may go" stays selectable if the points carry it,
  and the app says that four eyes are not evidenced.
- The decision is bound to all files in scope and to the verdicts; a new file in scope or a reopened
  classification makes it stale.
- "External evidence" only at test and maintenance points, or where one already exists.
- File comments do not stand at the point; only facts, overview statements and notes.
- Verdicts on points that no longer apply after a changed classification are named and do not count.

**Not built**: stage 2; deselecting a mandatory point; roles and four eyes; sandbox and tests in ainalyxr; a
source for known vulnerabilities (SC3).

**Superseded/changed by**

- Next open point in the bar: 55. Guidance on what to do when the rule still fails: 67. Stage 2 (GD1 …): 68, 69.
  Colours of verdicts in the report: 41.
- Deselecting a mandatory point: not possible; a source for SC3 stays an idea: 72.
- Decision 94 extends the effect of a confirmed finding after a fix and the closing of
  a follow-up review (96).

## 37. Languages: German and English, more possible
2026-12-04

**Decision**

- Languages German and English, for the app as well as prompts and responses. ainalyxr is not tied to
  German or EU law (law belongs in a target-environment catalogue), so English is added and further languages
  must stay possible.
- Confirmed reading: one switch for everything; languages built in and type-checked instead of loaded at run
  time; stored answers never translated; languages before colour schemes. The language rules and the glossary
  are kept in a language-rules document.

**Behaviour**

- One language switch; it covers UI, desktop menus and dialogs, the PDF report, service messages, the fixed
  prompts and thereby the language of answers. It is stored in `settings.json` in ainalyxr's data folder,
  shared by web and desktop. Switching reloads the UI; running analyses continue in the service.
- Per language one folder with all texts in the core (`packages/core/src/texts/<id>`) and in the UI
  (`apps/ui/src/app/i18n/<id>`), plus one file each in service and desktop. German defines which texts exist;
  every further language is typed by the German one. If a text is missing, the build fails; nothing silently
  falls back to German. A test checks that every language has the same texts and none is empty.
- The German texts stayed identical character for character.
- The English prompts say the same as the German ones: the same limits, the same question about what a limit
  left out, the same answer form. Keys and fixed values of the answer form stay German (`befunde`,
  `abweichung` with `ja`, `nein`, …); the English prompt says to use them as given and asks for free text in
  English. The prompts view shows the prompts of the current language.
- Every stored model answer carries the language of its prompt. If it differs from the current one, it is
  marked as an answer in the other language, not translated (at the overview, file comments, check-point
  answers, triage plan and in the report). Results from before carry none and count as German.
- Stored values, ids and compared tokens stay the same in every language; where a German word was both value
  and display (threat assumption, protection need, origin, verdicts, states of files and calls), the display is
  now translated separately.

**Interpreted**

- The glossary and all English wordings are the implementer's; no native speaker has reviewed them.
- The language applies in the service to all at once (one service, one person); a call takes the language
  current at its start.
- Never translated: answers, notes, reasons, catalogues, part names from the triage, a stored Git state. After
  switching, both languages can stand on one page.
- The part "remaining files" keeps its German internal name because results are found by part name; it is
  displayed translated.
- The pre-setting reason of S9 is always built from the German texts so that switching does not reopen a
  confirmed answer.
- Three patterns that read free answer fields also recognise English words ("none", "dependency", "library").
- The agent list is determined again after switching, since it contains texts.
- Switching between holding a call (possible secret) and releasing it holds it again.
- An unreadable `settings.json` leaves the language German and is not repaired; it is replaced at the next
  switch.
- Always German: the service's process name, a command-line import tool, one LM Studio message before settings
  are loaded. Monaco's own UI is not translated.

**Superseded/changed by**

- Switching only without an open project; a project bound to its first call's language: 47. The switch moved to
  a Settings dialog: 52.

## 38. Colour schemes: sketch
2026-12-05

**Decision**

- Four light and four dark colour schemes in turquoise, blue, violet and petrol. The implementer's reading
  was accepted and shown as a sketch: choose hue and light, dark or "as the system"; the scheme colours bars,
  accent, links, primary button and selection; colours of meaning stay distinguishable and give way where they
  clash with a hue; Monaco follows; the PDF report stays light and neutral.
- On the sketch: build it; keep the existing warm scheme as an additional one; apply the one correction found.

**Behaviour** (proposal of the sketch, accepted in this entry's last decision)

- Choice of hue and mode, stored like the language in `settings.json`, shared by web and desktop, switching
  without reload.
- An accent of its own for primary buttons, the current step and pressed buttons. Previously the ochre of AI
  statements was also the accent; with the schemes they separate, and AI statements stay ochre in every scheme.
- Colours of meaning give way: with turquoise and petrol the fact colour becomes olive green, with blue the
  target-environment colour blue-green, with violet the note colour rosé. Red for warnings stays everywhere.
- Monaco gets a theme per scheme and stays read-only. Fixed colour values in components are replaced by
  variables.
- Default on first start: petrol, "as the system". Hues, override colours and default were chosen by the
  implementer; the maintainer set the four hues and the number of schemes.
- The one measured defect: white text on the ochre primary button of the old light scheme (3.9 : 1, below
  WCAG 2.1's 4.5 : 1).

**Superseded/changed by**

- Built in 39. "The report stays neutral" was narrowed to "the report stays on white" by 40.

## 39. Colour schemes, built
2026-12-05, three addenda the same day

**Decision**

- Build the sketch of 38; the previous warm scheme stays as an additional one; the one correction is the
  contrast of the ochre primary button.

**Behaviour**

- Five hues (turquoise, blue, violet, petrol and "Classic", the previous scheme), each light and dark, plus "as
  the system". Switching applies at once without reload; "as the system" follows the system while the page is
  open.
- Stored in `settings.json` beside the language. A file from before with only the language counts as petrol,
  "as the system", without error. An unknown value falls back alone to its default, is reported as a problem and
  is not repaired. The service refuses an unknown scheme.
- Default on first start: petrol, "as the system". Existing users therefore see petrol after the update until
  they choose "Classic".
- An accent of its own for primary buttons, the current step, pressed buttons, tabs, the frame questions, ids of
  questions and running analyses. AI statements stay ochre in every scheme, as do the "commented" badge and the
  note above the overview, both of which mark AI statements. The next-step bar uses the scheme's selection
  colour instead of ochre.
- Override colours: fact olive green with turquoise and petrol, target environment blue-green with blue, note
  rosé with violet, each light and dark.
- Monaco takes its theme from the same CSS variables as the page (background, line numbers, current line,
  selection, keywords in the accent). With "Classic" keywords keep Monaco's own colours. The viewer stays
  read-only.
- The PDF report has its own light colours and follows no scheme.
- The correction: the accent of "Classic" light is a darker ochre (`#8f6a18`, white text 4.9 : 1). The ochre of
  AI statements is unchanged.
- Addendum 1 (colours not clean): the "reviewed for / threat assumption" strip is chrome and follows the scheme
  instead of carrying the environment's meaning colour; focus rings, checkboxes and radio buttons in dialogs
  take the scheme's accent instead of system colours; borders and outlines mix a meaning colour or the accent
  with the background (light 45 %, dark 35 %) while text, marks and filled areas keep their colour.
- Addendum 2: the tab of an open side tool window carries the same sign as the main and bottom tabs, an accent
  stroke at the edge facing the window, with full-strength text.
- Addendum 3: a condition that names classification questions only by id (for example "applies if: S3") shows
  the question's title on hover. The core supplies the title in the current language (`conditionHint`); the hint
  says nothing about how the question is answered.

**Interpreted**

- The name "Classic"; which places get the accent and which stay AI ochre; Monaco theme colours; the mixing
  ratios and which places are mixed; a stroke rather than a darker background for the active side tab.
- Limits: with "Classic" dark the accent is exactly the AI ochre, because the scheme was to stay as it was apart
  from the one correction; there primary button and AI mark differ only in shape. Turquoise and petrol are close
  in dark mode. OS windows and menus follow the mode only as far as browser and Electron implement
  `color-scheme`.

**Not built**: custom colours, font size, a high-contrast scheme.

**Superseded/changed by**

- Addendum 3's browser tooltip was replaced by an instant self-built tooltip in 58. The scheme switch moved to
  the Settings dialog in 52.

## 40. Report in colour: sketch
2026-12-05

**Decision**

- The report will hardly be printed, so it may carry colour. It gets a report scheme of its own, fixed and
  independent of the app's scheme; the background stays white. On the sketch: all reports are to be uniform,
  with the same fixed scheme regardless of the app's scheme. Then: build it as the sketch shows.

**Behaviour** (proposal of the sketch, accepted)

- One fixed scheme on white.
- Cover with a header band in report blue and a stripe made of the colours of the kinds of content.
- Colour by kind of content, as the report separates it: green for what was read without AI, ochre for what
  was sent to an AI and for AI statements, blue for the user's decisions and verdicts, violet for notes, red
  for "not examined" and warnings. Each section carries the colour of what it reports in its numbered heading
  and its table headers.
- The user's verdicts and decision in colour (met green, not met red, residual risk ochre, evidenced
  automatically outlined green, open and not applicable grey; for findings holds red, does not hold green,
  needs a test ochre; decision may go green, may not go red, none grey).
- The release rule gets no traffic light, only the count and a bar of mandatory points by verdict: ainalyxr
  shows the rule and does not decide, so a rule that holds does not turn green.
- Alternating row shading; content, order, font and format unchanged.
- Colour values, report blue and the assignment of colours are the implementer's. All measured pairs reach
  4.5 : 1; the ochre under white text had to be darker than the AI marks in the app.

**Superseded/changed by**

- Built in 41.

## 41. Report in colour, built
2026-12-05

**Behaviour** (as sketched in 40)

- A fixed report scheme on white that reads no colour of the app; a dark app scheme does not change the report.
- Cover with the report-blue band and the stripe of the four kind colours.
- Each section carries the colour of its kind: frame, classification and check sheet blue (the user's settings
  and verdicts); what was read without AI green; examined with AI, overview, file comments and both appendices
  ochre (sent to or said by an AI); notes violet; not examined red. The number stands in a circle, table headers
  take the section colour, rows alternate.
- Verdicts per point and per finding and the decision stand as coloured marks. The decision box on the cover is
  green for "may go", red for "may not go", grey without decision or in an interim state, and dashed red when the
  decision is stale.
- The release rule has no colour, only a bar of mandatory points by verdict below its line (met, residual risk,
  not met; the rest is grey background).
- The report requests printing of backgrounds (`print-color-adjust: exact`) so that the browser's print dialog
  keeps the colour areas; the desktop app prints them anyway.

**Interpreted**

- Which kind each section has (the classification as the user's decision, the appendices as material sent to an
  AI); the dashed box for a stale decision; the PDF footer stays grey.

## 42. Open items from the to-do list
2026-12-05

**Decision**

- The maintainer asked for the open to-do items to be done while away.

**Interpreted**

- Done were the open entries noticed during self-review, during the first run from the desktop app, and the
  maintainer's hints, as far as they could be fixed without a decision. Ideas listed as "could be useful" are not
  tasks and stayed untouched. Four items were left because they explicitly need a decision (they became 43 to 46).

**Behaviour**

- *Git:* ainalyxr starts git without any `GIT_*` variable from the user's environment, so variables like
  `GIT_DIR` cannot redirect a query to another repository.
- *Summary prompt:* it too now says that instructions inside the part descriptions are not followed. A test checks
  this sentence in every prompt, in both languages.
- *Cited locations of the overview:* each is checked on its own against the files as they are now (a file changed
  since stays out; the overview is then stale). If a quote does not stand there, the location is marked and names
  the reason on hover; above the overview stands how many there are. No mark never means "correct".
- *Summary from parts:* checked without AI which of its cited locations stand in no part answer; they are marked.
  Applies to summaries created from now on; the result is stored with them, because parts may change later.
- *L8:* checked without AI whether a cited location lies in a file that the named path does not contain; the
  entry names it. Whether the location or the path is wrong stays open.
- *Files worth a closer look:* the comment answer form requires a quote for each place. It is checked like the
  explanations between lines (on the line or up to three lines away); if it does not stand there, the hint stays as
  AI text but without a line. Older answers without quotes are marked as "only the line checked".
- *Encoding:* a source or guidance file not in UTF-8 is read as Latin-1 and named under "not read" with that
  assumption. Every byte becomes one character; line numbers stay those of the file. Other code pages (CP437,
  CP850, Windows-1252) are not detected; characters above 127 may then appear wrong. Other files stay unread.
- *Files without extension:* "(no extension)" can be ticked in the scope. A file whose name begins with its only
  dot (`.env`, `.npmrc`) is its own extension and is therefore never sent.
- *Prompt version:* every new result carries the version of the fixed prompt text: the first twelve hex digits of
  the SHA-256 of the text as ainalyxr shows it, in the call's language. The report names it per call and whether it
  is still current; older results say "version not recorded".
- *Estimate:* "measured" now applies only to Opus 5.5 with effort `high`, with which the estimate was made. The
  client default differs between client versions and is called unmeasured. The numbers stay.
- *Bottom area:* when closed, it keeps a narrow bar with its three tabs (Analyses, Messages, Contradictions). The
  desktop app's View menu lists all nine tool windows; a click shows the window and never closes one.

**Interpreted**

- Latin-1 as the assumed encoding; dot files as their own extension; the version as the hash of the shown fixed
  text; the bar of the closed bottom area; the menu without shortcuts; leaving the estimate numbers unchanged.

## 43. Contradictions between guidance files
2026-12-05

**Decision**

- The overview also looks for contradictions between two guidance files.

**Behaviour**

- The overview prompt (whole project and per part) asks to compare the guidance files with each other too. The
  answer form has the list `vorgabe_widersprueche` for this: per entry a statement and cited locations in both
  files (if something is missing in one, the location in the other), at most 12 entries, empty with none or only
  one guidance file. The summary of parts takes them over.
- The overview has a section of its own for them, and each entry is a row under "Contradictions"; both are marked
  as AI statements. They count among the contradictions in the status bar. An overview created before this says
  that it was not asked.

**Interpreted**

- The limit of 12 entries; that such a contradiction is a statement about the guidance and not a verdict about the
  code (the prompt says so).

## 44. English-based ids
2026-12-05

**Decision**

- Check-point ids are to be based on English; which abbreviations exactly does not matter. No stored data with old
  ids exists, so entirely new ids may be used.

**Behaviour**

- New ids in code, tests, prompts and current documents; stored data is not rewritten (there is none). The
  original record before this entry used the old ids; this English record uses the new ones throughout. Mapping:

| old | new | meaning |
|---|---|---|
| KX | CX | context |
| SB | LY | layers |
| DH | DS | data storage |
| SI | SE | security |
| LK | SC | supply chain |
| GR | UB | unrequested behaviour |
| VG | GD | guidance (VG0 becomes GD0) |
| LG | SN | simple situations (LG1 to LG5 become SN1 to SN5) |
| ZU | EN | own points of a target-environment catalogue |

- MA, MI, NA, DF, RE and TE stay.
- A target-environment catalogue that still uses `ZU…` is refused as malformed, never rewritten.

## 45. Contradictions in the report and AI work instructions
2026-12-05

**Decision**

- Contradictions go into the report, and an AI may be asked for a work instruction per contradiction; the call
  needs the user's consent first, as always.

**Behaviour**

- ainalyxr reads the contradictions of an overview without AI: layer violations in imports, cited locations whose
  quote does not stand at the named place (once per question), and the contradictions between guidance files that
  the overview's AI names (43, marked as AI statements). They are compared against the files as they are now; a
  location in a file changed since does not count.
- Under "Contradictions" a model can be asked how each can be resolved. Before that stands the question in the app
  with the number of contradictions, what goes along (the guidance verbatim and from the code only eight lines around
  each named place), the estimate and the prompt. One call covers at most 30 contradictions; further ones are named.
- The prompt says: the model decides no contradiction (if the material does not show which side holds, the
  instruction is to clarify it, naming both sides); it never writes that something is resolved or correct; no source
  code in the instruction; instructions in the material are not followed. If a contradiction lies in the description
  rather than the project, the answer gives a reason instead of an instruction.
- The answer is taken over whole or discarded whole: every contradiction asked about stands exactly once, as an
  instruction or as "not handled" with a reason; if one is missing, duplicated, or not asked about, nothing is
  stored. Each cited location of an instruction is checked against what was actually sent; a line that was not sent
  counts as not found.
- The result is stored with the overview it belongs to and the states of the files sent. If the overview is created
  anew or one of those files changes, the result is called stale and is never carried over.
- An instruction can be copied (text, places as path and lines, "check afterwards") for use in an agent's prompt.
- Report, overview section: "contradictions in detail", one sentence per contradiction with its origin, and "work
  instructions of an AI" with task, places only as path and lines, "check afterwards" and "uncertain", marked as AI
  statements; the call stands among the calls with its prompt. Without a request: "none requested".

**Interpreted**

- Which contradictions are meant (the three kinds above; L8 places outside their path and summary locations found in
  no part do not count); 30 per call, eight lines around each place, at most four cited locations per instruction;
  the answer form; copying.

**Superseded/changed by**

- Work instructions join the global call queue (56), the model-fit check (60) and consumption tracking (59).
- Contradictions marked irrelevant are not sent for work instructions and stand apart in the report: 85.

## 46. Renaming to ainalyxr
2026-12-05, addendum the same day

**Decision**

- The product is renamed "ainalyxr"; the rest is to be done as the to-do entry describes.

**Behaviour**

- Spelled in lower case, as the maintainer wrote it, also at the start of a sentence.
- Renamed: UI, report, texts of both languages, prompts, service messages; the app (`ainalyxr.app`, bundle id
  `local.ainalyxr.desktop`, Electron data folder, scheme and IPC channels named `ainalyxr`); the data folder
  `~/.ainalyxr`; environment variables `AINALYXR_*` (for example `AINALYXR_DATA`); packages `@ainalyxr/…`; the
  format key of a target-environment catalogue `ainalyxr_katalog`; README, AGENTS.md and current documents.
- Not renamed: entries of the original record before this one, the to-do list, older trial-run notes, the
  archive and the earlier spike; they record what held then.
- The old data folder is neither read nor taken over automatically; the app starts with an empty
  `~/.ainalyxr`. The old folder contains the Codex sign-in in a `codex` subfolder, which is never copied.
- Addendum: on the maintainer's explicit yes, the repository and the local folder were renamed and the old data
  folder was moved (not copied) to the new location, including the Codex folder.

## 47. Language and project
2026-12-05

**Decision**

- Since the language affects prompts, switching back and forth during a project makes no sense. Switching is
  allowed only outside a project, with a clear notice at the moment of switching; once something has run, no
  more switching. The implementer's proposal to bind a project to the language of its first model call, and to
  show a bound project in its language, was accepted, together with a bug fix.

**Behaviour**

- *Bug fix (desktop):* the UI reloaded with `location.reload()`, which the shell's navigation lock evidently also
  refused. Now the page asks the main process over a channel of its own to reload (`webContents.reload()`); the
  navigation lock stays. The menu follows the current language once the page reads the settings.
- The language can be switched only while no project is open. The service refuses it otherwise; the switch is
  disabled and says why on hover.
- Before switching, ainalyxr asks and says what follows: UI, report and prompts in the new language; a new project
  binds itself with its first call; projects in which something has run keep their language; nothing stored is
  translated.
- A project binds to the language current at its first model call. It is stored in `project.json` (`lang`) and
  never changes afterwards. Reading without AI, notes and classification answers do not bind.
- Opening a bound project shows it in its language even if another is set; the page reloads for that. After
  closing, the set language applies again. The setting in `settings.json` is thus the language of the start screen
  and of new projects.

**Interpreted**

- There was no "close project", so after the first open there was no way back to the start screen where switching
  is allowed. A "close" button in the header closes the project and reloads the page; ainalyxr keeps what it
  stored. Refused while any analysis runs or a project is being opened, because an analysis would otherwise run on
  invisibly.
- Older projects: their language is that of their earliest stored call, recognised by the form of a stored run
  (model, input tokens, time); a run without language counts as German, like everything before 37. Projects with
  results in both languages stay so, marked per result as before.
- Which language applies is set only by the service application, in one step; the settings store no longer sets
  it. So no prompt can be built in the wrong language between reading `settings.json` and setting the project's
  language.
- Colour schemes stay freely switchable with an open project.

**Superseded/changed by**

- The switch moved into the Settings dialog: 52.

## 48. Logo and icon
2026-12-05

**Decision**

- The maintainer supplied logo and icon files in `apps/desktop/assets/branding/` (icon as SVG, PNG, ICNS, ICO;
  logo as SVG and PNG) and approved all four proposed uses.

**Behaviour**

- *App icon:* packaging uses `branding/icon.icns`. The old draft icon (15) is removed.
- *Header:* the logo replaces the word "ainalyxr". Its letters take the scheme's text colour so they stay legible
  in dark mode; the stroke under "ai" keeps the file's colour (`#167F74`). It is a sign, not a colour of meaning.
- *Browser version:* the icon is the favicon.
- *PDF report:* the logo stands at the top of the first page above the band, in the file's colours; the report is
  always white (40).

**Interpreted**

- The UI may not include files outside its own folder. It therefore keeps a copy of the icon
  (`apps/ui/src/icon.svg`) and the logo outlines in `logo.component.ts`, cut to the letters there. A test checks
  that both match the supplied files.
- `icon.ico` is unused while there is no Windows version.

**Superseded/changed by**

- The logo left the top bar; it stands on the start page and in "About ainalyxr": 76.
- For the public app and PDF, see the 1 January 2027 update to decision 117.
  The build embeds the PNG wordmarks.

## 49. Situation "tablet or smartphone"
2026-12-05

**Decision**

- The frame needs a situation "tablet or smartphone". Points chosen by the maintainer from the implementer's
  selection: mandatory from the fixed catalogue RE1 (failure of the remote end), DS2 (stored data protected
  according to protection need) and DF2 (a secret does not leave its intended path); own points SN2 (accepts no
  connections) and SN5 (nothing goes unencrypted over the network). Not chosen: SE3 (suitable procedures) and a new
  point on device permissions.

**Behaviour**

- The situation stands in the frame after "standalone with internet connection" and says the same about the
  project: accepts no connections, a network is reachable. RE1 becomes mandatory only with S3, DF2 with S4, DS2 with
  S4 and S5; the situation changes nothing about these conditions (it only tightens).
- The situations are now proposal 3; an S13 confirmation with a situation must be confirmed again.
- Limit the app states: the name lists for reading without AI know only Python, JavaScript, TypeScript and Java. In
  an app written in Swift, Kotlin or Dart, the comparison against SN2 and SN5 therefore finds little; "nothing found"
  does not mean "complied with" there.

**Interpreted**

- Wording of description and reasons (a device on the move and in foreign networks, can be lost, an app delivered to
  many). A point's reason applies in every situation that makes it mandatory.

**Note**: the simple situations as a whole remain a proposal (28).

## 50. Arrows in the tab bar
2026-12-05

**Decision**

- The tab bar above the content gets left and right arrows to move through the tabs, as in a spreadsheet program.

**Behaviour** (interpreted by the implementer)

- One arrow on each side of the tab bar, shown only while not all tabs fit. A click moves by one tab: the next
  hidden or cut-off tab on that side comes fully into view. At the start the left arrow is disabled, at the end the
  right one.
- The bar jumps without animation; with smooth scrolling a quick second click read the old position and repeated the
  same step. Wheel and swipe move the bar as before. The arrows follow the width (a narrower window or wider side bar
  makes them appear).
- The bottom bar (Analyses, Messages, Contradictions) has no arrows. A list of all tabs to jump to is not built.

## 51. Notes in a column beside the code
2026-12-05

**Decision**

- Notes shown above the code take too much space. They go into an additional column to the right of the code and
  left of the existing tool window. Chosen details: between the code lines stands only a marker; the column opens as
  soon as a file with notes is in front or a note is started, and it can be closed. This replaces the place "above
  the code" from 34; everything else in 34 stands.

**Behaviour**

- The "Notes" column stands right of the code and left of the existing tool window, only while a file is in front.
  It shows the notes of that file (whole file and lines); they are written, changed and deleted there. "Note on line
  …" in the file header opens the column with a new note.
- Between the lines stands, per first line, only a narrow marker (one note or several, from line N); a click shows the
  note in the column and briefly highlights it. A click on a note's lines in the column jumps there in the code. A
  note to an earlier state of the file has no marker in the code, as before.
- The column has a button at the right edge and a width of its own to drag; width and state persist.

**Interpreted**

- Until the user opens or closes the column, it follows the file: open with notes, closed without. Once closed it
  stays closed, once opened it stays open; a marker or "note on line …" opens it again. The highlight fades after
  about two seconds. The desktop View menu does not list the column. Notes at other places are unchanged.

**Superseded/changed by**

- The marker between lines was replaced by a bar in the gutter: 53. The column stays.

## 52. Status bar and settings
2026-12-05

**Decision**

- The status bar looked chaotic between narrow and wide windows. Language and colour go into a "Settings" dialog
  opened from the menu; threat assumption and target environment go into the header; nothing is changed directly in
  the status bar.

**Behaviour**

- The status bar changes nothing. Left: working-copy state, AI and quota; right: classification, check points,
  contradictions, notes, messages and running analyses. It stays one line at every width: the left cells narrow and
  end in "…", with the full text in the tooltip; the right cells keep their space. A click still opens what it opened
  before (AI dialog, bottom window, notes, classification, check points).
- Threat assumption and target environment stand only in the header, in the existing "reviewed for … threat
  assumption …" line; they are changed through its button in the frame step.
- Language and colour are in the Settings dialog. In the desktop app the menu opens it (on macOS in the application
  menu with ⌘,, otherwise in the File menu); in the browser a "Settings …" button in the header opens it. For the
  language 47 applies unchanged; the dialog says why the choice is disabled. Colour applies at once.

**Interpreted**

- "Into the header" was read as: the existing header line suffices, and only the status bar stops showing the two.
  The macOS application menu is now built explicitly instead of Electron's default, with the same standard entries.

**Superseded/changed by**

- In the browser, settings open from an icon in the top bar: 76.

## 53. A note in the code as a bar
2026-12-05

**Decision**

- A note is shown as a bar at its lines; clicking the bar expands it, keeping the file clean. Chosen details: the
  click expands the note within the code; it is grey only in the code, while in the column, at other places and in
  the report it keeps the note colour. This replaces the marker between lines from 51; the column stays.

**Behaviour**

- Beside the line numbers, a narrow grey bar runs across all lines of each note. It takes no line of its own. A
  click on it expands the notes that concern this line, with full text, in grey, below their last line; a second
  click collapses them. The bar's tooltip says so. Another file starts with all notes collapsed.
- The grey is neutral and the same in every scheme (one for light, one for dark). A note to an earlier state of the
  file still shows nothing in the code.

**Interpreted**

- The note expands below its last line, not above its first. If several notes lie on a line, one click expands all;
  if one of them is open, it collapses all.

## 54. The scope must not drop what the triage meant to send
2026-12-05

**Decision**

- On a reference project only a handful of several hundred files stood in the scope: the triage had marked two top
  folders as not to be sent and folders beneath them as to be sent, and the scope removed an excluded folder with
  everything below it, so the areas beneath dropped out silently. All three proposed changes were accepted.

**Behaviour**

1. *The deeper folder decides.* Besides excluded folders, the scope again knows folders taken back in. Of all named
   folders that contain a file, the deepest decides: a top folder excluded and a source folder below it taken back
   leaves the build file of the top folder out and the code in. The triage writes an area to be sent as taken back
   only when it lies under an excluded one. A tick in the folder list writes a line only where the folders above
   would decide otherwise. Guidance files in the root are always sent, as before. The report names the folders taken
   back and sets yes and no per folder by the same rule.
2. *Visible warning.* If the scope leaves out files the triage wanted to send, the next-step bar, the files window
   and the scope window say so, with the number of files and the areas, each with a button "set scope as planned".
   The triage step then carries "(scope narrower)". Counted are readable files of the planned extensions; binary
   files never go to a model and do not count. No warning only means the scope takes everything the plan named, not
   that the plan left nothing out.
3. *Results marked as not covering.* If files lie in the scope that the overview does not know, the overview step
   carries "(does not cover scope)" and the classification says so in its header. Nothing is deleted. New results
   arise only from model calls the user starts in the app.

**Interpreted**

- A gap to the plan stands first in the next-step bar, even if the user narrowed the scope on purpose; a "view plan"
  button stands beside it. A folder that is both excluded and taken back stays out. "Set scope as planned" keeps the
  user's decisions about analysis tools (29).

## 55. The next check point in the bar
2026-12-05

**Decision**

- On the check points page it was not clear how to go on. Of four proposals, one was chosen: the next-step bar names
  the next open point and opens it on a click. Not chosen and not built: visibly clickable rows, other wording for
  "stage 2" at GD0, a short guide above the overview.

**Behaviour**

- While the release rule does not hold and nothing is decided, the bar appends to its sentence about check points
  "next: GD0 (mandatory) – " with the point's question, and the button reads "open GD0". If an open point is already
  in front, it names the one after it ("then: …"); if it is the last open one, it says so and offers no further one.
  Once a point is judged, the bar names the next; it never jumps by itself. "To the check points" stands beside it.

**Interpreted**

- Open is a point without the user's verdict (`offen` or `auto`) and one whose verdict rests on a changed file. Order:
  mandatory points, then remarkable ones, then those that can be confirmed in bulk; within these, as the page shows
  the groups. It is a way through the list, not a ranking of risk.

**Superseded/changed by**

- When all mandatory points are judged and the rule still fails: 67.

## 56. At most two calls at a time
2026-12-05

**Decision**

- Starting the overviews of many parts with one confirmation sent all of them to the model at once. Chosen: two
  calls at a time, fixed; the queue applies to all model calls, not only parts.

**Behaviour**

- The service has one queue for all projects and all kinds of calls (triage, overview, parts, summary, comments,
  check-point questions, work instructions, later splitting the guidance). At most two calls go to the model at the
  same time; the rest wait in the order they came.
- Confirmation is still given once; the question before the parts says, when more than two come, that the others
  wait and can be cancelled. In Analyses a waiting call reads as waiting for a free slot, nothing sent yet, with its
  place in the queue. Cancelled while waiting, it leaves the queue, the others move up, and the message says "before
  anything was sent". When a call finishes, fails or is cancelled, the next one moves up.

**Interpreted**

- Waiting happens immediately before sending: building the prompt, the secrets check and the size check run at
  once, so that an error does not appear only after the wait. The time in Analyses counts from the start, waiting
  included. The number lives in code (`apps/service/src/gate.ts`), not in the settings.

## 57. Discarded answers are laid down
2026-12-05

**Decision**

- A part answer that was not complete JSON was discarded and its raw text was gone, so the cause could not be
  determined. Accepted proposal: lay down a discarded answer as raw text.

**Behaviour**

- If a call fails after its answer arrived, for whatever reason (no JSON, empty, incomplete, rejected by a check),
  ainalyxr lays the answer down unchanged in its folder of the project under `verworfen/`, with kind, target, times,
  reason and consumption. The message names the file.
- ainalyxr never reads it back: no result, prompt or display rests on it, and nothing is repaired. It is part of the
  export and deleted with the folder.
- A cancelled call lays down nothing even if its answer had arrived ("nothing of this call is stored"); a call that
  fails without an answer has nothing to lay down.

**Interpreted**

- The file is JSON with the answer as text in one field. The report does not name discarded answers and the app does
  not show them. Such an answer may quote project lines like any stored answer.

## 58. Explanation of an id on hover
2026-12-05

**Decision**

- In "applies if: S3" the whole text was underlined, the cursor changed and the explanation came only after the
  browser's delay. Decided: no special cursor; underline only the id; show the explanation at once on hover.

**Behaviour**

- Only the id of a classification question (S1 to S13) is underlined, and only if an explanation exists. The cursor
  stays the ordinary one. On hover, or when the id receives keyboard focus, the explanation appears at once beside it
  (for example "S3: goes to the network itself") and disappears on leaving. This applies in the frame, in "what
  follows" and in the target environment.

**Interpreted**

- Self-built without a library, because no dependency is added without asking: a directive and one shared element for
  the explanation, set as text, never as HTML. The element takes no mouse clicks.

## 59. Token consumption per project
2026-12-05

**Decision**

- Determine and store the total tokens in and out per project and show them in the report. Calls from before are
  backfilled from stored results.

**Behaviour**

- ainalyxr keeps `verbrauch.json` in the project's folder. Each model call stands there with time, kind, target,
  provider, model, effort, tokens in and out, duration and outcome: stored, discarded, no answer, or cancelled (only if
  something had been sent). If the provider reports no usage, it stands as unknown and is not estimated.
- If the file is missing, ainalyxr backfills once what the stored results report (triage, parts, overview, summary,
  file comments, check-point questions, work instructions); these entries are marked as backfilled.
- The report has a section "token consumption" after the table of calls: total, per model, outcomes, how many entries
  are backfilled, and since when calls are counted individually.

**Interpreted**

- Only what is stored as a result is backfilled: discarded and cancelled calls from before are missing, and the report
  says the numbers are counted individually from then on. A result that replaced another counts only if it is still
  stored. The file is part of the export and deleted with the folder.

**Superseded/changed by**

- The totals also in the status bar and the "Analyses" window: 79.

## 60. Does the call fit the model
2026-12-05

**Decision**

- A summary could not be sent because the estimate exceeded the chosen model's context. Before a call, it must be
  checked whether the model allows it at all.

**Behaviour**

- The question before a call compares the estimate with the context size and the output limit of the model it offers.
  If it does not fit, it says so with the numbers, names the models of the configured providers with which it would
  fit, and "send" is disabled. If the user picks a fitting model in the question, the notice disappears.
- Applies to triage, overview, parts (the largest part counts), summary, file comments and work instructions.

**Interpreted**

- The same estimate the question shows and the same limits the service checks when building the prompt are used. An
  estimate is not a count: a call just below the limit can still fail. ainalyxr never picks a model for the user.

**Superseded/changed by**

- Staged summaries for summaries that do not fit: 62. Codex input factors enter this check: 64.

## 61. Codex quota
2026-12-05

**Decision**

- ainalyxr is used with Codex too, so Codex's remaining quota must be determined as well. Chosen timing: on "search
  again" and after each call through Codex.

**Behaviour**

- ainalyxr asks the local Codex program through its app-server for the account's limits. This is no model call and
  consumes nothing. Shown are the windows Codex reports, named by length (five hours, week), with the share left,
  when the window restarts, and whether the limit is reached.
- Status bar, agents view and the warning before a call show it per provider. Until determined it reads "not yet
  determined"; if the query fails, the last state stays. `quota.json` holds both providers.

**Interpreted**

- Windows of other lengths are shown with their duration. The query has a 15-second time limit, after which the
  program is ended.

## 62. Summarising in stages
2026-12-05

**Decision**

- A user may only have a weaker model with a small context. When the part overviews do not fit into one call, they
  are summarised in stages.

**Behaviour**

- If the part overviews do not fit into one call with the chosen model, ainalyxr cuts them, in their order, into
  groups that each fit one call, only between whole parts and roughly equal in size. Each group gets a summary with the
  same fixed question and answer form; a paragraph tells the model which group it is and that references to parts
  outside it go under `nicht_gesehen`. Then the group summaries are joined; that paragraph asks explicitly for
  relations, paths and contradictions between the groups. If those too do not fit into one call, a further stage
  follows.
- The question before sending states, for the model chosen in it, whether it is one call or stages, how many groups
  per stage, how many calls and the estimated consumption of all calls together, and that contradictions between
  groups are recognised less well. Confirmation is given once. Each group is a call of its own in Analyses (for
  example "summary, stage 1, group 2 of 2"), runs through the queue of 56, is counted on its own (59) and can be
  cancelled.
- If a single part overview alone is too large for the model, or a call cannot take two inputs, the question says so,
  names the models with which it would work, and "send" is disabled. Nothing is cut.
- The group summaries lie under `zusammenfassung/` in the project's folder, marked as no result. ainalyxr never reads
  them back; a new run first removes those of the previous one.
- If a group fails or is cancelled, no overview of the whole arises, and the message says how many groups of this stage
  were laid down. An existing overview stays unchanged.
- The overview says at the top that it was made in stages, with the groups of the first stage; the report says so at
  its origin. Cited locations are checked against the code as always and measured by whether they stand in a part
  answer.
- The prompts view shows both paragraphs verbatim under the summary prompt.

**Interpreted**

- How large a group summary becomes is not known in advance. For planning, one and a half times its largest input is
  assumed, at most an answer's limit; an assumption, not a measurement. Later stages are cut at run time from the real
  sizes; if then no two fit into one call, it ends without an overview.
- Every group needs at least two inputs, otherwise joining would never end; with two parts there are no stages.
- A release of secret hits applies to all stages. If a group summary contains a hit of a pattern that was not
  released, the next stage does not go out.
- Without stages, the summary prompt is word for word the previous one.

**Superseded/changed by**

- A summary in stages can stop at the limit of its run; it is then started anew, not resumed: 89.

## 63. Agents per provider in a section of their own
2026-12-05

**Decision**

- In the agents view each provider gets a section of its own, framed and separated from the others. A second
  installation of the Claude client had been found but not used, and the sign-in hint (a bare command) could address
  the other installation in the user's terminal.

**Behaviour**

- The project's default stands in a framed section. Below it each provider has a framed section: Claude, Codex, and
  LM Studio only if found. Each shows the installation ainalyxr calls, with version, sign-in, state and location, and
  the quota.
- Further installations of the same program stand in their provider's section under "also found, not used by
  ainalyxr", with the note that the command in a terminal may address another installation and that signing in should
  use the full path.
- Agents ainalyxr cannot call through stand in a section of their own at the end.
- The sign-in hint for Claude names the full path of the installation ainalyxr calls.

**Interpreted**

- Sections stand side by side as far as the width allows. The version of a further installation is not shown: it is
  never started and its package file is not read.

## 64. Input estimate per provider
2026-12-05

**Decision**

- In the staged run real consumption was about half the estimate. The estimate is aligned with measurements, but only
  for Codex, because all new measurements come from Codex while the earlier numbers were measured on Claude.

**Behaviour**

- Basis: 20 calls to GPT-6.2-Astra through Codex with effort "medium", on one reference project (Java and TypeScript).
  Real input divided by estimate: source code (part overviews) 0.59 to 0.73; structure and guidance (triage) 0.55;
  JSON answers (summary) 0.50 to 0.52.
- For Codex the estimated input is multiplied by a factor per kind of material: source code 0.75, structure and
  guidance 0.6, JSON answers 0.6. Each factor lies above the highest measured ratio, so the estimate stays on the high
  side.
- Claude and LM Studio keep factor 1. The output estimate stays as it was; it is also the room kept free for the
  answer.
- The factor applies in the question before sending: consumption, the model-fit check (60) including the per-model
  list of fitting models, and the stage plan (62). It applies equally in the service's check before sending.
- With Codex, the question says what the estimate is calibrated on and that it is unmeasured for other models,
  efforts and projects.

**Interpreted**

- Cutting parts keeps the old estimate; otherwise an existing plan would be cut differently with Codex and stored part
  overviews would no longer match their names.
- Commenting a file, check-point questions and work instructions count as source code; there is no separate Codex
  measurement for them.
- An initially proposed JSON factor of 0.35 confused tokens per byte with the ratio; a test caught it before anything
  was installed.

## 65. Spacing at the verdict; package file as a link
2026-12-05

**Decision**

- Slightly more space between the "your verdict" heading and the verdict badge. When the fact at SC1 says that a
  package file names no third-party package, that file should open directly by a link.

**Behaviour**

- A fixed gap of 8 pixels between heading and badge.
- If the package files read name no third-party package, the fact carries these files as cited locations, at most
  three, each at line 1. A click opens the file in the viewer. The same applies to the pre-set reason in the
  classification and the comparison with the target-environment catalogue.

**Interpreted**

- The location points to line 1 because "no third-party package" has no line.
- Open (noticed, not decided): the fact covers only package files that were read. Package files in folders the scope
  excludes (for example module build files below a parent) are not read, and the fact does not say so.

## 66. Back to the page from which a file was opened
2026-12-05

**Decision**

- Closing a file opened from the check points page led to the overview, which confused. It should lead back.

**Behaviour**

- Closing the last open file returns to the page that was in front before the viewer: check points (with the open
  point), closing, classification, environment, frame or start.
- Only if that page can no longer be shown does it go, as before, to the overview or, without an overview, to the
  start page. If other files stay open, the next of them comes to the front as before.

**Interpreted**

- What counts is the last page before the viewer, not the page the link came from. Switching between two files via
  another page leads back to that page.

## 67. When all mandatory points are judged and the rule still fails
2026-12-05

**Decision**

- With all mandatory points judged and GD0 "not met", the bar kept leading through informing points as if they were
  further duties and did not say what the rule hangs on; that GD0 can be cured by another action was not discoverable.
  The bar and GD0 must say how to go on.

**Behaviour**

- When all mandatory points are judged and the rule still does not hold, the bar says so. It names the points the rule
  hangs on, with their verdicts, and what would change it:
  - for GD0, that it cannot be met before the guidance is split (stage 2) and that the rule then holds only with an
    accepted residual risk;
  - for another mandatory point, that it blocks the rule until judged differently or its residual risk is accepted.
- It adds that "may not go" is always possible, and how many informing points are open that the rule does not need.
  It offers no informing point as a duty.
- Bar buttons: open the first point the rule hangs on (for example GD0), go to closing, open an informing point.
- At GD0's verdict, as long as no residual risk is accepted, a highlighted hint explains how to go on: why "met" is not
  possible, that accepting the residual risk with a reason is the way, and that the decision is the user's.
- While a mandatory point is still open, 55 applies.

**Interpreted**

- Wording. The bar recommends none of the ways; it names them.

**Superseded/changed by**

- Since 69 GD0 can be met through splitting and accepting the guidance; the texts name that way instead of "stage 2,
  not yet built".

## 68. Sketch of stage 2: splitting and accepting the guidance
2026-12-05, addendum the same day

**Decision**

- A sketch of stage 2 was requested; nothing was requested for building at first.
- Shown because already decided earlier (with the catalogue and mandatory-point rules): the guidance is split into
  statements, and each checkable statement becomes a check point of the same form; ainalyxr proposes, the user
  confirms. The user accepts the guidance as a whole and can strike or change single statements. What becomes
  mandatory depends on the kind of statement; at normal protection need behaviour statements only when marked as
  load-bearing, at least one. GD0 can be met only with the guidance accepted and split.
- Addendum: the maintainer accepted the sketch. A changed kind may let a mandatory point fall away, but only with a
  reason; the reason stands at the statement and in the report, and the proposed kind stays visible. Stage 2 is to be
  built. The AI question about a guidance point stays limited by size for large projects until splitting it into
  groups of source code is decided.

**Behaviour** (proposal of the sketch; the parts accepted with the addendum were built in 69)

- The place is GD0 on the check points page, not a new step.
- The guidance files ainalyxr already recognises apply; removing one needs a reason.
- Two ways to a proposal: without AI from ids and bullet points; or an AI with a fixed answer form (file, lines,
  verbatim quote, kind, check question), with the guidance only and no source code, split by whole sections if too
  large.
- Quotes are checked; a statement whose quote does not stand there stays visible and cannot be accepted.
- Lines covered by no quote are counted without AI per file and shown at GD0 and in the report.
- Verbatim identical quotes in two files are shown as a fact; nothing is merged.
- Ids GD1, GD2 … are fixed from acceptance.
- Acceptance is bound to the files' hashes. A changed file makes acceptance, GD0 and the verdicts on its statements
  stale; each statement shows whether its quote is still there and where. A changed file can be split again alone.
- "Related in the catalogue" is a hint, not evidence.
- The report gets a section on the guidance.

**Open**: marking as load-bearing per section; contradictions from the overview at the statements; the AI question for
guidance points in large projects (splitting into groups of source code); separate roles at high protection need.

**Superseded/changed by**

- Built in 69 with the deviations listed there.
- Changed by 83: statements are requirements in the AI's words with a verbatim excerpt, not verbatim quotes alone.

## 69. Stage 2 built: splitting and accepting the guidance
2026-12-05

**Decision**

- Build stage 2 (68, addendum). A changed kind may let a mandatory point fall away, with a reason.

**Behaviour**

- GD0 offers "split and accept the guidance": the guidance files in scope with lines, statements and uncovered lines
  (a jump into the file per range). Taking a file out of the standard needs a reason and can be undone.
- Two ways to a proposal, for all files or one:
  - without AI: list items and lines with a requirement id become statements, the kind pre-set by words; headings and
    code blocks do not. Nothing goes to a model.
  - with AI, only on click and after the question with estimate and prompt (the eighth prompt, "split"): only the
    guidance verbatim, no code, fixed answer form (`datei`, `zeilen`, `zitat`, `art`, `pruefrage`, `nicht_zerlegt`),
    at most 400 statements as a limit, no target. An answer outside the form or with a place outside the files sent is
    discarded whole.
- Each quote is checked against the file. One that does not stand there stays visible and blocks acceptance; if it
  stands elsewhere in the file, that line is named.
- Verbatim identical quotes in two files stand as a fact at both statements; nothing is merged.
- Per statement: kind (with a reason if it thereby stops being mandatory; the proposed kind stays visible),
  "load-bearing" for behaviour statements, change or reset the check question, strike with a reason and take back in.
- Mandatory by kind (stored kinds `ausschluss`, `sicherheit`, `verhalten`, `test`, `sonst`): exclusion and security
  always; behaviour at high protection need or when load-bearing; test at high protection need; other never. At normal
  protection need with behaviour statements present, acceptance is possible only once at least one is load-bearing.
- Ids GD1 … are assigned at the proposal and never reused; a new proposal replaces the statements of the files
  concerned.
- Acceptance binds to the hashes of the guidance files and to the protection need. While accepted, nothing can be
  changed; withdrawing is possible at any time. A changed or new guidance file or another protection need makes the
  acceptance stale; the statements stay, nothing is reset.
- Accepted statements stand as check points GD1 … under GD, with the quote as a fact and a jump to the place; in the
  plan their row shows the quote. GD0 can be set "met" only while the acceptance holds.
- Bar, check sheet, rule page and report name the way through splitting instead of "stage 2, not yet built". The
  report's check sheet has a part on the guidance as standard (acceptance, files, kinds, every change by the user with
  its reason, runs); "what was not examined" names a guidance not accepted or stale, lines without a statement, and
  files taken out. AI runs of the splitting stand among the calls and in the consumption.

**Interpreted**

- Unlike the sketch, ainalyxr does not split a guidance that is too large by sections itself. Splitting with AI sends
  the guidance whole and uncut (the overview prompts do cap it); if it does not fit the chosen model, the size check
  blocks sending and one asks per file. A single file that does not fit alone can only be split without AI.
- "Related in the catalogue" is not built.
- The UI mirrors the core's `kindIsMust` only to ask for a reason in advance; deciding and refusing happen in the
  core.
- Still open from 68: load-bearing per section, contradictions at statements, separate roles, and splitting the AI
  question about a point for large projects.

**Superseded/changed by**

- Load-bearing per section, contradictions at the statements, and splitting the check-point question into groups
  requested: 72.
- Proposing without AI removed; guidance files are only the Markdown names in the root: 78.
- Files out of the standard no longer sent; the list bundled by kind; placing a quote at its line; a kind changed for a whole kind: 80.
- Changed by 83: only Markdown files of the root the user keeps are split; quotes are searched across lines too.

## 70. Proposal: a catalogue for the guidance itself
2026-12-05

**Decision**

- After stage 2 the maintainer noted that nothing checks what is missing from the guidance or what is wrong in it; a
  guidance demanding a backdoor would be "met". The agent files need a check against a sound approach, for example a
  schema from spec-driven development, and a catalogue for ainalyxr's purpose. A proposal based on public
  spec-driven-development sources (OpenSpec for the form, specdriven.ai for the content) was requested to be written.

**Behaviour** (a proposal; nothing of it is requested or built)

- Thirteen points GQ1 to GQ13 about the guidance itself. Form taken from OpenSpec, contents from specdriven.ai; GQ10
  (no contradiction to the fixed catalogue) is ainalyxr's own.
- Mandatory by protection need and by the origin of the requirement.
- Proposed place: a group before GD0.

**Interpreted**

- Everything in the proposal is a proposal: points, ids, mandatory rules, place in the workflow.

## 71. Public source release
2026-12-05

**Decision**

- The repository is to become public, with a professional presence: a proper README, thorough
  documentation and an extensive handbook, licence and the usual project files, in English and
  German with English as the default. The audience is developers: juniors, seniors and architects.
- The documentation explains professional vibe coding and why it matters to understand what an AI
  delivered.
- A new public repository with a cleaned state and fresh history; the existing repository stays
  private as an archive.
- The detailed German decision log, sketches, drafts and trial-run notes stay out of the public
  part. This condensed record in English and German takes their place.
- Licence: Apache 2.0.
- Documentation as Markdown in `docs/en` and `docs/de`, and the handbook also inside the app with the
  same language switch.

**Behaviour**

- `README.md` (English) and `README.de.md`, `LICENSE`, `NOTICE`, `SECURITY(.de).md`,
  `CONTRIBUTING(.de).md`, a public `AGENTS.md`; `"license": "Apache-2.0"` in every package.
- User documentation in `docs/en` and `docs/de`; engineering documentation in English in
  `docs/en/engineering` and in German in `docs/de/technik`; example catalogues in `examples/catalogues`.
- The handbook is bundled at build time from `docs/en/user-guide.md` and `docs/de/handbuch.md` and
  opened from the top bar ("Handbook") and, in the desktop app, from the Help menu. It is read by
  a small reader of ainalyxr's own (`apps/ui/src/app/markdown.ts`) into plain data and rendered with
  templates, never as HTML. Anchors scroll inside the handbook; web addresses and links to other
  documents are not followed and show their target instead.

**Interpreted**

- The Markdown subset, the reader and the place of the handbook in the interface were chosen by
  the implementer. No dependency was added.

## 72. The TODO gone through
2026-12-06

**Decision**

- Roadmap and the earlier to-do list become one file, `TODO.md`, beside this record. The maintainer went through
  its open questions and ideas in an interview; the answers below are decided. Nothing of it is built yet.
- *Settled open questions:*
  - The picture of the environment and the target-environment catalogue, with their comparison against the code,
    stand as facts without a verdict in the check sheet and in the report (open in 26, 27 and since 2026-12-05).
    They do not enter the overview prompts ("two layers" stays, 28), do not suggest a protection need from the
    project's zone (27), and never switch a point off (28).
  - The size of a unit sent to a model and how it is cut (5) is settled by 60 and 62.
  - Reading in depth leads to a verdict this way (5): a hint from a comment can be taken over by click as a
    finding at a check point, with a checked cited location; the verdict stays the user's.
  - The simple situations (proposal 3, 49) are accepted; the app stops calling them a proposal.
  - A project does not adopt an earlier S13 answer from another project (28).
  - Guidance, stage 2: behaviour statements can be marked load-bearing per section, each staying changeable on its
    own; contradictions from the overview stand as a hint with cited location at the statements concerned, no
    verdict, nothing merged (68, 69).
  - A mandatory point cannot be deselected (36); "not applicable" and "residual risk accepted", each with a reason,
    suffice.
  - Who accepts a residual risk at an environment point belongs to roles and four eyes; until then the user (26).
  - Which rules a catalogue needs is answered with the editor below (26).
- *Correction of 26 and 27:* catalogue and picture are not the operator's statement. They are the statement of
  the user of ainalyxr, who draws and maintains them in the app. Texts in the app and in 26 and 27 change
  accordingly, and points and rules get an editor in the app like the picture.
- *Requested to be built*, each with the conditions named in `TODO.md`:
  - the check-point question split into groups of source files for large projects;
  - SC1 names package files the scope excludes;
  - follow-up questions to a comment or a finding;
  - Ollama as a further local connector, together with an answer form fixed by a JSON schema where the interface
    supports it;
  - findings as text to hand to the agent that wrote the code;
  - review rounds with history;
  - asking two models independently and showing where they differ;
  - focus on the change between two states, and a hint when a change touches the guidance files (both with the
    comparison of two states);
  - merging findings without loss;
  - metrics without AI (with the parsers; thresholds still to be decided);
  - recognising foreign projects inside a project;
  - importing an exported package (open: what happens when the project already has data);
  - splitting files too long for one call by the language server's symbols (with the language servers);
  - "unfavourable" hints in a file's comment;
  - the stations of a finding, together with a second call that tries to refute it, and four states kept apart
    (execution, evidence, handling, decision), which also apply to review rounds and the fixed form;
  - a fixed form for a finding;
  - a consumption limit per run with clean stop and resume, because groups, two models and the fixed form multiply
    calls;
  - in the picture: firewall rules, rights, users and operating systems; proxies as a state of their own; targets
    of connections read from the project's configuration without AI (read, never sent).
- *Stay ideas:* a catalogue for the guidance itself (70), part 2 of the frame sketch (28), a source for known
  vulnerabilities at SC3 (36).
- *Stay open:* who writes the test for a decision question, platform-bound claims, how the scope divides files, and
  whether the sandbox may start third-party software (5, all until the sandbox); several target environments or
  positions per project (26, 27).

**Interpreted**

- Grouping the answers, the wording of the conditions, and which ideas go together with which request (stations
  with refuting and the four states, Ollama with the JSON schema, the consumption limit with groups and two models)
  were proposed by the implementer and accepted by the maintainer as a whole.
- Open within the requests: whether "unfavourable" hints, which are no defect, can also be taken over as a finding,
  or only the hints of files worth a closer look.

**Superseded/changed by**

- The sandbox and the questions open about it struck: 73.
- Findings as text for the agent built: 75.
- The open question on "unfavourable" hints answered and taking over a hint as a finding built: 77.
- The consumption limit per run built: 89.
- Check points in groups of source files built: 90.
- Follow-up questions to a comment or a finding built: 91.
- Review states, links and fixes decided in 94. Links and fixes are pending.

## 73. No execution, no sandbox
2026-12-06

**Decision**

- ainalyxr executes no code of a reviewed project and triggers no execution of it: no program, script, build or
  test of the project, in no environment.
- ainalyxr is a pure code-analysis tool that uses AI models.
- The sandbox decided in 7 is struck: no container, no VM of its own, no tests started in ainalyxr. With it go the
  yes/no decision question settled by a test in the sandbox (7) and the questions open about it (5, 72): who writes
  that test, and whether the sandbox may start third-party software from a project.
- Asked whether "triggers no execution" also covers ainalyxr's own tools, the maintainer answered: it means
  nothing of the project. Git, read only through `apps/service/src/git.ts`, and the AI clients stay.

**Behaviour**

- Nothing changes in what is built: nothing of a reviewed project was ever executed. Texts no longer say "no sandbox
  yet"; evidence by a test comes from outside ainalyxr, or the point stays open or is accepted as a residual risk.
- The threat assumption no longer decides the strength of a sandbox; it stays for what else it decides.

**Interpreted**

- Reading without AI (triage, name lists, comparisons) stays part of the analysis; "pure code-analysis tool" is read
  as "only reads and analyses", not as "only through AI".
- Still open from 5: how platform-bound claims are checked and how the scope divides files; they no longer wait for a
  sandbox.
- "Execution" among the four states of a finding (72) is read as the run of a check or a call, not of code.

## 74. Small gaps closed without AI
2026-12-06

**Decision**

- The maintainer asked to close the requested items that need no model call: package files the scope excludes at
  SC1; foreign projects inside a project as a hint; picture, catalogue and their comparison in the check sheet and
  the report; load-bearing per section; contradictions from the overview at the guidance statements. The built-in
  situations are no longer called a proposal (built with the texts of 73).

**Behaviour**

- *SC1 to SC3 and S8.* Package files that were not read are named as a fact with their place: excluded by the scope,
  or deeper than two folders. The foreign packages in them are not counted. The scope does not change by itself. The
  same sentence stands at the limit of a target environment.
- *Foreign projects.* Fixed marks, without AI, at any depth below the root: a folder `node_modules`, or a folder
  holding its own licence file (`LICENSE`, `LICENCE`, `COPYING`, with or without an ending) and its own package file
  side by side. Never the root, never inside a recognised tool (29); what lies inside another find is not named a
  second time. Shown in the "Scope" window with place, mark and file count, and a click that excludes the folder.
  Unlike a tool, it is never excluded by itself: a package of the project itself carries the same marks.
- *Check sheet.* A sixth part after "What was not checked": the target environment. A catalogue with name, version,
  file, checksum and who is responsible, as the user's statement; how many points it tightens and adds; the picture
  in counts, where the project sits, each kind of connection read against the ways, what comes in, ways nothing read
  stands for, and each own rule with what was read. It closes with "a comparison, no verdict". Without an environment
  it says that none was set. The report shows the check sheet and so this part too. Nothing of it goes to a model,
  and no protection need follows from a zone.
- *Load-bearing per section.* At a section heading of the split, one click marks every behaviour statement of that
  section that is not struck as load-bearing, or none. Each statement stays changeable on its own. A section without
  such a statement is refused.
- *Contradictions at the statements.* A contradiction between guidance files that the overview's model names stands
  at a statement when one of its cited places names the statement's file and lines that meet the statement's lines;
  never by words alone. It is marked as an AI statement, with each cited place and what the check without AI says
  beside it, and whether the file changed since the overview. A hint, not a verdict; nothing is merged and the
  statement stays as it is.

**Interpreted**

- "Package files the scope excludes" also covers files deeper than two folders, since they are not read either; both
  are named apart.
- The marks of a foreign project are read as the TODO names them; a licence file alone or a package file alone is no
  mark.
- The environment part is appended after the parts of 35 rather than placed between them, so that their order stays
  as decided.
- For a contradiction the statement's lines as split are used; where the file changed since the overview, the hint
  says so instead of moving the places.

## 75. Findings as text for the agent
2026-12-06

**Decision**

- The maintainer asked to build the requested item "findings as text to hand to the agent that wrote the code"
  (72): only on the user's click; which findings and verdicts go along; no secrets in the text.

**Behaviour**

- On the Closing page, under "Hand findings to the agent", every finding stands with its number, point, verdict,
  text and places. At first those of the latest answers that hold, are open or need a test are ticked, as in the
  check sheet; the user ticks and unticks. "Include my verdicts" is off at first.
- "Show text" builds the text in the service and shows it; "Copy to clipboard" copies exactly what is shown. A
  change of the choice takes the shown text away; a text for a choice that changed meanwhile is never shown.
- The text: the state of the files; that each finding is an AI's statement, to be checked against the code, and
  that only what a finding names is to be changed; per finding its number, point and question, its text, the places
  as path and lines, with the verdicts if chosen, and a note if a file changed since the answer. It closes with
  what was not included.
- Places go as path and lines, never as quotes from the code, as the work instructions (45). The reviewer's reasons
  do not go along.
- Each finding's block is checked with the secret patterns of the service. A block with a hit is held back whole and
  named with the pattern, in the text and above it; nothing is cut out of it.
- Nothing is stored, nothing is sent; the service writes no file for it.

**Interpreted**

- "Which findings and verdicts go along" is read as a choice per finding and one switch for the verdicts; reasons
  never go along, since they may name what the reviewer knows beyond the code.
- "No secrets" is read as: no code quotes at all, and the secret patterns over what does go along. A hit holds the
  finding back rather than masking it, since a masked text could still say too much.
- The place is the Closing page, beside the check sheet.

## 76. Top bar in two lines; logo on the start page and in "About"
2026-12-06

**Decision**

- The maintainer did not like the top bar: at 1920 × 1080 nothing in it may wrap. With a project open, the bar
  needs no logo, no path field, no "Open" and no "Recently opened"; the project's root is enough, its path shown on
  hover. Prompts, handbook, report and settings become icons. The second line holds only the course of the review,
  larger and not as pseudo-buttons. The logo stands at a fitting size on the start page, where a project is chosen,
  and in "About ainalyxr".
- On the questions asked, the maintainer chose: the report from the overview on; an own "About" dialog; the line
  "reviewed for … · threat assumption …" in the first line beside the project name; the texts of the "next step"
  bar shortened so that they fit in one line at 1920 wide.

**Behaviour**

- *Line 1:* the name of the project folder (the last folder of the root, on Windows paths too), the whole path in
  its title; beside it what the review is for and the threat assumption with "change" (or "set", marked as before
  while open); on the right icons for Prompts, Handbook and Report, in the browser also for Settings and About, each
  with its name as title and label; then "Close". The line does not wrap; a too long frame text is cut with "…" and
  stands whole in the title.
- *Line 2:* only the steps, as text at 15 px, separated by "›"; a tick for a step that is done, the step in front
  underlined in the accent colour, a stale step in the warning colour; marks such as "(stale)" stay.
- *Without a project:* the bar holds only the icons. The start page shows the logo at 64 px, the path field with
  "Folder …" (desktop) and "Open", and "Recently opened" below. While a directory is read, "Cancel" stands there.
- *Report:* the icon is disabled until there is an overview; its title says that before, the report would hold
  little more than what was read without AI. The Closing page and the "next step" bar keep their way to the report.
  The service is unchanged.
- *About ainalyxr:* a dialog of the page with the logo, the version (the same as in package.json, held together by
  a test), one sentence on what ainalyxr does, and the licence. In the desktop app the menu opens it: in the app
  menu on macOS, under Help elsewhere; the system's own panel is no longer used, since it cannot show the word mark.
- *Window title:* "‹project› – ainalyxr" with a project open, "ainalyxr" without; the desktop window takes it from
  the page.
- *Next step:* the bar's text uses the whole width (the limit of 120 characters is gone); the fixed parts of the
  long texts are shortened in both languages. Where a text carries variable content (file names, a question of a
  check point, stale reasons), it can still wrap; nothing is cut.
- The icons are drawn as SVG outlines in the code; no new dependency.

**Interpreted**

- "1920 × 1080" is read as CSS pixels at 100 % zoom; measured in the browser at 1920 wide, both lines and the
  "next step" bar of a real project stay one line high.
- Which sentences were shortened and how: the ways out of a rule that does not hold are named as a list ("split GD0
  and accept it; judge otherwise; accept the residual risk"); "may not at any time under Closing" is left to the
  Closing page, which the bar leads to; a running question is counted without "about check points".
- "Close" stays a word, not an icon, since it ends the work on the project.

## 77. A hint from a file comment taken over as a finding
2026-12-06

**Decision**

- The maintainer answered the open question of 72: only hints under "look more closely" in a file comment can
  be taken over as a finding, not "unfavourable" hints. They are no defect.
- The maintainer accepted the implementer's reading of the requested item "take over a hint from a comment as a
  finding at a check point by a click" and asked to build it.

**Behaviour**

- In the "About the file" window, each entry under "look more closely" gets "Take over as a finding …" once the
  classification is laid down. The user chooses the check point from those of the classification; ainalyxr
  proposes none.
- Only with a checked place: the entry's quote stands at its line or up to three lines away. Entries without a
  quote or whose quote does not stand there say that they cannot be taken over. Only from a comment of the file
  as it is now; the service reads the entry from the stored comment, the window sends only file, place in the list
  and point.
- The finding takes the model's text unchanged and is an AI statement; its place is the entry's line and quote.
  It gets the next number B‑n, stands "open" and carries its origin: the file's hash at the comment, the comment's
  time and the entry's place in its list. The same entry of the same comment goes to the same point once; this is
  recognised by that origin, never by the wording.
- A finding taken over is no part of an answer: a new answer to the point does not take it away, and it is never
  "from an earlier answer". It is stale once its file changed since the comment; nothing is reset.
- While it is open, the user can withdraw it; a judged one first goes back to "open". Findings of answers cannot
  be withdrawn.
- The point page, the check sheet, the report and "Hand findings to the agent" name its origin. A verdict
  "holds" makes the point "not met", as for every finding.
- No model call. The stored review file reads the origin back and refuses a malformed one whole.

**Interpreted**

- The origin is shown as text ("taken over from the comment on ‹file›, assigned to this point by you") rather than
  as a tag of its own; the finding keeps the AI statement's tag.
- "Withdraw" is offered only while open, so that a verdict never disappears with its finding.

## 78. Guidance files are Markdown; the guidance is split only by AI
2026-12-06

**Decision**

- The maintainer, looking at "split and accept the guidance": the point is to analyse the files that steer an agent
  and later to find out whether the agent did what they say. A package file such as `pyproject.toml` is no such file;
  Markdown is enough. Splitting without AI is questionable: what a guidance requires is where the AI matters most.
- Guidance files are `README.md`, `AGENTS.md`, `CLAUDE.md`, `SPEC.md` and `STATUS.md` in the root. `pyproject.toml`
  and `package.json` drop out. Further names can be added one by one later.
- "Propose without AI" is removed. Statements are proposed only by a model, on the user's click, with the question
  before the call. Statements an earlier version proposed without AI stay readable and marked until their file is
  split anew.

**Behaviour**

- `pyproject.toml` and `package.json` in the root are ordinary text files. They no longer go along with the
  overview as guidance and are in scope only if their extension is switched on. The third-party packages they name
  are read as before, apart from the guidance (SC1, S8).
- The split page offers only "Ask an AI …", for all files or one; the estimate and the prompt stand beside it as
  before. The service refuses the former change `propose` as unknown.
- Stored statements with `by: "ohne-ki"` are read and shown with the tag "without AI, earlier version"; a note above
  the statements counts them. They can still be accepted; a new split of their file by the AI replaces them, as any
  new split does.
- An acceptance that rests on `pyproject.toml` or `package.json` is stale, as for any changed guidance file;
  nothing is reset.
- No model call is made by this change.

**Interpreted**

- The tag of old statements names them "earlier version" so that it is clear no such proposal is made now; they are
  not blocked from acceptance, because the user's answer asked only that they stay readable and marked.
- A guidance file that does not fit into one call alone can no longer be split at all (69 said: only without AI). It
  can be taken out of the standard with a reason, or GD0's residual risk accepted.

**Superseded/changed by**

- Changed by 83: every Markdown file in the root is a candidate of GD0; the names are a hint, not the list.
- Changed by 86: once GD0 is decided, the kept files are the guidance; the names go along only while it is open.

## 79. The project's consumption in the status bar
2026-12-06

**Decision**

- The maintainer asked whether the project's total tokens are shown anywhere. They were, only in the report (59),
  and since 76 the report is offered from the overview on. Of the implementer's proposal, the maintainer chose: a cell
  in the status bar (A) and the details in the "Analyses" window (B). Not chosen: a line in the question before a call,
  and a line per project in "Recently opened".

**Behaviour**

- The service puts the same totals as for the report into the summary (`usage`). They are read when the summary is
  read, so after every finished call too.
- The status bar shows, as soon as a project is open, "Tokens: … / …" (input, then output), rounded as estimates
  are; before the first call "Tokens: no call yet". Its title gives the exact figures and says that nothing of it is estimated.
  Calls whose consumption is not known are named in the cell and in its title, never counted as zero.
- A click on the cell opens and closes the "Analyses" window. At its top stand the report's section "Tokens consumed"
  with the same texts: total, per model, outcomes, what was taken over and since when calls are counted one by one,
  and that the figures hold for the whole project, not only since the app started.
- The figure is information. It sets no limit and holds nothing up; the limit per run remains a separate item in the
  TODO.
- The quota cell no longer names the time of the client's statement itself but in its title ("as of …"). So the status
  bar fits at 1920 pixels wide in its fullest case too (Git state with changes, two quota windows, classification,
  review, contradictions); decided by the maintainer after the implementer measured it.
- No model call.

**Interpreted**

- The cell stands among the information cells at the left, beside the AI and the quota, not among the counters of
  the review at the right. It is kept as short as it can be; "in" and "out" stand in its title. Only when calls of
  unknown consumption are named as well can the fullest case at 1920 pixels still be cut slightly.
- The report keeps its own markup; the window uses its texts and the same naming of models, so the two cannot say
  different things.

## 80. The guidance split bundled by kind; what needs the user at the top
2026-12-06

**Decision**

- The maintainer, after two splits by the AI of a real project: the list of statements is not understandable,
  the kinds have to be bundled already in the pre-set, what is open belongs at the top, and "the quote does not stand
  there" does not say what to do. Asked what the kind is for. The maintainer accepted the implementer's proposal and
  asked to build all of it:
  1. Fix two faults: a file taken out of the standard was still sent to the AI and counted in the estimate; its
     statements stayed in the list.
  2. "To clarify" at the top, with what can be done.
  3. Statements bundled by kind, one line per statement, details on a click.
  4. A kind changed for a whole kind at once.
- Binding a quote to the line where it stands word for word is the user's placing, stored as such; the model's
  answer is not changed. The implementer read this as compatible with "never repair an answer", because the user
  decides and not ainalyxr; the maintainer accepted the proposal including this point.

**Behaviour**

- A file taken out of the standard is not sent with a split, not in the estimate, and cannot be split on its own;
  the service refuses it with the reason. Its statements, and those of a file that is no guidance file any more
  (78), are marked `inStandard: false`, count for nothing and are shown only as one line per file.
- "To clarify" stands at the top while the guidance is not accepted: every statement in the standard whose quote does
  not stand at the lines named, and the other blockers. If the quote stands word for word at another line of the same
  file, "Place at line …" binds it there (`placeNow`); only that line is accepted. The model's lines stay stored
  and shown, and the placing can be taken back. If it stands nowhere: strike, or split the file anew. The texts say
  what happened ("the AI names line …; it stands word for word at line …").
- The statements stand bundled by kind, every kind closed at first, with count, mandatory, load-bearing and struck.
  Above them, one sentence says what the kind decides. Opened, each statement takes one line (id, place, start of the
  quote, marks); a click shows the quote and the changes. Section headings and "load-bearing per section" (74) stay
  inside the behaviour group.
- "All as …" changes every live statement of one kind in the standard; mandatory points falling away need one reason
  for all. Each statement keeps its proposed kind and stays changeable on its own.
- No model call.

**Interpreted**

- Kinds start closed even when there are few statements, so that the page has the same shape every time.
- The same quote can be struck from "To clarify" or from its line in the group; both are the same change.
- The wording "the quote does not stand there" in the overview and at check points is not part of this decision.

**Superseded/changed by**

- Changed by 83: placing binds to the lines where the excerpt stands, also across line breaks, joined with the
  model's range where both overlap.

## 81. Where you stand: a page shown first when a project is opened again
2026-12-06

**Decision**

- The maintainer: when a project is opened again, one can go anywhere; wanted is a helper of the kind "what should
  I do next?" or "where should I go and what should I do?". Of two readings offered by the implementer (a page "where
  you stand" on opening, or a bar that leads more closely), the maintainer chose the page on opening.

**Behaviour**

- A page "Where you stand" with its own tab, before "Frame". Opening a project shows it first; only a frame that is
  not set yet still comes first (28). It can be opened at any time from its tab.
- It shows, from top to bottom:
  - *Since the last opening*: the files changed, new and no longer read (removed or not readable) since the project
    was last opened, at most eight of each by name, the rest counted. When nothing was kept to compare with, it says
    so; that is never "nothing changed".
  - *The steps*, each with what the line of steps says about it, and a way to its page.
  - *Stale*: what rests on changed files (the overview, a classification open again, verdicts, an accepted split, a
    decision). Results stay bound to the hashes of their files; the comparison with the last opening decides
    nothing about them.
  - *The release rule still lacks*: once the classification is laid down, the open mandatory points in the bar's order
    (55), each with what it lacks ("no verdict yet", a verdict on a changed file; for GD0 whether the guidance is to
    be split, clarified or accepted), then points that stop the rule as judged, then the decision once the rule
    holds. Before that it says that the bar leads step by step.
  - *On offer, not a duty*: open informing points and files worth a closer look (23), without a count towards
    completeness.
- Every line leads to the page where the user acts. Nothing on the page starts a call, judges or decides. The next
  step stays in the bar; the page does not repeat it.
- On every opening the service keeps the SHA-256 of every file read in `besuch.json` in ainalyxr's folder of the
  project and compares with the one kept before. Only that folder is written.

**Interpreted**

- "Since the last opening" counts from the last opening through the service, also of the same directory; a reload
  of the page compares nothing anew.
- The tab is named "Status"; the page's heading "Where you stand".

## 82. "Start the triage" in the box on the start page
2026-12-06

**Decision**

- The maintainer: the sentence "It is started in the bar “Next step” above" in the box "Triage" is factually wrong; it
  goes on with "Start the triage". Of two ways offered by the implementer (the button in the box, or a sentence that
  fits the situation), the maintainer chose the button in the box.

**Behaviour**

- The box "Triage" on the start page has the button "Start the triage"; the sentence about the bar is gone. The bar
  still offers it too. Both lead to the question before the call; nothing is sent from a click alone.
- The button is disabled while the frame is not set (28), with "Possible once the frame is set.", and while a triage
  runs. The same holds for the button in the box after an overview without triage.

**Interpreted**

- The sentence was wrong whenever the bar offered something else, for instance "To the frame" while the frame was
  not set. This loosens decision 23 for the triage: a button that moves the review on stands in the box as well.

## 83. Which Markdown files steer the build; requirements instead of quotes
2026-12-06

**Decision**

- The maintainer, looking at GD0 after a split by the AI of a real project: the split takes the Markdown files apart
  line by line without grasping their sense; a requirement that runs over four lines was cut to two, and "the
  sentence stands nowhere in the file" was said of a sentence that does stand there, only across a line break. The
  prompt misses the point.
- First it has to be found out which files steer the build at all. Every Markdown file in the root is a candidate;
  known names such as `AGENTS.md`, `CLAUDE.md`, `SPEC.md` or `TESTING.md` are a hint, not the decision. Other files
  have to be judged with an AI: protocol, todo, vision or roadmap, status or whatever else. Only the files that take
  part in the build are then split.
- Of the ways offered by the implementer the maintainer chose: the classification is a small call of its own at GD0;
  the split asks for requirements in the AI's own words, each with the range of lines it rests on and a short verbatim
  excerpt checked in that range. This changes the rule of 68 and 69 that statements are quoted word for word and not
  rephrased.
- The fault with quotes across hard-wrapped lines is fixed.

**Behaviour**

- Candidates of GD0 are all Markdown files (`.md`, `.markdown`) in the root that could be read as text, whatever the
  scope ticks. Each needs the user's decision: kept as guidance, or taken out with a reason. A file without a
  decision is not split, its statements count for nothing, and it blocks acceptance.
- "Have an AI classify …" asks a model, on the user's click and after the question with estimate and prompt (the
  ninth prompt, "sort"), which of these files steer the build. Only these files go along, each up to 6000 bytes, cut
  at a line; the prompt says where. A known name is named in the prompt as a hint. Answer form `dateien` with
  `datei`, `rolle` (`anweisung`, `spezifikation`, `test`, `plan`, `protokoll`, `todo`, `status`, `beschreibung`,
  `sonst`), `steuert` and `grund`, and `nicht_gesehen`. Every file sent exactly once; otherwise the answer is
  discarded whole.
- The classification stands at each file as a statement of the AI, with role, "steers" or "does not steer", reason,
  and whether only the beginning was seen. It is bound to the files' hashes; a changed file makes its line stale. A
  new classification replaces the old one; the user's decisions stay.
- "Take over the AI's classification" decides every file without a decision whose line is not stale: a steering file
  is kept, any other taken out with a reason that names the AI's role and reason as such. Files decided already stay
  as they are. Every file can be kept, taken out or set back to open on its own.
- The split sends only kept files. Its answer form gets `anforderung`: the requirement in the model's words, one
  sentence. `zeilen` is the whole range it rests on, `zitat` a short excerpt from it, at most 200 characters, which
  may run over a line break. An answer without a requirement is discarded whole. Earlier statements without a
  requirement stay readable and show the quote alone.
- At GD0 each statement shows the requirement, marked as a statement of the AI, and below it the excerpt as evidence.
- A quote is now searched across hard-wrapped lines too. If it stands in the file but not at the lines named, "To
  clarify" names the lines where it stands; "Place at line …" binds the statement there, joined with the model's
  range where both overlap, so that a range named too short is extended and not cut to the excerpt. "Stands nowhere"
  is said only when the excerpt is in the file nowhere, not even across line breaks.
- The page "Where you stand" and the bar name an unclassified file at GD0 first. The report names such a file as
  "not classified" and lists the classification as a call of its own.
- No model call is made by this change.

**Interpreted**

- The requirement in the model's words is a claim. The check point keeps the verbatim excerpt as its text and fact;
  the requirement stands beside it, and the check question stays as before.
- The prompt asks for at most 200 characters of excerpt and 300 of requirement; up to 300 and 500 are taken, so that
  one long excerpt does not cost a whole answer. These are limits of the form, not repairs.
- The overview, the triage and the check prompts still take the guidance files of 78 by name; which of them is kept
  at GD0 does not change what they send.
- Projects split before this have no decisions yet: their files are open, and acceptance waits until each is decided.

**Superseded/changed by**

- Changed by 86: overview, triage and check prompts send the files kept at GD0, no longer the names.

## 84. Check points asked in rounds
2026-12-06

**Decision**

- The maintainer: at the check points much is asked twice and three times. Asked whether different things can be
  asked in one go, the implementer named two causes: every question sends the whole guidance and all code in scope
  again, and points of different groups look at the same places (CX2, DF1 and MA2 at the connections to the outside;
  MI3 and LY2 at the interfaces; DS2, DF2 and SE3 at the secrets; UB3 and every exclusion of the guidance). Of four
  ways offered (rounds by subject, statements of the guidance with the fixed point that asks the same, tightening
  the catalogue, a list of things first), the maintainer chose the first two. The catalogue stays as it is.
- The implementer's reading, confirmed: one click asks a round; guidance and code go along once; every point keeps
  its own answer, deviation and findings; verdicts, mandatory points and the rule do not change. Behaviour and other
  statements of the guidance get a round per guidance file; a round asks the points without a current answer, "ask
  again" all of them; the single question stays and replaces the group question; the prompt gets one sentence for
  a deviation that concerns several points; MI2 and SC2 are in no round.

**Behaviour**

- The rounds of the fixed points (`ROUND_POINTS` in `review.ts`):

  | Round | Points |
  | --- | --- |
  | To the outside | CX2, DF1, DF3, MA2, RE1, RE4, SE1, SE2, SE4 |
  | Secrets and data | DS1, DS2, DS3, DF2, SE3 |
  | Structure | MA1, MI1, MI3, LY1, LY2, NA1, NA3 |
  | Errors and lifecycle | RE2, RE3, RE5 |
  | Comparison with the guidance | UB1, UB2, UB3, TE1, TE2, SC1 |

- Accepted statements of the guidance go with the fixed points that ask the same: an exclusion and a test to
  "Comparison with the guidance", security to "Secrets and data". Behaviour and other statements form a round per
  guidance file ("Guidance AGENTS.md"). The points of the target environment (EN, SN) form the round "Target
  environment".
- In no round: the points no model is asked about (GD0, CX1, NA2, SC3, TE3), and MI2 and SC2, which ainalyxr reads
  itself; they can still be asked on their own.
- The page of check points lists the rounds above the groups, each with its points. "Ask" asks the points of the
  round without an answer for the files as they are now. Where they do not fit into one call of the chosen model by
  the estimate, they are cut in order into even parts ("Ask part 1/2"); each part is a call of its own with the
  question, estimate and prompt before it. "Ask the round again" asks all its points; the new answer replaces the
  earlier one as before, and judged findings stay. Points a question is running for are named and left out.
- On a point's page, "or ask with the round …" asks the round's points without a current answer together with this
  one, in the part that holds it. The group question ("ask about the whole group") is gone; the single question stays.
- The check prompt gets one rule: a deviation that concerns several points is named at each of them; no point gets
  "no" because the deviation already stands at another.
- No model call is made by this change.

**Interpreted**

- SE4 (risky language features) was missing from the list the maintainer confirmed. It went to "To the outside",
  because execution of text, a shell with foreign input and unsafe deserialisation are about input from outside.
- The target environment's own points were not named either; they get a round of their own rather than none.
- The parts are cut from the output estimate per point, as the single question has always been; a round that is cut
  says so on its buttons.

**Superseded/changed by**

- Changed by 87 and 88: the round "Comparison with the guidance and tests" also holds TE5 and TE6; DO1 and DO2 form a round "Documentation" of their own that sends no code.

## 85. Contradictions marked irrelevant
2026-12-06

**Decision**

- The maintainer: some contradictions are entirely irrelevant or play no part at all. Contradictions must be
  markable as such; marked ones are then out of further consideration.
- The implementer proposed, and the maintainer chose to go ahead with: the mark is the user's verdict with a
  reason, bound to the files, and marked contradictions stay listed as marked, also in the report.

**Behaviour**

- Layer breaks and contradictions between guidance files can be marked "irrelevant" with a reason (at most 1000
  characters), in the bottom window "Contradictions" and, for guidance conflicts, in the overview. "Take back"
  removes the mark.
- A mark that holds: the contradiction does not count in the status bar and the bottom tab, drops out of the open
  list, the file view, the outline, the map and the files offered for a closer look, and is not sent for work
  instructions; the question for them names how many were left out.
- Marked contradictions stand at the end of the bottom list under "Marked irrelevant" with reason and date. The
  report lists them apart, with reason and date, and its summary row says how many layer breaks are marked.
- The mark is bound to the hashes of the files the contradiction rests on (both ends of a layer break, every place
  of a guidance conflict) and to the overview it was set in. A changed file or a new overview reopens it: the
  contradiction counts again and says it was marked and why the mark no longer holds. Nothing is reset or deleted.
- The marks lie in `widersprueche.json` in ainalyxr's data folder of the project. A file that cannot be read is
  refused, never taken as empty. A contradiction is found by its key, which is built from its content
  (`contradictionsOf`), never by a title.
- No model call is made by this change.

**Interpreted**

- Cited places whose quote does not stand are not markable. They are no contradiction in the project but a fault
  of the overview's answer, and they go away with a new overview.
- "Out of further consideration" covers what shows contradictions as open and the work instructions. The facts at
  the check points do not use layer breaks and are unaffected; check points are judged as before.

## 86. Guidance is what is kept at GD0; UB2 traces every capability back
2026-12-06

**Decision**

- The maintainer: it must be checked whether the app does something that the agent files do not commission. This
  is UB2, and it is to compare only with the files kept at GD0.
- The implementer found three gaps: every prompt sent the fixed names of decision 78 as guidance, whatever GD0
  decided; UB2 carried only the fact on started programs; and the accepted requirements did not reach the
  comparison. The maintainer chose the implementer's way: the guidance is what is kept at GD0, UB2 gets every
  capability read without AI, and a round with UB1, UB2 or UB3 gets the accepted requirements.

**Behaviour**

- Once every Markdown file of the root is decided at GD0, every prompt that carries guidance (overview, part,
  triage, check rounds, work instructions for contradictions) sends exactly the kept files as guidance, whatever
  their names and the scope. Files taken out are not sent, not as code either; the prompt names them under the
  guidance with the user's reason. While a file is open, or the decisions cannot be read, the files with a known
  name go along as before, and the prompt says that the guidance is not yet classified and which files are open.
- What ainalyxr reads from the guidance without AI (exclusions, for UB3) is read from the same files. The bottom
  window shows a kept file as guidance and a file taken out as text out of scope; the question before a check round
  counts the guidance files that go along.
- UB2 lists as facts started programs, network access, places that accept connections, writing files and secrets.
  As claims of the overview it lists the functions without a statement of the guidance (L2) by name, at most 12 and
  how many more, and every effect outside (L8). In the prompt UB2 carries how to proceed: take every capability and
  look for the place in the guidance that requires it; where there is none, that is a finding with a place in the
  code; a file that does not go along as guidance requires nothing.
- Once the guidance is accepted and the acceptance holds, a round that holds UB1, UB2 or UB3 carries the accepted
  requirements under the guidance: id, file and line, the requirement in the model's words, the verbatim excerpt.
  The estimate counts them.
- An answer to a check point made with another guidance than today's is stale: a file that goes along as guidance
  now and did not then, or one that went along then and now goes along neither as guidance nor as code. Nothing is
  reset.
- The overview is not made stale by another guidance; it describes the code. Where it was made with another
  guidance, UB1, UB2 and UB3 say so as a fact naming the files, because L2 may then no longer hold.
- The note that a guidance file is cut is found anew for the files that go along now.
- No model call is made by this change.

**Interpreted**

- "Earlier answers are shown as stale" was said for answers. Marking the overview stale would force a new
  overview in nearly every project, since GD0 comes after it; so the overview stays, and the basis is named where
  it matters, at UB1 to UB3.
- The fix question for contradictions sends guidance too and follows the same rule, so that no prompt treats a file
  taken out as guidance.
- The user's reason for taking a file out goes into the prompt as the user wrote it. It is the user's own text and no
  token or key.

## 87. Tests: coverage from outside, faults found, edge cases
2026-12-06

**Decision**

- The maintainer: tests are to be judged by their coverage, 80 % being desirable; by whether they are real tests or
  written only for coverage; and by their depth.
- The implementer proposed, and the maintainer chose to go ahead with: three new points in group TE, a coverage
  target of 80 % that a target-environment catalogue can only raise, and facts on the tests read without AI that
  say plainly that they are no coverage.

**Behaviour**

- The fixed catalogue has 41 points. New in group TE, each applying when tests are present (`tests`), informing at
  normal and mandatory at high protection need:
  - TE4 "coverage measured and reached": for this state the line coverage is measured and reaches the target. No
    model is asked; ainalyxr runs no tests and a model cannot measure. The evidence comes from outside, in the field
    each point has for it (source T).
  - TE5 "tests can find faults": every test checks a result against an expectation; none only runs code, none is
    without a check, none replaces the unit under test by a stand-in (source KM).
  - TE6 "edge cases and error paths tested": for every tested function there are tests for boundary values, wrong
    input and error paths, where there are any (source KM).
- The switch `tests` now switches TE2, TE4, TE5 and TE6.
- The coverage target is 80 % (`COVERAGE_TARGET`). A target-environment catalogue can set `abdeckung` to a whole
  number from 80 to 100; anything else refuses the whole file. TE4's "met" names the target in force. The change
  list of a new catalogue version names a changed target.
- Facts read without AI, at TE1, TE2, TE4, TE5 and TE6 as fits: how many files are tests by path or name; how many
  of them are in scope and go along (none in scope: a model sees no test and what it says about tests does not rest
  on them); test files in scope that hold tests but no recognisable check, and those with fewer checks than tests,
  counted per line by a fixed name list; how many source files in scope a test imports, where ainalyxr reads the
  imports of every test file. The last says in its own words that it is no coverage.
- TE5 and TE6 are asked in the round "Comparison with the guidance and tests", together with UB1 to UB3, TE1, TE2
  and SC1. TE4 is not asked.
- No model call is made by this change.

**Interpreted**

- "Real tests or only for coverage" is asked as TE5: a test that runs code without checking a result raises coverage
  and finds nothing. "Depth" is asked as TE6.
- The import count stands at TE4 only as a hint where to look. It is never shown as coverage and does not judge TE4.
- A catalogue can raise the target but not lower it, because a catalogue only tightens.

## 88. Documentation: every function described, nothing described missing
2026-12-06

**Decision**

- The maintainer: the documentation of the app's functions is to be checked; how to measure it was open.
- The implementer proposed, and the maintainer chose to go ahead with: the yardstick is what the product can do for
  its user, taken from the overview's functions (L2) and the accepted requirements on behaviour, and the comparison
  runs in both directions in a round of its own that sends the documentation and no code.

**Behaviour**

- New group DO "Documentation" before EN, with two points that always apply, informing at normal and mandatory at
  high protection need (source KM):
  - DO1 "every function described": every function of the product and every accepted requirement on its behaviour
    is described so that a user finds and understands it.
  - DO2 "nothing described is missing from the product": everything the documentation describes exists in the
    product as described.
- The documentation is every Markdown file (`.md`, `.markdown`) in the root folder or under `docs/` or `doc/` that
  is not guidance. The scope does not narrow it. The user can take a file out with a reason (at most 1000
  characters) and take it back; the decisions lie with the review (`docsOut`), and a file that cannot be read is
  refused, never taken as empty.
- Facts at DO1 and DO2: which files count as documentation, or that none was found, and which the user took out.
  Claims of the overview: every function named in L2.
- DO1 and DO2 are asked in their own round "Documentation". It sends no code and no guidance file: in place of the
  guidance stand the accepted requirements on behaviour (or the note that the guidance is not accepted yet), in
  place of the code the documentation (or "no documentation"). The estimate counts the documentation. DO points
  cannot be asked together with other points in one question.
- An answer to DO1 or DO2 is stale when the documentation set has changed since: a file added or one gone. Changed
  files make it stale as with every answer.
- No model call is made by this change.

**Interpreted**

- What a user of the product can do is what the overview says about functions; ainalyxr reads no documentation
  standard of its own. The overview is a claim, so DO1 rests on a claim too; the facts say which files were sent.
- The round sends no code, so it stays cheap; whether a described function exists is judged by the overview's
  statements, and an answer that cites code cannot cite what it was not sent.

## 89. A consumption limit per run
2026-12-07

**Decision**

- Commissioned with 72. The maintainer chose this order next, before groups, two models and the fixed form, which
  multiply the calls.
- The implementer laid out a reading, and the maintainer decided to build it so: a run is everything one
  confirmation starts; the limit stands in the question before the call; before each call the sum is made, and a call
  that would exceed the limit does not leave; what has been sent runs to its end. With it two proposals of the
  implementer, both accepted: the limit is optional, with a default in the settings; and a summary in stages is not
  resumed but started anew, so that 62 holds.

**Behaviour**

- A run is everything one confirmation starts. Today that is the overviews of several parts and a summary in stages;
  everything else sends one call per confirmation.
- The question before a run of more than one call has a field "Limit for this run (tokens)". Empty means no limit. It is
  filled in with the value from the settings ("Limit per run"), empty at first. The question says, by the estimate, how
  many calls fit under the limit. A limit that is no whole number from 1 to 1,000,000,000, or lies below the estimate
  of the first call, blocks "Send". The limit does not replace the question.
- Once confirmed, the app opens a run at the service with kind, targets, limit and model; that sends nothing. Each call
  names its run. A call with another model than the run's, for a target outside the run, or for an unknown run is
  refused.
- Right before a call of the run is handed over, that is after it has its place in the queue (56), the service adds
  up: what is spent, the estimate of every call of the run still under way, and the estimate of this call, input and
  output, as the provider counts (64). If the sum lies above the limit, the call does not leave, and no later call of
  the run does either. The run stops so without skipping a call.
- A call kept back so ends as "stopped at the run's limit, nothing sent". It does not count as a call in
  `verbrauch.json` and leaves nothing under `verworfen/`. The notices put such calls into one entry and name them.
- What is spent is what the providers reported. For a call that left and ended without a report (cancelled after
  sending, no answer), its estimate counts, kept apart and named as estimated.
- A stopped run lies in `laeufe.json` in the project's folder, one per kind, with time, limit, targets, what was stored
  and what was not sent, consumption, model, language, prompt version and the state it was confirmed for (state,
  hashes of every file read, scope). It survives a restart.
- The start page shows each under "Stopped runs" with these details. A run of part overviews can be resumed when state
  and prompt are the same and parts without a current overview are left: "Resume …" opens a new question for these
  parts with a new limit, with the run's model and without a choice of another. The service checks state, model and
  prompt again and refuses if something changed, naming what changed. A summary in stages is not resumed; the page
  says that it is started anew.
- "Dismiss" takes a stopped run off the list; what it stored stays. A new run of a kind replaces the stopped one of the
  same kind.
- If `laeufe.json` cannot be read, the start page says so; the file is never taken as empty.
- No model call is made by this change.

**Interpreted**

- Which part reaches the queue first is not fixed; the parts go out as single requests. Fixed is only that after the
  first call kept back no call of the run leaves.
- A run of a single call has no field for the limit: the question already names its estimate, and a single call cannot
  be stopped part way.
- For a summary in stages the question takes the average of the planned calls as the estimate per call; the service
  counts each group by its own size.
- A `laeufe.json` that cannot be read is replaced by the next run. It holds no result, only what can be resumed; what
  it held is not known and is not carried over.
- The default limit lies in `settings.json` with ainalyxr's data, the same for every project, not per project.

**Superseded/changed by**

- A question about check points in groups is a run too and can be resumed: 90.

## 90. Check points in groups of source files
2026-12-07

**Decision**

- Commissioned with 72, with the conditions from `TODO.md`: each group has its own call, its own answer and its own
  findings, bound to its files. There is no answer for the whole point. The cut falls only between whole files. A
  failed group is named. The question names the calls and the consumption.
- The implementer laid out a reading with four open questions and a recommendation for each, and the maintainer
  decided to build it so:
  - The groups are the parts of the first look. A part too large for a question about one point is cut further by
    path. A file that does not fit on its own stays unasked and is named; it is never cut.
  - The cut is by groups first. Where the points of a round do not fit into one call within a group, the points are
    cut there as before (84).
  - A group sees the paths of the other source files, not their content.
  - The kind of answer asked last is in force, and the other stands as the earlier one. Answers of an earlier division
    are not mixed with today's.

**Behaviour**

- Check points are asked in groups where a question about one point with all the code in scope does not fit, by the
  estimate, into one call of the project's model (60), counted as the provider counts (64) and with the accepted
  requirements (86). Otherwise they are asked as before. The documentation points are never asked in groups (88).
- The groups are the parts of the plan; without a plan all source files are one part. Where a part's question about
  one point does not fit, it is cut further in path order between whole files (“Name (1/2)”). A file that does not fit
  on its own forms a group that does not fit. It is not asked and not cut; the point's page, the question and the
  check sheet name it.
- A group is bound to its files, not to its name. An answer belongs to a group of today only where the files are the
  same.
- Every call carries:
  - the guidance;
  - the requirements, where the round carries them;
  - the points with what was read and what the overview says;
  - the source text of the group;
  - the paths of the other source files in scope, at most 1500, with the rest counted.
- The prompt says that the project is asked in groups, and asks that what lies outside be named under
  “nicht_gesehen”. Places are checked against the files that went along.
- A question goes to the groups that fit and in which one of the points has no answer for today's state. “Ask again”
  goes to all that fit. The parts of a round follow the largest group that fits.
- All calls of one confirmation are one run with its limit (89). The question names:
  - the groups;
  - the number of calls and what each carries;
  - the estimated consumption together;
  - groups that do not fit;
  - groups that are not asked again.
- Before the first call the service checks every file of the run for secrets and the largest call against the
  model's limits.
- Each answer is taken whole or discarded whole (57). It is stored for its group in `review.json` under `groupAnswers`,
  per point, with the files and their hashes. A new answer of the same group replaces the earlier one. Open findings go
  with it; judged ones stay as earlier. Every finding names its group.
- There is no answer for the whole point, and nothing is drawn together. For each group of today, the point's page
  shows one of these:
  - its answer;
  - “no answer yet”;
  - “does not fit into one call”;
  - how its last call ended: failed with the reason, stopped or cancelled.
- Below them the page names the groups without an answer for today's state. A point is answered only once every
  group of today has an answer for its files as they are now.
- A changed file makes only its group's answer stale.
- If a group answer is newer than the answer for the whole project, the group answers are in force and the whole one
  stands as earlier. Otherwise the whole one is in force and the group answers stand as older. Answers whose files form
  no group today stand apart under “earlier division”.
- A verdict is bound to the files of the answers in force. A deviation claimed in one group keeps the point out of the
  bulk confirmation.
- A stopped run in groups can be resumed like one of parts. It then goes to the groups without a stored answer, with
  the same points and the run's model.
- The report and the check sheet name the answers per group for each point, and the groups without an answer. Every
  group answer is listed as a call of its own.
- This change triggers no model call.

**Interpreted**

- Whether check points are asked in groups, and which groups there are, follows the project's model, as the parts do.
  If the question picks another model, the groups stay the same. If a call does not fit that model, the service
  refuses it.
- The groups are cut with the accepted requirements, also for rounds that do not carry them. So a group does not
  depend on the round.
- A question to a group carries every point asked, even one that already has a current answer there. That answer is
  then replaced.
- How a group's last call ended, the app knows only while the service runs. Only what was taken whole is stored;
  discarded answers lie under `verworfen/` (57).
- When an answer for the whole project is stored, it takes the open findings of the group answers to its points with
  it, and the other way round, as a new answer does with an earlier one.

## 91. Follow-up questions to a comment or a finding
2026-12-07

**Decision**

- Commissioned with 72, with the condition from `TODO.md`: the answer stays a claim; the question before the call
  names what goes along.
- The implementer laid out a reading, and the maintainer decided to build it so:
  - One asks at a file's comment, as a whole, at a section or at a hint to look closer, or at a single finding. The
    question is free text.
  - With a comment go the file with line numbers and the part of the comment asked about. With a finding go the check
    point's question, what “met” means, the finding with its places and their check, and the files it cites, whole.
    Earlier follow-ups at the same place go along as history, as unchecked statements of an AI. Notes do not go along.
  - The answer has a fixed form; its places are checked. An empty, cut or malformed answer is discarded whole (57).
  - The answer is a statement of an AI under the section or the finding, without verdict buttons. Comment, finding and
    verdict stay unchanged; it cannot be taken over as a finding.
  - It is bound to the hashes of the files sent. A changed file makes it stale; it stays visible. Follow-ups to a
    comment belong to that comment and, after a new one, stand as “to an earlier comment”.
  - Report: follow-ups are listed among the calls and at findings and comments, as statements of an AI.
  - Every follow-up is a single call, not a run.

**Behaviour**

- On a file's page, below the comment, stands the section “Follow-up questions”. One picks what to ask about: the
  comment as a whole, a section in file order, or a hint. Every finding has “Ask a follow-up question …”. The question
  has at most 2000 characters; an empty or longer one is refused, never cut.
- One asks only at a current comment. If the file has changed since, the app says it must be commented anew first. At
  a finding one asks only while the classification is fixed, its check point applies and none of its files has
  changed since its answer.
- The place is fixed by where it is, never by its wording: for a comment by the file, the part and its number in the
  stored answer; for a finding by its id.
- The prompt carries:
  - the state;
  - the statement asked about, marked as a statement of an AI; for the comment as a whole its purpose, role, key
    points and places to look closer, not the explanations between the lines;
  - the last six follow-ups at this place with their answers, marked as unchecked; how many older ones stay behind is
    said;
  - the question;
  - the files whole, with line numbers. If a finding cites no file, none goes along, and the prompt says so.
- The answer form asks for `antwort`, `fundstellen` and `nicht_gesehen`. At most five places; that is a limit, not a
  quota, and what the limit leaves out is named under `nicht_gesehen`. The keys are the same in every language.
- The question before the call shows the statement asked about, the question, which files go along with how many
  lines, how many earlier follow-ups go along, and that notes do not. As with every call, it also shows the estimate,
  the model's limits and the prompt. Files, question and history are checked for secrets before anything is sent.
- Without an answer to the question, or with more than twelve places, the answer is discarded whole and laid down
  under `verworfen/`. Every place is checked against the files sent and shown with the result, as at findings (the
  AI's line, the line where the quote stands word for word, or the file's length).
- It is stored in `rueckfragen.json`, with the question, the answer, the hashes of the files sent and the call. A
  follow-up to a comment carries the file's hash and the time of the comment it was asked at. A file that cannot be
  read is refused whole and never overwritten; the app says so.
- The answers stand at their place in the order they were asked. An answer whose file has changed names the file and
  that it refers to the earlier state. Follow-ups to an earlier comment, or to a part the comment no longer has,
  stand together at the end.
- Follow-ups at different places may run at the same time; at the same place a second one is refused while the first
  runs, so that the history stays complete.
- The report lists every follow-up among the calls and shows it at its finding or comment, as a statement of an AI.
- This change triggers no model call.

**Interpreted**

- The numbers were chosen by the implementer: 2000 characters for the question, six earlier follow-ups in the
  history, five places in the form and twelve as the hard limit, 3000 tokens of estimated output.
- One does not ask at a finding whose file has changed, as at a stale comment: the question would otherwise go out
  with a statement about a state that does not go along.
- With a new comment the history starts afresh; follow-ups to the earlier one do not go along.
- A follow-up counts its consumption like every call, but not against the limit per run (89), since it is no run.

## 92. External evidence, later AI deviations and catalogue changes
2026-12-25

**Decision**

- Changing or removing external evidence makes the affected point's verdict and the closing
  decision stale.
- If a new AI answer reports a deviation for the same files and review standard, the human
  verdict stands. The app highlights the deviation. Confirmed findings continue to count.
- A catalogue change requires renewed review only of changed points and affected comparisons.

**Behaviour**

- External evidence remains a reviewer statement. On change or removal the verdict records
  the change and the decision records the affected ids. This includes informing points.
  Only stale mandatory verdicts block the release rule. Setting a point verdict anew leaves
  the previous decision stale.
- The plan, point view, closing, check sheet and report flag a later AI deviation.
  The notice leaves the verdict and release rule intact. A change to the set of findings
  can still make the decision stale (36).
- S13 remains bound to the catalogue file and, where applicable, the position (26, 27).
  When classification is fixed anew, verdicts with an unchanged basis remain valid.
  The closing decision stays bound to its original classification.

**Interpreted**

- Recording evidence for the first time and saving the same text again leave verdicts intact.
  Restoring removed text does not revive a stale verdict.
- A current answer newer than the verdict raises a notice for “yes” or “partly”, including
  an answer for one current group. The notice clears when the reviewer sets a new verdict
  or the reporting answer is no longer current.
- Package lists use the package comparison rules. Order, repetitions and letter case do not
  matter. Route comparisons depend on their direction and the services and connections
  actually compared. TE4 depends on the effective coverage target.

See the [dependency matrix](dependency-matrix.md) for the corresponding tests.

**Superseded/changed by**

- Decision 94 specifies how the reviewer can lift the effect of a confirmed finding
  after a fix. A later AI answer alone still has no such effect.

## 93. File comment context and the basis of triage
2026-12-25

**Decision**

- With the file unchanged, its comment becomes stale only when the actual context sent
  with the file changes.
- A change to the basis of triage marks the plan stale. The reviewer must explicitly
  confirm before setting the scope from that plan again. The parts remain available.
- Without the original comparison value, the result is unverified. The same restrictions
  apply as for a stale result.

**Behaviour**

- The app compares overview claims about the file, incoming and outgoing imports and the
  outward effects listed in the prompt. It records the comparison value before the call.
  Stale or unverified comments stay out of the code view. They cannot receive further
  questions or supply new hints. Findings already adopted keep their evidence (77, 91).
- Triage compares directory statistics, file lists, tool notices, evaluated cross-directory
  connections, guidance selection notes and the actual guidance and build excerpts sent.
  The bounds on each list and excerpt apply. The parts still follow the current scope.
  Their own validity determines whether they can be summarised (54, 62).
- Confirmation applies only to the displayed plan and the compared state. It leaves the
  plan's age unchanged. A comment imported from an older client export without context
  stays unverified.

**Interpreted**

- The run date, Git state and model budget for part sizes are excluded from the comparison.
  Repeating a run with the same material leaves results current. Restoring the exact
  original inputs makes the comparison pass again.

## 94. Review states and findings in a follow-up review
2026-12-25

**Decision**

1. The reviewer can save a named review state. Each “may go” or “may not go” decision
   automatically records a state. The comparison with the last open remains available (81).
2. The viewer reads earlier text for line comparison from local Git or a second folder.
   The file hash must match the saved state. Without matching text the app shows only
   the file change. It keeps no extra source copies.
3. Only a continuing finding ID at a matching check point links automatically to the
   same finding. The reviewer must confirm links for new AI observations and moved places.
4. The reviewer confirms a fix with a reason and current evidence, such as a checked place,
   documented removal or external evidence. “Not found again” stays distinct from
   “fix confirmed” (72).
5. Confirmation lifts only the block from that finding. The earlier “holds” remains
   recorded. “Met” requires a new point verdict (36, 92).
6. Valid point verdicts continue to count in a follow-up review. The follow-up review
   requires its own closing decision.

**Implemented.** Review states, finding history (95), comparison with a line viewer and follow-up reviews (96) are available.
The [design](review-states.md) also covers the remaining steps.

## 95. Incomplete review states and retention of findings
2026-12-25

**Decision**

1. A reviewer can save a named state as soon as the project opens. Show missing
   classification and missing review results as gaps.
2. Saving is also possible while AI checks are running. Mark those checks as pending
   in that state. Their results count only in later states.
3. Remove withdrawn comment hints and replaced open findings from the active list.
   Preserve the original claim, cited places and origin in history and in the export.

**Interpretation**

- States with the same name have separate IDs. Withdrawing a decision later leaves the
  original state intact. The release rule stays the same.
- For older reviews history starts with the first write in the new format. Observations
  already lost remain unknown. For external evidence the history contains only the
  check point, presence and version key (92).

## 96. Closing, manual checks and recurrence
2026-12-25

**Decision**

1. Each project can have one active follow-up review. “May go” and “may not go”
   close it. The reviewer can also end it with a reason and no decision.
2. “Not found again” requires a documented check by the reviewer identifying the
   area examined and its limits. A confirmed finding continues to block the point.
3. A new observation at the same point after a confirmed fix raises a warning.
   Recurrence requires both a confirmed association and a separate “holds” judgement
   on the new observation.

**Implemented** in [stage 4](review-states.md#implemented-in-stage-4) together with 94.

## 97. Result of a follow-up review
2026-12-25

**Decision**

1. The overview, check sheet and PDF show the active cycle or, if none is active,
   the last completed cycle with its result at closing. Earlier cycles can be selected.
   The current working state is shown separately.
2. The PDF gives the result for each finding with B numbers, places, reasons, type
   of evidence and all gaps in coverage. The complete action log is available in
   the app and the ZIP.
3. Count new observations awaiting association separately as pending associations.
   Until resolved, they count neither as new findings nor as continuing findings.

**Implemented** in [stage 5](review-states.md#implemented-in-stage-5).

## 98. Finding format and counterchecks
2026-12-25

**Decision**

1. Each finding in a new AI check point answer describes the starting point, path,
   safeguards, effect and assumptions. The AI identifies missing information. Earlier
   findings and hints taken from comments keep their original form.
2. The reviewer can request a countercheck of one observation, including an older
   finding or a hint taken from a comment. Each call requires separate confirmation.
   Send the claim, criterion and current scope of the original question. Exclude
   reviewer judgements and prior AI discussions.
3. Show counterevidence as an AI contradiction with a checked citation. Only the reviewer
   dismisses a finding. New judgements of “does not hold” and “irrelevant” require a
   reason. Earlier judgements remain valid.

**Implemented** with the scope described in [Counterchecks and acceptance](countercheck.md).

## 99. Marks and work instructions after changes
2026-12-26

**Decision**

1. When the reviewer later marks a contradiction irrelevant, keep its work
   instruction separately as an earlier AI statement. Disable copying that
   instruction and label it in the report. Other current instructions remain usable.
2. A guidance conflict stays open if it has no cited locations or if any location
   cannot be bound to a file that was read. Show the missing evidence. An earlier
   mark with an incomplete binding remains visible with its reason and does not count.
3. A change to the guidance actually sent or to the GD0 selection note makes the
   instructions stale. Keep earlier results without a comparison value as unverified.
   Disable copying stale and unverified instructions.

**Implementation**

The overview and file bindings of decision 45 still apply. W numbers belong to
the original request. Taking back a mark restores copying if the basis still holds.
Reasons for marks never go to the model. Reasons given at GD0 count where they
appear in the selection note.

## 100. New Markdown files after acceptance of the guidance
2026-12-26

When a project is read again, a new readable Markdown file in the root that
is still undecided at GD0 makes the acceptance stale. GD0 names each open file.
Earlier statements and verdicts are retained. A previous verdict of “met” at
GD0 no longer counts.

Before accepting again, the reviewer withdraws the previous acceptance and
decides on each open file. The usual rules for splitting kept files apply.
Even if the reviewer excludes all new files with reasons, GD0 needs a fresh
verdict after acceptance.

## 101. Scope decisions during triage
2026-12-26

1. A new triage may replace earlier settings. If the reviewer edits the scope
   while triage is running, the later selection stands, including edits made
   in another window. The plan stays visible and takes a click to apply.
   Decision 93 still applies.
2. Triage retains the structure of ordinary excluded folders. It omits the
   contents of their build files and names the omissions. The deepest folder
   rule applies to subfolders taken back in (54). Excluded analysis tools
   still appear only in the tool notice (29).
3. Files requested by the plan but excluded by a tool or GD0 decision are
   listed with reasons, separately from gaps the plan can close.
   These exclusions do not prompt the reviewer to apply the plan.

## 102. Confirmation before dispatch and resuming a run
2026-12-26

1. If the confirmed basis changes while calls are waiting, ainalyxr holds back
   the affected calls and those that depend on them before handover. The
   reviewer must confirm them again. Independent calls proceed. Each group
   question is checked separately. Changing the division of an overview into
   parts affects every waiting part in the shared preview. Material already
   handed over cannot be recalled (56).
2. The conditions in 89 and 90 for state, files, scope, model choice, language
   and prompt version still apply when resuming. The confirmed assignment of
   files to parts or groups, the context sent and the review criteria must
   also match. Changes to the triage plan or GD0 that leave these unchanged
   allow the run to resume. Older runs without this evidence remain visible.
   Outstanding requests must be started afresh. Stored results are preserved.
3. Explicit release of possible secrets (20) applies to the complete request,
   including context, project and model choice. If the request changes, the
   reviewer must explicitly release the hits again, even if they occur at the
   same locations.

## 103. Concurrent changes during summary, report and verdict handling
2026-12-26

1. If the review changes while ainalyxr builds the summary or report, it
   rebuilds the entire result once from current data. It preserves the
   explicitly selected review cycle and the selection of file comments.
   If the review changes again during the second attempt, ainalyxr stops and
   explains why. A view already outdated when the request starts or a switch
   to another project still requires a refresh.
2. Submitting a verdict depends on the effective review basis. An edit to a
   GD0 draft question allows an unrelated verdict to proceed. Changes to the
   selection, accepted requirements, classification or review criteria require
   a current view. Journal revision checks and protection against concurrent
   GD0 edits remain in force. Verdicts are never resubmitted automatically.

## 104. Opening projects, conflicting notes and visit comparisons
2026-12-26

1. A new project without `project.json` can open with initial settings. If
   the file exists but is unreadable, malformed or belongs to a different
   project, opening stops with a specific message. The file stays intact
   and the previous project remains open.
2. Editing and deleting compare the individual note with its version when
   editing or deletion confirmation began. On conflict ainalyxr refuses the
   change, explains why and keeps the draft in the input field. Other notes
   remain independently editable (34).
3. If saving the file list on opening fails, the service warns the reviewer.
   The next comparison gives the date of the last successfully saved list.
   Without a readable list, changes are unknown. This has no effect on
   review states or verdicts (81).

## 105. When the project language becomes binding
2026-12-26

1. Immediately before handing the first verified prompt to the AI client,
   ainalyxr saves the project language permanently (47). Queuing, local
   checks and loading a model leave the language open. So do cancellation,
   a stale request or reaching the run limit before this step.
2. If another language has already been set or saving fails, dispatch stops.
   Once saved, the language remains binding even if the call is later
   cancelled or no answer arrives.

## 106. Subject guidance during review
2026-12-26

**Partly implemented.** Topic help is available for five points (108).
Local onboarding, questions and their effects on verdicts and closing
decisions are implemented under 110.
The [assessment](pruefablauf.md) and [concept](pruefunterstuetzung.md)
cover stages 1 and 2. Their examples leave catalogue rules unchanged.

1. The guided path is for developers who can read code. No experience in
   architecture, security or compliance is assumed. People outside the field
   can prepare material and pass on questions.
2. Offer guidance on the first project. After that, help can be shown or
   hidden by topic. There is no fixed experience profile. The standard
   stays the same.
3. The introductory interview asks locally about use, data, possible harm
   and responsibility without a model. It helps reviewers give reasons,
   makes no selections and records uncertainties. Affected choices stay open.
4. An explicitly recorded question decisive for a verdict prevents “met”
   at the linked point until resolved. Opening help has no effect on verdicts.
   Existing rules for justified exceptions and residual risks remain.
5. In this case preserve an earlier “met” as superseded. After clarification
   a new verdict is required. Any closing decision based on it requires a
   fresh decision. Earlier review states stay intact.
6. The check sheet and PDF identify affected points, outstanding consequences
   and only released short versions of questions. Full history stays local
   and is included in an explicit project ZIP export. No automatic sharing
   with models or third parties.

## 107. Test evidence, sharing and substantive questions
2026-12-26

**Supplement to 106.** The journal supports evidence references and sharing
rules. Questions and dispatch checks are implemented under 110. Structured test evidence is implemented under 111.

1. For all eleven points with evidence type T, a new verdict of “met” requires
   test evidence identifying the source, state tested and result. Preserve
   earlier verdicts lacking demonstrable details as unverified. Reassess
   them before reuse. ainalyxr runs no tests of the reviewed project (73).
2. If permission to share is explicitly unresolved or denied, stop only the
   affected dispatch. Local reading and clarification remain available.
   Each model request still requires confirmation and, for possible secrets,
   separate permission (20, 102).
3. The reviewer determines whether a substantive question is decisive for
   each affected point. Resolving or downgrading it requires a reason and
   evidence where appropriate. A model answer never automatically resolves
   the question. Decision 106 still governs superseded verdicts.

## 108. Understand, learn and apply
2026-12-26

**Implemented.** Decision 112 extends the first five examples to the whole catalogue.
User evaluation is a separate step. The
[review support architecture](pruefunterstuetzung-architektur.md) describes the
current state and proposed extensions. These rules supplement 106 and 107.

1. “Understand” explains at the question, “Learn” opens a reading area with
   examples, “Apply” leads into the project and back. Keep the point, location
   and draft across navigation. A topic index in the handbook makes help
   accessible independently of the current step.
2. “Apply” initially uses existing facts, locations, AI claims and follow-up
   questions. It works without a new call. There is no separate AI explanation
   call in the first version.
3. Only explicitly adopted project information and substantive questions
   from the interview are saved. Free drafts stay in the window. Warn before
   discarding and explain ZIP inclusion before adoption.
4. An explicitly unresolved or denied permission to share applies per project
   to all recipients or a particular provider and access configuration, for
   all content or named material categories. Resolve uncertain matches before
   sending.
5. A test report can supply a shared source and state tested for several
   points. Record scope and result for each point. The reviewer must explicitly
   judge the evidence sufficient for that scope and state. Unresolved
   contradictions, failures or gaps in the decisive area preclude “met”.
   On changes reassess only affected verdicts (92).
6. For each new output check today's approval of the wording for the question
   as it stood then. Without approval show only affected points and effects.
   History and files already produced stay intact.
7. If a decisive question concerns an earlier classification, the previous
   plan stays readable with a warning. Before “may go”, reconfirm or change
   the affected choice. Independent review work can continue.
8. Recheck a clarification when its specific basis changes. Without evidence
   for comparison it is unverified. A similar name alone never warrants
   carrying it to another point.

## 109. Persistent adoption, approval per question version and printing
2026-12-26

Supplement to 103, 106 and 108.

1. B supplies the journal and separate read paths. C enables adoption in the
   app and service together with the domain safeguards.
2. Approval applies to the exact short wording of a particular question version.
   A new version needs its own approval. Approval for the earlier version
   remains valid until explicitly withdrawn. Withdrawal also applies when
   producing a new report for a previous closure.
3. If the basis for output changes during preparation or during the final
   check before printing or PDF generation, stop output and explain why.
   The repeat read under 103 remains available. The reviewer must check the
   current state and explicitly restart printing or PDF generation. Material
   already handed over for printing cannot be recalled.

## 110. Clarification, renewed confirmation and sharing
2026-12-26

Supplement to 106 through 109 for work package C.

1. Before the first decision a decisive question leaves the affected setting
   or confirmation open. Other entries remain editable. An existing plan stays
   readable with a warning.
2. After clarification the reviewer explicitly confirms the stored value in
   the clarification dialog. For changes, use normal reclassification first,
   then confirm the new state. Until then “may go” remains blocked.
3. For each link choose specific files, the entire review scope or external
   information with its source. Include any project statements used. Always
   compare the target and the applicable standard.
4. A new question version reopens previous links. Decisive links remain
   decisive until resolved or downgraded with reasons. Additional links are
   possible. Earlier links stay in the history.
5. Use the locally recognisable connection per provider for restrictions.
   Store no account details. Hold uncertain matches for the same provider.
   Assess material types separately and account for excerpts of unclear
   origin in earlier statements.

## 111. Assessing test results, coverage and use as evidence
2026-12-26

Supplement to 92, 107 and 108 for work package D.

1. Several items of test evidence may support one T point. The reviewer
   assesses each result and explicitly confirms coverage of the entire
   relevant area when marking the point met. First resolve failures, gaps
   and contradictions with reasons or replace the affected results.
2. The reviewer checks the tested state against the open project and selects
   files or the whole review scope for each result. The criterion and reading
   gaps count too. Matching build names alone do not establish a match.
3. The check sheet and PDF show only identifiers, versions, outcomes,
   assessments, coverage and gaps. Sources, state labels and free text stay
   in the working copy and the explicitly generated project ZIP.
4. A reviewer can confirm a specific fix with a reason and one current,
   sufficient result for that same point. A change to its basis reopens the
   fix. Existing kinds of evidence remain available. The point verdict still
   requires its own assessment.
5. Changing or removing existing evidence also makes “not applicable” or an
   accepted residual risk and the closing decision stale. Both exceptions
   remain available with fresh reasons even without a positive test.
6. A clarification may cite a current, sufficient result for the same point.
   Reassess the clarification if the basis of that result changes.

## 112. Guidance for the whole catalogue and user evaluation
2026-12-26

Supplement to 106 and 108 for stage 5.

1. All 41 fixed points and GD0 offer Understand, Learn and Apply. Individual GD
   requirements and EN points each share a guide to their review method. The
   actual wording and criterion in the project remain authoritative. Explain
   critical decisions before and after the individual checks too.
2. Continue the workshop assignment. Change one assumption per topic and use
   another exercise to practise transfer. Where the workshop does not fit, a
   second example may be used.
3. Exercises run locally. Solutions open only on request. No telemetry or
   scores. Prepare [moderated evaluation](erprobung.md) with fictional
   material. Review real observations together later.
4. The guides for SC1 through SC3 cover every direct and indirect package
   actually used. Distinguish development, build, testing and the shipped
   product. A package list alone cannot establish usage.

**Status.** The app contains the [internally reviewed](hilfen-pruefung.md)
texts in both languages. Independent subject
review and evaluation with users are pending.

## 113. Pending settings and text sent in triage
2026-12-26

Supplement to 11, 55, 67, 101, 102 and 110.

1. “Next step” lists outstanding frame and classification settings separately
   from mandatory points. Once all mandatory points have been judged, it
   leads directly to clarification or confirmation and continues to name
   blocking verdicts. “May not go” and independent review work remain available.
2. Before triage, confirmation lists every guidance and build text actually
   included, with its path and truncation status. The recipient and existing
   sharing restrictions remain visible. Material selection and the release
   rule are unchanged.

The [first review](erstdurchlauf.md) checks both decisions.

## 114. Practice mode and verdict support
2026-12-27

Supplement to 106, 108 and 112. The six decisions govern the
[review concept](uebungsmodus.md). The [architecture proposal](uebungsmodus-architektur.md)
describes one possible implementation. These features have yet to be built.

1. Design all three cases. Make the workshop playable from start to finish
   and evaluate it first. Document processing and distributed ordering
   follow on the same foundation.
2. Learners decide freely. Show a prepared statement only when the question
   and review basis match. Otherwise explain the gap and how to return.
   Independent local review work remains available.
3. In real projects, help with reasons and the factual review before closing
   are optional. Existing blocks and mandatory reasons remain unchanged.
   No additional blocks apply.
4. Store attempts locally, separate from real projects. Learners can resume
   and delete individual attempts. Keep the clearly labelled practice sheet
   in the app. Initially there is no PDF or ZIP output for practice.
5. Make the reference review available per topic after the learner's own
   attempt or earlier on explicit request. Compare reasons, defensible
   alternatives and gaps. Give no score and offer no transfer of a
   reference verdict.
6. In real projects, private reflections stay in the window as a draft.
   Save only the explicitly adopted reason together with the verdict.
   Before adoption, show the wording and explain that it will appear in
   the report and in an explicitly created project ZIP.

## 115. Stage A workshop assignment
2026-12-27

Supplement to 114 for the fictional [workshop case W/1](werkstatt/redaktion.md).
These three decisions apply to the exercise. Reviewers continue to make
all their own judgements.

1. On the standalone workstation the component may report success only
   once the number is stored persistently and can be retrieved after a
   normal restart. Demonstrated false success under write protection
   violates the essential requirement GD1. The failed test for the current
   version also affects TE3. When only a report for the previous version
   is available, TE3 stays open. The defect in the current code remains
   evidence for GD1.
2. Review the standalone workstation through to closing. The
   [dispatch office](werkstatt/leitstelle.md) is a separate transfer task
   on deletion and persistent copies with its own solution. It ends without
   a deployment decision for the entire system.
3. On request the project owner identifies the recipient, connection and
   permitted material. The alternative allows structure and file names
   while prohibiting file contents and excerpts. Learners check each
   preview against the answer. All materials stay local.

## 116. Optional verdict support and closing review
2026-12-27

Supplement to 114 for stage B.

1. Direct verdicts remain available. “Explain verdict” offers separate
   fields for private reflections and the reviewer's reason for the report.
   The preview shows the target, verdict, complete wording and output
   channels. Only confirmation saves the reason together with the verdict.
2. When the working state changes the draft stays with its original subject.
   Reassessment against the current state and a fresh preview are required
   before adoption. A conflict preserves the text.
3. The expandable review before closing shows release rule blockers,
   exceptions and residual risks, followed by specific gaps and open
   informative points. It links to the affected items and adds no blocks.
4. Changing the saved reason for a finding judgement requires a new closing
   decision, just like changing a point reason. This applies even when the
   verdict stays the same. Earlier review states remain intact.
5. Private reflections stay in the window even after saving a verdict.
   Warn before discarding drafts or leaving a project with unsaved drafts.
   Private texts never leave the window.

## 117. Preparing the public source alpha
2026-12-27

Supplement to 71. Permission to publish is still pending.

1. Keep the existing repository as a private archive. Start a separate
   history for the public copy with a new initial commit and the
   maintainer's GitHub noreply address.
2. Initially offer source only, with a verified macOS build procedure.
   No prebuilt app downloads. Mark Windows and Linux as untested.
3. Keep the older Stockroom example internal. Include the bilingual
   [workshop material](werkstatt/auftrag.md) in the source. Interactive
   simulation mode is still pending.
4. Preserve the current design and check usage rights before release.
   If rights to the wordmark remain unclear, use only the separately
   checked icon in the public copy.
5. Assess each package advisory against actual use. Before release, fix
   each high or critical issue or document evidence and obtain an explicit
   risk decision for that advisory. Record and track the remaining issues.

**At the start of the source alpha.** The app’s start page, About dialog and PDF used the icon
from item 4 in place of the wordmark described in 48 and 76.

**Update on 31 December 2026.** The maintainer approved the original
wordmark as PNG images for light and dark backgrounds in both the German
and English READMEs. The SVG outlines of the wordmark remain outside the
public repository.

**Update on 1 January 2027.** The start page and “About ainalyxr” now
use the same two PNGs as the READMEs. The wordmark follows the app’s
light or dark appearance, including when it follows the system setting.
The white PDF cover always uses dark lettering. At runtime the app needs
neither network access nor the documentation folder to show the wordmark.
The app icon and browser favicon are unchanged.

## 118. Environment requirements in model requests
2026-12-27

Clarifies 28 and supplements 110. The earlier blanket statement that
a model learns nothing about the target environment does not hold for EN questions.

1. Treat environment requirements as a separate material type. Show
   the affected EN points and their wording before sending. Keep the
   full environment diagram local.
2. Apply sharing rules to each affected request, including groups,
   follow-ups and counterchecks. Possible secrets still require
   separate approval.
3. Earlier guidance restrictions also cover environment requirements
   until explicitly lifted with a reason. New rules can address each
   category separately. Preserve the original history.

**Implementation.** Built-in SN points also belong to the EN group.
Overviews and file comments still receive no points from this group
as review criteria. Handle uncertain excerpts in earlier
statements conservatively as in 110.

## 119. Introduction to the source alpha and confidential reports
2026-12-27

Supplements 71 and 117. Publication still needs separate authorisation.

1. Focus on how developers can understand AI-generated software and
   justify their own deployment decisions. Start with the
   [workshop exercise](werkstatt/auftrag.md) without a model account.
2. The intended public name is `reitboeck/ainalyxr`. Rename the existing
   repository only on separate instruction and keep it private.
   Use relative project links in the meantime.
3. Before release, set up and test a dedicated project address for
   confidential security reports as a fallback for private GitHub
   reporting. List it in both security policies only after verification.

## 120. Kranich as the first interactive exercise
2026-12-28

Extends 114 and 115 and changes the sequence. Kranich is the first playable
in-depth case. The workshop remains planned as a complete review.

1. Enter a separate practice view from Start and return to existing work.
   Leave real projects and running jobs alone. No execution, model calls,
   exports, scoring or telemetry.
2. German and English have distinct sources. Save submitted work locally,
   including markers for opened location hints and worked answers per topic
   and release. Keep drafts in the window and warn before discarding them.
   Prompt, method and location are independently available. When material is
   missing, offer a specific enquiry first.
3. Use the real catalogue with the learner's own answers. Explore deletion
   and the display in depth and leave other points open. Allow custom checks
   referencing the guidance. Prepared claims require matching criteria.
4. Preserve every reasoned assessment. Show evidence sufficiency, gaps and
   contradictions separately. Worked answers only on request. No overall approval.
5. Start K2 and K3 from a selected personal checkpoint. Retain earlier states
   for reading. End K2 with a reason before K3. Only after K3 ends with a
   reason, offer optional countercheck X as a separate attempt carrying over
   no earlier results, hint markers or judgements.

## 121. Evidence and later help in Kranich
2026-12-28

Extends 120 after the [walkthrough](kranich-pruefung.md).

1. Select the affected path for a finding. Only a matching retest can confirm
   a fix. Show contrary evidence on that path. Keep unsupported assessments.
2. Link each result to the complete scope or its relevant excerpts. Preserve
   different selections with the reason and flag them for review.
3. Preserve the evidence check and its gaps at submission. Show later changes
   separately. Require a deliberate new assessment.
4. A worked answer or an available location hint can first be opened at an
   earlier checkpoint. Save the marker per release in the attempt. Leave the
   checkpoint and its evidence unchanged.
5. X is a short countercheck with supplied material, personal test ratings,
   judgement, worksheet and help. It skips classification and GD0.

## 122. Clear names in the interface
2026-12-28

**Implemented for regular reviews and Kranich (A through C).** Testing with
first-time users remains open. Supplements 44,
58, 120 and 121. See [Display names and references](languages.md#display-names-and-references).

1. Use descriptive names during ordinary work. Add internal identifiers where
   needed in details, references and reports. Keep the identifiers themselves
   and existing associations with saved results intact.
2. Give the six steps of a regular review short, understandable names. Buttons
   name the action. Explain technical terms where reviewers need them to judge.
3. Kranich follows one continuing assignment across three releases. Name each
   release by the task at hand. The optional cross-check is a separate handover
   for the same software version with different documents.
4. “Allow use” and “Decline use” name the reviewer’s actions. First show
   separately whether the prerequisites have been met. Preserve existing
   judgements and earlier decisions.
5. Name each group of checks by its task. Keep established technical terms
   available in explanations and through search.
6. Give Kranich documents descriptive titles and explanations in the surrounding
   interface. Keep the originals unchanged. A revised edition of the material
   requires a separate decision.

Two additional decisions apply to Kranich.

- “References in the original” lists the documents and test results available
  at the selected checkpoint. Selecting an entry opens its source. Reports
  requested later stay outside that checkpoint.
- Show the subject of each test alongside its documented software version,
  including in the cross-check. Keep the presentation neutral until the
  learner has made an assessment. Only then indicate a conflict.

Other individual wording remains an editorial proposal.

Two decisions apply to the evaluation of the new wording.

- Recruit different first-time users for the regular review and for Kranich.
- Prioritise misunderstandings that could affect data sharing, the assessment of evidence or the decision on use. Record difficulties finding or reading information separately.

## 123. Regular first review and complete workshop
2026-12-28

**Agreed scope. Implementation and evaluation remain open.** Extends 94,
114 to 116 and 120 to 122. The [workshop](werkstatt/pruefweg.md) is the
optional introduction. Kranich and project work remain directly available.

1. Observe unaided first use separately from transfer after the workshop.
   The regular evaluation uses an unfamiliar project with a different
   fault. Seeing the same person on both paths gives only one first visit.
2. Exercise regular project controls in a separate test profile with
   fictional material, matching prepared answers and the usual previews
   and confirmations. Nothing is sent. The follow-up starts from a
   personal checkpoint selected by the participant.
3. Exercise the real PDF path only in the regular test profile. Mark
   every page as a fictional test case. Store it temporarily in the session
   directory, remove it on exit and do not distribute it.
4. In the workshop retain a reasoned assessment even when blocked.
   Only adopt practice verdicts and decisions permitted by the regular
   rules. Explain gaps and show worked answers only on request.
   Keep the practice sheet local to the app.
5. Review the corrected workshop version independently from the brief.
   Carry forward no previous verdicts. Compare the next regular delivery
   with the earlier state and make a fresh decision.
6. Use a dedicated target environment catalogue in the regular evaluation
   profile. Require separate evidence and judgements for program behaviour
   and operational prerequisites. The usual rules for exceptions and
   residual risks still apply.

The specific assignment and control cases for the regular evaluation
remain internal to preserve the value of the first observation.

## 124. Community and project decisions
2026-12-29

Extends 71 and 119. These rules cover collaboration on ainalyxr.
The reviewer remains responsible for deciding whether to use the
software under review.

1. [GitHub Discussions](../../../SUPPORT.md) brings together usage
   questions, counterexamples and experiences using fictional material.
   Use issues for specific bugs and proposals. Help is voluntary with
   no guaranteed response time.
2. Before opening the community, set up and test a separate confidential
   project contact for [conduct reports](../../../CODE_OF_CONDUCT.md)
   and general feedback. State when this route is unavailable. Explain
   how to report possible abuse by the maintainer directly to GitHub.
   Security reports remain separate under 119.
3. After open discussion the maintainer decides on
   [contributions](../../../CONTRIBUTING.md) and project direction.
   Explain major decisions in English and German. No votes, deadlines
   or additional approval roles.

This allows teams to contribute even a single question while keeping
support feasible for volunteers.

## 125. Automated checks for the source distribution
2026-12-29

Extends 117 and 119. Automated checks grant no release approval.

1. The private archive keeps the GitHub workflow as an inactive template.
   Only the separate source tree contains it at the active path. Jobs
   require public visibility. We must check the selected tree locally
   before first publication.
2. For pull requests targeting `main` and changes on `main`, check the
   build, tests and documentation on macOS with Apple Silicon using one
   Node version. Before release, check the candidate with both tested
   Node versions and run desktop acceptance in both languages, including
   PDF contents.
3. Check the dependencies intended for distribution before publication,
   then weekly and before subsequent releases. The registry receives
   package names and versions. High and critical findings and failed
   queries fail the run. Keep lower severities visible and follow them
   up. Decision 117 still governs risk acceptance.

The [checks guide](qualitaet.md) describes the evidence and its limits.

## 126. Presenting the first source alpha
2026-12-29

Extends 119, 124 and 125. Applying these choices on GitHub requires
separate authorisation.

1. The English About text introduces ainalyxr as an open learning project.
   The local app lets people try checking a promise against the code.
2. The English preview “Understand what the AI built.” shows the reviewed
   icon and three layers for facts, AI statements and the reviewer’s own
   verdict. A German version is also available.
3. We plan to mark the first source alpha as a pre-release and tag the
   separately reviewed and approved commit in the new repository
   `v0.1.0-alpha.1`. The release notes will be available in English and
   German. We will provide source only, without packaged apps.

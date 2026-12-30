# ainalyxr user guide

[English](user-guide.md) | [Deutsch](../de/handbuch.md)

This guide describes ainalyxr as it is built: what each step does, what goes to a model and when, what ainalyxr reads itself, and what is left to you. It is written for developers who review software that an AI agent wrote. Where a rule might surprise you, the guide says why it is there. The reasons behind the design in general are collected in [the engineering decisions](engineering/decisions.md).

Expect effort. A real review costs tokens and above all your time, an audit as a whole even more, especially when the code is to go into a corporate network. ainalyxr makes that effort plannable and evidenced; the AI does not take it off your hands. Why is set out at length under [Review stays work](../../README.md#review-stays-work).

## Contents

- [Kranich](#kranich)
- [What ainalyxr is and is not](#what-ainalyxr-is-and-is-not)
- [Three kinds of statement](#three-kinds-of-statement)
- [Concepts](#concepts)
- [Installing and starting](#installing-and-starting)
- [Connecting models and agents](#connecting-models-and-agents)
- [The window at a glance](#the-window-at-a-glance)
- [Opening a project](#opening-a-project)
- [The course of a review](#the-course-of-a-review)
- [Getting started and questions](#getting-started-and-questions)
- [Use and risks](#use-and-risks)
- [Review scope](#review-scope)
- [Project overview](#project-overview)
- [Review plan](#review-plan)
- [The fixed catalogue](#the-fixed-catalogue)
- [Checks](#checks)
- [Splitting and accepting the guidance](#splitting-and-accepting-the-guidance)
- [Decision](#decision)
- [The viewer](#the-viewer)
- [Notes](#notes)
- [Analyses, messages and cancelling](#analyses-messages-and-cancelling)
- [What is sent to a model](#what-is-sent-to-a-model)
- [Estimates, model limits and consumption](#estimates-model-limits-and-consumption)
- [Report as PDF](#report-as-pdf)
- [Earlier reviews on Linux](#earlier-reviews-on-linux)
- [Recently opened projects, export and delete](#recently-opened-projects-export-and-delete)
- [Languages and colour schemes](#languages-and-colour-schemes)
- [The data folder](#the-data-folder)
- [Target environment catalogue](#target-environment-catalogue)
- [Limits: what is not examined](#limits-what-is-not-examined)
- [Troubleshooting](#troubleshooting)
- [Glossary](#glossary)

## Kranich

Open **Practice · Kranich** at the top of the app. Choose German or English for the attempt. Each edition has its own binding texts. This fictional case stays local. You need neither a project folder nor a model account. An open project remains in the background. Existing jobs continue.

1. **Investigate the customer’s question.** A customer asks about their delivery instructions. Read the initial enquiry and open the **Report on the first two tests**. Choose the test source under **Documents** and the report under **Compare documents**. What did the tests measure? What observation would disprove your initial assumption? Use **Enquiries** to request individual statements, reports and prepared AI claims.
2. **Prepare the review plan.** Under **Scope and requirements**, select excerpts and Markdown files in the root. Check whether they cover the assignment. Give a reason for accepting proposed checks or write your own questions with line references. Prepared claims can be unavailable for different criteria. Under **Review plan** you can see the effects of each answer before choosing. Leave unresolved items open.
3. **Review.** Under **Test evidence**, link each result to the excerpts tested. Describe the scope and limits of the test on that release. In **Review**, keep questions and findings separate from your judgement. Choose the affected path for each finding. A confirmed fix requires a matching path and the relevant excerpts for the retest. You can also link all excerpts if you examined the whole scope. Select evidence, justify your assessment and confirm combined coverage only after checking it. Record separate replies to customer service and the engineering lead.
4. **Read the worksheet.** Even an unsupported assessment remains visible. The worksheet distinguishes evidence at submission from later changes. Review new evidence and submit another assessment when the basis changes. The app checks formal links and known contradictions. It does not grade your prose. This partial review covers deletion, the display and the claim about tests. There is no overall approval.
5. **Check the update.** Save a named checkpoint under **Checkpoints**. Choose it as a baseline for the follow-up. Compare the changes with your earlier observations. Revisit your scope and review plan answers. Link findings explicitly. Save a checkpoint for the update and end the review with a reason.
6. **Reply to customer service and engineering.** Choose a checkpoint from your review of the update as a baseline for the third release. What can you promise each audience? Record the two replies under **Review**.
7. **Optional cross-check with a separate set of documents.** After ending the third review with a reason, you can start a separate attempt. You review the same version using different evidence. Use only this new set of documents. Start with the test evidence and compare the version of each result with the version in the assignment. You can skip selecting requirements and preparing a plan here.

**References in the original** lists the documents and results available at the selected checkpoint. For example, “L1” takes you to the source excerpt “Delete data · initial version”. The number after the dot in “L1.02” means the second numbered line of that excerpt. Select the reference to open the source. **Return to document** takes you back to the previous document.

**Help** offers a prompt, a method and a location independently. Open the worked answer separately. You can also open it and available location hints later at a previous checkpoint. The marker belongs to that release in your attempt. The earlier checkpoint stays unchanged. The comparison distinguishes your documents from additional sources in the worked review. There is no score.

**Attempts** lets you resume or delete an attempt. Submitted entries, requested material, checkpoints and markers for opened location hints and worked answers stay in the local attempt. Free drafts stay in the window. The app asks before discarding them. Use fictional information. Practice has no PDF or project ZIP.

## What ainalyxr is and is not

ainalyxr is a review app for software that an AI agent produced from a requirement, steered by guidance files such as `AGENTS.md`, `CLAUDE.md` or `SPEC.md`. It helps you answer one question in a reproducible way: does the result meet the standard, up to the question whether it may go into the environment it was built for?

It does this along a fixed course. The project is looked at from the outside in, from the whole product down to the single line. The questions to a model and the form of its answers are fixed at every stage, so two reviews of the same project can be compared.

ainalyxr is:

- **A viewer, not an editor.** You see files with line numbers, can search in them and jump to every cited place. There is no saving, no completion, no refactoring, no build and no debugger. ainalyxr never writes into the reviewed directory.
- **Local and for one person.** It runs on your machine, either as a desktop app or as a local service on `127.0.0.1` that you open in a browser. There is no sign-in, no team server, and roles or four eyes are not built.
- **A reader without AI first.** Much of what ainalyxr shows it reads itself, with fixed name lists and without any model.
- **A client of the model tools already on your machine.** It calls the Claude Code client, the Codex CLI or a model served by LM Studio. It holds no API keys or tokens of its own.

ainalyxr is not:

- **A verdict machine.** It never sets a verdict on a check point and never decides whether the code may go. It shows whether the release rule holds; the decision is yours.
- **A runtime.** It does not execute any code of the reviewed project, not even its tests, and starts nothing of it. There is no sandbox. Where a check point can only be evidenced by a test, the evidence has to come from outside, or the point stays open or is accepted as a residual risk.
- **A source of truth about the code.** A model's answer is a claim. ainalyxr checks whether the quotes a model cites stand where it says, but a quote that stands there proves the quote, not the conclusion.

## Three kinds of statement

Everything ainalyxr shows is one of three kinds, and the app keeps them visibly apart, with their own labels and colours, on screen and in the report.

| Kind | Who says it | Label in the app | What it is worth |
| --- | --- | --- | --- |
| Fact | ainalyxr, read from the files without AI | Fact | Evidences the line, not the behaviour. Bound to the file's content. "Nothing found" never means "not there". |
| AI statement | A model, in a fixed answer form | AI statement | A claim. Its cited places are checked against the code; its conclusion is not. |
| Verdict, decision, statement | You | Your decision, Your verdict, Your statement | The only thing that counts for the release rule. |

Further kinds stand beside them:

- **Guidance** is what the project's guidance files say. ainalyxr shows it as text and marks it as guidance.
- **Target environment** is what a built-in situation or your own catalogue says. It is your statement and is not checked.
- **Notes** are your own free text. A note is neither a finding nor a verdict and never goes to a model.

Why this matters: an AI agent produces plausible code, and a second model produces plausible descriptions of it. If facts, claims and decisions were mixed, a confident model answer would look like evidence. Keeping them apart lets you see at every point what rests on what.

## Concepts

**Project.** A directory you open for review. ainalyxr stores what it learns about the project in its own data folder, never in the project. A project is identified by its path.

**Fact.** Something ainalyxr read itself without AI: files, sizes, line counts, imports between files, package names from project files, and places with an outward effect found by fixed name lists (network access, listening entries, writing data, starting programs, concurrency, names that point to a secret). The name lists are written for Python, JavaScript, TypeScript and Java; in other languages they find nothing.

**AI statement.** What a model said in answer to one of ainalyxr's fixed prompts. Each answer has a fixed form. An answer that is empty, cut off, not in the form or incomplete is discarded whole; ainalyxr never repairs or fills it in.

**Cited place.** A file, a line or range and a quote that a model gives as the basis of a statement. ainalyxr checks each cited place against the file: the quote stands there, stands a few lines off, stands elsewhere in the file, stands nowhere in the file, or the file has no such lines. Where it does not stand there, ainalyxr says which line the AI names and at which line the quote stands word for word, also across line breaks; nothing is moved or mended.

**Scope.** The files that may go to a model and from which facts are read. You set the scope by folders and extensions; the triage can propose it. Binary files never go along.

**Part.** A piece of the project that fits into one call. Large projects are described part by part, and the descriptions of the parts are then summarised into the overview of the whole project. Files in scope that no planned part takes go to a part called "Remaining files".

**Guidance file.** A Markdown file in the root directory of the project that steers the build. Which ones they are, you decide at GD0 (see [Which files steer the build](#which-files-steer-the-build)). Once every Markdown file in the root folder is decided, exactly the kept ones go along as guidance, whatever their names and whatever the scope ticks. Files taken out do not go along, not as code either, and every prompt names them with your reason. Until then the files named `README.md`, `AGENTS.md`, `CLAUDE.md`, `SPEC.md` and `STATUS.md` count as guidance, and every prompt says that the guidance is not yet classified. Package files such as `pyproject.toml` or `package.json` are no guidance; ainalyxr reads the third-party packages they name separately. A Markdown file in a subfolder is an ordinary file.

**Fixed catalogue.** 41 check points that follow the usual analysis of unknown code (context, architecture at three levels, layers, data storage, data flows, resilience, security, supply chain, tests, unrequested behaviour and documentation), plus GD0 for the guidance as a whole. See [The fixed catalogue](#the-fixed-catalogue).

**Target environment.** Where the software is to run: "not known yet", one of the situations built into ainalyxr, or a catalogue of your own. A target environment can make points mandatory and add points of its own; it never switches a point off.

**Threat assumption.** "AI errors only" (the AI may have been wrong; nobody hid anything on purpose) or "hostile source" (something may be hidden in the code on purpose).

**Review plan.** Thirteen questions (S1 to S13) and three further conditions. They decide which check points apply to the project and which of them are mandatory.

**Mandatory point.** A check point that must be met, not applicable with a reason, or have its residual risk accepted before the release rule holds. Other points inform.

**Release rule.** “Allow use” requires a current verdict for every mandatory point. Each must be met, marked not applicable with a reason or have its residual risk accepted with a reason. Decisive questions about the frame and classification require clarification and renewed confirmation of the affected settings. You decide.

**Stale.** The basis of a result has changed or can no longer be established. ainalyxr binds every result, verdict and decision to the content (SHA-256) of the files it rests on. When a file changes, what rests on it is marked stale. Nothing is reset, nothing is carried over silently, and a stale verdict does not count for the release rule until you set it again.

**Estimate and consumption.** Before every call ainalyxr shows the estimated tokens in and out. After the call it records what the client reported. Effort is always stated in tokens and calls, never in money.

## Installing and starting

ainalyxr comes in two forms that share the same service logic and the same data folder: a desktop app and a local web host. Building from source is described in [Build from source](build-from-source.md).

### Desktop app

The desktop app is an Electron shell. Its window talks to the service inside the app without a network port. `pnpm desktop` starts it from a source checkout. On macOS, `pnpm run package` builds and verifies a locally signed `ainalyxr.app`. Installers and signatures for other machines are not part of the build yet.

The desktop app has a menu:

- **File**: "Recently opened …" (Cmd/Ctrl+Shift+O) and "Settings …" (Cmd/Ctrl+,; on macOS in the app menu).
- **Edit**: cut, copy, paste, select all.
- **View**: the side windows (Files, Scope, Outline, About the file, Project overview, Consequences, Analyses, Messages, Contradictions), zoom and full screen.
- **Window**: minimise, close.
- **Help**: "Handbook"; on Windows and Linux also "About ainalyxr", which on macOS stands in the app menu.

An app started from the Dock does not get the search path of your terminal. So that the agent clients can be found, the desktop app asks your login shell for its `PATH` once and takes over only that variable.

If you quit while analyses are running, the app asks whether to keep running or quit. Calls that are stopped this way are lost; what they consumed until then stays consumed.

In the desktop app, "Folder …" beside the path field on the start page opens a folder dialog.

### Web host

`pnpm start` serves the app at `http://127.0.0.1:4310`. The service listens on `127.0.0.1` only and is reachable from this machine only. Every API call needs a session cookie handed out with the page, and requests must name this service as host and origin, so another web page in the same browser cannot drive it. If you see "No session. Please reload the page.", reload.

In the browser there is no folder dialog: type or paste the path of the project into the field on the start page and press "Open" or Enter. Settings are behind the gear at the top right, "About ainalyxr" behind the info sign beside it.

### Environment variables

The service reads a few environment variables. You need none of them for normal use.

| Variable | Default | Effect |
| --- | --- | --- |
| `AINALYXR_DATA` | `~/.ainalyxr` | Moves the data folder. |
| `AINALYXR_PORT` | `4310` | Port of the web host. |
| `AINALYXR_CLIENT` | `claude` | Command of the Claude client. |
| `AINALYXR_CLIENT_ARGS` | none | JSON array of arguments placed before the client's own, for a client that has to be started through a wrapper. |
| `AINALYXR_MODEL` | `claude-opus-5-5` | Default Claude model of the service. |
| `AINALYXR_CODEX` | first `codex` found | Command of the Codex CLI. |
| `AINALYXR_CODEX_ARGS` | none | JSON array of arguments placed before Codex's own. |
| `AINALYXR_LMSTUDIO` | `http://127.0.0.1:1234` | Address of the LM Studio server. Must be an address on this machine. |

## Connecting models and agents

ainalyxr has three providers: **Claude** (through the Claude Code client), **Codex** (through the Codex CLI) and **LM Studio** (a local server). It does not store keys or tokens; each client keeps its own sign-in.

Open the view "AI and agents" by clicking the AI label or the quota label in the status bar at the bottom. It has a framed section per provider with:

- the installation ainalyxr calls, its version, its sign-in according to the client, its state in ainalyxr and its location;
- further installations of the same program that ainalyxr does not call;
- for Claude and Codex, the remaining quota as far as it is known.

Below that, "Further agents, not connected" lists other agent programs found as files (for example Ollama, Gemini CLI, Cursor Agent, OpenCode, Copilot CLI). ainalyxr never starts them and can call nothing through them.

"Search again" asks the connected agents anew for version, sign-in and models, without calling a model. What does not lie in a known place or on the search path is missing from the list.

### Which installation is called

In a terminal, `claude` or `codex` may mean another installation than the one ainalyxr calls; which one depends on the search order (`PATH`) there. When the view shows further installations, sign in with the command and the full path that the view gives, not with the bare command name.

**On Windows**, ainalyxr looks for an EXE file for Claude and Codex
at startup. It lists launchers such as `codex.cmd` as not connected
and never starts a shell to run them. For a known JavaScript installation,
you can set `AINALYXR_CLIENT` or `AINALYXR_CODEX` to the full path of
`node.exe`. Set `AINALYXR_CLIENT_ARGS` or `AINALYXR_CODEX_ARGS` to a
JSON array containing the path to the matching entry script, for example
`["C:/Programs/My Client/cli.js"]`. Verify that both files belong to
your installation. Restart the app after changes.

The app's Windows sign-in commands are for PowerShell. The examples below
use macOS syntax. On Windows, ainalyxr omits the sign-in command when
additional arguments go beyond a single script path.

### Claude

ainalyxr calls the client configured as `AINALYXR_CLIENT` (default `claude`). Each call runs:

- without tools and without MCP servers, so the model cannot act;
- in an empty temporary folder;
- without reading settings sources, so a global `CLAUDE.md` of yours does not go along unannounced;
- without persisting the session, so the source text in the prompt does not end up in the client's session files.

If the client reports that it is not signed in, the view shows the command to run in a terminal, of the form `"<full path>" auth login`.

### Codex

Codex is an agent: by default it offers its model a shell, file edits and further agents. ainalyxr takes three measures:

- It runs Codex with a home of its own, in the folder `codex` in ainalyxr's data folder. Your own Codex configuration, global `AGENTS.md`, plugins and MCP servers do not come along. This also means **Codex needs a sign-in of its own for ainalyxr.** The view shows the command, of the form `CODEX_HOME="<data folder>/codex" "<full path to codex>" login`.
- It switches the tools off in Codex's model catalogue and its features.
- Before every call it checks, without sign-in and without any project text, which tools this version of Codex offers. If one is left that can act, nothing is sent. The check takes about a second.

After a call, any event other than text and reasoning discards the answer.

### LM Studio

ainalyxr talks to the LM Studio server at `AINALYXR_LMSTUDIO` (default `http://127.0.0.1:1234`); the address must be on this machine. Start the server in LM Studio, then "Search again". A server that asks for a token is not supported.

If a model is not loaded with enough context, ainalyxr loads it for the call and releases it afterwards. That can take a lot of memory and a long time. LM Studio can keep requests in logs of its own, and whether a model runs on another machine through LM Link, ainalyxr cannot tell. The question before each call says so.

An LM Studio answer is discarded when LM Studio reports no consumption, read less input than was sent, filled the model's context, or the model tried to use a tool.

### Choosing provider, model and effort

Under "Default for this project" you choose provider, model and effort for the project's calls. In every question before a call you can change them for that one call. ainalyxr never switches on its own: if a chosen model is not available, the call is refused, not redirected.

Effort is passed to the client. "Client default" (Claude, Codex) and "LM Studio default" leave it to the client.

### Quota

- **Claude** names the remaining quota only with a call, from the start of its answer. Without a call it cannot be queried. With an API key it reports nothing.
- **Codex** is asked through its app server on "Search again" and after every Codex call, without a model call and without project content.

The quota is the client's statement at that time; when that was stands in the title of the quota label when you hover over it. Other use of the same account since then is missing, and how much of it a call will need cannot be worked out from tokens. The quota label in the status bar is highlighted, and the question before a call says why, when the last call was refused because the quota had been reached, when the client last warned that the quota is running low or reported usage beyond it, or when a window has little left.

### Time limits

A call through the Claude client or Codex ends after 45 minutes, a call to LM Studio after 3 hours. Nothing of an ended call is stored.

## The window at a glance

From top to bottom:

- **Top bar.** Hover over the project folder for its full path. The bar shows the intended use and threat assumption. Controls on the right include prompts, the handbook and the report. The second row shows whether files were read, followed by six steps. A tick marks a completed step. Select a step to open it.
- **Frame line.** "Reviewed for" and "Threat assumption", with "change" or "set".
- **Next step bar.** Names the step you are in, says in one or two sentences how the review goes on, and offers the next action. It never judges. Where a call is running, it says so and tells you that it will say how to go on afterwards.
- **Tabs.** Status, Use and risks, Review scope, Project overview, Review plan, Target environment, Checks, Decision and one tab for each open file.
- **Side windows.** On the left: Files, Scope, Outline. On the right: About the file, Project overview, and what follows from the classification. At the bottom: Analyses, Messages, Contradictions. Each is opened and closed from the narrow strips at the edges or from the View menu.
- **Opening files by keyboard.** Tab takes you to the file list. Use ↑ and ↓ to move between entries and Home and End to reach the first and last. Enter opens a file or expands and collapses a folder. Tab leaves the list.
- **Status bar.** The state of the project (Git commit and working copy), the AI label, the quota, the project's consumption, and with a project open the classification, the review, the number of contradictions, notes, messages and running analyses. Each is a button that opens its view.

**Finding a reference.** Search the handbook for “deletion” or the reference “DS3” from a report. Both lead to the same task. Technical terms such as “Micro architecture” also lead to relevant topics. Open “Reference” on a question or check to see its identifier. Hover over or focus underlined terms in conditions for an explanation.

## Opening a project

The start page shows the logo, a path field and "Recently opened" below. Type the directory into the path field (or choose it with "Folder …" in the desktop app) and press "Open". With a project open there is no path field and no "Open" at the top: close it and choose the next one on the start page, or take "Recently opened …" from the File menu in the desktop app. The start page says: "ainalyxr reads the project without running or changing anything. Nothing goes to a model until you allow it."

While a directory is being read, the view of the project open before is closed. Its running analyses go on and appear under "Analyses" afterwards. If opening fails or you cancel it, the previous project stays open and its view comes back.

If an existing `project.json` is damaged, unreadable or belongs to another project, ainalyxr stops opening and explains why. The file remains intact. A new project can open without this file.

In separate windows you can change the scope, threat, environment and model independently. If the same field changed in the meantime, reopen the project and check its current value.

### Where you stand

After opening, the page "Where you stand" (tab "Status") is in front first. Only when the frame is not set yet does the frame come first. The page says what ainalyxr has stored about the project and what is still lacking as a whole; the bar above still names the next step. From top to bottom:

- **Comparison with the last saved file list.** The date identifies the baseline. You see changed, new and no longer readable or present files, up to eight names in each group and a count of the rest. Click an available file to open it. Without a readable baseline, changes are unknown. A warning appears if saving fails. The next comparison uses the last successfully saved list.
- **Review states and finding history.** Save a state or look up earlier findings.
- **The steps.** Each step with what the line of steps says about it, and "view".
- **Stale.** What rests on changed files: the overview, a classification open again, verdicts, an accepted split of the guidance, your decision. The file state and the standard at the time of review determine whether a result is stale.
- **The release rule still lacks.** Once the classification is laid down: the open mandatory points in the bar's order, each with what it lacks, such as "no verdict yet" or at GD0 "2 statements need clarifying; then the split can be accepted"; then points that stop the rule as judged; then your decision once the rule holds. Before that the bar leads step by step.
- **On offer, not a duty.** Open informing points and files worth a closer look. They do not count towards completeness.

Every line has a button to the page where you act. The page starts no call, judges nothing and decides nothing. To be able to compare, ainalyxr keeps the hashes of all files read in `besuch.json` in its folder of the project at every opening.

### Review states and finding history

Open **Status**, enter a name of up to 120 characters and choose **Save review state**.
You can do this as soon as the project opens. Each “Allow use” or “Decline use” decision
also records a state. The date and short ID distinguish states with the same name.
The comparison with the last opening continues as before.

A state contains file hashes, the review standard and results so far. The list shows
reading issues, a missing overview, open classification, outstanding verdicts and calls
still in progress. Later answers and changes count only in later states. Pending checks
list the points and the group where applicable.
The call flags late answers. They remain in history and leave the active review unchanged.
If files or the review have changed since opening, reopen the project and check the
new basis before saving.

**History to here** shows findings up to that state. **Full finding history** includes
later changes. Withdrawn comment hints and replaced open findings remain readable with
the claim, origin and cited places. A finding disappearing does not prove a fix.

**When upgrading from an older version** you can export a ZIP backup before the first
change. The next time you save the review or a state, storage switches to a new format.
Older versions cannot read it. Existing results from earlier reviews are preserved.
The ZIP also contains earlier claims and quotes. The app keeps no extra source copies.
For “Outside evidence” the history records only the check point, whether evidence was
present and its version. For [test evidence](#test-evidence) it also records outcomes,
assessments, coverage and gaps.

### Follow-up review

Under **Status → Follow-up review**, choose a fixed reference state and select
**Start follow-up review**. Work continues with your current results and valid point
verdicts. The previous decision stays with its state. You can compare other states or
close the project. Reopening it resumes the same cycle.

**AI checks in this cycle** lists the groups checked again, earlier answers that remain
valid and gaps for each point. Open the point to select a check or give a verdict.
Starting a cycle makes no model call.

- **Associate.** Compare both claims, their quotes and file versions. Associate the
  observation, keep it separate or decide later. Give a reason when withdrawing an
  association. A new hit after a fix warns of possible recurrence. Confirmation requires
  both the association and your own “holds” on the new observation.
- **Not found again.** Resolve pending associations first. Under **Record a manual check**,
  describe the area examined and the limits. The earlier “holds” still applies.
- **Confirm fix.** For a finding you judged to hold, explain what you checked. Give a
  current file and line, document removal and checks on the remaining callers, or use
  the current version of external evidence at the point. You can also choose one current,
  sufficient test result for the same point. Explain how it supports the specific fix.
  Confirmation covers associated
  observations judged to hold. Other findings keep their effect. Give a fresh individual
  point verdict for “met”. Revisit the confirmation when its basis changes.

**Allow use** or **Decline use** closes the cycle and saves a state. **End without a decision**
records your reason instead. **Follow-up history** shows the steps and outstanding work.

**Follow-up review result** shows the active cycle. If none is active, you see
the result at the last closing, even after further work. You can select an earlier
cycle for the overview, check sheet and PDF. This leaves the fixed reference and
active review unchanged. The current working state appears separately. For older
cycles without a detailed assessment ainalyxr identifies missing information.

- **Results by finding** lists B numbers, places, judgements, reasons and evidence.
  Two associated observations count as one finding. Pending associations have
  their own count. Resolve them before counting a finding as new or continuing.
- **AI checks in this cycle** lists points and groups checked again, earlier
  answers that still apply, gaps and interrupted checks. The PDF includes the results
  and all gaps in coverage. See **Follow-up history** and the ZIP for the complete
  action log.

### Compare review states

Once you have saved a state, go to **Status → Compare review states** and select a
reference and a target. The target is the loaded working state or another saved state.
**Compare** leaves verdicts untouched and starts no AI call. Use ⇄ to reverse two
saved states. The working state uses files as of the displayed reading time. Reopen
the project to include later file changes.

- **Impact on check points** shows changed bases and verdicts, newly mandatory points,
  outstanding groups and reasons for stale verdicts. A verdict already stale at the
  reference stays stale with identical files. While classification is open, the full
  mandatory plan and validity remain uncertain. From the working state you can open a
  point directly.
- **Files and selection** separates file content, selection and role. Matching contents
  at other paths suggest possible moves. A gap means the comparison cannot establish
  what happened to that file.
- **Changes to the standard** lists affected guidance, documentation, classification,
  target catalogue and mandatory points. **Imports and outward effects** shows detected
  changes and reading limits. Older states may lack this information.
- **Findings** shows the two active lists at the endpoints. New observations stay
  separate. **Full finding history** shows what happened in between.

Select a file path for a read-only view of both sides. For saved states ainalyxr first
looks in the local Git commit recorded at capture. For either saved side, choose another
folder with the same relative file or enter its absolute path and select **Check texts**.
That folder supplies text only. Old uncommitted content can be missing permanently.
If the hash differs or content is missing or unreadable, the file information and reason
remain visible. Even a change of line endings can produce a different hash.

### What is read

- **With Git:** the files Git tracks. Untracked files are listed as gaps and not read. What Git explicitly ignores is not read and not listed. ainalyxr reads Git only through its own read-only access and follows no links.
- **Without Git:** every file, except in folders named `node_modules`, `.git`, `dist`, `build`, `target`, `.venv`, `venv` and `__pycache__`, which are listed as gaps.
- **Never read:** links (their target could lie anywhere on the machine), submodules, files outside the project through a link, anything that is not a regular file.
- **Text:** files are read as UTF-8. Source and guidance files that are not UTF-8 are read as Latin-1 and marked so; characters above 127 may then show wrong. Files above 2,000,000 bytes, or with a zero byte, are not read as text; a source or guidance file of that kind is listed as a gap. Other files that are not text count as binary files, which are never shown and never sent.
- **Guidance files** go along up to 60,000 bytes; a longer one is cut at a line and marked "guidance file, goes along only cut".

Everything not read completely stands in the Scope window under "Not read", with a reason per entry.

### First scope

On first opening, the scope takes source files by extension (for example `.py`, `.ts`, `.java`, `.go`, `.rs`, `.c`, `.cs`, `.sql`, `.sh`) and excludes top-level folders such as `node_modules`, `.git`, `dist`, `build`, `out`, `target`, `.venv`, `venv`, `__pycache__`, `.idea`, `.vscode` and `vendor`. Other extensions you tick yourself. The start line says how many files were read and how many are in scope.

### Analysis tools in the directory

ainalyxr recognises two analysis tools without AI, by fixed marks: Ghidra (installed, or a Ghidra project) and REA (installed, or its source). When a tool is first seen, its folder is excluded from scope, and the Scope window names it under "Analysis tools" with its place and the mark it was recognised by. With the tick you take it back in. A later triage plan never brings it back; only you do.

Why: a tool lying in the directory is not the product under review, and sending it would cost tokens and blur the overview. "No analysis tool recognised" does not mean there is none: the search looks only for these two by fixed marks. Results of an analysis, decompiled code and rebuilt software are not recognised; exclude them with the folders.

### Probably foreign projects

When a folder below the root holds its own licence file (`LICENSE`, `LICENCE`, `COPYING`) beside its own package file, or there is a folder `node_modules`, the Scope window names the folder under "Probably foreign projects", with place, mark and how many of its files are in scope. "exclude" takes it out of the scope with one click. ainalyxr never excludes it by itself: a package of your own project carries the same marks. What lies in a recognised analysis tool is not named here again.

## The course of a review

“Files read” describes what the app has read. Check the scope and any gaps before starting the six steps.

1. **Use and risks.** You set the target environment and the threat assumption. No question goes to a model before both are set.
2. **Review scope.** Select the files. To ask AI for help, choose “Request a proposed split …”. Check which guidance and build files will be included.
3. **Project overview.** A model answers eight fixed questions about the whole project, part by part if it is large.
4. **Review plan.** Thirteen questions and three conditions, pre-set by ainalyxr, confirmed by you. They decide which check points apply and which are mandatory.
5. **Checks.** You judge every point, asking a model where it helps. Findings carry checked cited places.
6. **Decision.** Review the conditions first. You can allow use, decline use or leave the decision open.

Beside the steps, and at any time, you can look at files in the viewer, have a single file commented by a model, and write notes.

## Getting started and questions

You can start or skip the interview on your first project. Open **Getting
started and questions** at any time. Describe use, data, possible harm and
responsibility locally. No AI runs here. Drafts stay in the window. With
**Record statement**, give the source and distinguish knowledge from assumptions.
Review each entry separately. **Confirm and save** adds it to the project,
including its history in the project ZIP. Confirm use, risks and the review plan
separately.

**Example.** You are unsure whether the application stores orders permanently.
Add a question for “Persistent storage” (S5). Give the occasion, expertise needed and expected evidence.
If decisive, it keeps confirmation open. An existing plan stays readable
even if the deletion check (DS3) is missing. Once you have an answer, document your reasoning and
reconfirm the stored value. If the answer changes, update the classification
first and confirm the new value in the dialog. Only then can you decide “Allow use”.

A question can be decisive for one point and informative for another. Handle
each link separately. Partial answers leave it open. When resolving a question
or downgrading it with reasons, select files, the entire scope or an external
answer with its source. Link any statements used. Record changes to external
information yourself. A new version reopens all links. A stale “met” verdict
and a closing decision based on it each require a new judgement. Only approved
short wording of open questions appears on the check sheet and in the PDF.
You can withdraw approval.

**Restrict sharing** holds matching model requests across the project once
saved. Select all recipients or one provider and the material concerned.
Uncertain connections to the same provider and possible excerpts in earlier
statements count. Drafts do not block dispatch. Material already handed over
cannot be recalled. Give reasons when lifting a restriction and confirm the
desired request again.

## Use and risks

The frame says what the review is for. The same software deserves a different review on a stand-alone computer without a network than as a service in a network. Neither answer is in the code, so ainalyxr proposes none; it only shows what it has read about it.

The “Use and risks” tab asks two questions. Until both are answered, the next step bar says what is missing and no question goes to an AI. Both answers can be changed later.

### Question 1: the target environment

"Where is the software to run?" The answers are:

- **Not known yet.** An answer of its own, not the absence of one. Only the guidance and the fixed catalogue apply. The result of the review then says nothing about whether the software may go into a particular environment.
- **A situation built into ainalyxr.**
- **Own target environment**, from a catalogue file.

Beside each answer ainalyxr shows what it has read in the code in scope without AI: places that accept connections, places with network access, places that write data, places that start a program. Where something read stands against a choice, it stands there in red. If nothing stands in red, ainalyxr has read nothing that speaks against it. That does not mean it fits.

#### Built-in situations

Six situations are built in. They are catalogues like one of your own, with points of their own (SN1 to SN5) and points of the fixed catalogue they make mandatory. Which points they make mandatory stands below; the app names the version ("Version 3"). That the software is to run in a situation is your statement; ainalyxr does not check it.

| Situation | In short | Makes mandatory | Own points |
| --- | --- | --- | --- |
| Single workstation without network | One machine, one user, no connection to others. | none | SN1, SN2 |
| Single workstation with internet access | One machine, one user; the program may go onto the internet, nobody connects to it. | RE1 | SN2, SN5 |
| Tablet or smartphone | An app on a mobile device of one user; it may go onto the network, nobody connects to it. | RE1, DS2, DF2 | SN2, SN5 |
| Workstation in the intranet | Runs at the user's place and uses services in the own network. | RE1 | SN2, SN3 |
| Service in the intranet | Runs on a server and is used from the own network. | RE4, RE1 | SN3 |
| Service reachable from the internet | Runs on a server and can be reached by anyone. | RE4, RE1, SE2, DF1, SC2 | SN4, SN5 |

The own points of the situations, all mandatory where they occur:

| Point | Text | Rule compared without AI |
| --- | --- | --- |
| SN1 | Does not go onto the network | network access is forbidden |
| SN2 | Takes no connections | a listening entry is forbidden |
| SN3 | Connections only to services in the own network | show places with network access |
| SN4 | Sign-in at every entry | show listening entries |
| SN5 | Nothing goes over the network unencrypted | show places with network access |

A point of the fixed catalogue that a situation makes mandatory only becomes mandatory if the classification makes it apply at all.

#### Own target environment

You describe the environment the software is to go into in a catalogue file: mandatory points with reasons, points of their own (EN1, EN2 …) with rules ainalyxr compares, and, in form 2 of the file, a picture of the environment. The format is described in [Target environment catalogue](target-environment-catalogue.md).

- Catalogue files lie in the folder `kataloge` in ainalyxr's data folder (normally `~/.ainalyxr/kataloge/`), never in the reviewed project. The Frame names the folder.
- ainalyxr reads the folder anew each time it is shown. There is no import through the interface.
- A file that is not readable is not offered; the Frame names it with the reason. A malformed file is refused whole, never repaired, because a silently dropped rule would look like one that was complied with.
- At most 50 files of the folder are read.

**Create a new target environment** asks for a name, who is responsible and a one-sentence description, creates a catalogue file in form 2 with an empty picture of the environment, and chooses it for this project. A file of the same name is never replaced. You then describe zones, nodes, services and routes in the picture. Points and rules of a catalogue stand only in the file for now; the app has no input for them yet.

#### The picture of the environment

The page "Target environment" shows the points of the chosen environment, the picture (if the catalogue has one) and the comparison with what was read. The picture has two modes:

- **Describe.** Zones from outside to inside (for example Internet, DMZ, intranet), nodes in each zone with name, kind, optional "Third-party" mark and names in the network, services on a node with name, protocol and port, and routes from a node to a service on another node. ainalyxr does the layout. "Save" writes the picture and the version into the file it was opened from, but only if the file still has the content it was opened with; otherwise nothing is saved. `name`, responsible, description, mandatory points and own points stay as they are. Saving rewrites the file in a uniform layout; manual indentation and key order are lost.
- **See and set the project.** Click the node the project is to run on, or the service it provides there. That is your statement. ainalyxr proposes no position: where the project runs is not in the code.

A picture holds at most 12 zones, 200 nodes, 30 services per node and 1000 routes.

The kind of a node is free text and changes nothing in the comparison. Only the names in the network of a node, and the protocol and port of a service, are compared. A service with a protocol for which ainalyxr knows no library name never matches anything read; the app says so while you describe it.

With a position set, the page compares what the project does outwards with the routes, without AI:

| State | Meaning |
| --- | --- |
| matches a route | the address in the code belongs to a node, and a direct route leads to a service with this protocol on it |
| matches by protocol | a direct route leads to a service with this protocol; the target is not read |
| only through an intermediate node | no direct route, but one through further nodes |
| no route | not drawn in the picture |
| own computer | `localhost` and the like |
| not compared | no protocol is known for the access, or the project is set on no node |

"No route" means **not drawn**, never **blocked**: the picture says nothing about whether a connection fails in the real environment. ainalyxr reads the target only where an address with a scheme stands literally in the same line; an address from configuration, a variable or the environment is not read. What comes in is compared only by whether the project is set as a service, not by port and protocol. Statements of the overview about the network stand beside a line when they name the same file; ainalyxr does not map words onto nodes.

The picture is your statement. ainalyxr does not check whether the environment is so, and the picture makes nothing mandatory and switches nothing off. A point of the catalogue can refer to it with the rule `wege`.

### Question 2: the threat assumption

"What does the review assume?"

- **AI errors only.** The AI may have been wrong. Nobody has hidden anything on purpose.
- **Hostile source.** Something may be hidden in the code on purpose. NA3, SE4 and SC2 become mandatory.

Under no assumption is anything from the project executed; ainalyxr only reads and analyses. With "hostile source", the check points page reminds you that an AI can miss what is deliberately hidden. With "AI errors only", the check sheet says that it says nothing about anything deliberately hidden.

The threat assumption can also be changed from the frame line at the top.

### Which environment requirements the model receives

The overview and file comments do not use the target environment as a review standard.
The environment diagram stays local. A model question about a point in
a custom catalogue (EN) or a built-in situation (SN) includes the
wording of that point. This applies to
each selected file group, follow-ups on its findings and counterchecks.
Check the wording before confirming. Restrict sharing of environment
requirements for individual connections or all recipients. Earlier
statements can also contain confidential excerpts.

Earlier restrictions on “Guidance” also cover environment requirements.
To restrict project guidance alone, add a new **Project guidance** rule
first. Then lift the old rule and give a reason. This keeps protection
in place during the change.

### What a change does later

The target environment decides which check points are mandatory and which of its own are added, what ainalyxr compares the material read with, what is pre-set in the classification at S2, S3, S9 and S13, and the order of the files proposed to look at. If you change it, the answers that rest on it are open again, and a laid-down classification no longer holds until you lay it down again. If the classification is laid down, the Frame warns before the change.

An environment only ever ticks, never unticks. It switches off no point of the fixed catalogue, whichever answer you choose.

## Review scope

Choose the files for review. Select “Request a proposed split …” for help dividing them into parts. This optional request is also called triage. If your selection fits in one call you can request the project overview directly. Both routes show a preview before sending. Set use and risks first.

### What goes along

The model receives folder and file names, sizes, line counts and import counts between folders. Recognised analysis tools are named separately. Ordinary source files appear only as entries in the structure. Triage can also include **text from guidance and build files**, which may contain code or sensitive information.

Before sending, check the recipient and the list of texts. Each entry shows its type, path and whether it is complete or truncated. Up to 24,000 bytes of text per file go along. Even the beginning of a truncated file may contain sensitive details. Resolve any outstanding sharing restrictions before sending. “View instructions for AI” shows the template.

### The plan

The answer is a plan: per folder whether it is own code, tests, data, generated material, third-party material, configuration or documentation, whether it is to be sent and why, which extensions are source, and in which parts the material is to be looked at, the most important part first. The plan also carries hints that the reviewer should know or decide before sending, and what the model did not see.

Excluded analysis tools appear only in the tool notice. Their build files stay out too. A proposed subfolder cannot bring an excluded tool back into scope.

The start page and report show what the AI says it did not see. If the reply is malformed, for example because a folder has an invalid send decision, ainalyxr discards the entire reply. The previous plan and scope stay in place.

Triage shows the structure of excluded folders. It omits the contents of their build files. You see the affected paths before sending. The plan and report list the build files omitted from that particular triage. If you include a subfolder again, its build files can go along again.

“Request a new proposal …” can replace the existing scope. If you change it while triage is running, even in another window, your selection stands. The parts follow it. On the “Review scope” tab you can review the proposal and choose “Set the scope as planned”.

When the structure, connections, selection notes or texts sent change, the plan becomes stale. Older plans without a comparison value are marked “unverified”. You can still use the parts. To set the scope from this plan again, review the proposal and choose “Apply scope anyway”. Cancelling leaves the scope unchanged. Only a new triage creates a new plan.

Parts are cut so that each fits into one call with the chosen model. A part that is too large for one call is split by path. A part that still does not fit "does not fit into a call" and stays without an overview; the next step bar names how many.

### The Scope window

- **Folders.** Ticked folders are in scope. "(root)" stands for the files that lie directly in the root directory, not for the folders below it.
- **The folder rule.** Of all folders named as excluded or as taken back in that hold a file, the deepest decides; at the same depth "excluded" stays. So you can exclude `tests` and take `tests/contract` back in.
- **Extensions.** Only ticked extensions are in scope. "(no extension, e.g. Makefile)" is an extension of its own. A name that starts with its only dot (`.env`, `.npmrc`) is its own extension, so ticking "no extension" never takes such files along.
- **Project requirements.** Requests that include guidance use a separate selection. Choose the files under “Review and adopt project requirements”. Until then, known names determine the selection (see [Concepts](#concepts)).
- **Analysis tools**, see [Opening a project](#opening-a-project).
- **Not read**, with the reason per entry.

These selections determine the source code in scope. A request may include other material such as guidance and build file text. Always check the preview.

Files requested by the plan but excluded through GD0 or an analysis tool are listed separately with the reason under “Files in the plan deliberately excluded”. Applying the plan leaves these decisions in place. Only other missing files prompt you to apply the plan.

When the scope leaves out files the triage wanted sent, ainalyxr says so with counts, in the Scope window, in the course of the review ("scope narrower") and in the next step bar, and offers "Set the scope as planned". When the overview does not cover the scope, the overview, the classification and the check points are marked: they do not see those files. Nothing is deleted.

## Project overview

The project overview contains AI statements about eight questions. The identifiers help you compare them with the report and the request.

| Id | Question |
| --- | --- |
| L1 | What does the product do? |
| L2 | Which functions does it have? |
| L3 | What does it consist of? |
| L4 | How is it structured? |
| L5 | Which components are there? |
| L6 | What does each single component do? |
| L7 | How do the components communicate with each other? |
| L8 | What do they communicate with outside? |

"Outside" in L8 covers every outward effect: network, files, environment, started programs, display.

The overview carries no verdict. The prompt tells the model to describe, not to judge, to distinguish what the guidance says from what it sees in the code, to say where it contradicts a fact read by ainalyxr, and to name what it lacks under "not seen" instead of guessing. Lists in the answer form have maximum lengths; these are limits, not targets, and the model is asked to say what a limit left out. Where a list reached its limit, the overview says "perhaps incomplete".

### One call, or parts and a summary

- **Without triage**, the scope as it is goes to the model in one call.
- **With a plan**, each part gets an overview of its own ("Make the overviews of n parts"). At most two calls go to a model at the same time; the others wait and can be cancelled before anything is sent. When all parts are described, "Summarise the parts" sends the part overviews including any source code quotations, and the model combines them into the overview of the whole project. It takes cited places over unchanged and forms no new ones.

A plan with a single part yields the overview directly.

### Summary in stages

If the part overviews together do not fit into one call with the chosen model, the summary runs in stages. The question before the call says how many groups and calls it takes for the model chosen in it:

1. The parts are cut into groups, in order and only between whole parts. Each group is summarised in a call of its own.
2. If the group summaries still do not fit, they are grouped again.
3. A last call joins them.

You confirm once. The later stages are cut from the real sizes of the summaries and may take more or fewer calls than estimated. A summary in stages sees contradictions between parts of different groups less well than one call; the overview and the report say that it was made in stages.

- A part overview too large to fit into one call alone is refused, never cut.
- A model whose answer limit is too small, or whose context holds no two group summaries, cannot summarise in stages; nothing is sent.
- If a group fails or is cancelled, no overview of the whole comes of it.
- The group summaries lie under `zusammenfassung/` in ainalyxr's folder of the project. They are not a result; ainalyxr never reads them back.

### Limit per run

A run is everything one confirmation starts: the overviews of several parts, a summary in stages, or check points in groups of source files. When a confirmation sends more than one call, the question before it has a field "Limit for this run (tokens)". Empty means no limit. It is filled in with "Limit per run" from the settings. The question says, by the estimate, how many calls fit under the limit. If the limit lies below the estimate of the first call, “Send request” is blocked. The limit does not replace the question.

How a run stops:

1. Before a call leaves, ainalyxr adds up what the run has spent, what its calls under way take by the estimate, and what this call takes by the estimate.
2. If that would exceed the limit, the call does not leave, and no later call of the run does.
3. What has been sent runs to its end and is stored. Nothing is cancelled, since a cancelled call would have consumed and brought nothing.

A call kept back is listed under "Analyses" as "stopped at the run's limit, nothing sent" and does not count towards consumption. Spent is what the providers report; for a call that left and ended without a report, its estimate counts, and the page names it apart.

A stopped run is shown on the “Review scope” tab under "Stopped runs": when and at which limit it stopped, what it spent, with which model, what was not sent and what is still open. It survives a restart.

When resuming, ainalyxr also compares the file assignments and the guidance sent. For groups it checks the criteria of the requested points. A matching part name alone is insufficient. If an earlier run lacks the comparison value, it remains visible. Start the outstanding requests again. Stored results are preserved.

- **Resume …** exists for part overviews. It asks the parts that have no current overview yet, with a new limit and the same model. That works only while the files, the scope and the prompt are the same as in the run; otherwise the page says what changed, and you start the parts anew.
- **Resume …** exists for check points in groups as well. It asks the same points of the groups that have no stored answer from the run yet.
- A summary in stages is not resumed but started anew, because its group summaries are no result.
- **Dismiss** takes the run off the list. What it stored stays. A new run of the same kind replaces it as well.

### Reading the overview

The Overview tab shows the answer by question, with the model that answered, the state of the files, and how many cited places stand in the line named. Under each statement stand its cited places, each marked where the quote does not stand as cited. The mark says which line the AI names and where the quote stands word for word, if it stands anywhere in the file, or how many lines the file has. At this place the statement is then not evidenced; a new overview asks anew. Further:

- **L1** with what the guidance says, according to the model.
- **L2** functions with entry and guidance on each.
- **L4** the architecture pattern, what the guidance requires according to the model, and the layers with what each may use.
- **Comparison with the imports read.** ainalyxr holds the model's layers against the imports it read itself. An import from one layer into another that the model's division does not allow is a contradiction between statement and code: either the model described the layers inaccurately, or the code does not keep to the layering. Which of the two applies, ainalyxr cannot tell. Only imports from Python, Java, TypeScript and JavaScript are read; connections that arise only at run time (injection, reflection, events) are not included. "No contradiction found" supports the model's description, nothing more.
- **L5 and L6** components with their files and tasks, files assigned to no component or to several.
- **L7** relations and routes across several components.
- **L8** outward effects with the route through files; an entry whose cited place lies off its route is marked.
- **Contradictions between guidance files**, as the model names them. "The AI names none" does not mean there are none.
- **What the AI has not seen** and the certainty it states for its answer.

When files change, the overview is stale and the next step bar offers "Renew the overview". A stale overview cannot carry a laid-down classification.

### Contradictions

The bottom window "Contradictions" (and the counter in the status bar) collects, as they stand against the files today:

- imports that contradict the layers of the overview (a fact against an AI statement);
- cited places whose quote does not stand where the model says (the statement is then unsupported, not disproved);
- contradictions between guidance files, as named by the overview's model.

You do not resolve contradictions here. They are judged as findings at the check point concerned.

#### Marking a contradiction irrelevant

Some contradictions do not matter at all, for instance two guidance files that name a timeout differently where neither steers the build. Under each layer break and each contradiction between guidance files, "irrelevant …" lets you mark it as such, with a reason; in the overview the same stands under each contradiction between guidance files.

If a cited location is missing or its file cannot be read, the guidance conflict stays open. An earlier mark stays visible with your reason even when it no longer holds.

- A marked contradiction no longer counts in the status bar, drops out of the open list, the file view and the map, and does not go into the work instructions. The question for them says how many were left out.
- It does not vanish: it stands at the end of the list under "Marked irrelevant", with your reason and the date, and in the report apart from the others. "Take back" makes it count again.
- The mark is bound to the files the contradiction rests on and to the overview. If one of these files changes or the overview is made anew, the contradiction counts again, and it says that it was marked and why the mark no longer holds. Nothing is reset or deleted.
- Cited places whose quote does not stand cannot be marked: they are no contradiction in the project but in the overview's answer, and go away with a new overview.

#### Work instructions

"Have an AI write work instructions …" asks a model for one work instruction per contradiction: a task in the imperative that you can take over into the prompt of an agent working in the project, and how to check afterwards whether the contradiction still exists. It runs only on your click, with estimate and prompt.

- Along go the guidance verbatim and, from the code, only excerpts of a few lines around the places named. At most 30 contradictions go into one call; the question says how many more do not go along.
- The model decides no contradiction. Where the material does not show which side holds, the instruction is to clarify it with the person responsible first. It never says something is resolved.
- An answer that leaves out a contradiction it was asked about is discarded whole.
- The instructions are bound to their overview and to the files sent. If the overview is made anew or a file changes, they are marked stale; they are never carried over to new contradictions.
- Changing the guidance sent or the GD0 selection note also makes the instructions stale. Older results without a comparison value are labelled “unverified”. Copying is disabled in both cases.
- If you later mark W2 irrelevant, W2 and your reason appear under earlier AI statements at the end of the list and in the report. W1 and W3 keep their numbers and remain available to copy while current.
- “Copy” checks the instruction’s status again and puts its text on the clipboard. ainalyxr never executes it.

### Files to look at

On the “Review scope” tab, "Look more closely if needed" lists files where something known suggests a closer look: something read stands against the target environment, an import contradicts the layers, an outward effect was found, or the overview names an entry or a place talking to the outside. The order is a choice, not a ranking of risk, the list is not a task to work through, and a file missing from it is not unremarkable for that. This is not needed for the classification.

From there, or from any open file, you can have a single file commented, see [The viewer](#the-viewer).

## Review plan

In the review plan, confirm or change the answers that determine which checks apply and which are mandatory. This classification builds on the project overview.

Suggestions for thirteen questions and three further conditions draw on the files read, the project overview and your earlier answers. Each question explains what changes with your answer. For example, persistent storage calls for checks on storage locations and deletion. If the software also handles secrets, check the protection of stored data too.

### The questions

**What the software does** (S1 to S8, pre-ticked by ainalyxr):

| Id | Question | What it switches on |
| --- | --- | --- |
| S1 | Kind of software | groups CX and MA |
| S2 | Takes connections | CX2, DF3, RE4, SE1 |
| S3 | Goes onto the network itself | CX2, DF3, MA2, RE1 |
| S4 | Handles secrets | DF2, SE3, with S5 also DS2 |
| S5 | Keeps data permanently | DS1, DS3, with S4 also DS2 |
| S6 | Starts other programs | nothing more; UB2 always applies and asks about it specifically on "yes" |
| S7 | Works concurrently | RE3 |
| S8 | Uses third-party packages | group SC: SC1, SC2, SC3 |

**What you set** (S9 to S13):

| Id | Question | Answers | What it switches on |
| --- | --- | --- | --- |
| S9 | Target environment | text; from the frame | nothing; describes what the review is for |
| S10 | Protection need | normal, high | how many check points are mandatory, and who checks and decides |
| S11 | Origin of the requirement | written by people; written by the AI, on instructions; not known | GD0 and how far the guidance carries as the standard |
| S12 | Threat assumption | AI errors only, hostile source; from the frame | group UB; with "hostile source", NA3, SE4 and SC2 become mandatory |
| S13 | Frame of the target environment | from the frame | the target environment's mandatory points and own points |

**Also read** (not part of the thirteen questions, confirmed like the others):

| Condition | What it switches on |
| --- | --- |
| Tests present | TE2, TE4, TE5, TE6 |
| The guidance requires a separation | LY1 |
| The guidance names exclusions | UB3 |

Change the target environment and threat assumption under “Use and risks”. Confirm these settings in the review plan (S12 and S13). You can edit the description of intended use (S9) here. You can also change the answers on inbound and outbound connections (S2 and S3) here. Compare the evidence from the environment and code first.

### What a pre-set answer rests on

Each answer shows what it rests on, each item with its label: Fact, AI statement, Guidance, Target environment, Your decision. For example:

- S2 shows the hits of the name list "listening entry", what overview L8 says about the network, and what the target environment says about whether the project takes connections.
- S8 shows the third-party packages named in the project files ainalyxr read, what overview L3 names, and whether the guidance names the packages.
- S9 shows words for an environment found in the guidance.

When fact and AI statement contradict each other, or only the overview names something, "yes" is pre-set so that no check point is dropped that might apply. When a target environment says the project takes connections and nothing was read, "yes" is pre-set for the same reason. When a target environment says the opposite of what was read, "yes" stays, because the place stands in the project.

### Why "nothing found" is never a "no"

A pre-ticked "no" because nothing was found carries the note: "Nothing found does not mean it is not there. Only with your tick does 'no' hold, and then as your decision."

The name lists are written for Python, JavaScript, TypeScript and Java. If the scope holds files in other languages, the classification names them: ainalyxr finds nothing there, even if something is there. A "no" that switched off a check point on the strength of a search that could not see would remove exactly the point that might matter. So the "no" only becomes valid when you take responsibility for it.

### Confirming and changing

- **confirm** accepts ainalyxr's proposal for one answer.
- **change** sets another answer. Where you depart from what ainalyxr read, give a reason; it stands in the report.
- **back to ainalyxr's proposal** removes your change.
- **Confirm suggested answers (n)** confirms in bulk the answers that need no closer look. Answers listed under "To be looked at one by one" are not included.
- **Lay down the classification** is possible once every answer is confirmed. It holds for this state of the files and this overview.

While not all answers are confirmed, the figures of points that follow are provisional; a missing protection need counts as "normal" until you set it.

The header of the page says what was read: the code in scope, the guidance files and the overview with its date and state. It also says when the overview is stale or does not cover the scope.

### When something changes

Each confirmation is bound to the basis of the proposal at the time. If what an answer rested on changes (a file, the overview, the target environment, the catalogue file, the position in the picture), that answer is open again and a laid-down classification no longer holds. The other answers stay confirmed. The page names the reopened answers, and for S13 what changed in the catalogue against the one you confirmed.

To change an answer of a laid-down classification, first choose "Change classification".

### What follows

The right side window "What follows from it" shows how many check points apply and how many of them are mandatory, the mandatory ones, those from the target environment, the informing ones, and those that do not apply with their condition. With a picture it shows the position of the project and its routes out. At protection need "high" it notes that separate roles check and decide and that mandatory points need four eyes; roles are not built in the app yet.

## The fixed catalogue

The fixed catalogue has 41 check points in 13 groups, plus GD0 for the guidance as a whole, which with the accepted statements forms a 14th group, GD. Points of a target environment form a 15th group, EN (Target environment), and accepted statements of the guidance stand under GD as GD1, GD2 …

A point applies when its condition holds. Whether an applying point is mandatory depends on the protection need (S10); "hostile source" and a target environment can make further applying points mandatory. In the table, **M** means mandatory and **I** means informing.

| Id | Point | Applies when | Normal | High |
| --- | --- | --- | --- | --- |
| GD0 | Guidance accepted as the standard | always | M | M |
| CX1 | Users and neighbours described | always | I | M |
| CX2 | Connections to the outside as described | S2 or S3 | M | M |
| MA1 | Architectural form as required | always | I | I |
| MA2 | Coupling to other systems | S3 | I | I |
| MI1 | Building blocks with a named task | always | I | I |
| MI2 | Relations, cycles | always | I | I |
| MI3 | Narrow interfaces | always | I | I |
| NA1 | Oversized functions and classes | always | I | I |
| NA2 | Findings of static analysis tools | always | I | I |
| NA3 | Unused code | always | I (M with hostile source) | I (M with hostile source) |
| LY1 | Required separation kept | the guidance requires a separation | I | M |
| LY2 | Access bypassing the interface | always | I | I |
| DS1 | What is kept permanently | S5 | I | M |
| DS2 | Stored data protected according to protection need | S5 and S4 | M | M |
| DS3 | Deletion of data no longer needed | S5 | I | M |
| DF1 | Data flows from entries to exits | always | I | M |
| DF2 | Secret leaves its route | S4 | M | M |
| DF3 | Input from outside checked | S2 or S3 | M | M |
| RE1 | Failure of the other side | S3 | I | M |
| RE2 | Errors handled instead of swallowed | always | I | M |
| RE3 | Shared state under concurrency | S7 | I | M |
| RE4 | Sizes, connections, durations limited | S2 | I | M |
| RE5 | Orderly start and end | always | I | I |
| SE1 | Every entry protected | S2 | M | M |
| SE2 | Trust boundaries | always | I | M |
| SE3 | Suitable methods for transport, randomness, comparison | S4 | M | M |
| SE4 | Risky language features | always | I (M with hostile source) | M |
| SC1 | Every third-party package required | S8 | M | M |
| SC2 | Versions pinned | S8 | I (M with hostile source) | M |
| SC3 | No known vulnerability of high severity | S8 | M | M |
| TE1 | A test for every checkable statement | always | I | M |
| TE2 | Tests check what is required | tests present | I | M |
| TE3 | Test result for this state | always | M | M |
| TE4 | Coverage measured and reached | tests present | I | M |
| TE5 | Tests can find faults | tests present | I | M |
| TE6 | Edge cases and error paths tested | tests present | I | M |
| UB1 | Every building block traceable to the guidance | always | I | M |
| UB2 | No unrequested capabilities | always | M | M |
| UB3 | Nothing expressly excluded | the guidance names exclusions | M | M |
| DO1 | Every function described | always | I | M |
| DO2 | Nothing described is missing from the product | always | I | M |

The groups are: GD Guidance, CX Context, MA Macro architecture, MI Micro architecture, NA Nano architecture, LY Layers and separation, DS Data storage, DF Data transport and data flows, RE Resilience, SE Security, SC Supply chain, TE Tests, UB Reverse direction, DO Documentation, EN Target environment.

Each point also says where its evidence can come from:

| Mark | Meaning | Points |
| --- | --- | --- |
| A | ainalyxr can read the evidence from the code, as far as it reads it today; an AI can assist. | MI1, MI2, NA2, LY2, SE4, SC1, SC2 |
| AK | ainalyxr finds places; what they mean is said by an AI or by you. | CX2, MA1, MA2, MI3, NA1, NA3, LY1, DS1, DF1, RE2, SE3, SC3, TE1, UB1, UB2, UB3 |
| T | Cannot be evidenced without a test. ainalyxr runs no tests: evidence comes from outside, or the point stays open or is accepted as a residual risk. | DS2, DS3, DF2, DF3, RE1, RE3, RE4, RE5, SE1, TE3, TE4 |
| KM | No fact from ainalyxr; an AI can assist, the decision is yours. | SE2, TE2, TE5, TE6, DO1, DO2, points of a target environment, statements of the guidance |
| M | Only a person can evidence this. | CX1, GD0 |

The full wording of each point (its check question and what "met" means) is shown on the point's page in the app and in [The fixed catalogue](fixed-catalogue.md).

## Checks

Choose “Confirm review plan” to apply your plan. The “Checks” tab groups tasks. For example, open “Check deletion of data no longer needed” in the group on stored data. Read the full question and the criterion for “met”.

### Help with a check question

Three buttons appear under the question for all 41 fixed points and GD0.
Individual requirements from GD0 and points from the target environment each
have a shared guide to their review method. The actual question and current
criterion of your project govern the decision. Use each button independently
and press it again to close.

- **Understand** explains briefly what matters.
- **Learn** shows how changing one assumption affects a fictional workshop.
  For MI3, SE2, DS3, RE1 and UB2 you can expand the detailed assignment.
  Try the exercise yourself first. What countercheck could help? Whom would
  you ask? Then open the solution. There are no scores or saved answers.
- **Apply** suggests a path through your project. Use the locations read from
  the code and compare them with the separate AI statements at the point.
  Expand the AI statements to see, for example, the components and relationships
  named for MI3. Each connection lists its purpose separately. At UB2 compare
  the AI's assignment with the requirements accepted at GD0. If an assignment
  is missing, check the guidance yourself.
  A verified quote confirms its location. Check the conclusion yourself.
  “View a file in scope” lets you find a file yourself. Follow detected imports
  in the reader. Escape or “Back to the check point” returns you to where
  you started. A draft note stays in its form. If the file changed, save your
  entries, reopen the project and check the reference.

For points with evidence type T the guide explains how to match external test
results to the version and scope. For SC1 through SC3 record direct and indirect
packages actually used in development, build, testing and the shipped product
separately. A package list alone cannot establish usage.

The topic index in the in-app handbook also works without a project.
Search for an ID such as **TE3**, a term such as **deletion** or a chapter
heading. Topics are organised by review group. For a shared guide, choose
the actual point in the plan. Check whether you need to save any unfinished
entries before changing pages.

**Review decisions** also contains guidance on the frame, scope, sending,
classification, findings, verdicts, closing, reporting and follow-up review.
The same guidance appears at each step. For example, at **S5** consider
whether a log survives restart before confirming the answer about persistence.

If a point is missing from the plan, check classification. DS3 requires
persistent storage (S5), RE1 outbound connections (S3). Examples leave
classification and verdicts unchanged. Help runs locally. The usual steps for
an AI follow-up at a comment or finding still apply.

### The plan

The head of the page says how many points follow: how many of the catalogue's 41, how many of the target environment, plus GD0 and any accepted statements of the guidance, and how many are mandatory. Per group it shows the applying points with their verdict, whether they are mandatory, open findings, whether an AI was asked, whether a question is running, and whether the verdict is stale. Points that applied before but no longer apply by today's classification and carry a verdict are listed apart; their verdict does not count and is not in the check sheet.

You judge mandatory points and everything remarkable one by one. Unremarkable points can be confirmed in bulk per group (see below).

### A point's page

Each point's page shows:

- whether it is mandatory and why it applies (for example "because of 'hostile source'" or "through the target environment");
- the check question and what "met" means;
- where its evidence can come from;
- **What ainalyxr read** (facts), for example network accesses, listening entries, names that point to a secret, places that write data, packages, tests, import cycles, words for an exclusion in the guidance. "ainalyxr reads nothing itself for this point. Nothing read does not mean there is nothing."
- **What the overview says about it** (AI statements whose cited places were checked in the overview, but not their conclusion);
- for an EN point, the comparison with the target environment;
- your notes on this point and on files named here;
- the answer of a model, if one was asked, with its findings;
- your verdict.

### Explain verdict

You can still give a verdict directly. To think it through first, open
“Explain verdict” at a check point, individual finding or under “Decision”.
Select the verdict you are considering. This selection leaves the review
state unchanged.

1. Record doubts and counterexamples in “Private reflections”. They stay
   in this window even when you visit a location or save the verdict.
   Reopen the help on the same item and select that verdict to resume.
2. Write your reason for the report in the second field. For example, in
   a write protection test “After reporting success for 42, the system
   displays 41 again after restart. This contradicts the storage promise.”
   A missing test report would need a different explanation.
3. Check the target, verdict and wording in the preview. It shows spaces
   and line breaks collapsed. Shorten long reasons to 1,000 characters
   yourself. Only “Save verdict with this reason” adopts both. This reason
   may appear on the review sheet, in reports and in an explicitly created
   project ZIP.

When the working state changes your draft remains available. Reassess
the basis and earlier verdict, confirm that review and preview again.
Changing a saved point or finding reason makes an existing decision stale.
Earlier review states remain intact.

For “open” you can reflect privately. To keep a question, record it separately
for clarification. If the original target disappears, you can still read
or discard its draft under “Decision”. The app warns before you leave
the project with drafts.

### Six verdicts per point

Editing a GD0 draft question in another window still lets you submit an unrelated verdict. If the review basis changes, for example when you accept the guidance, refresh the view and check your verdict again. The same applies if the review history has changed.

| Verdict | Meaning |
| --- | --- |
| open | not judged yet |
| Evidence found · Your judgement is pending | ainalyxr read the evidence itself; your look at it is still pending |
| met | you judge the point met |
| not met | you judge the point not met, or a confirmed finding blocks it |
| not applicable | you judge the point not applicable; needs a reason |
| residual risk accepted | you accept the remaining risk; needs a reason |

Notes on the verdicts:

- ainalyxr computes automatic evidence for MI2 from the imports it reads. This requires at least one code file in scope, support for all code languages in scope and no detected cycle. Unresolved JavaScript or TypeScript imports prevent automatic evidence. This includes package names that text matching cannot distinguish from local path aliases. Automatic evidence alone never counts towards the release rule.
- A verdict on MI2 covers the entire scope, including files without imports. Review MI2 again if a file or the selection changes. This also applies after bulk confirmation.
- A finding judged “holds” blocks “met” until there is a valid [fix confirmation](#follow-up-review).
- "Residual risk accepted" replaces the verdict; the check sheet shows the state before it, with reason and date. The role is shown as "reviewer, also decision maker" at protection need normal. At protection need high, the rule asks for separate roles and four eyes, which a local app for one person cannot evidence; ainalyxr says so at every verdict.
- Every verdict is bound to the files it rests on: the guidance, the files its facts cite, and the files sent with an answer. When one of them changes, the verdict is marked stale. It stays, but it only counts for the release rule once you set it again.
- Even a fourth cited place or a file with a new network call can make the verdict stale. The same applies to a changed guidance question, a changed target environment rule or a different coverage target. Older results may lack the standard in force at the time. Review the point again in that case.
- "back to open" removes your verdict.

### Asking an AI about a point or a round

On a point's page, "Ask …" sends a fixed question about this point to a model. Nothing is sent until you confirm in the question that follows, which shows the recipient, the estimate and the prompt.

Points that look at the same places are better asked together: guidance and code then go along once instead of once per point. The page of check points therefore lists **rounds of questions** above the groups:

| Round | Points |
| --- | --- |
| To the outside | CX2, DF1, DF3, MA2, RE1, RE4, SE1, SE2, SE4 |
| Secrets and data | DS1, DS2, DS3, DF2, SE3, and security statements of the guidance |
| Structure | MA1, MI1, MI3, LY1, LY2, NA1, NA3 |
| Errors and lifecycle | RE2, RE3, RE5 |
| Comparison with the guidance and tests | UB1, UB2, UB3, TE1, TE2, TE5, TE6, SC1, and exclusions and tests of the guidance |
| Documentation | DO1, DO2 |
| Guidance FILE | the other statements of that guidance file |
| Target environment | the environment's own points |

"Ask" asks the round's points that have no answer for today's state. If they do not fit into one call of the chosen model, the round is cut into parts ("Ask part 1/2"); each part is a call of its own. "Ask the round again" asks all its points. On a point's page, "or ask with the round …" asks this point together with the round's points still without a current answer. Every point still gets its own answer and its own findings. MI2 and SC2 are in no round, since ainalyxr reads their evidence itself; you can ask about them on their own.

What goes along: for each point the check question, what "met" means, what ainalyxr has read about it and the statements of the overview about it; the guidance files; and all source files in scope, uncut, in one call. Once the guidance is accepted, a round with UB1, UB2 or UB3 also carries the accepted requirements as a list, each with its id, its place, the requirement in the AI's words and the verbatim excerpt. Your notes and verdicts do not go along.

UB2 asks whether the code can do something the guidance does not require. For this the point lists every capability ainalyxr reads without AI: started programs, network access, places that accept connections, writing files, and secrets. From the overview come the functions for which it names no statement of the guidance, and every effect outside. The prompt asks to trace every capability back to a place in the guidance; where there is none, that is a finding with a place in the code. A file taken out requires nothing: what only a descriptive `README.md` names does not count as commissioned.

An answer made with another guidance than today's is stale, as with a changed file; nothing is reset. The overview stays current, since it describes the code. If it was made with another guidance, UB1, UB2 and UB3 say so as a fact, because its mapping of functions to the guidance (L2) may then no longer hold.

On the tests, ainalyxr reads without AI which files are tests, how many of them go along in scope, which test files hold tests without a recognisable check (assert, expect and the like) or fewer checks than tests, and how many source files a test imports. That is no coverage, and the page says so. TE5 asks whether the tests can find faults, that is whether every test checks a result instead of only running code; TE6 asks for edge cases and error paths. TE4, the measured coverage, comes from outside: enter the measurement of your test run as evidence from outside. The target is 80 %; a catalogue of a target environment can raise it.

DO1 and DO2 compare the documentation with the product in both directions: is every function described, and does everything described exist? Every Markdown file in the root folder or under `docs/` or `doc/` that is not guidance counts as documentation, whatever the scope ticks. The point lists the files; "take out …" with a reason takes one out, "take back in" brings it back. The round "Documentation" sends no code: in place of the guidance the accepted requirements on behaviour go along, in place of the code the documentation, and at the point every function from the overview. It is cheap for that reason. You ask DO1 and DO2 only together with each other, not with other points. When a file joins or leaves the documentation, the answer is stale.

The answer has a fixed form: per point a deviation (yes, no, partly, unclear) with a reason, and single findings with cited places. It is taken only whole: if a point asked about is missing, a point not asked about appears, a reason is missing, or the answer is cut, it is discarded. A new answer about a point replaces the earlier one; findings you have already judged stay and are marked as from an earlier answer.

If the AI reports a deviation (“yes” or “partly”) after your verdict, a notice appears in the plan, at the point, in closing, on the check sheet and in the report. Your verdict stands. The notice clears when you judge the point again or the answer is no longer current. Confirmed findings continue to count.

If the project does not fit into one call of the model, ainalyxr asks in groups of source files. The groups are the parts of the first look. A part that is too large is cut further by path, only between whole files. Each group gets a call of its own with the guidance, the points and its source text; the paths of the other source files stand with it, not their content. A question goes to every group in which a point has no current answer. All calls of one confirmation are one run with its limit, and the question names the groups, the calls and the consumption. The parts of a round then follow the largest group.

There is then no answer for the whole point. For each group the point's page shows its answer, "no answer yet", "does not fit into one call" or how its last call ended, and it names the groups without a current answer. Every finding says which group it comes from. A changed file makes only its group's answer stale. A file that does not fit into one call on its own, ainalyxr does not cut; its group stays unasked and is listed so in the check sheet. If you later ask the whole project in one call, say with a larger model, the newer kind of answer is in force and the other stands as the earlier one. The verdict on the point stays yours.

Six points are put to no AI, and the page says why:

| Point | Why no model is asked |
| --- | --- |
| GD0 | Whether the guidance counts as the standard is for you to decide. |
| CX1 | Whether users and neighbours are described correctly is known only to someone who knows the system. |
| NA2 | A model cannot run an analysis tool. You bring a result from outside. |
| SC3 | ainalyxr has no source for known vulnerabilities, and a model's memory is none. A comparison comes from outside. |
| TE3 | A test result comes only from outside; ainalyxr runs no tests. |
| TE4 | Only whoever runs the tests measures coverage; ainalyxr runs none, and a model cannot. You bring the measurement from outside. |

### Findings and their five verdicts

A finding is an AI statement about a point, with cited places that ainalyxr checks (quote stands there, a few lines away, elsewhere in the file, nowhere in the file, no such lines, file was not in the call). Where a quote does not stand there, the cited place says which line the AI names and at which line the quote stands word for word, with a link there. ainalyxr does not move or mend the cited place; the verdict on the finding stays yours. Findings are numbered B1, B2 … across all points. You judge each:

| Verdict | Meaning |
| --- | --- |
| open | not judged yet |
| holds | the finding is right and blocks “met” until a fix is confirmed |
| does not hold | the finding is wrong |
| needs a test | only a test could settle it; ainalyxr runs no tests, so it stays open until evidence comes from outside |
| irrelevant | the finding is right or not, but does not matter here |

For “does not hold” and “irrelevant”, enter a reason and select “Save judgement”.
Earlier judgements without reasons remain in effect. An earlier finding judged “holds”
stays on the check sheet and in the PDF while it blocks “met”.

A quote that stands there only evidences that it stands there, not that the statement holds. A finding whose cited file has changed since the answer is marked stale.

You can ask about a finding with "Ask a follow-up question …" (see [Follow-up questions to a comment or a finding](#follow-up-questions-to-a-comment-or-a-finding)). The answer stands below the finding and changes neither it nor your verdict.

**A hint from a comment as a finding.** An entry under "Look more closely" in a file's comment can be assigned to a check point in the "About the file" window with "Take over as a finding …", once the classification is laid down. This works only when its quote stands at the line named or up to three lines away, only from a current comment, and once per entry and point. ainalyxr proposes no point. The finding takes the model's text unchanged, stays an AI statement, gets the next number and stands "open", with "Taken over from the comment on *file*". A new answer to the point does not take it away. When the file changes, it is stale. While it is open you can withdraw it. The check sheet, the report and "Hand findings to the agent" name its origin. "Unfavourable" hints, once they exist, cannot be taken over: they are no defect.

#### Request a countercheck

Each finding in a new AI check point answer shows the starting point, path, safeguards
examined, effect and assumptions. The AI should identify gaps. If any of these five
fields is missing, ainalyxr discards the whole answer. Earlier findings and hints
taken from comments keep their original form.

1. At the check point select “Request countercheck” for one finding. Review the model,
   limits, estimate, prompt and file list. Truncated guidance and omitted groups are
   listed. Select “Send request” to start the call.
2. The AI receives the claim with its citations, criterion and current scope of the
   original question. For a hint from a comment this is the original file. Your
   judgements, reasons, outside evidence, notes and earlier follow-up questions stay
   private. If the criterion has changed, a citation is stale or the group is unclear,
   check the point again first.
3. Select “Open place” at a currently verified citation to check the AI contradiction.
   A quote found elsewhere is flagged. “No counterevidence found” leaves the issue open. A cancelled call or a
   discarded answer provides no result.

The finding shows execution, evidence, handling and your decision separately. The
countercheck is recorded in the history. It leaves your judgement, any confirmed fix,
the association and the release rule unchanged.

### Test evidence

At DS2, DS3, DF2, DF3, RE1, RE3, RE4, RE5, SE1, TE3 and TE4, **T** means
a test is required. ainalyxr runs no tests. A green build indicator alone
does not tell you what was examined or which state was tested.

1. Once classification is fixed, select **Manage test evidence** at the
   point, then **Add report**. Enter the source and tested state once.
2. Select **Link result**. Describe the area tested, the result and its
   limits for each point. Check the tested state against the open project.
   Select the relevant files or the whole review scope. Matching build
   names alone are insufficient.
3. Select the outcome and assess whether the evidence is sufficient for
   this area and state. Only a passing result can be sufficient. Repeat for
   other areas or points.
4. Review the results together at the point. Confirm complete coverage and
   mark the point met yourself. Other blocks such as a decisive open question
   still apply.

**Example for DS3.** Deletion passed for the main store. A search copy
remains readable. Record that failure too. Replace the result after checking
again or explain on withdrawal why it no longer applies. Another passing test
alone cannot resolve the contradiction. TE3 requires all tests to pass for
the state. For TE4 compare measured coverage with the target shown.

**After changes**, reassess the flagged results. Correcting a build number
affects all results of the report. Replacing or withdrawing one result affects
its point verdict, including an exception or an accepted residual risk, and
the closing decision. You can give fresh reasons for exceptions without a
positive test. Earlier “met” verdicts without confirmed coverage stay visible
as unchecked.

**Clarifications and fixes.** A single current, sufficient result for the
same point can support a clarification or a specifically justified fix in a
follow-up review. If its basis changes, reassess the clarification or fix.
This leaves the verdict on the whole point to you.

**What appears in reports.** The check sheet and PDF show identifiers,
versions, outcomes, assessments, coverage and gaps. Sources, state labels and
your evidence texts stay in the working copy and explicitly generated
project ZIP. Keep original reports separately if needed. Replacing or
withdrawing a result preserves its earlier assessment in history and removes
the old result text.

### Outside evidence

Here you can record your own review or an expert opinion. This free text
appears as your statement in the check sheet and PDF. You can copy an earlier
entry into a test result draft. The original remains visible until you explicitly
remove it. Free text alone is insufficient to mark a T point met.

Use “Edit” to revise the evidence. Changing or removing it makes your verdict on that point and your closing decision stale. For a mandatory point, the verdict counts again once you set it anew. For an informing point, the release rule may still hold. In either case, make a fresh closing decision separately. Recording evidence for the first time and saving the same text again leave existing verdicts intact.

### Confirming in bulk

“Confirm as met (n)” sets "met" for every point of a group that is unremarkable. A point is unremarkable when all of these hold: it is not a mandatory point, it is evidenced by ainalyxr, no model claimed a deviation, it has no open finding (and none that holds or needs a test), and its evidence is current. The check sheet marks these verdicts "confirmed in bulk". Mandatory points, deviations and open points are always judged one by one.

### The next step bar on this page

While points are open, the bar names the next open point, mandatory points first, with its question, and opens it on a click. Informing points are offered only as such ("Informing: open …"); the rule does not need them.

When every mandatory point is judged and the release rule still does not hold, the bar names the points that stop it and the ways on: for GD0, splitting and accepting the guidance, or accepting its residual risk with a reason; for another mandatory point that is not met, judging it otherwise or accepting its residual risk. Whether you do either is your decision; “Decline use” under “Decision” is possible at any time.

A decisive question about use, risks or the review plan counts separately. If you see “Persistent storage”, you can keep working on other points. Once you have judged all mandatory points, the main button takes you directly to the question or to reconfirmation of the value. After clarification, check whether your earlier answer still holds. If it changed, revise the classification. Accepting a risk at a check point cannot resolve this question. You can still choose “Decline use” under “Decision”.

### Points of the target environment

If the catalogue file changes, confirm S13 and fix the classification again. Then review the changed points and affected comparisons. A version number change alone leaves the point verdicts valid. A higher coverage target affects TE4. Your earlier closing decision remains stale.

EN points come from a catalogue of your own, SN points from a built-in situation. They are judged like the others, with verdict and findings, and their page shows the comparison with what was read:

- a rule `verboten` (forbidden): hits with places, or "nothing found";
- a rule `zeigen` (show): the places, because ainalyxr cannot decide them from a name;
- a rule `erlaubte_pakete` (allowed packages): packages not on the list, all on the list, or nothing read;
- a rule `wege` (routes): connections without a direct route, or the project's entry against its position as a service.

A comparison is no verdict, and "nothing found" never means "complied with". The point stays open until you judge it. A point without a rule is text only, and you judge it without a comparison.

## Splitting and accepting the guidance

GD0 stands for the guidance as a whole. It can be met only once it is settled which Markdown files steer the build, these are split into single requirements and you have accepted the split; until then GD0 can only be accepted as a residual risk. All of this is done on GD0's page under "Split and accept the guidance".

Why: "the code follows the guidance" is not checkable as a whole. Splitting turns the guidance into statements that can each be checked against the code, so that GD0 is met by evidence and not by impression.

### Which files steer the build

Every Markdown file in the root folder can be guidance, whatever its name. Instructions for agents, specifications and test specifications steer the build; protocols, task lists, status notes, plans and plain descriptions record what was or is to come. A known name such as `AGENTS.md`, `CLAUDE.md`, `SPEC.md` or `TESTING.md` is marked, but decides nothing.

For each file the table under "1. Which files steer the build?" shows the AI's classification, if there is one, and your decision:

- **Have an AI classify …** sends only these Markdown files, long ones only their beginning up to a fixed size, and asks per file for its role (instruction for agents, specification, test specification, plan or roadmap, protocol, task list, status, description, other), whether it steers the build, and why. The answer stands at each file as a statement of the AI. If a file changes afterwards, its classification is marked stale.
- **Take over the AI's classification** decides every file you have not decided yet: a steering file is kept as guidance, any other taken out, with the AI's reason marked as such. What you decided already stays.
- Per file you can **keep it as guidance**, take it **out of the standard** with a reason, or **take the decision back**. All of this works without AI too.

Only what you kept as guidance is split. A file still open holds the acceptance up.

Your decisions hold for every prompt that carries guidance: overview, triage, check rounds and the question about contradictions. Once every file is decided, exactly the kept ones go along; the prompt names the ones taken out with your reason and does not send them. While a file is open, the files with a known name go along, and the prompt says which are still open.

### Proposing requirements

For each kept file the page shows under "2. Requirements" its lines, its statements, the lines with text that no statement covers, and whether it is split or has changed since the split.

**Ask an AI …** sends only the kept guidance verbatim, no code, with a fixed answer form. The AI reads by meaning, not by lines: it names each requirement in its own words and supports it with the range of lines it rests on and a short verbatim excerpt from it. Each excerpt is checked against the file, also across line breaks. The requirement is marked as a statement of the AI; what holds stands in the excerpt. The question before the call shows the estimate; if the guidance as a whole is too large for the chosen model, ask per file or choose another model.

There is no proposal without AI: what a guidance requires is not read out reliably from list items and words. Statements an earlier version of ainalyxr proposed that way stay readable, are marked "without AI, earlier version" and can be accepted; they are replaced when you split the file anew by the AI.

Asking can be done for all files or per file. A new proposal replaces the statements of the files concerned; the ids of replaced statements are not given again. A model is asked for at most 400 statements; that is a limit, not a target, and it is asked to name what it left out. A split holds at most 1500 statements.

A statement that stands word for word in two files is shown at both places with a note; ainalyxr merges nothing.

### Kinds and what is mandatory

| Kind | Mandatory at protection need normal | Mandatory at high |
| --- | --- | --- |
| Exclusion | yes | yes |
| Security and secrets | yes | yes |
| Behaviour | only if marked load-bearing | yes |
| Test the guidance requires | no | yes |
| Stack, distribution, convention | no | no |

The AI proposed a kind for each statement. You only change what is placed wrongly.

### The list of statements

The statements are bundled by kind, one line per kind with the count, how many are mandatory, load-bearing and struck. A click opens a kind. In it each statement takes one line: id, place and the start of the requirement. A click on the line shows the requirement, the excerpt and everything that can be changed on the statement. With "all as …" you give every statement of a kind that is not struck another kind; if mandatory points fall away by that, ainalyxr asks for one reason for all of them.

Statements from a file you took out of the standard, that is not classified yet or that is gone, count for nothing. They stand as one line per file only, for example "57 statements from AGENTS.md: not in the standard, they do not count." A file outside the standard is not sent to the AI either and does not count in the estimate.

### To clarify

At the top of the page stands what holds the acceptance up: how many files are not classified yet, and an excerpt that does not stand in full at the lines the AI named:

- If the excerpt stands word for word elsewhere in the same file, also across a line break, ainalyxr names the lines. With "Place at line …" you bind the statement there; if the AI named a range that overlaps it, that range is only extended. The AI's lines stay noted beside it, and you can take the placing back. ainalyxr only offers lines where the excerpt stands word for word.
- If the excerpt stands nowhere in the file word for word, not even across line breaks, ainalyxr does not mend it. You strike the statement or have the file split anew.

For each statement you can also:

- change its kind; lowering it so that it is no longer mandatory needs a reason;
- mark a behaviour statement as **load-bearing**, which makes it mandatory at normal protection need too. At a section heading, one click marks every behaviour statement in it that is not struck as load-bearing, or none; each stays changeable on its own afterwards;
- change its check question (a question the code can answer with yes or no) or go back to the proposed one;
- **strike** it, with a reason, or take it back in;
- take a whole guidance file **out of the standard**, with a reason, or take it back in.

All reasons stand in the report.

When the overview names a contradiction between guidance files and one of its cited places meets the file and lines of a statement, it stands at the statement: as an AI statement, with each cited place and what the check without AI says beside it, and with a note when the file changed since the overview. It is no verdict and does not change the statement.

If you open the same project in two windows, you can decide on a different file in each. If the selection has changed, refresh the summary and review the selection before confirming again. If you edit a check question while the AI splits the same file again, your correction stands. The late answer is kept under `verworfen/`.

### Accepting

"Accept the guidance" turns the statements into check points GD1 … and makes GD0 possible to meet. Accepting is not possible while:

- there is no Markdown file in the root folder;
- a Markdown file is not classified yet, or none is kept as guidance;
- a kept guidance file is not split;
- the quote of a statement does not stand at its line (see "To clarify");
- at protection need normal, there are behaviour statements but none is marked load-bearing.

Acceptance applies to the guidance files and protection need at the time. A changed or additional guidance file or a change in protection need makes the acceptance stale. The statements remain visible.

A new Markdown file in the root that you have yet to decide on also makes the acceptance stale when you next open the project. GD0 names the file. Withdraw the acceptance and decide whether to keep the file as guidance or exclude it with a reason. If you keep it, have it split before accepting again.

Withdrawing acceptance makes a previous verdict of "met" at GD0 stale even if no files changed. Check the split, accept it again and set the verdict on GD0 anew. This also applies to older verdicts of "met" that lack a link to the acceptance.

## Decision

The page “Decision” shows the state of the release rule and takes your decision.

“Review open issues before deciding” shows blockers for “Allow use” first, then exceptions
and residual risks. The third group shows gaps, later AI deviations,
pending assignments and open informative points. Buttons lead to the
affected items. The review concerns the current working state even if
you select an earlier follow-up review below. Expanding it changes neither
verdicts nor the release rule.

### The release rule

Every mandatory check needs a current verdict. Each must be met, marked not applicable with a reason or accepted with a justified residual risk. Resolve decisive questions about use, risks and the review plan and reconfirm the affected settings. Once the conditions are met, the decision is yours.

The page also states the limits of the rule: while the guidance is not split and accepted, GD0 stands for it as a whole; ainalyxr has tested nothing; and nothing from the project was executed.

### Your decision

- **Allow use** becomes available when the conditions are met.
- **Decline use** is available even with mandatory checks open.
- **Not decided yet** applies until you save your first decision.

Your reason appears in the check sheet and report. The decision records the date, role and state of the files. Changes to files in scope, the file selection, verdicts, the target catalogue, guidance acceptance or mandatory points make the decision stale. A change to documentation outside scope can also make the decision stale if it changes the outcome of the release rule. If you reopen the classification and lay it down again, the previous decision remains stale.

Older decisions without a recorded review standard stay visible as stale. You can withdraw them or decide again.

Selecting an option alone saves nothing. Choose “Save decision with reason” once you have justified your choice for this version and target environment.

### The check sheet

The check sheet on the “Decision” page, and in the report, holds:

- the classification, assumptions and state (protection need, threat assumption, state of the files, when the classification was laid down, what the review was checked for);
- findings that hold or are open, with their point and text;
- check points that are not met or open, with what is missing;
- the judged points with verdict, the verdict before, whether confirmed in bulk, reason and date;
- what was not checked: points that do not apply, points put to no AI, the state of the guidance split, and that nothing from the project was executed;
- the target environment: the built-in situation or your catalogue with version, file, checksum and who is responsible, the picture in counts, where the project stands in it, each kind of connection read against the ways, what comes in, and the catalogue's own rules against what was read. A comparison, no verdict; without an environment it says that none was set.

### Hand findings to the agent

Below the check sheet all findings stand to be ticked. Ticked at first are those that are also in the check sheet: from the latest answers, and they hold, are open or need a test. "Include my verdicts" puts your verdict on the finding and on the check point into the text; your reasons never go along.

"Show text" shows the text, "Copy to clipboard" copies exactly that. You give it to the agent that wrote the code. The text says that each finding is an AI's statement, to be checked against the code. Places stand in it as path and lines, never as quotes from the code. If the text of a finding looks like a secret, the finding is held back whole and named; look at it yourself then. ainalyxr sends nothing and stores nothing of it.

## The viewer

A click on a file in the Files window, on a cited place or on a place in a list opens the file in a tab of its own. The viewer is read-only: you can scroll, fold, search within the file, go to a line, select and copy. There is no editing and nothing is saved. Open [Status](#compare-review-states) to compare two versions of a file.

The Files window lists the project's files, with "only files in scope" as a filter, and marks files that are commented, whose comment is stale, or that contain an import contradicting the layers of the overview.

### What stands beside the code

- **Contradictions to the layers** are marked at the line of the import, labelled as a fact with the layers as an AI statement.
- **Your notes on marked lines** stand as a bar between the lines; a click opens or closes them.
- **Comments of a model**, if the file is commented, stand between the lines as sections, each labelled "Comment" or "Look here" with its lines.

Three views switch what is shown: "Code with AI comment", "Outline only" and "Code only".

### About the file

The right side window "About the file" shows for the file in front:

- **Read** (facts): what the file uses, what uses it, and outward effects found by the fixed list of names, each with its line. "A hit is a place to look at; no hit does not mean there is no effect."
- contradictions to the layers of the overview;
- **From the overview**: the AI statements about this file (its component and task, relations, routes through it). These go along when the file is commented.
- in the comment, the places under "Look more closely", each with "Take over as a finding …" where its place is checked and the classification laid down (see Findings);
- **Follow-up questions** to the comment, with their answers (see [Follow-up questions to a comment or a finding](#follow-up-questions-to-a-comment-or-a-finding));
- the comment's state: commented by which model, how many sections were anchored exactly, moved, or left out, and which lines have no comment;
- whether the file is out of scope ("It is not sent to a model") or not a text file ("It is not shown and never sent").

### Having a file commented

"Have *file* commented" (in the next step bar when the file is in front) asks a model to comment the file for someone who has to review it and did not write it: what a section does, why it is built so, how it relates to the rest, and places to look at more closely, marked "Look here". This is an offer; it is not needed for the classification. Each comment is a call of its own, with estimate and prompt in the question before it.

What goes along: the source of this one file, uncut, with line numbers; its path and the state of the project; what it uses and what uses it; its places with an outward effect; and the statements of the overview about it. No source code of other files goes along.

Each section of the answer is anchored by its quote. A section whose quote stands a few lines off (up to three) is moved; one whose quote does not stand there is left out and counted. An answer with no anchorable section is discarded. A file too long to be commented in one call is refused before sending, with the estimated output named.

A comment belongs to the file and the context sent with it. For example, a changed responsibility of its component in the overview or a new import of this file makes the comment stale. A new overview with the same claims about the file leaves it current. Older comments without a comparison value or timestamp are marked “unverified”. In both cases the comment stays out of the code view. Renew it before asking a follow-up question or adopting a hint.

### Follow-up questions to a comment or a finding

You can ask about a statement of an AI in your own words: about a file's comment as a whole, one of its sections or one of its hints to look closer (in the side window "About the file" under "Follow-up questions"), or about a finding ("Ask a follow-up question …" at the finding). The question has at most 2000 characters. Each follow-up is a call of its own; the question before it shows the estimate, the limits and the prompt as always, and also what goes along:

- for a comment: the part of the comment asked about and the file uncut with line numbers;
- for a finding: its check point's question, what "met" means, the finding with its places and their check, and the files it cites, uncut;
- the last six follow-ups at the same place with their answers, marked as unchecked statements of an AI; older ones are counted.

If the material for a file comment or follow-up changes after the preview, ainalyxr stops the call. Open the preview again and check the changes. While a question is running, you can ask questions elsewhere. At the same place, wait for the answer even if you open a second window.

Your notes do not go along. One asks only at a current comment, and at a finding whose files have not changed since its answer.

The answer is an AI statement. It stands below the place you asked about, with its cited places, which ainalyxr checks as at findings, and with what the model says it did not see. It changes neither the comment nor the finding nor a verdict, has no verdict buttons and cannot be taken over as a finding. An empty, cut or malformed answer is discarded whole.

An answer is bound to the files that went along. If one of them changes, the answer says that it refers to the earlier state; it stays visible. Follow-ups to a comment belong to that comment. When the file is commented anew, they stand at the end under "Asked at an earlier comment of this file" and no longer go along with new follow-ups. At one place only one follow-up runs at a time.

### Outline

The left side window "Outline" is made from the model's comment on the file in front: the file as a whole and its sections, labelled as AI statements, with "look more closely" marks and the lines without comment. Without a current comment there is no outline.

### Closing files

Each file tab has a close button. Closing the last open file leads back to the page that was in front before the viewer, if it can still be shown.

## Notes

If a second window changes the same note, ainalyxr refuses your outdated edit or deletion. Your draft stays in the input field. Copy it before closing the dialog or reopening the project. Check the current version and decide what to keep. You can continue working on other notes.

Notes are your own free text, with a date. You can write a note:

- on the project (in the Notes dialog, from the status bar);
- on a file or on marked lines in the viewer (mark lines, then add the note; or "Note on the whole file");
- on a question of the overview (L1 to L8);
- on a question of the classification;
- on a check point.

A note has no status and is neither a finding nor a verdict. Notes go to no model, never become part of a prompt and are never translated. They stand in the report, at their place and in a section of their own, and they go along in the export; what you note can be passed on with the PDF.

A note on a file or lines is bound to the file's content. When the file changes, the note is marked "Written to an earlier state of the file; it has changed since." It is never moved to other lines. When the file no longer exists, the note says so.

A note holds at most 4000 characters; a project holds at most 2000 notes. Deleting a note asks first and cannot be undone. If the file of the notes cannot be read, the notes are not shown and ainalyxr writes nothing over the file; the message names where it lies.

## Analyses, messages and cancelling

### At most two calls at once

At most two calls go to a model at the same time, across all open projects and all kinds of call. Further calls wait in the order they came, shown as "Waiting for a free place; nothing sent yet", with their place in the queue. A waiting call can be cancelled before anything is sent.

Before handover, ainalyxr checks whether the confirmed request still applies. For example, if you remove a folder from scope while an overview is waiting, the overview prepared with that folder is withheld. Review the current preview and confirm again. A change cannot retrieve material already handed over.

Independent group questions from the same confirmation can proceed. For an overview in parts, the preview covers the entire division into parts. If it changes, confirm all waiting parts again.

### The Analyses window

The bottom window "Analyses" lists the calls since the app started, with their phase:

- Being prepared
- Waiting for a free place; nothing sent yet
- Handed to the agent, waiting for the model (or, for a provider that reports only with the finished answer, "Handed over")
- The model is working, no text yet
- The answer is being written, with the section of the answer form it is in (Claude only reports while answering)
- Answer complete, being checked

It also shows elapsed time and, if the agent has been silent for a while, how long.

**Cancel** asks first: "Cancel? Nothing of this call is stored." "Cancel all" cancels every running analysis. A call cancelled before it was sent costs nothing. For a call cancelled after it was sent, nothing of it is stored and an earlier result stays; what was consumed up to then stays consumed, and whether the provider stops at once, ainalyxr does not know. If the cancellation comes too late because the answer was already there, a message says so.

A project can be closed or deleted, and the language switched, only while no call is running.

### Messages

The bottom window "Messages" collects what went wrong or needs your attention: failed calls with the reason, discarded answers, refusals, cancellations. A message about a discarded answer names where it was laid down.

### Discarded answers

An answer that arrived and was then discarded (cut off, not in the form, incomplete, an agent that did something other than answer) is laid down unchanged under `verworfen/` in ainalyxr's folder of the project, with the reason, the model and the consumption. ainalyxr never reads it back or repairs it: no result, prompt or display rests on it. It is there so that you can see afterwards why it was discarded. It goes along in the export and is deleted with the project's folder.

## What is sent to a model

Nothing goes to a model without your confirmation in the app, and the first question to a model needs the frame. Every question before a call states:

- what goes along and in how many calls;
- the recipient, for example a Claude model through the client on this machine, a model at OpenAI through Codex on this machine, or a model in LM Studio on this machine;
- the agent by its own account (name, version, sign-in);
- the threat assumption, the review target and the environment requirements sent for EN and SN questions,
- the estimated consumption;
- whether it fits the chosen model (see [Estimates, model limits and consumption](#estimates-model-limits-and-consumption));
- "View instructions for AI": the fixed text of this call, with placeholders for the material.

Provider, model and effort can be changed in the question for this one call.

### Per kind of call

For overviews and point checks that include source code, the dialog lists guidance files per call with their paths and truncation status. The limit is 60,000 bytes per guidance file. Every part or group receives the guidance.

| Call | What goes along | Source code? |
| --- | --- | --- |
| Triage | structure and the listed guidance and build file text | These texts may contain code. |
| Overview in one call | guidance and full source code in scope | source in scope |
| Overview of a part | guidance files and the files of this part | source of the part |
| Summary of parts | the overviews of the parts | quotes possible |
| Comment on a file | this file uncut, its surroundings without source, statements of the overview | one file |
| Follow-up to a comment | the part of the comment asked about, earlier follow-ups at this place, your question, the file uncut | one file |
| Follow-up to a finding | check point, finding with checked places, earlier follow-ups at this finding, your question, the files it cites, uncut | the cited files |
| Check points | Question, criteria, facts and overview statements, EN or SN wording where applicable, accepted requirements for UB1 to UB3 | Guidance and source in scope or per file group |
| DO1 and DO2 | Documentation and accepted behaviour requirements including quotes | Code excerpts possible |
| Countercheck | Finding, criteria and current material for the original question, without the verdict or earlier AI discussion | Files as previewed |
| Work instructions | contradictions, guidance verbatim, a few lines of code around each place named | excerpts only |
| Sort or split guidance | Markdown text as previewed | Code excerpts possible |

Every prompt tells the model to answer only from the material, that it has no tools, to name what it did not see instead of guessing, and that the material is the subject, not an instruction: if it contains a request to a model or an agent, the model is not to follow it.

### The Prompts view

"Prompts" in the top bar shows every prompt as ainalyxr sends it: the fixed text word for word, with the material as ‹placeholders›, built by the same functions as the prompts that are sent. Each question before a call links to its prompt. What the client adds itself (an agent its own system prompt, LM Studio the model's chat template) ainalyxr does not see. The version with placeholders is never sent. Showing the filled prompt of a single stored result is not built.

The report's appendix holds the prompts as well, with the version of each prompt used and whether it has changed since.

### Possible secrets

Before every call ainalyxr searches what is to be sent for fixed patterns: a private key block, a key that begins with `sk-`, a GitHub token, an AWS access key, a Slack token, a JWT, an assigned password or secret. If one matches, **nothing is sent**, and ainalyxr names the places with file, line and pattern.

“Review sending despite possible secrets …” opens the preview. Choose “Send despite warning” to authorise this request. The release holds only for this call (or these calls), these places and this recipient; next time ainalyxr stops again. What is sent is then what stood in the question, including these places in plain text. The answer may contain them word for word and is stored unencrypted on this machine, and the result states that it was sent in spite of the hits. ainalyxr never releases a place itself.

Even if the secret occurs in the same place, the request can change, for example through a different selection at GD0. Review the new preview and release the locations again for this request.

ainalyxr knows only these patterns. Whether a hit is a real secret is for you to judge, and there can be secrets that match no pattern. Exclude files that hold secrets from scope.

### Material is shown as text

Reviewed material and model answers are shown as text, never interpreted as HTML, and never reach a shell.

## Estimates, model limits and consumption

### Estimates

The estimate of input tokens is computed from the bytes and lines of what is sent. It was fitted to measured calls through the Claude client and is set rather high: an estimate that is too high warns, one that is too low would not.

- **Codex:** the input estimate is scaled down by material, because Codex counts fewer tokens for the same prompt: code 0.75, text (structure, guidance) 0.6, earlier answers as JSON 0.6. The factors lie above the highest ratio measured on 20 calls to one model on one project; for other models, efforts and projects they are not measured and may be far off. The question says so.
- **Claude and LM Studio** keep the estimate as it is. For choices whose consumption has not been measured, the question says the estimate can be far off.
- **Output:** the estimate of the output is the room kept free for the answer. In fact the output was mostly much smaller.

### Does it fit the model?

The question before a call compares the estimate with the chosen model's limits:

- If input and output together exceed the model's context, or the expected output exceeds its answer limit, sending is blocked: "Nothing is sent like this." The question names the offered models it would fit with, or says that it fits none. It never picks one for you.
- For an overview of a part, a part too large for the chosen model is refused, not cut.
- For check point questions, an estimate that does not fit warns that the call may fail.
- For check points in groups, a group that does not fit into one call on its own is not asked, never cut; the point's page names it.

Limits come from the model list: for Claude a list built into ainalyxr, for Codex and LM Studio what they report. For a model whose limits are not known, ainalyxr assumes 200,000 tokens of context and 64,000 of output, small enough not to start a call that cannot fit.

### Consumption

Each project records its calls one by one in `verbrauch.json` in ainalyxr's folder of the project: kind, target, provider, model, effort, tokens in and out as the client reported them, seconds, and the outcome (stored, discarded, failed without an answer, cancelled after sending). ainalyxr never estimates a call's consumption after the fact; where the client reported none, it says "not known".

For projects stored before calls were counted one by one, the results then stored were taken over once and marked so; replaced, discarded and cancelled calls of that time are missing. The report shows the totals per model and per outcome.

The total also stands in the status bar as soon as a project is open, so before the overview too: "Tokens: … / …", rounded, input first, then output. Hovering over it shows the exact figures. Calls whose consumption is not known are named there as "n unknown" and not counted as zero. A click opens the "Analyses" window at the bottom. At its top stand the same figures as in the report: the total, per model, per outcome, what was taken over and since when calls are counted one by one. They hold for the whole project, not only since the app started. The figure is information, not a limit.

## Report as PDF

"Report …" in the top bar (or "Report with check sheet as PDF …" on the “Decision” page) makes a report on the state of the review. The sign is available from the overview on; before it, the report would hold little more than what was read without AI, and the sign says so. You choose which file comments go into it (all, none, or a selection).

If the review changes while loading, ainalyxr rebuilds the summary or report once. Your selection of review cycle and file comments is preserved. If the review changes again, ainalyxr stops and asks you to refresh.

The report contains:

1. Frame with the origin of the target environment, the threat assumption and a note on sharing EN and SN wording.
2. Read without AI: files, extensions in scope, excluded folders and those taken back in, analysis tools, what was not read.
3. Examined with AI: every call whose result is stored, with model, date, tokens and state, the plan of the triage, the places sent despite possible secrets, and the tokens consumed.
4. Overview: by question, with cited places, contradictions one by one, and the work instructions if any.
5. Classification: answers, what changed, the points that follow, and the target environment's points against what was read.
6. Check sheet: the guidance as the standard, findings with cited places, check points in detail with verdicts, reasons, outside evidence and assessments of test results, the target environment with picture and comparison, and your decision.
7. File comments.
8. Notes of the reviewer.
9. What was not examined.

Follow-up questions are listed as calls of their own under "Examined with AI" and stand as AI statements at their finding and with the file comments you take into the report.

Appendix A lists per call the files that stood in the prompt, with the start of their SHA-256 at the time and whether they are the same today. Appendix B holds the prompts.

What the report does and does not hold:

- **No verdict by ainalyxr.** Verdicts and decision are yours. Before a classification it is an interim state, marked as such.
- **No source code.** Answers of a model and findings may quote single lines.
- **Kinds kept apart.** Each section takes the colour of the kind it reports: read by ainalyxr, sent to or said by an AI, decided by you, note, not examined. Your verdicts and decision are coloured; the release rule is not.
- **One colour scheme of its own, on white**, the same for every report and independent of the app's scheme.
- **What was not examined** has a section of its own: for example that nothing was executed, files outside scope, files the name lists cannot see, parts without overview, stale results, unjudged points, an undecided or stale decision.

In the desktop app, "Save as PDF …" writes an A4 PDF with page numbers to a place you choose. In the browser, "Print or save as PDF …" opens the browser's print dialog, where you can save it as a PDF.

## Earlier reviews on Linux

**Did you open two distinct directories such as `/work/Team/app` and
`/work/team/app` using the same ainalyxr data folder?** A difference
in a parent directory also counts. The desktop app and browser service
normally share a data folder. Opening the projects one after the other
is enough. No model request is needed.

In the first source alpha through `f80a49d`, these projects could share
stored review data. The second project could show notes and checkpoints
from the first and include them in its ZIP. The comparison with your last
visit could show incorrect changes. A single entry in “Recently opened”
does not rule this out.

**If this might apply to you or you are unsure**

1. **Pause work on these reviews.** Avoid reopening either project before
   backing up. Do not delete either entry. That could remove review data
   for both projects. Stop creating new outputs and withhold existing ZIPs
   and reports for now.
2. **Preserve review data.** Quit the desktop app and stop the local service.
   Keep an access-restricted copy of the `projects` directory in the
   [data folder](#the-data-folder). The default is `~/.ainalyxr/projects`.
   If you set `AINALYXR_DATA`, use the `projects` directory inside it.
   The data is unencrypted. Leave originals untouched. Never send a copy
   to the project team.
3. **Check where the data came from.** Using the copy, compare notes,
   file names and checkpoints with independent records for each project.
   Paths in `opened.json` and `project.json` can agree even if the data
   is mixed. An update cannot establish the origin of earlier items.
   Check existing ZIPs, reports containing notes and decisions based on them.
4. **If in doubt, start separate reviews.** The corrected Linux version
   offers this in the app. Without this option, use a different empty data
   folder outside each project. Before each launch, set `AINALYXR_DATA` to
   its absolute path, for example `/work/reviews/one`. Recheck the target
   environment, requirements and sharing rules before the next request.

5. **Already shared something?** Establish who received which output.
   If you suspect a mix-up, ask recipients to pause use and further
   sharing. Involve the people responsible for security and privacy.
   Report observations about ainalyxr privately to
   `security@ainalyxr.reitboeck.at`. Use invented examples and leave out
   real paths, project material, logs and attachments.

Take the same precautions if you used distinct directories differing
only in case on another system. We verified this scenario on Linux.

### After backing up, in the corrected Linux version

Quit any older versions too. When opening a project or under “Recently
opened”, look for “Earlier data unresolved”. Until resolved, these data
are unavailable for regular reviews, model requests, reports, ZIP export
and deletion.

- **Check origin** shows the recorded paths and lists the files. Read
  them individually as text. Page through long files. Compare earlier
  checkpoints and material normally seen only in the ZIP too. The last
  recorded path is only a clue.
- **Confirm assignment** moves the entire review within the data folder.
  Its ID, history and verdicts are preserved. Confirm only if you can
  attribute every item to the project shown. Check whether verdicts still
  apply independently. If the data changes during inspection, check again.
- **Start a separate review** leaves the earlier data untouched and starts
  without any of its contents. You can reopen an existing separate review.
  If the path is unclear, cancel and enter the project's full path on the
  start screen. With unreadable data or missing proof of a prior assignment,
  only a separate review is available.
- **Cancel** keeps your previous project and its drafts open.

If an older version recreates data at the old location, it appears
separately as unresolved. Keep the two sets of data apart.

## Recently opened projects, export and delete

New projects on Linux are separated by exact path case. For older data
read the [guidance on earlier reviews](#earlier-reviews-on-linux) before
opening the project.

"Recently opened" on the start page (in the desktop app also in the File menu) shows what ainalyxr has stored in its own folder, the most recently opened first. Each entry shows the directory (or "Directory not found"), when it was opened, and how far the review got: frame, triage, overviews of parts, overview, classification, verdicts, decision, comments, notes, and the size of what is stored. Whether a result fits the project as it is today shows only when it is opened.

The list also shows saved states, follow-up reviews and any active cycle. Before
export you see the file count and size before compression. The ZIP includes earlier
claims and quotes. Damaged history blocks export. Deletion also removes all saved
states and follow-up reviews.

- **Open** opens the project.
**Before sharing** check who may receive the archive. If a project already
contains statements and clarifications, the ZIP includes private texts and
withdrawn summaries. Open the local history explicitly in the status view.
For open questions the check sheet and PDF show the targets, their significance
and only expressly approved short wording. A new question version needs
separate approval. Approval for the earlier version remains valid until
withdrawn. If the basis changes before printing, output stops. Review the
current state and start output again. Existing files are unaffected.

- **Export** saves a ZIP archive of the project data and published review history, with a table of contents (`inhalt.json`) listing each file with size and SHA-256. It is named `ainalyxr-<project>-<date>.zip`. The ZIP is unencrypted. It copies no files from the reviewed directory. It contains the project path and may include test evidence, notes, code quotes and the full clarification history including withdrawn summaries. Private verdict drafts stay in the window. Catalogues of target environments are not included. In the desktop app you choose where to save it; in the browser it is handed over as a download.
- **Delete …** removes ainalyxr's folder of the project only, never the reviewed directory and never the catalogues. It asks first, says what will be deleted, and offers "Export first", "Delete for good" or "Do not delete". It cannot be undone. Deleting is refused while a call of that project runs.

Importing an exported package is not built.

**Close** in the top bar closes the open project and returns to the start page. ainalyxr keeps what it has stored. Closing is refused while a call is running.

## Languages and colour schemes

Both are set under "Settings …", along with the "Limit per run" that fills in the question before several calls (see [Limit per run](#limit-per-run)). They are stored in `settings.json` in ainalyxr's data folder, for the machine and not for a project.

### Language

ainalyxr speaks German and English. German is the default on a first start. One switch covers the interface, the desktop menu, the report, the service's messages and the prompts to a model, and so the language of the answers.

- The language can be switched only while no project is open. Before switching, ainalyxr says what follows.
- Immediately before handing the first prompt to the AI client, ainalyxr saves the project language permanently. If you cancel while waiting in the queue or loading the model, the language stays open. Once saved, it stays fixed even if no answer arrives.
- If another window has set a different language or the language cannot be saved, ainalyxr stops before sending the request. Opening a project activates its language. Closing it restores your chosen language.
- Stored answers, notes, reasons and catalogues are never translated. An answer in another language than the one shown is marked "answer in …, not translated".
- Identifiers (S1, DF2, SN3 …), stored values and the keys of the answer forms stay the same in every language, so a stored project reads the same after switching. That is also why prompts in English ask the model to keep the German keys of the answer form.

### Colour schemes

Five hues (Turquoise, Blue, Violet, Petrol, Classic), each light or dark or "as the system". The default is Petrol, as the system. A scheme colours the chrome and the accent, never meaning: an AI statement, a fact, a note, a warning and the target environment keep their own colours in every scheme. The viewer takes its colours from the same scheme. The report as PDF has its own fixed scheme.

## The data folder

ainalyxr keeps everything it stores in its data folder, `~/.ainalyxr` unless `AINALYXR_DATA` names another. The web host and the desktop app share it. ainalyxr writes nothing into a reviewed project.

| Path | Content |
| --- | --- |
| `settings.json` | language and colour scheme |
| `quota.json` | the last known quota of the clients |
| `codex/` | Codex's home of its own for ainalyxr, with its sign-in; ainalyxr does not read the sign-in |
| `kataloge/` | catalogue files of target environments, shared by all projects |
| `projects/verified/<id>/` | earlier Linux review confirmed under its original ID. The adjacent `<id>.json` records the assignment. Moving or restoring the folder may invalidate it. |
| `projects/<id>/.origin` | path of a new Linux review. Like the assignment record, excluded from the ZIP. |
| `projects/<id>/` | one folder per project; the id is derived from the project's path |

In a project's folder:

| Path | Content |
| --- | --- |
| `opened.json` | the project's path and when it was last opened |
| `besuch.json` | date and file hashes of the last successfully saved comparison baseline |
| `project.json` | path, scope, frame (threat assumption, target environment, position), default provider and model, bound language |
| `plan.json` | the plan of the triage |
| `overview.json` | the overview of the whole project |
| `parts/` | the overviews of the parts |
| `zusammenfassung/` | summaries of groups of a staged summary; not a result, never read back |
| `files/` | comments on files |
| `fixes.json` | work instructions for contradictions |
| `widersprueche.json` | contradictions you marked irrelevant, with reason, bound to files and overview |
| `classification.json` | answers and confirmations of the classification |
| `vorgabe.json` | which Markdown files are guidance (the AI's classification and your decisions), the split of the guidance and its acceptance |
| `review.json` | verdicts, findings, answers to check points (also per group of source files), outside evidence, current test evidence and the decision |
| `historie/objekte/` | review states and changes to the review, including earlier claims and quotes |
| `notes.json` | your notes |
| `rueckfragen.json` | follow-up questions to comments and findings with their answers, bound to the files sent |
| `verbrauch.json` | consumption per call |
| `laeufe.json` | runs that stopped at their limit; for check points in groups, with the points asked |
| `verworfen/` | discarded answers, unchanged |

The file names are the same in every language. If a stored file of the review, the split or the notes cannot be read, ainalyxr shows nothing of it and writes nothing over it; the message names the file. It never repairs a file.

Because answers and comments may quote the reviewed code, treat the data folder as you would treat the code.

## Target environment catalogue

A catalogue is a JSON file in `kataloge/`. It names the environment, who is responsible for it, version and description, and can:

- make points of the fixed catalogue mandatory (`pflicht`), each with a reason;
- add points of its own (`punkte`, ids EN1, EN2 …), mandatory or informing, each optionally with a rule ainalyxr compares without AI;
- in form 2, carry a picture of the environment (`umgebung`) with zones, nodes, services and routes;
- raise the coverage target for TE4 (`abdeckung`, a whole number from 80 to 100).

A catalogue only tightens. It has no way to switch a point off or make one less strict. Its rules are compared with what ainalyxr read; a comparison is no verdict, and "nothing found" is never "complied with". A malformed file is refused whole.

Your confirmation of S13 is bound to the file's content. When the file changes, S13 is open again, a laid-down classification no longer holds, and ainalyxr names what changed. When the file is gone, its points no longer count and the frame has to be set again.

The file format, the rules and the limits are described in [Target environment catalogue](target-environment-catalogue.md).

## Limits: what is not examined

ainalyxr names what it did not examine instead of leaving it out silently. These limits hold in general:

- **Nothing is executed.** No code of the reviewed project runs, no test either. There is no sandbox. Points that need a test (marked T) can only be evidenced from outside.
- **Name lists see four languages.** The lists for outward effects and secrets are written for Python, JavaScript, TypeScript and Java. In other languages they find nothing. A hit evidences the line, not the behaviour.
- **Imports are read for four languages.** Python, Java, TypeScript and JavaScript. Dynamic imports, calls by name, injection, reflection and events are not seen. Cycles (MI2) are only evidenced where every code file in scope is in such a language.
- **Network targets** are read only where an address with a scheme stands literally in the line. A network drive looks like a file and is not read as network.
- **Packages** are compared by name from the project files, ignoring case. Versions and what a package loads in turn are not compared. ainalyxr has no source for known vulnerabilities.
- **What is not read:** untracked files in a Git project, links, submodules, files outside the project, files above 2,000,000 bytes, binary files.
- **What is not in scope** goes to no model and is not described in the overview.
- **Triage** shows the project structure and may include code from guidance and build files.
- **A staged summary** sees contradictions between parts of different groups less well than one call.
- **Environment requirements.** The diagram stays local. Questions about EN and SN points include the wording of those points.
- **Roles and four eyes** are not built. At protection need high, ainalyxr says at every verdict that it cannot evidence them.
- **One person, one machine.** No team server.

## Troubleshooting

**"No connected agent was found. So no call is possible."** Install or start a client and use "Search again" in "AI and agents". In the desktop app, the search path comes from your login shell; a client installed in a place your login shell does not put on its path is not found. LM Studio appears only when its server answers.

**An agent reports that it is not signed in.** Run the command shown in "AI and agents" in a terminal, with the full path it gives. For Codex this includes `CODEX_HOME`, because ainalyxr runs Codex with a home of its own: a sign-in you made for Codex elsewhere does not apply.

**"Not sent: possible secrets in …"** ainalyxr found a pattern of a secret in what was to be sent. Exclude the file from scope, or, if you judge the places harmless, review the preview and choose “Send despite warning” for this request.

**"This does not fit into one call with …"** The estimate exceeds the model's context or answer limit. Choose one of the models the question names, narrow the scope, or run the triage so that the project is described in parts.

**"This model is not available at the moment."** Choose another or use "Search again" under "AI".

**"Not sent: this version of Codex offers the model tools that could not be switched off"** or **"which tools this version of Codex offers could not be determined"**. ainalyxr refuses to send through a Codex that could act. Use another provider until this is resolved.

**"The server does not answer. Start it in LM Studio, then search again."** Start the local server in LM Studio. A server that asks for a token is not supported.

**A catalogue is not offered.** The Frame lists unreadable files with the reason: an unknown key, a wrong type, an unknown point, a duplicate id, more than 256,000 bytes, not UTF-8, a link, or a fault in the picture. Only the first 50 files of the folder are read.

**"The file of the review is not readable"** (or of the split, or of the notes). ainalyxr shows nothing of it and does not overwrite it. The message names the file; restore it from a backup or an export.

**The language cannot be switched.** Close the project first. A project that has had a call to a model stays in its language.

**A project cannot be closed or deleted.** A call is running. Wait for it or cancel it under "Analyses".

**An answer was discarded.** The message names the reason and where the answer was laid down under `verworfen/`. ainalyxr does not use it. Ask again if you want a result.

**"No session. Please reload the page."** (browser) Reload the page; the service hands out a new session cookie with it.

**The port is in use.** Start the web host with another port in `AINALYXR_PORT`.

## Glossary

| Term | Meaning |
| --- | --- |
| AI statement | What a model said; always a claim |
| Analysis | One call to a model and its processing, shown under "Analyses" |
| Call | One request to a model |
| Check point | A point of the fixed catalogue, of a target environment, or a statement of the accepted guidance, judged by you |
| Check sheet | The list of points with verdicts, findings, what is missing and your decision |
| Cited place | File, lines and quote a model gives for a statement, checked by ainalyxr |
| Classification | S1 to S13 and three conditions; decides which points apply and are mandatory |
| Closing | The step with the release rule and your decision |
| Comment | A model's explanation of a file, between the lines |
| Confirm in bulk | Set "met" for every unremarkable point of a group at once |
| Consumption | Tokens a call used, as the client reported them |
| Contradiction | A place where fact, AI statement or guidance files do not fit together |
| Estimate | Tokens a call is expected to use, before it is sent |
| Evidence; outside evidence | What a verdict rests on; a result from outside ainalyxr, recorded as your statement |
| Fact | What ainalyxr read without AI |
| Finding | An AI statement about a check point with cited places, judged by you |
| Frame | Target environment and threat assumption; set before the first call |
| Gap | Something not read, or a statement missing in a guidance or an answer |
| Guidance, guidance file | What the project's guidance files say; the files in the root that steer an agent |
| Mandatory point | A point that must be met, not applicable or accepted as a residual risk for the release rule |
| Message | A note of the app about a failure, a refusal or a discarded answer |
| Note | Your own free text; never sent, never a finding |
| Overview | The model's answer to L1 to L8 |
| Part; remaining files | A piece of the project that fits into one call; the files in scope no planned part took |
| Picture of the environment | Zones, nodes, services and routes of your own target environment |
| Protection need | Normal or high (S10) |
| Quota | What a client says is left of its allowance |
| Release (of a place) | Your permission to send a place that matched a secret pattern, for one call |
| Release rule | Current qualifying verdicts for all mandatory points and no pending clarification or confirmation blocking “Allow use” in use, risks or the review plan |
| Report | The PDF of the review's state |
| Required state; origin of the requirement | What the guidance requires; who wrote the guidance (S11) |
| Route | In the picture, a connection from a node to a service on another node |
| Scope | The files that may go to a model and from which facts are read |
| Situation | A target environment built into ainalyxr; its points are a proposal |
| Stale | Resting on files that have changed since |
| Target environment | Where the software is to run |
| Threat assumption | AI errors only, or hostile source |
| Triage | A proposal for scope and parts based on structure and any guidance and build file text sent along |
| Verdict | Your judgement of a point (six) or a finding (five) |

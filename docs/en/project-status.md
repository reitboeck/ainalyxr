# Project status

[English](project-status.md) | [Deutsch](../de/projektstand.md)

**Source alpha `0.1.0-alpha.1` for one person on one machine.**
You can review a project from initial inspection to a reasoned decision.
Allow time to read cited code, ask questions and run tests outside
ainalyxr. Passing ainalyxr’s own acceptance tests establishes nothing
about the security or compliance of a project you review.

## What you can try

- **Without installation** you can work through the [workshop case](engineering/werkstatt/auftrag.md)
  on paper.
- **Practice · Kranich** in the app takes you through three releases and an
  optional [countercheck](user-guide.md#kranich). The interactive workshop is still pending.
- **Locally without a model** you can open a folder, inspect files and
  facts, work through the interview and record questions.
- **With a configured model** you can create the overview required for
  classification. [Check material and recipients](models-and-privacy.md) before sending.

## What has been checked

The [platform fixes](../../CHANGELOG.md) and protection of earlier Linux
reviews came after `f80a49d`. In an upgrade test we used that older version
to mix review data from two fictional projects. On Ubuntu on ARM64 and
under WSL 2 the updated service kept the old data locked. After separate
fresh starts, each new ZIP contained only its own project's data.

| System | Test environment |
| --- | --- |
| macOS 27.3 | Apple silicon, local |
| Windows 11 Pro | x64, local |
| Windows Server 2025 | x64, GitHub runner for the initial platform fixes |
| Ubuntu 22.04 and 24.04 | x64, GitHub runners with virtual displays. Electron needed a dedicated AppArmor profile on 24.04. |
| Ubuntu 24.04 under WSL 2 | x64, separate Linux file system, kernel shared with Docker Desktop |
| Ubuntu 24.10 | ARM64, virtual machine with its own kernel and a temporary AppArmor profile for Electron |

Each system ran the [source build](build-from-source.md), [tests](engineering/testing.md),
the service and desktop together, and desktop acceptance in English and
German including PDF content and ZIP export on Node.js 24.15.0 and 26.8.1.
Tests use stand-in model clients and supply save locations. Native dialog
interaction, real model accounts and learning outcomes remain unverified.
Other Linux distributions and Intel Macs have not been tested.
There are no prebuilt app downloads.

## What works

- frame with target environment (built-in situations or a catalogue of your own,
  with a picture of zones, nodes, services and routes) and threat assumption;
- triage without AI and with a model's plan, scope with a folder rule, analysis
  tools kept out of scope;
- overview with eight fixed questions, overviews of parts, summaries in stages for
  projects that do not fit one call, contradictions and work instructions for them;
- classification with thirteen questions and further conditions, pre-set with
  their origin and confirmed by you;
- 41 fixed check points, guidance statements as check points (GD1 …), target
  environment points (EN …), AI questions per point or in rounds, per group of
  source files for projects that do not fit one call, findings with
  checked cited places, bulk confirmation of the unremarkable, the release rule and
  your decision;
- [44 help topics](user-guide.md#help-with-a-check-question) covering the fixed points, GD0 and the two groups of custom points, separate private notes and reportable reasons, an optional review at closing
- questions affecting the frame, classification and verdicts, sharing rules and test evidence per check point
- [counterchecks of individual findings](user-guide.md#request-a-countercheck), five fields per new AI finding and reasons for “does not hold” and “irrelevant”
- named review states, automatic states at closing decisions and finding history
  under [Status](user-guide.md#review-states-and-finding-history)
- [follow-up reviews](user-guide.md#follow-up-review) with a fixed reference, manual checks, associations and confirmed fixes
- results by cycle in the overview, check sheet and PDF, including pending associations and gaps in coverage
- [review state comparison](user-guide.md#compare-review-states) with impact on the review
  and a read-only line comparison from local Git or another folder
- viewer with AI comments between the lines, follow-up questions to a comment or a
  finding, notes, report as PDF, export and delete of ainalyxr's data;
- English and German, colour schemes light and dark;
- clients: Claude Code, Codex CLI, LM Studio; at most two calls at once; quota of
  Codex; a check of the estimate against the model's limits before sending; a
  consumption limit per run, with stopping and resuming.

## Provisional estimates

- **The input estimate for Codex** is scaled by kind of material from a small number
  of measured calls. Estimates for other clients come from earlier measurements. An
  estimate is an estimate; the consumption actually reported is recorded per call.

## Not built

- **Running project code** is excluded by design, also in future: no sandbox, no test
  runs. Nothing of a reviewed project is executed or started.
- **Language servers.** ainalyxr reads without AI through fixed name lists and simple
  parsing.
- **Roles and four eyes.** At high protection need the release rule reports roles as
  "not evidenced"; one person reviews and decides.
- **Deselecting a mandatory point.**
- **A team server** with sign-in. ainalyxr runs for one person on one machine.
- **Keychain.** ainalyxr stores no secrets of its own.
- **Importing an exported package.**
- **App distribution.** Local packaging on a Mac still leaves signing for distribution and notarisation open.

## Known limits

- The name lists for outward effects are written for Python, JavaScript, TypeScript
  and Java. In other languages they find nothing, and the app says so.
- Source that is not UTF-8 is read as Latin-1 and named as such; other code pages
  are not recognised.
- During a call, Claude Code reports progress. Codex and LM Studio do not; the app
  shows activity, step and time.
- An overview made in stages sees contradictions between parts of different groups
  less well than one made in a single call. The overview says it was made in stages.
- The secret patterns are fixed. A secret that matches no pattern is not held back.

## What may change

File formats of the stored data and of target-environment catalogues carry version
numbers, but there is no promise yet that data of an older build stays readable.
Check points, prompts and answer forms may still change. Results bound to a prompt
version say so in the report.

The [changelog](../../CHANGELOG.md) covers each version.
The [roadmap](../../ROADMAP.md) explains the questions we’re working on.
See the [engineering TODO](engineering/TODO.md) for details.
An entry there is not a promise.

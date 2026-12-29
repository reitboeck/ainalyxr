# Counterchecks and acceptance

[English](countercheck.md) | [Deutsch](../../de/technik/gegenpruefung.md)

25 December 2026. [Decision 98](decisions.md#98-finding-format-and-counterchecks)
clarifies two requests from decision 72. The [user guide](../user-guide.md#request-a-countercheck)
describes the workflow. Rounds follow decision 84. How “one kind of defect per call”
should affect these rounds and their cost remains open.

## One finding, four separate questions

| Question | Source | Limit |
| --- | --- | --- |
| How did the call end? | Job and history revision | Cancellation, failure or a late answer never count as a search that found no counterevidence. |
| What is supported? | Citation in the text sent | A matching quote verifies the wording. The reviewer determines whether it contradicts the claim. |
| What work was done? | Association, manual check and fix | A countercheck cannot replace a manual check or lift a block. |
| Who decided? | Judgement on each observation, with a reason for “does not hold” and “irrelevant” | Point verdicts and closing decisions follow their own rules. |

The five new fields belong to the initial AI claim. Later answers leave them intact.
Each countercheck attempt has its own revision. On failure, discarded content stays
outside the history. The app shows attempts at the finding and in the history. The
cycle result contains the last attempt available in time for that cycle. Late answers
remain in the history. The ZIP includes
the corresponding history objects.

## Selection and validity

- `POST /api/challenge/ask` selects material by finding id and check point. The app
  receives the list of files, truncations, omissions, estimate and a confirmation
  key. It cannot supply files, prompt or outcome.
- Whole questions use code and guidance in the current scope. For a group, membership
  must be established from the original answer. Other paths are listed. DO1 and DO2
  receive selected documentation and accepted behaviour requirements. UB1 to UB3
  receive the accepted requirements. Judgements, outside evidence, notes and earlier
  discussions are excluded.
- After confirmation, `POST /api/challenge` rechecks the project, revision, basis,
  file versions and material. Normal model limits and checks for potential secrets
  apply. The answer is checked against the actual text sent. The only possible
  outcomes are `widerspruch`, `kein_gegenbeleg` and `unklar`.
- When storing the result, the service checks the basis again and reads the history
  since the call began. Even if an entire follow-up review started and ended in the
  meantime, the result stays historical. A later change of criterion, scope or files
  sent makes the attempt inapplicable to the current review.

**Pending confirmation.** Currently a changed criterion, an untraceable group or
stale citations prevent the countercheck. A hint taken from a comment uses only the
current original file. Only `ok` and `ok_multiline` count as quotes at the cited
lines. As for other citations the comparison normalises whitespace. Matches at
other lines remain visible with a warning.

## Acceptance of the five stages

These tests use invented data and the stand-in client where needed. Run the
additional checks individually after `pnpm build`.

| Test | Observation |
| --- | --- |
| [Upgrade](../../../apps/service/test/upgrade.ts) | A separately built service from `1c43114` creates the old data. Opening leaves the file untouched. The first write preserves the previous basis. Finding id, judgement and decision remain readable. Both an already open and a restarted old reader refuse writes. |
| [A through D](../../../apps/service/test/review.test.ts) | A records the finding, B the fix, C a confirmed recurrence and D the changed guidance and another fix. Earlier results survive reopening unchanged. |
| [Two processes](../../../apps/service/test/review-hosts.ts) | The desktop application logic and a separate web service on `127.0.0.1` write against the same revision. One write succeeds. After refresh the second host can save its state. Both read the same result. |
| [Large history](../../../apps/service/test/review-volume.ts) | 16 states with 3,000 existing findings. All remain in the cycle and report. Three summary calculations took 151, 148 and 152 ms before the change and 67, 68 and 62 ms in the final run with 358 MiB peak process memory. |
| [Desktop](../../../apps/desktop/test/acceptance.ts) | `pnpm test:acceptance` checks German and English in Electron and extracts PDF text. Cases cover separate confirmation, mandatory reasons, changes to catalogue rules and guidance, selection of earlier results and line comparison. |

`node apps/service/test/upgrade.ts /path/to/old/build` takes the root of a separately
built earlier version of ainalyxr including its stand-in client. The other runs only
need `node apps/service/test/review-hosts.ts` and `node apps/service/test/review-volume.ts`.

Timings cover service computation on one machine. They give no guarantee for UI or
PDF performance or many new candidate associations at a single point. The two-process
test uses the desktop interface directly. Manual testing in two simultaneous windows,
upgrades of installed packages and the quality of real model answers remain untested.

## Architecture assessment

Shared core evaluation keeps the current review distinct from a saved outcome.
The journal establishes ordering even on identical file versions. The acceptance
test with a complete intervening cycle demonstrated why comparing two cycle ids alone
is insufficient. Another test keeps earlier confirmed findings on the sheet as long
as they block a point.

The core indexes possible associations by check point and tracks unresolved references
in a set. Long lists of findings start with 40 rows and allow more to be displayed.
Print includes all results. Many new observations at one point can still produce
many candidates.

**Implemented.** The [service modules](architecture.md#appsservice) separate file
access, question preparation and completion checks. `project.ts` coordinates calls
and retains the approval checks. The public interfaces used by both hosts and the
stored review format are unchanged.

Report assembly, job management, usage and resumption each have their own module.
The [tests for concurrent jobs and reports](testing.md#jobs-and-reports) include
changes made in a second window.

The app and service use [shared interface types](architecture.md#shared-interface-types)
for history and jobs. [The type check](testing.md#interfaces) runs as part of `pnpm test`.

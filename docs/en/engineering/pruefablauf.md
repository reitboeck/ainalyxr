# Where does a review assume prior knowledge?

[English](pruefablauf.md) | [Deutsch](../../de/technik/pruefablauf.md)

**Stage 1 · Assessment at `cb7c33e`.** The sources were the guide, German interface
texts, navigation, review questions and decision logic. The perspective is that
of developers who can read code and are assessing a whole project for the first
time. No user test was observed. The possible mistakes are hypotheses. Their
frequency is unknown. The last column describes what the
[review support concept](pruefunterstuetzung.md) aims to teach.

## The most important gaps

1. **Before the first dispatch** the app names the recipient, material and
   possible secrets. Permission to share that specific material has to be
   established outside the code. Even triage includes text.
2. **When selecting the standard**, one wrong answer can hide entire areas of
   review. Answering “no” to S5 removes DS1 and DS3, for instance. An explanation
   on DS3 will never reach this reviewer.
3. **When judging**, a correct quote, a plausible explanation and sufficient
   evidence can look equally convincing. TE3 illustrates a verifiable gap.
   The reviewer can record a test result, but can mark the point as met without
   an entry. This also applies to the ten other T points.
4. **At closing**, justified exceptions and accepted residual risks count
   towards the rule. Reviewers need to explain how these differ from demonstrated
   compliance and understand their own authority.

The existing bar already leads to the next task. The largest gap is between
reaching a page and making a reasoned decision there. Decisions on dispatch,
scope, the standard, verdicts and closing therefore take priority over more
navigation.

## From first opening to sharing results

The numbers are for reference. Files, notes and review states are also available
along the way. These rows impose no additional sequence.

### Getting started and setting the frame

| No. | Available today | Possible misconception | What the reviewer should learn to do |
| --- | --- | --- | --- |
| 01 | Start page, handbook, next step | Clicking through everything completes an audit. | Describe the assignment, personal authority and limits of static review in one's own words. |
| 02 | Agents, model choice and settings | A locally installed client processes everything on this machine. | Distinguish the client, model, actual destination and permitted data. Ask the operator about unknown settings. |
| 03 | Project directory, files read, gaps and Git state | The opened folder contains the whole deployed system. | Compare what ships with nested projects, generated files and missing deployment configuration. |
| 04 | Frame, built-in situations SN1–SN5, custom EN catalogues, unknown environment | “Internal” describes every permitted connection. | Establish users, systems and permitted routes with operations. State what cannot be concluded when the target is unknown. |
| 05 | Position in the environment picture and comparison with names in code | No red warning means every route is allowed. | Compare an observed route with a specific rule and identify indirect or unknown routes. |
| 06 | Threat assumption and effects | Commissioning the AI makes the origin of every contribution trustworthy. | Explain provenance, outside contributions, limits of knowledge and the effect of S12 on NA3, SE4 and SC2. |
| 07 | Preview, prompt, estimate, model limits and possible secrets | Fitting within limits and finding no secrets means sending is permitted. | Check material, recipient, permission and cost separately. Continue locally if permission is unclear. |

### Scope and understanding the project

| No. | Available today | Possible misconception | What the reviewer should learn to do |
| --- | --- | --- | --- |
| 08 | Optional triage with structure, guidance and build excerpts | “No source code” means “nothing confidential”. | Inspect names and excerpts before the first call and skip triage when appropriate. |
| 09 | Plan, scope, tools, nested projects and stale plan warning | A proposed exclusion is safe. | Explain whether an excluded directory belongs to the product and how exclusion affects coverage and later adoption. |
| 10 | Overview in parts, synthesis and run limits | A finished synthesis covers every part. | Identify pending, discarded, stopped and truncated inputs. Check the basis and remaining effort before resuming. |
| 11 | L1–L3 covering purpose, functions and components | The described purpose is the binding requirement. | Trace one function from the requirement through its entry point to an observed location. |
| 12 | L4–L6 covering structure, layers, components and imports | A forbidden import proves an architectural defect. | Check the layer rule, model assignment and actual import separately. Explain the limits of language support. |
| 13 | L7–L8 covering relationships and outward effects | Every possible runtime route is known. | Trace an input, transitions and destination, marking any gaps. |
| 14 | Contradictions, marks and work instructions | An AI proposal is an approved change request. | Separate claim, evidence and relevance. Check currency, context and excerpts before sharing. |
| 15 | Viewer, locations, comments, notes and follow-ups | A second explanation of the same location is independent confirmation. | Explain what the quote establishes and what context is missing. Distinguish notes, AI follow-ups, counterchecks and human clarification. |

### Classification and standard

| No. | Available today | Possible misconception | What the reviewer should learn to do |
| --- | --- | --- | --- |
| 16 | S1–S3, software type and connections | An application with a UI is always just a client. | Explain who initiates and who accepts a connection in a real operation. Check incoming and outgoing routes separately. |
| 17 | S4–S5, secrets and persistent data | No database or password field means neither exists. | Consider tokens, logs, files and local stores. Distinguish sensitive data from credentials. Check the effect of answering no. |
| 18 | S6–S8, program starts, concurrency and packages | A background task is irrelevant to the UI review. | Trace processes, concurrent changes and dependencies across project boundaries. Explain the limits of a search with no hits. |
| 19 | S9, S12 and S13 from the frame | Description, threat assumption and binding catalogue are interchangeable. | Explain deployment, assumptions about origin and agreed rules separately. Resolve conflicts in the frame. |
| 20 | S10, provisional counts using normal | Normal is the app's considered recommendation. | Describe consequences of disclosure, wrong data and outages. Identify policy and decision maker. Explain roles for high protection need. |
| 21 | S11, origin of requirements | A convincing AI document is automatically authoritative. | Distinguish authorship, assignment and acceptance. Explain limits when origin is unknown. |
| 22 | Further conditions on tests, separation and exclusions | A test folder proves effective tests. Missing keywords rule out a requirement. | Check test contents and original wording to identify applicable TE points, LY1 and UB3. |
| 23 | GD0, Markdown selection, AI decomposition and quote checks | The longest document or the AI selection suffices as the standard. | Confirm authoritative source and version with the owner. Look for missing requirements and conflicts in the original. |
| 24 | Statement kind, essential behaviour, removal, acceptance and GD points | Ticking any behaviour as essential solves the problem. | Ask which missing behaviour would defeat the assignment. Justify all such choices and distinguish acceptance from the GD0 verdict. |

### Finding, verdict and decision

| No. | Available today | Possible misconception | What the reviewer should learn to do |
| --- | --- | --- | --- |
| 25 | Point plan, mandatory reason, criterion and evidence type | Informational points do not matter. AI can answer every question. | Explain applicability, obligation and source of evidence separately. Keep questions outside the mandatory list visible too. |
| 26 | Individual checks, rounds and file groups | No deviation in one group clears the whole point. | Identify reviewed files and outstanding groups. Trace transitions between groups. |
| 27 | B numbers, locations, assumptions, countercheck and finding verdict | A verified quote confirms the conclusion. Two models can vote. | Check claim and counterevidence against the same standard. Distinguish uncertainty from false, irrelevant and needs a test. |
| 28 | External evidence, notes and test requirement | A test file, verbal assurance or old passing run suffices. | Name source, state, result, scope and limits. Request appropriate evidence from its owner. |
| 29 | Six point verdicts, automatic evidence and bulk confirmation | Automatic evidence validates the architecture. Settling one finding settles the point. | Check remaining evidence and open questions. Explain which imports the MI2 reading covers. |
| 30 | Not applicable, residual risk accepted and reasons | Lack of expertise justifies an exception. | Explain the missing prerequisite or the remaining danger, impact and authority to accept it. Leave open if unsure. |
| 31 | Release rule, roles, may go, may not go, undecided | Meeting the rule authorises deployment. | Report result, scope, unproven roles, exceptions and release authority separately. |
| 32 | Check sheet, PDF, agent text, ZIP and deletion | An export without full source files is freely shareable. | Inspect quotes, notes and sensitive content for each output. Identify recipient and necessary excerpt. Distinguish deletion from closing. |

### Returning and reviewing again

| No. | Available today | Possible misconception | What the reviewer should learn to do |
| --- | --- | --- | --- |
| 33 | Status, last saved visit, project and note conflicts | Changed means since the last release. | Recognise comparison date and missing baseline. Preserve drafts and inspect concurrent changes. |
| 34 | Named and automatic states, file and line comparison | A state contains all previous source and pending answers. | Read a state with gaps. Use old lines only from matching Git or comparison folder content. |
| 35 | Mapping, recheck, recurrence and confirmed fix | A missing finding is fixed. A similar finding is identical. | Distinguish identity and observation, document search and limits. Justify a fix with current evidence and judge the point again. |
| 36 | Active cycle, historical conclusion and current state | The earlier decision applies again automatically. | Check carried verdicts. Report historical result, current questions and pending new decision separately. |

## Knowledge assumed by the catalogue

This table maps the [catalogue](catalogue.md) to the skills it assumes. The
examples of evidence illustrate learning needs. They add no criteria and do not
constitute finished lessons for individual points.

| Points | What the reviewer needs to distinguish or trace | Where to start if uncertain |
| --- | --- | --- |
| GD0, GD1 … | Assignment, accepted standard, implementation and excluded requirements | Owner of the assignment and original version |
| CX1, CX2 | Users and neighbours, permitted and observed communication in both directions | System context and operator |
| MA1, MA2 | Structure, coupling and dependencies on other services | Architectural requirement and one real operation |
| MI1, MI2, MI3 | Responsibility, direction, cycles and publicly used interfaces | Component with callers and actual imports |
| NA1, NA2, NA3 | Function responsibility, tool coverage and indirect calls | Stated task, analysis report and known entry points |
| LY1, LY2 | Required separation and actual bypass of an interface | Layer rule and call path |
| DS1, DS2, DS3 | Storage, protection, retention and actual removal of affected copies | Data owner, operations, rule and evidence |
| DF1, DF2, DF3 | Origin, processing, destination, input checks and unintended outputs | Trace one field through success and error paths |
| RE1, RE2, RE3, RE4, RE5 | Outages, error handling, concurrency, limits, startup and shutdown | Expected state before and after disruption, external test results |
| SE1, SE2, SE3, SE4 | Identity, permission, trust transitions, choice of mechanisms and risky operations | Access rule, actual enforcement and application security expertise |
| SC1, SC2, SC3 | Need for package, resolved version and dated vulnerability assessment | Package inventory, pinned version and external assessment of this state |
| TE1, TE2, TE3, TE4, TE5, TE6 | Mapping, assertions, run, measurement, fault detection and boundary cases | Requirement, expected result and test report tied to a state |
| UB1, UB2, UB3 | Missing traceability to the assignment, additional capability and expressly prohibited behaviour | Trace backwards from code to accepted requirements |
| DO1, DO2 | Missing description and inaccurate promise | Compare product and documentation in both directions |
| SN1, SN2, SN3, SN4, SN5, EN … | No network use, inputs, allowed destinations, sign-in, transport and custom environment rules | Owner of the actual environment and current catalogue version |

**Compliance across topics.** SC3 concerns known high-severity vulnerabilities.
Licensing questions,
organisational approvals and binding retention periods need a named source and
owner. General advice adds no catalogue obligation. Identify the limits of the
review wherever a standard is missing.

## Sources for the assessment

| Rows | Sources |
| --- | --- |
| 01–07 | [Navigation](../../../apps/ui/src/app/next.ts), [frame](../../../apps/ui/src/app/frame.component.ts), [models and data](../models-and-privacy.md), decisions 20, 23, 28, 58, 71, 105 |
| 08–15 | [Guide](../user-guide.md), [overview](../../../apps/ui/src/app/overview.component.ts), decisions 54, 62, 89–91, 93, 99, 101–102 |
| 16–24 | [Classification](../../../packages/core/src/classification.ts), [essential behaviour hints in German](../../../apps/ui/src/app/i18n/de/split.ts), decisions 24, 69, 83, 86, 100 |
| 25–31 | [Questions and criteria](../../../packages/core/src/texts/en/review.ts), [point view](../../../apps/ui/src/app/review.component.ts) and [verdict logic](../../../packages/core/src/review.ts), decisions 36, 67, 87, 92, 98 |
| 32–36 | [Review states and findings](review-states.md), [dependencies](dependency-matrix.md), decisions 31, 33, 75, 81, 94–97, 103–104 |

Numbers refer to the [decision record](decisions.md). To verify row 28, compare
the T point list, the display of `p.outside`, the condition on the button for
“met” and the `verdict` branch in `changedReview`. A missing entry leaves open
whether the reviewer actually saw a test result outside the app.

# How ainalyxr should support reviewers

[English](pruefunterstuetzung.md) | [Deutsch](../../de/technik/pruefunterstuetzung.md)

**Stage 2 · Review and teaching concept, 26 December 2026.**
The [assessment](pruefablauf.md) describes the starting point. [Decision 106](decisions.md#106-subject-guidance-during-review) sets the boundaries. The flows, wording
and examples below are proposals for further design. The [architecture](pruefunterstuetzung-architektur.md) describes the implemented topics.

## What reviewers should learn

By the end of a review, reviewers should be able to explain to someone else
what the system is meant to do, what they examined, what supports their verdict
and where their knowledge ends. Recognising a gap and putting an answerable
question to the right person is a valuable part of reviewing.

The guided path assumes the ability to open a file, read a function and follow
a simple call. Terms such as coupling, trust boundary and retention period are
explained at the decision that needs them. People without technical knowledge
can gather information on use, responsibilities and requirements and pass on
questions. This confers no authority to make technical judgements. Experienced
developers may need the same help on unfamiliar subjects.

### Understand, learn and apply

[Decision 108](decisions.md#108-understand-learn-and-apply) organises
support by the reviewer's need. **Understand** explains briefly at the
question, **Learn** explores a fictional example and **Apply** leads to
evidence in the project and back. Each level can be accessed separately.
“Apply” initially uses existing material and follow-up questions. It works
without a new call.

### From orientation to independent judgement

| Situation | Support | Outcome in the reviewer's words |
| --- | --- | --- |
| I cannot find the next step. | Use the existing bar with the reason and prerequisite. | “First I need to know where it will run.” |
| I do not understand the term. | Brief explanation and a familiar operation available locally. | “I can identify who makes decisions about which data.” |
| I do not know where to start. | Lead from the operation to a file, requirement or responsible person. | “This is where I look for enforcement of the rule.” |
| I cannot assess the result. | Compare adequate evidence with plausible but insufficient evidence. | “This location shows one call. The error path is missing.” |
| I lack essential information. | Record a precise question and offer independent work. | “Operations needs to show the state after cancellation for this version.” |

Offer guidance for the first project. Reviewers can skip it, resume later and
expand topics individually. No placement test, permanent experience profile
or tracking of reading time. Opening or closing help never confirms, judges,
sends or completes anything. The standard stays the same for everyone.

## Start locally

Before the first model question, use plain language to interview the reviewer.
An answer can be a known detail, an assumption or an open question. Check
assumptions explicitly before using them. Keep examples out of answer fields.
Never request personal data or real secrets as practice material.

| Interview question | Optional follow-up | What the answer helps establish |
| --- | --- | --- |
| What should someone be able to accomplish with the product? | How would they know it failed its purpose? What must it never do? | Assignment, S1, origin of requirements, later GD0 and UB |
| Who uses it, where does it run and who operates it? | Which other systems supply or receive data? Who knows the real deployment? | Target environment, system boundaries, S2, S3, S9 and S13 |
| Where did the program, contributions and requirements come from? | Who reviewed or authorised them? Which parts have unknown origins? | Threat assumption, S11 and S12 |
| What remains after closing? | Consider files, logs, caches and copies. What access is needed? | Questions to investigate for S4 and S5 |
| What would happen if outsiders could read data, records were wrong or the service went down? | Who would be affected, for how long and what could be reversed? Is there an existing classification? | Basis for S10, authority for risk and release |
| Who may receive which materials? | What rule covers this recipient and content? Who can decide if unclear? | Before triage, further model questions and sharing a report |

The summary distinguishes personal statements, assumptions and unresolved
questions. The reviewer decides at the relevant step. The interview does not
fill in the frame or classification or change existing source-based suggestions
in classification. Compare discrepancies between a statement and a location
read from the project side by side. Neither a job title nor a score determines
the protection need.

**Example branch.** “Only on my machine” describes intended use. The project
contains a possible connection to another system. The reviewer checks who
initiates it, for what purpose and to which destination. If the destination
remains unclear, the reviewer can read files locally, note the location and
ask the operator. There is no need to guess “no”. The existing “unknown” target
environment is an explicit choice with limited implications. It does not settle
permission to share data with a model provider.

## How a first review could unfold

A developer built an order management application for a small team. The aim
is to prepare a handover to operations. Someone else has release authority.

1. **Understand the setting.** The developer records who may read and change
   orders. All they know about deployment is that the application will run
   internally. They ask which services are allowed and who is responsible.
2. **Start locally.** In the file list they find a file for sending status
   notifications. Until the recipient of model requests is clear they stick
   to local reading. They investigate the application's potential connection
   independently.
3. **Check assumptions.** After clarification and explicit confirmation of
   the necessary calls, they compare the overview with a function in the code.
   The application stores a notification history. Their assumption that only
   orders persist was incomplete. They include the additional store in
   classification.
4. **Ask a verifiable question.** “Who can show when the deployed version
   removes notification history and which copies this covers?” The question
   names both the subject and the evidence needed. The affected verdict
   remains open until the question is resolved.
5. **Hand over.** The developer continues with independent points. The
   responsible person receives an approved excerpt with the review state,
   open question and its effect. The developer leaves the decision pending.

Learning shows in the corrected assumption and more precise request for
evidence. The unresolved question is part of the result.

## Structure of a lesson

A short introduction leads to the pending decision. Deeper explanations can be
opened individually. Reviewers should always be able to return to the relevant
line or question.

| Part | Content and quality criterion |
| --- | --- |
| Decision | One plain-language question. What depends on the answer? Which points might disappear? |
| Term and purpose | Introduce the term once. Explain the mechanism and a concrete consequence. |
| Example and counterexample | Use the same small invented situation twice. Change one assumption that alters the conclusion. Never invent project facts. |
| Path through the project | Give a starting point, the next observations and a sensible stopping point. Identify any missing basis. |
| Evidence and countercheck | Explain what the observation supports, what other explanation fits and which additional source distinguishes them. |
| Own decision | Help express scope, reasoning and remaining uncertainty. No prewritten agreement. |
| Outside help | Name the expertise needed, specific question and expected form of a reliable answer. |
| Transfer | Offer a similar case with a changed condition. The reviewer explains what to examine differently. |

**Example change of perspective.** A program keeps a list of open orders. The
list is empty after closing. In a second case, the program restores it from a
file on startup. The difference illustrates persistence. The empty list in the
first case still says nothing about logs. The next step is to look for other
stores. Ask what changes if another service keeps the list for the program.

Editorial guidance calls for short sentences, the same identifiers in both
languages, separate indications of general knowledge and project observations,
and a subject review. Each lesson states its catalogue reference and revision.
Purely editorial improvements leave previous verdicts intact. Changes to the
standard follow the existing [validity rules](dependency-matrix.md).

## When personal knowledge runs out

| Situation | Useful next step | Effect on the review |
| --- | --- | --- |
| “What does this term mean?” | Explain locally and illustrate with a counterexample. | No effect on state. |
| “Why did ainalyxr mark this location?” | Show origin, search rule and limits. | The hit remains an observation. |
| “How did the model reach this conclusion?” | Read claim and locations. Optionally ask a follow-up or request a countercheck. | Each new model question needs confirmation. Its answer remains a claim. |
| “We do not know which rule applies.” | Record the source of doubt, affected decision and expertise needed. | A decisive gap precludes “met” on the affected point. |
| “We know the rule but lack evidence.” | Identify the evidence needed and its scope. | Recording a question provides no evidence. |
| “I have no authority to accept this risk.” | Identify the responsible person and pending decision. | No implicit exception. Work on independent points can continue. |

### One question, several effects

Proposed handover to another person. A substantive question identifies a specific
unknown, why it arose, the state, affected choices or points, required expertise
and expected evidence. A note remains free text. Turning it into a substantive
question takes an explicit step. Before classification a question can already
concern the frame or a classification row. Later the reviewer checks which
points actually depend on the answer.

> **Example** An application writes work orders to a file. They disappear
> from the screen when the application closes. Whether operations retains other
> copies is unclear. The question is which copies exist in this deployment and
> who can provide evidence of their retention.

The known file suffices to establish that data persists. The question can be
decisive for a complete inventory of stores. It is irrelevant to the number of
interfaces of a component. An answer covering the main store leaves the question
about copies open. Someone who can answer only part of it should be able to
narrow the remaining question.

### Effect on existing and future verdicts

| Event | Proposed effect |
| --- | --- |
| Opening help, writing a note or asking for an explanation | No change to verdicts. |
| A question concerns only part of a project | Show effects per affected point. Other work can proceed. |
| At least one decisive question remains open | “Met” is unavailable on the affected point, including bulk confirmation. The question does not establish a failure. |
| An earlier “met” loses its basis | Preserve the earlier verdict as superseded and stop counting it. A closing decision relying on it requires a new decision. |
| An informational point is affected | The question stays visible. The point remains informational. The question alone imposes no general block on “may go”. |
| Not applicable or residual risk accepted | Existing requirements for reasons remain. An exception leaves the uncertainty visible and does not answer the question. |
| Last decisive question resolved | The reviewer assesses evidence and judges again. Independent barriers such as confirmed findings remain. |
| New version or review cycle | Check that the answer applies to the state and standard. Preserve the view at the time in frozen states and earlier cycles. |

**Example over time.** A mandatory point was met and supported “may go”. A new
decisive question concerns this point. The old decision remains visible in the
saved state. The present review lacks support. A specialist provides information.
The reviewer checks its scope. Only after clarification and a fresh verdict
can the rule hold again. A new closing decision is still pending.

### Four questions before judging

- **Does the requirement apply?** For “not applicable”, identify the absent
  prerequisite and the basis for that conclusion. Leave uncertainty about the
  prerequisite open.
- **What do I know?** Compare the required property, examined scope and current
  evidence. Identify counterexamples and unexamined paths.
- **What remains unclear?** Distinguish missing information, a missing test and
  an observed deviation.
- **Who can decide?** For residual risk clarify the remaining danger, potential
  impact, reason for acceptance and authority. The warning on roles for high
  protection need remains. A local entry cannot demonstrate a second review.

## Learning material, project information and sharing

All editorial background knowledge is available locally without a model. A full
review can still require a model. For instance, GD0 currently needs AI to split
guidance. At these boundaries explain what reviewers can prepare locally and why
the next step is pending.

Use existing, current locations first for project context. An existing AI
follow-up remains a separate action with a visible preview of material,
recipient, model, estimate and limits. No call without confirmation. No automatic
inclusion of interviews, substantive questions or private notes. An answer cannot
replace specialist information or a finding or point verdict. Existing rules
for secrets, stale inputs, discarded answers and language binding remain.
The reviewed project is never executed.

| Output | Content relating to clarifications |
| --- | --- |
| Local history | Preserve original question, state, significance, information received, remaining gaps and reasons for changes. |
| Check sheet and PDF | Identify affected points and consequences. Only include explicitly released short wording. Effects stay visible without that wording. |
| Explicit project ZIP export | Include full history. Explain sensitive content and the difference from a PDF before sharing. |
| Sharing with specialists | Prepare a focused question the recipient can understand. The reviewer chooses material and recipient and shares it personally. |
| Model question or instructions for an agent | No automatic sharing. Permission for a report grants no permission for a model call. |

Under decision 108 approval applies to the exact wording. Changed short text
requires new approval. New output for an earlier review can only include short
wording approved today. Affected points and consequences remain visible
without approval.

## Evidence, sharing and responsibility

[Decision 107](decisions.md#107-test-evidence-sharing-and-substantive-questions)
supplements decision 106. The following rules are agreed for the concept.
C implements questions and sharing rules. D implements structured test evidence under decision 111.

1. **Test evidence.** For DS2, DS3, DF2, DF3, RE1, RE3, RE4, RE5, SE1, TE3
   and TE4 require source, state tested and result before a new “met”.
   Preserve earlier verdicts without demonstrable details as unverified
   and reassess them before reuse. An entry records the reviewer's statement.
   The reviewer must still judge whether the test answers the question.
   Generic free text or a file list alone cannot establish that. When source
   and tested state are shared, each point needs its own scope, result and
   explicit assessment of sufficiency by the reviewer (108).
2. **Permission to share.** If permission is explicitly denied or unresolved,
   hold only the affected dispatch. Local reading and clarification can
   continue. Confirmation of each call and any release of possible secrets
   remain separate steps. Silence provides no evidence of organisational
   permission.
3. **Responsibility for questions.** The reviewer determines significance for
   each affected point. Resolution or downgrading requires a reason and evidence
   where relevant. A model answer alone resolves no question. Downgrading
   never automatically reinstates a superseded verdict.

## How to check learning later

Proposed exercise with invented material. First ask participants to explain
their approach unaided. Then let them use the explanation and solve a similar
case with one condition changed. Record which decisions they can justify, what
evidence they cite, where they are unsure and when they ask for assistance.

| Task | Observable learning outcome |
| --- | --- |
| A locally started client has an unknown destination. | The participant distinguishes storage location and recipient, holds dispatch and knows where to continue. |
| A second project has no database but retains a log file. | They check S5 against the actual store and can name the effects on DS1 and DS3. |
| Several behavioural requirements are available at GD0. | They justify choices against the assignment even when ticking a single box would already enable acceptance. |
| A quote matches but the conclusion is contested. | They identify another explanation and the evidence that would distinguish the two. |
| A passing test report covers a different version. | They identify the gap, seek a matching state and distinguish uncertainty from a failed test. |
| A decisive question arises after closing. | They explain what stays historical and what needs fresh judgement. They recognise wording intended for others in the report. |

A fast sequence of confirmations does not show learning. A reasoned choice to
leave a point open can be correct. In particular record unjustified approvals,
unjustified rejections and the difference between explaining a decision
independently and repeating the help text.

**Scope.** The [five examples in stage 3](pruefbeispiele.md) illustrate the
design for MI3, SE2, DS3, RE1 and UB2. The [stage 4 architecture](pruefunterstuetzung-architektur.md)
describes integration. [Stage 5](decisions.md#112-guidance-for-the-whole-catalogue-and-user-evaluation)
expands guidance. Six task pairs and separate facilitator notes are
available for later [evaluation](erprobung.md).

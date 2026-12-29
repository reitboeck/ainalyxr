# Practice projects and reasoned verdicts

[English](uebungsmodus.md) | [Deutsch](../../de/technik/uebungsmodus.md)

**Concept dated 27 December 2026. Stage B is available in real projects.** The
[catalogue](catalogue.md) and [decisions](decisions.md) govern reviews.
This proposal connects [review support](pruefunterstuetzung.md) to a whole
case. The [architecture](uebungsmodus-architektur.md) describes the
proposed boundaries, data flows and acceptance criteria.

The [workshop review path](werkstatt/pruefweg.md) describes the optional introduction under decision 123. Kranich has been available as a separate in-depth exercise since decision 120. The complete workshop is a proposal.

## Agreed scope

[Decision 114](decisions.md#114-practice-mode-and-verdict-support) sets the boundaries.
[Decision 115](decisions.md#115-stage-a-workshop-assignment) governs the workshop. [Verdict support](decisions.md#116-optional-verdict-support-and-closing-review)
is described in the [user guide](../user-guide.md#explain-verdict).
Other cases and the practice path remain proposals.

| Question | Decision | Reason |
| --- | --- | --- |
| Scope of first release | After Kranich, develop the workshop as the first complete review through to a decision on use. | One complete route tests the interaction of decisions before repeating the editorial effort. |
| Independent routes | Permit free decisions, show prepared answers only on a matching basis and explain gaps and the way back. | A different classification is a learning opportunity in itself. |
| Requirements in real projects | Optional verdict support and factual review without new blocks. | Existing domain rules govern admissibility. A required field alone cannot ensure sound judgement. |
| Attempts and output | Store separately, resume and delete locally. Label the in-app check sheet, initially no PDF or ZIP. | Long exercises can be interrupted. A practice decision should not circulate as a real release. |
| When to show explanations | After an attempt per topic or earlier on explicit request. Compare reasons, alternatives and gaps without scoring or transferring reference verdicts. | Protect independent reasoning while helping anyone stuck without forcing an invented verdict. |
| Private reasoning | Keep it in the window. Save only an explicitly adopted reason written by the reviewer after explaining report and ZIP output. | Working text and the published reason can have different sensitivities. |

## What the learner should be able to do

A developer who can follow a function call should be able to explain
to a colleague which requirement they examined, what observation supports
their verdict and what change would make them reconsider. The colleague
should be able to retrace the review at that state. Recognising a decisive
gap and requesting information from the right person are part of the task.
No background in architecture, security or compliance is assumed.

The [existing desktop test](erstdurchlauf.md) follows scripted actions.
The [worksheets](erprobung.md) explore individual transfer tasks. Here
the learner makes the connected decisions from the assignment through
closing. Selecting the right answer alone tells us little about the reasoning.

## A shared path at the check point

**Understand** explains the question. **Learn** gives a separate example.
**Apply** takes the reviewer to their own evidence. From there “Explain
my verdict” offers the following prompts. Start with any row. Examples
stay outside the input fields. No model answer is inserted.

| Prompt | What the app can provide | What the reviewer determines |
| --- | --- | --- |
| What must hold here? | Specific question, criterion, reason for applicability and mandatory status, accepted guidance or environment rule | What behaviour would violate the criterion? |
| What did I examine? | Current state, scope, readable locations, known gaps and evidence separated by origin | Which operation, variant and area did I actually cover? |
| What does the evidence show? | Original location with context, checked quotations, results and state tested | Which conclusion follows? What would go too far? |
| What could contradict this? | Deviations, counterevidence, open questions, test gaps and changes | What other explanation is possible? Where could I tell them apart? |
| What is missing? | Return to the point, evidence entry or substantive question | Who can provide which specific fact? Is it decisive for this particular target? |
| What is my verdict? | Available actions and reasons for existing blocks | Verdict, scope, limits and reasons for any exception in my own words |

The help is also available for findings, before accepting a risk and at
closing. Opening or closing it changes nothing. A jump to a file retains
the point, location and draft. On return, check that the state still
matches. Keep the draft for comparison if it changed.

### Different kinds of evidence call for different questions

| Catalogue source | Example | Cross-check |
| --- | --- | --- |
| A | MI2, import cycles | Were all imports in scope resolved? What lies outside static analysis? |
| AK | UB2, additional capabilities | Where can the function be reached? Which accepted requirement calls for it? Is the assignment complete? |
| KM | SE2, trust boundaries | Who supplies the identity and who checks the right to this record? Show the alternative entry point. |
| M | CX1, users and neighbours | Which users and neighbouring systems does the documentation name? Who can confirm completeness? |
| T | DS3, deletion | Which stores, time limit and version did the test cover? How was the result observed? |

Use the evidence type in the current plan. For GD and EN the actual
requirement governs. A method example cannot substitute for it. Respect
the points for which no model is asked.

## The workshop assignment in detail

The stage A [worksheet](werkstatt/auftrag.md) guides learners through the
materials. The [editorial notes](werkstatt/redaktion.md) cover decisions,
variants and catalogue checks. Read the [worked review](werkstatt/musterpruefung.md)
separately.

The standalone workstation W/1 is a separate delivery for practice.
The [first review](erstdurchlauf.md) records an earlier acceptance case.
The [dispatch office](werkstatt/leitstelle.md) has a different assignment.
The seven-day period for the notification log applies there alone.
All materials and observations are fictional.

### Starting at one workstation

**Assignment for the learner.** The workshop needs to retrieve the number
of the last completed order after restarting. Work takes place locally.
Review whether the version provided suits this workstation. State the
limits of your judgement and decide whether you can support putting it
into use.

| Stage | Material provided | Independent action and consequence |
| --- | --- | --- |
| Start and frame | Assignment, information on the offline workstation, uncertain permission to share a build file | Justify provenance and protection need. Hold sharing pending clarification. Continue locally. |
| Triage | Project tree, README, longer build file, folder of sample data | Identify texts and truncation, establish responsibility for sharing and check whether excluding the data matches real use. |
| Overview | Prepared claim “Without a database, all information is lost on closing” with an accurate quotation about memory | Follow the call into a second file where the application writes the number to a local file. Check what the quotation establishes. |
| Classification | Write location and, on request, information from operations on file retention | Clarify lifetime at S5. Answering yes makes DS1 and DS3 applicable. A mistaken no becomes a possible review gap during comparison. |
| GD0 and plan | The requirement for the last completed order and a descriptive introduction | Check the behaviour statement against the assignment, explain its importance, accept the guidance and locate the resulting point. |
| Point review | Write and read locations, missing deletion rule, no network connection in the excerpt | Examine storage, deletion and environment requirements separately. Return from the excerpt to the full scope. |
| Test and verdict | External report on the current state with a failed write protection test | Match source and state. Assess the outcome at TE3. Examine the effect on the promised functionality separately. |
| Closing | Own verdicts, pending questions, evidence and limits | Explain the rule and the decision. Record a reasoned “May not go” or leave the decision open. Check the sheet for traceable reasons and unintended disclosure. |

**Sharing.** The project owner provides [answer E or E−](werkstatt/karten.md)
only on request. E permits Atelier via Werkbank to receive the named project
texts. E− allows structure including file names only. The README and the
build file excerpt already prevent simulated triage. The direct overview
also needs texts. Local reading remains possible.

**Editorial cross-check.** With the [workshop classification](werkstatt/musterpruefung.md),
GD0, SN1, SN2, UB2 and TE3 are initially
mandatory. One accepted load-bearing behaviour statement adds the sixth
point. DS3 applies if S5 is yes and is informing for this environment at
normal protection need. An open DS3 alone therefore does not block “May
go”. TE3 judged “not met” does. Six is no target for an independently
created plan. A question about S5 remains a separate setting.

### Checking with the previous version’s report

In W17 the component reports success for order 42. After a normal restart
41 reappears. The code ignores the denied write. This violates GD1.
The current report R17 also establishes a failed test at TE3.

W17-alt replaces only report R17 with R16. R16 concerns W16. The result
for W17 remains open at TE3. The code path and operations statement still
establish the violation of GD1.

### Separate run with positive evidence

Use the corrected version W18 with matching report R18 for the next
complete run. The write protection case and all other tests for this state
passed. The workshop confirms expected behaviour on failure. Review the
accepted requirement, environment rules, capabilities and all remaining
applicable duties. The learner personally confirms test applicability and
combined coverage. Resolve a decisive S5 question and confirm the setting
before “May go”. Even when the rule holds, a reasoned “May not go” and
leaving the decision open remain possible. This variant demonstrates a
defensible positive decision without making the choice for the reviewer.

### Transfer to the workshop with a dispatch office

The [transfer task](werkstatt/leitstelle.md) ends with its own
[solution](werkstatt/musterpruefung.md#transfer) for GD3 and DS3.
A deployment decision for the dispatch office is outside this task.

The new assignment requires removing dispatch log entries and their
persistent copies in the next daily run after acknowledged acceptance
and expiry of the agreed retention period. Order storage serves its own
purpose. The new requirements and network connection change the plan.
Earlier point numbers and verdicts cannot simply be carried across.

**Reading material.** The current report says the main store is empty
after the run. Search finds nothing. The report excludes the search copy.
A prepared claim takes this to prove deletion of all copies.

**Example of independent reasoning.** “The query shows what search
returns. It cannot tell me whether the entry still exists in the search
copy. I need an inspection of the copy for this version after the due
run.” The main test remains useful partial evidence. A question to
operations could name the starting event, copy and verification method.

**Separate explanation.** If another sufficient test covers the copy,
examine other stores and combined coverage for DS3. A due entry found
there is specific counterevidence. Without that test, the gap remains.
The accepted deletion requirement and DS3 require separate verdicts.
The retention period belongs only to this fictional assignment.

## Two further transfer cases

These proposals specify learning goals, material and variations. The
actual point list follows from classification. All requirements and time
limits are part of the invented assignments.

### Document processing on an intranet

**Assignment.** An intake service accepts documents. Case workers may
read only cases assigned to their team. Internal text recognition is
permitted and temporary copies must be removed after transfer. Check
whether processing remains within those boundaries.

**Material.** The assignment and operations diagram show intake, text
recognition, storage and responsibilities. Provide the normal read path,
another route through preview, temporary storage, a deletion log for the
main store and information from operations about the text service. One
claim cites sign-in as proof of authorisation. Another infers external
sharing solely from the name “CloudReader”.

**Independent review.** Follow the route from intake to preview. Which
team may access which document? Where is that decided? Compare the
described recipient with the actual data path. Clarify authority to share
and the handling of temporary copies separately. Justify S2, S3 and S5
from behaviour. Check S4 on secrets separately. The term “document”
alone cannot answer S4.

**Editorial cross-check.** In the base case the service is internal. The
preview checks sign-in. A separate test shows that it misses the required
team check on this route. That contradicts the accepted requirement.
“CloudReader” alone establishes no external destination. DS3 lacks
evidence for the temporary copy. DF1, SE2 and relevant GD points address
different questions. In the variant only the operational identity of the
text service becomes uncertain. What claim about CX2 still holds?

### Distributed ordering

**Assignment.** Each accepted order should trigger exactly one reservation.
While the answer is missing, uncertainty must be apparent. Review how the
application behaves when a connection breaks.

**Material.** Sequence diagram, intake and reservation services, queue,
retry logic, recorded order identifiers and two external test runs. One
shows successful initial acceptance. In the other, the response is lost
after reservation. The prepared claim “Timeout means rejection” cites
the correct line where the service waits.

**Independent review.** Order events on both sides. Does a retry carry
the same business identifier? Where is a repeat recognised? Distinguish
the user-facing answer, actual stock and queue entry. MI3 concerns the
interface. RE1 concerns handling failure at the other end. RE3 requires
concurrency. Multiple services or a retry alone cannot establish S7.

**Editorial cross-check.** Two stock deductions for one order show a
violation in the base case. Two messages alone would not suffice. In the
variant the recipient confirms the same reservation twice while stock
decreases once. Recheck what the user saw during uncertainty. Evidence
about the reservation alone leaves this second question open.

## Effects of verdicts and notices

| Situation | Support before deciding | Existing consequence |
| --- | --- | --- |
| Open | Which evidence is missing and who could supply it? | Avoid inventing a negative finding. An open mandatory point blocks “May go”. |
| Evidenced automatically | Show how far the imports read can support the conclusion. | Currently only MI2. Personal confirmation remains pending. Bulk conditions stay in force. |
| Met | What supports which part of the criterion? What remains unexamined? | Existing blocks remain. T points require current sufficient results and explicit confirmation of combined coverage. |
| Not met | Which observation contradicts which requirement? | A finding judged “holds” can determine the effective verdict. A previous personal verdict stays distinguishable. |
| Not applicable | Which condition is absent? Should the classification change instead? | Reason required. An outstanding question remains visible. |
| Residual risk accepted | What consequences are accepted under which assumptions? Who has authority? | Reasoned exception retaining the earlier verdict. The app cannot certify authority. |
| Finding | Is the cited place accurate, does it support the claim and is the effect relevant? | Keep five finding verdicts distinct. “Does not hold” and “irrelevant” require reasons. AI counterevidence never dismisses a finding. |
| Closing | Which points were met, which count by exception, what limits remain? | Distinguish rule, roles notice and personal decision. “May go” requires the rule to hold. Both decisions need a reason. |

### Review before closing

Short notices at closing link to the relevant point or setting. Order by
effect. Show the same occurrence once with all its targets. Keep distinct
findings separate even where their wording is similar.

1. **What prevents “May go”?** Use the existing rule's reasons. Show
   superseded verdicts and pending reconfirmation of settings. Identify
   missing coverage at a T point.
2. **Where does the decision rely on an exception?** Show reasoned
   exceptions and residual risks with their points. An open question
   can coexist with an exception.
3. **What deserves another look?** Separate a later AI deviation, pending
   association or gaps at informing points from actual blocks. At high
   protection need, keep the lack of evidence for separate roles visible.
   Reading a notice resolves nothing.

**Example.** “Only the main store has been examined at DS3. The search
copy is still open.” Show that specific notice only if the relationship
was explicitly recorded. If only the confirmation is missing, say
“Combined coverage of DS3 has yet to be confirmed.” An assertion about
the search copy would be guesswork. Do not grade free text or search it
for apparent inconsistencies.

## Observing learning

Use the [moderator guide](erprobung.md). Have the participant try a case
without the explanation, change one assumption and ask for their reasoning.
No telemetry, rankings, scores or certification of competence.

| Observation | Possible cause | Next cross-check |
| --- | --- | --- |
| The learner knows the question but cannot find the second file. | Navigation or wording | Try another file jump without a hint. |
| The learner shows both places but takes writing as evidence of deletion. | Limits of evidence unclear | Change only the deletion report and ask what follows. |
| The learner keeps the verdict open and names the information needed. | May be appropriate restraint | Who is responsible and what can proceed independently? |
| The learner repeats the reference wording despite changed assumptions. | Transfer still uncertain | Give a new case without the reference in view. |

Technical acceptance can verify a sequence of actions. Whether help leads
to an independent, reasoned verdict remains open until actual observation.

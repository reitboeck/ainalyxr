# A first review of the workshop example

[English](erstdurchlauf.md) | [Deutsch](../../de/technik/erstdurchlauf.md)

Can someone who reads Java record an unresolved question, recognise its
effect on the review and give a reason for declining use?
The [desktop test](../../../apps/desktop/test/acceptance.ts) follows this
route in German and English, each with a fresh profile. It checks the
controls and their effects. Whether people make these connections on
their own is a question for the [moderated evaluation](erprobung.md).

## Case and steps

| Question on a first project | Action and expected outcome |
| --- | --- |
| What do I know? | Record use, data, possible harm and ownership in the local interview. A workshop wants to keep the last completed order on a single offline workstation. Will the file survive closing the application? Record a decisive question against S5. |
| What leaves the computer? | Before triage, check the recipient, complete `README.md`, truncated `pom.xml` and unresolved sharing of build file text. Return to the rule, check the invented material and lift the restriction with a reason. Confirm the new preview only. |
| What does the overview show? | Check the guidance per call, confirm the batch of two parts and then confirm the summary. The stand-in supplies predetermined AI statements. A quoted location alone cannot establish that the data persists. |
| Does a local file count without a database? | Open S5 help. Confirmation is disabled. Go to the question immediately after another classification change. Record external information from operations that the file survives a restart. Fix the classification. The pending confirmation of S5 remains visible. |
| Where do the mandatory points come from? | Five initially. At GD0 classify and split the guidance, mark the behaviour statement as load-bearing and accept the guidance. GD1 becomes the sixth mandatory point. S5 remains a separate setting. |
| Does writing imply deletion? | At DS3 open Understand, Learn, the solution and Apply. Use the file search to inspect the write in `src/b/B.java` and return to DS3. Evidence of deletion is missing. “Met” is disabled. Leave the informing point open. |
| What supports the verdict? | In the example GD0, GD1, SN1, SN2 and UB2 receive individual verdicts. At TE3 record a fictional failed external test of write protection, including state, scope and limits. It cannot support “met”. Explicitly judge TE3 “not met”. |
| How do I finish? | Both S5 and TE3 remain visible. “Allow use” is disabled, “Decline use” is available. Use the bar to reconfirm the previously clarified setting. TE3 remains. Record “Decline use” with a reason, print the PDF, close and reopen. |
| What appears in the report? | Search the PDF for the decision text, DS3 and TE3. The private question, source and free-text result must be absent. The decision remains visible after reopening. |

## Reproduced defects

- With five mandatory points the bar reported six missing. After the
  negative verdict it showed only TE3. It had counted settings as points
  and later hidden them. It now distinguishes both and leads to the
  pending setting even when a closing decision is stale.
- “Just the structure” left out the fact that the request also included
  text from project guidance and build files. Before you send the request,
  the [dialog](../../../apps/desktop/test/acceptance.ts#L413-L429) now shows
  each file’s path and whether the request includes the full text or an
  excerpt. The [service test](../../../apps/service/test/context.test.ts)
  checks byte limits and omitted files. A [further test](../../../apps/service/test/support.test.ts#L502-L515)
  checks that unresolved sharing stops dispatch.
- The part overview preview counted only source files. Every part also
  receives the guidance. A 60,001-byte guidance file lost its final line
  without a truncation warning because the notice was longer than the
  missing line. The service now compares the text. Overviews and point
  checks with source code list guidance and truncation per call.
- Opening a question immediately could cause a conflict with the window’s
  own pending edit. The dialog now waits for local frame and classification
  changes. The service still checks the revision and basis.

## What requires understanding on a first review

Three transitions deserve attention during evaluation. These are suggested
moderator questions after the participant has explained their reasoning.
They require no model call.

- **From a file name to sharing.** “What would the workshop manager need
  to know before allowing the build file to be sent?” Watch for checks
  of the recipient and actual content, and a pause before sending when
  permission is uncertain.
- **From the workshop case to the review plan.** “The last order now
  stays in memory only. What would you check before changing your answer about storage?”
  Questions about logs, copies or other storage identify remaining gaps.
  Removing one write alone cannot settle the issue.
- **From evidence to closing.** “Now you have no test results at all.
  What do you still know about the write protection failure?” Missing
  evidence leaves the question open. A documented failure establishes
  a specific outcome within the tested area. Neither supports “met” at TE3.

## Limits

`pnpm test:acceptance` operates the app in the background. The case and
verdicts are scripted. No workshop code is executed and no live model is
called. PDF text checks require `pdftotext`. They cannot assess page
breaks or comprehensibility.

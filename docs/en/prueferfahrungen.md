# What we learned from reviewing ainalyxr

[Deutsch](../de/prueferfahrungen.md) · [Back to the project](../../README.md) · [Visual walkthrough](rundgang.md)

The AI quotes the right line. The test passes. The file hasn’t changed
since yesterday. Three pieces of good news. Which decision does each
one actually support?

We reproduced and fixed the first three defects in ainalyxr during
[a first project review](engineering/erstdurchlauf.md#reproduced-defects).
The five [counterexamples](#counterexamples) that follow are deliberate
experiments. A test alone can’t tell us whether the defect ever occurred.

## Defects we observed

### “Just the structure” left something out

We wanted help deciding which files to read first. Our description
suggested the AI would see only the project structure. The request
also included project guidance and excerpts from build files. Anyone
deciding whether to share that material needs to know this beforehand.

Before you send the request, you can now see which project guidance
and build files contribute text. To flag a file as truncated, the service
[compares the excerpt with the original](../../apps/service/src/project-triage.ts#L81-L115).
In the [test with an unresolved sharing question](../../apps/service/test/support.test.ts#L502-L515)
the build file appears in the preview. The request never reaches the
stand-in client. How a real provider handles data after handoff is a
separate question.

[Follow the request from the dialog to dispatch yourself](selbstverstaendnis.md)

### The shorter version was longer

The request omitted the last line of a guidance file. The preview
still described it as complete. The notice we inserted to flag the
omission was longer than the missing text. Comparing lengths gave us
the wrong answer precisely when it mattered.

Today we [compare the excerpt with the original](../../apps/service/src/project-summary.ts#L68-L71).
The [60,001-byte test](../../apps/service/test/context.test.ts#L306-L311)
exceeds the project overview limit by one byte. It checks the truncation
notice. Someone still needs to read the missing line and judge whether
it would change the verdict.

### Five mandatory checks, six still to do

The “Next step” bar reported six missing checks when only five were
mandatory. After a negative verdict, an unresolved question about
persistent storage disappeared from the guidance altogether. We had
counted two tasks together. One was a classification decision and the
other a verdict on a check.

The [bar now distinguishes the two](../../apps/ui/src/app/next.ts#L224-L229).
In the [test](../../apps/ui/test/next.test.ts#L259-L278) the storage
question stays within reach even after a negative verdict on the test
results. The reviewer can still decline use. The bar can’t tell you
whether the software actually stores data.

## Counterexamples

### How can a comment go stale if the file is unchanged?

Leave the file alone. Change only the project overview’s description
of what its component does. The AI read that description when commenting
on the file. Would you still rely on the comment?

The [service determines the context for each file](../../apps/service/src/project-comments.ts#L44-L63).
In the [two-component test](../../apps/service/test/context.test.ts#L61-L78)
we first change a claim that wasn’t included in the original request.
Only a change to the claim that went along makes the comment stale.
The comparison tells us about the basis of the comment. Its accuracy
still needs checking.

### You agreed. To what, exactly?

A single preview covers four parts of a project. Requests for the first
two parts are waiting. Now swap the directories assigned to the other
two. The file names for the first two parts haven’t changed. Does the
confirmation still apply?

The [queue test](../../apps/service/test/context.test.ts#L141-L162)
holds both requests until after the swap. Both end without being sent.
The [check before handoff](../../apps/service/src/project-overview-calls.ts#L83-L100)
covers the shared division into parts. It can’t recall anything already
handed to a client.

### The quote checks out. Is the AI right?

In the [walkthrough](rundgang.md#the-test), a quote shows the call to
`Search.update(order)`. Only the fictional test report tells us whether
a closed order still appears in search.

Turn the question around. A second AI challenges a finding and supplies
a [verifiable citation](../../packages/core/src/challenge.ts#L24-L37).
In the [countercheck test](../../apps/service/test/review.test.ts#L489-L509)
the original “holds” verdict stands. The reviewer later dismisses the
finding with a reason. The test checks who can change the verdict.
It can’t establish which verdict is right.

### All tests passed. On which version?

Take a passing test and leave out the confirmation that the version
tested matches your project. A matching product name won’t get you far.

The [evidence check](../../packages/core/src/test-evidence.ts#L128-L144)
requires explicit confirmation. The [test with the missing match](../../apps/service/test/support.test.ts#L442-L453)
shows that the service rejects the result. It can’t tell whether someone
confirmed the wrong version. For that you need to know where the report
came from and how it relates to the version under review.

### The finding is gone. Is the defect fixed?

You read the callers and can’t find the earlier defect again. You
haven’t run the code. What can you put in the report?

The [follow-up review](../../packages/core/src/cycles.ts#L226-L240)
records where you looked and the limits of that check. In the
[test](../../apps/service/test/review.test.ts#L678-L696) the previously
confirmed finding still blocks a positive verdict. Confirming a fix
takes evidence of its own. Silence from the AI on a later pass falls
short too.

---

**Which counterexample are we missing?** Pick an assumption from your
last review. Change one condition under which you believed it held.
How would you know it was time to reconsider your verdict?

[Contribute a fictional example](../../CONTRIBUTING.md) ·
[Report possible security issues privately](../../SECURITY.md)

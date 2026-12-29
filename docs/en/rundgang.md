# Order 42 is closed. Why does it still show as open?

[Deutsch](../de/rundgang.md) · [Back to the project](../../README.md) · [Jump to the Kranich exercise](#kranich)

Imagine you work in customer service. The workshop has archived order 42.
You search for open orders. Should that number still appear?

**Atelier** makes a specific promise. Closed orders must disappear
from active search. We want to know whether we can rely on that.

*All screenshots show parts of the actual desktop app. Atelier is a
fictional project created for this walkthrough. A local stand-in
supplied the prepared AI claims. The test report is fictional.
The app ran neither Atelier nor its tests.*

## Where would you start?

The project overview points to the code that closes an order. Read
the two statements in the first section separately. What should happen?
What does the AI say actually happens?

<img src="bilder/atelier-ueberblick.png" width="1274" height="870" alt="Prepared overview showing the archive and search calls alongside the requirement for active search.">

“Updates the search index” leaves one question open. **What does
the search show afterwards?**

## Two calls

Look at the two files listed on the right. Where would you check
when an order counts as archived? Where would you look to find out
what search returns afterwards?

<img src="bilder/code.png" width="1730" height="950" alt="Orders.java calls Archive.save on line 8 and Search.update on line 9. The right pane lists the two files it uses.">

You can read the order of the calls. The search implementation is
missing from this excerpt. Perhaps it reads the new status from
the archive and filters out closed orders itself. In that case
`update` might be exactly the right call.

## What does the green label mean?

The prepared AI claim is quite specific. An archived order can still
appear as open. The app finds the quote on line 9. What would you
tell customer service at this point?

<img src="bilder/atelier-frage.png" width="1266" height="1026" alt="Prepared finding with a verified quote. It assumes search does not filter out archived orders itself. The reviewer selects “needs a test”.">

We select **“needs a test”**. Start with an order visible in active
search. Close it, check the archive entry and repeat the same search.
What would make you change your mind?

## The test

The workshop supplies a report for Atelier 1.0. Order 42 is in the
archive. Active search still lists it as open.

<img src="bilder/atelier-protokoll.png" width="1450" height="640" alt="Fictional test report for Atelier 1.0. The test failed with one order and no outage.">

One such case disproves the promise. We still don’t know why the order
appears. The workshop didn’t test an outage in this trial either.

## Two separate judgments

**Did all tests pass for this version?** The reviewer matches the result
to the version and the relevant check. They record “not met” and
explain why. A failed trial cannot support a positive verdict.

<img src="bilder/atelier-beleg.png" width="1266" height="1014" alt="The check on test results shows a failure. The reviewer cites order 42 as the reason for the negative verdict.">

**Does the finding about search hold?** We return to the same claim.
The quoted line is unchanged. What’s new is the workshop’s observation.
We now select “holds” and give the reason.

<img src="bilder/atelier-befund.png" width="1266" height="1034" alt="The same prepared finding with the reviewer’s verdict “holds” and a reference to the trial with order 42.">

A test failed. The search requirement was violated. Both judgments
come from the same trial.

## What remains open?

The review sheet records the intended use and the evidence behind
the verdict.

<img src="bilder/atelier-bogen.png" width="1266" height="392" alt="Review sheet excerpt with the offline workstation, confirmed finding and reason.">

Of six mandatory checks, one is met, two are unmet and three remain
open. We have enough evidence here to decline use. The outstanding
questions remain visible.

<img src="bilder/atelier-entscheidung.png" width="1274" height="916" alt="Decision for Atelier 1.0. The reviewer declines use and calls for verification of the fix.">

## What changed in the fix?

In the next version, line 9 calls `remove` instead of `update`.
Would you change your decision now?

<img src="bilder/diff.png" width="2172" height="892" alt="Read-only comparison showing Search.update on the left and Search.remove on the right.">

We’d repeat the trial on this version first. Then we’d try closing
an order while search is down. What does customer service see when
search comes back? And what happens to orders already in the archive
before the change?

This is where the walkthrough ends. We have no retest for the changed
version. The [user guide](user-guide.md#follow-up-review) explains how to start a
follow-up review from a checkpoint of your own.

## Kranich

**Your turn.** Kranich is a separate case. Choose “Practice · Kranich”
in the app to start without a model account. It begins with a question
from a customer.

<img src="bilder/kranich.png" width="1820" height="1200" alt="Kranich asks whether delivery instructions are still on file after an order disappears from search.">

Read the request on the left. On the right you can ask operations
or the test team for more information. What do you need next? What
observation would disprove your first guess?

<img src="bilder/kranich-nachfragen.png" width="2720" height="1996" alt="Kranich with the customer request open and a choice of enquiries. The solution is still hidden.">

You follow three releases. The AI claims are prepared. You choose
when to open a hint or the solution.

[Kranich in the user guide](user-guide.md#kranich) · [Build the app](build-from-source.md) · [What we learned from our reviews](prueferfahrungen.md)

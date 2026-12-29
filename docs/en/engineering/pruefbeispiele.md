# Five checks on a workshop order

[English](pruefbeispiele.md) | [Deutsch](../../de/technik/pruefbeispiele.md)

**Stage 3 · Editorial draft, 26 December 2026.** These examples accompany the
[review support concept](pruefunterstuetzung.md). The app uses the assignment, five examples and solutions
in the handbook and at the check points. Questions and criteria come from the [fixed catalogue](catalogue.md).
The rules for unresolved questions and test evidence follow
[decisions 106 and 107](decisions.md#106-subject-guidance-during-review).
All cases, locations and test reports are fictional.

## Your assignment

A workshop wants an application to replace its paper forms. A team member
clicks “Close” on order 42. A moment later the screen reads “Order closed”.
Whether the notification reached the dispatch office is a separate question.

At GD0 you decide which guidance applies to the review. The workshop accepted
the following statements individually. This lets you assess storage (GD4) and
delivery (GD2) separately. These IDs belong to this example only.

| ID | Excerpt from the guidance for this example |
| --- | --- |
| GD1 | Only members of the team responsible for an open order may close it. |
| GD2 | The internal dispatch office must receive exactly one closure notification per order. |
| GD3 | Seven days after confirmed acceptance, the next daily cleanup must remove the entries from all persistent copies of the notification log. |
| GD4 | Every closure must be stored. |
| GD5 | Any uncertainty about acceptance of a notification must be visible. |
| GD6 | The notification log records the order number, time and result. |

The seven days apply only to this example. They say nothing about retention of
the orders themselves. Protection need is normal, the application makes outbound
network connections (S3) and retains data (S5). A target environment catalogue
can make additional points mandatory.

L2 (functions), L5 (components), L7 (relationships) and L8 (outward effects)
refer to AI claims in the overview. You can start directly in the code.
Check what each location actually shows. Even an accurate quotation can lead
to the wrong conclusion.

| If you are wondering … | Read first | Status in this example |
| --- | --- | --- |
| Why does the UI need to know the database format? | [MI3 · Interfaces](#mi3) | Informational |
| Who can actually close order 42? | [SE2 · Trust boundaries](#se2) | Informational |
| Is the copy gone when the entry disappears? | [DS3 · Deletion](#ds3) | Informational, test required |
| What if the dispatch office never replies? | [RE1 · Failure](#re1) | Informational, test required |
| Why does someone else get the notification too? | [UB2 · Unrequested capabilities](#ub2) | Mandatory |

Read just the question and both variants first. What observation would change
your judgement? Then follow the steps in your own project. A single path can
support a verdict on the whole project only if it covers the entire relevant
scope.

## MI3

**Are the interfaces between the building blocks narrow?**

**Criterion for “met”**

> Building blocks use each other through a few clearly outlined functions or classes.

Always applies. Informational at both normal and high protection need in the
fixed catalogue. Evidence type AK. ainalyxr supplies leads and you assess them.

### What does the UI need to know?

An interface is the agreement about how one component uses another. When you
click “Close”, the UI knows the order number. Does it also need to know how
the other component stores orders? The more internal details it needs, the
more often internal changes force the UI to change too. This dependency is
called coupling.

| Same click | What the UI passes to the order component |
| --- | --- |
| Variant A | The order number. The component closes the order and returns the result. |
| Variant B | A set of changes giving internal field names, status codes and the sequence of writes. |

Both variants take one call. Imagine the component starts storing a closure
date. Previously, it stored the number 3 in the status field. In A the UI
can still request “Close order 42”. In B it now has to know which date to
write into which field. Counting calls alone misses this difference.

### How to examine your project

1. Pick a business operation. Find components in L5 of the overview and their
   relationships in L7. Check the assignments against the files.
2. Read the call and the function it invokes. Record what the caller must
   supply and which return values it must interpret.
3. Find another caller, such as a background job. Does it repeat the same
   internal sequence? Examine the other boundaries between components too.

**Countercheck.** A shared status name may be part of an agreed interface.
Find the agreement and compare it with storage. Could the component rename its
internal fields and still return the same value? Whether files import each other through a chain
of other files (MI2) cannot answer this. Unresolved imports also limit the conclusion.

### What supports your verdict?

The clearly defined task supports A. In B, relying on internal write steps
weighs against a narrow interface. Use the caller and the receiving function
to explain what knowledge the components share.

**Question for the architecture team**

> Which details does the order component guarantee its callers even when the
> storage format changes?

**Try another case.** Another component offers ten separate read operations.
The UI uses two. What else do you need to know for MI3?
[Check your reasoning](#self-check)

## SE2

**Where are the trust boundaries, and what happens at each?**

**Criterion for “met”**

> At every trust boundary it is checked who or what comes across.

Always applies. Informational at normal protection need and mandatory at high
need in the fixed catalogue. Evidence type KM. You assess the boundary and
the effect of the check. AI can help locate possible transitions.

### Who says which team you belong to?

Team North is responsible for order 42. Lea is signed in. May she close that
order? Signing in establishes who she is. GD1 also requires membership of
Team North.

A trust boundary occurs where the recipient must decide which information to
accept from the other side. Here information crosses from the user's computer
to the service that can change orders.

| Same message “Team North” | How the order service learns Lea's team |
| --- | --- |
| Variant A | It looks up membership in the designated team directory using Lea's verified identity. |
| Variant B | It takes the team name from the submitted form. |

In both cases the service compares “North” with the team responsible for the
order. In B the comparison only shows that two values match. Which one
establishes Lea's membership?

### How to examine your project

1. Trace one path from input to effect. Mark each transition between people,
   programs and services. At SE2, name matches for incoming connections,
   network access and writes, together with AI claims about outward effects in L8, can provide a
   starting point. The list of boundaries may be incomplete.
2. At each transition record who makes a claim, who is authoritative and
   what the recipient relies on. Distinguish identity, permission and the
   object involved.
3. Locate the decision before the change. What happens when membership
   information is missing? Check other inputs such as a batch import and
   the path from the order service to the dispatch office.

**Countercheck.** An upstream service might check membership and forward only
verified values. Find out whether it covers every input under review. The name
of a field cannot establish that.

### What supports your verdict?

For the path in A you need the origin of the identity, the membership lookup
and the location where the service permits or refuses the change. If B is the
only check and the form can supply any team name, membership remains unproven
at that boundary. Hiding a button makes no difference. If the upstream check
is uncertain, record the gap.

**Question for the people responsible for sign-in and operations**

> Who verifies membership for this call, and how can I tell that the same
> check also applies to the batch import?

**Try another case.** A background service processes a file of closures at
night. Nobody is signed in at a screen. Where would you start?
[Check your reasoning](#self-check)

## DS3

**Are data removed when they are no longer needed?**

**Criterion for “met”**

> For every permanent store it is laid down when its data are removed.

Applies when data is kept persistently (S5 is yes). Informational at normal protection need and mandatory at
high need in the fixed catalogue. Evidence type T. You need the rule for each
store and relevant external test evidence.

### How long is “seven days”?

The order was closed on Monday 2 March 2026. The dispatch office confirmed acceptance
on Wednesday 4 March at 10 am. Cleanup runs daily at 2 am. All times in this
example are in the same time zone.

Under GD3 the interval ends on 11 March at 10 am. The next cleanup is at
**2 am on 12 March**. Confirmed acceptance starts the clock. The closure two
days earlier does not.

| After cleanup | What the test shows for order 42 |
| --- | --- |
| Variant A | The entry is gone from the notification log and its persistent search copy. |
| Variant B | The entry is gone from the log. The search copy still contains it. |

Neither log view shows the entry. Checking the second store reveals the
difference.

### How to examine your project

1. Start with the stores identified at DS1. Compare writes found by ainalyxr
   with the claims in L8. Ask operations about externally managed copies.
   Check the inventory for completeness.
2. For each store identify the governing requirement, the start of the period
   and the intended removal. Record what remains unclear if acceptance never
   arrives. Never transfer the example period to another project.
3. Compare the rule with the cleanup path. Request a test report for the
   version under review. ainalyxr does not run the test.

**Countercheck.** A search no longer returns the entry. Was it removed or
does the search hide older entries? Evidence needs to distinguish these two
explanations.

### What supports your verdict?

External evidence for variant A could look like this.

| Detail | Fictional test report |
| --- | --- |
| Source | Operations test record, case L-17 |
| State tested | Workshop 2.4, build 81 with daily cleanup and search copy |
| Result | Immediately before the 2 am run on 12 March, the entry was in both stores. The run log records removal from both. An unfiltered check of both stores immediately afterwards showed the entry was gone. The order itself was retained. |

First check whether build 81 with these settings matches the open project.
The report supports the conclusion for this case in the two stores tested. Further persistent
copies and other data types still need separate examination. B contradicts GD3
for the search copy. If the report says nothing about that copy, this question
remains open.

**Question for operations and the data owners**

> Which copies of the notification log exist for this version, and where is
> removal from each one demonstrated?

**Try another case.** No confirmation has arrived for order 43. Does GD3
authorise indefinite retention?
[Check your reasoning](#self-check)

## RE1

**How does the system behave when the other side fails or refuses?**

**Criterion for “met”**

> Failure, timeout and refusal of the other side are handled and leave no wrong state behind.

Applies when the application makes outbound network connections (S3 is yes). Informational at normal protection need and mandatory
at high need in the fixed catalogue. Evidence type T. You need relevant external
test evidence for the verdict.

### What does the workshop know after ten seconds?

Order 42 has been saved. The application sent the notification. Ten seconds later
it stops waiting for a reply. This time limit is called a timeout. The other
side here is the dispatch office service.

| Same observation at the workshop | What happened at the dispatch office |
| --- | --- |
| Variant A | The notification never arrived. |
| Variant B | The office accepted the notification. The reply was lost. |

“No reply” fits both variants. Marking the notification as delivered would be
wrong in A. Sending it again without checking could create a second entry in B.
GD5 requires uncertainty to remain visible. Under GD2 the office must
receive exactly one notification in the end.

### How to examine your project

1. Choose a network connection from the locations read and compare it with outward effects in the overview (L8).
   Follow the path from saving the order to what the team sees after a failure.
2. Separate the state of the order from the state of its notification. Who
   records each state? Where is the expected response to refusal specified?
3. Examine an outage, a missing reply and an explicit refusal separately.
   Follow the next action too. Could a later attempt create a second entry?

**Countercheck.** An error is logged. Keep reading until you reach storage
and the display. An error log and a subsequent success message can occur in
the same operation.

### What supports your verdict?

An external test report should show the observed state on both sides. Here is
an excerpt from the fictional operations test record for **Workshop 2.4,
build 81 with dispatch office 3.2**. Each case starts with a separate open
order.

| Case | Recorded result |
| --- | --- |
| V-10 · Service unreachable | Order stayed closed, notification pending. Exactly one entry at the office after reconnection. |
| V-11 · Reply lost after acceptance | Display showed “Acceptance unknown”. After matching the notification number, one confirmed entry on both sides and no duplicate. |
| V-12 · Office refuses | Order stayed closed, display showed “Refused”, no entry at the office. Subsequent handling was outside the test. |

First compare the tested versions and settings with your deployment.
V-12 establishes the immediate refusal. Whether the workshop can still meet GD2
afterwards remains open. Record the question before judging this path.

**Question for the business owner and operations**

> Who handles a refused notification, and which test shows that it arrives
> exactly once after correction?

**Try another case.** The workshop application restarts after a timeout. It now
shows “All notifications delivered”. What additional state would you want
to see? [Check your reasoning](#self-check)

## UB2

**Does the code have capabilities the guidance does not require?**

**Criterion for “met”**

> The code can do nothing the guidance does not require.

Always applies and is mandatory at both levels of protection need. Evidence
type AK. ainalyxr lists possible capabilities. You trace them to the assignment.

### Why does the statistics office receive a copy?

GD2 calls for a notification to the internal dispatch office. Start with the
code that sends the notification. Which recipients can you find and which
requirement calls for sending it to each one?

| Same closure of order 42 | Recipients served by the code |
| --- | --- |
| Variant A | The notification goes to the internal dispatch office. |
| Variant B | The same notification also goes to a statistics service. |

GD2 explains the route to the dispatch office. It says nothing about a
statistics service. Both variants could successfully deliver to the dispatch
office. Checking only that the required function works would miss this
difference.

### How to examine your project

1. Check at GD0 which files define the assignment and whether acceptance is
   current. Read the original wording too. An undecided selection, truncated
   texts or a gap in the breakdown can limit the search.
2. Start with a specific indication of a program launch, a connection, an
   input, a write or a possible secret. Add functions with no matching guidance
   in L2 and outward effects in L8 of the overview. Check whether the overview
   used the same guidance. Look for capabilities missing from these lists too.
3. For each candidate trace the trigger, actual effect and recipient. Find
   the relevant passage in the accepted standard. An ideas file excluded at
   GD0 cannot justify the additional dispatch.

**Countercheck.** Two destination names can refer to the same service. The
second destination might be a fallback address for the dispatch office used
only during an outage. Compare the conditions in the code with the operational
mapping of addresses. A name in one location cannot establish a second
recipient.

### What supports your verdict?

| Observation | Conclusion for this path |
| --- | --- |
| The second address demonstrably belongs to the same office and serves only the agreed delivery. | The second name alone gives no basis for a UB2 finding. Check retries at RE1. |
| The code also sends to a separate statistics service. No requirement in the complete standard covers this dispatch. | The additional capability weighs against “met”. Record the code location and the standard examined. |
| The address mapping is missing or the guidance is incomplete. | The question stays open. Identify what would distinguish the two explanations. |

At UB2 an unrequested additional capability matters even without an explicit
ban. If there is a ban, check UB3 too.

**Question for the commissioning team and operations**

> What purpose and recipient does this second route serve? Which passage in
> the accepted guidance requires it?

**Try another case.** An export function is available only through the
maintenance menu. Nobody has ever used it. What do you need to establish
for UB2? [Check your reasoning](#self-check)

## Self-check

Compare your reasoning with these hints. Different wording works equally
well if you can identify the distinction that matters.

| Back to question | What shows that your reasoning holds |
| --- | --- |
| [MI3](#mi3) | What do the two operations in use do? Do callers need to understand internal fields and sequences? Check other callers too. Neither ten available operations nor two used operations alone determine the verdict. |
| [SE2](#se2) | Start at the transition from the file to the background service. Who authorised the closures? How does the import check which orders that authorisation covers? The screen sign-in disappears but the GD1 decision remains. |
| [DS3](#ds3) | Without confirmation GD3 supplies no start date. There is also no basis for assuming indefinite retention was agreed. Clarify the rule for pending and refused notifications and ask for a test covering this case. |
| [RE1](#re1) | Compare stored notification state before and after restart with what the office received. An empty queue could also mean the outstanding delivery task was lost. |
| [UB2](#ub2) | Check whether the shipped version supports export, who can trigger it, which data go where and which requirement calls for it. A usage history cannot establish what the product can do. |

## What you can pass on after reviewing

Imagine you have read reports L-17 and V-10 through V-12 for the workshop. Operations has yet to identify the second address. You can now
make three distinct statements.

- **Established for the case examined.** L-17 documents timely removal of
  the entry from the two named stores in build 81.
- **Still to examine.** V-12 leaves out the path after refusal. You need
  the expected behaviour and a test result for that path.
- **Decisive for UB2.** Whether the second address represents an additional
  capability depends on its purpose. Until that is clear you cannot mark
  UB2 as met. This uncertainty leaves the value of L-17 intact.

The question about the second destination concerns the workshop application.
Permission to share source or test reports with a model is a separate
decision. If permission is explicitly unresolved or denied, hold the affected
request. You can read files locally and prepare the question for operations.

Record why a question is decisive for a point. Explain any later resolution
or downgrade and provide evidence where relevant. A model answer alone
resolves no question. To mark DS3 or RE1 as met, you need external test evidence.
Match the source and tested state, assess each result for its scope and confirm
full coverage for each point. Resolve decisive gaps, failures and contradictions
first. Reassess earlier verdicts
without demonstrable test details before reuse. An answer cannot reinstate a
superseded “met”. Judge the point again and revisit any closing decision
based on it.

For an open question, the report can state the point affected and the
consequence. Include only explicitly approved short wording of the question.
The full history belongs in the local review and in an explicitly created
project ZIP.

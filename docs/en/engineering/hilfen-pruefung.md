# Review of subject matter and teaching in topic guides

[English](hilfen-pruefung.md) | [Deutsch](../../de/technik/hilfen-pruefung.md)

**Internal editorial review on 26 December 2026** based on `1bb0e20`.
The table records the criterion and a follow-up question for each revised
topic. It contains no participant answers or observations. Independent
specialist review and [moderated evaluation](erprobung.md) remain pending.

## Method

The [short cases](../../../apps/ui/src/app/i18n/en/guides.ts) and five
[workshop lessons](pruefbeispiele.md) were checked in both languages against
the [catalogue](catalogue.md), [decisions](decisions.md) and
[teaching approach](pruefunterstuetzung.md). The intended reader can follow
code and is new to the subject.

1. Does the explanation cover the whole criterion? Can readers tell assumptions in the example from project requirements?
2. Which observation distinguishes the variants? What else could explain the same display?
3. Can readers follow the path in their project and explain the limits of a location, AI claim or external report?
4. Does the transfer exercise test the same skill? Does its solution leave missing facts open?

## Key corrections

- The example grouped independent requirements under GD2 and GD3. Delivery, storage, visible uncertainty, logging and deletion can now be assessed separately. In task A3 the AI suggests priorities in the text. The reviewer sets the mark.
- L-17 originally left nearly a day between observations. Early removal was possible too. The fictional report now specifies the initial state, cleanup run and unfiltered follow-up check.
- Omissions included MA1 without a prescribed structure, classes at NA1 and checkable statements beyond behaviour at TE1. The NA3 exercise changed the subject from usage to necessity.
- All eleven T guides explain joint assessment of external results. Following clarification, SC1 through SC3 include packages actually used during development, build and testing. The app does not infer actual use automatically.

## Review matrix

| Topic | What matters | Question for further review |
| --- | --- | --- |
| GD0 | Split the assignment into independent statements | Storage may succeed while delivery fails. Who assesses the consequences? |
| GD | Check the actual requirement, including exclusions | Which receipt establishes acceptance if queuing already displays “sent”? |
| EN | Identify the kind and scope of the environment rule | An undrawn route might be open. Which mapping applies at the site? |
| CX1 | Check the description of all users and neighbours | Where is the overnight supplier listed alongside staff? |
| CX2 | Compare documented and implemented connections both ways | What does the code show about a status query missing from L8? |
| MA1 | Identify the structure even if none is prescribed | What separates two programs started from the same file? |
| MA2 | Compare coupling with the assignment | How long can the queue absorb an outage and what was agreed? |
| MI1 | Identify one responsibility per component | Can one purpose explain all ten formats and the pricing rule? |
| MI2 | Map files to components | Which dependency crosses the boundary back? A reply alone is insufficient. |
| MI3 | Consider breadth and content of an interface | What must the caller change when storage changes? |
| NA1 | Check functions and classes | Do short methods in this class implement independent rules? |
| NA2 | Establish the scope of the external report | Which files and rules were missing despite the empty result? |
| NA3 | Separate usage from necessity | What does an actual test call establish about use in production? |
| LY1 | Read the required boundary precisely | Does the rule for changes extend to reads? |
| LY2 | Compare agreed interfaces with actual access | Is a reachable test helper part of the supported interface? |
| DS1 | Include write-only paths and copies | What survives shutdown in the log and what requirement covers it? |
| DS2 | Check stored form separately from permissions | What does masking on screen establish about backup contents? |
| DS3 | Verify the starting event and actual deletion per copy | How does the report distinguish premature deletion from removal during the scheduled run? |
| DF1 | Trace every entry to its destination | What leaves before aggregation? |
| DF2 | Compare the intended path with every output | When was the diagnostic copy made relative to redaction? |
| DF3 | Check shape and size before first use | Does an external test establish validation order on import too? |
| RE1 | Separate outage, timeout and refusal | What remains unknown after the refusal in V-12? |
| RE2 | Trace an error to the next decision | Can the caller distinguish read failure from an empty result? |
| RE3 | Check protection of shared changes | What happens when the timer and user save concurrently? |
| RE4 | Check bounds on size, connections and time | How long could the entire sequence of short attempts last? |
| RE5 | Include interrupted startup and recovery | What happens to pending orders when readiness is reported early? |
| SE1 | Verify required permissions at every entry point | Where is batch import restricted to permitted teams? |
| SE2 | Establish trust at every boundary | Who verifies authorisation for an overnight file import? |
| SE3 | Assess transport, randomness and comparison separately | Which guarantees cover the mechanisms and legs actually used? |
| SE4 | Separate a match, evaluation and safeguards | When is content treated as instructions and what limits the effect? |
| SC1 | Check need and mandate for direct and indirect usage | Which agreed task needs the build-only package? |
| SC2 | Check effective pinning per step | What fixes indirect versions on the next build? |
| SC3 | Compare all used versions externally | Which version is missing from the dated assessment when tests use another version? |
| TE1 | Include every checkable statement | Which test catches a duplicate despite successful delivery? |
| TE2 | Derive expectations from the assignment | How can the end date be found independently of the function under test? |
| TE3 | Check version and complete run results | What does a skipped case leave open? Does it establish failure? |
| TE4 | Compare measured lines and effective target | What does 85 percent mean with a higher target or an omitted module? |
| TE5 | Find the effective expectation and real subject | Which part is simulated, the neighbour or the sending logic under test? |
| TE6 | Distinguish boundaries, invalid input and error paths | Which times around midnight need examination? |
| UB1 | Trace every component back to guidance | Which requirement does the technical connection check serve? |
| UB2 | Check capabilities independently of usage | Who can trigger the unused export and which requirement calls for it? |
| UB3 | Establish the scope of a prohibition | Which data actually reach statistics through the intermediary? |
| DO1 | Go from the product to understandable instructions | How can a user find the explanation after first launch? |
| DO2 | Check every promise against the product | Which role and release does the documented export require? |

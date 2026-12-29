# Which order will the workshop see tomorrow morning?

[English](auftrag.md) | [Deutsch](../../../de/technik/werkstatt/auftrag.md)

**Exercise W · standalone workstation · nothing is sent.** All materials are
fictional. You can work through the review on paper. Do not run programs or
tests. There is no model call or real release.

The late shift closes order 42. The next person needs to find the last
completed number in the morning. The workshop manager wants to know whether
this version can do that job. What would you tell them?

## One review

Start with **W17**. Read only the card you request. Before each answer,
note what you need to know and who could establish it. If you get stuck,
you can explicitly open the solution for that topic early.

1. Read the [brief and inventory](material.md). What is the software for? What data does it see? What could go wrong? Who decides each issue? Choose the environment and threat assumption and explain why.
2. Inspect [preview V](karten.md#v). What would the recipient learn beyond the folder structure? Which texts in full, which in part? What can you already review locally while waiting for an answer? Request E if necessary.
3. Decide whether to use [triage S](aussagen.md#s). Justify your scope. Request the matching overview L explicitly. Mark one verifiable reference and one inference. What survives a restart? Trace the call to its end.
4. Work through [classification](../catalogue.md). Record a decisive uncertainty about S5 and its specific impact on the review. Ask for B. Which answer can you now confirm? Which points change if you assume the opposite?
5. At GD0 classify the file. Compare proposal G with the original. What is descriptive and what behaviour is promised? Mark the essential statement if you can justify it. Distinguish accepting the requirements from judging their implementation.
6. List the mandatory points. Review them individually and also examine storage, deletion and error handling. Which paths become visible only in the second file? Optionally examine claim P and then countercheck K. Assess each finding you use yourself.
7. Request [report T](karten.md#t) for your attempt. How can you identify the tested version? How far does each result take you? What else would complete coverage? Keep this separate from judging the promised behaviour.
8. Explain whether the release rule holds, which setting is outstanding and how you decide. Read your practice review sheet from the next shift’s perspective. Can they follow the decisive reason? Remove unsuitable private detail before adopting a reason.

## If you get stuck

- **S5** asks whether data outlives the program. Draw two columns for the value in the running program and the value in the file. Start both at 41. Trace closing 42 line by line. What does a new instance read?
- **GD0** concerns the criteria. Read the requirements as the workshop manager. What would you ask to see at acceptance? Individual accepted requirements receive their own identifiers such as GD1.
- **TE3** asks for the test result for this exact version. Write the tested delivery next to each result. Consider what you could show without the report.
- **Mandatory or informative** describes the weight in the release rule. An open mandatory point prevents “May go”. Even an informative gap can matter to your own decision.

## Your worksheet for each point

| Personal notes | Your answer |
| --- | --- |
| Variant, version, point and exact criterion | … |
| What I read myself, location and reach | … |
| Prepared claim and what could contradict it | … |
| External evidence, match, limits and open question | … |
| Personal verdict and reason suitable for the review sheet | … |
| Which new observation would change my verdict? | … |

## Try again with a change

- **W17-alt** keeps the files. Replace only T. Which statements must you withdraw? Which can you still substantiate?
- **W18** is an independent review from step 1. Use the replacement line and matching report. Carry no decisions over from W17.
- **E−** replaces only answer E in a separate check. How far does this permission take you?
- **[Dispatch centre](leitstelle.md)** is a different assignment. Determine the due time yourself before asking for further evidence.

[Separate worked review](musterpruefung.md) · [Editorial notes](redaktion.md)

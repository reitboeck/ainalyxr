# TODO

[English](TODO.md) | [Deutsch](../../de/technik/TODO.md)

What is decided and not built yet, open questions, ideas and known gaps, brought together on
2026-12-06 from the roadmap and the earlier to-do list and gone through with the maintainer the
same day ([decision 72](decisions.md)). ainalyxr executes nothing of a reviewed project and has no
sandbox ([decision 73](decisions.md)). **Only the first two sections are decided; nothing is
promised.** An idea becomes work only when the maintainer decides it; the decision then goes into
[decisions.md](decisions.md). Each entry carries the conditions under which it fits the
product's rules.

## Decided direction, not built

| Item | Notes |
| --- | --- |
| Interactive practice | [Kranich](../user-guide.md#kranich) is playable under [decision 120](decisions.md#120-kranich-as-the-first-interactive-exercise). Observe first-time reviewers in both languages and test accessibility in the desktop app. The [workshop path through to a decision](werkstatt/pruefweg.md) and separate regular first review are designed under decision 123. Implementation and evaluation remain open. |
| Language servers and parsers per language | The decided three levels of language access: language server, parser, plain text. Only plain text is built. |
| Roles and four eyes at high protection need | Decided as a rule; not built. The release rule reports roles as not evidenced. |
| Team server with sign-in | The core is cut so that it is possible; operation starts as a local service for one person. |
| Installers, signatures, Windows and Linux packages | Only a package for the building machine exists. |

## Requested, not built

Requested to be built with decision 72. [Decision 94](decisions.md#94-review-states-and-findings-in-a-follow-up-review)
sets the rules for comparison and finding history.

| Request | Conditions |
| --- | --- |
| Ollama as a further local connector, with an answer form fixed by a JSON schema | Same rules as LM Studio: this machine only, no silent substitution, the full input evidenced. The schema where the interface supports it, LM Studio included; to check whether it worsens answers. |
| Ask two models independently and show where they disagree | Agreement is no evidence; both answers stay visible; double consumption and two recipients in the consent question. |
| Merge findings without loss | Each finding appears exactly once in the summary, checked by code, or all originals stay. |
| Metrics without AI (function length, parameters, nesting, duplication, unused code) | Needs a parser per language; a metric is a place to look, not a defect; thresholds to be decided. With the parsers. |
| Import an exported package | Checked against its table of contents and each file's SHA-256; a package that does not match is refused whole. Open: what happens when the project already has data. |
| Split files too long for one call by the language server's symbols | Only with evidence that every line lies in exactly one part; depends on the language servers. |
| "Unfavourable" hints in a file's comment | AI statement, no verdict and no grade; per hint a place with quote, consequence and what would be better; no nameable consequence, no hint; no minimum count; what could only be seen from other files is named as not seen. They cannot be taken over as a finding (77). |
| One kind of defect per call | The [fixed format and countercheck](countercheck.md) are implemented. Points are still grouped into rounds (84). Define the categories, number of calls and spending limit before splitting rounds. |
| Catalogue and picture of the environment as the user's statement, with an editor for points and rules | Correct texts in the app and in 26 and 27: not the operator's statement. Which rules a catalogue needs is answered with the editor. Only tightens, never switches a point off. |
| In the picture: firewall rules, rights, users and operating systems | The user's statement, unchecked; only tightens. |
| In the picture: proxies as a state of their own of a way | A comparison stays without a verdict. |
| Read targets of connections from the project's configuration | Without AI, as a fact for the comparison with the picture; configuration may hold secrets: read, never sent. |

## Open questions

They need a decision by the maintainer.

| Question | Source | State |
| --- | --- | --- |
| How platform-bound claims are checked and how the scope divides files | Decision 5 | Open; to be settled without execution (73). |
| Several target environments or positions per project | Decisions 26, 27 | One per project today. |

## Ideas

| Idea | Conditions |
| --- | --- |
| A catalogue on the guidance itself (does it say what, what not, testably, with security; does any demand contradict the fixed catalogue) | A proposal exists; points, mandatory rules and place in the workflow are open. |
| Frame, part 2: an AI question of its own "in this environment", AI results bound to the environment, a table of what a change makes stale | From the sketch in 28. The environment would stay out of the overview prompts ("two layers"). |
| A source for known vulnerabilities at SC3 | Only on click; what is sent stands in the consent question; no match does not mean "safe"; which source is open. |

## Known gaps

To fix or examine without a decision.

None at present.

## Done or superseded from the earlier to-do list

| Entry | Where |
| --- | --- |
| Count coverage by what was really sent | The overview stores the files in the prompt and names what in scope it lacks. |
| Bind a result to every file it rests on | Every result carries the hashes of the files in the prompt; verdicts and check-point answers those of their files (36); comments and triage plans compare the context sent (93). |
| Accept as evidence only lines that went into the call | Cited places are checked only against the files sent (42). |
| Matching against the requirements | Superseded by stage 2: splitting and accepting the guidance (69). |
| The open questions from 5, 26, 27, 28, 36, 68 and 69, as far as no longer named above | Decided in 72. |
| Sandbox, tests in the sandbox, the yes/no decision question settled by a test, and the questions about them | Struck with 73: ainalyxr executes nothing of a project. |
| Package files the scope excludes at SC1; foreign projects inside a project as a hint; picture, catalogue and comparison in the check sheet and the report; load-bearing per section; contradictions of the overview at the guidance statements; built-in situations no longer called a proposal | Built in 74. |
| Long cited places | Now wrap at their slashes wherever a path or cited place stands, in the app and in the report, as on the frame page (28, addendum 3). |
| Findings as text to hand to the agent that wrote the code | Built in 75. |
| Take over a hint from a comment as a finding at a check point by click; whether "unfavourable" hints too | Built in 77; only hints under "look more closely". |
| Splitting the guidance without AI; package files as guidance | Dropped with 78: guidance files are only the Markdown names in the root, and the guidance is split only by AI. |
| The wording "the quote does not stand there" in the overview and at check points said neither what happened nor what can be done | Fixed without a decision, as for the guidance in 80: the overview, findings and the report name the AI's line and the line where the quote stands word for word, or how many lines the file has; nothing is moved or mended. |
| In the guidance, stage 2: the message "no behaviour statement marked as load-bearing yet" at the button did not say how to go on; in the table the numbers did not stand under their columns, the count and the lines of "not covered" ran together; items the AI left out showed as "….; …" | Fixed without a decision: the message at the button carries the way "Open behaviour and mark load-bearing statements"; numbers and their headings are right-aligned, the lines not covered stand in a column of their own; what the AI left out or did not see is joined everywhere without a ";" after the end of a sentence, each item stays word for word. |
| The German app used the formal "Sie", the German handbook the informal "du" | Decided by the maintainer on 2026-12-08: the app uses "du" like the handbook, in the interface, the service's messages and the report (see [Languages](languages.md)). Prompts are unchanged; they already address the model with "du". The fact "Von Ihnen herausgenommen" at DO1/DO2 goes into the prompt and therefore stays for now. |

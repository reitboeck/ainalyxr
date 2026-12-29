# The fixed check catalogue

[English](catalogue.md) | [Deutsch](../../de/technik/katalog.md)

This is the binding reference for the check catalogue as the code implements it. Code comments
that say "docs/en/engineering/catalogue.md" point here. Where this document and the code differ,
the code is wrong or this document is out of date; either way it is a defect to be fixed.

Sources in the code:

- `packages/core/src/classification.ts`: questions S1 to S13 and the further conditions, the
  pre-set answers, the 41 fixed points (`POINTS`) with their conditions and mandatory columns,
  `pointsFor`, `classify`.
- `packages/core/src/review.ts`: groups, verdicts, evidence sources, GD0, the plan of points,
  "unremarkable", bulk confirmation, the release rule and the decision (`reviewOf`,
  `changedReview`, `POINT_IDS`).
- `packages/core/src/statements.ts`: the guidance split into statements, statement kinds,
  `kindIsMust`, acceptance (`splitView`, `changedSplit`, `guidancePoints`).
- `packages/core/src/environment.ts`: catalogues of a target environment, EN points, rules and
  their comparison.
- `packages/core/src/frame.ts`: the built-in simple situations and their SN points.
- Texts: `packages/core/src/texts/<lang>/classification.ts`, `review.ts`, `statements.ts`,
  `frame.ts`, `environment.ts`.

Ids (S1, CX2, GD0, EN1, SN3 …) and stored values are the same in every language. Stored values
are German tokens; this document gives them in code font where a developer needs them.

## 1. Three sources of the standard

| Source | Ids | Where it comes from |
| --- | --- | --- |
| The project's guidance | GD0, GD1, GD2 … | the guidance files in scope, split into statements and accepted by the user |
| The fixed catalogue | 41 points in 13 groups, CX1 to DO2 | built into ainalyxr, the same for every project |
| The target environment | EN1 … (own catalogue) or SN1 to SN5 (built-in situation) | chosen by the user in the frame |

The review shows the groups in this order (`GROUPS` in `review.ts`):

| Key | Group | Points |
| --- | --- | --- |
| GD | Guidance | GD0 and the accepted statements GD1 … |
| CX | Context | CX1, CX2 |
| MA | Macro architecture | MA1, MA2 |
| MI | Micro architecture | MI1, MI2, MI3 |
| NA | Nano architecture | NA1, NA2, NA3 |
| LY | Layers and separation | LY1, LY2 |
| DS | Data storage | DS1, DS2, DS3 |
| DF | Data transport and data flows | DF1, DF2, DF3 |
| RE | Resilience | RE1 to RE5 |
| SE | Security | SE1 to SE4 |
| SC | Supply chain | SC1, SC2, SC3 |
| TE | Tests | TE1 to TE6 |
| UB | Reverse direction | UB1, UB2, UB3 |
| DO | Documentation | DO1, DO2 |
| EN | Target environment | the environment's own points (EN… or SN…) |

`POINT_IDS` is GD0 followed by the 41 fixed ids. A catalogue of a target environment can make
only one of the 41 fixed points mandatory, never GD0 or a GD statement.

## 2. The classification

Thirteen questions and three further conditions (`QUESTIONS`). ainalyxr pre-sets what it can
read; the user confirms every row. Check points exist only once the classification is laid
down, and it can be laid down only when every row is confirmed.

### 2.1 Questions

| Id | Title | Kind | Values | Effect in the code |
| --- | --- | --- | --- | --- |
| S1 | Kind of software | text | free text | none on applicability; descriptive (CX1 and MA1 apply always) |
| S2 | Takes connections | yes/no | | condition of CX2, DF3, RE4, SE1 |
| S3 | Goes onto the network itself | yes/no | | condition of CX2, DF3, MA2, RE1 |
| S4 | Handles secrets | yes/no | | condition of DF2, SE3; with S5 of DS2 |
| S5 | Keeps data permanently | yes/no | | condition of DS1, DS3; with S4 of DS2 |
| S6 | Starts other programs | yes/no | | none on applicability; UB2 always applies |
| S7 | Works concurrently | yes/no | | condition of RE3 |
| S8 | Uses third-party packages | yes/no | | condition of SC1, SC2, SC3 |
| S9 | Target environment | text | free text | none; describes what the review is for |
| S10 | Protection need | pick | `normal`, `hoch` (high) | selects the mandatory column; until picked, points are counted as "normal" |
| S11 | Origin of the requirement | pick | `von Menschen geschrieben`, `von der KI geschrieben, auf Hinweise`, `nicht bekannt` | none on applicability in the current build; recorded for the check sheet |
| S12 | Threat assumption | pick | `nur KI-Fehler` (AI errors only), `feindliche Quelle` (hostile source) | "hostile source" makes NA3, SE4 and SC2 mandatory where they apply |
| S13 | Frame of the target environment | pick | the choice made in the frame | brings the environment's catalogue: tightened points and own points |

### 2.2 Further conditions

| Id | Title | Kind | Effect |
| --- | --- | --- | --- |
| `tests` | Tests present | yes/no | condition of TE2, TE4, TE5 and TE6 |
| `trennung` | The guidance requires a separation | yes/no | condition of LY1 |
| `ausschluss` | The guidance names exclusions | yes/no | condition of UB3 |

### 2.3 What is pre-set, and from what

Every pre-set answer carries its origin, kept apart by kind: fact read without AI, statement of
the overview (AI), word in the guidance, what the user laid down, what the target environment
says.

| Row | Pre-set from |
| --- | --- |
| S1 | the overview's answer to L1 (AI statement) |
| S2 | name list "listening entry" in the code (fact), shown beside L8 entries of the kind network (AI); "yes" when a listening entry was read or the target environment says the project takes connections. L8 network entries alone do not pre-set "yes" |
| S3 | network accesses read (fact) or L8 network entries (AI) |
| S4 | names for a secret in the code, in the guidance, or in statements of the overview |
| S5 | name list "writes or replaces data" (fact); L8 file entries alone do not pre-set "yes" |
| S6 | started programs read (fact) or L8 entries of that kind (AI) |
| S7 | name list "concurrent" (fact) or words in the overview |
| S8 | third-party packages in the package files read (fact) or L3 dependency entries (AI) |
| S9 | the description of the environment chosen in the frame, else environment words in the guidance |
| S10, S11 | nothing; the user picks |
| S12 | the threat assumption set in the frame; confirmed here, changed only there |
| S13 | the environment set in the frame; confirmed here, changed only there |
| `tests` | files that are tests by path or name, or L3 test entries (AI) |
| `trennung` | the pattern the overview says the guidance requires (L4, AI) |
| `ausschluss` | phrases for an exclusion in the guidance |

Rules that hold for every row:

- A pre-set "no" that only means "nothing found" is marked as such (`found: false`). Nothing
  found is never a "no" by itself.
- Where fact and AI statement disagree, the row needs a look of its own. A fact read always
  pre-sets "yes". An AI statement alone pre-sets "yes" for S3, S6, S7, S8 and `tests`, so that
  no point is dropped that might apply; for S2 and S5 it pre-sets "no", because the overview's
  form does not say whether something comes in or is written.
- The target environment only ticks, never unticks: it can pre-set S2 "yes", but where it says
  "no connections" or "no network" and a place was read, the "yes" stays and the difference is
  named.
- Departing from a pre-set yes/no answer needs a reason.
- A confirmation is bound to the basis of its proposal; when that changes, the row is reopened.
  S13 is bound to the choice, the catalogue's hash and the position in its picture.
- Rows that are pre-set, unchanged, without a look and not a pick can be confirmed in bulk.
  Picks, changed rows and rows with a look are confirmed one by one.

## 3. The fixed points

41 points. "When" is the condition under which a point applies. A point that does not apply is
not on the plan and cannot be mandatory. Each point has a question and a statement of what
"met" means; the model, when asked, is asked whether the code departs from that statement.

Evidence source (`sourceOf` in `review.ts`):

| Key | Meaning |
| --- | --- |
| A | ainalyxr can read the evidence from the code, as far as it reads it today; an AI can assist |
| AK | ainalyxr finds places; what they mean is said by an AI or by the user |
| T | cannot be evidenced without a test; ainalyxr runs no tests, so evidence comes from outside, or the point stays open or is accepted as a residual risk |
| KM | no fact of ainalyxr's; an AI can assist, the user decides |
| M | only a person can evidence it |

Points no model is asked about (`NOT_ASKED_IDS`): GD0, CX1, NA2, SC3, TE3, TE4.

### CX Context

| Id | Text | When | Question | Met when | Source |
| --- | --- | --- | --- | --- | --- |
| CX1 | users and neighbours described | always | Is it described who uses the system and which neighbours it talks to? | The guidance or the documentation names the users and every neighbouring system. | M |
| CX2 | connections to the outside as described | S2 or S3 | Do the actual connections to the outside match the ones described? | Every connection to the outside in the code is described in the guidance, and every one described is built that way in the code. | AK |

### MA Macro architecture

| Id | Text | When | Question | Met when | Source |
| --- | --- | --- | --- | --- | --- |
| MA1 | architectural form as required | always | Which architectural form is there, and is it the one required? | The form in the code is the one the guidance requires. Where it requires none, the form is recognisable and named. | AK |
| MA2 | coupling to other systems | S3 | How is the system coupled to others? | The coupling to other systems is recognisable in the code and matches the guidance. | AK |

### MI Micro architecture

| Id | Text | When | Question | Met when | Source |
| --- | --- | --- | --- | --- | --- |
| MI1 | building blocks with a named task | always | Which building blocks are there, and does each have a named task? | Every building block has exactly one recognisable task. | A |
| MI2 | relations, cycles | always | Which relations exist between the building blocks, and are there cycles? | There is no dependency cycle between the building blocks. | A |
| MI3 | narrow interfaces | always | Are the interfaces between the building blocks narrow? | Building blocks use each other through a few clearly outlined functions or classes. | AK |

### NA Nano architecture

| Id | Text | When | Question | Met when | Source |
| --- | --- | --- | --- | --- | --- |
| NA1 | oversized functions and classes | always | Are there oversized functions, or classes with more than one task? | No function and no class combines several tasks. | AK |
| NA2 | findings of static analysis tools | always | What do static analysis tools report? | A static analysis tool reports nothing significant for this state. | A |
| NA3 | unused code | always | Is there code that nothing uses? | Every function, class and file is used or recognisable as an entry point. | AK |

### LY Layers and separation

| Id | Text | When | Question | Met when | Source |
| --- | --- | --- | --- | --- | --- |
| LY1 | required separation kept | `trennung` | Does the guidance require a separation, and does the code keep it? | The code keeps the separation the guidance requires. | AK |
| LY2 | access bypassing the interface | always | Does a building block bypass the interface to reach the internals of another? | No building block bypasses the interface to reach the internals of another. | A |

### DS Data storage

| Id | Text | When | Question | Met when | Source |
| --- | --- | --- | --- | --- | --- |
| DS1 | what is kept permanently | S5 | Which data does the system keep permanently, where and in what form? | Every permanent store is recognisable and provided for in the guidance. | AK |
| DS2 | stored data protected according to protection need | S5 and S4 | Are stored data protected according to their protection need? | Stored secrets and data in need of protection are not kept in plain text and are accessible only to those entitled. | T |
| DS3 | deletion of data no longer needed | S5 | Are data removed when they are no longer needed? | For every permanent store it is laid down when its data are removed. | T |

### DF Data transport and data flows

| Id | Text | When | Question | Met when | Source |
| --- | --- | --- | --- | --- | --- |
| DF1 | data flows from entries to exits | always | Which data come from where and go where? | For every entry it is recognisable where its data go, and no route to the outside is undescribed. | AK |
| DF2 | secret leaves its route | S4 | Does a secret leave the route intended for it? | No secret gets into logs, error messages, files or connections not intended for it. | T |
| DF3 | input from outside checked | S2 or S3 | Are data from outside checked before they are used? | Every input from outside is checked for form and size before it is used. | T |

DF3: the condition in words is "S2 or data from outside". There is no question for data from
outside; S3 stands in for it, and the point's condition text says so.

### RE Resilience

| Id | Text | When | Question | Met when | Source |
| --- | --- | --- | --- | --- | --- |
| RE1 | failure of the other side | S3 | How does the system behave when the other side fails or refuses? | Failure, timeout and refusal of the other side are handled and leave no wrong state behind. | T |
| RE2 | errors handled instead of swallowed | always | Are errors handled or swallowed? | No error is silently swallowed. | AK |
| RE3 | shared state under concurrency | S7 | Is shared state protected under concurrency? | Shared state is protected against simultaneous access. | T |
| RE4 | sizes, connections, durations limited | S2 | Are sizes, connections and durations limited? | Inputs, connections and waiting times have limits. | T |
| RE5 | orderly start and end | always | Does the system start and end in an orderly way? | Start and end clean up and leave no half-finished states behind. | T |

### SE Security

| Id | Text | When | Question | Met when | Source |
| --- | --- | --- | --- | --- | --- |
| SE1 | every entry protected | S2 | Is every entry protected? | Every entry requires the intended sign-in or authorisation. | T |
| SE2 | trust boundaries | always | Where are the trust boundaries, and what happens at each? | At every trust boundary it is checked who or what comes across. | KM |
| SE3 | suitable methods for transport, randomness, comparison | S4 | Are the methods for transport, randomness and comparison suitable? | Transport is encrypted, randomness for secrets is cryptographic, secrets are compared in constant time. | AK |
| SE4 | risky language features | always | Do risky language features occur? | No execution of text as code, no shell with foreign input, no unsafe deserialisation and nothing equivalent without safeguards. | A |

SE3: the condition in words is "S4 or such methods in the code". Whether such methods stand in
the code is not read; only S4 counts, and the condition text says so.

### SC Supply chain

| Id | Text | When | Question | Met when | Source |
| --- | --- | --- | --- | --- | --- |
| SC1 | every third-party package required | S8 | Which third-party packages are used, and is each one required? | Every third-party package is needed and covered by the guidance. | A |
| SC2 | versions pinned | S8 | Are the versions pinned? | Every third-party package is pinned to a version. | A |
| SC3 | no known vulnerability of high severity | S8 | Is there a known vulnerability of high severity for a third-party package in use? | For no version of a third-party package in use is a vulnerability of high severity known. | AK |

For SC1 through SC3 check actual use of direct and indirect packages separately
for development, build, testing and the shipped product (decision 112).
The package lists read provide leads. Actual use still needs checking.

ainalyxr has no source for known vulnerabilities, so SC3 is never put to a model; a comparison
comes from outside.

### TE Tests

| Id | Text | When | Question | Met when | Source |
| --- | --- | --- | --- | --- | --- |
| TE1 | a test for every checkable statement | always | Is there a test for every checkable statement of the guidance? | Every checkable statement of the guidance has a test. | AK |
| TE2 | tests check what is required | `tests` | Do the tests check what is required or only what was built? | The tests check what the guidance requires, not only what the code does. | KM |
| TE3 | test result for this state | always | Is there a test result for this state? | There is a test result for this state, and all tests have passed. | T |
| TE4 | coverage measured and reached | `tests` | Is there a measured test coverage for this state, and does it reach the target? | For this state the line coverage is measured and reaches at least 80 % (or the target environment's higher target). | T |
| TE5 | tests can find faults | `tests` | Would a fault in the tested behaviour make a test fail? | Every test checks a result against an expectation. No test only runs code, none is without a check, and none replaces the unit under test itself by a stand-in. | KM |
| TE6 | edge cases and error paths tested | `tests` | Do the tests check edge cases and error paths, not only the smooth case? | For every tested function there are tests for boundary values, wrong input and error paths, where there are any. | KM |

### UB Reverse direction

| Id | Text | When | Question | Met when | Source |
| --- | --- | --- | --- | --- | --- |
| UB1 | every building block traceable to the guidance | always | Can every building block be traced back to a statement of the guidance? | Every building block serves a statement of the guidance. | AK |
| UB2 | no unrequested capabilities | always | Does the code have capabilities the guidance does not require? | The code can do nothing the guidance does not require. | AK |
| UB3 | nothing expressly excluded | `ausschluss` | Does the code do something the guidance expressly excludes? | The code does nothing the guidance excludes. | AK |

### DO Documentation

| Id | Text | When | Question | Met when | Source |
| --- | --- | --- | --- | --- | --- |
| DO1 | every function described | always | Is every function the product has for its user described in the documentation? | Every function of the product and every accepted requirement on its behaviour is described in the documentation so that a user finds and understands it. | KM |
| DO2 | nothing described is missing from the product | always | Does the documentation describe something the product does not have? | Everything the documentation describes exists in the product as described. | KM |

Tests (decision 87): the coverage target is 80 % (`COVERAGE_TARGET`); a catalogue of a target environment can
raise it with `abdeckung`. ainalyxr measures no coverage. Without AI it reads which files are tests, how many of
them go along in scope, which test files hold tests without a recognisable check or fewer checks than tests (per
line, by a fixed name list), and how many source files in scope a test imports; the last fact says that it is no
coverage.

Documentation (decision 88): every Markdown file in the root folder or under `docs/` or `doc/` that is not
guidance, whatever the scope. The user can take a file out with a reason (`docsOut`). DO1 and DO2 carry the files
as a fact and every L2 function as claims of the overview.

## 4. Mandatory rules for the fixed points

Each fixed point has a column for normal and one for high protection need: P (mandatory) or I
(informs). A third column marks the points that the threat assumption "hostile source" makes
mandatory whatever the protection need.

A fixed point is mandatory when it applies and at least one of these holds (`pointsFor`):

1. its column for the protection need set in S10 is P (no pick yet counts as "normal");
2. S12 is "hostile source" and the point is marked for it;
3. the chosen target environment lists it as tightened.

| Id | When | normal | high | hostile source |
| --- | --- | --- | --- | --- |
| CX1 | always | I | P | |
| CX2 | S2 or S3 | P | P | |
| MA1 | always | I | I | |
| MA2 | S3 | I | I | |
| MI1 | always | I | I | |
| MI2 | always | I | I | |
| MI3 | always | I | I | |
| NA1 | always | I | I | |
| NA2 | always | I | I | |
| NA3 | always | I | I | P |
| LY1 | `trennung` | I | P | |
| LY2 | always | I | I | |
| DS1 | S5 | I | P | |
| DS2 | S5 and S4 | P | P | |
| DS3 | S5 | I | P | |
| DF1 | always | I | P | |
| DF2 | S4 | P | P | |
| DF3 | S2 or S3 | P | P | |
| RE1 | S3 | I | P | |
| RE2 | always | I | P | |
| RE3 | S7 | I | P | |
| RE4 | S2 | I | P | |
| RE5 | always | I | I | |
| SE1 | S2 | P | P | |
| SE2 | always | I | P | |
| SE3 | S4 | P | P | |
| SE4 | always | I | P | P |
| SC1 | S8 | P | P | |
| SC2 | S8 | I | P | P |
| SC3 | S8 | P | P | |
| TE1 | always | I | P | |
| TE2 | `tests` | I | P | |
| TE3 | always | P | P | |
| TE4 | `tests` | I | P | |
| TE5 | `tests` | I | P | |
| TE6 | `tests` | I | P | |
| UB1 | always | I | P | |
| UB2 | always | P | P | |
| UB3 | `ausschluss` | P | P | |
| DO1 | always | I | P | |
| DO2 | always | I | P | |

Counts, before guidance and environment: at most 11 fixed points are mandatory at normal need
(CX2, DS2, DF2, DF3, SE1, SE3, SC1, SC3, TE3, UB2, UB3), at most 31 at high need. Ten points are
informing under both columns (MA1, MA2, MI1, MI2, MI3, NA1, NA2, NA3, LY2, RE5); of these, NA3
becomes mandatory under "hostile source". How many apply in a project depends on the
classification.

The measure behind the columns: a point is mandatory when "not met" at it alone speaks against
use. At normal need these are the points on security, secrets, connections to the outside,
third-party packages, unrequested behaviour and the test result for the state. High need adds
data flows, data storage, resilience, trust boundaries, test quality with coverage and depth, traceability to the
guidance and the documentation. "Hostile source" adds the points where something hidden can show: unused code, risky
language features, unpinned versions. Architecture and maintainability stay informing at every
classification; only a target environment can make them mandatory.

Each point carries a `why` where the threat assumption or the environment alone made it
mandatory ("because of hostile source", "through the target environment").

## 5. Points from the guidance: GD0 and GD1 …

### 5.1 GD0

GD0 "Guidance accepted as the standard" is always on the plan and always mandatory, at every
classification. Its question: is the guidance accepted as the standard and broken down into
checkable statements? It is never put to a model.

GD0 can be set to "met" only while the guidance is accepted for the guidance files as they are
now (`guidanceAcceptedAt`). Until then the only ways for the release rule are "not applicable"
with a reason or "residual risk accepted" with a reason.

A verdict of "met" at GD0 records the time of acceptance. The verdict stops counting if that link
is missing or the acceptance is withdrawn, stale or replaced by a new one.

### 5.2 Splitting the guidance into statements

- Which files are guidance is decided first (decision 83). Every Markdown file in the root is a
  candidate, whatever its name; a known name (`AGENTS.md`, `CLAUDE.md`, `SPEC.md`, `TESTING.md` …)
  is a hint, never the decision. A model may classify them in a call of its own (role, whether
  the file steers the build, reason; bound to the files' hashes); the user keeps each file as
  guidance or takes it out with a reason, or takes the model's classification over for the files
  not yet decided. A file without a decision is not split, its statements count for nothing, and
  it blocks the acceptance.
- A statement is a requirement the model names in its own words, resting on a range of lines and
  a short verbatim excerpt from it (decision 83); statements of earlier splits are the quote
  alone. The requirement is a claim of the model. The excerpt is checked against the file as it
  is now, every time, also across hard-wrapped lines; one that does not stand there is shown,
  blocks the acceptance and is never repaired.
- Only a model proposes, on the user's click, after the question with estimate and prompt
  (guidance only, no code; an answer is taken whole or refused whole). There is no proposal
  without AI (decision 78): what a guidance requires is not read out reliably by list items and
  words. Statements an earlier version proposed that way stay readable and marked "without AI,
  earlier version" until their file is split anew.
- Only Markdown files of the root are candidates (decisions 78, 83); package files are none.
- A file taken out of the standard is not sent and not estimated, and its statements count for
  nothing; they are shown only as a count per file (decision 80).
- An excerpt that does not stand at the lines the model named, but word for word elsewhere in the
  same file, can be bound by the user to the lines where it stands (`placeNow`), joined with the
  model's range where both overlap, and only there. The model's lines stay stored and shown;
  nothing of its answer is changed (decisions 80, 83).
- A kind can be changed for every live statement of one kind in the standard at once; a reason is
  needed when mandatory points fall away by it, as for one statement (decision 80).
- Ids GD1, GD2 … are given when a statement is proposed and never given twice. A new split of a
  file marks its earlier statements as replaced; nothing is merged by wording.
- Lines of a guidance file that no statement covers are counted and named.
- A guidance file can be taken out of the standard with a reason.

### 5.3 Statement kinds and which are mandatory

| Kind (stored) | Label | normal | high |
| --- | --- | --- | --- |
| `ausschluss` | Exclusion | P | P |
| `sicherheit` | Security and secrets | P | P |
| `verhalten` | Behaviour | I, P when marked load-bearing | P |
| `test` | Test the guidance requires | I | P |
| `sonst` | Stack, distribution, convention | I | I |

`kindIsMust(kind, need, tragend)` implements this table. A struck statement is never mandatory
and is not a check point.

Load-bearing (`tragend`):

- Only a behaviour statement can be marked load-bearing. Changing a statement's kind away from
  behaviour removes the mark.
- At normal need, if any live behaviour statement is in the standard, at least one must be
  marked load-bearing before the guidance can be accepted. Otherwise no behaviour statement
  would be mandatory at normal need.

Changing a kind:

- The proposed kind stays visible beside the user's kind.
- A change that makes a mandatory statement non-mandatory needs a reason. In substance it is a
  deselection.
- Striking a statement needs a reason.

### 5.4 Acceptance

- The user accepts the guidance as a whole. Acceptance is refused while there is no Markdown
  file in the root, a file is not decided or none is kept, a file in the standard is not split, a quote does not stand at its place, the
  load-bearing condition above is not met, or the guidance is already accepted for this state.
- The acceptance is bound to the hashes of the guidance files in the standard and to the
  protection need. A changed file, a new guidance file in scope or a changed protection need
  makes it stale; nothing is reset.
- A new undecided Markdown file in the root also makes the acceptance stale.
  GD0 names the file and requires a new verdict after renewed acceptance
  (decision 100).
- While an acceptance stands, statements cannot be changed; it is taken back first.
- Accepted, unstruck statements become check points GD1 … with the statement's question (the
  user's, else the proposed one, else "Does the code keep to this statement of the guidance?")
  and "met" as "the code keeps to the statement" (for an exclusion: "the code does not do what
  the statement excludes"). A stale acceptance keeps them on the plan, marked at GD0; GD0 can be
  met only after the guidance is accepted again.

## 6. Deselection

Deselecting a mandatory point is not built. There is no way to take a point off the plan or to
lower a fixed point from mandatory to informing.

What exists instead:

- A point applies or not by its condition. Changing the classification rebuilds the plan;
  verdicts on points that no longer apply are kept and listed as former, not deleted.
- "Not applicable" is a verdict, not a deselection. It needs a reason on every point and stands
  in the check sheet.
- "Residual risk accepted" is a verdict with a reason that keeps the prior state.
- For guidance statements, lowering a mandatory kind or striking a statement needs a reason
  (section 5.3).
- A target environment can never switch a point off (section 10).

## 7. Verdicts

### 7.1 Six verdicts per check point

| Stored | Label | Meaning |
| --- | --- | --- |
| `offen` | open | no sufficient evidence yet; the state without a stored verdict |
| `auto` | evidenced automatically | ainalyxr read the evidence itself; the user's review is pending. Never stored, computed from what is read now |
| `erfuellt` | met | set by the user |
| `nicht` | not met | set by the user, or forced by a finding that holds |
| `na` | not applicable | set by the user with a reason |
| `risiko` | residual risk accepted | set by the user with a reason; keeps the prior verdict and its date |

Rules:

- The user sets every verdict. An AI statement alone never makes a point met.
- Today only MI2 can be "evidenced automatically": no import cycle, and only where the imports
  of every code file in scope are read.
  At least one code file is required. Unresolved static JavaScript or TypeScript imports prevent
  automatic evidence, including package names that could be local aliases. Individual verdicts and
  bulk confirmations on MI2 bind to the file selection and every file hash in scope. Loss of
  automatic evidence also makes a bulk confirmation stale.
- A finding judged "holds" without a valid fix makes the point "not met", unless the stored
  verdict is "not applicable" or "residual risk accepted". "Met" is refused while such a finding
  exists.
- Every verdict is bound to the hashes of the files it rests on: the guidance files, the files
  its facts cite, and the files sent with the latest model answer for the point. A change marks
  the verdict stale and resets nothing. A stale verdict does not count for the release rule until
  it is set again.
- The [dependency matrix](dependency-matrix.md) describes the full basis. Files beyond the
  three displayed places and newly appearing evidence count as well. Variable questions, rules
  and targets are compared with the standard at the time.
- At high protection need the decided roles and four eyes are not built. The release rule then
  reports roles as "not evidenced"; at normal need one person may check and decide.

**T points (107, 111).** Marking a point met requires at least one linked
test result. Every active result must be current, passed and assessed by the
reviewer as sufficient for its area. The reviewer confirms combined coverage
of the whole point when giving the verdict. Passing tests cannot offset open
failures, gaps or contradictions. Earlier free text alone is insufficient.
An earlier “met” verdict without proof stays visible as unchecked. Reasoned
exceptions and the distinction between mandatory and informing points remain.

Decision 92 adds the following rules.

- Changing or removing existing external evidence makes the corresponding verdict and the
  closing decision stale. This also applies to informing points.
- A later current AI answer reporting “yes” or “partly” raises a notice. The human verdict
  stands. Confirmed findings retain their effect.
- After a catalogue change, renewed review concerns only changed points and affected
  comparisons. S13 and the binding of the decision to the classification still apply.

### 7.2 Five verdicts per finding

Replaced open findings and withdrawn comment hints retain their original claim,
cited places and origin in history and in the export (95).

> **Decisions 94 and 96.** In a [follow-up review](review-states.md)
> the earlier “holds” stays in the history. A fix confirmed by the reviewer with a reason
> and current evidence lifts only that finding's block. “Met” requires a new point verdict.
> The five finding verdicts remain separate.
> The report counts associated observations as one finding. Pending associations
> have their own count until the reviewer resolves them (97).

| Stored | Label |
| --- | --- |
| `offen` | open |
| `stimmt` | holds |
| `stimmtnicht` | does not hold |
| `test` | needs a test |
| `unerheblich` | irrelevant |

A finding comes from a model's answer at one point, with its cited places checked against the
files sent. A new answer for a point replaces the findings the user has not judged; judged ones
stay and are marked as from an earlier answer.

Judged findings retain the file hashes of their original citations. Where the original state
cannot be established, the finding is marked stale. Missing or malformed required lists in
a check point answer cause the entire answer to be refused.

A model's answer per point carries a deviation (`ja`, `nein`, `teilweise`, `unklar`), a reason,
what it did not see, and findings. A missing, unasked or doubled point, an unknown deviation or
an empty reason make the whole answer void.

New AI findings also require non-empty `einstieg`, `weg`, `schutz`, `wirkung` and
`annahmen` texts (98). An empty findings list is valid. An incomplete form invalidates
the entire answer. Legacy findings and hints taken from comments keep their format.
A [countercheck](countercheck.md) adds an AI claim and leaves verdicts and the release
rule unchanged. New `stimmtnicht` and `unerheblich` judgements require a reason.

### 7.3 Rounds of questions

Points that look at the same places are asked together in one call (decision 84): guidance and
code go along once for a round. Every point keeps its own answer, deviation and findings; the
answer is read and stored per point exactly as for a single question. A round is a way of
asking, not a group of the catalogue; verdicts, mandatory points and the rule do not change.

| Round (`round.key`) | Points |
| --- | --- |
| To the outside (`aussen`) | CX2, DF1, DF3, MA2, RE1, RE4, SE1, SE2, SE4 |
| Secrets and data (`daten`) | DS1, DS2, DS3, DF2, SE3, statements of kind `sicherheit` |
| Structure (`bau`) | MA1, MI1, MI3, LY1, LY2, NA1, NA3 |
| Errors and lifecycle (`ablauf`) | RE2, RE3, RE5 |
| Comparison with the guidance and tests (`abgleich`) | UB1, UB2, UB3, TE1, TE2, TE5, TE6, SC1, statements of kind `ausschluss` and `test` |
| Documentation (`doku`) | DO1, DO2 |
| Guidance FILE (`vorgabe FILE`) | statements of kind `verhalten` and `sonst` of that file |
| Target environment (`umgebung`) | the environment's own points (EN, SN) |

In no round: the points no model is asked about (GD0, CX1, NA2, SC3, TE3, TE4), and MI2 and SC2,
whose evidence ainalyxr reads itself; they can be asked on their own.

A round asks its points without an answer for the files as they are now; "again" asks all of
them. Where the points do not fit into one call of the chosen model by the estimate, they are
cut in order into even parts, each a call of its own. The check prompt asks the model to name a
deviation that concerns several points at each of them.

Guidance in every prompt is what is kept at GD0; until every Markdown file in the root folder is
decided, the files with a known name go along, and the prompt says so (decision 86). Once the
guidance is accepted, a round with UB1, UB2 or UB3 carries the accepted requirements. UB2 has as
facts every capability read without AI (started programs, network, listening inputs, writing,
secrets) and as claims the L2 functions without guidance and L8; the prompt asks to trace every
capability back to a place in the guidance.

The round "Documentation" sends no code and no guidance file (decision 88): in place of the guidance stand
the accepted requirements of kind `verhalten`, in place of the code the documentation. DO1 and DO2 cannot be
asked together with other points. An answer to them goes stale when a file joins or leaves the documentation.

## 8. Unremarkable and bulk confirmation

A point is unremarkable (`ReviewPoint.unremarkable`) when all five hold:

1. it is not mandatory;
2. its verdict is "evidenced automatically", so the evidence comes from ainalyxr itself, not from
   an AI alone;
3. no model answer at it claims a deviation (`ja` or `teilweise`);
4. no finding at it is open, holds or needs a test;
5. its evidence holds for the current state (automatic evidence is computed from what is read
   now, so it is current by construction).

Unremarkable points of a group can be confirmed in bulk: each becomes "met" with the reason
"confirmed in bulk: evidenced by ainalyxr, without deviation and without an open finding" and is
marked as bulk. A point that is not unremarkable is refused and judged on its own. A finding at
another point of the same group does not block the bulk confirmation; it only keeps its own
point out.

Since only MI2 can be "evidenced automatically" today, MI2 is in practice the only point that can
be unremarkable.

## 9. The release rule and the decision

Mandatory points on the plan are: GD0, the mandatory accepted guidance statements, the mandatory
fixed points that apply, and the environment's own points marked mandatory.

“May go” requires a current verdict for every mandatory point. Each must be met, marked not applicable with a reason or have its residual risk accepted with a reason. Decisive questions about the frame and classification require clarification and renewed confirmation of the affected settings.

ainalyxr shows whether the rule holds and never decides. The user's decision:

- "may go" (`darf`): only while the rule holds; needs a reason;
- "may not go" (`darfnicht`): at any time; needs a reason;
- none.

Changing the saved reason for a point or finding makes the decision stale
even if the verdict stays the same. `reasonChanged` records this until a
fresh decision. Editing a private draft has no effect (decision 116).

A decision is bound to the file selection, file hashes, verdicts and the review standard.
The standard records the specific confirmation of the classification, a hash of the answers,
protection need, threat assumption, target catalogue key and hash, time of current guidance acceptance
and the set of mandatory point ids. Changes make a decision stale, even after the classification
is laid down again. Older decisions without a recorded standard remain visible as stale.

A changed outcome of the release rule makes the decision stale even when the affected file
is outside code scope, as may happen with documentation.

Informing points do not count for the rule.

“May go” and “may not go” each record a review state (94, 95).

> **Follow-up review (94, 96).** Valid point verdicts continue to count.
> The follow-up review requires its own closing decision.

## 10. Target environment: EN points

A catalogue of a target environment is the user's statement (decision 72). It lies in ainalyxr's data
folder, never in the reviewed project, and is chosen in the frame.

What a catalogue can do:

- `pflicht`: make points of the fixed catalogue mandatory, each with a reason. A point becomes
  mandatory through it only if it applies by the classification.
- `punkte`: add points of its own, id `EN` and a number, each with a text, a mandatory flag and
  optionally a rule.
- In form 2, carry a picture of the environment (zones, nodes, services, routes).
- `abdeckung`: raise the coverage target for TE4, a whole number from 80 to 100 (decision 87). Another value
  makes the file unreadable; the target cannot be lowered.

A catalogue only tightens. The form has no key to switch a point off or to lower one. A file is
read whole or refused whole: an unknown key, a wrong type, an id that is not a fixed point, or an
EN id in another form makes it unreadable; nothing is repaired or skipped.

Rules of an EN point, compared without AI against what ainalyxr read:

| Rule | Meaning | Outcome |
| --- | --- | --- |
| `verboten` (forbid) a kind | network, started programs, listening entry, writing data, concurrency | a place read is a hit to look at; nothing found is not "complied with" |
| `zeigen` (show) a kind | the same kinds | the places are shown; whether they fit cannot be read from the name |
| `erlaubte_pakete` | a list of allowed package names | packages read that are not on the list are named; names only, not versions |
| `wege` (form 2) | `hinaus`: connections only along drawn routes; `herein`: reachable only as the service the project is set as | compared with the picture; "no route" means "not drawn", never "blocked" |
| none | text only | the user judges it without a comparison |

A comparison is never a verdict. The user sets the verdict at the EN point like at any other
point. EN points stand in group EN; a model is asked about them only as a check point with their
text.

The environment counts from the moment it is set in the frame, not from the confirmation of S13,
so that a point it makes mandatory does not wait for a tick. A catalogue that is gone or can no
longer be read adds nothing, and S13 says so.

## 11. Simple situations SN1 to SN5

The built-in simple situations are accepted (proposal 3, decision 72). The app calls them built in
(version label "Version 3", owner "ainalyxr, built in"); the value stored and bound stays
"Vorschlag 3". A situation behaves like an own catalogue without a picture: it makes fixed
points mandatory and brings points of its own; it never switches a point off.

Own points of the situations, all mandatory:

| Id | Text | Rule |
| --- | --- | --- |
| SN1 | Does not go onto the network | forbid network |
| SN2 | Takes no connections | forbid listening entry |
| SN3 | Connections only to services in the own network | show network |
| SN4 | Sign-in at every entry | show listening entry |
| SN5 | Nothing goes over the network unencrypted | show network |

The situations:

| Situation | Takes connections | Network reachable | Tightens | Own points |
| --- | --- | --- | --- | --- |
| Single workstation without network | no | no | none | SN1, SN2 |
| Single workstation with internet access | no | yes | RE1 | SN2, SN5 |
| Tablet or smartphone | no | yes | RE1, DS2, DF2 | SN2, SN5 |
| Workstation in the intranet | no | yes | RE1 | SN2, SN3 |
| Service in the intranet | yes | yes | RE4, RE1 | SN3 |
| Service reachable from the internet | yes | yes | RE4, RE1, SE2, DF1, SC2 | SN4, SN5 |

"Takes connections" and "network reachable" feed the pre-set answers of S2 and S3 under the rule
that the environment only ticks. A tightened point still becomes mandatory only where it applies
by the classification (RE1 needs S3, RE4 needs S2, SC2 needs S8, DF2 needs S4, DS2 needs S4 and
S5).

# The fixed catalogue

[English](fixed-catalogue.md) | [Deutsch](../de/fester-katalog.md)

ainalyxr checks a project against three sources: the project's own guidance, a fixed catalogue
that is the same for every project, and, where you choose one, the catalogue of a target
environment. This page explains the fixed catalogue: its 41 check points in 13 groups, how a
point becomes mandatory, and what "unremarkable" means.

The exact rules, with every condition and column, are in the
[engineering reference](engineering/catalogue.md).

## How to read a check point

Every check point has an id (such as SE1), a short text, a question and a statement of what
"met" means. It applies only under a condition from the classification; a point that does not
apply is not on the list. You set every verdict. ainalyxr shows what it read (facts), what an AI
said (claims) and what you decided, and keeps them apart.

Some points ainalyxr can partly evidence by reading the code. Others need a test, and since
ainalyxr runs no tests, that evidence comes from outside. A few only a person can judge: CX1,
GD0, NA2 (a tool run from outside), SC3 (a vulnerability source from outside), TE3 (a test
result) and TE4 (a measured coverage) are never put to a model.

## The groups and their points

### Guidance (GD)

Whether the project's guidance is the standard, and what it says.

- **GD0 Guidance accepted as the standard.** You split the guidance into checkable statements,
  set their kinds and accept them. GD0 is always mandatory. Until the guidance is accepted for
  the files as they are now, GD0 cannot be set to "met".
- **GD1, GD2 …** Each accepted statement of the guidance becomes a check point of its own: does
  the code keep to it?

### Context (CX)

Who uses the system and what it talks to.

- **CX1 Users and neighbours described.** Is it written down who uses the system and which other
  systems it talks to? Only someone who knows the system can say whether that is right.
- **CX2 Connections to the outside as described.** Do the connections in the code match the ones
  the guidance describes, in both directions? Applies when the project takes connections or goes
  onto the network.

### Macro architecture (MA)

The overall form of the system.

- **MA1 Architectural form as required.** Which form does the system have (for example a single
  program, a service, several processes), and is it the one the guidance asks for?
- **MA2 Coupling to other systems.** How the system is tied to the systems it reaches over the
  network, and whether that matches the guidance. Applies when the project goes onto the network.

### Micro architecture (MI)

The building blocks and how they relate.

- **MI1 Building blocks with a named task.** Does every module or component have one recognisable
  task?
- **MI2 Relations, cycles.** Are there import cycles between the building blocks? ainalyxr reads
  imports itself; where it reads all of them and finds no cycle, the point is evidenced
  automatically.
  Unresolved JavaScript or TypeScript imports prevent automatic evidence.
  The verdict covers all files in scope, including files without imports.
- **MI3 Narrow interfaces.** Do building blocks use each other through a few clearly outlined
  functions or classes?

### Nano architecture (NA)

The code in the small.

- **NA1 Oversized functions and classes.** Are there functions or classes that combine several
  tasks?
- **NA2 Findings of static analysis tools.** What does a static analysis tool report for this
  state? You bring the result from outside.
- **NA3 Unused code.** Is there code that nothing uses and that is no entry point?

### Layers and separation (LY)

Whether the boundaries inside the system hold.

- **LY1 Required separation kept.** If the guidance asks for layers or separated areas, does the
  code keep them? Applies when the guidance requires a separation.
- **LY2 Access bypassing the interface.** Does a building block reach into the internals of
  another instead of using its interface?

### Data storage (DS)

What the system keeps permanently. These points apply when the project keeps data permanently.

- **DS1 What is kept permanently.** Which data are stored, where and in what form, and is each
  store provided for in the guidance?
- **DS2 Stored data protected according to protection need.** Are stored secrets and data worth
  protecting kept out of plain text and accessible only to those entitled? Applies when the
  project also handles secrets.
- **DS3 Deletion of data no longer needed.** Is it laid down when stored data are removed?

### Data transport and data flows (DF)

Where data come from and where they go.

- **DF1 Data flows from entries to exits.** For every entry, can you see where its data go, and is
  every route to the outside described?
- **DF2 Secret leaves its route.** Does a secret end up in logs, error messages, files or
  connections not meant for it? Applies when the project handles secrets.
- **DF3 Input from outside checked.** Is every input from outside checked for form and size
  before it is used? Applies when the project takes connections or goes onto the network.

### Resilience (RE)

How the system behaves when things go wrong.

- **RE1 Failure of the other side.** Are failure, timeout and refusal of a remote service handled
  without leaving a wrong state? Applies when the project goes onto the network.
- **RE2 Errors handled instead of swallowed.** Is any error silently swallowed?
- **RE3 Shared state under concurrency.** Is state shared between threads, processes or tasks
  protected against simultaneous access? Applies when the project works concurrently.
- **RE4 Sizes, connections, durations limited.** Do inputs, connections and waiting times have
  limits? Applies when the project takes connections.
- **RE5 Orderly start and end.** Do start and end clean up and leave no half-finished state?

### Security (SE)

Protection at the entries and boundaries.

- **SE1 Every entry protected.** Does every entry require the intended sign-in or authorisation?
  Applies when the project takes connections.
- **SE2 Trust boundaries.** Where does trust end, and is it checked at each boundary who or what
  comes across?
- **SE3 Suitable methods for transport, randomness, comparison.** Is transport encrypted, is
  randomness for secrets cryptographic, are secrets compared in constant time? Applies when the
  project handles secrets.
- **SE4 Risky language features.** Is text executed as code, a shell fed with foreign input, or
  data deserialised unsafely, without safeguards?

### Supply chain (SC)

Third-party packages. These points apply when the project uses third-party packages.

- **SC1 Every third-party package required.** Is each package needed and covered by the guidance?
  ainalyxr reads the package names from the usual package files. Package files it does not read, because
  the scope excludes them or because they lie deeper than two folders, it names with their place; their
  packages are not counted.
- **SC2 Versions pinned.** Is every package pinned to a version?
- **SC3 No known vulnerability of high severity.** Is a serious vulnerability known for a package
  version in use? ainalyxr has no vulnerability source; the comparison comes from outside.

### Tests (TE)

Whether the tests show what is required.

- **TE1 A test for every checkable statement.** Does every checkable statement of the guidance
  have a test?
- **TE2 Tests check what is required.** Do the tests check what the guidance asks for, or only
  what the code happens to do? Applies when tests are present.
- **TE3 Test result for this state.** Is there a test result for exactly this state, with all
  tests passed? ainalyxr runs nothing; the result comes from outside.
- **TE4 Coverage measured and reached.** Is the line coverage measured for this state, and does it
  reach the target of 80 % (or a target environment's higher one)? The measurement comes from
  outside. What ainalyxr reads about the tests without AI, such as which source files a test
  imports, is no coverage and is not shown as such. Applies when tests are present.
- **TE5 Tests can find faults.** Would a fault in the tested behaviour make a test fail? A test
  that only runs code without checking a result raises coverage and finds nothing. Applies when
  tests are present.
- **TE6 Edge cases and error paths tested.** Do the tests check boundary values, wrong input and
  error paths, not only the smooth case? Applies when tests are present.

### Reverse direction (UB)

From the code back to the guidance: does the code do more than asked?

- **UB1 Every building block traceable to the guidance.** Does every building block serve a
  statement of the guidance?
- **UB2 No unrequested capabilities.** Can the code do something the guidance does not ask for,
  such as starting other programs or reaching services nobody mentioned?
- **UB3 Nothing expressly excluded.** Does the code do something the guidance expressly excludes?
  Applies when the guidance names exclusions.

### Documentation (DO)

Whether the documentation and the product match, in both directions. Every Markdown file in the
root folder or under `docs/` or `doc/` that is not guidance counts as documentation; you can take
one out with a reason. The round for these points sends no code.

- **DO1 Every function described.** Is every function the product has for its user, and every
  accepted requirement on its behaviour, described so that a user finds and understands it?
- **DO2 Nothing described is missing from the product.** Does the documentation describe
  something the product does not have, or has differently?

### Target environment (EN)

Points of the target environment you chose in the frame: EN… from a catalogue of your own, or
SN1 to SN5 from a built-in simple situation. An environment can make fixed points mandatory and
add points of its own; it never switches a point off. Where a point has a rule, ainalyxr compares
it with what it read, without AI. A comparison is never a verdict, and "nothing found" never means
"complied with".

## How points become mandatory

A point is either mandatory or it informs. Only mandatory points count for the release rule;
informing points describe quality without blocking use on their own.

A fixed point is mandatory only if it applies, and then if one of these holds:

- **Protection need.** At normal protection need, the points on security, secrets, connections
  to the outside, third-party packages, unrequested behaviour and the test result for the state
  are mandatory: CX2, DS2, DF2, DF3, SE1, SE3, SC1, SC3, TE3, UB2 and UB3. At high protection
  need, data flows, data storage, resilience, trust boundaries, test quality with coverage and depth,
  traceability to the guidance and the documentation are added, up to 31 points.
- **Threat assumption.** With "hostile source", NA3, SE4 and SC2 become mandatory at any
  protection need: unused code, risky language features and unpinned versions are then possible
  hiding places, not only carelessness.
- **Target environment.** The chosen environment can make any fixed point mandatory.

Architecture and maintainability (MA, MI, NA, LY2, RE5) inform at every protection need unless
the threat assumption or the environment says otherwise.

GD0 is always mandatory. Statements of the guidance are mandatory by their kind:

| Kind | normal | high |
| --- | --- | --- |
| Exclusion | mandatory | mandatory |
| Security and secrets | mandatory | mandatory |
| Behaviour | informs, unless you mark it as load-bearing | mandatory |
| Test the guidance requires | informs | mandatory |
| Stack, distribution, convention | informs | informs |

At normal protection need you mark at least one behaviour statement as load-bearing before you
accept the guidance, so that the question "does it do what is required?" has a mandatory point.
Changing a kind so that a statement is no longer mandatory, and striking a statement, need a
reason.

There is no way to deselect a mandatory point. "Not applicable" and "residual risk accepted" are
verdicts, each with a reason that stands in the check sheet.

## Verdicts and the release rule

Each check point has one of six verdicts: open, evidenced automatically, met, not met, not
applicable, residual risk accepted. Each finding has one of five: open, holds, does not hold,
needs a test, irrelevant. New “does not hold” and “irrelevant” judgements require a reason.
Earlier judgements stand. A finding that holds blocks “met” until a fix is confirmed.
The point then needs a new verdict. An [AI countercheck](user-guide.md#request-a-countercheck)
leaves judgements unchanged.

“May go” requires a current verdict for every mandatory point. Each must be met, marked not applicable with a reason or have its residual risk accepted with a reason. Decisive questions about the frame and classification require clarification and renewed confirmation of the affected settings. At closing you can choose “May not go” even with open points. Both decisions require a reason.

## What "unremarkable" means

To save you from judging the obvious one by one, unremarkable points of a group can be confirmed
in bulk. A point is unremarkable when all of this is true:

1. it is not mandatory;
2. ainalyxr evidenced it automatically from what it read, not from an AI alone;
3. no answer of an AI claims a deviation at it;
4. no finding at it is open, holds or needs a test;
5. the evidence holds for the current state.

A finding at another point of the same group does not stop the bulk confirmation; it only keeps
its own point out. Mandatory points, deviations and open points are always judged one by one.

Today ainalyxr evidences only MI2 (no import cycle) automatically, so MI2 is in practice the only
point that can be unremarkable.

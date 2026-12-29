# Why understand what the AI built

[English](understanding-ai-code.md) | [Deutsch](../de/verstehen-was-die-ki-gebaut-hat.md)

An AI agent can write a working program of 80,000 lines in a week. Nobody can read
80,000 lines in a week. That gap is the whole subject of this text, and the reason
ainalyxr exists.

## Two meanings of vibe coding

"Vibe coding" is used for two different things.

In its narrow sense it means describing what you want, accepting what comes back,
and not looking at the code. If it runs, it is done. For a throwaway script or a
prototype on your own machine, that is a legitimate way to work.

In its professional sense it means conversational, AI-assisted development in which
a person still directs the architecture, reads what comes back, rejects what is
wrong, tests, and owns the result. The agent writes most of the code; the developer
is responsible for all of it.

The two look the same from the outside. The difference shows the day the software
goes somewhere it can do damage: a customer's network, a system with personal data,
a machine that controls something. ainalyxr is built for the second meaning, and for
the moment when someone has to say: yes, this may go in.

## Writing got cheap, reading did not

For decades writing code and reading code had roughly the same speed. A developer
wrote a few hundred lines a day, a reviewer could read them the next day, and the
diff was the natural unit of review: the change, against a known state, by a person
whose habits you knew.

Agents broke that balance. The writing side became fast and cheap. The reading side
stayed exactly as slow as it was. The result is predictable:

- **There is no baseline.** A program produced from a specification has no "before"
  to diff against. Every line is new.
- **The volume is too large.** Fifty thousand lines of new code are not a review.
  They are a reading assignment nobody will finish.
- **The code looks right.** Producing plausible code is what these models do best.
  Names are good, structure is tidy, comments are confident. Plausibility is not
  evidence, and in generated code it is the default, not a signal.
- **The tests were written by the same agent.** They test what the agent built, not
  necessarily what was asked. Green tests show that the code agrees with itself.
- **The guidance is not the behaviour.** `AGENTS.md`, `SPEC.md` and similar files
  say what the agent was told. They do not say what it did, what it skipped, or what
  it added that nobody asked for.

A left/right diff answers "what changed?". For an AI-built system the question is
"what is this, what does it do, and can I put it into that environment?". That is a
different question and it needs a different method.

## What understanding means here

Understanding does not mean having read every line. Nobody does that, not even for
code written by people.

It means being able to answer, with evidence, the questions an experienced reviewer
asks about unknown code:

- What does the product do, and which functions does it have?
- What does it consist of, how is it structured, and which components talk to each
  other?
- What does it talk to outside: network, files, environment variables, started
  programs, the screen?
- Where does data come from, where is it kept, and where does it go?
- What happens when something fails?
- Which of the guidance did it follow, which did it ignore, and what does it do that
  nobody asked for?
- Which third-party packages does it bring along, and does the target environment
  allow them?

These questions go from the outside in: from the product as a whole to the
architecture, to components, to single functions, to single lines. You read the
small things in the light of the large ones. A line that opens a network connection
means something different in an offline tool than in a web service.

## Why you cannot skip it

Because your name is under the release, not the agent's.

There are two kinds of risk, and they need different care.

**AI errors.** The agent means well and gets things wrong. Typical findings in
generated code are not exotic:

- an API or a parameter that does not exist, wrapped so that nothing crashes;
- errors caught and swallowed so the happy path keeps running;
- a function that looks complete and returns a constant;
- edge cases that are named in the specification and missing in the code;
- a security rule from the guidance that was applied in one place and forgotten in
  three others;
- a dependency added for one helper function, with its own dependencies behind it.

A specific question can help you spot connections in the code that you missed in
the demo. You still don’t know what else you’ve missed.

**A hostile source.** If you cannot rule out that someone influenced the source, a
dependency, the guidance files or the agent's input, the questions get sharper:
behaviour nobody asked for, hidden outward connections, code that acts differently
under certain conditions, packages that are not what their name says. A review that
assumes good intent will not find these. That is why ainalyxr asks for a threat
assumption before anything else, and why "hostile source" makes further check points
mandatory.

## Professional vibe coding: working rules

These are the rules ainalyxr was built with, and the rules it is built to enforce in a
review.

- **The human owns the architecture.** The agent proposes and implements. Decisions
  about boundaries, data, security and dependencies are made by a person and written
  down.
- **Guidance is a contract, not a wish.** What the agent is told goes into files that
  are versioned like code. A review checks the code against them, statement by
  statement.
- **Plausibility is not evidence.** "Looks right" and "ran once" prove nothing.
  Evidence is a fact read from the code, a cited place that stands where it is
  claimed, or a test result you observed.
- **Keep facts, claims and decisions apart.** What a tool read, what a model said and
  what a person decided are three different things. Mixing them is how an AI
  statement turns into a "finding" nobody checked.
- **Change perspective.** You can ask a different model for a countercheck.
  Even if both agree, check for yourself what the code establishes.
- **Nothing found is not the same as nothing there.** A name list that finds no
  network call in a language it does not know has said nothing. A tool must say where
  it did not look.
- **Never repair an answer.** An answer from a model that is cut, empty or out of
  form is discarded and named. Filling it in creates a result that looks complete and
  is not.
- **Stale is stale.** A verdict belongs to the state of the files it was made on.
  When a file changes, the verdict is marked, not silently carried over.
- **Tests prove what they test.** A green test suite written by the same agent shows
  that the code agrees with itself. Which claims it actually settles has to be seen.

## Outside in, catalogue by catalogue

ainalyxr turns these rules into a procedure.

It first reads the project without AI and builds facts: files, languages, packages,
outward effects. A model then answers fixed questions about the whole, so you have
an overview of what the system is before you look at any detail. A classification,
confirmed by you, decides which check points apply and which are mandatory.

The check points come from several catalogues, worked through one after the other:

- **The fixed catalogue.** The questions every review of unknown code asks:
  context, macro, micro and nano architecture, layers, data storage, data flows,
  resilience, security, supply chain, tests, and unrequested behaviour.
- **The project's own guidance.** Split into single statements, accepted by you, and
  each one a check point: does the code keep to it?
- **The target environment.** A catalogue of your own that makes points mandatory
  and adds its own, with a picture of the environment against which outward
  connections are compared.

For many check points you can ask a model for findings with references.
ainalyxr checks the quotes against the code. You check the conclusion.
At TE3, for instance, you need evidence of how the tests went for this version.

“May go” requires a current verdict for every mandatory point. Each must be met, marked not applicable with a reason or have its residual risk accepted with a reason. Decisive questions about the frame and classification require clarification and renewed confirmation of the affected settings. The [release rule](fixed-catalogue.md#verdicts-and-the-release-rule) makes these conditions visible. You decide whether to deploy.

## What this does not replace

ainalyxr does not replace your judgement, and it does not replace running the code
in a controlled environment. It currently runs nothing of the reviewed project. It
gives you a method, evidence bound to its source, and a record of what was examined
and what was not. The decision stays yours.

## How ainalyxr itself was made

ainalyxr was built by vibe coding in the professional sense: AI agents wrote most of
the code, under the direction of a developer who set the architecture, wrote the
decisions down, read and rejected what came back, and required tests for every
behaviour. The decisions are recorded in the
[engineering decision log](engineering/decisions.md). The method in this text is
the one ainalyxr was built with, and the one it is built to apply.

[What we learned from reviewing ainalyxr](prueferfahrungen.md) describes
mistakes we made along the way and counterexamples you can try in your
own project.

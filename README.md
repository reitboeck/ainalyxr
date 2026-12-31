<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/branding/logo-dark.png">
    <img src="docs/branding/logo.png" alt="ainalyxr" width="320">
  </picture>
</h1>

**English** | [Deutsch](README.de.md)

**Understand what the AI built.**

With AI, a project can grow by thousands of lines of code in no time.
How much of that code do you need to understand before you can take
responsibility for using the software?

ainalyxr is an open project for learning how to use AI-generated software
responsibly. The app lets you review a project on your own computer.
Trace a promise into the code, check AI claims against the evidence
and explain your own decision.

**Source alpha `0.1.0-alpha.1`** · [Project status](docs/en/project-status.md) ·
[Build from source](docs/en/build-from-source.md)
· Automated checks on macOS (Apple silicon), Windows x64 and Ubuntu x64. No app downloads.

**Already used ainalyxr on Linux?** If you opened two distinct project folders
such as `Atelier` and `atelier`, notes and checkpoints may appear under the
wrong project. **Before deleting, exporting or sharing anything**,
[back up and check earlier reviews](docs/en/user-guide.md#earlier-reviews-on-linux).

[Visual walkthrough](docs/en/rundgang.md) · [What we learned from our reviews](docs/en/prueferfahrungen.md) · [User guide](docs/en/user-guide.md)

## The quote is accurate. What about the conclusion?

The AI claims that an archived order can still appear as open in search.
Line 9 really does say `Search.update(order)`. What does the search
service do with an archived order?

<img src="docs/en/bilder/atelier-frage.png" width="620" alt="Finding in Orders.java, line 9. The quote checks out. The reviewer selects “needs a test”.">

*Real app, fictional Atelier project, prepared AI claim.*
[What evidence changes the verdict?](docs/en/rundgang.md#the-test)

AI agents wrote most of ainalyxr. Feel free to start with our code.
[What does the AI get when you ask which files to review?](docs/en/selbstverstaendnis.md)
Follow the request through this repository. No installation or model
account needed.

## Which order will the morning shift see?

The **workshop** is a separate exercise. It also uses order 42. This time
we want to know what survives a restart.

The late shift closes the order. The console reports success. In the morning,
the last completed number must still be correct after a restart. Here is
an excerpt from `Desk.close` in version W17.

```java
Disk.save(order);
last = order;
return "SUCCESS";
```

What happens if the file cannot be written? Follow the call to `Disk.save`
in the [workshop source](docs/en/engineering/werkstatt/material.md).
Which line supports your answer? What else would you check before deployment?

[Start the exercise](docs/en/engineering/werkstatt/auftrag.md) ·
[Then compare your reasoning with the worked review](docs/en/engineering/werkstatt/musterpruefung.md)

All materials are fictional. Work through the workshop on paper without
installing anything or setting up a model account.

## Try a review yourself

In **Kranich**, a customer asks whether their delivery instructions are
still on file. What would you need to know before answering?

<img src="docs/en/bilder/kranich.png" width="620" alt="Kranich exercise with the customer’s question and a choice of languages.">

*A separate exercise in the app with prepared AI claims.*
[Review three releases](docs/en/user-guide.md#kranich) without a model account.

## Start the app

Use Node.js 24.15.0 or 26.8.1 and pnpm 11.24.0 in the ainalyxr source root.
Node 25 is excluded. [Requirements and first run](docs/en/build-from-source.md)

```shell
node --version
pnpm --version
pnpm install --frozen-lockfile
pnpm build
pnpm start
```

Open `http://127.0.0.1:4310` in your browser. You can also run the desktop
app with `pnpm desktop` after building. Start with a folder of fictional
data. Without a model you can read files, check the facts ainalyxr found
and record open questions in the introductory interview.

## From folder to decision

1. **Use and risks.** Where will this run? Who do you trust and what could go wrong?
2. **Review scope.** Choose the scope. Optionally ask a model to suggest how to split it.
3. **Project overview.** A model answers eight questions about the system. You need a configured model connection for this step and therefore to proceed to classification.
4. **Review plan.** Confirm the answers that determine your review plan.
5. **Checks.** Compare project guidance, the [fixed catalogue](docs/en/fixed-catalogue.md) and [environment rules](docs/en/target-environment-catalogue.md) with code and test evidence. Record gaps and conflicting evidence.
6. **Decision.** ainalyxr shows whether the conditions for use are met. Record your decision with a reason or leave it open.

The [user guide](docs/en/user-guide.md) covers each step, the review sheet,
the PDF report and follow-up reviews after changes.

## What stays local?

ainalyxr never runs code from the reviewed project. The desktop app opens
no port. The browser uses a service on `127.0.0.1`. Review data and the
project ZIP are unencrypted. The ZIP can include code excerpts, notes,
test evidence and the full clarification history. Check the report for
confidential content before sharing it too.

For model requests you can use Claude Code, the Codex CLI or LM Studio.
The selected client receives material only after your confirmation. Even
triage can include guidance and build file text alongside the project
structure. Reviewing custom environment points can send their wording too.
Check the recipient, material, cuts, prompt template, usage
estimate and model limits. Secret detection can miss things. Where data
goes next and what it costs depend on your setup.
[What goes to a model](docs/en/models-and-privacy.md)

## Review stays work

Allow time to check assumptions, judge each mandatory point and follow
up on findings. Token usage adds up too. Several rounds of questions
can send the same source code to a model repeatedly. Check the estimate
and your usage so far before starting a round.

A quote can be accurate and the conclusion wrong. ainalyxr keeps facts
read from the project, model claims and your verdict separate. Trace
the code path, request missing tests and state what remains unknown.
Meeting the release rule cannot replace running tests or getting expert
security and compliance reviews.

[Understanding what the AI built](docs/en/understanding-ai-code.md)
describes how we build software with AI and what we mean by
professional vibe coding.

## Take part

What promise could your software break even if all your current tests
pass? Bring that question to your next team meeting. If you spot something
you would otherwise have missed, the work was worth it for us. Even if
you never install ainalyxr.

Where can you reach an equally sound judgment with less work? What have
we missed? [A fictional counterexample](CONTRIBUTING.md) helps us put
our own approach to the test.

[Help and discussion](SUPPORT.md) · [Contributing](CONTRIBUTING.md) ·
[Code of conduct](CODE_OF_CONDUCT.md) · [Report security issues privately](SECURITY.md)

[Documentation](docs/en/README.md) · [Architecture and tests](docs/en/engineering/README.md) ·
[Roadmap](ROADMAP.md) · [Changelog](CHANGELOG.md)

[Apache License 2.0](LICENSE) · [Third-party notices](NOTICE)

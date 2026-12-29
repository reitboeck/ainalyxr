# Where we want to take ainalyxr

**English** · [Deutsch](ROADMAP.de.md) · [Project status](docs/en/project-status.md) · [Changes](CHANGELOG.md)

When AI generates more code than we can easily read, how do we notice
that we missed a crucial question? How do we pass that question on to
someone who has yet to learn the architecture?

## Where we start

In the [walkthrough](docs/en/rundgang.md), a test changes a reviewer’s
verdict on a finding. [Our review notes](docs/en/prueferfahrungen.md)
show where we went wrong while building ainalyxr. We want to know which
questions come to mind the next time you review code on your own.

## What we want to learn

**Does practice help with the next project?** You can work through the
[workshop](docs/en/engineering/werkstatt/auftrag.md) on paper and try
[Kranich](docs/en/user-guide.md#kranich) in the app today. We’ve designed
an [optional in-app workshop](docs/en/engineering/werkstatt/pruefweg.md)
that takes you through to your own decision. You’ll then get to assess
a correction independently.

We also want to try an unfamiliar case in a separate test profile using
the regular review workflow. After a change you’ll revisit your previous
verdict. Both paths are planned. Whether people can apply what they’ve
learned to a new case remains an open question.

**Where are we asking too much?** Pick one promise from a fictional
project with your team. Ask someone reading it for the first time what
evidence they would look for. Did they need help? What could you have
skipped while still addressing the crucial doubt? [An observation like
this](SUPPORT.md) helps even without installing the app or contributing code.

## Directions we’ve agreed on

- **Read code more precisely.** Today ainalyxr examines text. We plan to
  use language-specific tools, for example to split long files at function
  boundaries. Reviewers must still be able to account for every line.
- **Clarify who is responsible in a team.** We plan to support roles and
  a second reviewer for high protection needs. The alpha runs for one
  person on one machine. It can’t establish that a second review took place.

## What’s still open

How should we review the same software for several target environments?
What information could we allow an external vulnerability lookup to
receive? These are open questions. One constraint remains in place.
ainalyxr never executes code from the project under review.

The [engineering plan](docs/en/engineering/TODO.md) distinguishes requested
work, questions and ideas. The order here sets no versions or deadlines.
[How we decide on a proposal](CONTRIBUTING.md).

# Why we’re building ainalyxr

**English** | [Deutsch](../de/selbstverstaendnis.md) · [Back to the project](../../README.md)

AI agents wrote most of the code in ainalyxr. We’re building this app
to help you understand the code AI wrote for you.

You’re welcome to start by asking us how well we understand our own
software.

## “Just the structure”

You open a large project in ainalyxr. That happens locally. Now you
want to ask the AI which files to read first. What does it get if
you confirm the request?

“Just the structure.” That’s how we used to describe it.

In [one of our tests](../../apps/desktop/test/acceptance.ts#L333-L337)
a local stand-in receives the request. It includes the entire
`README.md` and an excerpt from the build file `pom.xml`. The stand-in
even gets to see what our fictional workshop plans to do with the
last order it completed.

So much for “just”.

The project description may help the AI make a useful suggestion.
Whether you’re allowed to share the description of your own project
is something you’d quite like to know **before** you click.

## Look at our code

Today the preview and the request use the same file selection. How
would you check that claim? You can start right here in the repository.

1. **What does the dialog show?** In [`askTriage`](../../apps/ui/src/app/app.component.ts#L1662-L1680)
   the interface reads `triage.excerpts`. What do you learn about each
   file? How can you tell whether the request includes the full text?
2. **What goes into the request?** In [`ProjectTriage.material`](../../apps/service/src/project-triage.ts#L81-L115)
   you’ll find `guidance.push` and `excerpts.push` on consecutive lines.
   Follow one entry to the [request text](../../packages/core/src/triage.ts#L65-L77)
   and the other to the [preview](../../apps/service/src/project-summary.ts#L122).
   Which one contains the actual file text?
3. **What happens between preview and dispatch?** Imagine changing the
   file selection in a second window. Look for the comparison of the
   preview token in [`startTriage`](../../apps/service/src/project.ts#L248-L260).
   At what points can the request still be stopped?

<details>
<summary>Compare your reasoning with the tests</summary>

The [desktop test](../../apps/desktop/test/acceptance.ts#L413-L429)
checks that the dialog shows both paths and their correct truncation
status. Here the short `README.md` goes through in full and the long
`pom.xml` is cut short. The entries in `excerpts` record the path,
file type and whether the text was cut. The text for the request
is in `guidance`. Both entries come from the same excerpt.

The [service test](../../apps/service/test/context.test.ts#L313-L325)
reverses the outcome. This time `README.md` is cut short even though
it contains fewer characters than `pom.xml`. The limit is 24,000 bytes.
The 24,000 copies of `a` fit exactly. In UTF-8, the 12,000 copies of
`ü` already take up 24,000 bytes before you count the heading.
[Here’s how ainalyxr trims the text.](../../apps/service/src/project-guidance.ts#L24-L34)

A [change in scope](../../apps/service/test/context.test.ts#L347-L352)
can invalidate a confirmation as soon as the job starts. The service
checks again before handing over the request. These tests can’t tell
you what the configured AI client does next with a real request.

</details>

## How much is enough?

We can make that mistake by hand, too. What gives us pause about
developing software with AI is the pace. While we’re still working out
what goes into a single request, an agent can already be writing code
to split a large project across many requests. Does our answer still
hold for every one of them?

Here’s a standard we’d like to put up for discussion. If you’re
responsible for deciding to use the software, you should be able to
explain what it does in a particular situation to the people who have
to live with the consequences. What are you basing that explanation
on? How far does your evidence take you?

In our example, we can trace the request in the code as far as the
handoff to the AI client. Where does it send the data? What is the
recipient allowed to do with it? We may need the colleague who set up
access and the one who knows the contract. For us, knowing when to ask
for their help is part of understanding the software.

## Try it with your team

Pick a promise you make to your users. Invite someone new to the project
to ask a question about it. Try to show each other the answer in your
software. If you designed the architecture, give everyone a few minutes
before you explain how it works.

Does the answer seem obvious? Have a look at where the word “just”
crept into your explanation.

[How we develop software with AI](understanding-ai-code.md) ·
[Review the workshop on paper](engineering/werkstatt/auftrag.md) ·
[Share your experience](../../CONTRIBUTING.md)

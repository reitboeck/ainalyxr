# Why we’re building ainalyxr

**English** | [Deutsch](../de/selbstverstaendnis.md) · [Back to the project](../../README.md)

AI agents wrote most of the code in ainalyxr. We’re building this app
to help you understand the code AI wrote for you.

You’re welcome to start by asking us how well we understand our own
software.

## “Just the structure”

That’s how we used to describe what the AI gets when you ask it which
files in a project you should read first.

Then we take a look at what we’re about to send. The entire project
description is in there. So is part of the build file.

It makes sense to include both. What we said is still wrong.

Before you send a request, ainalyxr now lists the files that contribute
text to it. For each file, you can see whether the request includes the
full text or just an excerpt.

But how do we know the preview is accurate now?

## Look at our code

For the [fictional workshop in our desktop test](../../apps/desktop/test/acceptance.ts#L371-L375)
we create a short `README.md` and a long build file called `pom.xml`.
A local test program stands in for the AI client. The dialog labels
`README.md` “complete” and `pom.xml` “truncated”. How would you check
whether both labels are accurate?

1. **What does the dialog show?** In [`askTriage`](../../apps/ui/src/app/app.component.ts#L1691-L1709)
   the interface reads `triage.excerpts`. What do you learn about each
   file? How can you tell whether the request includes the full text?
2. **What goes into the request?** In [`ProjectTriage.material`](../../apps/service/src/project-triage.ts#L81-L115)
   you’ll find `guidance.push` and `excerpts.push` on consecutive lines.
   Follow one entry to the [request text](../../packages/core/src/triage.ts#L65-L77)
   and the other to the [preview](../../apps/service/src/project-summary.ts#L122).
   Which one contains the actual file text?
3. **What happens between preview and dispatch?** Imagine changing the
   file selection in a second window. Look for the comparison of the
   preview token in [`startTriage`](../../apps/service/src/project.ts#L256-L268).
   At what points can the request still be stopped?

<details>
<summary>Compare your reasoning with the tests</summary>

The [desktop test](../../apps/desktop/test/acceptance.ts#L451-L467)
checks that the dialog shows both paths and the expected labels.
Those labels alone can’t tell us what text went into the request.

Look at the [three lines starting with `const excerpt`](../../apps/service/src/project-triage.ts#L81-L115).
For each file, `capped` determines how much text fits in the request.
That exact text goes into `guidance`. To prepare the preview, the service
compares it with the original. If the two differ, it marks the text as
truncated in `excerpts`, alongside the path and file type.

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

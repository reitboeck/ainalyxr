# Contributing to ainalyxr

**English** | [Deutsch](CONTRIBUTING.de.md)

ainalyxr is a source alpha. See [project status](docs/en/project-status.md)
for what you can try today.

## Give feedback

[Help and discussion](SUPPORT.md) explains where to ask a question or
share a lesson from your team. Our [code of conduct](CODE_OF_CONDUCT.md)
applies to all contributions.

For a possible security issue follow the [security policy](SECURITY.md).
Keep the details confidential.

Ask questions in **Discussions → Fragen / Q&A**. Use
**Erfahrungen / Experiences** for lessons learned and counterexamples. Getting stuck in
the [workshop exercise](docs/en/engineering/werkstatt/auftrag.md) is useful
feedback too. Name the step, what you expected and what you observed.

Under **Issues**, choose the bilingual template for a reproducible bug
or a specific suggestion. Writing in one language is enough.

You’re also welcome to challenge [our approach](docs/en/selbstverstaendnis.md).
Which promise would you check differently? Use a fictional case to show
what observation would change your mind. You can do this without
installing the app or proposing a code change.

Use fictional examples only. Check titles, paths, screenshots, commit
metadata and attachments. Keep real projects, AI answers, logs, reports,
project ZIPs and credentials private.

## How a proposal becomes a change

1. **Clarify the question.** In GitHub Discussions we can compare
   different answers using a fictional case. For a specific bug or
   proposal you can go straight to an issue.
2. **Discuss it openly.** In the issue, explain who would benefit, what
   the consequences are and how we could tell whether the change helped.
   Link the earlier public discussion if there is one.
3. **Decide.** After discussion the maintainer decides the project’s
   direction, including review methods and technical choices, and explains
   why we accept, defer or decline a proposal. We record major decisions
   in [English](docs/en/engineering/decisions.md) and
   [German](docs/de/technik/entscheidungen.md).
4. **Review and merge.** An accepted proposal still needs an implementation.
   In the pull request we review the actual change and its evidence.
   The maintainer decides whether to merge it. The [changelog](CHANGELOG.md)
   records what goes into each version.

There’s no vote, fixed turnaround time or extra approval role.
The [roadmap](ROADMAP.md) outlines our direction. Confidential reports
stay outside this public process.

## Before you start

Open an issue before you invest in a broad change to the workflow, the catalogues,
the architecture, a dependency or the interface. If your proposal conflicts
with an earlier decision, cite it in the issue and explain what new
observation led you to reconsider it.

A few rules are not up for negotiation in a pull request, because the product is
built on them:

- Facts read by ainalyxr, AI statements and the reviewer's verdicts stay visibly
  apart.
- No model call without the user's confirmation in the app, showing what goes along.
- Nothing of a reviewed project is executed or started, and there is no sandbox.
- Empty, cut or malformed model answers are discarded whole, never repaired.
- "Nothing found" is never shown as "complied with".
- Reviewed material and model answers are shown as text, never as HTML, and never
  reach a shell.

## Development setup

The [platform checks](docs/en/project-status.md) used Node.js 24.15.0 and 26.8.1 with pnpm 11.24.0.
Node 25 is excluded. Follow
[Build from source](docs/en/build-from-source.md). Before you open a pull request:

```shell
pnpm install --frozen-lockfile
pnpm run check:tools
pnpm run check:docs
pnpm build
pnpm test
git diff --check
```

The [automated checks guide](docs/en/engineering/qualitaet.md) explains
how to check changed citations and where evidence may still be missing.

Tests never call a model. The service tests use a stand-in client
(`apps/service/test/stand-in.mjs`). Write tests for behaviour and for the failure
case, not for line coverage.

## Texts and languages

German is the source language of all user-facing texts and prompts; English is
required alongside it. Both are typed: a missing or extra text does not build. See
[docs/en/engineering/languages.md](docs/en/engineering/languages.md). Code comments are in
English. Engineering documents exist in English (`docs/en/engineering`) and German
(`docs/de/technik`); keep both in step.

## Dependencies

The dependency list is deliberately short (Node.js, TypeScript, vitest, esbuild,
Angular, Monaco and Electron). Do not add one without discussing it in an issue first.
See [docs/en/engineering/dependencies.md](docs/en/engineering/dependencies.md).

## Pull requests

Keep each pull request focused and say:

- which problem it solves for a reviewer using ainalyxr;
- which decision it rests on, or which new one it needs;
- what the tests show, and what you checked by hand in the app;
- what you deliberately left out.

Do not commit build output, credentials, model answers from real projects, source
code of projects you reviewed, or paths of your machine.

## AI-assisted contributions

Welcome, and expected. You remain responsible for understanding every line you
submit, for reading the whole diff, and for the same evidence as for code you typed
yourself. That is the point of this project: see
[Why understand what the AI built](docs/en/understanding-ai-code.md).

## Licence

By submitting a contribution for inclusion, you agree that it is licensed under the
repository's Apache License 2.0.

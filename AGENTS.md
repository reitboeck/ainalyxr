# Instructions for AI agents working on ainalyxr

These rules apply to any AI coding agent working in this repository. Human
contributors: see [CONTRIBUTING.md](CONTRIBUTING.md); the same rules hold for you.

## Read first

- [README.md](README.md) for what ainalyxr is.
- [docs/en/engineering/decisions.md](docs/en/engineering/decisions.md): the product
  decisions. They are binding. Code comments refer to them as "decision N".
- [docs/en/engineering/catalogue.md](docs/en/engineering/catalogue.md): check points,
  classification, mandatory rules.
- [docs/en/engineering/architecture.md](docs/en/engineering/architecture.md) for the
  layout of the packages.

Distinguish decisions, proposals, observed facts and unverified assumptions. Do not
turn a proposal into a requirement. Where a document says "proposal" or "not built",
it stays that way until the maintainer decides otherwise.

## Product rules you must not break

- **Facts, AI statements and verdicts stay apart.** What ainalyxr read without AI,
  what a model said, and what the reviewer decided are stored and shown separately.
  An AI statement is a claim; its cited places are checked against the code. A
  verified quote proves the quote, not the conclusion.
- **No model call without the user.** Every call needs the user's confirmation in the
  app, with estimate, model limits and prompt visible. Never trigger one yourself,
  not even to test.
- **Nothing of a reviewed project is executed or started.** No program, script, build or
  test of it, in no environment; there is no sandbox (decision 73). ainalyxr is a
  code-analysis tool that uses AI models. Its own tools (git, the AI clients) stay.
- **Nothing missing goes unsaid.** What is not read, not sent, cut, or not covered by
  an answer is named. "Nothing found" is never "complied with" or "no".
- **Never repair an answer.** Empty, cut or malformed answers are discarded whole and
  laid down unchanged under `verworfen/`; nothing is built on an incomplete result.
- **Prompts set limits, never quotas.** They ask what a limit left out.
- **Never merge or store by name or title alone.** Bind results to file hashes; a
  changed file makes them stale, it resets nothing.
- **Text, never HTML.** Reviewed material and model answers are rendered as text,
  never reach a shell, and links in them are not followed. Read a project's git only
  through `apps/service/src/git.ts`.
- **ainalyxr shows the release rule; it does not decide.** Verdicts and the decision
  "may go" are the user's.
- **A catalogue only tightens.** A target-environment catalogue can make points
  mandatory and add its own; it cannot switch one off. A malformed file is refused
  whole.
- **Monaco stays read-only.** No save, completion or edit commands.
- The service listens on `127.0.0.1` only. The desktop window is sandboxed and opens
  no port.

## Code

- TypeScript throughout. `packages/core` holds the domain logic and has no file
  system and no UI. `apps/service` reads projects, stores results and starts the
  local clients. `apps/ui` is Angular (zoneless) with testable logic in plain `.ts`
  files beside the components. `apps/desktop` is the Electron shell.
- Keep slow work off the UI thread and reject stale results.
- Do not add dependencies without asking. The list is in
  [docs/en/engineering/dependencies.md](docs/en/engineering/dependencies.md).
- Tests describe behaviour and failure cases. Service tests use the stand-in client
  in `apps/service/test/stand-in.mjs`; no test calls a real model.
- Build with `pnpm build`, test with `pnpm test`, run with `pnpm start`.

## Texts

- German is the source language for UI texts, service messages, the report and
  prompts; English is required alongside. Both are typed by the German file.
  Stored values, ids, answer-form keys and compared tokens are the same in every
  language. See [docs/en/engineering/languages.md](docs/en/engineering/languages.md).
- Code comments are in English. User documentation exists in English (`docs/en`)
  and German (`docs/de`); engineering documentation in English and German
  (`docs/en/engineering`, `docs/de/technik`). Keep both in step.

## Data and privacy

- Do not import real project code, model answers, credentials, environment files or
  logs into this repository. Use invented examples.
- Tokens and keys never go into project files, prompts, answers or logs.

## Git

Commits and pushes only when the maintainer asks for them.

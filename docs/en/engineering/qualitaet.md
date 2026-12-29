# What the automated checks show

**English** · [Deutsch](../../de/technik/qualitaet.md) · [Testing](testing.md)

If you move a piece of code, a working link in an article can point to
something entirely different. Check the documentation even when all
you’ve changed is text.

## Run locally

Use a fresh copy of ainalyxr with the [build prerequisites](../build-from-source.md).
Run these commands in the repository root. They require no model access.

```shell
pnpm install --frozen-lockfile
pnpm run check:tools
pnpm run check:docs
pnpm build
pnpm test
```

- **Tools.** TypeScript and the tests under [scripts](../../../scripts)
  check the tools themselves, including deliberately invalid inputs.
- **Documentation.** The [documentation check](../../../scripts/check-docs.ts)
  checks relative links and anchors in our Markdown files, images including
  HTML image paths, language switches in both directions, decision numbers
  and version references. In both languages it checks the displayed address
  and link target in SECURITY, SUPPORT and CODE_OF_CONDUCT against the intended
  mailbox. It covers the formats we use here. External links,
  translation quality and rendering on GitHub still need editorial review.
- **Examples.** The README quotes lines 9 to 11 of the
  [workshop example](werkstatt/material.md). We compare them with the
  numbered source for the first version in both languages. For TypeScript
  line links we also check for specific expressions within each cited range.
  If code moves, read it in context, update both articles and then update
  the list of citations in the checker. A matching quote alone cannot
  establish that a conclusion is correct.
- **Application.** The build checks typed translations and the bundled
  code viewer, among other things. [Tests](testing.md) cover shared
  interfaces and behaviour across all four packages using fictional data.

## Prepared for GitHub

[Decision 125](decisions.md#125-automated-checks-for-the-source-distribution)
sets the scope. Jobs run only in the public repository. Before first
publication we check the selected version locally. Verification on
GitHub is still pending.

| Event | Intended checks |
| --- | --- |
| Pull request targeting `main` or push to `main` | Commands above on macOS with Apple Silicon, Node.js 24.15.0 and pnpm 11.24.0 |
| Weekly | Dependency advisories for the entire workspace and the production subset |
| Manual pre-release check | Both tested Node versions 24.15.0 and 26.8.1 with full desktop acceptance, plus dependency checks |

Jobs need read-only access to the repository. They keep no model
credentials, publish no packages and upload no review reports.
Installation and registry queries require network access. Running the
advisory check on Linux says nothing about running the app on Linux.

## Dependency advisories

`node scripts/check-audit.ts` queries the configured registry.
[pnpm audit](https://pnpm.io/cli/audit) sends package names and versions.
Use this command on the ainalyxr dependency set intended for sharing.
The normal local tests use fictional responses.

High or critical advisories, failed queries and inconsistent reports
fail the automated check. Lower severities are visible in the log too.
Assess each advisory for development, build, testing and distribution.
Record the impact, evidence and follow-up. Explicit risk acceptance
under [decision 117](decisions.md#117-preparing-the-public-source-alpha)
remains a separate decision. A high or critical finding still fails the
run. An empty advisory list cannot establish security.

## Which source did we check?

For the manual check, compare the commit and the ID of the full file
tree with the independently reviewed version. Supply that version’s
tree ID in `reviewed_tree`. In the reviewed Git checkout, obtain both
IDs with

```shell
git rev-parse HEAD
git rev-parse 'HEAD^{tree}'
```

A different tree ID stops the workflow before installation and registry
queries. A match allows the build, tests and [desktop acceptance](testing.md#desktop-acceptance)
with a stand-in client in both languages to proceed. With
`AINALYXR_REQUIRE_PDF_TEXT=1`, the PDF text checks must also pass.
A successful run grants no approval to publish source or distribute an app.

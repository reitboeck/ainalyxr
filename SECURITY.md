# Security policy

**English** | [Deutsch](SECURITY.de.md)

## Supported source

ainalyxr is early software. Security corrections are made against the latest source
on `main`. Older commits and self-built packages receive no separate maintenance.
There are no publicly distributed signed binaries yet.

## Reporting a vulnerability

**Keep details confidential.** Avoid public issues, pull requests,
discussions and comments.

1. Open **Security** in the repository and choose **Report a vulnerability**
   if available. [GitHub’s guide](https://docs.github.com/en/code-security/how-tos/report-and-fix-vulnerabilities/report-privately)
   explains how to submit a private report.
2. If you can’t use the private form, email the maintainer at
   [security@ainalyxr.reitboeck.at](mailto:security@ainalyxr.reitboeck.at).
   This mailbox is for security reports only.

Include the version or commit, operating system, observed impact and
steps using a small fictional example. Omit real project files, AI answers,
exports, logs, personal paths, keys and credentials even in a private report.

A usable report is acknowledged, investigated and disclosed in coordination with you,
according to its severity. The project is pre-release; no fixed response time is
promised.

## Boundaries worth testing

ainalyxr reads code it does not trust and sends parts of it to models whose answers it
does not trust either. Reports are especially useful when they concern:

- the local service: it listens on `127.0.0.1` only and accepts only its own host
  names; any way to reach it from another machine or another origin;
- the Electron shell: sandboxed window, no network port, preload and IPC authority;
- reviewed material or model answers being rendered as HTML, reaching a shell, or
  being followed as links;
- reading outside the opened directory, following symbolic links, or writing into the
  reviewed directory;
- a model call being made without the user's confirmation in the app, or with more
  material than the confirmation showed;
- prompt injection from a reviewed project that changes what ainalyxr stores as a
  fact or a verdict;
- catalogue files that are accepted although malformed, or that switch a check point
  off;
- results that are not marked stale after a file changed.

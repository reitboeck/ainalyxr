# What goes to a model

[English](models-and-privacy.md) | [Deutsch](../de/modelle-und-datenschutz.md)

ainalyxr reviews code with the help of a model. That means parts of the reviewed
project leave ainalyxr and go to whichever model you choose. This page says what goes,
when, to whom, and what stays on your machine.

## The short version

- Nothing goes to a model without your confirmation in the app.
- Before you confirm, you see what goes along, to which client and model, the
  estimated tokens, whether it fits the model's limits, and the fixed prompt
  template with placeholders for the material.
- Places that look like secrets are held back unless you release them for that one
  call.
- ainalyxr holds no API keys. It calls the clients already signed in on your machine.
- Everything ainalyxr stores lies in its data folder on your machine, unencrypted.

## Which clients

ainalyxr calls agent clients installed locally:

| Client | How ainalyxr reaches it | Where the model runs |
| --- | --- | --- |
| Claude Code | the `claude` command | at the provider you are signed in with |
| Codex | the `codex` command | at the provider you are signed in with |
| LM Studio | its local server | on your machine, or wherever you point LM Studio |

The agents view in the app shows, per provider, the installation ainalyxr calls,
further installations it found but does not call, the sign-in state and, for Codex,
the quota. To find these, ainalyxr asks only the clients it calls, and only for
version, sign-in and models. Other installations are looked up as files and never
started, because a start can install updates or contact a server. Of the sign-in
state only the kind of sign-in, provider and plan are kept, never an address, an
organisation or a token.

The provider's own terms decide what happens to data sent through a client. Read
them. If code must not leave your machine, use a local model through LM Studio.

## What goes along, per kind of call

| Call | What is sent |
| --- | --- |
| Triage | folders, file names, sizes, line counts and connections plus listed guidance and build file text up to 24,000 bytes per file |
| Overview | full source code in scope and the selected guidance |
| Overview of a part | full source code of that part and the selected guidance for each part |
| Summary of the parts | part overviews including any source code quotations |
| Comment on a file | the source of that one file, plus its path, what it uses and what uses it, places with an outward effect, and AI statements of an existing overview about it |
| Follow-up on a comment | your question, the relevant comment or excerpt, previous questions and answers there and the entire file |
| Follow-up on a finding | your question, point, finding, previous discussion and the cited files |
| Check points | Question, criteria, facts and overview statements, EN or SN wording where applicable, accepted requirements for UB1 to UB3, guidance and source in scope or per file group |
| DO1 and DO2 | Documentation and accepted behaviour requirements including quotes and possible code excerpts |
| Countercheck | Finding, criteria and current material for the original question, without the verdict or earlier AI discussion. Files as previewed |
| Work instructions for contradictions | the guidance verbatim and only a few lines of code around each named place; at most 30 contradictions per call |
| Classifying the Markdown files | only the Markdown files in the root folder, only the beginning of long files |
| Splitting the guidance | only the guidance files you kept |

Guidance and build files may include code or sensitive details.
Check paths and truncation notices in the dialog. Overviews and
point checks that include source code send up to 60,000 bytes per
guidance file. Triage has its own limit. Binary files are excluded.

Your notes, your verdicts and your decision never go into a prompt.

The environment diagram stays local. A model question about a point in
a custom catalogue (EN) or a built-in situation (SN) includes the
wording of that point. This applies to
each selected file group, follow-ups on its findings and counterchecks.
Check the wording before confirming. Restrict sharing of environment
requirements for individual connections or all recipients. Earlier
statements can also contain confidential excerpts.

Earlier restrictions on “Guidance” also cover environment requirements.
To restrict project guidance alone, add a new **Project guidance** rule
first. Then lift the old rule and give a reason. This keeps protection
in place during the change.

## Seeing the prompt

Every question before a call links to its prompt. The prompts view shows each
fixed prompt verbatim, with material as placeholders, built by the same functions
that build the prompts actually sent. The prompts are in the language of the app.

## Possible secrets

Before a call, ainalyxr searches what would be sent for fixed patterns: private key
blocks, keys beginning with `sk-`, GitHub, AWS and Slack tokens, JWTs, and assigned
passwords or secrets. If it finds one, nothing is sent and the app names the places.

You can release those places for that one call. The release holds only for that
call, those places and that recipient; next time ainalyxr stops again. The answer may
then contain the places word for word and is stored unencrypted. The result and the
report say that it was sent despite the hits.

The patterns are a net, not a guarantee. A secret that matches no pattern is not
found. Whether a hit is a real secret is yours to judge.

## What stays on your machine

ainalyxr keeps its data in `~/.ainalyxr` (or the folder named by the environment
variable `AINALYXR_DATA`):

- `settings.json`: language and colour scheme;
- `quota.json`: the last Codex quota read;
- `projects/<id>/`: per reviewed project, results bound to file hashes, notes,
  verdicts, the consumption per call in `verbrauch.json`, discarded answers under
  `verworfen/`, group summaries of a staged overview under `zusammenfassung/`;
- `kataloge/`: target-environment catalogues you put there;
- client working files where a client needs them.

Stored data is unencrypted. The unencrypted project ZIP copies no files from the reviewed directory.
It contains the project path and may contain code excerpts, earlier AI
statements, notes, test evidence, adopted project details and the full
clarification history including withdrawn summaries. Questions in the
check sheet and PDF have narrower disclosure rules. Private verdict drafts
stay in the window. Check who may receive the entire contents before sharing.
After confirmation, deletion removes only the project data stored by ainalyxr.

## What ainalyxr never does

- It never sends anything on its own initiative.
- It never runs code of the reviewed project.
- It never writes into the reviewed directory.
- It does not manage client credentials. Check the material for secrets that patterns can miss.
- It does not call home and has no telemetry.

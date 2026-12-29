# Engineering documentation

[English](README.md) | [Deutsch](../../de/technik/README.md)

For contributors to ainalyxr. For users, see the [English](../README.md) or
[German](../../de/README.md) documentation.

Older review records cite short commit IDs from the private archive.
The source alpha starts its own history. Repeating the upgrade test with
the old service requires a separate build of that version. This test is
outside `pnpm test`.

- [Decision record](decisions.md): every product decision, numbered. Code comments
  cite entries as "decision N". Binding.
- [Catalogue rules](catalogue.md): check points, classification, mandatory rules,
  verdicts, the release rule. Binding as far as the code implements it.
- [Architecture](architecture.md): packages, hosts, data flow, trust boundaries.
- [Dependency matrix](dependency-matrix.md) showing how changes affect a review.
- [Review states and finding history](review-states.md) connects the comparison of two
  states with the next review. All five stages including reporting are implemented.
- [Counterchecks and acceptance](countercheck.md) covers the finding format, its limits and tests of the five stages.
- [Knowledge assumed during review](pruefablauf.md) and [review support concept](pruefunterstuetzung.md)
  cover onboarding and judgement. These two documents record the original design.
- [Five checks on one example project](pruefbeispiele.md) contains the stage 3 help
  texts shared by the handbook and the check points.
- [Review support architecture](pruefunterstuetzung-architektur.md) connects
  Understand, Learn and Apply to review decisions. Help covers all fixed points and workflow decisions.
  [Review of all 44 topic guides](hilfen-pruefung.md) includes the review matrix.
  [First review](erstdurchlauf.md) follows the workshop case through closing and reopening.
  [Evaluation](erprobung.md) provides stage 5 tasks and an observation sheet.
- [Practice projects and reasoned verdicts](uebungsmodus.md) and
  [architecture for practice and verdict support](uebungsmodus-architektur.md)
  describe the six choices in [Decision 114](decisions.md#114-practice-mode-and-verdict-support).
  [Decision 115](decisions.md#115-stage-a-workshop-assignment) defines the stage A workshop.
  The [worksheet](werkstatt/auftrag.md) and [editorial notes](werkstatt/redaktion.md)
  are available. [Stage B verdict support](decisions.md#116-optional-verdict-support-and-closing-review)
  is available in real projects. Kranich is playable in the app.
  The [complete workshop path](werkstatt/pruefweg.md) is a proposal. Evaluation with first-time users is pending.
- [Automated checks](qualitaet.md) for code, citations, languages and dependencies.
- [Testing](testing.md): what is tested how, and what is not.
- [Dependencies](dependencies.md): the decided list and the rules for changing it.
- [Languages](languages.md): German as source language, English, and adding more.
- [TODO](TODO.md) separates the decided direction and requests from open questions, ideas and gaps.

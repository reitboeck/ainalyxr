# Changes in ainalyxr

**English** · [Deutsch](CHANGELOG.de.md) · [Project status](docs/en/project-status.md) · [Roadmap](ROADMAP.md)

## Unreleased

- On Windows you can save PDFs and ZIP files even if Electron cannot
  locate your Documents folder. Choose a destination in the dialog.
- On Windows ainalyxr prefers directly executable EXE files when locating
  model clients. The [handbook](docs/en/user-guide.md) explains how to
  configure Node with the path to an entry script.
- **Linux security notice.** For two distinct project paths that differ
  only in case, a ZIP could include review data from the other project.
  Deleting one review could affect both. New reviews stay separate.
  Earlier data remains locked until explicitly confirmed. You can
  [check it locally or start a separate review](docs/en/user-guide.md#earlier-reviews-on-linux).

## 0.1.0-alpha.1 · First source alpha

This version takes you from your first question about the code to your
own deployment decision. [Project status](docs/en/project-status.md)
describes what we tested and where the limits are.

### What you can try

- **Check a promise.** Follow an order from code to a reasoned decision
  in the [walkthrough](docs/en/rundgang.md). Work through the
  [workshop](docs/en/engineering/werkstatt/auftrag.md) on paper or try
  [Kranich](docs/en/user-guide.md#kranich) in the app. None of these
  examples requires a model account.
- **Read your own project.** Open a folder locally and record unanswered
  questions. You need model access for the project overview that leads
  to classification. Before each call, check
  [what will be sent](docs/en/models-and-privacy.md).
- **Explain a verdict.** Check AI claims against the places they cite.
  Match test results to the version reviewed and record gaps. You decide
  whether to allow use. You can export the review sheet as a PDF.
- **Return after a change.** Compare the new version with a saved
  checkpoint. For each earlier finding, check what evidence you have
  that it was fixed.

### Before your first project

For the first public revision `f80a49d` we checked the [source build](docs/en/build-from-source.md)
on macOS with Apple silicon. Windows, Linux and Intel Macs were untested
at that point. There were no prebuilt app downloads.

Review data and project ZIPs are unencrypted. Data formats may change
during the alpha. Future versions may be unable to read older review
data. [Other limitations](docs/en/project-status.md)

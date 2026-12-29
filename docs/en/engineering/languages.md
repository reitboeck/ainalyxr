# Languages

[English](languages.md) | [Deutsch](../../de/technik/sprachen.md)

German is the source language of ainalyxr; English is the first further language;
more must stay possible. Languages are built in and type-checked, never loaded at
run time.

## What the language covers

One switch in the status bar covers everything ainalyxr shows or sends: the
interface, the desktop menu, the report as PDF, service messages, and the fixed
prompts, and with them the language of the answers. The setting lies in
`settings.json` in ainalyxr's data folder, not with a project.

The language is switched only while no project is open, after a question that says
what follows. A project is bound to the language of its first model call and is
shown in it when opened. The service saves the language in `project.json`
under the project lock immediately before handing over the first prompt (105).

Nothing already written is translated: stored model answers, notes, reasons and
target-environment catalogues stay in their language. No AI translates anything
afterwards. An answer in another language than the app's is marked.

The same in every language: stored values, ids (S1, MI2, SN3 …), the keys of an
answer form (`befunde`, `fundstellen` …), the keys and rule words of a catalogue,
and the words a rule or answer is compared with. A stored project reads the same
after switching.

## Display names and references

Under [decision 122](decisions.md#122-clear-names-in-the-interface), the task
comes first in regular reviews. The identifier remains the target for search,
navigation, storage and requests. [Presentation helpers](../../../apps/ui/src/app/names.ts)
distinguish checks, review plan questions and sections of the project overview.
The `names.ts` file in each language directory under `apps/ui/src/app/i18n`
explains the effects of answers. The core function `pointsFor` still computes
which checks apply.

For example, the list shows “Check deletion of data no longer needed”.
“Reference” and the report add DS3. A custom requirement needs the matching
source revision. Earlier references retain their identifiers. Never substitute
a current check with a similar name or a private evidence description.

[Name tests](../../../apps/ui/test/names.test.ts) check both languages against
the catalogue. [Desktop acceptance](../../../apps/desktop/test/acceptance.ts)
covers lookup by term and identifier, returning to an open question, selecting
an option before saving it and restrictions on what reports may contain.

## Kranich

[Exercise labels](../../../apps/ui/src/app/practice-names.ts) use the language
of the attempt. Releases, documents, test results and checks each have their
own names. For example, L1 identifies the first release’s cleanup routine in
the reader and the question about purpose in the regular project overview.
A test result keeps the version stated in its report even in a later handover.

The index uses only documents issued at the selected checkpoint and their
test results. Worked answers remain in the separate comparison. Before
a request the app shows the question and who can answer it. References
from operations become available with the corresponding document. The
window remembers the way back to the previous document. The source material,
edition fingerprint and stored journal remain unchanged.

[Exercise label tests](../../../apps/ui/test/practice-names.test.ts) check
the titles against both editions and the versions against the cross-check rows.

## Where the texts are

| Package | German | English |
| --- | --- | --- |
| core (texts and prompts) | `packages/core/src/texts/de/` | `packages/core/src/texts/en/` |
| service messages | `apps/service/src/texts/de.ts` | `apps/service/src/texts/en.ts` |
| interface | `apps/ui/src/app/i18n/de/` | `apps/ui/src/app/i18n/en/` |
| desktop menu and dialogs | `apps/desktop/src/texts.ts` | same file |

Every English file is typed by its German counterpart (`typeof de`). A missing or
extra text does not build.

## Adding a language

1. Add a folder `packages/core/src/texts/<id>`, `apps/ui/src/app/i18n/<id>`, a file
   `apps/service/src/texts/<id>.ts`, and the language in `apps/desktop/src/texts.ts`,
   each typed by the German one.
2. Add the id to `LANGUAGES` and the language's own name to `LANGUAGE_NAMES`, in the
   core and in the interface.
3. Check the prompts of the new language like the German ones: the same limits, the
   same answer form, the same keys. The answer-form keys stay German; the English
   prompts say so explicitly (`keepGermanKeys`).

## Glossary German–English

British spelling (catalogue, behaviour). The German texts use the informal "du", in the app
as in the handbook; "du" becomes "you". Prompts address the model with "du" as well.

| German | English |
|---|---|
| Einsatz und Risiken | Use and risks |
| Prüfumfang | Review scope |
| Projektüberblick | Project overview |
| Erkunden | Explore |
| Prüfplan | Review plan |
| Prüfpunkt, Pflichtpunkt | Check point, mandatory point |
| Prüfpunkte | Checks |
| Entscheidung | Decision |
| Prüfbogen | Check sheet |
| Freigaberegel | Release rule |
| Befund | Finding |
| Fundstelle | Cited place |
| Urteil | Verdict |
| offen, Nachweis gefunden · Dein Urteil fehlt, erfüllt, nicht erfüllt, nicht anwendbar, Restrisiko akzeptiert | open, Evidence found · Your judgement is pending, met, not met, not applicable, residual risk accepted |
| stimmt, stimmt nicht, braucht einen Test, unerheblich | holds, does not hold, needs a test, irrelevant |
| Einsatz erlauben, Einsatz ablehnen | Allow use, Decline use |
| Einsatz erlaubt, Einsatz abgelehnt, noch nicht entschieden | Use allowed, Use declined, Not decided yet |
| Zielumgebung | Target environment |
| Lage (eingebaute) | Situation |
| Zone, Knoten, Dienst, Weg | Zone, node, service, route |
| Bedrohungsannahme; nur KI-Fehler; feindliche Quelle | Threat assumption; AI errors only; hostile source |
| Schutzbedarf normal, hoch | Protection need normal, high |
| Vorgabe, Vorgabedatei | Guidance, guidance file |
| Soll; Herkunft des Solls | Required state; origin of the requirement |
| Umfang | Scope |
| Teil; übrige Dateien | Part; remaining files |
| Fakt (von ainalyxr gelesen) | Fact |
| KI-Aussage | AI statement |
| Notiz | Note |
| Kommentar, kommentieren lassen | Comment, have it commented |
| Beleg; Beleg von außen | Evidence; outside evidence |
| gesammelt bestätigen | confirm in bulk |
| veraltet | stale |
| Widerspruch; Lücke | Contradiction; gap |
| Meldungen | Messages |
| Analyse; Aufruf | Analysis; call |
| Verbrauch; Schätzung | Consumption; estimate |
| Kontingent | Quota |
| Bericht | Report |
| freigeben (eine Stelle für einen Aufruf) | release |
| Gruppen: Vorgabe, Kontext, Makro-, Mikro-, Nanoarchitektur, Schichten und Bereichstrennung, Datenhaltung, Datentransport und Datenflüsse, Resilienz, Sicherheit, Lieferkette, Tests, Gegenrichtung, Zielumgebung | Guidance, Context, Macro, Micro, Nano architecture, Layers and separation, Data storage, Data transport and data flows, Resilience, Security, Supply chain, Tests, Reverse direction, Target environment |
